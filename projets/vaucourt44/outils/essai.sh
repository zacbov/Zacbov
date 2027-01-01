#!/bin/bash
cp /home/claude/front/public/index.html /home/pilote/jeu/; cp /home/claude/front/outils/essai.py /home/pilote/; chown -R pilote /home/pilote; cd /home/pilote; exec runuser -u pilote -- env W=${W:-1280} H=${H:-720} python3 /home/pilote/essai.py "$@"
