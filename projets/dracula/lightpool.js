/* ===== Réserve de lumières : au lieu de 24 lumières ponctuelles évaluées pour chaque pixel de chaque surface (même à 30 m), le joueur n'en voit que 9
   (les plus proches, avec fondu quand une source entre ou sort), plus la lumière à ombres du feu et la lampe portée à la main.
   Le nombre de lumières de la scène reste constant : aucune recompilation de shader quand on change de pièce. ?pool=0 pour désactiver. ===== */
const LPOOL=(()=>{
 if(/[?&]pool=0/.test(location.search))return null;
 const N=9,src=[];S.updateMatrixWorld(true);
 S.traverse(o=>{if(!o.isPointLight||o.castShadow)return;for(let q=o.parent;q;q=q.parent)if(q===cam)return;const wp=new T.Vector3();o.getWorldPosition(wp);src.push({l:o,wp,par:o.parent,s:0})});
 if(src.length<=N)return null;
 src.forEach(e=>{if(e.par)e.par.remove(e.l)});
 const slots=[];for(let i=0;i<N;i++){const p=new T.PointLight(0xffffff,0,1,1.5);p.userData.pool=true;p.userData.keep=true;S.add(p);slots.push({p,cur:null,fade:0})}
 let t0=performance.now();
 function tick(c){const now=performance.now(),dt=Math.min(.1,(now-t0)/1000);t0=now;const cp=c.position;
  for(const e of src){const l=e.l;e.s=(l.visible&&l.intensity>.002)?(l.distance||1e3)-cp.distanceTo(e.wp):-1e9}
  const cand=src.filter(e=>e.s>-14).sort((a,b)=>b.s-a.s).slice(0,N),used=new Set();
  for(const s of slots){if(s.cur&&cand.includes(s.cur)){used.add(s.cur);s.fade=Math.min(1,s.fade+dt/.3)}else if(s.cur){s.fade=Math.max(0,s.fade-dt/.3);if(s.fade<=0)s.cur=null}}
  for(const e of cand){if(used.has(e))continue;const s=slots.find(q=>!q.cur);if(!s)break;s.cur=e;s.fade=0;used.add(e)}
  for(const s of slots){const e=s.cur,p=s.p;if(!e){p.intensity=0;continue}const l=e.l;p.position.copy(e.wp);p.color.copy(l.color);p.intensity=l.intensity*s.fade;p.distance=l.distance;p.decay=l.decay}}
 const prev=S.onBeforeRender;S.onBeforeRender=function(r,sc,c,rt){if(prev)prev.call(this,r,sc,c,rt);tick(c)};
 console.log('LPOOL : '+src.length+' lumières ponctuelles → '+N+' emplacements');
 return {tick,slots,src}
})();
