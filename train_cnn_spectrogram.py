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
INPUT_DIR = os.path.join(BASE_DIR, "data", "preprocessed")
MODEL_SAVE_PATH = os.path.join(BASE_DIR, "models", "cnn_v4_spectrogram.keras")

os.makedirs(os.path.join(BASE_DIR, "models"), exist_ok=True)

test_patients = ["eeg20", "eeg50", "eeg17", "eeg49"]

# ============================
# LOAD SPECTROGRAM DATA (20 PATIENTS SPLIT - v2 SPLIT INCHANGÉ)
# ============================
print("🔄 Chargement du dataset Spectrogramme (Split 20 Patients v2)...", flush=True)
X_train = np.load(os.path.join(SPLIT_DIR, "X_train_spectrogram.npy")).astype(np.float32)
Y_train = np.load(os.path.join(SPLIT_DIR, "Y_train.npy")).astype(np.int32)
X_test = np.load(os.path.join(SPLIT_DIR, "X_test_spectrogram.npy")).astype(np.float32)
Y_test = np.load(os.path.join(SPLIT_DIR, "Y_test.npy")).astype(np.int32)

print("\n--- STATISTIQUES DES DONNÉES SPECTROGRAMMES ---", flush=True)
print(f"X_train shape : {X_train.shape} | Crises: {int(np.sum(Y_train))} ({np.mean(Y_train)*100:.2f}%)", flush=True)
print(f"X_test shape  : {X_test.shape}  | Crises: {int(np.sum(Y_test))} ({np.mean(Y_test)*100:.2f}%)", flush=True)

input_shape = X_train.shape[1:]  # Ex: (33, 39, 21)
print(f"Forme d'entrée du CNN : {input_shape}", flush=True)

# ============================
# FOCAL LOSS (IDENTIQUE AUX VERSIONS PRÉCÉDENTES)
# ============================
def focal_loss(gamma=2., alpha=0.75):
    def loss(y_true, y_pred):
        y_pred = tf.clip_by_value(y_pred, 1e-7, 1 - 1e-7)
        pt = tf.where(tf.equal(y_true, 1), y_pred, 1 - y_pred)
        return -alpha * tf.pow(1. - pt, gamma) * tf.math.log(pt)
    return loss

