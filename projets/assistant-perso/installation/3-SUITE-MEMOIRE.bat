@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Memoire, suite
python -m pip install --quiet pyserial esptool
python memoire.py suite
echo.
pause
