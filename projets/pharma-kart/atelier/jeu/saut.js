  // RELIEF : le véhicule suit le sol ; s'il arrive vite en haut d'une rampe, il décolle
  NAP=p.nap; let groundY=solY(p.pos.x,p.pos.y)+.02; const GRAV=30;
  if(p._okx!==undefined&&groundY-(p.worldY??groundY)>.30*K){ p.pos.x=p._okx; p.pos.y=p._okz; p.vel*=-.25; if(p.airborne) p.vel=0; groundY=solY(p.pos.x,p.pos.y)+.02; p._gy=undefined; }   // pied d'une façade ou d'un quai : on ne remonte pas à la verticale
  p._okx=p.pos.x; p._okz=p.pos.y; if(p._gy===undefined) p._gy=groundY; if(p.worldY===undefined) p.worldY=groundY;
  if(p.airborne){ p._groundRef=groundY; p.vy-=GRAV*dt; p.worldY+=p.vy*dt;
    if(p.worldY<=groundY){ const chute=p.vy-(groundY-p._gy)/Math.max(dt,.004); p.worldY=groundY; p.airborne=false; p._vg=(groundY-p._gy)/Math.max(dt,.004); p.shake=Math.max(p.shake||0,Math.min(1.3,Math.abs(chute)*.07)); p.vel*=.97; if(isHuman(p)&&chute<-5) buzz(p.slot,"hit"); if(chute<-4) for(let s=0;s<8;s++) spawnParticle(p.pos.x,groundY+.3,p.pos.y,0xcfd8e0,4,.4); p.vy=0;
      if(chute<-22){ p.airborne=true; p.vy=Math.min(11,-chute*.17); p.worldY=groundY+.03; if(isHuman(p)) buzz(p.slot,"damage"); for(let s=0;s<14;s++) spawnParticle(p.pos.x,groundY+.4,p.pos.y,0x9fc6ff,9,.6); } }     // grande chute : le matelas renvoie le véhicule
  }else{ const vs=Math.max(-14,Math.min(14,(groundY-p._gy)/Math.max(dt,.004))), prevu=p.worldY+(p._vg||0)*dt-.5*GRAV*dt*dt;
    if(Math.abs(p.vel)>9&&prevu>groundY+.02&&(p._vg||0)-vs>GRAV*dt*1.5+.8){ p.airborne=true; p.vy=p._vg||0; p.worldY=Math.max(groundY,prevu); if(isHuman(p)&&p.vy>3) buzz(p.slot,"boost"); }
    else { p.worldY=groundY; p._vg=vs; p.vel-=Math.max(-.35,Math.min(.35,vs/Math.max(6,Math.abs(p.vel))*Math.sign(p.vel||1)))*17*dt; } }
  p._gy=groundY;
