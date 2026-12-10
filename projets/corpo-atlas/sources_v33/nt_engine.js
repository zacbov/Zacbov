/* ── Moteur du mode « Neurotransmetteurs » ── */
let ntMode=false, ntPanel=null;
const NT={ sys:'da', etat:'phy', med:null, sel:null, labels:true, g:null, t:0, last:0 };
/* structures de l'atlas mises en valeur pour chaque nœud (transparence des modes) */
const NT_MESH={ sn:'substantia_nigra', str:'(head_of_caudate|body_of_caudate|putamen)', put:'putamen', cau:'(head|body)_of_caudate',
  nacc:'nucleus_accumbens', amy:'amygdaloid_complex', hip:'(head|body|tail)_of_hippocampus', mey:'basal_forebrain',
  sep:'septal_nuclei', hth:'hypothalamus', arc:'tuberal_region_of_HTH', thal:'thalamus',
  cbl:'lateral_hemisphere_of_cerebellum', ins:'long_insular_gyri', s1:'postcentral_gyrus', acc:'cingulate_gyrus_rostral_anterior_part',
  hyp:/^ZA_adenohypophysis$/, vta:'midbrain_tegmentum', pag:/^Allen_cerebral_aqueduct_[LR]$/, lc:'pontine_tegmentum', rvm:'tegmentum_of_medulla_oblongata',
  dlpfc:'middle_frontal_gyrus', vmpfc:'(medial_orbital_gyrus|gyrus_rectus_straight_gyrus)', s2:'parietal_operculum' };
