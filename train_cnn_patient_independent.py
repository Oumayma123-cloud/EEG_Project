import os
import sys
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models
from sklearn.metrics import classification_report, confusion_matrix

# Forcer l'encodage stdout en UTF-8 sur Windows
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

# ============================
# PATHS
# ============================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SPLIT_DIR = os.path.join(BASE_DIR, "data", "preprocessed_patient_split")
MODEL_SAVE_PATH = os.path.join(BASE_DIR, "models", "cnn_clinique_patient_independent.keras")

# ============================
# LOAD DATA (PATIENT INDEPENDENT SPLIT)
# ============================
print("🔄 Loading patient-independent split data...")
X_train = np.load(os.path.join(SPLIT_DIR, "X_train.npy")).astype(np.float32)
Y_train = np.load(os.path.join(SPLIT_DIR, "Y_train.npy")).astype(np.int32)
X_test = np.load(os.path.join(SPLIT_DIR, "X_test.npy")).astype(np.float32)
Y_test = np.load(os.path.join(SPLIT_DIR, "Y_test.npy")).astype(np.int32)

# Reshape pour ajouter le canal (21, 1280, 1)
X_train = X_train[..., np.newaxis]
X_test = X_test[..., np.newaxis]

print("X_train shape :", X_train.shape)
print("Y_train shape :", Y_train.shape)
print("X_test shape  :", X_test.shape)
print("Y_test shape  :", Y_test.shape)

# ============================
# FOCAL LOSS (anti-FN)
# ============================
def focal_loss(gamma=2., alpha=0.75):
    def loss(y_true, y_pred):
        y_pred = tf.clip_by_value(y_pred, 1e-7, 1 - 1e-7)
        pt = tf.where(tf.equal(y_true, 1), y_pred, 1 - y_pred)
        return -alpha * tf.pow(1. - pt, gamma) * tf.math.log(pt)
    return loss

# ============================
# MODEL (CNN CLASSIQUE)
# ============================
model = models.Sequential([
    layers.Input(shape=(21, 1280, 1)),

    layers.Conv2D(16, (3, 3), padding='same', activation='relu'),
    layers.BatchNormalization(),
    layers.MaxPool2D((1, 2)),
    layers.Dropout(0.2),

    layers.Conv2D(32, (3, 3), padding='same', activation='relu'),
    layers.BatchNormalization(),
    layers.MaxPool2D((1, 2)),
    layers.Dropout(0.25),

    layers.Conv2D(64, (3, 3), padding='same', activation='relu'),
    layers.BatchNormalization(),
    layers.MaxPool2D((1, 2)),
    layers.Dropout(0.3),

    layers.GlobalAveragePooling2D(),

    layers.Dense(64, activation='relu'),
    layers.Dropout(0.3),

    layers.Dense(1, activation='sigmoid')
])

model.compile(
    optimizer=tf.keras.optimizers.Adam(1e-3),
    loss=focal_loss(),
    metrics=["accuracy"]
)

model.summary()

# ============================
# TRAINING
# ============================
early_stop = tf.keras.callbacks.EarlyStopping(
    monitor="val_loss", patience=5, restore_best_weights=True
)

print("\n🚀 Entraînement du modèle CNN sur le split patient-indépendant...")
model.fit(
    X_train, Y_train,
    validation_split=0.2,
    epochs=30,
    batch_size=16,
    callbacks=[early_stop]
)

# ============================
# EVALUATION — SEUIL CLINIQUE (0.25)
# ============================
print("\n📊 Évaluation sur l'ensemble de test patient-indépendant...")
y_prob = model.predict(X_test)

THRESHOLD = 0.25   # Seuil pour minimiser les faux négatifs (crises ratées)
y_pred = (y_prob > THRESHOLD).astype(int)

print("\n=== Classification Report (Test Set Patient-Indépendant) ===")
print(classification_report(Y_test, y_pred))

cm = confusion_matrix(Y_test, y_pred)
print("Matrice de confusion :\n", cm)

if cm.shape == (2, 2):
    fn = cm[1, 0]
    fp = cm[0, 1]
    tp = cm[1, 1]
    tn = cm[0, 0]
    print(f"\n✅ True Positives (TP)  : {tp}")
    print(f"✅ True Negatives (TN)  : {tn}")
    print(f"⚠️ False Positives (FP) : {fp}")
    print(f"❌ False Negatives (FN) : {fn}")

# ============================
# SAUVEGARDE DU NOUVEAU MODÈLE
# ============================
model.save(MODEL_SAVE_PATH)
print(f"\n💾 Nouveau modèle sauvegardé sous : {MODEL_SAVE_PATH}")
