set -eo pipefail
bash tout.sh > /tmp/t.log 2>&1 || { tail -4 /tmp/t.log; echo ECHEC; exit 1; }
python3 nav3.py > /tmp/n3.log; python3 sondes.py | tail -1; python3 pvs.py ${1:-300}|tail -1
