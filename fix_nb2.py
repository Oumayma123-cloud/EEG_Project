import json

nb_path = r"c:\Users\HP\OneDrive\Nouveau dossier\OneDrive\Desktop\EEG_Project\notebooks\05_evaluation_modele.ipynb"

with open(nb_path, "r", encoding="utf-8") as f:
    nb = json.load(f)

new_source = [
    "import numpy as np\n",
    "import tensorflow as tf\n",
    "from sklearn.metrics import classification_report, confusion_matrix\n",
    "import matplotlib.pyplot as plt\n",
    "from sklearn.model_selection import train_test_split\n",
    "\n",
    "# LOAD DATA\n",
    "X = np.load(\"../data/preprocessed/X_total.npy\")\n",
    "Y = np.load(\"../data/preprocessed/Y_total.npy\")\n",
    "\n",
    "X = X[..., np.newaxis]\n",
    "\n",
    "# Split identique a l'entrainement\n",
    "X_train, X_test, Y_train, Y_test = train_test_split(\n",
    "    X, Y, test_size=0.20, stratify=Y, random_state=42\n",
    ")\n",
    "\n",
    "# Garantir que Y_test est 1D\n",
    "Y_test = Y_test.flatten()\n",
    "\n",
    "# LOAD BEST MODEL\n",
    "model = tf.keras.models.load_model(\n",
    "    \"../models/cnn_clinique_best.keras\",\n",
    "    compile=False\n",
    ")\n",
    "\n",
    "# PREDICTIONS\n",
    "y_prob = model.predict(X_test)\n",
    "\n",
    "THRESHOLD = 0.25\n",
    "# Garantir que y_pred est 1D\n",
    "y_pred = (y_prob > THRESHOLD).astype(int).flatten()\n",
    "\n",
    "# REPORT\n",
    "print(\"Classification Report:\")\n",
    "print(classification_report(Y_test, y_pred, digits=4))\n",
    "\n",
    "cm = confusion_matrix(Y_test, y_pred)\n",
    "print(\"Matrice de confusion:\\n\", cm)\n",
    "\n",
    "# VISUALISATION\n",
    "plt.figure(figsize=(5,4))\n",
    "plt.imshow(cm, cmap=\"Blues\")\n",
    "plt.title(\"Matrice de confusion\")\n",
    "plt.xlabel(\"Predit\")\n",
    "plt.ylabel(\"Reel\")\n",
    "plt.colorbar()\n",
    "\n",
    "for i in range(2):\n",
    "    for j in range(2):\n",
    "        plt.text(j, i, cm[i, j], ha=\"center\", va=\"center\")\n",
    "\n",
    "plt.show()\n",
    "\n",
    "# FN & FP\n",
    "FN = cm[1,0]\n",
    "FP = cm[0,1]\n",
    "print(f\"Faux Negatifs (crises ratees) : {FN}\")\n",
    "print(f\"Faux Positifs (fausses alertes) : {FP}\")\n",
]

nb["cells"][0]["source"] = new_source
nb["cells"][0]["outputs"] = []
nb["cells"][0]["execution_count"] = None

with open(nb_path, "w", encoding="utf-8") as f:
    json.dump(nb, f, indent=1, ensure_ascii=False)

print("Notebook reecrit avec succes.")
