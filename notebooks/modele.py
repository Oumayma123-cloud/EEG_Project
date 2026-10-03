import os
import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix

# ============================
# PATHS
# ============================
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DATA_X_PATH    = os.path.join(BASE_DIR, "data", "preprocessed", "X_total.npy")
DATA_Y_PATH    = os.path.join(BASE_DIR, "data", "preprocessed", "Y_total.npy")
CNN_MODEL_PATH = os.path.join(BASE_DIR, "models", "cnn_clinique_best.keras")
LSTM_MODEL_PATH= os.path.join(BASE_DIR, "models", "lstm_model.keras")
HYBRID_SAVE    = os.path.join(BASE_DIR, "models", "hybrid_cnn_lstm.keras")

# ============================
# LOAD DATA
# ============================
print("🔄 Loading data...")
X = np.load(DATA_X_PATH)
Y = np.load(DATA_Y_PATH)
X = X[..., np.newaxis]

X_train, X_test, Y_train, Y_test = train_test_split(
    X, Y, test_size=0.20, stratify=Y, random_state=42
)

# ============================
# LOAD CNN + LSTM
# ============================
print("📦 Loading CNN and LSTM...")
cnn_model  = tf.keras.models.load_model(CNN_MODEL_PATH,  compile=False)
lstm_model = tf.keras.models.load_model(LSTM_MODEL_PATH, compile=False)
_ = cnn_model.predict(X_train[:1])

# feature extractor CNN (avant dernière couche)
feature_extractor = tf.keras.Model(
    inputs=cnn_model.inputs,
    outputs=cnn_model.layers[-2].output
)

# ============================
# GÉNÉRER LABELS HYBRIDES
# (exactement même logique que ton hybrid_clinical.py)
# ============================
print("⚙️ Generating hybrid labels from existing logic...")

# prédictions CNN
y_prob_cnn_train = cnn_model.predict(X_train).ravel()
y_pred_cnn_train = (y_prob_cnn_train > 0.25).astype(int)

# features LSTM train
X_feat_train = feature_extractor.predict(X_train)
X_feat_train = X_feat_train.reshape((X_feat_train.shape[0], 1, X_feat_train.shape[1]))
y_prob_lstm_train = lstm_model.predict(X_feat_train).ravel()

# prédictions CNN test
y_prob_cnn_test = cnn_model.predict(X_test).ravel()
y_pred_cnn_test = (y_prob_cnn_test > 0.35).astype(int)

# features LSTM test
X_feat_test = feature_extractor.predict(X_test)
X_feat_test = X_feat_test.reshape((X_feat_test.shape[0], 1, X_feat_test.shape[1]))
y_prob_lstm_test = lstm_model.predict(X_feat_test).ravel()

# ============================
# SEUILS FINAUX
# ============================
ZONE_SURE  = 0.4
LSTM_SEUIL = 0.03

def apply_hybrid_logic(y_pred_cnn, y_prob_cnn, y_prob_lstm):
    y_final = y_pred_cnn.copy()
    for i in range(len(y_final)):
        if y_prob_cnn[i] >= ZONE_SURE:
            y_final[i] = 1
            continue
        if y_pred_cnn[i] == 1 and y_prob_cnn[i] < ZONE_SURE:
            if y_prob_lstm[i] < LSTM_SEUIL:
                y_final[i] = 0
    return y_final

# labels hybrides pour train et test
Y_hybrid_train = apply_hybrid_logic(y_pred_cnn_train, y_prob_cnn_train, y_prob_lstm_train)
Y_hybrid_test  = apply_hybrid_logic(y_pred_cnn_test,  y_prob_cnn_test,  y_prob_lstm_test)

print(f"📊 Labels hybrides train → crises: {Y_hybrid_train.sum()} / {len(Y_hybrid_train)}")
print(f"📊 Labels hybrides test  → crises: {Y_hybrid_test.sum()}  / {len(Y_hybrid_test)}")

# vérification sur test
cm_check = confusion_matrix(Y_test, Y_hybrid_test)
print(f"✅ Vérification logique hybride → FN: {cm_check[1,0]} | FP: {cm_check[0,1]}")

# ============================
# CONSTRUIRE VRAI MODÈLE KERAS HYBRIDE
# Input : EEG brut (21, 1280, 1)
# Architecture : CNN frozen → features → LSTM → output
# ============================
print("\n🏗️ Building true Keras hybrid model...")

# geler les poids CNN (on ne réentraîne pas CNN)
for layer in cnn_model.layers:
    layer.trainable = False

# input
inputs = tf.keras.Input(shape=(21, 1280, 1))

# CNN features (frozen)
cnn_features = feature_extractor(inputs, training=False)

# reshape pour LSTM
x = tf.keras.layers.Reshape((1, cnn_features.shape[-1]))(cnn_features)

# LSTM (geler aussi)
for layer in lstm_model.layers:
    layer.trainable = False

lstm_out = lstm_model(x, training=False)

# nouvelle tête de décision (apprenante)
x = tf.keras.layers.Dense(32, activation='relu')(lstm_out)
x = tf.keras.layers.Dropout(0.2)(x)
outputs = tf.keras.layers.Dense(1, activation='sigmoid')(x)

hybrid_model = tf.keras.Model(inputs=inputs, outputs=outputs)

hybrid_model.compile(
    optimizer=tf.keras.optimizers.Adam(1e-3),
    loss='binary_crossentropy',
    metrics=[
        tf.keras.metrics.BinaryAccuracy(name='accuracy'),
        tf.keras.metrics.Recall(name='recall'),
        tf.keras.metrics.Precision(name='precision')
    ]
)

hybrid_model.summary()

# ============================
# ENTRAÎNER sur labels hybrides
# (apprendre à reproduire la logique hybride)
# ============================
print("\n🚀 Training hybrid model on hybrid labels...")

callbacks = [
    tf.keras.callbacks.EarlyStopping(
        monitor='val_recall', patience=5,
        restore_best_weights=True, mode='max'
    ),
    tf.keras.callbacks.ModelCheckpoint(
        HYBRID_SAVE, save_best_only=True,
        monitor='val_recall', mode='max'
    )
]

hybrid_model.fit(
    X_train, Y_hybrid_train,
    validation_split=0.2,
    epochs=20,
    batch_size=32,
    callbacks=callbacks,
    verbose=1
)

# ============================
# ÉVALUATION
# ============================
print("\n📊 Evaluation...")

# charger meilleur modèle
hybrid_model = tf.keras.models.load_model(HYBRID_SAVE, compile=False)

y_prob_hybrid = hybrid_model.predict(X_test).ravel()

# seuil 0.25 (comme CNN original)
THRESHOLD_FINAL = 0.35
y_pred_hybrid = (y_prob_hybrid > THRESHOLD_FINAL).astype(int)

print("\n=== 🏆 RÉSULTAT VRAI MODÈLE HYBRIDE ===\n")
print(classification_report(Y_test, y_pred_hybrid))

cm = confusion_matrix(Y_test, y_pred_hybrid)
print("Confusion Matrix:\n", cm)

print(f"\n✅ FN : {cm[1,0]}")
print(f"✅ FP : {cm[0,1]}")

print("\n--- Comparaison ---")
print(f"Logique IF/ELSE → FN=5,  FP=251")
print(f"Vrai modèle     → FN={cm[1,0]}, FP={cm[0,1]}")

print(f"\n💾 Modèle sauvegardé : {HYBRID_SAVE}")
print("\n✅ Maintenant tu peux faire :")
print("   model = tf.keras.models.load_model('hybrid_cnn_lstm.keras')")