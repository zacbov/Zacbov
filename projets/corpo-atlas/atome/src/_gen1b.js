/* ---------- lipides : POPC simplifié, construit atome par atome ---------- */
function lipide(x,y,h,rnd){ // h = +1 feuillet externe, -1 interne
  const o=[],z=(v)=>h*v,j=(a)=>(rnd()-.5)*a,an=rnd()*6.28,cx=Math.cos(an),sx=Math.sin(an),A=(dx,dy,dz,e,c,r)=>o.push({p:[x+dx*cx-dy*sx,y+dx*sx+dy*cx,z(dz)],e,c,r});
  const t=j(2.4);
  A(0,.2,23.6+t,'N',C.azo,1.6);A(1.2,.9,24.4+t,'C',C.tete,1.7);A(-1.2,.8,24.3+t,'C',C.tete,1.7);A(.2,-1.2,24.5+t,'C',C.tete,1.7);A(.3,.3,22.1+t,'C',C.tete,1.7);A(-.4,.9,20.9+t,'C',C.tete,1.7);A(-.2,.2,19.7+t,'O',C.oxy,1.45);
  A(.2,.2,18.3+t,'P',C.phos,1.95);A(1.5,.7,18.7+t,'O',C.oxy,1.5);A(-.7,-1,18.8+t,'O',C.oxy,1.5);A(.2,1.1,17+t,'O',C.oxy,1.45);A(0,.4,15.9+t,'C',C.tete,1.7);A(.3,-.8,15.1+t,'C',C.tete,1.7);A(-1,1,15+t,'C',C.tete,1.7);
  for(const s of[-1,1]){let px=s*1.9,py=s*.5,ph=rnd()*6.28;A(px,py,14.4+t*.6,'O',C.oxy,1.45);A(px*1.35,py+1.1,13.6+t*.6,'O',C.oxy,1.4);
    for(let i=0;i<13;i++){ph+=j(1.1);px+=Math.cos(ph)*.32;py+=Math.sin(ph)*.32;A(px+(i%2?.42:-.42),py,13.2+t*.5-i*1.02,'C',C.queue,1.75)}}
  return o}
function bicouche(LX,LY,pas,vide,det){const L=[];let id=1;for(const h of[1,-1])for(let x=-LX;x<=LX;x+=pas)for(let y=-LY;y<=LY;y+=pas*.88){const X=x+(Math.round(y/pas)%2?pas/2:0)+(alea()-.5)*2.2,Y=y+(alea()-.5)*2.2;if(vide(X,Y,h))continue;id++;
    if(det)for(const a of lipide(X,Y,h,alea))L.push({p:a.p,r:a.r,c:a.c,id,l:[X,Y],k:.16,g:0});
    else{const z=(alea()-.5)*3,v=.86+alea()*.2,q=C.queue.map((c)=>c*v);L.push({p:[X,Y,h*(20.5+z)],r:3.7,c:C.tete,id,l:[X,Y],k:.35},{p:[X+1.4,Y+1.2,h*(16.6+z)],r:2.9,c:C.phos,id,l:[X,Y],k:.35});for(const s of[-1,1])for(let i=0;i<3;i++)L.push({p:[X+s*2.1+(alea()-.5)*2,Y+(alea()-.5)*2,h*(12.4-i*4.4+z)],r:2.7,c:q,id,l:[X,Y],k:.35})}}
  return L}