# ============================
# ARCHITECTURE CNN ADAPTÉE AUX SPECTROGRAMMES (freq_bins, time_bins, 21)
# ============================
model = models.Sequential([
    layers.Input(shape=input_shape),

    layers.Conv2D(16, (3, 3), padding='same', activation='relu'),
    layers.BatchNormalization(),
    layers.MaxPool2D((2, 2)),
    layers.Dropout(0.2),

    layers.Conv2D(32, (3, 3), padding='same', activation='relu'),
    layers.BatchNormalization(),
    layers.MaxPool2D((2, 2)),
    layers.Dropout(0.25),

    layers.Conv2D(64, (3, 3), padding='same', activation='relu'),
    layers.BatchNormalization(),
    layers.MaxPool2D((2, 2)),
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
# ENTRAÎNEMENT
# ============================
early_stop = tf.keras.callbacks.EarlyStopping(
    monitor="val_loss", patience=5, restore_best_weights=True
)

print("\n🚀 Entraînement du modèle CNN v4 Spectrogramme sur le split 20 patients...", flush=True)
model.fit(
    X_train, Y_train,
    validation_split=0.2,
    epochs=30,
    batch_size=16,
    callbacks=[early_stop]
)

# Sauvegarde sous le nom v4
model.save(MODEL_SAVE_PATH)
print(f"\n💾 Modèle v4 Spectrogramme sauvegardé sous : {MODEL_SAVE_PATH}", flush=True)

# ============================
# ÉVALUATION ET BALAYAGE DES SEUILS (TEST SET SPECTROGRAMME)
# ============================
print("\n📊 Évaluation et balayage des seuils sur le jeu de test v4 Spectrogramme...", flush=True)
y_prob = model.predict(X_test, batch_size=64).ravel()
auc_score_v4 = roc_auc_score(Y_test, y_prob)

thresholds = [0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.90, 0.95]

print("\n" + "=" * 90, flush=True)
print("=== BALAYAGE DE SEUILS GLOBAL (v4 Spectrogramme) ===", flush=True)
print(f"{'Seuil':<8} | {'TP':<6} | {'TN':<6} | {'FP':<6} | {'FN':<6} | {'Recall (%)':<11} | {'Precision (%)':<13} | {'Taux FP (%)':<11}", flush=True)
print("=" * 90, flush=True)

best_th_v4 = None
best_fp_v4 = float('inf')

for th in thresholds:
    y_pred = (y_prob >= th).astype(int)
    cm = confusion_matrix(Y_test, y_pred, labels=[0, 1])
    tn, fp, fn, tp = cm.ravel()
    
    rec = recall_score(Y_test, y_pred, zero_division=0) * 100
    prec = precision_score(Y_test, y_pred, zero_division=0) * 100
    fp_rate = (fp / (fp + tn)) * 100 if (fp + tn) > 0 else 0
    
    if rec >= 90.0 and fp_rate < best_fp_v4:
        best_fp_v4 = fp_rate
        best_th_v4 = th
        
    tag = "⭐ (Recommandé)" if rec >= 90.0 and th == best_th_v4 else ""
    print(f"{th:<8.2f} | {tp:<6} | {tn:<6} | {fp:<6} | {fn:<6} | {rec:<11.2f} | {prec:<13.2f} | {fp_rate:<11.2f} {tag}", flush=True)

print("=" * 90, flush=True)
print(f"📊 AUC Globale V4 (Spectrogramme) : {auc_score_v4:.4f}", flush=True)

# ============================
# DÉCOMPOSITION PAR PATIENT DE TEST (v4 Spectrogramme - Seuil 0.35)
# ============================
print("\n" + "=" * 115, flush=True)
print("=== DIAGNOSTIC PAR PATIENT DE TEST (v4 Spectrogramme - Seuil 0.35) ===", flush=True)
header = f"{'Patient':<8} | {'Total Segments':<15} | {'Crises Réelles':<15} | {'TP':<6} | {'FN':<6} | {'FP':<6} | {'TN':<6} | {'Recall (%)':<10} | {'Precision (%)':<12} | {'Taux FP (%)':<11} | {'AUC':<6}"
print(header, flush=True)
print("-" * len(header), flush=True)

# Découpage par patient du test set
import scipy.signal as signal
EPSILON = 1e-6

for p in test_patients:
    Xp_raw = np.load(os.path.join(INPUT_DIR, f"{p}_segments.npy")).astype(np.float32)
    Yp = np.load(os.path.join(INPUT_DIR, f"{p}_labels_segments.npy")).astype(np.int32)
    
    # Générer le spectrogramme du patient de test
    if Xp_raw.ndim == 4 and Xp_raw.shape[-1] == 1:
        Xp_raw = np.squeeze(Xp_raw, axis=-1)
    _, _, Sxx_p = signal.spectrogram(Xp_raw, fs=256, nperseg=64, noverlap=32, axis=-1)
    Xp_spec = np.log10(Sxx_p + EPSILON).transpose(0, 2, 3, 1).astype(np.float32)
    
    probs_p = model.predict(Xp_spec, batch_size=64, verbose=0).ravel()
    preds_p = (probs_p >= 0.35).astype(int)
    
    tp = int(np.sum((preds_p == 1) & (Yp == 1)))
    fn = int(np.sum((preds_p == 0) & (Yp == 1)))
    fp = int(np.sum((preds_p == 1) & (Yp == 0)))
    tn = int(np.sum((preds_p == 0) & (Yp == 0)))
    
    real_sz = int(np.sum(Yp))
    total_seg = len(Yp)
    recall = (tp / real_sz * 100) if real_sz > 0 else 0.0
    prec = (tp / (tp + fp) * 100) if (tp + fp) > 0 else 0.0
    fp_rate = (fp / (fp + tn) * 100) if (fp + tn) > 0 else 0.0
    
    p_auc = roc_auc_score(Yp, probs_p) if len(np.unique(Yp)) > 1 else float('nan')
    p_auc_str = f"{p_auc:.4f}" if not np.isnan(p_auc) else "N/A"
    
    print(f"{p:<8} | {total_seg:<15d} | {real_sz:<15d} | {tp:<6d} | {fn:<6d} | {fp:<6d} | {tn:<6d} | {recall:<10.2f}% | {prec:<12.2f}% | {fp_rate:<11.2f}% | {p_auc_str:<6}", flush=True)

print("-" * len(header), flush=True)
