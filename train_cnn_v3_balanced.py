import os
import sys
import json
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models
from sklearn.metrics import confusion_matrix, recall_score, precision_score, roc_auc_score
from sklearn.utils.class_weight import compute_class_weight

# Forcer l'encodage stdout en UTF-8 sur Windows
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

# ============================
# PATHS & CONFIGURATION
# ============================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INPUT_DIR = os.path.join(BASE_DIR, "data", "preprocessed")
SPLIT_DIR = os.path.join(BASE_DIR, "data", "preprocessed_patient_split")
MODEL_SAVE_PATH = os.path.join(BASE_DIR, "models", "cnn_v3_balanced.keras")

os.makedirs(os.path.join(BASE_DIR, "models"), exist_ok=True)

all_patients = [
    "eeg1", "eeg3", "eeg10", "eeg11", "eeg13", "eeg17", "eeg20", "eeg25",
    "eeg28", "eeg29", "eeg30", "eeg32", "eeg36", "eeg38", "eeg40", "eeg41",
    "eeg43", "eeg49", "eeg50", "eeg64"
]
test_patients = ["eeg20", "eeg50", "eeg17", "eeg49"]
train_patients = [p for p in all_patients if p not in test_patients]

# ============================
# CHARGEMENT ET SOUS-ÉCHANTILLONNAGE D'EEG41
# ============================
print("🔄 Chargement et rééquilibrage de l'entraînement (Réduction de la dominance d'eeg41)...")

np.random.seed(42) # Reproductibilité fixée

X_train_list, Y_train_list = [], []
train_patient_stats = {}

for p in train_patients:
    Xp = np.load(os.path.join(INPUT_DIR, f"{p}_segments.npy")).astype(np.float32)
    Yp = np.load(os.path.join(INPUT_DIR, f"{p}_labels_segments.npy")).astype(np.int32)
    
    if p == "eeg41":
        # Identifier segments normaux (0) et crises (1)
        idx_norm = np.where(Yp == 0)[0]
        idx_sz = np.where(Yp == 1)[0]
        
        # Sous-échantillonner 400 crises aléatoires parmi les 1900
        idx_sz_subsampled = np.random.choice(idx_sz, size=400, replace=False)
        
        # Combiner et mélanger les indices d'eeg41
        idx_kept = np.concatenate([idx_norm, idx_sz_subsampled])
        np.random.shuffle(idx_kept)
        
        Xp = Xp[idx_kept]
        Yp = Yp[idx_kept]
        print(f"  [Re-échantillonné] Patient eeg41: {len(Xp)} segments retenus (36 normaux + 400 crises, au lieu de 1900 crises)")
    else:
        print(f"  [Chargé direct]    Patient {p:<5}: {len(Xp):5d} segments, {int(np.sum(Yp)):4d} crises")
        
    X_train_list.append(Xp)
    Y_train_list.append(Yp)
    train_patient_stats[p] = {"total": len(Yp), "seizures": int(np.sum(Yp))}

X_train = np.concatenate(X_train_list, axis=0)
Y_train = np.concatenate(Y_train_list, axis=0)

# Load test set (Inchangé)
X_test = np.load(os.path.join(SPLIT_DIR, "X_test.npy")).astype(np.float32)
Y_test = np.load(os.path.join(SPLIT_DIR, "Y_test.npy")).astype(np.int32)

# Reshape (21, 1280, 1)
if X_train.ndim == 3:
    X_train = X_train[..., np.newaxis]
if X_test.ndim == 3:
    X_test = X_test[..., np.newaxis]

# ============================
# AFFICHAGE DE LA NOUVELLE RÉPARTITION DES CRISES EN TRAIN
# ============================
total_train_sz = int(np.sum(Y_train))
eeg41_sz = train_patient_stats["eeg41"]["seizures"]
eeg41_pct = (eeg41_sz / total_train_sz) * 100

print("\n" + "=" * 80)
print("📊 NOUVELLE RÉPARTITION DES CRISES PAR PATIENT D'ENTRAÎNEMENT (v3 Balanced)")
print("=" * 80)
print(f"{'Patient':<8} | {'Total Segments':<15} | {'Crises Retenues':<15} | {'% des Crises Train'}")
print("-" * 75)
for p in sorted(train_patients, key=lambda x: int(x.replace("eeg", ""))):
    st = train_patient_stats[p]
    pct = (st["seizures"] / total_train_sz) * 100
    print(f"{p:<8} | {st['total']:<15d} | {st['seizures']:<15d} | {pct:<15.2f}%")
print("-" * 75)
print(f"{'TOTAL':<8} | {len(Y_train):<15d} | {total_train_sz:<15d} | 100.00%")
print("=" * 80)
print(f"✅ Confirmation: eeg41 représente désormais {eeg41_pct:.2f}% des crises d'entraînement (contre ~55% auparavant) !\n")

