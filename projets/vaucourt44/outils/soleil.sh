#!/bin/bash
# Après outils/cuire.mjs : construit le jeu, cuit le soleil dans Chrome, puis range les deux cartes de lumière dans res/
cd /home/claude/front && node outils/assembler.mjs 2>/dev/null | tail -1; rm -rf /home/pilote/jeu; cp -r public /home/pilote/jeu; cp outils/soleil.py /home/pilote/; chown -R pilote /home/pilote; (cd /home/pilote && runuser -u pilote -- python3 soleil.py ${1:-20}) && python3 outils/cartes.py