const _ntRe={};
function ntMeshRe(id){
  const v=NT_MESH[id]; if(!v) return null; if(v instanceof RegExp) return v;
  if(!_ntRe[id]){ const suf=ntR('putamen').slice(-2); _ntRe[id]=new RegExp('^Allen_'+v+suf+'$'); }
  return _ntRe[id];
}
const NT_KIND={ stim:['stimule','▲'], block:['bloque','✕'], reup:['bloque la recapture','⟲'], enz:['inhibe l’enzyme','⦸'], chan:['bloque le canal','▮'], warn:['effet indésirable','!'] };
function ntSys(){ return NT_SYS[NT.sys]; }
function ntEtat(){ const s=ntSys(); return s.etats.find(e=>e.id===NT.etat)||s.etats[0]; }
function ntMed(){ const s=ntSys(); return NT.med?s.meds.find(m=>m.id===NT.med):null; }
function ntAct(v){ const e=ntEtat(), m=ntMed(); const a=(e.f[v.id]||1)*((m&&m.fx[v.id])?m.fx[v.id][0]:1); return Math.max(0.03,Math.min(2.4,a)); }
function ntStop(v){ const m=ntMed(); return (m&&m.fx[v.id]&&m.fx[v.id][2]!=null)?m.fx[v.id][2]:1; }
function ntPos(id){ const n=NTN[id]; if(!n) return null; if(!n._p) n._p=n.p(); return n._p.clone(); }
function ntScale(){ return lmK()*(ntSys().vue==='corps'?2.4:1); }
function ntClear(){ const L=document.getElementById('nt-labels'); if(L) L.innerHTML='<svg></svg>'; if(NT.g){ NT.g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); scene.remove(NT.g); NT.g=null; } }
function ntBuild(){
  ntClear();
  const S=ntSys(), K=ntScale(), g=new THREE.Group(); g.name='neurotransmetteurs'; g.userData={ paths:[], nodes:{}, rings:[] };
  const nodeIds=new Set(S.noyaux);
  S.voies.forEach(v=>{ nodeIds.add(v.a); nodeIds.add(v.b); });
  Object.keys(S.sites||{}).forEach(k=>nodeIds.add(k));
  const m=ntMed(); if(m) m.sites.forEach(s=>nodeIds.add(s.n));
  /* voies */
  S.voies.forEach(v=>{
    let P=v.pts?lmPts(v.pts):[v.a,...(v.via||[]),v.b].map(ntPos).filter(Boolean);
    if(P.length===2){ const mid=P[0].clone().lerp(P[1],0.5); const d=P[0].distanceTo(P[1]); mid.y+=0.12*d; P=[P[0],mid,P[1]]; }
    const curve=new THREE.CatmullRomCurve3(P,false,'centripetal'), L=curve.getLength(), sp=curve.getSpacedPoints(240);
    const col=new THREE.Color(v.col);
    const tm=new THREE.MeshBasicMaterial({ color:col, transparent:true, opacity:0.3, depthTest:false, depthWrite:false });
    const tube=new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(40,P.length*24), 0.3*K, 6, false), tm); tube.renderOrder=10000; g.add(tube);
    const parts=[]; const N=v.pts?14:7;
    for(let i=0;i<N;i++){
      const pm=new THREE.MeshBasicMaterial({ color:col.clone(), transparent:true, opacity:0.95, depthTest:false, depthWrite:false });
      const s=new THREE.Mesh(new THREE.SphereGeometry(0.42*K,8,6), pm); s.renderOrder=10005; g.add(s); parts.push({ m:s, u:i/N });
    }
    g.userData.paths.push({ v, curve, sp, L, tube, tm, parts, col });
  });
  /* noyaux, cibles, sites */
  nodeIds.forEach(id=>{
    const n=NTN[id], p=ntPos(id); if(!n||!p) return;
    const orig=S.noyaux.includes(id), site=(S.sites||{})[id]!=null;
    const col=new THREE.Color(orig?S.acc:(site?'#ff8fa3':'#dfe6ee'));
    const mat=new THREE.MeshBasicMaterial({ color:col, transparent:true, opacity:0.9, depthTest:false, depthWrite:false });
    const sph=new THREE.Mesh(new THREE.SphereGeometry((orig?0.7:0.5)*K,14,10), mat); sph.position.copy(p); sph.renderOrder=10008; g.add(sph);
    g.userData.nodes[id]={ sph, mat, col, orig, p, l:n.l, lc:orig?S.acc:(site?'#ff8fa3':'#dfe6ee'), tags:[] };
  });
  /* cibles du médicament */
  if(m) m.sites.forEach((s,i)=>{
    const p=ntPos(s.n); if(!p) return;
    const c=new THREE.Color(s.k==='warn'?'#ff4d6d':m.col);
    const rm=new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:0.95, depthTest:false, depthWrite:false });
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.4*K,0.16*K,8,28), rm); ring.position.copy(p); ring.renderOrder=10010; g.add(ring);
    const N=g.userData.nodes[s.n]; if(N) N.tags.push({ t:(NT_KIND[s.k]||['',''])[1]+' '+s.r, c:s.k==='warn'?'#ff8fa3':m.col });
    g.userData.rings.push({ ring, k:s.k, ph:i*1.3 });
  });
  scene.add(g); NT.g=g; ntApply(); ntLabelsBuild();
}
/* Étiquettes HTML : projetées à chaque image puis écartées les unes des autres
   (placement glouton en hauteur) avec un trait de rappel vers le noyau. */
