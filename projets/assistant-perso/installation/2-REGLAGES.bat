@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Reglages
python -m pip install --quiet pyserial
python envoyer_usb.py reglages
echo.
pause
