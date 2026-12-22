/* ---------- départ ---------- */
(async()=>{
  $('#nav').replaceChildren(...PAGE.nav.map(([a,b],i)=>{const x=document.createElement('button'),s=document.createElement('small');
    x.textContent=a;s.textContent=b;x.append(s);x.onclick=()=>aller(i);return x}));
  taille();
  try{
    const pause=()=>new Promise((r)=>setTimeout(r,20));
    for(const[i,f]of PAGE.scenes.entries()){SC.push(f());$('#prog').value=40+i*(55/PAGE.scenes.length);await pause()}
    const dep=Math.max(0,PAGE.nav.findIndex(([a])=>'#'+a.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')===location.hash));
    entrer(dep,0);requestAnimationFrame(image);await pause();
    $('#attente').style.opacity=0;setTimeout(()=>$('#attente').remove(),700);
    window.__s={etat,orb,SC,aller,ecrire,AT,LIG,DON};
  }catch(e){console.error(e);$('#attenteT').textContent="La scène 3D n'a pas pu démarrer. Rechargez la page, ou ouvrez-la dans un navigateur récent.";$('#prog').hidden=true}
})();
