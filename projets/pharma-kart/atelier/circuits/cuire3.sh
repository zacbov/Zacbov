cd /tmp/claude-0/s/754770548526/scratchpad/bl3
for p in ${@:-F D}; do export PACK=$p; H=2304; W=3072; [ $p = E ] && { W=2560; H=2048; }
 python3 cuisson_fac.py ao 24 > $p.ao.log 2>&1; python3 cuisson_fac.py som 128 > $p.som.log 2>&1; cp ${p}_som.npy ${p}_som_brut.npy; python3 cuisson_fac.py sol 64 $W $H > $p.sol.log 2>&1; cp ${p}_decor.pkl ${p}_decor_cuit.pkl; echo fini $p; done
