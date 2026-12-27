set -eo pipefail
[ "$1" = meubles ] || python3 batir4.py | tee /tmp/b4.log | tail -4 | cut -c1-900; python3 heros2.py | tail -1; python3 fenetres.py; python3 meubles.py | cut -c1-80; python3 nav2.py >/dev/null; python3 nav3.py >/dev/null; python3 debloque.py | grep -v "^pi\|^('"; ILES=1 python3 nav2.py | sed -n '/^atteint/,/m² |/p;/^pièces/,$p' | cut -c1-140
