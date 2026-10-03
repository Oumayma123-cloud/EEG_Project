import os
import sys
import numpy as np

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

INPUT_DIR = "data/preprocessed"
patients = [
    "eeg1", "eeg3", "eeg10", "eeg11", "eeg13", "eeg17", "eeg20", "eeg25",
    "eeg28", "eeg29", "eeg30", "eeg32", "eeg36", "eeg38", "eeg40", "eeg41",
    "eeg43", "eeg49", "eeg50", "eeg64"
]

print(f"{'Patient':<8} | {'Total Segments':<15} | {'Crises':<10} | {'Pourcentage (%)':<15}")
print("=" * 55)

stats = []
total_segs = 0
total_sz = 0

for p in patients:
    lbl_file = os.path.join(INPUT_DIR, f"{p}_labels_segments.npy")
    if not os.path.exists(lbl_file):
        print(f"❌ Missing: {lbl_file}")
        continue
    lbls = np.load(lbl_file)
    n_seg = len(lbls)
    n_sz = int(np.sum(lbls))
    pct = (n_sz / n_seg) * 100
    
    total_segs += n_seg
    total_sz += n_sz
    stats.append((p, n_seg, n_sz, pct))
    print(f"{p:<8} | {n_seg:<15d} | {n_sz:<10d} | {pct:<15.2f}%")

print("=" * 55)
print(f"{'TOTAL':<8} | {total_segs:<15d} | {total_sz:<10d} | {(total_sz/total_segs)*100:<15.2f}%")
