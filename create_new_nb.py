import json

nb_path = r"c:\Users\HP\OneDrive\Nouveau dossier\OneDrive\Desktop\EEG_Project\notebooks\evaluation_finale.ipynb"

new_cell_source = [
    "import numpy as np\n",
    "import tensorflow as tf\n",
    "from sklearn.metrics import classification_report, confusion_matrix\n",
    "from sklearn.model_selection import train_test_split\n",
    "import matplotlib.pyplot as plt\n",
    "\n",
    "# CHARGEMENT DES DONNEES\n",
    "X = np.load('../data/preprocessed/X_total.npy')\n",
    "Y = np.load('../data/preprocessed/Y_total.npy')\n",
    "X = X[..., np.newaxis]\n",
    "\n",
    "# SPLIT (identique a l'entrainement)\n",
    "X_train, X_test, Y_train, Y_test = train_test_split(\n",
    "    X, Y, test_size=0.20, stratify=Y, random_state=42\n",
    ")\n",
    "\n",
    "# FORCER 1D\n",
    "Y_test = np.array(Y_test).flatten()\n",
    "\n",
    "# CHARGEMENT DU MODELE\n",
    "model = tf.keras.models.load_model('../models/cnn_clinique_best.keras', compile=False)\n",
    "\n",
    "# PREDICTIONS\n",
    "y_prob = model.predict(X_test, verbose=1)\n",
    "\n",
    "# SEUIL\n",
    "THRESHOLD = 0.9\n",
    "y_pred = np.array(y_prob > THRESHOLD, dtype=int).flatten()\n",
    "\n",
    "# VERIFICATION\n",
    "print(f'Y_test: shape={Y_test.shape}, dtype={Y_test.dtype}, valeurs={np.unique(Y_test)}')\n",
    "print(f'y_pred: shape={y_pred.shape}, dtype={y_pred.dtype}, valeurs={np.unique(y_pred)}')\n",
    "\n",
    "# RAPPORT\n",
    "print('\\nClassification Report:')\n",
    "print(classification_report(Y_test, y_pred, digits=4))\n",
    "\n",
    "# MATRICE DE CONFUSION\n",
    "cm = confusion_matrix(Y_test, y_pred)\n",
    "print('Matrice de confusion:\\n', cm)\n",
    "\n",
    "# VISUALISATION\n",
    "plt.figure(figsize=(5,4))\n",
    "plt.imshow(cm, cmap='Blues')\n",
    "plt.title(f'Matrice de confusion (seuil={THRESHOLD})')\n",
    "plt.xlabel('Predit')\n",
    "plt.ylabel('Reel')\n",
    "plt.colorbar()\n",
    "for i in range(2):\n",
    "    for j in range(2):\n",
    "        plt.text(j, i, cm[i, j], ha='center', va='center', fontsize=14)\n",
    "plt.tight_layout()\n",
    "plt.show()\n",
    "\n",
    "print(f'\\nFaux Negatifs (crises ratees) : {cm[1,0]}')\n",
    "print(f'Faux Positifs (fausses alertes): {cm[0,1]}')\n",
]

nb = {
    "nbformat": 4,
    "nbformat_minor": 5,
    "metadata": {
        "kernelspec": {
            "display_name": "Python 3",
            "language": "python",
            "name": "python3"
        },
        "language_info": {
            "name": "python",
            "version": "3.11.9"
        }
    },
    "cells": [
        {
            "cell_type": "code",
            "execution_count": None,
            "id": "eval_cell_001",
            "metadata": {},
            "outputs": [],
            "source": new_cell_source
        }
    ]
}

with open(nb_path, "w", encoding="utf-8") as f:
    json.dump(nb, f, indent=1, ensure_ascii=False)

print("Nouveau notebook cree: evaluation_finale.ipynb")
