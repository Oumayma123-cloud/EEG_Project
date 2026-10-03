import os
import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix

# ============================
# PATHS
# ============================
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DATA_X_PATH = os.path.join(BASE_DIR, "data", "preprocessed", "X_total.npy")
DATA_Y_PATH = os.path.join(BASE_DIR, "data", "preprocessed", "Y_total.npy")
CNN_MODEL_PATH = os.path.join(BASE_DIR, "models", "cnn_clinique_best.keras")

# ============================
# LOAD DATA
# ============================
X = np.load(DATA_X_PATH)
Y = np.load(DATA_Y_PATH)

X = X[..., np.newaxis]

X_train, X_test, Y_train, Y_test = train_test_split(
    X, Y, test_size=0.2, stratify=Y, random_state=42
)

# ============================
# LOAD CNN (IMPORTANT 🔥)
# ============================
cnn_model = tf.keras.models.load_model(
    CNN_MODEL_PATH,
    compile=False
)

# 🔥 appeler le modèle une fois pour build
_ = cnn_model.predict(X_train[:1])

# ============================
# EXTRACTION FEATURES (CORRECTE)
# ============================
feature_extractor = tf.keras.Model(
    inputs=cnn_model.inputs,   # 🔥 utiliser inputs (pas input)
    outputs=cnn_model.layers[-2].output
)

# ============================
# EXTRACTION
# ============================
X_train_feat = feature_extractor.predict(X_train)
X_test_feat = feature_extractor.predict(X_test)

print("Feature shape:", X_train_feat.shape)

# ============================
# RESHAPE POUR LSTM
# ============================
X_train_feat = X_train_feat.reshape((X_train_feat.shape[0], 1, X_train_feat.shape[1]))
X_test_feat = X_test_feat.reshape((X_test_feat.shape[0], 1, X_test_feat.shape[1]))

# ============================
# LSTM MODEL
# ============================
lstm_model = tf.keras.Sequential([
    tf.keras.layers.LSTM(64),
    tf.keras.layers.Dense(1, activation='sigmoid')
])

lstm_model.compile(
    optimizer='adam',
    loss='binary_crossentropy',
    metrics=['accuracy']
)

# ============================
# TRAIN
# ============================
lstm_model.fit(
    X_train_feat, Y_train,
    validation_split=0.2,
    epochs=15,
    batch_size=32
)

# ============================
# EVALUATION
# ============================
y_prob = lstm_model.predict(X_test_feat).ravel()

THRESHOLD = 0.25
y_pred = (y_prob > THRESHOLD).astype(int)

print(classification_report(Y_test, y_pred))

cm = confusion_matrix(Y_test, y_pred)
print("Confusion Matrix:\n", cm)

print("False Negatives:", cm[1, 0])
print("False Positives:", cm[0, 1])
lstm_model.save("models/lstm_model.keras")