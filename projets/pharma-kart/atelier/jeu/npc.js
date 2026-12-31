function updateNPC(n,dt){
  if(n.finished)return; const canDrive=raceState==="racing";
  if(n.aiIdx===undefined) n.aiIdx=trackInfo(n.pos.x,n.pos.y,n.worldY||0).idx;
  let bA=0,bD=1e9; for(let a=-4;a<40;a++){ const q=samplePts[(n.aiIdx+a+SAMPLES)%SAMPLES],d=(q.x-n.pos.x)**2+(q.z-n.pos.y)**2+POIDS_Y*(q.y-(n.worldY||0))**2*(n.airborne?.2:1); if(d<bD){bD=d;bA=a;} } n.aiIdx=(n.aiIdx+bA+SAMPLES)%SAMPLES; if(bD>900&&!n.airborne) n.aiIdx=trackInfo(n.pos.x,n.pos.y,n.worldY||0).idx;
  const v=Math.abs(n.vel), pas=LGP/SAMPLES, serre=Math.max(courbure[(n.aiIdx+6)%SAMPLES],courbure[(n.aiIdx+14)%SAMPLES]), vis=Math.round((4.2+(1.3+v*.30)*Math.max(.12,1-serre*7))/pas), i=(n.aiIdx+vis)%SAMPLES, q=samplePts[i],t=sampleTan[i];
  // chaque pilote garde un léger décalage, réduit là où le passage est étroit
  if(n.decal===undefined) n.decal=[-1.3,1.3,-.4,.5][npcs.indexOf(n)]; let l=n.decal*(serre>.07?.25:1); NAP=sampleNap[i]; while(Math.abs(l)>.15&&distBord(q.x-t.z*l,q.z+t.x*l)<1.7) l*=.6;
  let diff=Math.atan2(q.x-t.z*l-n.pos.x,q.z+t.x*l-n.pos.y)-n.heading; diff=Math.atan2(Math.sin(diff),Math.cos(diff)); n.steer=Math.max(-1,Math.min(1,-diff*2.6)); const sharp=Math.abs(diff);
  // vitesse tenable dans les virages qui arrivent, compte tenu de la distance de freinage
  let vc=99; for(let a=2;a<70;a+=2){ const c=courbure[(n.aiIdx+a)%SAMPLES]; if(c<.012) continue; vc=Math.min(vc,Math.sqrt((n.turnRate*.80/c)**2+2*24*Math.max(0,a*pas-3))); }
  n.gas=canDrive&&n.vel<vc?1:0; n.brake=canDrive&&(n.vel>vc*1.08||(sharp>1.0&&n.vel>14))?1:0;
  // débloque un adversaire coincé contre un obstacle
  if(canDrive&&n.spinTime<=0){ n._bl=v<2.5?(n._bl||0)+dt:0; if(n._bl>1.4){ const s=samplePts[n.aiIdx],u=sampleTan[n.aiIdx]; n.pos.set(s.x,s.z); n.worldY=s.y+.02; n._gy=undefined; n._okx=undefined; n.airborne=false; n.heading=Math.atan2(u.x,u.z); n.vel=8; n._bl=0; } }
  if(n.item&&canDrive){ n.aiItemCD-=dt; if(n.aiItemCD<=0){ if(n.item==="boost"){ if(sharp<.2&&vc>60) useItemFor(n); } else if(n.item==="missile"){ if(targetAhead(n)) useItemFor(n); } else if(n.item==="shield"){ if(threatBehind(n)) useItemFor(n); } else useItemFor(n); n.aiItemCD=2+Math.random()*3; } }
}
// après l'arrivée : le véhicule dégage la ligne et se gare plus loin dans le hall, sans gêner ceux qui courent encore
let _rangArrivee=0;
function garer(p,dt){
  if(!p._pk){ const ti=trackInfo(p.pos.x,p.pos.y,p.worldY||0), r=_rangArrivee++; p._pk={s:ti.t*LGP,l:ti.lat,sT:Math.max(16,66-r*7),lT:(r%2?1:-1)*(ROAD_W-2.1),v:Math.min(30,Math.max(9,p._vf||9))}; if(p._pk.s>LGP*.5) p._pk.s-=LGP; }
  const k=p._pk, reste=k.sT-k.s; k.v=Math.min(k.v,Math.sqrt(Math.max(0,2*13*reste))); if(reste<.05) k.v=0; k.s+=k.v*dt; k.l+=(k.lT-k.l)*Math.min(1,dt*k.v*.10);
  const x=((k.s/LGP*SAMPLES)%SAMPLES+SAMPLES)%SAMPLES,i=x|0,u=x-i,a=samplePts[i],b=samplePts[(i+1)%SAMPLES],t=sampleTan[i], px=a.x+(b.x-a.x)*u-t.z*k.l, pz=a.z+(b.z-a.z)*u+t.x*k.l;
  if(k.v>.5){ const h=Math.atan2(px-p.pos.x,pz-p.pos.y); let d=h-p.heading; d=Math.atan2(Math.sin(d),Math.cos(d)); p.heading+=d*Math.min(1,dt*8); }
  p.pos.set(px,pz); p.vel=k.v; p.steer=0; p.boost=0; p.brake=reste<12?1:0; p.worldY=a.y+(b.y-a.y)*u+.02; p.nap=sampleNap[i]; p.airborne=false; p.spinTime=0; p.mesh.position.set(px,p.worldY,pz); p.mesh.rotation.set(-Math.atan2(b.y-a.y,LGP/SAMPLES),p.heading+Math.PI,0); const c=p.mesh.userData.chassis; if(c&&c.userData.wheels) for(const w of c.userData.wheels) w.rotation.x+=k.v*dt/.47;
}
