// Simulation sans affichage : mêmes fichiers que le jeu, effets et sons neutralisés
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const muet=()=>new Proxy({},{get:()=>()=>{}});
function monde(){
  const ctx={console,Math,location:{search:''},URLSearchParams,Son:muet(),Fx:muet()}; vm.createContext(ctx);
  vm.runInContext(src('01-reglages.js')+src('04-simulation.js')+src('05-stagiaires.js')+'\n;globalThis.G={Jeu,NIVEAUX,REGLAGES,RECETTES,charger,avancer,majStagiaires,creerJoueur,Stagiaire,verifierPlan,Tableau,seuilsEtoiles,nomObjet,estEau,caseA,estSolide,statsVides};',ctx);
  return ctx.G;
}
function partie(niv,n,opt={}){
  const G=monde(),J=G.Jeu; G.charger(niv);
  for(let i=0;i<n;i++){const j=G.creerJoueur(-10-i,'S'+i,i);J.joueurs.set(j.id,j);new G.Stagiaire(j);if(opt.allure){j.bot.allure=opt.allure;j.bot.adresse=opt.adresse||1;j.bot.reaction=opt.reaction??.1;}}
  G.charger(niv); J.phase='jeu';
  const dt=1/60; let img=0,gel={},pire=0,erreurs=[];
  while(J.temps>0){
    G.majStagiaires(dt);G.avancer(dt);J.temps-=dt;img++;
    J.joueurs.forEach(j=>{ if(isNaN(j.x))throw Error('NaN'); if(j.chute<=0&&G.estSolide(Math.floor(j.x),Math.floor(j.z)))erreurs.push('dans un mur '+j.x.toFixed(2)+','+j.z.toFixed(2)); });
    if(opt.trace&&img%(60*opt.trace)==0)console.log(J.temps.toFixed(0),J.score,J.commandes.map(c=>c.r+':'+c.reste.toFixed(0)+(c.revelee?'':'?')).join(' '),'|',[...J.joueurs.values()].map(j=>G.nomObjet(j.objet)+'@'+j.x.toFixed(1)+','+j.z.toFixed(1)+'>'+(j.travail?'TRAV':j.bot.but?j.bot.but.cle+'/'+j.bot.but.act:'-')).join(' | '));
  }
  return {score:J.score,b:J.bilan,erreurs:erreurs.length,G,stats:[...J.joueurs.values()].map(j=>j.stats)};
}
module.exports={monde,partie};
if(require.main===module){
  const [,,niv,n,trace]=process.argv;
  if(niv!==undefined){const r=partie(+niv,+n||2,{trace:+trace||0});console.log(r.score,r.b,r.erreurs,r.stats);}
  else{
    const G=monde(); G.NIVEAUX.forEach(N=>{const e=G.verifierPlan(N);console.log(N.id,N.plan[0].length+'x'+N.plan.length,e.length?e:'ok');});
    for(let l=+(process.env.D||0);l<G.NIVEAUX.length;l++)for(const n of [1,2,3,4]){const R=[];for(let k=0;k<(+process.env.K||6);k++)R.push(partie(l,n));
      const m=f=>(R.reduce((a,r)=>a+f(r),0)/R.length);
      console.log(G.NIVEAUX[l].id.padEnd(9),n+'j','score',m(r=>r.score).toFixed(0).padStart(4),'[',R.map(r=>r.score).join(' '),'] servis',m(r=>r.b.servis).toFixed(1),'perdus',m(r=>r.b.perdus).toFixed(1),'feux',m(r=>r.b.feux).toFixed(1),'plongeons',m(r=>r.stats.reduce((a,s)=>a+s.plongeons,0)).toFixed(1),'murs',m(r=>r.erreurs));}
  }
}
