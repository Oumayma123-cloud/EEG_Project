import os
import json
import numpy as np
import sys

# Forcer l'encodage stdout en UTF-8 sur Windows
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

# ============================
# CONFIGURATION ET PATIENTS (20 PATIENTS)
# ============================
INPUT_DIR = "data/preprocessed"
OUTPUT_DIR = "data/preprocessed_patient_split"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Liste complète des 20 patients disponibles (10 anciens + 10 nouveaux)
all_patients = [
    "eeg1", "eeg3", "eeg10", "eeg11", "eeg13", "eeg17", "eeg20", "eeg25",
    "eeg28", "eeg29", "eeg30", "eeg32", "eeg36", "eeg38", "eeg40", "eeg41",
    "eeg43", "eeg49", "eeg50", "eeg64"
]

# Split indépendant par patient (Ratio 80/20 -> 16 Train / 4 Test) :
# Sélection équilibrée pour l'ensemble de Test :
# - eeg20 (fort taux de crises : 20.20%)
# - eeg50 (taux modéré : 9.64%)
# - eeg17 (faible taux : 3.46%)
# - eeg49 (seizure-free : 0.00%)
test_patients = ["eeg20", "eeg50", "eeg17", "eeg49"]

# Ensemble d'Entraînement (les 16 autres patients)
train_patients = [p for p in all_patients if p not in test_patients]

print("=" * 80)
print("🔍 VÉRIFICATION DE L'INDÉPENDANCE DES PATIENTS (OVERLAP CHECK)")
print("=" * 80)
intersection = set(train_patients).intersection(set(test_patients))
assert len(intersection) == 0, f"ERREUR CRITIQUE: Patients en commun détectés: {intersection}"
print(f"✅ AUCUN PATIENT EN COMMUN entre Train ({len(train_patients)}) et Test ({len(test_patients)}) !\n")

# ============================
# CHARGEMENT ET VÉRIFICATION DÉTAILLÉE PAR PATIENT
# ============================
print("=" * 80)
print("📊 DÉTAIL DES SEGMENTS ET CRISES PAR PATIENT (20 PATIENTS)")
print("=" * 80)

def inspect_all_patients(patient_list):
    total_segs = 0
    total_sz = 0
    print(f"{'Patient':<8} | {'Total Segments':<15} | {'Crises':<10} | {'Pourcentage (%)':<15} | {'Ensemble'}")
    print("-" * 75)
    for p in sorted(patient_list, key=lambda x: int(x.replace("eeg", ""))):
        lbl_file = os.path.join(INPUT_DIR, f"{p}_labels_segments.npy")
        lbls = np.load(lbl_file)
        n_seg = len(lbls)
        n_sz = int(np.sum(lbls))
        pct = (n_sz / n_seg) * 100
        set_name = "TEST 🎯" if p in test_patients else "TRAIN 🏋️"
        total_segs += n_seg
        total_sz += n_sz
        print(f"{p:<8} | {n_seg:<15d} | {n_sz:<10d} | {pct:<15.2f}% | {set_name}")
    print("-" * 75)
    print(f"{'TOTAL':<8} | {total_segs:<15d} | {total_sz:<10d} | {(total_sz/total_segs)*100:<15.2f}%\n")

inspect_all_patients(all_patients)

# ============================
# CHARGEMENT ET CONCATÉNATION TRAIN / TEST
# ============================
def load_patient_data(patient_list):
    X_list, Y_list = [], []
    for p in patient_list:
        Xp = np.load(os.path.join(INPUT_DIR, f"{p}_segments.npy")).astype(np.float32)
        Yp = np.load(os.path.join(INPUT_DIR, f"{p}_labels_segments.npy")).astype(np.int32)
        X_list.append(Xp)
        Y_list.append(Yp)
        print(f"  [Chargé] Patient {p:<6}: {Xp.shape[0]:5d} segments, {int(np.sum(Yp)):4d} crises ({np.mean(Yp)*100:6.2f}%)")
    
    X = np.concatenate(X_list, axis=0)
    Y = np.concatenate(Y_list, axis=0)
    return X, Y

print("--- Chargement de l'ensemble d'Entraînement (Train - 16 Patients) ---")
X_train, Y_train = load_patient_data(train_patients)

print("\n--- Chargement de l'ensemble de Test (Test - 4 Patients) ---")
X_test, Y_test = load_patient_data(test_patients)

# ============================
# SAUVEGARDE DES FICHIERS ET METADATA
# ============================
print("\n💾 Sauvegarde des nouveaux jeux de données découpés dans data/preprocessed_patient_split/...")
np.save(os.path.join(OUTPUT_DIR, "X_train.npy"), X_train)
np.save(os.path.join(OUTPUT_DIR, "Y_train.npy"), Y_train)
np.save(os.path.join(OUTPUT_DIR, "X_test.npy"), X_test)
np.save(os.path.join(OUTPUT_DIR, "Y_test.npy"), Y_test)

split_info = {
    "overlap_check": "aucun patient en commun entre train et test",
    "total_patients": len(all_patients),
    "train_patients": train_patients,
    "test_patients": test_patients,
    "train_summary": {
        "num_patients": len(train_patients),
        "num_segments": int(X_train.shape[0]),
        "num_seizures": int(np.sum(Y_train)),
        "seizure_percentage": float(np.mean(Y_train) * 100),
        "X_shape": list(X_train.shape),
        "Y_shape": list(Y_train.shape)
    },
    "test_summary": {
        "num_patients": len(test_patients),
        "num_segments": int(X_test.shape[0]),
        "num_seizures": int(np.sum(Y_test)),
        "seizure_percentage": float(np.mean(Y_test) * 100),
        "X_shape": list(X_test.shape),
        "Y_shape": list(Y_test.shape)
    }
}

with open(os.path.join(OUTPUT_DIR, "split_info.json"), "w", encoding="utf-8") as f:
    json.dump(split_info, f, indent=4, ensure_ascii=False)

print("\n" + "=" * 80)
print("✅ NOUVEAU SPLIT PATIENT-INDÉPENDANT (20 PATIENTS) GÉNÉRÉ AVEC SUCCÈS !")
print("=" * 80)
print(f"🏋️ TRAIN ({len(train_patients)} patients) : {X_train.shape[0]} segments | {int(np.sum(Y_train))} crises ({np.mean(Y_train)*100:.2f}%)")
print(f"🎯 TEST  ({len(test_patients)} patients)  : {X_test.shape[0]} segments | {int(np.sum(Y_test))} crises ({np.mean(Y_test)*100:.2f}%)")
print(f"📁 Emplacement : {OUTPUT_DIR}/ (X_train.npy, Y_train.npy, X_test.npy, Y_test.npy, split_info.json)")
