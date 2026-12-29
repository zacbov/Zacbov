// ÉLAN — transforme les mouvements du téléphone en club de golf.
// Le téléphone est le manche : le haut de l'appareil est la tête du club. On ne suppose rien d'autre
// (écran vers soi ou de côté, droitier ou gaucher) : le plan de l'élan est déduit du mouvement lui-même.
export const ELAN={
  // Vitesse de rotation (degrés par seconde) du coup le plus doux et du coup le plus fort, pour chaque club [putter, fer, bois]
  // Baisser « fort » = il faut moins de force pour taper loin
  doux:[35,90,90], fort:[380,820,900],
  // Recul minimal du club (degrés) pour qu'un coup compte. Plus petit = le moindre geste frappe
  recul:[5,14,14],
  // Sensibilité choisie sur le téléphone : multiplie la force ressentie
  sensibilites:{douce:.78, normale:1, forte:1.3},
  // Zone neutre de la torsion du poignet (degrés) : 0 = la moindre rotation dévie la balle, 2.5 = conseillé, 6 = presque toujours droit ;
  // et torsion maximale prise en compte
  torsionNeutre:2.5, torsionMax:35
};
const RAD=Math.PI/180, sc=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], vx=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], no=a=>{ const l=Math.hypot(...a)||1; return [a[0]/l,a[1]/l,a[2]/l]; }, borne=(v,a,b)=>Math.max(a,Math.min(b,v));
// angles du navigateur → direction du club (axe Y du téléphone) et du côté droit de l'écran (axe X), dans la pièce
export function axes(alpha,beta,gamma){ const a=(alpha||0)*RAD,b=beta*RAD,g=gamma*RAD,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
  return {y:[-cb*sa,ca*cb,sb], x:[ca*cg-sa*sb*sg,cg*sa+ca*sb*sg,-cb*sg]}; }
export class Elan{
  constructor(){ this.club=0; this.sens=1; this.y0=null; this.x0=null; this.arme=false; this.der=null; this.raz(); this.calme=0; this.angle=0; this.torsion=0; this.vit=0; }
  raz(){ this.max=0; this.plan=null; this.pic=0; this.fait=false; this.prec=0; this.V=[]; }
  // le pouce se pose : la position du moment devient celle de la balle
  armer(){ this.arme=true; if(this.der){ this.y0=this.der.y; this.x0=this.der.x; } this.raz(); }
  lacher(){ this.arme=false; this.raz(); }
  // à chaque mesure du capteur ; t en secondes. Renvoie {force, torsion} au moment où le club repasse sur la balle, sinon null
  mesure(t,alpha,beta,gamma){ const A=axes(alpha,beta,gamma), D=this.der; this.der={t,...A}; if(!D||t-D.t>.25){ if(!this.y0){ this.y0=A.y; this.x0=A.x; } return null; }
    const dt=Math.max(.001,t-D.t), v=Math.acos(borne(sc(A.y,D.y),-1,1))/RAD/dt; this.V.push([t,v]); while(this.V.length&&t-this.V[0][0]>.13) this.V.shift(); this.vit=v;
    // sans appui : dès que le téléphone reste immobile, on considère qu'il est posé derrière la balle (coups d'essai)
    this.calme=v<18?this.calme+dt:0; if(!this.arme&&this.calme>.35){ this.y0=A.y; this.x0=A.x; this.raz(); }
    if(this.arme&&!this.max&&this.calme>.5&&!this.fait){ this.y0=A.y; this.x0=A.x; }                         // on ajuste sa pose avant l'élan
    const y0=this.y0, c=vx(y0,A.y), s=Math.hypot(...c), ec=Math.atan2(s,sc(y0,A.y))/RAD;
    if(ec>4&&(!this.plan||(ec>this.max&&!this.fait&&sc(no(c),this.plan)>0))) this.plan=no(c);                 // plan de l'élan, affiné pendant la montée
    const an=this.plan?Math.atan2(sc(c,this.plan),sc(y0,A.y))/RAD:0;
    // torsion : rotation du téléphone autour de son propre axe depuis la pose
    { const u=[y0[0]+A.y[0],y0[1]+A.y[1],y0[2]+A.y[2]], k=1+sc(y0,A.y); if(k>.02){ const x=this.x0, p=sc(x,A.y)/k, X=[x[0]-u[0]*p,x[1]-u[1]*p,x[2]-u[2]*p]; const up=[-A.y[0],-A.y[1],-A.y[2]]; this.torsion=-Math.atan2(sc(vx(X,A.x),up),sc(X,A.x))/RAD; } }
    this.angle=an; let R=null; if(an>this.max) this.max=an;
    if(!this.fait&&this.max>ELAN.recul[this.club]&&this.prec>0&&an<=Math.min(3,this.max*.12)){ const pic=Math.max(...this.V.map(q=>q[1])), a=ELAN.doux[this.club], b=ELAN.fort[this.club];
      if(pic>a*.7){ let q=this.torsion, m=Math.max(0,Math.abs(q)-ELAN.torsionNeutre); q=Math.sign(q)*Math.min(ELAN.torsionMax,m); R={force:borne((pic*this.sens-a)/(b-a),.02,1),torsion:q,vitesse:pic,arme:this.arme}; this.fait=true; }
      else if(this.max<20){ this.max=0; this.plan=null; } }
    this.prec=an; if(this.fait&&!this.arme&&this.calme>.35) this.raz(); return R; }
}
