import os
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.gridspec as gridspec
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    classification_report, confusion_matrix,
    precision_recall_curve, roc_curve, auc
)
import tensorflow as tf

# ============================
# PATHS
# ============================
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DATA_X_PATH   = os.path.join(BASE_DIR, "data", "preprocessed", "X_total.npy")
DATA_Y_PATH   = os.path.join(BASE_DIR, "data", "preprocessed", "Y_total.npy")
CNN_MODEL_PATH  = os.path.join(BASE_DIR, "models", "cnn_clinique_best.keras")
LSTM_MODEL_PATH = os.path.join(BASE_DIR, "models", "lstm_model.keras")
OUTPUT_DIR    = os.path.join(BASE_DIR, "results")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# ============================
# LOAD DATA
# ============================
print("🔄 Loading data...")
X = np.load(DATA_X_PATH)
Y = np.load(DATA_Y_PATH)
X = X[..., np.newaxis]

_, X_test, _, Y_test = train_test_split(
    X, Y, test_size=0.20, stratify=Y, random_state=42
)

# ============================
# LOAD MODELS
# ============================
print("📦 Loading models...")
cnn_model  = tf.keras.models.load_model(CNN_MODEL_PATH, compile=False)
lstm_model = tf.keras.models.load_model(LSTM_MODEL_PATH, compile=False)
_ = cnn_model.predict(X_test[:1])

# ============================
# PREDICTIONS
# ============================
print("🧠 Computing predictions...")

# CNN
y_prob_cnn  = cnn_model.predict(X_test).ravel()
y_pred_cnn  = (y_prob_cnn > 0.25).astype(int)

# LSTM
feature_extractor = tf.keras.Model(
    inputs=cnn_model.inputs,
    outputs=cnn_model.layers[-2].output
)
X_feat = feature_extractor.predict(X_test)
X_feat = X_feat.reshape((X_feat.shape[0], 1, X_feat.shape[1]))
y_prob_lstm = lstm_model.predict(X_feat).ravel()
y_pred_lstm = (y_prob_lstm > 0.25).astype(int)

# Hybride (configuration finale)
ZONE_SURE  = 0.40
LSTM_SEUIL = 0.03

y_final = y_pred_cnn.copy()
for i in range(len(Y_test)):
    if y_prob_cnn[i] >= ZONE_SURE:
        y_final[i] = 1
        continue
    if y_pred_cnn[i] == 1 and y_prob_cnn[i] < ZONE_SURE:
        if y_prob_lstm[i] < LSTM_SEUIL:
            y_final[i] = 0

# score hybride pour courbes
y_prob_hybrid = 0.8 * y_prob_cnn + 0.2 * y_prob_lstm

# ============================
# MÉTRIQUES
# ============================
def get_metrics(y_true, y_pred, y_prob):
    cm = confusion_matrix(y_true, y_pred)
    tn, fp, fn, tp = cm.ravel()
    recall    = tp / (tp + fn)
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    f1        = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0
    accuracy  = (tp + tn) / (tp + tn + fp + fn)
    fpr, tpr, _ = roc_curve(y_true, y_prob)
    roc_auc   = auc(fpr, tpr)
    return {
        "cm": cm, "fn": fn, "fp": fp, "tp": tp, "tn": tn,
        "recall": recall, "precision": precision,
        "f1": f1, "accuracy": accuracy,
        "fpr": fpr, "tpr": tpr, "auc": roc_auc
    }

m_cnn    = get_metrics(Y_test, y_pred_cnn,  y_prob_cnn)
m_lstm   = get_metrics(Y_test, y_pred_lstm, y_prob_lstm)
m_hybrid = get_metrics(Y_test, y_final,     y_prob_hybrid)

# ============================
# AFFICHAGE CONSOLE
# ============================
print("\n" + "="*55)
print("          ÉVALUATION COMPLÈTE — 3 MODÈLES")
print("="*55)

for name, m in [("CNN seul", m_cnn), ("LSTM seul", m_lstm), ("Hybride CNN+LSTM", m_hybrid)]:
    print(f"\n{'─'*40}")
    print(f"  {name}")
    print(f"{'─'*40}")
    print(f"  FN (crises ratées)   : {m['fn']}")
    print(f"  FP (fausses alertes) : {m['fp']}")
    print(f"  Recall               : {m['recall']:.4f}  ({m['recall']*100:.1f}%)")
    print(f"  Precision            : {m['precision']:.4f}  ({m['precision']*100:.1f}%)")
    print(f"  F1-score             : {m['f1']:.4f}")
    print(f"  Accuracy             : {m['accuracy']:.4f}  ({m['accuracy']*100:.1f}%)")
    print(f"  AUC-ROC              : {m['auc']:.4f}")

print("\n" + "="*55)
print("  AMÉLIORATION HYBRIDE vs CNN")
print("="*55)
print(f"  FN  : {m_cnn['fn']} → {m_hybrid['fn']}  ({m_hybrid['fn']-m_cnn['fn']:+d})")
print(f"  FP  : {m_cnn['fp']} → {m_hybrid['fp']}  réduction de {((m_cnn['fp']-m_hybrid['fp'])/m_cnn['fp']*100):.1f}%")
print(f"  AUC : {m_cnn['auc']:.4f} → {m_hybrid['auc']:.4f}")

