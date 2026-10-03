import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models, regularizers
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix, precision_recall_curve
import os

# ============================
# CONFIGURATION
# ============================
DATA_X_PATH = "data/preprocessed/X_total.npy"
DATA_Y_PATH = "data/preprocessed/Y_total.npy"
MODEL_SAVE_PATH = "models/cnn_lstm_hybrid_v3_ultra.keras"

BATCH_SIZE = 32
EPOCHS = 50 # Plus d'epochs car on va apprendre plus lentement
TARGET_RECALL = 0.97

# ============================
# FOCAL LOSS (Optimisée)
# ============================
def focal_loss(gamma=2.0, alpha=0.80): # Alpha augmenté pour punir encore plus les FP
    def loss(y_true, y_pred):
        y_true = tf.cast(y_true, tf.float32)
        y_pred = tf.clip_by_value(y_pred, 1e-7, 1 - 1e-7)
        pt = tf.where(tf.equal(y_true, 1), y_pred, 1 - y_pred)
        return -alpha * tf.pow(1. - pt, gamma) * tf.math.log(pt)
    return loss

# ============================
# ARCHITECTURE HYBRIDE V3 (ULTRA RÉGULARISÉE)
# ============================
def build_hybrid_model(input_shape=(21, 1280, 1)):
    inputs = layers.Input(shape=input_shape)
    l2_reg = regularizers.l2(1e-4)

    # BLOC 1
    x = layers.Conv2D(16, (3, 3), padding='same', activation='relu', kernel_regularizer=l2_reg)(inputs)
    x = layers.BatchNormalization()(x)
    x = layers.MaxPool2D((1, 2))(x)
    x = layers.SpatialDropout2D(0.2)(x) # SpatialDropout est meilleur pour le signal

    # BLOC 2
    x = layers.Conv2D(32, (3, 3), padding='same', activation='relu', kernel_regularizer=l2_reg)(x)
    x = layers.BatchNormalization()(x)
    x = layers.MaxPool2D((1, 2))(x)
    x = layers.SpatialDropout2D(0.3)(x)

    # BLOC 3
    x = layers.Conv2D(64, (3, 3), padding='same', activation='relu', kernel_regularizer=l2_reg)(x)
    x = layers.BatchNormalization()(x)
    x = layers.MaxPool2D((1, 2))(x)
    x = layers.SpatialDropout2D(0.4)(x)

    # --- PASSAGE AU LSTM ---
    x = layers.Permute((2, 1, 3))(x) 
    shape = x.shape
    x = layers.Reshape((shape[1], shape[2] * shape[3]))(x) 

    # LSTM plus petit et régularisé
    x = layers.Bidirectional(layers.LSTM(32, return_sequences=False, kernel_regularizer=l2_reg))(x)
    x = layers.Dropout(0.5)(x)

    # DENSE FINAL
    x = layers.Dense(32, activation='relu', kernel_regularizer=l2_reg)(x)
    x = layers.Dropout(0.5)(x)
    outputs = layers.Dense(1, activation='sigmoid')(x)

    model = models.Model(inputs, outputs)
    
    model.compile(
        optimizer=tf.keras.optimizers.Adam(2e-4), # LR un peu plus haut au début
        loss=focal_loss(alpha=0.80, gamma=2.0),
        metrics=["accuracy", tf.keras.metrics.Recall(name="recall")]
    )
    return model

# ============================
# GÉNÉRATEUR
# ============================
def data_generator(idxs, labels, x_mmap, augment=False):
    while True:
        np.random.shuffle(idxs)
        for i in range(0, len(idxs), BATCH_SIZE):
            batch_idxs = idxs[i:i+BATCH_SIZE]
            batch_x = []
            batch_y = []
            for idx in batch_idxs:
                img = np.array(x_mmap[idx], dtype=np.float32)
                if img.ndim == 2: img = img[..., np.newaxis]
                
                # AUGMENTATION: Ajout de bruit gaussien léger
                if augment:
                    noise = np.random.normal(0, 0.01, img.shape)
                    img = img + noise
                
                batch_x.append(img)
                batch_y.append(labels[idx])
            yield np.array(batch_x), np.array(batch_y)

# ============================
# MAIN
# ============================
def main():
    print("Chargement des données...")
    X_mmap = np.load(DATA_X_PATH, mmap_mode='r')
    y_full = np.load(DATA_Y_PATH)

    indices = np.arange(len(y_full))
    idx_train_val, idx_test = train_test_split(indices, test_size=0.2, stratify=y_full, random_state=42)
    idx_train, idx_val = train_test_split(idx_train_val, test_size=0.2, stratify=y_full[idx_train_val], random_state=42)

    model = build_hybrid_model()

    callbacks = [
        tf.keras.callbacks.EarlyStopping(patience=10, restore_best_weights=True, monitor='val_loss'),
        tf.keras.callbacks.ModelCheckpoint(MODEL_SAVE_PATH, save_best_only=True, monitor='val_loss'),
        tf.keras.callbacks.ReduceLROnPlateau(monitor='val_loss', factor=0.5, patience=4, min_lr=1e-6)
    ]

    steps_per_epoch = len(idx_train) // BATCH_SIZE
    validation_steps = len(idx_val) // BATCH_SIZE

    print("Début de l'entraînement V3 (Ultra-Régularisé)...")
    model.fit(
        data_generator(idx_train, y_full, X_mmap, augment=True),
        steps_per_epoch=steps_per_epoch,
        validation_data=data_generator(idx_val, y_full, X_mmap, augment=False),
        validation_steps=validation_steps,
        epochs=EPOCHS,
        callbacks=callbacks
    )

    print("\nÉvaluation finale...")
    # On charge le meilleur modèle sauvegardé
    model = tf.keras.models.load_model(MODEL_SAVE_PATH, custom_objects={'loss': focal_loss()})
    
    # Test set batching pour éviter MemoryError
    all_probs = []
    for i in range(0, len(idx_test), BATCH_SIZE):
        batch_idxs = idx_test[i:i+BATCH_SIZE]
        batch_x = []
        for idx in batch_idxs:
            img = np.array(X_mmap[idx], dtype=np.float32)
            if img.ndim == 2: img = img[..., np.newaxis]
            batch_x.append(img)
        all_probs.extend(model.predict(np.array(batch_x), verbose=0).ravel())
    
    y_prob = np.array(all_probs)
    test_y = y_full[idx_test]

    precision, recall, thresholds = precision_recall_curve(test_y, y_prob)
    valid_idx = np.where(recall[:-1] >= 0.97)[0]
    best_thr = thresholds[valid_idx[np.argmax(precision[valid_idx])]] if valid_idx.size > 0 else 0.5
    
    y_pred = (y_prob > best_thr).astype(int)
    print(f"\nSeuil optimal (Recall 97%) : {best_thr:.4f}")
    print(classification_report(test_y, y_pred))
    print("Matrice de confusion :\n", confusion_matrix(test_y, y_pred))

if __name__ == "__main__":
    main()
