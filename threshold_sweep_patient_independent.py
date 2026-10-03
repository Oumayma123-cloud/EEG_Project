import os
import sys
import numpy as np
import tensorflow as tf
from sklearn.metrics import confusion_matrix, recall_score, precision_score, roc_auc_score, roc_curve

# Force UTF-8 stdout encoding on Windows
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

# ============================
# PATHS
# ============================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SPLIT_DIR = os.path.join(BASE_DIR, "data", "preprocessed_patient_split")
MODEL_PATH = os.path.join(BASE_DIR, "models", "cnn_clinique_patient_independent.keras")

# ============================
# LOAD DATA & MODEL
# ============================
print("🔄 Loading patient-independent split test data...")
X_test = np.load(os.path.join(SPLIT_DIR, "X_test.npy")).astype(np.float32)
Y_test = np.load(os.path.join(SPLIT_DIR, "Y_test.npy")).astype(np.int32)

# Ensure channel axis is present (21, 1280, 1)
if X_test.ndim == 3:
    X_test = X_test[..., np.newaxis]

print(f"X_test shape : {X_test.shape}")
print(f"Y_test shape : {Y_test.shape} (Crises: {np.sum(Y_test == 1)}, Normaux: {np.sum(Y_test == 0)})")

print(f"\n📦 Loading model from {MODEL_PATH}...")
# Focal loss dynamic mapping if needed
def focal_loss(gamma=2., alpha=0.75):
    def loss(y_true, y_pred):
        y_pred = tf.clip_by_value(y_pred, 1e-7, 1 - 1e-7)
        pt = tf.where(tf.equal(y_true, 1), y_pred, 1 - y_pred)
        return -alpha * tf.pow(1. - pt, gamma) * tf.math.log(pt)
    return loss

model = tf.keras.models.load_model(MODEL_PATH, custom_objects={'loss': focal_loss()})

# ============================
# PREDICT PROBABILITIES ONCE
# ============================
print("\n⚙️ Calculating predicted probabilities...")
y_prob = model.predict(X_test, batch_size=32).ravel()

# Calculate ROC and AUC
auc_score = roc_auc_score(Y_test, y_prob)
print(f"\n📈 ROC AUC Score : {auc_score:.4f}")

# ============================
# THRESHOLD SWEEP
# ============================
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
    
    # Check clinical criteria: Recall >= 90%
    is_valid = rec >= 90.0
    if is_valid and fp_rate < best_fp_rate:
        best_fp_rate = fp_rate
        best_threshold = th
        
    tag = "⭐ (Recommandé)" if is_valid and th == best_threshold else ""
    print(f"{th:<8.2f} | {tp:<6} | {tn:<6} | {fp:<6} | {fn:<6} | {rec:<11.2f} | {prec:<13.2f} | {fp_rate:<11.2f} {tag}")

print("=" * 90)
print(f"\n✅ Seuil recommandé (Recall >= 90% et FP minimisé) : {best_threshold:.2f}")
print(f"📊 AUC Globale : {auc_score:.4f}")
