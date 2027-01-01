#!/bin/bash
cp /home/claude/front/public/index.html /home/pilote/jeu/; cp /home/claude/front/outils/profil.py /home/pilote/; chown -R pilote /home/pilote; cd /home/pilote; exec runuser -u pilote -- env W=${W:-1280} H=${H:-720} python3 /home/pilote/profil.py "$@"
