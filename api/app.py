from flask import Flask, request, jsonify
import numpy as np
import tensorflow as tf
import time

app = Flask(__name__)
print("🔥 Flask API — Modèle Hybride CNN+LSTM 🔥")

# ============================
# CHARGER MODÈLE HYBRIDE
# (un seul modèle — simple et propre)
# ============================
MODEL_PATH = r"C:\Users\HP\OneDrive\Nouveau dossier\OneDrive\Desktop\EEG_Project\models\hybrid_cnn_lstm.keras"
model = tf.keras.models.load_model(MODEL_PATH, compile=False)
print("✅ Modèle Hybride CNN+LSTM chargé")

# seuil final (FN=5, FP=251)
THRESHOLD = 0.35


@app.route("/", methods=["GET"])
def home():
    return "Flask API EEG — Hybride CNN+LSTM OK"


@app.route("/predict", methods=["POST"])
def predict():
    try:
        start = time.time()

        data = request.get_json()
        print("📥 JSON reçu :", data.keys())

        if data is None or "segment" not in data:
            return jsonify({"error": "Missing key 'segment'"}), 400

        X = np.array(data["segment"], dtype=np.float32)

        if X.ndim != 2:
            return jsonify({
                "error": "Segment must be 2D [channels, samples]",
                "shape_received": list(X.shape)
            }), 400

        X = X[np.newaxis, ..., np.newaxis]

        # prédiction hybride
        prob  = float(model.predict(X, verbose=0)[0][0])
        label = int(prob > THRESHOLD)

        temps_ms = round((time.time() - start) * 1000, 2)

        print(f"🧠 prob={prob:.3f} | label={label} | ⏱️ {temps_ms}ms")

        return jsonify({
            "probability": prob,
            "label"      : label,
            "temps_ms"   : temps_ms
        })

    except Exception as e:
        print("❌ Erreur Flask :", str(e))
        return jsonify({"error": str(e)}), 500


@app.route("/stats", methods=["GET"])
def stats():
    return jsonify({
        "modele"   : "Hybride CNN+LSTM",
        "FN"       : 5,
        "FP"       : 251,
        "recall"   : "99.0%",
        "seuil"    : THRESHOLD
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)