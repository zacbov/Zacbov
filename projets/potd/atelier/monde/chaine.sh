set -e
if [ "$1" != suite ]; then bash tout.sh > tout.log; python3 nav3.py | tail -5; fi
python3 sondes.py; python3 lampes.py > lampes.log
python3 -c "
import scene as sc,pickle
q=sc.prepare(); pickle.dump(q,open('prep.pkl','wb'))"
python3 pvs.py 9000 | tail -1
python3 cuire.py 96 3 > cuire.log 2>&1
echo TERMINE
