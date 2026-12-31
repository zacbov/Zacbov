# finir3.sh D|E|F... : lumière cuite -> fichiers du jeu, puis version téléphone
S=/tmp/claude-0/s/754770548526/scratchpad; cd $S/bl3; for p in $@; do export PACK=$p; python3 report3.py; cp ${p}_som_rep.npy ${p}_som.npy; python3 enfouis.py; python3 export3.py 2>&1 | tail -2; (cd $S/outils && node alleger.mjs $S/fac/nuit/pack_$p.bin $S/fac/nuit/pack_${p}_mobile.bin 0.015); python3 - $p <<'P'
import sys; from PIL import Image; p=sys.argv[1]; S='/tmp/claude-0/s/754770548526/scratchpad'; i=Image.open(f'{S}/fac/nuit/sol_{p}.webp'); i.resize((i.width*2//3,i.height*2//3),Image.LANCZOS).save(f'{S}/mob/leger/sol_{p}.webp',quality=88,method=6)
P
done
