function updateObstacles(dt,time){
  for(const o of obstacles){
    const lat=Math.sin(time*o.speed+o.phase)*o.amp;
    const x=o.cx+o.nx*lat, z=o.cz+o.nz*lat;
    o.mesh.position.x=x; o.mesh.position.z=z;
    if(o.type==="robot") o.mesh.rotation.y+=dt*3;
    o.x=x; o.z=z;
    // collision karts (humains + PNJ)
    for(const p of allKarts()){
      if(!p.active||p.finished)continue;
      if((p.pos.x-x)**2+(p.pos.y-z)**2 < o.r*o.r && Math.abs((p.worldY||0)-o.cy)<2.4){
        if(p.shield>0) continue;
        if(o.type==="puddle"){ slowDown(p); }
        else if(o.type==="robot"){ if(p.spinTime<=0){ p.spinTime=0.7; p.vel*=0.5; buzz(p.slot,"hit"); } }
        else { spinOut(p); } // cart = tête-à-queue
      }
    }
  }
}

