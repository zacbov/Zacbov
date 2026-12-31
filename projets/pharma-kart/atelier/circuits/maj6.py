# maj6.py : les véhicules s'inclinent dans le sens de la pente (nez en l'air en montée, nez vers le bas en descente)
import sys; F=sys.argv[1]; h=open(F,encoding='utf8').read()
def rem(a,b):
    global h; c=h.count(a); assert c==1,(c,a[:90]); h=h.replace(a,b)
rem("const targetPitch = p.airborne ? Math.max(-0.30,Math.min(0.30,-(p.vy||0)*0.030)) : -Math.atan((p._vg||0)/Math.max(7,Math.abs(p.vel)))*Math.sign(p.vel||1);",
    "// rotation.x positive = nez en l'air. Au sol : pente mesurée entre l'avant et l'arrière\n    const targetPitch = p.airborne ? Math.max(-0.30,Math.min(0.30,(p.vy||0)*0.030)) : tangageSol(p);")
rem("function degager(x,z,m){","""// Inclinaison sur les escaliers et les rampes. DEMI_EMPATTEMENT : distance des roues au centre (1.2 = réagit vite, 1.7 = conseillé, 2.5 = plus doux) ; PENTE_MAX : au-delà c'est un bord de quai, pas une pente
const DEMI_EMPATTEMENT=1.7, PENTE_MAX=.9;
function tangageSol(p){ const fx=Math.sin(p.heading)*DEMI_EMPATTEMENT, fz=Math.cos(p.heading)*DEMI_EMPATTEMENT; NAP=p.nap; const s=(solY(p.pos.x+fx,p.pos.y+fz)-solY(p.pos.x-fx,p.pos.y-fz))/(2*DEMI_EMPATTEMENT); if(Math.abs(s)>PENTE_MAX) return p._pitch||0; return Math.atan(s); }
function degager(x,z,m){""")
rem("p.mesh.rotation.set(-Math.atan2(b.y-a.y,LGP/SAMPLES),","p.mesh.rotation.set(Math.atan2(b.y-a.y,LGP/SAMPLES),")
rem("U.caisse.rotation.x=-p._tg*.030","U.caisse.rotation.x=p._tg*.030")
open(F,'w',encoding='utf8').write(h); print('inclinaison corrigée')
