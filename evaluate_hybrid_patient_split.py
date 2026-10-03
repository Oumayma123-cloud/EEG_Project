import os
import sys
import numpy as np
import tensorflow as tf
from sklearn.metrics import roc_auc_score, recall_score, precision_score, confusion_matrix

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

# Paths
MODEL_PATH = "models/hybrid_cnn_lstm.keras"
DATA_DIR = "data/preprocessed_patient_split"
PATIENT_DIR = "data/preprocessed"

print(f"📦 Loading Hybrid model from {MODEL_PATH}...")
model = tf.keras.models.load_model(MODEL_PATH, compile=False)
model.summary()

print(f"\n🔄 Loading patient-independent test set from {DATA_DIR}...")
X_test = np.load(os.path.join(DATA_DIR, "X_test.npy")).astype(np.float32)
Y_test = np.load(os.path.join(DATA_DIR, "Y_test.npy")).astype(np.int32)

if X_test.ndim == 3:
    X_test = X_test[..., np.newaxis]

print(f"X_test shape: {X_test.shape}, Y_test shape: {Y_test.shape}")
print(f"Total test seizures: {np.sum(Y_test)} / {len(Y_test)} ({np.mean(Y_test)*100:.2f}%)")

print("\n🚀 Running predictions with Hybrid model...")
probs = model.predict(X_test, batch_size=64, verbose=1).ravel()

# 1. Global Threshold Sweep
thresholds = [0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.90, 0.95]

print("\n" + "=" * 90)
print("=== BALAYAGE DE SEUILS GLOBAL (Modèle Hybride CNN+LSTM sur Test Patient-Indépendant) ===")
print(f"{'Seuil':<8} | {'TP':<6} | {'TN':<6} | {'FP':<6} | {'FN':<6} | {'Recall (%)':<11} | {'Precision (%)':<13} | {'Taux FP (%)':<11}")
print("=" * 90)

for t in thresholds:
    preds = (probs >= t).astype(int)
    tp = int(np.sum((preds == 1) & (Y_test == 1)))
    tn = int(np.sum((preds == 0) & (Y_test == 0)))
    fp = int(np.sum((preds == 1) & (Y_test == 0)))
    fn = int(np.sum((preds == 0) & (Y_test == 1)))
    
    recall = (tp / (tp + fn) * 100) if (tp + fn) > 0 else 0.0
    precision = (tp / (tp + fp) * 100) if (tp + fp) > 0 else 0.0
    fp_rate = (fp / (fp + tn) * 100) if (fp + tn) > 0 else 0.0
    
    print(f"{t:<8.2f} | {tp:<6d} | {tn:<6d} | {fp:<6d} | {fn:<6d} | {recall:<11.2f} | {precision:<13.2f} | {fp_rate:<11.2f}")

print("=" * 90)

global_auc = roc_auc_score(Y_test, probs)
print(f"📊 AUC Globale Modèle Hybride CNN+LSTM : {global_auc:.4f}\n")

# 2. Per-patient Breakdown at threshold 0.35
test_patients = ["eeg20", "eeg50", "eeg17", "eeg49"]
target_threshold = 0.35

print("=" * 115)
print(f"=== DIAGNOSTIC PAR PATIENT DE TEST (Modèle Hybride CNN+LSTM - Seuil {target_threshold}) ===")
header = f"{'Patient':<8} | {'Total Segments':<15} | {'Crises Réelles':<15} | {'TP':<6} | {'FN':<6} | {'FP':<6} | {'TN':<6} | {'Recall (%)':<11} | {'Precision (%)':<13} | {'Taux FP (%)':<11} | {'AUC':<6}"
print(header)
print("-" * len(header))

idx_start = 0
for p in test_patients:
    Xp = np.load(os.path.join(PATIENT_DIR, f"{p}_segments.npy")).astype(np.float32)
    Yp = np.load(os.path.join(PATIENT_DIR, f"{p}_labels_segments.npy")).astype(np.int32)
    n_p = len(Yp)
    
    p_probs = probs[idx_start:idx_start + n_p]
    idx_start += n_p
    
    preds = (p_probs >= target_threshold).astype(int)
    
    tp = int(np.sum((preds == 1) & (Yp == 1)))
    fn = int(np.sum((preds == 0) & (Yp == 1)))
    fp = int(np.sum((preds == 1) & (Yp == 0)))
    tn = int(np.sum((preds == 0) & (Yp == 0)))
    
    real_sz = int(np.sum(Yp))
    total_seg = len(Yp)
    recall = (tp / real_sz * 100) if real_sz > 0 else 0.0
    prec = (tp / (tp + fp) * 100) if (tp + fp) > 0 else 0.0
    fp_rate = (fp / (fp + tn) * 100) if (fp + tn) > 0 else 0.0
    
    p_auc = roc_auc_score(Yp, p_probs) if len(np.unique(Yp)) > 1 else float('nan')
    p_auc_str = f"{p_auc:.4f}" if not np.isnan(p_auc) else "N/A"
    
    print(f"{p:<8} | {total_seg:<15d} | {real_sz:<15d} | {tp:<6d} | {fn:<6d} | {fp:<6d} | {tn:<6d} | {recall:<11.2f}% | {prec:<13.2f}% | {fp_rate:<11.2f}% | {p_auc_str:<6}")

print("-" * len(header))
