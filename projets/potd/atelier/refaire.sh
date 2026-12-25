cd /tmp/claude-0/s/242061180331/scratchpad/at; node clips.mjs 2>&1 | grep -c boucle && python3 -c "
from ecrire import *
ecrire(json.load(open(S+'act_H.json')),open(S+'act.bin','rb').read(),S+'jeu/donnees/acteurs.bin')"
