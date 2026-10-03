@echo off
echo Interface 3D EEG - Détection Crises
echo.
if not exist brain.glb (
    echo Téléchargement du modele 3D du cerveau humain...
    python telecharger_cerveau.py
    echo.
)
echo Lancement du serveur...
python app_3d_interface.py
pause
