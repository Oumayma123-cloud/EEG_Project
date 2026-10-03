"""
Serveur de l'interface 3D immersive - Détection EEG Multi-Agent
Fonctionne sans casque VR - Navigation à la souris
"""
import json
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import webbrowser
import threading
import time

PORT = 8765
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Chemins possibles pour le fichier JSON
JSON_PATHS = [
    os.path.join(BASE_DIR, "segments_stockes.json"),
    r"C:\Users\HP\OneDrive\Nouveau dossier\OneDrive\Desktop\system-agent\agents_java\segments_stockes.json",
    os.path.join(BASE_DIR, "data", "segments_stockes.json"),
]


def find_json_data():
    """Trouve et charge les données JSON."""
    for path in JSON_PATHS:
        if os.path.exists(path):
            try:
                with open(path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                continue
    # Données de démonstration si aucun fichier trouvé
    return [
        {"probabilite": 0.9, "label": "crise", "urgence": "CRITIQUE"},
        {"probabilite": 0.65, "label": "suspect", "urgence": "MOYEN"},
        {"probabilite": 0.3, "label": "normal", "urgence": "NORMAL"},
    ] * 5


class InterfaceHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/data":
            self.send_json_data()
        else:
            super().do_GET()

    def send_json_data(self):
        data = find_json_data()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode("utf-8"))

    def log_message(self, format, *args):
        pass  # Réduire le bruit dans la console


def open_browser():
    time.sleep(1.5)
    webbrowser.open(f"http://localhost:{PORT}/index.html")


def main():
    os.chdir(BASE_DIR)
    server = HTTPServer(("localhost", PORT), InterfaceHandler)
    print(f"\n{'='*60}")
    print(f"  EEG Crisis Detection - Détection Crises Multi-Agent")
    print(f"  Dashboard : http://localhost:{PORT}/index.html")
    print(f"  Interface médicale : http://localhost:{PORT}/interface_medical.html")
    print(f"  Cerveau 3D néonatal (dashboard) : http://localhost:{PORT}/interface_cerveau_neonatal_vr.html")
    print(f"  Cerveau 3D adulte : http://localhost:{PORT}/interface_cerveau_3d.html")
    print(f"{'='*60}")
    print("  Ouverture dans le navigateur...")
    print("  Fermez ce terminal pour arrêter le serveur.\n")
    threading.Thread(target=open_browser, daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.shutdown()


if __name__ == "__main__":
    main()
