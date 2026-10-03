import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix, classification_report
import os

print("Chargement des données...")
# Memmap pour éviter les problèmes de mémoire
X = np.load("data/preprocessed/X_total.npy", mmap_mode='r')
Y = np.load("data/preprocessed/Y_total.npy", mmap_mode='r')

# Ajout de la dimension
X = X[..., np.newaxis]

print("Préparation du dataset de test (identique à l'entraînement avec random_state=42)...")
_, X_test, _, Y_test = train_test_split(
    X, Y, test_size=0.20, stratify=Y, random_state=42
)

print("Chargement du modèle...")
# Note: On charge avec compile=False pour s'affranchir de la perte personnalisée si besoin
try:
    model = tf.keras.models.load_model("models/cnn_clinique_best.keras", compile=False)
except Exception as e:
    print(f"Erreur de chargement du modèle: {e}")
    exit(1)

print("Génération des probabilités...")
y_prob = model.predict(X_test, verbose=1)

print("\n==============================================")
print("     ANALYSE DES SEUILS (Optimisation FP/FN)")
print("==============================================\n")

thresholds = [0.25, 0.40, 0.50, 0.60, 0.70, 0.80]

for thresh in thresholds:
    y_pred = (y_prob > thresh).astype(int).flatten()
    cm = confusion_matrix(Y_test, y_pred)
    fn = cm[1, 0] # Crises ratées
    fp = cm[0, 1] # Fausses alertes
    
    print(f"--- SEUIL : {thresh:.2f} ---")
    print(f"Faux Négatifs (Crises ratées)  : {fn}")
    print(f"Faux Positifs (Fausses alertes) : {fp}")
    print(f"Total Erreurs : {fn + fp}\n")

print("Terminé.")
