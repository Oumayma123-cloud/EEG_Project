import os
import sys
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models
from sklearn.metrics import confusion_matrix, recall_score, precision_score, roc_auc_score

# Forcer l'encodage stdout en UTF-8 sur Windows
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

# ============================
# PATHS
# ============================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SPLIT_DIR = os.path.join(BASE_DIR, "data", "preprocessed_patient_split")
MODEL_SAVE_PATH = os.path.join(BASE_DIR, "models", "cnn_clinique_patient_independent_v2_20patients.keras")

os.makedirs(os.path.join(BASE_DIR, "models"), exist_ok=True)

# ============================
# LOAD DATA (20 PATIENTS SPLIT)
# ============================
print("🔄 Chargement du nouveau split patient-indépendant (20 Patients)...")
X_train = np.load(os.path.join(SPLIT_DIR, "X_train.npy")).astype(np.float32)
Y_train = np.load(os.path.join(SPLIT_DIR, "Y_train.npy")).astype(np.int32)
X_test = np.load(os.path.join(SPLIT_DIR, "X_test.npy")).astype(np.float32)
Y_test = np.load(os.path.join(SPLIT_DIR, "Y_test.npy")).astype(np.int32)

# Reshape pour ajouter le canal (21, 1280, 1)
if X_train.ndim == 3:
    X_train = X_train[..., np.newaxis]
if X_test.ndim == 3:
    X_test = X_test[..., np.newaxis]

print("\n--- STATISTIQUES DES DONNÉES DE CHARGEMENT ---")
print(f"X_train shape : {X_train.shape} | Crises: {int(np.sum(Y_train))} ({np.mean(Y_train)*100:.2f}%)")
print(f"X_test shape  : {X_test.shape}  | Crises: {int(np.sum(Y_test))} ({np.mean(Y_test)*100:.2f}%)")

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
# MODEL (CNN CLASSIQUE - ARCHITECTURE IDENTIQUE)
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

print("\n🚀 Entraînement du modèle CNN v2 sur le split 20 patients...")
model.fit(
    X_train, Y_train,
    validation_split=0.2,
    epochs=30,
    batch_size=16,
    callbacks=[early_stop]
)

# Sauvegarde sous le nouveau nom v2
model.save(MODEL_SAVE_PATH)
print(f"\n💾 Nouveau modèle V2 sauvegardé sous : {MODEL_SAVE_PATH}")

# ============================
# ÉVALUATION ET BALAYAGE DES SEUILS (TEST SET 20 PATIENTS)
# ============================
print("\n📊 Évaluation et balayage des seuils sur l'ensemble de test v2 (4 patients)...")
y_prob = model.predict(X_test, batch_size=32).ravel()

auc_score = roc_auc_score(Y_test, y_prob)

thresholds = [0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.90, 0.95]

print("\n" + "=" * 90)
print(f"{'Seuil':<8} | {'TP':<6} | {'TN':<6} | {'FP':<6} | {'FN':<6} | {'Recall (%)':<11} | {'Precision (%)':<13} | {'Taux FP (%)':<11}")
print("=" * 90)

best_threshold = None
best_fp_rate = float('inf')

for th in thresholds:
    y_pred = (y_prob >= th).astype(int)
    cm = confusion_matrix(Y_test, y_pred, labels=[0, 1])
    tn, fp, fn, tp = cm.ravel()
    
    rec = recall_score(Y_test, y_pred, zero_division=0) * 100
    prec = precision_score(Y_test, y_pred, zero_division=0) * 100
    fp_rate = (fp / (fp + tn)) * 100 if (fp + tn) > 0 else 0
    
    is_valid = rec >= 90.0
    if is_valid and fp_rate < best_fp_rate:
        best_fp_rate = fp_rate
        best_threshold = th
        
    tag = "⭐ (Recommandé)" if is_valid and th == best_threshold else ""
    print(f"{th:<8.2f} | {tp:<6} | {tn:<6} | {fp:<6} | {fn:<6} | {rec:<11.2f} | {prec:<13.2f} | {fp_rate:<11.2f} {tag}")

print("=" * 90)
print(f"\n✅ Seuil recommandé (Recall >= 90% et FP minimisé) : {best_threshold if best_threshold is None else f'{best_threshold:.2f}'}")
print(f"📊 AUC Globale V2 (20 patients) : {auc_score:.4f}")
