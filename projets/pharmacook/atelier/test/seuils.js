const {partie,monde}=require('./sim.js'); const G=monde(),K=+process.env.K||10; const T=[];
for(let l=+(process.env.D||0);l<G.NIVEAUX.length;l++){const li=[];for(const n of [1,2,3,4]){const R=[];for(let k=0;k<K;k++)R.push(partie(l,n)); const s=R.map(r=>r.score).sort((a,b)=>a-b),m=s.reduce((a,b)=>a+b)/K;
 li.push([.35,.65,.95].map(f=>Math.max(40,Math.round(m*f/10)*10))); console.error(G.NIVEAUX[l].id,n,'moy',m.toFixed(0),'min',s[0],'max',s[K-1],'servis',(R.reduce((a,r)=>a+r.b.servis,0)/K).toFixed(1),'perdus',(R.reduce((a,r)=>a+r.b.perdus,0)/K).toFixed(1),'feux',(R.reduce((a,r)=>a+r.b.feux,0)/K).toFixed(1));}
 T.push([G.NIVEAUX[l].id,li]);}
console.log(JSON.stringify(T));
