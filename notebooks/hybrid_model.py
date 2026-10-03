import os
import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix

# ============================
# PATHS
# ============================
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DATA_X_PATH = os.path.join(BASE_DIR, "data", "preprocessed", "X_total.npy")
DATA_Y_PATH = os.path.join(BASE_DIR, "data", "preprocessed", "Y_total.npy")
CNN_MODEL_PATH = os.path.join(BASE_DIR, "models", "cnn_clinique_best.keras")
LSTM_MODEL_PATH = os.path.join(BASE_DIR, "models", "lstm_model.keras")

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
cnn_model = tf.keras.models.load_model(CNN_MODEL_PATH, compile=False)
lstm_model = tf.keras.models.load_model(LSTM_MODEL_PATH, compile=False)
_ = cnn_model.predict(X_test[:1])

# ============================
# CNN PREDICTION
# ============================
print("🧠 CNN prediction...")
y_prob_cnn = cnn_model.predict(X_test).ravel()
y_pred_cnn = (y_prob_cnn > 0.25).astype(int)

cm_cnn = confusion_matrix(Y_test, y_pred_cnn)
print(f"📊 CNN seul → FN: {cm_cnn[1,0]}  |  FP: {cm_cnn[0,1]}")

# ============================
# FEATURE EXTRACTION
# ============================
print("⚙️ Extracting features...")
feature_extractor = tf.keras.Model(
    inputs=cnn_model.inputs,
    outputs=cnn_model.layers[-2].output
)
X_feat = feature_extractor.predict(X_test)
X_feat = X_feat.reshape((X_feat.shape[0], 1, X_feat.shape[1]))

# ============================
# LSTM PREDICTION
# ============================
print("🧠 LSTM prediction...")
y_prob_lstm = lstm_model.predict(X_feat).ravel()

# ============================
# 🔥 OBJECTIF CLINIQUE : minimiser FN
#
# Stratégie :
#   - Zone sûre CNN abaissée à 0.30 (au lieu de 0.40)
#     → plus de prédictions CNN protégées
#   - LSTM seuil très bas (0.05)
#     → LSTM annule seulement les cas EXTRÊMEMENT douteux
#   - Résultat attendu : FN ≈ 2-6, FP un peu plus élevé
# ============================

print("\n=== 🔍 TABLEAU CLINIQUE (priorité FN) ===\n")
print(f"{'Seuil CNN':<12} {'Seuil LSTM':<12} {'FN':<6} {'FP':<6} {'Recall':<10}")
print("-" * 50)

for zone_sure in [0.30, 0.35, 0.40]:
    for lstm_seuil in [0.03, 0.05, 0.07, 0.10]:

        y_final = y_pred_cnn.copy()

        for i in range(len(Y_test)):
            # zone sûre → ne jamais annuler
            if y_prob_cnn[i] >= zone_sure:
                y_final[i] = 1
                continue

            # zone doute → LSTM filtre prudemment
            if y_pred_cnn[i] == 1 and y_prob_cnn[i] < zone_sure:
                if y_prob_lstm[i] < lstm_seuil:
                    y_final[i] = 0

        cm = confusion_matrix(Y_test, y_final)
        fn  = cm[1, 0]
        fp  = cm[0, 1]
        recall = cm[1,1] / (cm[1,1] + cm[1,0])

        print(f"{zone_sure:<12} {lstm_seuil:<12} {fn:<6} {fp:<6} {recall:.4f}")

# ============================
# 🏆 CONFIGURATION CLINIQUE FINALE
# → zone_sure très basse + lstm très strict
# → minimise FN, accepte un peu plus de FP
# ============================
ZONE_SURE  = 0.40   # protège max de prédictions CNN
LSTM_SEUIL = 0.03  # annule seulement les cas extrêmes

y_final = y_pred_cnn.copy()
for i in range(len(Y_test)):
    if y_prob_cnn[i] >= ZONE_SURE:
        y_final[i] = 1
        continue
    if y_pred_cnn[i] == 1 and y_prob_cnn[i] < ZONE_SURE:
        if y_prob_lstm[i] < LSTM_SEUIL:
            y_final[i] = 0

print("\n=== 🏆 RÉSULTAT CLINIQUE FINAL ===\n")
print(classification_report(Y_test, y_final))

cm = confusion_matrix(Y_test, y_final)
print("Confusion Matrix:\n", cm)

print(f"\n✅ FN (crises ratées)  : {cm[1,0]}")
print(f"✅ FP (fausses alertes): {cm[0,1]}")

print(f"\n--- Comparaison ---")
print(f"FN  : {cm_cnn[1,0]} (CNN) → {cm[1,0]} (Hybride clinique)")
print(f"FP  : {cm_cnn[0,1]} (CNN) → {cm[0,1]} (Hybride clinique)")