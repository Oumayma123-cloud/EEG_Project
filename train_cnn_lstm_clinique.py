import os
import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix

# ============================
# PATHS (CORRIGÉS 🔥)
# ============================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATA_X_PATH = os.path.join(BASE_DIR, "data", "preprocessed", "X_total.npy")
DATA_Y_PATH = os.path.join(BASE_DIR, "data", "preprocessed", "Y_total.npy")
CNN_MODEL_PATH = os.path.join(BASE_DIR, "models", "cnn_clinique_best.keras")

# ============================
# CHECK FILES
# ============================
print("Checking files...")
print("X exists:", os.path.exists(DATA_X_PATH))
print("Y exists:", os.path.exists(DATA_Y_PATH))
print("CNN exists:", os.path.exists(CNN_MODEL_PATH))

# ============================
# LOAD DATA
# ============================
print("\n🔄 Loading data...")
X = np.load(DATA_X_PATH)
Y = np.load(DATA_Y_PATH)

X = X[..., np.newaxis]

print("Shape:", X.shape)

# ============================
# SPLIT
# ============================
X_train, X_test, Y_train, Y_test = train_test_split(
    X, Y, test_size=0.2, stratify=Y, random_state=42
)

# ============================
# LOAD CNN (FEATURE EXTRACTOR)
# ============================
print("\n📦 Loading CNN...")
cnn_model = tf.keras.models.load_model(CNN_MODEL_PATH)

# enlever dernière couche (classification)
feature_extractor = tf.keras.Model(
    inputs=cnn_model.input,
    outputs=cnn_model.layers[-2].output
)

# ============================
# EXTRACT FEATURES
# ============================
print("\n⚙️ Extracting features...")
X_train_feat = feature_extractor.predict(X_train, verbose=1)
X_test_feat = feature_extractor.predict(X_test, verbose=1)

print("Feature shape:", X_train_feat.shape)

# ============================
# RESHAPE FOR LSTM
# ============================
X_train_feat = X_train_feat.reshape((X_train_feat.shape[0], 1, X_train_feat.shape[1]))
X_test_feat = X_test_feat.reshape((X_test_feat.shape[0], 1, X_test_feat.shape[1]))

# ============================
# BUILD LSTM
# ============================
print("\n🧠 Building LSTM...")

lstm_model = tf.keras.Sequential([
    tf.keras.layers.LSTM(64),
    tf.keras.layers.Dropout(0.3),
    tf.keras.layers.Dense(32, activation='relu'),
    tf.keras.layers.Dense(1, activation='sigmoid')
])

lstm_model.compile(
    optimizer=tf.keras.optimizers.Adam(1e-3),
    loss='binary_crossentropy',
    metrics=[
        tf.keras.metrics.BinaryAccuracy(name="accuracy"),
        tf.keras.metrics.Precision(name="precision"),
        tf.keras.metrics.Recall(name="recall")
    ]
)

lstm_model.summary()

# ============================
# TRAIN
# ============================
print("\n🚀 Training LSTM...")

early_stop = tf.keras.callbacks.EarlyStopping(
    monitor="val_loss",
    patience=5,
    restore_best_weights=True
)

lstm_model.fit(
    X_train_feat, Y_train,
    validation_split=0.2,
    epochs=20,
    batch_size=32,
    callbacks=[early_stop],
    verbose=1
)

# ============================
# PREDICTION
# ============================
print("\n📊 Evaluation...")

y_prob = lstm_model.predict(X_test_feat).ravel()

# 🔥 IMPORTANT (garde bas pour crises)
THRESHOLD = 0.25
y_pred = (y_prob > THRESHOLD).astype(int)

# ============================
# POST-PROCESSING (ANTI FAUX POSITIFS 🔥)
# ============================
def temporal_filter(preds):
    new_preds = preds.copy()
    for i in range(1, len(preds)-1):
        if preds[i] == 1 and preds[i-1] == 0 and preds[i+1] == 0:
            new_preds[i] = 0
    return new_preds

y_pred = temporal_filter(y_pred)

# ============================
# METRICS
# ============================
print("\nClassification Report:\n")
print(classification_report(Y_test, y_pred))

cm = confusion_matrix(Y_test, y_pred)
print("Confusion Matrix:\n", cm)

print("\nFalse Negatives (crises ratées):", cm[1, 0])
print("False Positives:", cm[0, 1])