# ============================
# CALCUL DU CLASS WEIGHT
# ============================
classes = np.unique(Y_train)
weights = compute_class_weight(class_weight="balanced", classes=classes, y=Y_train)
class_weight_dict = dict(zip(classes, weights))
print(f"⚖️ Class Weights calculés : {class_weight_dict}\n")

# ============================
# ARCHITECTURE ET PERTE (IDENTIQUES)
# ============================
def focal_loss(gamma=2., alpha=0.75):
    def loss(y_true, y_pred):
        y_pred = tf.clip_by_value(y_pred, 1e-7, 1 - 1e-7)
        pt = tf.where(tf.equal(y_true, 1), y_pred, 1 - y_pred)
        return -alpha * tf.pow(1. - pt, gamma) * tf.math.log(pt)
    return loss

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

early_stop = tf.keras.callbacks.EarlyStopping(
    monitor="val_loss", patience=5, restore_best_weights=True
)

# ============================
# ENTRAÎNEMENT DU MODÈLE V3
# ============================
print("🚀 Lancement de l'entraînement v3 (20 patients rééquilibré)...")
model.fit(
    X_train, Y_train,
    validation_split=0.2,
    epochs=30,
    batch_size=16,
    class_weight=class_weight_dict,
    callbacks=[early_stop]
)

model.save(MODEL_SAVE_PATH)
print(f"\n💾 Modèle v3 sauvegardé sous : {MODEL_SAVE_PATH}")

# ============================
# ÉVALUATION BALAYAGE DE SEUILS V3
# ============================
print("\n📊 Évaluation et balayage des seuils sur le jeu de test (v3)...")
y_prob = model.predict(X_test, batch_size=32).ravel()
auc_score_v3 = roc_auc_score(Y_test, y_prob)

thresholds = [0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.90, 0.95]

print("\n" + "=" * 90)
print("=== BALAYAGE DE SEUILS GLOBAL (v3 Balanced) ===")
print(f"{'Seuil':<8} | {'TP':<6} | {'TN':<6} | {'FP':<6} | {'FN':<6} | {'Recall (%)':<11} | {'Precision (%)':<13} | {'Taux FP (%)':<11}")
print("=" * 90)

best_th_v3 = None
best_fp_v3 = float('inf')

for th in thresholds:
    y_pred = (y_prob >= th).astype(int)
    cm = confusion_matrix(Y_test, y_pred, labels=[0, 1])
    tn, fp, fn, tp = cm.ravel()
    
    rec = recall_score(Y_test, y_pred, zero_division=0) * 100
    prec = precision_score(Y_test, y_pred, zero_division=0) * 100
    fp_rate = (fp / (fp + tn)) * 100 if (fp + tn) > 0 else 0
    
    if rec >= 90.0 and fp_rate < best_fp_v3:
        best_fp_v3 = fp_rate
        best_th_v3 = th
        
    tag = "⭐ (Recommandé)" if rec >= 90.0 and th == best_th_v3 else ""
    print(f"{th:<8.2f} | {tp:<6} | {tn:<6} | {fp:<6} | {fn:<6} | {rec:<11.2f} | {prec:<13.2f} | {fp_rate:<11.2f} {tag}")

print("=" * 90)
print(f"📊 AUC Globale V3 (20 patients rééquilibré) : {auc_score_v3:.4f}")

# ============================
# DÉCOMPOSITION PAR PATIENT DE TEST (V3 - Seuil 0.35)
# ============================
print("\n" + "=" * 115)
print("=== DIAGNOSTIC PAR PATIENT DE TEST (v3 Balanced - Seuil 0.35) ===")
header = f"{'Patient':<8} | {'Total Segments':<15} | {'Crises Réelles':<15} | {'TP':<6} | {'FN':<6} | {'FP':<6} | {'TN':<6} | {'Recall (%)':<10} | {'Precision (%)':<12} | {'Taux FP (%)':<11} | {'AUC':<6}"
print(header)
print("-" * len(header))

for p in test_patients:
    Xp = np.load(os.path.join(INPUT_DIR, f"{p}_segments.npy")).astype(np.float32)
    if Xp.ndim == 3:
        Xp = Xp[..., np.newaxis]
    Yp = np.load(os.path.join(INPUT_DIR, f"{p}_labels_segments.npy")).astype(np.int32)
    
    probs_p = model.predict(Xp, batch_size=64, verbose=0).ravel()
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
    
    print(f"{p:<8} | {total_seg:<15d} | {real_sz:<15d} | {tp:<6d} | {fn:<6d} | {fp:<6d} | {tn:<6d} | {recall:<10.2f}% | {prec:<12.2f}% | {fp_rate:<11.2f}% | {p_auc_str:<6}")

print("-" * len(header))
