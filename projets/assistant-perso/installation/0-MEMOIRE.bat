@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Memoire
python -m pip install --quiet pyserial esptool
python memoire.py
echo.
pause
