import os
import sys
import json
import mne
import pandas as pd
import numpy as np
from pathlib import Path

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

RAW_DIR = "data/raw"
OUT_DIR = "data/preprocessed"
ANN_FILE = "data/annotations/annotations_2017_A_fixed.csv"
WINDOW_SEC = 5.0
LOW_FREQ = 0.5
HIGH_FREQ = 30.0

new_patients = ["eeg3", "eeg10", "eeg11", "eeg17", "eeg20", "eeg25", "eeg30", "eeg32", "eeg38", "eeg64"]

print("🔄 Loading annotations file...")
ann_df = pd.read_csv(ANN_FILE)

Path(OUT_DIR).mkdir(parents=True, exist_ok=True)

results_summary = []

print("\n" + "=" * 80)
print(f"🚀 PIPELINE DE PRÉTRAITEMENT APPLIQUÉ SUR 10 NOUVEAUX PATIENTS")
print("=" * 80)

for p in new_patients:
    raw_path = os.path.join(RAW_DIR, f"{p}.edf")
    patient_num = p.replace("eeg", "")
    
    print(f"\n➡️ [Traitement {p}] Chargement: {raw_path}")
    raw = mne.io.read_raw_edf(raw_path, preload=True, verbose=False)
    
    print(f"➡️ [{p}] Filtrage passe-bande ({LOW_FREQ} - {HIGH_FREQ} Hz)...")
    raw.filter(LOW_FREQ, HIGH_FREQ, fir_design="firwin", verbose=False)
    
    sfreq = float(raw.info["sfreq"])
    n_channels = int(raw.info["nchan"])
    window_samples = int(WINDOW_SEC * sfreq)
    n_windows = int(raw.n_times // window_samples)
    
    print(f"➡️ [{p}] Découpage en {n_windows} fenêtres de {WINDOW_SEC}s ({window_samples} échantillons/fenêtre)...")
    
    data = raw.get_data()
    segments = np.zeros((n_windows, n_channels, window_samples), dtype=np.float32)
    
    for i in range(n_windows):
        start = i * window_samples
        end = start + window_samples
        segments[i] = data[:, start:end]
        
    # Normalisation z-score par canal et par fenêtre
    eps = 1e-8
    segments = (segments - segments.mean(axis=2, keepdims=True)) / (segments.std(axis=2, keepdims=True) + eps)
    
    # Sauvegarde _segments.npy
    seg_file = os.path.join(OUT_DIR, f"{p}_segments.npy")
    np.save(seg_file, segments)
    
    # Métadonnées
    meta = {
        "sfreq": sfreq,
        "n_channels": n_channels,
        "window_sec": WINDOW_SEC,
        "n_windows": n_windows,
        "channels": list(raw.ch_names)
    }
    meta_file = os.path.join(OUT_DIR, f"{p}_meta.json")
    with open(meta_file, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)
        
    # Construction des labels
    labels_seconds = ann_df[patient_num].values
    labels_segments = []
    
    for i in range(n_windows):
        start_sec = int(i * WINDOW_SEC)
        end_sec = int((i + 1) * WINDOW_SEC)
        if start_sec < len(labels_seconds):
            w_sec = labels_seconds[start_sec:min(end_sec, len(labels_seconds))]
            # Remplacer NaN par 0 si présent
            w_sec = np.nan_to_num(w_sec, nan=0.0)
            lbl = int(np.max(w_sec))
        else:
            lbl = 0
        labels_segments.append(lbl)
        
    labels_segments = np.array(labels_segments, dtype=np.int32)
    
    label_file = os.path.join(OUT_DIR, f"{p}_labels_segments.npy")
    np.save(label_file, labels_segments)
    
    n_seizures = int(np.sum(labels_segments))
    pct_seizures = (n_seizures / n_windows) * 100 if n_windows > 0 else 0.0
    
    results_summary.append({
        "patient": p,
        "n_segments": n_windows,
        "n_seizures": n_seizures,
        "pct_seizures": pct_seizures,
        "seg_file": f"{p}_segments.npy",
        "lbl_file": f"{p}_labels_segments.npy",
        "meta_file": f"{p}_meta.json"
    })
    
    print(f"✅ [{p}] Prétraité avec succès ! Segments: {n_windows} | Crises: {n_seizures} ({pct_seizures:.2f}%)")

print("\n" + "=" * 90)
print(f"{'Patient':<10} | {'Total Segments':<15} | {'Segments Crise':<15} | {'Pourcentage (%)':<15} | {'Fichiers générés'}")
print("=" * 90)
for r in results_summary:
    print(f"{r['patient']:<10} | {r['n_segments']:<15} | {r['n_seizures']:<15} | {r['pct_seizures']:<15.2f}% | {r['seg_file']}, {r['lbl_file']}, {r['meta_file']}")
print("=" * 90)

print("\n✨ Traitement complet terminé sans erreur !")
