  // MURS, COLONNES, CORDONS : glissement le long de l'obstacle (deux cercles, avant et arrière du véhicule)
  const ti=trackInfo(p.pos.x,p.pos.y,p.worldY||0); p.nap=NAP=ti.nap; p.onCurb=false;
  for(const av of [1.0,-1.0]){
    const ax=p.pos.x+Math.sin(p.heading)*av, az=p.pos.y+Math.cos(p.heading)*av, d=distBord(ax,az); if(d>=1.12) continue;
    const g=pente(ax,az), nx=g[0], nz=g[1], over=Math.min(1.5,1.12-d); p.pos.x+=nx*over; p.pos.y+=nz*over;
    const s=p.vel<0?-1:1, vers=-(Math.sin(p.heading)*s*nx+Math.cos(p.heading)*s*nz); if(vers<=0) continue;          // s'éloigne déjà de l'obstacle
    let tx=-nz,tz=nx; if(tx*Math.sin(p.heading)*s+tz*Math.cos(p.heading)*s<0){tx=-tx;tz=-tz;} let diff=Math.atan2(tx*s,tz*s)-p.heading; diff=Math.atan2(Math.sin(diff),Math.cos(diff));
    p.heading+=diff*Math.min(1,dt*11); const impact=Math.min(1,vers/.95); p.vel*=Math.pow(1-(.02+impact*.20),dt*60);
    if(impact>.22&&Math.abs(p.vel)>5&&worldTime-(p._lastWall||0)>.35){ p._lastWall=worldTime; buzz(p.slot,"wall"); for(let q=0;q<4;q++) spawnParticle(ax-nx*.8,(p.worldY||0)+.5,az-nz*.8,0xffcf5a,5,.3); }
    p.shake=Math.max(p.shake||0,impact*.6);
  }
