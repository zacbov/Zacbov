@echo off
cd /d "%~dp0"
start "" "http://localhost:8000/?salle=3"
python -m http.server 8000
