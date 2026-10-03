import numpy as np
import json
import os

BASE_DIR = r"C:\Users\HP\OneDrive\Nouveau dossier\OneDrive\Desktop\EEG_Project"

X = np.load(os.path.join(BASE_DIR, "data", "preprocessed", "X_total.npy"))

path = os.path.join(BASE_DIR, "data", "segments_json")

for i in range(20):
    segment = X[i].tolist()
    with open(os.path.join(path, f"segment_{i:04d}.json"), "w") as f:
        json.dump({"segment": segment}, f)
    print(f"✅ segment_{i:04d}.json créé")

print("🔥 Prêt !")