# ============================
# VISUALISATIONS
# ============================
print("\n📊 Generating plots...")

fig = plt.figure(figsize=(18, 12))
fig.suptitle("Évaluation complète — CNN vs LSTM vs Hybride CNN+LSTM", fontsize=15, fontweight='bold', y=0.98)
gs = gridspec.GridSpec(2, 3, figure=fig, hspace=0.45, wspace=0.35)

colors = ['#E24B4A', '#378ADD', '#1D9E75']
models = ['CNN seul', 'LSTM seul', 'Hybride']

# ── 1. Matrices de confusion (3 subplots)
for idx, (name, m) in enumerate([("CNN seul", m_cnn), ("LSTM seul", m_lstm), ("Hybride CNN+LSTM", m_hybrid)]):
    ax = fig.add_subplot(gs[0, idx])
    cm = m["cm"]
    im = ax.imshow(cm, cmap='Blues')
    ax.set_xticks([0, 1])
    ax.set_yticks([0, 1])
    ax.set_xticklabels(['Prédit 0', 'Prédit 1'], fontsize=10)
    ax.set_yticklabels(['Réel 0', 'Réel 1'], fontsize=10)
    ax.set_title(name, fontsize=11, fontweight='bold', pad=10)
    for i in range(2):
        for j in range(2):
            ax.text(j, i, str(cm[i, j]),
                    ha='center', va='center',
                    fontsize=13, fontweight='bold',
                    color='white' if cm[i, j] > cm.max()/2 else 'black')
    plt.colorbar(im, ax=ax, fraction=0.046, pad=0.04)

# ── 2. Comparaison FN / FP
ax2 = fig.add_subplot(gs[1, 0])
fn_vals = [m_cnn['fn'], m_lstm['fn'], m_hybrid['fn']]
fp_vals = [m_cnn['fp'], m_lstm['fp'], m_hybrid['fp']]
x = np.arange(3)
w = 0.35
bars1 = ax2.bar(x - w/2, fn_vals, w, label='FN — crises ratées',   color='#F09595', edgecolor='#E24B4A', linewidth=1.2)
bars2 = ax2.bar(x + w/2, fp_vals, w, label='FP — fausses alertes', color='#85B7EB', edgecolor='#378ADD', linewidth=1.2)
for bar in bars1:
    ax2.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 3,
             str(int(bar.get_height())), ha='center', va='bottom', fontsize=10, fontweight='bold')
for bar in bars2:
    ax2.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 3,
             str(int(bar.get_height())), ha='center', va='bottom', fontsize=10, fontweight='bold')
ax2.set_xticks(x)
ax2.set_xticklabels(models, fontsize=10)
ax2.set_title("Comparaison FN / FP", fontsize=11, fontweight='bold')
ax2.legend(fontsize=9)
ax2.set_ylabel("Nombre")
ax2.grid(axis='y', alpha=0.3)

# ── 3. Métriques globales
ax3 = fig.add_subplot(gs[1, 1])
metrics_names = ['Recall', 'Precision', 'F1', 'Accuracy']
cnn_vals    = [m_cnn['recall'],    m_cnn['precision'],    m_cnn['f1'],    m_cnn['accuracy']]
lstm_vals   = [m_lstm['recall'],   m_lstm['precision'],   m_lstm['f1'],   m_lstm['accuracy']]
hybrid_vals = [m_hybrid['recall'], m_hybrid['precision'], m_hybrid['f1'], m_hybrid['accuracy']]
x2 = np.arange(len(metrics_names))
w2 = 0.25
ax3.bar(x2 - w2,   cnn_vals,    w2, label='CNN',    color='#F09595', edgecolor='#E24B4A', linewidth=1)
ax3.bar(x2,        lstm_vals,   w2, label='LSTM',   color='#85B7EB', edgecolor='#378ADD', linewidth=1)
ax3.bar(x2 + w2,   hybrid_vals, w2, label='Hybride',color='#5DCAA5', edgecolor='#1D9E75', linewidth=1)
ax3.set_xticks(x2)
ax3.set_xticklabels(metrics_names, fontsize=10)
ax3.set_ylim(0.5, 1.05)
ax3.set_title("Métriques globales", fontsize=11, fontweight='bold')
ax3.legend(fontsize=9)
ax3.set_ylabel("Score")
ax3.grid(axis='y', alpha=0.3)

# ── 4. Courbe ROC
ax4 = fig.add_subplot(gs[1, 2])
for name, m, color in zip(models, [m_cnn, m_lstm, m_hybrid], colors):
    ax4.plot(m['fpr'], m['tpr'], color=color, linewidth=2,
             label=f"{name} (AUC={m['auc']:.3f})")
ax4.plot([0,1],[0,1],'k--', linewidth=1, alpha=0.5)
ax4.set_xlabel("Taux faux positifs", fontsize=10)
ax4.set_ylabel("Taux vrais positifs (Recall)", fontsize=10)
ax4.set_title("Courbe ROC", fontsize=11, fontweight='bold')
ax4.legend(fontsize=9)
ax4.grid(alpha=0.3)

# ── Save
output_path = os.path.join(OUTPUT_DIR, "evaluation_complete.png")
plt.savefig(output_path, dpi=150, bbox_inches='tight')
plt.show()

print(f"\n✅ Figure sauvegardée : {output_path}")
print("\n🏆 Évaluation terminée !")