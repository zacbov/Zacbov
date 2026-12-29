// PHYSIQUE — la balle, les murs, les pentes et le trou. Unités : mètres et secondes.
// Ce fichier n'affiche rien : il se teste sans écran (atelier/robot.mjs).
export function creerTerrain(sec,lettre,PHYS,JEU){
  const I=sec.h.info, {U,OX,OZ}=I, C=I.circuits.find(c=>c.id===lettre), R=PHYS.rayon;
  const N=C.nappes.map(n=>({...n,c:new Uint8Array(sec.b,sec.o+n.p,n.w*n.h*2)})), P=C.piste, NP=P.length;
  const X=x=>x/U+OX, Z=z=>z/U+OZ;
  // distance au mur le plus proche dans la nappe n (négatif = dehors)
  const bord=(n,x,z)=>{ const C=n.c,W=n.w,u=Math.min(W-1.01,Math.max(0,(X(x)-n.o[0]-1)/2)),v=Math.min(n.h-1.01,Math.max(0,(Z(z)-n.o[1]-1)/2)),i=u|0,j=v|0,a=u-i,b=v-j,k=(j*W+i)*2,L=W*2; return ((C[k]*(1-a)+C[k+2]*a)*(1-b)+(C[k+L]*(1-a)+C[k+L+2]*a)*b)/40-1.5; };
  const sol=(n,x,z)=>{ const p=X(x),q=Z(z); for(const [x0,y0,x1,y1,h0,h1,axe] of n.H){ if(p<x0||p>x1||q<y0||q>y1) continue; const t=axe==="x"?(p-x0)/(x1-x0):(y1-q)/(y1-y0); return h0+(h1-h0)*t; } return n.d; };
  // coutures : là où l'on passe d'un étage à l'autre
  const S=[]; for(let i=0;i<NP;i++){ const a=P[i],b=P[(i+1)%NP]; if(a[3]!==b[3]) { const q=P[(i+4)%NP]; S.push({x:a[0],z:a[1],y:a[2],a:a[3],b:b[3],tx:q[0]-a[0],tz:q[1]-a[1]}); } }
  const R2=4*4;
  let cou=null; const voisine=(b,x,z)=>{ for(const s of S){ if(s.a!==b.nap&&s.b!==b.nap) continue; if((x-s.x)**2+(z-s.z)**2>R2||Math.abs(b.y-s.y)>2) continue; const o=s.a===b.nap?s.b:s.a, h=sol(N[o],x,z); if(h<b.y+.3&&h>b.y-3.6){ cou=s; return o; } } return -1; };
  const dist=(b,x,z)=>{ let d=bord(N[b.nap],x,z); const o=voisine(b,x,z); if(o>=0) d=Math.max(d,bord(N[o],x,z)); return d; };
  const nappeEn=(b,x,z)=>{ const o=voisine(b,x,z); if(o<0) return b.nap; const s=cou, e=bord(N[o],x,z), c=bord(N[b.nap],x,z); if(e>c+.05) return o; return e>R&&((x-s.x)*s.tx+(z-s.z)*s.tz>0?s.b:s.a)===o?o:b.nap; };
  const matiere=(x,y,z)=>{ const p=X(x),q=Z(z); let m="int",e=.6; for(const [t,x0,y0,x1,y1,h0,h1,axe] of I.sols){ if(p<x0||p>x1||q<y0||q>y1) continue; const f=axe==="x"?(p-x0)/(x1-x0):(y1-q)/(y1-y0), d=Math.abs(h0+(h1-h0)*f-y); if(d<e){e=d;m=t;} } return m; };
  const T={N,P,NP,lettre,bord,sol,dist,matiere,obstacles:[],trou:{x:0,y:-99,z:0},
    pointDe:i=>P[((i%NP)+NP)%NP],
    balle(i,dec=0){ const p=T.pointDe(i); return {x:p[0],z:p[1],y:sol(N[p[3]],p[0],p[1]),vx:0,vy:0,vz:0,nap:p[3],sol:true,arret:true,trou:false,t:0,lent:0,spin:0}; },
    frapper(b,cap,club,force,torsion=0){ const v=club.min+(club.max-club.min)*Math.max(0,Math.min(1,force)), a=club.angle*Math.PI/180, c=cap-torsion*JEU.torsion*Math.PI/180, h=v*Math.cos(a), dx=Math.sin(c), dz=Math.cos(c), [gx,gz]=pente(b);
      b.vx=dx*h; b.vz=dz*h; b.vy=v*Math.sin(a)+(gx*dx+gz*dz)*h; b.sol=club.angle===0; b.spin=club.angle?-torsion*.012:0; b.arret=false; b.t=0; b.lent=0; if(!b.sol) b.y+=.01; }};
  function pente(b){ const n=N[b.nap],e=.05,h=sol(n,b.x,b.z), f=(dx,dz)=>{ const a=sol(n,b.x+dx,b.z+dz)-h, c=h-sol(n,b.x-dx,b.z-dz); return Math.abs(a)<.06?(Math.abs(c)<.06?(a+c)/2:a):Math.abs(c)<.06?c:0; }; return [f(e,0)/e,f(0,e)/e]; }
  T.pente=pente;
  // position d'un obstacle mobile à l'instant t
  T.posObs=(o,t)=>{ const l=Math.sin(t*o.vit+o.ph)*o.amp; return [o.x+o.nx*l,o.z+o.nz*l]; };
  T.poserObstacle=(i,type,amp,vit)=>{ const a=T.pointDe(i-3),b=T.pointDe(i+3),l=Math.hypot(b[0]-a[0],b[1]-a[1]),p=T.pointDe(i); T.obstacles.push({type,amp,vit,ph:i,x:p[0],z:p[1],y:p[2],nx:-(b[1]-a[1])/l,nz:(b[0]-a[0])/l,cap:Math.atan2(b[0]-a[0],b[1]-a[1]),r:type==="chariot"?.42:.38}); };
  T.poserTrou=i=>{ const p=T.pointDe(i); T.trou={x:p[0],z:p[1],y:sol(N[p[3]],p[0],p[1])}; };
  // un pas de calcul. dire(événement, force) : prévient l'image et le son
  T.pas=(b,dt,temps,dire)=>{
    if(b.arret||b.trou) return; b.t+=dt; const g=PHYS.g, ox=b.x, oz=b.z;
    let v=Math.hypot(b.vx,b.vz), M=null;
    if(b.sol){ M=PHYS.sols[matiere(b.x,b.y,b.z)]; const [gx,gz]=pente(b), k=g*5/7/(1+gx*gx+gz*gz), f=M.f*g; b.vx-=k*gx*dt; b.vz-=k*gz*dt; v=Math.hypot(b.vx,b.vz); const n=Math.max(0,v-(f+v*.035)*dt); if(v>1e-6){ b.vx*=n/v; b.vz*=n/v; } v=n;
      if(v<.05&&Math.hypot(gx,gz)*5/7<M.f){ b.lent+=dt; if(b.lent>.12){ b.vx=b.vy=b.vz=0; b.arret=true; dire&&dire("arret",0); return; } } else b.lent=0; b.vy=b.vx*gx+b.vz*gz; }
    else { b.vy-=g*dt; if(b.spin&&v>.5){ const s=b.spin*dt*v; const x=b.vx; b.vx+=b.vz*s; b.vz-=x*s; } }
    b.x+=b.vx*dt; b.z+=b.vz*dt; b.y+=b.vy*dt;
    // murs, colonnes, cordons
    let d=dist(b,b.x,b.z); if(d<R){ const e=.07, gx=dist(b,b.x+e,b.z)-dist(b,b.x-e,b.z), gz=dist(b,b.x,b.z+e)-dist(b,b.x,b.z-e), l=Math.hypot(gx,gz); if(l<1e-5){ b.x=ox; b.z=oz; b.vx*=-.5; b.vz*=-.5; } else { const nx=gx/l,nz=gz/l; b.x+=nx*(R-d); b.z+=nz*(R-d); const w=b.vx*nx+b.vz*nz; if(w<0){ b.vx-=nx*w*(1+PHYS.mur); b.vz-=nz*w*(1+PHYS.mur); if(w<-.25) dire&&dire("mur",-w); } } if(dist(b,b.x,b.z)<-.25){ b.x=ox; b.z=oz; } }
    for(const o of T.obstacles){ if(Math.abs(b.y-o.y)>.8) continue; const [x,z]=T.posObs(o,temps), dx=b.x-x, dz=b.z-z, q=Math.hypot(dx,dz), m=o.r+R; if(q>m||q<1e-6) continue; const nx=dx/q,nz=dz/q; b.x=x+nx*m; b.z=z+nz*m; const u=Math.cos(temps*o.vit+o.ph)*o.amp*o.vit, w=(b.vx-o.nx*u)*nx+(b.vz-o.nz*u)*nz; if(w<0){ b.vx-=nx*w*1.7; b.vz-=nz*w*1.7; dire&&dire("obstacle",-w); } }
    b.nap=nappeEn(b,b.x,b.z);
    // sol
    let h=sol(N[b.nap],b.x,b.z);
    if(h>b.y+.14){ b.x=ox; b.z=oz; b.vx*=-.5; b.vz*=-.5; h=sol(N[b.nap],b.x,b.z); dire&&dire("mur",v); }      // marche trop haute
    if(b.sol){ if(b.y-h>.012&&h<b.y) { b.sol=false; b.spin=0; } else b.y=h; }
    else if(b.y<=h){ const [gx,gz]=pente(b), l=Math.sqrt(1+gx*gx+gz*gz), nx=-gx/l,ny=1/l,nz=-gz/l, w=b.vx*nx+b.vy*ny+b.vz*nz; M=PHYS.sols[matiere(b.x,h,b.z)]; b.y=h; b.spin*=.3;
      if(w<0){ const r=-w<.55?0:M.r; b.vx-=nx*w*(1+r); b.vy-=ny*w*(1+r); b.vz-=nz*w*(1+r); const k=1-M.f*1.6; b.vx*=k; b.vz*=k; if(r===0) b.sol=true; if(-w>.4) dire&&dire(M.r>.7?"matelas":"sol",-w); } }
    // le trou
    const tx=T.trou.x-b.x, tz=T.trou.z-b.z, q=Math.hypot(tx,tz); if(Math.abs(b.y-T.trou.y)<.12){ v=Math.hypot(b.vx,b.vz); const L=JEU.rayonTrou;
      if(q<L&&v<JEU.vitesseTrou*(1.15-.5*q/L)){ b.trou=true; b.arret=true; dire&&dire("trou",v); return; }
      if(q<L*2.4&&v<1.4&&q>1e-4){ const a=1.5*dt; b.vx+=tx/q*a; b.vz+=tz/q*a; } }
    if(b.t>28&&b.sol){ b.vx=b.vz=0; b.arret=true; dire&&dire("arret",0); }
  };
  // point du tracé le plus proche de la balle, entre le départ et le trou (sens = 1 ou -1)
  T.avance=(b,de,a)=>{ const sens=T.sens(de,a), n=T.longueur(de,a); let m=1e9,k=0; for(let j=-25;j<=n+15;j++){ const p=T.pointDe(de+j*sens), d=(p[0]-b.x)**2+(p[1]-b.z)**2+6*(p[2]-b.y)**2; if(d<m){m=d;k=j;} } return k; };
  T.sens=(de,a)=>{ const av=((a-de)%NP+NP)%NP; return av<=NP/2?1:-1; };
  T.longueur=(de,a)=>{ const av=((a-de)%NP+NP)%NP; return Math.min(av,NP-av); };
  const pasP=C.long/NP; T.pasP=pasP;
  T.reste=(b,de,a)=>{ const n=T.longueur(de,a), k=T.avance(b,de,a); return Math.max(Math.hypot(T.trou.x-b.x,T.trou.z-b.z)*(Math.abs(b.y-T.trou.y)<1?1:0),Math.abs(n-k)*pasP*.97); };
  // direction conseillée : le trou s'il est visible, sinon le point le plus lointain du tracé que l'on voit en ligne droite
  T.viser=(b,de,a)=>{ const libre=(x,z)=>{ const l=Math.hypot(x-b.x,z-b.z), n=Math.ceil(l/.15), q={...b}; for(let i=1;i<=n;i++){ q.x=b.x+(x-b.x)*i/n; q.z=b.z+(z-b.z)*i/n; q.nap=nappeEn(q,q.x,q.z); const h=sol(N[q.nap],q.x,q.z); if(h<=q.y+.3) q.y=Math.max(h,q.y-.12); if(dist(q,q.x,q.z)<R+.05) return false; } return true; };
    if(Math.abs(b.y-T.trou.y)<4&&libre(T.trou.x,T.trou.z)) return Math.atan2(T.trou.x-b.x,T.trou.z-b.z);
    const s=T.sens(de,a), n=T.longueur(de,a), k=T.avance(b,de,a); let c=null; for(let j=k+3;j<=n;j+=3){ const p=T.pointDe(de+j*s); if(Math.hypot(p[0]-b.x,p[1]-b.z)<.6) continue; if(libre(p[0],p[1])) c=p; else if(c) break; }
    if(!c) c=T.pointDe(de+Math.min(n,k+8)*s); return Math.atan2(c[0]-b.x,c[1]-b.z); };
  // joue un coup « à blanc » : sert à l'aide à la visée, au repère de force et au joueur automatique
  T.simuler=(b,cap,club,force,torsion,temps,{max=14,trace=null,dt=1/120}={})=>{ const q={...b}; T.frapper(q,cap,club,force,torsion); const n=max/dt; for(let i=0;i<n&&!q.arret;i++){ T.pas(q,dt,temps+i*dt); if(trace&&trace(q)) break; } return q; };
  // force qu'il faut pour arriver à hauteur du trou en visant ce cap
  T.repere=(b,cap,club,temps)=>{ const but=Math.hypot(T.trou.x-b.x,T.trou.z-b.z); let lo=0,hi=1,ok=false; for(let i=0;i<8;i++){ const f=(lo+hi)/2; let l=0,x=b.x,z=b.z; T.simuler(b,cap,club,f,0,temps,{max:9,dt:1/60,trace:q=>{ l+=Math.hypot(q.x-x,q.z-z); x=q.x; z=q.z; return l>but+.3; }}); if(l>but+.25){hi=f;ok=true;} else lo=f; } return ok?hi:1; };
  return T;
}
