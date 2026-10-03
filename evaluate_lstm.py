import numpy as np
import tensorflow as tf
from sklearn.metrics import classification_report, confusion_matrix, precision_recall_curve
from sklearn.model_selection import train_test_split
# import matplotlib.pyplot as plt
import os

# CONFIG
DATA_X_PATH = "data/preprocessed/X_total.npy"
DATA_Y_PATH = "data/preprocessed/Y_total.npy"
MODEL_PATH = "models/cnn_lstm_best.keras"
TARGET_RECALL = 0.97

def focal_loss(gamma=2.0, alpha=0.25):
    def focal_loss_fixed(y_true, y_pred):
        y_true = tf.cast(y_true, tf.float32)
        epsilon = tf.keras.backend.epsilon()
        y_pred = tf.clip_by_value(y_pred, epsilon, 1.0 - epsilon)
        pt_1 = tf.where(tf.equal(y_true, 1), y_pred, tf.ones_like(y_pred))
        pt_0 = tf.where(tf.equal(y_true, 0), y_pred, tf.zeros_like(y_pred))
        return -tf.reduce_mean(alpha * tf.pow(1. - pt_1, gamma) * tf.math.log(pt_1)) - \
               tf.reduce_mean((1 - alpha) * tf.pow(pt_0, gamma) * tf.math.log(1. - pt_0))
    return focal_loss_fixed

def main():
    if not os.path.exists(MODEL_PATH):
        print(f"Erreur : Le modèle {MODEL_PATH} n'existe pas. Veuillez d'abord lancer l'entraînement.")
        return

    print("Chargement des données...")
    X_mmap = np.load(DATA_X_PATH, mmap_mode='r')
    y_full = np.load(DATA_Y_PATH)

    indices = np.arange(len(y_full))
    _, idx_test = train_test_split(indices, test_size=0.2, stratify=y_full, random_state=42)

    print("Chargement du modèle LSTM...")
    model = tf.keras.models.load_model(MODEL_PATH, custom_objects={'focal_loss_fixed': focal_loss()})

    print("Évaluation sur le jeu de test...")
    def data_generator(idxs, labels):
        for i, idx in enumerate(idxs):
            img = np.array(X_mmap[idx], dtype=np.float32)
            if img.ndim == 2: img = img[..., np.newaxis]
            yield img, labels[i]

    output_sig = (tf.TensorSpec(shape=(21, 1280, 1), dtype=tf.float32), tf.TensorSpec(shape=(), dtype=tf.int32))
    test_ds = tf.data.Dataset.from_generator(lambda: data_generator(idx_test, y_full[idx_test]), output_signature=output_sig).batch(32)

    y_test_prob = model.predict(test_ds).ravel()
    
    # Recherche du seuil optimal pour 97% de rappel
    precision, recall, thresholds = precision_recall_curve(y_full[idx_test], y_test_prob)
    valid_idx = np.where(recall[:-1] >= TARGET_RECALL)[0]
    best_thr = thresholds[valid_idx[np.argmax(precision[valid_idx])]] if valid_idx.size > 0 else 0.5

    print(f"\nSeuil optimal pour {TARGET_RECALL*100}% de rappel : {best_thr:.4f}")
    
    y_test_pred = (y_test_prob > best_thr).astype(int)
    print("\nRapport de classification :")
    print(classification_report(y_full[idx_test], y_test_pred))
    
    cm = confusion_matrix(y_full[idx_test], y_test_pred)
    print("Matrice de confusion :\n", cm)

    # Sauvegarde de la matrice (désactivé - matplotlib manquant)
    # plt.figure(figsize=(5, 4))
    # ...
    print("\nÉvaluation terminée.")

if __name__ == "__main__":
    main()
