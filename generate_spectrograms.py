import os
import sys
import numpy as np
import scipy.signal as signal
import time

# Forcer l'encodage stdout en UTF-8 sur Windows
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

# ============================
# PATHS
# ============================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SPLIT_DIR = os.path.join(BASE_DIR, "data", "preprocessed_patient_split")

X_TRAIN_PATH = os.path.join(SPLIT_DIR, "X_train.npy")
X_TEST_PATH = os.path.join(SPLIT_DIR, "X_test.npy")

X_TRAIN_SPEC_PATH = os.path.join(SPLIT_DIR, "X_train_spectrogram.npy")
X_TEST_SPEC_PATH = os.path.join(SPLIT_DIR, "X_test_spectrogram.npy")

# ============================
# PARAMÈTRES SPECTROGRAMME (STFT)
# ============================
FS = 256         # Fréquence d'échantillonnage (256 Hz)
NPERSEG = 64     # Fenêtre de 64 échantillons (0.25 sec) -> Résolution fréq = 256/64 = 4 Hz
NOVERLAP = 32    # Chevauchement de 50% (32 échantillons = 0.125 sec)
EPSILON = 1e-6   # Stabilité numérique log-spectrogramme

print("=" * 80, flush=True)
print("🎵 GÉNÉRATION DES SPECTROGRAMMES TEMPS-FRÉQUENCE (STFT)", flush=True)
print("=" * 80, flush=True)
print(f"Paramètres STFT : fs={FS} Hz, nperseg={NPERSEG} ({NPERSEG/FS:.2f} s), noverlap={NOVERLAP} ({NOVERLAP/FS:.2f} s)", flush=True)

def convert_and_save(X_path, output_path, batch_size=2000):
    print(f"\n🔄 Chargement (mmap) de {os.path.basename(X_path)}...", flush=True)
    X = np.load(X_path, mmap_mode='r')
    if X.ndim == 4 and X.shape[-1] == 1:
        X = X[..., 0]
    
    N, n_channels, n_samples = X.shape
    
    # Obtenir formes de f et t
    dummy = np.array(X[:2], dtype=np.float32)
    f, t, _ = signal.spectrogram(dummy, fs=FS, nperseg=NPERSEG, noverlap=NOVERLAP, axis=-1)
    n_freq = len(f)
    n_time = len(t)
    out_shape = (N, n_freq, n_time, n_channels)
    
    print(f"Dimensions brutes  : {X.shape}", flush=True)
    print(f"Dimensions STFT    : {out_shape} ({np.prod(out_shape)*4/1e6:.1f} MB)", flush=True)
    
    out = np.zeros(out_shape, dtype=np.float32)
    t0 = time.time()
    
    for start_idx in range(0, N, batch_size):
        end_idx = min(start_idx + batch_size, N)
        X_batch = np.array(X[start_idx:end_idx], dtype=np.float32)
        
        _, _, Sxx = signal.spectrogram(X_batch, fs=FS, nperseg=NPERSEG, noverlap=NOVERLAP, axis=-1)
        log_Sxx = np.log10(Sxx + EPSILON)
        out[start_idx:end_idx] = log_Sxx.transpose(0, 2, 3, 1)
        print(f"  [Lot] {end_idx}/{N} segments convertis ({(end_idx/N)*100:.1f}%)", flush=True)
    
    print(f"💾 Écriture sur disque de {os.path.basename(output_path)}...", flush=True)
    np.save(output_path, out)
    elapsed = time.time() - t0
    print(f"✅ Sauvegardé avec succès en {elapsed:.2f} s !\n", flush=True)
    
    return out_shape, f, t

# Conversion X_train
shape_train, f, t = convert_and_save(X_TRAIN_PATH, X_TRAIN_SPEC_PATH, batch_size=2000)

# Conversion X_test
shape_test, _, _ = convert_and_save(X_TEST_PATH, X_TEST_SPEC_PATH, batch_size=2000)

print("=" * 80, flush=True)
print("✅ TOUS LES SPECTROGRAMMES SONT GÉNÉRÉS ET SAUVEGARDÉS !", flush=True)
print("=" * 80, flush=True)
print(f"📁 X_train_spectrogram shape : {shape_train}", flush=True)
print(f"📁 X_test_spectrogram shape  : {shape_test}", flush=True)
print(f"📊 Résolution Fréquence      : {len(f)} bins (0 Hz à {f[-1]:.1f} Hz, pas de {f[1]-f[0]:.1f} Hz)", flush=True)
print(f"⏱️ Résolution Temporelle     : {len(t)} bins ({t[0]:.3f} s à {t[-1]:.3f} s)", flush=True)
