"""
Script pour télécharger un modèle 3D de cerveau humain réaliste.
À exécuter une seule fois : python telecharger_cerveau.py
"""
import os
import urllib.request
import sys

# Modèle Khronos - cerveau anatomique
URL = "https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@main/2.0/BrainStem/glTF-Binary/BrainStem.glb"
# Alternative Science Museum (si Khronos échoue) - à télécharger manuellement depuis :
# https://creazilla.com/media/3d-model/66511/model-of-a-human-brain

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT = os.path.join(BASE_DIR, "brain.glb")


def main():
    print("Téléchargement du modèle 3D du cerveau humain...")
    print(f"Source: Khronos glTF Sample Models")
    print(f"Destination: {OUTPUT}")
    try:
        urllib.request.urlretrieve(URL, OUTPUT)
        if os.path.exists(OUTPUT) and os.path.getsize(OUTPUT) > 100000:
            print("OK - Modèle téléchargé avec succès.")
            return 0
    except Exception as e:
        print(f"Erreur: {e}")
    print("\nTéléchargement manuel recommandé (cerveau complet réaliste):")
    print("1. Allez sur https://creazilla.com/media/3d-model/66511/model-of-a-human-brain")
    print("2. Cliquez sur Télécharger (format glTF)")
    print("3. Extrayez et placez scene.gltf + scene.bin dans ce dossier")
    print("   Ou renommez le fichier téléchargé en 'brain.glb'")
    return 1


if __name__ == "__main__":
    sys.exit(main())
