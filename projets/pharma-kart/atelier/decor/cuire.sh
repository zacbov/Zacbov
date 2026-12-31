# cuire.sh : cuisson complète (lumière des sommets, sommets enfouis, carte des sols)
cd "$(dirname "$0")"; python3 cuisson_fac.py ao 32 > cuitf_ao.log 2>&1; python3 cuisson_fac.py som ${1:-128} > cuitf_som.log 2>&1; cp cuitf_som.npy cuitf_som_brut.npy; python3 cuisson_fac.py sol ${2:-64} 3072 2048 > cuitf_sol.log 2>&1; echo fini
