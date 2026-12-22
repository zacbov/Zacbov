/* =====================================================================
   scènes génériques : la protéine dans sa membrane, puis la poche
   ===================================================================== */
/* protéine tous atomes, membrane lipidique, ligands, ions qui traversent */
function sceneProteine(cfg){
  const s=new THREE.Scene(),U=groupes(),L=[],gr=cfg.groupes||{};
  const grp=(a)=>gr[a.c]!==undefined?gr[a.c]:1,coul=cfg.couleurs;
  for(const a of AT){
    if(cfg.garde&&!cfg.garde(a))continue;
    let b=coul[a.c]||C.prot;
    if(cfg.surligne)for(const[c,d,f,q]of cfg.surligne)if(a.c===c&&a.n>=d&&a.n<=f)b=q;
    L.push({p:a.p,q:a.q,r:RAY[a.e]||1.6,c:COUL(a.e,b,a.e==='C'?1:.82),g:grp(a),id:(a.c.charCodeAt(0)*37+(a.n>>2))%240,
      l:cfg.coupeProt?[a.p[0],a.p[1]]:null})}
  const cl=[];
  for(const k in LIG){const o=(cfg.ligs||{})[k];if(!o)continue;
    const l=LIG[k].filter((a)=>!o.filtre||o.filtre(a));cl.push({k,l,o});
    for(const a of l)L.push({p:a.p,q:a.p,r:(RAY[a.e]||1.6)*(o.gros||1.05),c:COUL(a.e,o.c),g:o.g||0,id:238})}
  /* membrane : trous là où la protéine passe */
  if(cfg.membrane!==false){
    const z=cfg.zmem||22,occ=AT.filter((a)=>Math.abs(a.p[2])<z&&(!cfg.garde||cfg.garde(a))).flatMap((a)=>[a.p,a.q]);
    const gri=new Set(),cle=(x,y)=>`${Math.round(x/4)},${Math.round(y/4)}`;
    for(const p of occ)for(const[dx,dy]of[[0,0],[4,0],[-4,0],[0,4],[0,-4],[4,4],[-4,-4]])gri.add(cle(p[0]+dx,p[1]+dy));
    const R0=cfg.rayonMem||(petit?52:66),det=cfg.lipDet!==false;
    /* la membrane se centre sur la protéine, qui n'est pas toujours à l'origine */
    let cx=0,cy=0,nn=0;for(const a of AT){if(Math.abs(a.p[2])<z&&(!cfg.garde||cfg.garde(a))){cx+=a.p[0];cy+=a.p[1];nn++}}
    cx=nn?cx/nn:0;cy=nn?cy/nn:0;
    const lip=bicouche(R0,R0,det?8.3:9.5,(x,y)=>x*x+y*y>R0*R0||gri.has(cle(x+cx,y+cy)),det);
    for(const o of lip){o.p=[o.p[0]+cx,o.p[1]+cy,o.p[2]];if(o.l)o.l=[o.l[0]+cx,o.l[1]+cy]}
    L.push(...lip)}
  s.add(spheres(L,U));
  /* ions ou substrats qui traversent */
  let mIon=null,ions=[];
  if(cfg.flux){const f=cfg.flux,n=f.n||26;
    ions=Array.from({length:n},(_,i)=>({i,a:alea()*6.283,r:alea(),z:alea(),v:.6+alea()*.8}));
    mIon=spheres(ions.map((o)=>({p:[0,0,0],r:f.r||1.6,c:f.c,id:200+o.i})),U);s.add(mIon)}
  const base={s,U:[U],nm:.1,...cfg.cam,
    maj(t,dt){
      if(cfg.morph)U.uT.value=cfg.morph(etat.t);
      if(cfg.anim)cfg.anim(U,t,dt);
      if(mIon){const f=cfg.flux,b=mIon.geometry.attributes.aA,ouv=f.ouvert(etat.t),H=f.h||60;
        for(const o of ions){o.z=(o.z+dt*o.v*(.1+ouv*.5))%1;
          const u=f.sens*(o.z*2-1)*H,blo=f.bloque?f.bloque(u,ouv):0,x=f.x||0,y=f.y||0,
            r=(f.rayon?f.rayon(u):6)*(.2+.8*o.r);
          b.setXYZW(o.i,x+Math.cos(o.a+t*.3)*r,y+Math.sin(o.a+t*.3)*r,u,blo?0:(f.r||1.6))}
        b.needsUpdate=true}}};
  return{...base,...cfg.texte};
}
/* poche : ruban du squelette, chaînes latérales en bâtonnets, liaisons pointillées */
function scenePoche(cfg){
  const s=new THREE.Scene(),U=groupes(),B=[],K=[],pick=[],CLE=cfg.cles;let bk=1;
  const chs=cfg.chaines,res=AT.filter((a)=>chs.includes(a.c));
  /* ruban, coupé aux discontinuités */
  for(const c of chs){
    const ca=res.filter((a)=>a.c===c&&a.a==='CA');let run=[];const morceaux=[];
    ca.forEach((a,i)=>{if(i&&a.n!==ca[i-1].n+1){morceaux.push(run);run=[]}run.push(a)});morceaux.push(run);
    morceaux.forEach((r,i)=>{if(r.length<5)return;
      const m=ruban(r.map((a)=>a.p),r.map((a)=>a.q),r.map((a)=>(cfg.rubanCoul||(()=>C.ruban))(a)),U,10+i*20+c.charCodeAt(0));if(m)s.add(m)})}
  const D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  const lier=(L,g,ct)=>{for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(D(L[i].p,L[j].p)<1.95){
    const a=L[i],b=L[j],mp=a.p.map((v,k)=>(v+b.p[k])/2),mq=(a.q||a.p).map((v,k)=>(v+(b.q||b.p)[k])/2);
    for(const o of[a,b])K.push({a0:o.p,a1:mp,b0:o.q||o.p,b1:mq,c:[...COUL(o.e,ct),(o.id+2)/255],g:[g]})}};
  for(const k of Object.keys(CLE)){const[c,n]=k.split(':');const L=res.filter((a)=>a.c===c&&a.n===+n&&!['N','C','O'].includes(a.a));
    L.forEach((a)=>{a.id=(+n)%200;a.cle=k;B.push({p:a.p,q:a.q,r:a.e==='C'?.4:.52,c:COUL(a.e,C.carb),g:0,id:a.id});pick.push(a)});lier(L,0,C.carb)}
  for(const[k,o]of Object.entries(cfg.ligs)){const L=LIG[k].filter((a)=>!o.filtre||o.filtre(a));
    L.forEach((a)=>{a.id=230+(o.g||0)*5;B.push({p:a.p,q:a.p,r:a.e==='C'?.62:.7,c:COUL(a.e,o.c),g:o.g||0,id:a.id})});lier(L,o.g||0,o.c)}
  /* liaisons mesurées : chapelet de petites billes + étiquette de distance */
  const EH=[];
  for(const[cle,lc,ln,ch,n,rn,d,la,pa]of DON.hb){const o=cfg.ligs[cle];if(!o)continue;
    const p=LIG[cle].find((x)=>x.a===la&&x.c===lc&&x.n===ln),q=ATOME(ch,n,pa);
    if(!p||!q||(o.filtre&&!o.filtre(p))||(cfg.hbFiltre&&!cfg.hbFiltre(cle,ch,n)))continue;
    const Q=o.g?q.q:q.p,nb=Math.max(3,Math.round(d/.42));
    for(let i=1;i<nb;i++){const f=i/nb,v=p.p.map((x,j)=>mix(x,Q[j],f));
      if(D(v,p.p)>.62&&D(v,Q)>.45)B.push({p:v,q:v,r:.1,c:C.vin,g:o.g||0,id:248})}
    EH.push({t:`${fr(d)} Å`,p:()=>V(...p.p).lerp(V(...Q),.5),d:1,si:()=>cfg.actif()===cle})}
  s.add(spheres(B,U),batons(K,U,.2));
  const lg=CENTRE(LIG[cfg.centre].filter((a)=>!cfg.ligs[cfg.centre].filtre||cfg.ligs[cfg.centre].filtre(a)));
  const nom=(k,a)=>({t:CLE[k][0],g:CLE[k][2]||0,p:()=>{const x=ATOME(k.split(':')[0],+k.split(':')[1],a)||ATOME(k.split(':')[0],+k.split(':')[1],'CA');
    return V(...x.q).lerp(V(...x.p),U.uT.value)}});
  return{s,U:[U],nm:.1,pick,U0:U,rapide:1,cib:lg,...cfg.cam,
    et:[...Object.keys(CLE).filter((k)=>!CLE[k][3]).map((k)=>nom(k,CLE[k][4]||'CB')),...EH,...(cfg.et||[])],
    ...cfg.texte,
    maj(t,dt){
      /* bascule entre deux ligands : l'un sort de la poche pendant que l'autre y entre,
         et la protéine passe de l'état lié au premier à l'état lié au second */
      if(cfg.bascule){const[k1,k2]=cfg.bascule;bk+=clamp((cfg.actif()===k1?1:0)-bk,-dt*1.3,dt*1.3);
        U.uT.value=sm(0,1,bk);U.uS.value[1]=sm(.55,1,bk);U.uS.value[2]=sm(.45,0,bk);
        const d=cfg.ecart||9;U.uG.value[1].makeTranslation(0,0,(1-sm(.5,1,bk))*d);U.uG.value[2].makeTranslation(0,0,sm(0,.5,bk)*d)}
      cfg.maj&&cfg.maj(U,t,dt);U.uPres.value=orb.r-(cfg.pres||10)}};
}
