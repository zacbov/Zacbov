/* pilote automatique : mesure l'équilibre sur plusieurs graines */
const L=require('../src/game/logique.js');
const [,,n='6',diff='normal',mode='livre']=process.argv;
let v=0,out=[];
for(let g=1;g<=+n;g++){
  const M=L.creerMonde(g*77,diff);let dt=1/20,feuCd=0;const t0=Date.now();
  while(!M.fini&&M.t<1500){
    const T=M.tripode;let cmd={};
    if(M.mutationsDues>0){const c=L.tirerMutations(M);L.muter(M,(c.find(x=>['vorace','filtre','carapace','nasse'].includes(x.id))||c[0]).id);}
    // esquive : on s'écarte d'un obus qui va tomber ici
    const o=mode!=='passif'&&M.obus.find(o=>L.dist(o.x,o.z,T.x,T.z)<o.rayon&&o.t>.25);
    const plein=T.cargo>=L.soute(M);
    if(o&&M.t%3<1.6){const a=Math.atan2(T.x-o.x,T.z-o.z);cmd={dirX:Math.sin(a),dirZ:Math.cos(a)};}
    else if(plein&&mode!=='sans'){const q=L.pointLivraison(M);L.ordonnerDeplacement(M,q.x,q.z);}
    else{let b=null,bd=1e18;for(const h of M.humains){if(h.mort||h.type!=='civil')continue;const d=(h.x-T.x)**2+(h.z-T.z)**2;if(d<bd){bd=d;b=h;}}if(b)L.ordonnerDeplacement(M,b.x,b.z);}
    let m=null,md=70*70;for(const c of [...M.canons,...M.bunkers]){if(c.detruit)continue;const d=(c.x-T.x)**2+(c.z-T.z)**2;if(d<md){md=d;m=c;}}
    if(!m)for(const h of M.humains){if(h.mort||h.type!=='soldat')continue;const d=(h.x-T.x)**2+(h.z-T.z)**2;if(d<md){md=d;m=h;}}
    T.tire=!!m&&T.chaleur<(T.tire?.97:.5);if(m)L.viser(M,m.x,m.z);
    if(M.sang>70&&L.herbeEn(M,T.x,T.z)<.3)L.cracherSpores(M);
    if(M.serum>=9)L.eclore(M);
    if(M.sang>110&&M.cuves.length<3&&L.dist(T.x,T.z,-150,-140)>140)L.poserCuve(M);
    const d=M.drones.find(d=>!d.mort&&d.etat==='suit'&&d.repos<=0);if(d)L.envoyerDrone(M,T.x+(M.rng()-.5)*160,T.z+(M.rng()-.5)*160);
    L.pas(M,dt,cmd);M.fx.length=0;
    if(!isFinite(T.x)||!isFinite(M.sang))throw Error('NaN');
  }
  if(M.fini==='mars')v++;
  out.push([M.fini,'t'+Math.round(M.t),'couv'+M.couverture.toFixed(2),'touches'+(M.touches||0),'esq'+(M.esquives||0),'liv'+M.livraisons,'mut'+M.mutations.length,'mal'+M.maladie.toFixed(2),((Date.now()-t0)/M.t).toFixed(1)+'ms/s'].join(' '));
}
console.log(out.join('\n'));console.log('victoires',v+'/'+n,diff,mode);
