import os
import sys
import json
import mne
import pandas as pd
import numpy as np

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

RAW_DIR = "data/raw"
ANN_FILE = "data/annotations/annotations_2017_A_fixed.csv"

new_patients = ["eeg3", "eeg10", "eeg11", "eeg17", "eeg20", "eeg25", "eeg30", "eeg32", "eeg38", "eeg64"]

print("🔍 Checking 10 new raw EDF files & Annotations...\n")

ann_df = pd.read_csv(ANN_FILE)
print(f"Annotations CSV shape: {ann_df.shape} (total seconds: {len(ann_df)})")

info_list = []

for p in new_patients:
    edf_path = os.path.join(RAW_DIR, f"{p}.edf")
    patient_num = p.replace("eeg", "")
    
    if not os.path.exists(edf_path):
        print(f"❌ File missing: {edf_path}")
        continue
        
    try:
        raw = mne.io.read_raw_edf(edf_path, preload=False, verbose=False)
        sfreq = raw.info['sfreq']
        n_channels = raw.info['nchan']
        n_times = raw.n_times
        duration_sec = n_times / sfreq
        n_windows = int(n_times // (5.0 * sfreq))
        
        has_ann_col = patient_num in ann_df.columns
        ann_len = len(ann_df[patient_num]) if has_ann_col else 0
        seizure_sec = int(ann_df[patient_num].sum()) if has_ann_col else 0
        
        print(f"Patient {p:<6} | sfreq: {sfreq:5.1f} Hz | Channels: {n_channels:2d} | Duration: {duration_sec:7.1f}s ({n_windows:4d} windows) | Ann Col: {has_ann_col} (Seizures: {seizure_sec}s)")
        
        info_list.append({
            "patient": p,
            "patient_num": patient_num,
            "sfreq": sfreq,
            "n_channels": n_channels,
            "duration_sec": duration_sec,
            "n_windows": n_windows,
            "ch_names": raw.ch_names,
            "has_ann_col": has_ann_col,
            "seizure_sec": seizure_sec
        })
    except Exception as e:
        print(f"❌ Error loading {p}.edf: {e}")

print("\nInspection finished.")
