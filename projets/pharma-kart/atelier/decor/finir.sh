# finir.sh [sanssol] : décor -> nettoyage -> lumière -> fichiers du jeu (la cuisson doit déjà exister)
set -e; cd "$(dirname "$0")"; python3 construire.py | head -1; python3 purger.py | wc -l; python3 transfert.py | wc -l; python3 enfouis.py; python3 noirs.py > noirs.log; tail -n 1 noirs.log; python3 export_fac.py $1 | tail -1
