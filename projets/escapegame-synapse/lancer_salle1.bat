@echo off
cd /d "%~dp0"
start "" "http://localhost:8000/?salle=1"
python -m http.server 8000
