import numpy as np
import tensorflow as tf
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

print("Chargement des donnees...")
X = np.load("data/preprocessed/X_total.npy", mmap_mode='r')
Y = np.load("data/preprocessed/Y_total.npy", mmap_mode='r')

X = X[..., np.newaxis]

X_train, X_test, Y_train, Y_test = train_test_split(
    X, Y, test_size=0.20, stratify=Y, random_state=42
)

# Garantir 1D
Y_test = Y_test.flatten()

print("Chargement du modele...")
model = tf.keras.models.load_model("models/cnn_clinique_best.keras", compile=False)

print("Predictions en cours...")
y_prob = model.predict(X_test, verbose=1)

THRESHOLD = 0.9
y_pred = (y_prob > THRESHOLD).astype(int).flatten()

print(f"\nY_test shape: {Y_test.shape}, dtype: {Y_test.dtype}")
print(f"y_pred shape: {y_pred.shape}, dtype: {y_pred.dtype}")
print(f"Valeurs uniques Y_test: {np.unique(Y_test)}")
print(f"Valeurs uniques y_pred: {np.unique(y_pred)}")

print("\nClassification Report:")
print(classification_report(Y_test, y_pred, digits=4))

cm = confusion_matrix(Y_test, y_pred)
print("Matrice de confusion:\n", cm)

FN = cm[1, 0]
FP = cm[0, 1]
print(f"\nFaux Negatifs (crises ratees) : {FN}")
print(f"Faux Positifs (fausses alertes) : {FP}")

# Sauvegarder la figure
plt.figure(figsize=(5, 4))
plt.imshow(cm, cmap="Blues")
plt.title(f"Matrice de confusion (seuil={THRESHOLD})")
plt.xlabel("Predit")
plt.ylabel("Reel")
plt.colorbar()
for i in range(2):
    for j in range(2):
        plt.text(j, i, cm[i, j], ha="center", va="center", fontsize=14)
plt.tight_layout()
plt.savefig("confusion_matrix_result.png", dpi=120)
print("\nFigure sauvegardee : confusion_matrix_result.png")
