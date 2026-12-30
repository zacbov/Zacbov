@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Convertir les affiches
echo Preparation...
python -m pip install --quiet pillow numpy
python outils\faire_planches.py
python outils\faire_plantes.py
echo.
echo Envoie maintenant le dossier "contenu" sur GitHub, dans projets/assistant-perso
if exist contenu explorer contenu
pause