function ntLabelsBuild(){
  const v3d=document.getElementById('viewer3d'); if(!v3d||!NT.g) return;
  let L=document.getElementById('nt-labels');
  if(!L){ L=document.createElement('div'); L.id='nt-labels'; L.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:12;overflow:hidden'; v3d.appendChild(L); }
  L.style.display=NT.labels?'block':'none';
  L.innerHTML='<svg style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"></svg>';
  NT.g.userData.lab=[];
  Object.values(NT.g.userData.nodes).forEach(N=>{
    if(!N.l) return;
    const d=document.createElement('div');
    d.style.cssText=`position:absolute;left:0;top:0;white-space:nowrap;font:600 12px Georgia,'Iowan Old Style',serif;color:${N.lc};background:rgba(8,10,14,.82);border:1px solid rgba(255,255,255,.12);border-radius:5px;padding:2px 6px;will-change:transform`;
    d.innerHTML=N.l.replace(/&/g,'&amp;').replace(/</g,'&lt;')+N.tags.map(t=>` <span style="font:600 11px ui-monospace,Menlo,monospace;color:${t.c}">${t.t}</span>`).join('');
    L.appendChild(d);
    const ln=document.createElementNS('http://www.w3.org/2000/svg','line'); ln.setAttribute('stroke',N.lc); ln.setAttribute('stroke-opacity','.55'); ln.setAttribute('stroke-width','1');
    L.firstChild.appendChild(ln);
    NT.g.userData.lab.push({ N, d, ln, w:0, h:0 });
  });
}
const _ntV=new THREE.Vector3();
function ntLabelsLayout(){
  const L=document.getElementById('nt-labels'); if(!L||!NT.labels||!NT.g||!NT.g.userData.lab) return;
  const W=L.clientWidth, H=L.clientHeight, pr=ntPanel&&ntPanel.style.display!=='none'?ntPanel.getBoundingClientRect():null, lr=L.getBoundingClientRect();
  const items=[];
  NT.g.userData.lab.forEach(o=>{
    if(!o.w){ o.w=o.d.offsetWidth; o.h=o.d.offsetHeight; }
    _ntV.copy(o.N.p).project(camera);
    const x=(_ntV.x*0.5+0.5)*W, y=(-_ntV.y*0.5+0.5)*H;
    if(_ntV.z>1||x<-50||x>W+50){ o.d.style.display='none'; o.ln.style.display='none'; return; }
    items.push({ o, x, y });
  });
  const cx=items.reduce((a,b)=>a+b.x,0)/(items.length||1);
  items.sort((a,b)=>a.y-b.y);
  const placed=[];
  items.forEach(it=>{
    const {o}=it; const left=it.x<cx;
    let lx=left?it.x-o.w-14:it.x+14, ly=it.y-o.h/2;
    if(lx<4) lx=Math.max(4,it.x+14);
    if(pr){ const pl=pr.left-lr.left-6; if(lx+o.w>pl) lx=Math.max(4,pl-o.w); }
    for(let k=0;k<40;k++){
      const hit=placed.find(r=>lx<r.x+r.w+4&&lx+o.w+4>r.x&&ly<r.y+r.h+2&&ly+o.h+2>r.y);
      if(!hit) break; ly=hit.y+hit.h+3;
    }
    placed.push({ x:lx, y:ly, w:o.w, h:o.h });
    o.d.style.display='block'; o.d.style.transform=`translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`;
    const ax=(lx+o.w<=it.x)?lx+o.w:lx, ay=ly+o.h/2;
    o.ln.style.display=''; o.ln.setAttribute('x1',it.x.toFixed(1)); o.ln.setAttribute('y1',it.y.toFixed(1)); o.ln.setAttribute('x2',ax.toFixed(1)); o.ln.setAttribute('y2',ay.toFixed(1));
  });
}
/* applique état + médicament : opacité, vitesse, couleur, cibles bloquées */
function ntApply(){
  if(!NT.g) return;
  const S=ntSys(), m=ntMed(), blk=new Set((m&&m.blk)||[]);
  const nodeAct={};
  NT.g.userData.paths.forEach(P=>{
    const a=ntAct(P.v); P.a=a; P.stop=ntStop(P.v);
    const grey=a<0.2;
    P.tm.color.copy(grey?new THREE.Color('#555b66'):P.col); P.tm.opacity=grey?0.18:Math.min(0.75,0.3+0.25*a);
    P.parts.forEach(q=>{ q.m.material.color.copy(grey?new THREE.Color('#6b7280'):P.col); q.m.material.opacity=grey?0.35:Math.min(1,0.55+0.3*a); q.m.scale.setScalar(0.7+0.35*Math.min(a,2)); });
    nodeAct[P.v.a]=Math.max(nodeAct[P.v.a]||0,a); nodeAct[P.v.b]=Math.max(nodeAct[P.v.b]||0,a*(blk.has(P.v.b)?0.25:1));
  });
  Object.entries(NT.g.userData.nodes).forEach(([id,N])=>{
    const a=nodeAct[id]!=null?nodeAct[id]:(blk.has(id)?0.25:0.8);
    N.a=a; N.mat.color.copy(N.col).multiplyScalar(0.35+0.5*Math.min(a,1.6)); N.mat.opacity=a<0.3?0.55:0.92;
  });
}
PRE_RENDER.push(function(){
  if(!ntMode||!NT.g) return;
  const now=performance.now(); const dt=NT.last?Math.min(0.05,(now-NT.last)/1000):0.016; NT.last=now; NT.t+=dt;
  const body=ntSys().vue==='corps';
  NT.g.userData.paths.forEach(P=>{
    const sp=(body?0.12:0.42)*P.a, n=P.sp.length-1;
    P.parts.forEach(q=>{
      q.u=(q.u+dt*sp)%1;
      const u=q.u; q.m.visible=u<=P.stop;
      const f=u*n, i=Math.floor(f), w=f-i; q.m.position.copy(P.sp[i]).lerp(P.sp[Math.min(n,i+1)],w);
    });
  });
  Object.values(NT.g.userData.nodes).forEach((N,i)=>{ N.sph.scale.setScalar(1+0.12*Math.sin(NT.t*3+i)*Math.min(N.a||0,1.5)); });
  ntLabelsLayout();
  NT.g.userData.rings.forEach(R=>{ R.ring.rotation.x=NT.t*1.2+R.ph; R.ring.rotation.y=NT.t*0.8; R.ring.material.opacity=0.65+0.3*Math.sin(NT.t*4+R.ph); });
});
/* ── panneau ── */
function ntArrow(a){ return a>1.08?`<b style="color:#7ee081">▲ ${Math.round(a*100)} %</b>`:a<0.92?`<b style="color:#ff8a8a">▼ ${Math.round(a*100)} %</b>`:`<span style="color:var(--text4)">= 100 %</span>`; }
function ntBuildPanel(){
  if(ntPanel) return;
  const el=document.createElement('div'); el.id='nt-panel'; el.className='ca-panel';
  el.style.cssText='right:8px;bottom:44px;width:356px;--ca-acc:#ff7a45';
  el.innerHTML=`<div class="ca-hd"><span style="font-size:18px">💊</span><div><h4>Neurotransmetteurs</h4><div class="ca-sub" id="nt-sub">Voies, noyaux et cibles des médicaments</div></div>
    <button class="ca-min" onclick="this.closest('.ca-panel').classList.toggle('collapsed')" title="Réduire">–</button></div>
    <div class="ca-bd">
      <div class="ca-seg" id="nt-sys">${NT_ORDER.map(k=>`<button data-k="${k}" onclick="ntSetSys('${k}')">${NT_SYS[k].ico} ${NT_SYS[k].nom}</button>`).join('')}</div>
      <div id="nt-intro" style="font-size:12.5px;color:var(--text3);line-height:1.5;margin-top:7px"></div>
      <div class="ca-lbl">État</div><div class="ca-seg" id="nt-etat"></div>
      <div class="ca-lbl">Voies</div><div id="nt-voies" style="display:flex;flex-direction:column;gap:3px"></div>
      <div class="ca-lbl">Médicament</div><div class="ca-legend" id="nt-meds"></div>
      <div class="ca-info" id="nt-info"></div>
      <label class="ca-row" style="cursor:pointer"><input type="checkbox" checked onchange="ntSetLabels(this.checked)"> <span>Étiquettes dans la vue 3D</span></label>
      <div class="ca-credit">Schéma pédagogique : voies tracées entre les structures de l’atlas Allen (hémisphère droit) ; les petits noyaux du tronc cérébral (ATV, raphé, locus cœruleus, SGPA, area postrema) sont placés d’après leurs coordonnées MNI publiées. Vitesse et densité des particules : activité relative de la voie, pas une mesure.</div>
    </div>`;
  const v3d=document.getElementById('viewer3d'); if(v3d) v3d.appendChild(el); ntPanel=el;
}
function ntRenderPanel(){
  if(!ntPanel) return;
  const S=ntSys(), e=ntEtat(), m=ntMed();
  ntPanel.style.setProperty('--ca-acc', S.acc);
  const bd=document.getElementById('btdouleur'); if(bd) bd.classList.toggle('on', ntMode&&NT.sys==='pain');
  document.querySelectorAll('#nt-sys button').forEach(b=>b.classList.toggle('on',b.dataset.k===NT.sys));
  document.getElementById('nt-intro').textContent=S.intro;
  document.getElementById('nt-etat').innerHTML=S.etats.map(x=>`<button class="${x.id===NT.etat?'on':''}" onclick="ntSetEtat('${x.id}')">${x.nom}</button>`).join('');
  document.getElementById('nt-voies').innerHTML=S.voies.map(v=>`<div class="ca-chip${NT.sel===v.id?' on':''}" onclick="ntSelVoie('${v.id}')" style="justify-content:flex-start"><i style="background:${v.col}"></i><span style="flex:1">${v.nom}</span><span class="ca-mono" style="font-size:11.5px">${ntArrow(ntAct(v))}</span></div>`).join('');
  document.getElementById('nt-meds').innerHTML=`<div class="ca-chip${!NT.med?' on':''}" onclick="ntSetMed(null)"><i style="background:#444"></i><span>Aucun</span></div>`+
    S.meds.map(x=>`<div class="ca-chip${NT.med===x.id?' on':''}" onclick="ntSetMed('${x.id}')" title="${x.ex.replace(/"/g,'&quot;')}"><i style="background:${x.col}"></i><span>${x.nom}</span></div>`).join('');
  ntInfo();
}
function ntInfo(){
  const box=document.getElementById('nt-info'); if(!box) return;
  const S=ntSys(), e=ntEtat(), m=ntMed();
  if(NT.sel){
    const v=S.voies.find(x=>x.id===NT.sel);
    if(v){ const fx=m&&m.fx[v.id]; box.innerHTML=`<div style="display:flex;align-items:center;gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:${v.col};display:inline-block"></i><b>Voie ${v.nom.toLowerCase()}</b><span class="ca-mono" style="margin-left:auto">${ntArrow(ntAct(v))}</span></div>
      <div style="margin-top:4px">${v.fn}</div>${v.clin?`<div style="margin-top:4px;color:var(--text3)">${v.clin}</div>`:''}${fx&&fx[1]?`<div style="margin-top:5px;padding-top:5px;border-top:1px solid var(--border)"><b style="color:${m.col}">${m.nom}</b> : ${fx[1]}</div>`:''}`; return; }
  }
  if(m){
    const rows=S.voies.filter(v=>m.fx[v.id]).map(v=>{ const f=m.fx[v.id]; return `<div style="display:flex;gap:6px;margin-top:3px"><span style="flex:none;width:13px;color:${f[0]>1?'#7ee081':'#ff8a8a'}">${f[2]!=null?'✕':(f[0]>1?'▲':'▼')}</span><span><b>${v.nom}</b>${f[1]?' — '+f[1]:''}</span></div>`; }).join('');
    const sites=m.sites.map(s=>`<span class="ca-mono" style="display:inline-block;margin:2px 4px 0 0;padding:1px 6px;border-radius:4px;border:1px solid ${s.k==='warn'?'#ff4d6d':m.col};color:${s.k==='warn'?'#ff8fa3':'var(--text2)'}">${(NT_KIND[s.k]||['',''])[1]} ${s.r} · ${(NTN[s.n]||{}).l||s.n}</span>`).join('');
    box.innerHTML=`<div><b style="color:${m.col}">${m.nom}</b> <span class="ca-mono">${m.ex}</span></div><div style="margin-top:4px">${m.meca}</div>
      <div style="margin-top:5px">${sites}</div>${rows?`<div class="ca-lbl" style="margin-top:8px">Effet sur les voies</div>${rows}`:''}
      <div class="ca-lbl" style="margin-top:8px">Effets indésirables</div><div>${m.ei}</div>`;
    return;
  }
  const sites=Object.entries(S.sites||{}).map(([k,t])=>`<div style="margin-top:4px;color:var(--text3)">${t}</div>`).join('');
  box.innerHTML=e.txt?`<b>${e.nom}</b><div style="margin-top:4px">${e.txt}</div>${sites}`:`<b>${S.nom}</b> — choisissez une voie pour lire son rôle, ou un médicament pour voir où il agit et ce que cela change dans chaque voie.${sites}`;
}
function ntSetSys(k){ const was=NT.sys; NT.sys=k; NT.etat=NT_SYS[k].etats[0].id; NT.med=null; NT.sel=null; ntBuild(); ntRenderPanel(); modeGhostRefresh(); if(was!==k) ntFly(); }
function ntSetEtat(id){ NT.etat=id; NT.sel=null; ntApply(); ntRenderPanel(); }
function ntSetMed(id){ NT.med=id; NT.sel=null; ntBuild(); ntRenderPanel(); }
function ntSelVoie(id){ NT.sel=NT.sel===id?null:id; ntRenderPanel(); }
function ntSetLabels(on){ NT.labels=on; const L=document.getElementById('nt-labels'); if(L) L.style.display=on?'block':'none'; }
function ntFrame(){
  const S=ntSys(), pw=ntPanel&&ntPanel.offsetWidth?ntPanel.offsetWidth:356;
  if(S.vue==='corps') return caFrame(lmP(26,78,-10), 112, new THREE.Vector3(0,0.1,1), 'right', pw);
  return caFrame(LM(LM_BRAIN).add(new THREE.Vector3(0,-1.5*lmK(),0)), 25, new THREE.Vector3(-1,0.15,0.32), 'right', pw);
}
function ntFly(){ try{ const f=ntFrame(); flyToRegion(f.c,f.r,f.dir); }catch(e){} }
function toggleNT(sys){
  if(typeof sys==='string' && ntMode){ ntSetSys(sys); return; }
  ntMode=!ntMode;
  const btn=document.getElementById('btnt'); if(btn) btn.classList.toggle('on',ntMode);
  if(ntMode){
    if(typeof sys==='string' && NT_SYS[sys]){ NT.sys=sys; NT.etat=NT_SYS[sys].etats[0].id; NT.med=null; NT.sel=null; }
    Object.values(NTN).forEach(n=>{ delete n._p; });
    ntBuildPanel(); ntPanel.style.display='flex'; ntBuild(); ntRenderPanel(); NT.last=0;
  } else { ntClear(); if(ntPanel) ntPanel.style.display='none'; const bd=document.getElementById('btdouleur'); if(bd) bd.classList.remove('on'); }
}
function ntKeep(raw){
  if(!ntMode) return false;
  const S=ntSys(), ids=new Set(S.noyaux); S.voies.forEach(v=>{ ids.add(v.a); ids.add(v.b); });
  for(const id of ids){ const re=ntMeshRe(id); if(re&&re.test(raw)) return true; }
  return false;
}
(function(){
  registerModeCtx('toggleNT',{ on:()=>ntMode, focus:()=>ntFrame(),
    ghost:{ base:0.04, skin:0.03, keep:[[{test:r=>ntMode&&/^Allen_/.test(r)},0.06],[{test:r=>ntMode&&/spinal_cord/.test(r)&&(NT.sys!=='da'&&NT.sys!=='ach')},0.28],[{test:r=>ntMode&&NT.sys==='pain'&&/^ZA_(median_nerve|spinal_ganglion)_L$/.test(r)},0.5],[{test:ntKeep},0.3]] } });
  if(typeof MODE_BTNS!=='undefined') MODE_BTNS.push('btnt');
})();
