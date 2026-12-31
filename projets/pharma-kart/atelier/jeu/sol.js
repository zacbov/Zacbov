// t : "int" dalles polies à cabochons, "ext" dallage mouillé, "gazon" pelouse et piste de stabilisé, "bois" planches, "eau" bassin
function matSol(t){
  const T=NUIT.t, D={[t.toUpperCase()]:1}, [a,n]={int:[T.platre_c,T.dalle_n],ext:[T.dalle_c,T.dalle_n],gazon:[T.gazon_c,T.gazon_n],bois:[T.planche_c,T.planche_n],eau:[T.marbre_c,T.dalle_n],acier:[T.marbre_c,T.dalle_n],tapis:[T.platre_c,T.dalle_n],parquet:[T.planche_c,T.planche_n],carrel:[T.platre_c,T.dalle_n],matelas:[T.platre_c,T.dalle_n]}[t], F=FI.F;
  return new THREE.ShaderMaterial({defines:D,
    uniforms:{tC:{value:a},tN:{value:n},tG:{value:T.gravier_c},tGn:{value:T.gravier_n},tB:{value:T.bruit},tL:{value:T.sol_lum},tS:{value:T.champ},tR:uMiroir.t,uRM:uMiroir.M,uOk:uMiroir.ok,uPY:uMiroir.y,uPx:uMiroir.px,uB:uBrume,uT:uTemps,uR:{value:new THREE.Vector2(REGLAGES.flaques,REGLAGES.reflets)},
      uM:{value:new THREE.Vector4(1/K,1/FI.U,FI.OX,FI.OZ)},uF:{value:new THREE.Vector4(F[0],F[1],1/(F[2]-F[0]),1/(F[3]-F[1]))},uG:{value:new THREE.Vector4(...CHG)},uKp:uKarts.p,uKc:uKarts.c,uKs:uKarts.s,uKy:uKarts.y,uKd:uKarts.d},
    vertexShader:"attribute vec2 aLm;varying vec2 vLm;varying vec3 vP;varying vec3 vN;varying float vZ;void main(){vLm=aLm;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normal;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}",
    fragmentShader:`varying vec2 vLm;varying vec3 vP;varying vec3 vN;varying float vZ;
      uniform sampler2D tC,tN,tG,tGn,tB,tL,tS,tR;uniform mat4 uRM;uniform float uOk,uPY,uT;uniform vec4 uB,uM,uF,uG;uniform vec2 uPx,uR;uniform vec4 uKp[${NK}];uniform vec4 uKc[${NK}];uniform vec4 uKs[${NK}];uniform float uKy[${NK}];uniform vec3 uKd[${NK}];
      vec3 mir(vec2 u,float l){return textureLod(tR,u,l).rgb;}
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec2 w=vP.xz, m=w*uM.x, px=m*uM.y+uM.zw;                                                  // unités, mètres réels, pixels du plan
        vec2 cs=(px-uG.xy)/uG.zw; vec2 ch=texture2D(tS,cs).rg; float bord=ch.r*255./40.-1.5, ligne=ch.g*255./80.; if(cs.x<0.||cs.x>1.||cs.y<0.||cs.y>1.) {bord=-1.5;ligne=3.;}
        vec3 b1=texture2D(tB,m*.062,1.5).rgb,b2=texture2D(tB,m*.27+.37,.5).rgb,b3=texture2D(tB,m*.15+.11,2.).rgb;
        vec3 alb=vec3(.3); vec2 rn=vec2(0.); float rug=.3,rel=1.,eau=0.,poli=0.,F0=.021,refl=1.; float dl=abs(ligne-.23), gom=smoothstep(.13,.02,dl)*(.25+.75*b2.r)*step(0.,bord);   // passage des roues
        #ifdef INT
          // dalles rectangulaires de calcaire poli : beige, gris rosé, posées à joints décalés ; grandes dalles claires dans l'espace Gromaire
          float gr=step(px.x,3338.)*step(1400.,px.y); vec2 ta=mix(vec2(.62,.42),vec2(1.05,.70),gr); vec2 p=m/ta; float rg=floor(p.y); p.x+=mix(.5*mod(rg,2.),fract(rg*.37),gr); vec2 c=floor(p), f=fract(p)-.5; vec2 aa=fwidth(p); vec2 dj=(.5-abs(f))*ta; float ew=max(aa.x*ta.x,aa.y*ta.y); float jt=1.-smoothstep(.0015,.0025+ew*1.1,min(dj.x,dj.y)); jt*=.45+.55*(1.-smoothstep(.01,.05,ew));
          float h=h21(c), h2=h21(c+17.3); vec3 v=texture2D(tC,m*.55+h*7.3).rgb*1.12; float ve=abs(texture2D(tB,m*vec2(.13,.30)+h*3.1).r-texture2D(tB,m*vec2(.20,.41)+h*5.7).g); v*=1.-.13*smoothstep(.06,.0,ve); vec3 be=mix(vec3(.47,.405,.315),vec3(.52,.47,.395),h), ro=mix(vec3(.44,.375,.335),vec3(.40,.37,.34),h); vec3 pi=mix(be,ro,smoothstep(.55,.75,h2)); pi=mix(pi,mix(vec3(.55,.52,.46),vec3(.60,.565,.50),h),gr);
          alb=pi*v*1.33*(.90+.2*b1.g)*(.93+.14*h2); alb*=1.-.42*jt; rug=.085+.08*b1.r+.10*jt; rug+=smoothstep(.45,.85,b2.g)*.05; alb*=1.-.20*gom; rug+=.05*gom; poli=1.; F0=.045;
          rn=(vec2(h21(c+3.7),h21(c+9.1))-.5)*.011+(b3.rg-.5)*.010; rel=1.;                       // chaque dalle est posée très légèrement de travers
          float mo=smoothstep(3300.,3330.,px.x)*smoothstep(3850.,3400.,px.x)*step(px.y,1000.)*smoothstep(.62,.30,ligne+b2.b*.25-.1); alb*=1.-.35*mo; rug=mix(rug,.05,mo*.8);        // traces mouillées en rentrant du jardin
        #endif
        #ifdef EXT
          float abri=smoothstep(4194.,4186.,px.x)*step(4096.,px.x)*step(880.,px.y), cour=step(4200.,px.x)*step(896.,px.y)*step(-.5,vP.y*uM.x)*(1.-abri);
          vec2 u=m*.42; vec3 c=texture2D(tC,u).rgb,n=texture2D(tN,u).xyz; alb=c*vec3(.30,.29,.27)*(.75+.5*b1.g); rn=n.xy*2.-1.; rug=.30; float creux=b1.r*.55+b3.g*.45-n.z*.10*(1.-cour)+.06;
          if(cour>.5){ // allée claire et sableuse de la cour d'honneur, détrempée
            vec2 g=m*.9; vec3 gc=texture2D(tG,g).rgb,gn=texture2D(tGn,g).xyz; float lo=smoothstep(.02,.004,vZ*.0004); alb=mix(vec3(.62),gc,.55*lo+.25)*vec3(.46,.425,.36)*(.85+.30*b1.g); rn=(gn.xy*2.-1.)*.45; rug=.34; creux-=.055; }
          if(abri>.01){ // granito gris clair des arcades : éclats, longs joints, quelques fissures
            vec3 e1=texture2D(tG,m*1.9).rgb, e2=texture2D(tG,m*3.7+.4).rgb; float dz=clamp(1.-vZ*.030,0.,1.); vec3 te=vec3(.262,.258,.240)*(.86+.28*b1.g); te*=1.+dz*((e1.g-.45)*.9+smoothstep(.55,.75,e2.g)*.40-smoothstep(.40,.22,e2.g)*.42); vec2 jo=vec2(abs(fract(px.x/51.5-.02)-.5)*51.5/uM.y,abs(fract(m.y/1.75)-.5)*1.75); float ew=fwidth(m.x)+fwidth(m.y); float j2=1.-smoothstep(.003,.004+ew,min(.5*51.5/uM.y-jo.x,.875-jo.y)); float fi=1.-smoothstep(.0,.010+ew*1.5,abs(texture2D(tB,m*.11+.3).r-.5+.12*(b2.g-.5))); fi*=smoothstep(.55,.70,b3.r); te*=1.-.40*j2-.45*fi*(1.-smoothstep(.01,.06,ew));
            alb=mix(alb,te,abri); rn=mix(rn,(b3.rg-.5)*.012,abri); rug=mix(rug,.13+.10*b1.r,abri); poli=max(poli,abri*.8); F0=mix(F0,.04,abri); creux-=.10*abri; }
          float seuil=mix(1.02,.42,uR.x)+abri*.16; eau=smoothstep(seuil,seuil+.05,creux+(b2.g-.5)*.04); float film=smoothstep(seuil-.34,seuil+.02,creux)*(1.-.3*abri); alb*=mix(1.,mix(.55,.72,cour),film); rug=mix(rug*mix(1.1,.55,film),.035,eau); rel=mix(1.,.05,eau)*.9; alb*=1.-.25*gom;
        #endif
        #ifdef GAZON
          float bb=bord+(b2.g-.5)*.16; float pi=smoothstep(-.03,.06,bb);
          vec2 u=m*.55; vec3 c=texture2D(tC,u).rgb,n=texture2D(tN,u).xyz; vec3 he=c*mix(vec3(.050,.085,.022),vec3(.085,.105,.035),b1.b)*mix(1.25,2.1,step(4200.,px.x)); vec2 g=m*1.1; vec3 gc=texture2D(tG,g).rgb,gn=texture2D(tGn,g).xyz; vec3 st=gc*vec3(.23,.175,.115)*(.7+.6*b1.g);
          float cx=b1.r*.5+b3.g*.5+smoothstep(.16,.02,dl)*.14; float seuil=mix(1.,.44,uR.x); eau=smoothstep(seuil,seuil+.045,cx+(b2.g-.5)*.05)*pi; float film=smoothstep(seuil-.30,seuil,cx)*pi; st*=mix(1.,.50,film)*(1.-.30*gom); st=mix(st,st*.6,eau);
          alb=mix(he,st,pi); alb*=1.-.45*smoothstep(.10,.0,abs(bb-.02)); rn=mix((n.xy*2.-1.)*1.3,(gn.xy*2.-1.)*.9,pi); rug=mix(.62,mix(.42,.20,film),pi); rug=mix(rug,.03,eau); rel=mix(1.,.05,eau); refl=mix(.22,1.,pi);
        #endif
        #ifdef BOIS
          vec2 u=(abs(vN.x)>abs(vN.z)?m.yx:m)*.62; vec3 c=texture2D(tC,u).rgb,n=texture2D(tN,u).xyz; alb=c*vec3(.42,.25,.125)*(.8+.4*b1.g)*(1.-.4*gom); rn=n.xy*2.-1.; float film=smoothstep(.45,.75,b1.r*.6+b2.g*.4); alb*=1.-.35*film; rug=mix(.42,.16,film);
        #endif
        #ifdef EAU
          vec2 o=vec2(sin(m.x*3.1+uT*1.1+b1.r*5.)+sin(m.y*4.3-uT*.9),cos(m.x*2.7-uT*.8)+cos(m.y*3.7+uT*1.2+b1.g*4.)); rn=o*.035+(texture2D(tB,m*.4+uT*.02).rg-.5)*.12; rel=1.; rug=.03; eau=1.; alb=vec3(.01,.035,.035); float ca=pow(1.-abs(texture2D(tB,m*.23+vec2(uT*.013,uT*.009)).r-texture2D(tB,m*.21-vec2(uT*.011,-uT*.012)+.4).g),9.);
        #endif
        #ifdef ACIER
          // marches métalliques : caillebotis, nez de marche peint, contremarche dans l'ombre
          float n0=m.y/.285, s=fract(n0), w1=fwidth(n0); float nez=smoothstep(.80-w1,.80+w1,s), ombre=smoothstep(.34+w1,.0,s); vec2 g=abs(fract(m*vec2(22.,22.))-.5); float gr=mix(smoothstep(.12,.30,max(g.x,g.y)),.62,clamp(fwidth(m.x)*30.,0.,1.));
          alb=vec3(.085,.105,.115)*(.7+.6*b1.g)*mix(.45,1.15,gr); alb=mix(alb,vec3(.62,.40,.05)*(.6+.5*b2.g),nez*.85); alb*=1.-.72*ombre; rug=mix(.30,.18,b1.r); F0=mix(.24,.05,nez); rel=.35; rn=vec2(0.,(s-.5)*.10); poli=.4;
        #endif
        #ifdef TAPIS
          // tapis d'escalier rouge à galons dorés entre deux bandes de marbre, une marche tous les 30 cm
          float cx=(px.x-(px.x>4095.?4144.:4045.))/46., ax=abs(cx), wa=fwidth(cx); float n0=m.y/.30, s=fract(px.x>4095.?n0:-n0), w1=fwidth(n0); float ta=smoothstep(.70+wa,.70-wa,ax), ga=smoothstep(.030+wa,.030-wa,abs(ax-.63)); float ombre=smoothstep(.30+w1,.0,s), nez=smoothstep(.84-w1,.90+w1,s);
          vec3 ma=texture2D(tC,m*.55).rgb*vec3(.52,.47,.39); vec2 q=fract(vec2(cx*7.,m.y*3.4))-.5; float mo=smoothstep(.16,.13,abs(length(q)-.24))*.5+smoothstep(.10,.07,length(q)); vec3 ro=mix(vec3(.34,.018,.016),vec3(.52,.24,.05),mo*.55*step(ax,.56))*(.75+.5*b2.g); ro=mix(ro,vec3(.62,.40,.12),ga);
          alb=mix(ma,ro,ta)*(1.-.62*ombre)*(1.+.35*nez)*(1.-.18*gom); rug=mix(.20,.85,ta); refl=mix(.8,.12,ta); poli=1.-ta; rn=vec2(0.,(s-.5)*.05); F0=.04;
        #endif
        #ifdef PARQUET
          // sol de la bibliothèque : grands carreaux souples beige, cirés
          vec2 p=m/.61, c=floor(p), f=fract(p)-.5; vec2 aa=fwidth(p); float ew=max(aa.x,aa.y); float jt=(1.-smoothstep(.002,.004+ew*1.1,min(.5-abs(f.x),.5-abs(f.y))))*(1.-smoothstep(.02,.12,ew)*.7); float h=h21(c); float ma=texture2D(tB,m*.8+h*3.).g*.6+texture2D(tB,m*2.1+h).r*.4; alb=mix(vec3(.50,.425,.315),vec3(.56,.49,.375),h)*(.86+.28*ma)*(.90+.2*b1.g)*.80; alb*=1.-.35*jt; alb*=1.-.20*gom; rug=.10+.10*b1.r+.08*jt; poli=1.; F0=.045; rn=(vec2(h21(c+3.7),h21(c+9.1))-.5)*.010+(b3.rg-.5)*.014;
        #endif
        #ifdef CARREL
          // carrelage de réfectoire : damier crème et sauge
          vec2 p=m/.40, c=floor(p), f=fract(p)-.5; float aa=fwidth(p.x)+fwidth(p.y); float jt=1.-smoothstep(.006,.008+aa*1.1,min(.5-abs(f.x),.5-abs(f.y))); float da=mod(c.x+c.y,2.), h=h21(c); vec3 v=texture2D(tC,m*.5+h*7.).rgb; alb=mix(vec3(.60,.55,.45),vec3(.30,.40,.32),da)*v*(.92+.16*h); alb*=1.-.45*jt; alb*=1.-.18*gom; rug=.11+.10*b1.r+.12*jt; poli=1.; F0=.045; rn=(vec2(h21(c+3.7),h21(c+9.1))-.5)*.013+(b3.rg-.5)*.009;
        #endif
        #ifdef MATELAS
          vec2 p=m/vec2(1.42,1.2), f=fract(p)-.5; float bo=max(abs(f.x),abs(f.y)), aa=fwidth(p.x)+fwidth(p.y); float co=smoothstep(.485-aa,.49,bo); alb=vec3(.045,.17,.46)*(.85+.3*b1.g); float ga=smoothstep(.02+aa,.02,abs(bo-.43)); alb=mix(alb,vec3(.70,.70,.66),ga*.7); alb*=1.-.75*co; rug=.42; rel=.5; rn=f*smoothstep(.30,.5,bo)*.8; refl=.8;
        #endif
        rel*=1./(1.+vZ*.022); vec3 N=normalize(vN+vec3(rn.x,0.,-rn.y)*rel*.55);
        vec3 lq=texture2D(tL,vLm).rgb; vec3 L=lq*lq*${LMAX.toFixed(1)};
        vec3 Lk=vec3(0.); float om=1.;
        for(int i=0;i<${NK};i++){ if(abs(uKy[i]-vP.y)>3.) continue; vec2 d=w-uKp[i].xy; float r2=dot(d,d); if(r2>1600.) continue;
          vec2 f=uKp[i].zw; float av=dot(d,f), la=dot(d,vec2(-f.y,f.x)); float sol=smoothstep(2.2,.0,uKy[i]-vP.y);
          vec2 bx=max(abs(vec2(la,av))-uKd[i].xy,0.); om*=mix(1.,mix(.05,1.,smoothstep(-.12,1.25,length(bx))),sol);
          vec2 d3=d-uKs[i].xy; bx=max(abs(vec2(dot(d3,vec2(-f.y,f.x)),dot(d3,f)))-uKd[i].xy*vec2(.58,.67),0.); om*=1.-uKs[i].z*sol*(1.-smoothstep(0.,1.7,length(bx)));
          if(av>1.2){float x=av-1.6,wd=.55+.19*x; float ph=exp(-pow(abs(abs(la)-uKd[i].z)/wd,2.)*1.4)*smoothstep(.0,3.2,x)/(1.+x*x*.0075)*exp(-x*.045); Lk+=vec3(1.,.90,.74)*ph*uKc[i].a*.62;}
          else {float x=av+2.9; Lk+=vec3(1.,.03,.015)*exp(-la*la*.55-x*x*.42)*uKs[i].w;}
          Lk+=uKc[i].rgb/(1.+r2*.10); }
        L=L*om+Lk*mix(om,1.,.5); vec3 col=alb*L;
        #ifdef EAU
          col=vec3(.005,.10,.095)*(.35+ca*5.);
        #endif
        vec3 V=normalize(cameraPosition-vP); float nv=max(dot(N,V),0.); float F=F0+(1.-F0)*pow(1.-nv,5.);
        vec4 pr=uRM*vec4(vP,1.); vec2 ur=pr.xy/pr.w*.5+.5; vec3 dn=(viewMatrix*vec4(N-normalize(vN),0.)).xyz;ur+=dn.xy*vec2(.16,.30)*(1.-eau*.6); ur+=(b3.rb-.5)*.010*eau;
        float etal=mix(.006,.17,smoothstep(.05,.34,rug)), nl=mix(.0,3.6,smoothstep(.05,.34,rug)); vec3 R=vec3(0.); float tw=0.; float ji=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.6-.3;
        for(int i=0;i<7;i++){float t=(float(i)-3.+ji*.9)/3.; float p=exp(-t*t*1.7); vec2 o=vec2(t*etal*.045,t*etal); R+=min(mir(ur+o,nl),vec3(40.))*p; tw+=p;}
        R/=tw; float vis=uOk*smoothstep(.9,.15,abs(vP.y-uPY)); vec3 ci=L*.10+uB.rgb+vec3(.004,.006,.010); R=mix(ci,R,vis);
        float occ=mix(om,1.,.14); col+=R*F*mix(mix(.52,1.45,poli),.92,eau)*uR.y*refl*occ;
        float br=exp(-uB.a*uB.a*vZ*vZ); gl_FragColor=vec4(mix(uB.rgb,col,br),1.);
      }`});
}
