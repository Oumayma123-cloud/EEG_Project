import socket
import threading
import hashlib
import base64
import json
import time
import random

# Port configuration
PORT = 8887
HOST = "127.0.0.1"

def calculate_accept(sec_key):
    guid = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
    accept_input = sec_key + guid
    sha1 = hashlib.sha1(accept_input.encode('utf-8')).digest()
    return base64.b64encode(sha1).decode('utf-8')

def build_handshake_response(sec_accept):
    return (
        "HTTP/1.1 101 Switching Protocols\r\n"
        "Upgrade: websocket\r\n"
        "Connection: Upgrade\r\n"
        f"Sec-WebSocket-Accept: {sec_accept}\r\n\r\n"
    )

def create_text_frame(message):
    payload = message.encode('utf-8')
    length = len(payload)
    frame = bytearray()
    frame.append(0x81)  # FIN = 1, Opcode = 1 (Text)
    
    if length <= 125:
        frame.append(length)
    elif length <= 65535:
        frame.append(126)
        frame.append((length >> 8) & 0xFF)
        frame.append(length & 0xFF)
    else:
        frame.append(127)
        for i in range(7, -1, -1):
            frame.append((length >> (8 * i)) & 0xFF)
            
    frame.extend(payload)
    return frame

def handle_client(client_socket, client_address):
    print(f"\n[Client] Nouveau client connecte : {client_address}")
    try:
        # Lire la requête HTTP pour extraire la Sec-WebSocket-Key
        request = client_socket.recv(4096).decode('utf-8', errors='ignore')
        if not request:
            return
            
        sec_key = None
        for line in request.split("\r\n"):
            if line.lower().startswith("sec-websocket-key:"):
                sec_key = line.split(":", 1)[1].strip()
                break
        if not sec_key:
            print("[Erreur] Sec-WebSocket-Key absente de la requete.")
            client_socket.close()
            return
            
        # Négocier le handshake
        sec_accept = calculate_accept(sec_key)
        client_socket.sendall(build_handshake_response(sec_accept).encode('utf-8'))
        print("[WebSocket] Handshake WebSocket reussi. Debut de la simulation en temps reel.")

        # Initialisation des compteurs cumulatifs
        critiqueCount = 0
        moyenCount = 0
        normalCount = 0

        while True:
            # Choix aléatoire de l'urgence
            urgence = random.choice(["CRITIQUE", "MOYEN", "NORMAL"])
            probability = random.random()

            # Forcer des probabilités cohérentes avec l'urgence
            if urgence == "CRITIQUE":
                probability = 0.60 + (probability * 0.40) # Entre 0.60 et 1.00
                critiqueCount += 1
                couleur = "#ff3b4e"
                action = "pulse_fast"
                label = 1
            elif urgence == "MOYEN":
                probability = 0.25 + (probability * 0.35) # Entre 0.25 et 0.60
                moyenCount += 1
                couleur = "#ff9d2e"
                action = "pulse_slow"
                label = 1
            else:
                probability = probability * 0.25         # Entre 0.00 et 0.25
                normalCount += 1
                couleur = "#2ee6a6"
                action = "static"
                label = 0

            # Message JSON enrichi
            data = {
                "label": label,
                "probability": probability,
                "urgence": urgence,
                "couleur": couleur,
                "action": action,
                "critiqueCount": critiqueCount,
                "moyenCount": moyenCount,
                "normalCount": normalCount
            }

            payload = json.dumps(data)
            print(f"[Broadcast] Diffusion : {payload}")
            
            # Envoyer le message sous forme de trame WebSocket
            client_socket.sendall(create_text_frame(payload))
            
            time.sleep(2.0)

    except Exception as e:
        print(f"[WebSocket] Connexion fermee avec le client : {e}")
    finally:
        client_socket.close()

def start_server():
    server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    try:
        server_socket.bind((HOST, PORT))
        server_socket.listen(5)
        print(f"============================================================")
        print(f"Serveur de test WebSocket demarre sur ws://{HOST}:{PORT}")
        print(f"Ce script est un outil de simulation visuelle uniquement.")
        print(f"============================================================")
        
        while True:
            client_socket, client_address = server_socket.accept()
            # Démarrer un thread pour gérer chaque client
            t = threading.Thread(target=handle_client, args=(client_socket, client_address))
            t.daemon = True
            t.start()
            
    except KeyboardInterrupt:
        print("\nStopping simulated broadcast server.")
    finally:
        server_socket.close()

if __name__ == "__main__":
    start_server()
