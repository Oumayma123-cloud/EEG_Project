"""
Serveur — Interface 3D EEG Néonatal + module présentation type RV (WebXR optionnel).
Même logique API que app_3d_interface.py ; page dédiée cerveau nouveau-né / prématuré.

Ne modifie pas app_3d_interface.py. Port distinct pour lancer les deux serveurs en parallèle.
"""
import json
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse
import webbrowser
import threading
import time

PORT = 8766
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

JSON_PATHS = [
    os.path.join(BASE_DIR, "segments_stockes.json"),
    r"C:\Users\HP\OneDrive\Nouveau dossier\OneDrive\Desktop\system-agent\agents_java\segments_stockes.json",
    os.path.join(BASE_DIR, "data", "segments_stockes.json"),
]


def find_json_data():
    for path in JSON_PATHS:
        if os.path.exists(path):
            try:
                with open(path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                continue
    return [
        {"probabilite": 0.88, "label": "crise", "urgence": "CRITIQUE"},
        {"probabilite": 0.55, "label": "suspect", "urgence": "MOYEN"},
        {"probabilite": 0.25, "label": "normal", "urgence": "NORMAL"},
    ] * 5


class NeonatalInterfaceHandler(SimpleHTTPRequestHandler):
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
        pass


def open_browser():
    time.sleep(1.5)
    # Dashboard en premier ; la carte « Cerveau 3D » mène vers interface_cerveau_neonatal_vr.html
    webbrowser.open(f"http://localhost:{PORT}/index.html")


def main():
    os.chdir(BASE_DIR)
    server = HTTPServer(("localhost", PORT), NeonatalInterfaceHandler)
    print(f"\n{'='*60}")
    print("  EEG NEONATAL - serveur principal (port 8766)")
    print(f"  Dashboard (s'ouvre en premier) : http://localhost:{PORT}/index.html")
    print(f"  Cerveau 3D neonatal : http://localhost:{PORT}/interface_cerveau_neonatal_vr.html")
    print("  Donnees agents : /api/data")
    print(f"  (Serveur adulte separe : python app_3d_interface.py -> port 8765)")
    print(f"{'='*60}")
    print("  Fermez ce terminal pour arreter le serveur.\n")
    threading.Thread(target=open_browser, daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.shutdown()


if __name__ == "__main__":
    main()
