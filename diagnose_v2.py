import os
import json
import sys
import numpy as np
import tensorflow as tf
from sklearn.metrics import recall_score, precision_score, roc_auc_score

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

INPUT_DIR = "data/preprocessed"
MODEL_PATH = "models/cnn_clinique_patient_independent_v2_20patients.keras"
test_patients = ["eeg20", "eeg50", "eeg17", "eeg49"]

print(f"Loading model from {MODEL_PATH}...")
model = tf.keras.models.load_model(MODEL_PATH, compile=False)

threshold = 0.35

print(f"\n=== DIAGNOSTIC PAR PATIENT (v2 - Seuil {threshold}) ===")
header = f"{'Patient':<8} | {'Total Segments':<15} | {'Crises Réelles':<15} | {'TP':<6} | {'FN':<6} | {'FP':<6} | {'TN':<6} | {'Recall (%)':<10} | {'Precision (%)':<12} | {'Taux FP (%)':<11} | {'AUC':<6}"
print(header)
print("-" * len(header))

all_probs = []
all_true = []

for p in test_patients:
    Xp = np.load(os.path.join(INPUT_DIR, f"{p}_segments.npy")).astype(np.float32)
    if Xp.ndim == 3:
        Xp = Xp[..., np.newaxis]
    Yp = np.load(os.path.join(INPUT_DIR, f"{p}_labels_segments.npy")).astype(np.int32)
    
    probs = model.predict(Xp, batch_size=64, verbose=0).ravel()
    preds = (probs >= threshold).astype(int)
    
    all_probs.extend(probs)
    all_true.extend(Yp)
    
    tp = int(np.sum((preds == 1) & (Yp == 1)))
    fn = int(np.sum((preds == 0) & (Yp == 1)))
    fp = int(np.sum((preds == 1) & (Yp == 0)))
    tn = int(np.sum((preds == 0) & (Yp == 0)))
    
    real_sz = int(np.sum(Yp))
    total_seg = len(Yp)
    recall = (tp / real_sz * 100) if real_sz > 0 else 0.0
    prec = (tp / (tp + fp) * 100) if (tp + fp) > 0 else 0.0
    fp_rate = (fp / (fp + tn) * 100) if (fp + tn) > 0 else 0.0
    
    p_auc = roc_auc_score(Yp, probs) if len(np.unique(Yp)) > 1 else float('nan')
    p_auc_str = f"{p_auc:.4f}" if not np.isnan(p_auc) else "N/A"
    
    print(f"{p:<8} | {total_seg:<15d} | {real_sz:<15d} | {tp:<6d} | {fn:<6d} | {fp:<6d} | {tn:<6d} | {recall:<10.2f}% | {prec:<12.2f}% | {fp_rate:<11.2f}% | {p_auc_str:<6}", flush=True)

print("-" * len(header), flush=True)
