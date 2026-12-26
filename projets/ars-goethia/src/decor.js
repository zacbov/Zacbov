
/* =====================================================================
   DÉCOR : dallage en relief, murets de pierre, sanctuaire, portail, brume. Les couleurs viennent de BIO. */
const mixc=(a,b,k)=>"#"+new T.Color(a).lerp(new T.Color(b),k).getHexString();
/* Peint deux toiles à la fois : couleur et relief (clair = haut). */
function sol(){const W=1040,H=760,F=qual?2.5:1.6,mk=()=>{const c=document.createElement("canvas");c.width=W*F;c.height=H*F;const x=c.getContext("2d");x.scale(F,F);return x},x=mk(),y=mk(),Q=20,rn=mulberry(dom.n*13),cw=CS*Q,gx=(W-GW*cw)/2,gy=(H-GH*cw)/2;
x.fillStyle=mixc(bio.g1,"#000000",.1);x.fillRect(0,0,W,H);y.fillStyle="#555";y.fillRect(0,0,W,H);
for(let i=0;i<1500;i++){const a=rn()*W,b=rn()*H,r=3+rn()*30,k=rn()<.5;x.fillStyle=k?`rgba(255,235,215,${rn()*.03})`:`rgba(0,0,0,${rn()*.13})`;y.fillStyle=k?`rgba(255,255,255,${rn()*.1})`:`rgba(0,0,0,${rn()*.13})`;[x,y].forEach(g=>{g.beginPath();g.ellipse(a,b,r,r*(.3+rn()*.5),rn()*3,0,7);g.fill()})}
/* fissures, teintées par l'élément */
for(let i=0;i<64;i++){let a=rn()*W,b=rn()*H,d=rn()*6.3;x.beginPath();y.beginPath();x.moveTo(a,b);y.moveTo(a,b);for(let k=0;k<9;k++){d+=(rn()-.5)*1.2;a+=Math.cos(d)*13;b+=Math.sin(d)*13;x.lineTo(a,b);y.lineTo(a,b)}x.strokeStyle=dom.el==="Feu"&&i%3===0?"rgba(255,96,28,.5)":"rgba(0,0,0,.5)";x.lineWidth=.8+rn()*1.6;x.stroke();y.strokeStyle="rgba(0,0,0,.8)";y.lineWidth=2;y.stroke()}
const bloc=(a,b,w,h,c,rel)=>{const j=()=>(rn()-.5)*1.8,P=[[a+j(),b+j()],[a+w*.5,b+j()*.7],[a+w+j(),b+j()],[a+w+j()*.7,b+h*.5],[a+w+j(),b+h+j()],[a+w*.5,b+h+j()*.7],[a+j(),b+h+j()]];[x,y].forEach((g,n)=>{g.beginPath();P.forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.fillStyle=n?`rgb(${rel},${rel},${rel})`:c;g.fill();if(!n){g.lineWidth=.9;g.strokeStyle="rgba(255,240,215,.13)";g.beginPath();P.slice(0,3).forEach(p=>g.lineTo(p[0],p[1]+.6));g.stroke();g.strokeStyle="rgba(0,0,0,.35)";g.beginPath();P.slice(4).forEach(p=>g.lineTo(p[0],p[1]-.6));g.stroke()}else{const d=g.createLinearGradient(a,b,a+w,b+h);d.addColorStop(0,"rgba(255,255,255,.16)");d.addColorStop(1,"rgba(0,0,0,.22)");g.fillStyle=d;g.fill()}})};
x.fillStyle="#07050a";x.fillRect(gx-7,gy-7,GW*cw+14,GH*cw+14);y.fillStyle="#222";y.fillRect(gx-7,gy-7,GW*cw+14,GH*cw+14);
for(let i=0;i<GW;i++)for(let j=0;j<GH;j++){const k=i+j*GW,a=gx+i*cw,b=gy+j*cw;
if(lvl.road[k]){/* chaussée : trois rangs de pavés décalés */for(let r=0;r<3;r++){let u=0;const h=cw/3;while(u<cw-.5){const w=Math.min(cw-u,cw*(.26+rn()*.2)),v=cw-u-w<4?cw-u:w;bloc(a+u+.8,b+r*h+.8,v-1.6,h-1.6,mixc(mixc(bio.rd,"#c9b494",.16+rn()*.2),"#000000",rn()*.22),120+rn()*90|0);u+=v}}}
else if(lvl.pad[k]){/* dalle d'invocation : pierre d'un bloc, cercle gravé */bloc(a+1.2,b+1.2,cw-2.4,cw-2.4,mixc(mixc(bio.pd,"#8d7f94",.2+rn()*.1),"#000000",rn()*.18),165);const m=a+cw/2,n=b+cw/2;[x,y].forEach((g,q)=>{g.strokeStyle=q?"rgba(0,0,0,.75)":"rgba(222,180,96,.27)";g.lineWidth=q?1.6:.9;g.beginPath();g.arc(m,n,cw*.35,0,7);g.stroke();g.beginPath();for(let s=0;s<4;s++){const t=s*1.571+.785;g.moveTo(m+Math.cos(t)*cw*.35,n+Math.sin(t)*cw*.35);g.lineTo(m+Math.cos(t)*cw*.52,n+Math.sin(t)*cw*.52)}g.stroke()})}
else{x.fillStyle=mixc(bio.g2,"#000000",.25);x.fillRect(a,b,cw+.5,cw+.5);y.fillStyle="#333";y.fillRect(a,b,cw+.5,cw+.5)}}
/* cadre gravé et points cardinaux */
x.strokeStyle="rgba(217,173,82,.5)";x.lineWidth=1.6;x.strokeRect(gx-11,gy-11,GW*cw+22,GH*cw+22);x.lineWidth=.7;x.strokeRect(gx-15,gy-15,GW*cw+30,GH*cw+30);
x.fillStyle="rgba(234,214,170,.72)";x.font='30px "Almendra SC",Georgia,serif';x.textAlign="center";const mot=(t,a,b,r)=>{x.save();x.translate(a,b);x.rotate(r);x.fillText(t,0,0);x.restore()};mot("Nord",W/2,gy-24,0);mot("Sud",W/2,gy+GH*cw+44,0);mot("Est",gx+GW*cw+28,H/2,Math.PI/2);mot("Ouest",gx-28,H/2,-Math.PI/2);
const tx=new T.CanvasTexture(x.canvas),bp=new T.CanvasTexture(y.canvas);tx.anisotropy=bp.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());
ground=new T.Mesh(new T.PlaneGeometry(52,38),new T.MeshPhongMaterial({map:tx,bumpMap:bp,bumpScale:.075,specular:0x2a2420,shininess:22}));ground.rotation.x=-Math.PI/2;LV.add(ground);
const loin=new T.Mesh(new T.PlaneGeometry(200,160),new T.MeshPhongMaterial({color:new T.Color(bio.g1).multiplyScalar(.7),specular:0}));loin.rotation.x=-Math.PI/2;loin.position.y=-.4;LV.add(loin);ground.userData.sol=loin.userData.sol=1;
/* ruines au loin */
const r2=mulberry(dom.n*7+1);for(let k=0;k<26;k++){const a=r2()*6.283,d=1+r2()*.45,px=Math.cos(a)*25*d,pz=Math.sin(a)*19*d;if(pz>12)continue;mkProp(bio.props[r2()*bio.props.length|0],px,pz,2.1+r2()*2.2,bio.pcol)}}
/* Carte douce du terrain interdit : sert de rive aux liquides. */
function bordTex(){const d=new Uint8Array(GW*GH*4);for(let k=0;k<GW*GH;k++){d[k*4]=lvl.terr[k]?255:0;d[k*4+3]=255}const t=new T.DataTexture(d,GW,GH,T.RGBAFormat);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
function murs(){const mat=new T.MeshPhongMaterial({color:0xffffff,flatShading:true,specular:0x1a1a1a,shininess:12}),R=mulberry(dom.n*71),L=[],P=[];
for(let i=0;i<GW;i++)for(let j=0;j<GH;j++)if(lvl.road[i+j*GW])[[0,-1],[0,1],[-1,0],[1,0]].forEach(([a,b])=>{const ni=i+a,nj=j+b;if(ni<0||nj<0||ni>=GW||nj>=GH||lvl.road[ni+nj*GW])return;const X=cx(i)+a*CS/2,Z=cz(j)+b*CS/2;for(let s=-1;s<=1;s++)L.push([X+(b?s*CS/3:0),Z+(a?s*CS/3:0),!!a]);if(R()<.28)P.push([X+(b?CS/2:0),Z+(a?CS/2:0)])});
const im=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,L.length+P.length*2),o=new T.Object3D(),c=new T.Color(),base=new T.Color(bio.wall).lerp(new T.Color(0x77706c),.55);let n=0;
L.forEach(([X,Z,v])=>{const h=.2+R()*.13;o.position.set(X,h/2,Z);o.scale.set(v?.17+R()*.04:.44,h,v?.44:.17+R()*.04);o.rotation.y=(R()-.5)*.11;o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n++,c.copy(base).multiplyScalar(.62+R()*.5))});
P.forEach(([X,Z])=>{o.rotation.y=(R()-.5)*.2;o.position.set(X,.26,Z);o.scale.set(.25,.52,.25);o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n++,c.copy(base).multiplyScalar(.75));o.position.y=.55;o.scale.set(.33,.08,.33);o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n++,c.copy(base).multiplyScalar(1.15))});
im.frustumCulled=false;im.castShadow=im.receiveShadow=true;LV.add(im)}
let coeur=null,flux=null;
function sanctuaire(){const X=cx(lvl.goal[0]),Z=cz(lvl.goal[1]),g=new T.Group(),p=pm(0xb9aa92,20),q=pm(0x857868,12),or=pm(0xd9a640,90);or.emissive.setHex(0x3a2408);
part(g,CY(1.28,1.42,.13,8),q,0,.065,0);part(g,CY(1.02,1.12,.12,8),p,0,.19,0);part(g,CY(.42,.5,.3,8),p,0,.4,0);part(g,CY(.5,.42,.07,8),or,0,.58,0);
for(let k=0;k<4;k++){const a=k*1.571+.785,x=Math.cos(a)*1.02,z=Math.sin(a)*1.02;part(g,BX(.32,.12,.32),q,x,.3,z);part(g,CY(.1,.125,1.25,8),p,x,.95,z);part(g,BX(.3,.1,.3),p,x,1.62,z);part(g,CY(0,.12,.34,4),or,x,1.83,z)}
part(g,G("couronne",()=>new T.TorusGeometry(1.02,.045,6,40)),or,0,1.7,0,Math.PI/2);merge(g);g.position.set(X,0,Z);LV.add(g);
const f=new T.Mesh(new T.CylinderGeometry(.22,.5,7,20,1,true),sm(PIL_FS,{uColor:{value:new T.Color(0xffd070)},uTime:U.uTime,uAlpha:{value:.38}}));f.position.set(X,3.6,Z);LV.add(f);
coeur=new T.Mesh(new T.OctahedronGeometry(.3),new T.MeshBasicMaterial({color:0xffe9a8}));coeur.scale.y=1.5;coeur.position.set(X,1.1,Z);coeur.userData.core=1;coeur.add(glow(0xffcc66,2.1,.7));LV.add(coeur)}
function portail(){const a=lvl.path[0],b=lvl.path[1],g=new T.Group(),n=pm(0x241a2c,60),r=pm(0x7c1f36,40);r.emissive.setHex(0x3a0814);
[-1,1].forEach(s=>{part(g,BX(.26,1.9,.3),n,s*.78,.95,0,0,0,s*-.05);part(g,CY(0,.17,.7,4),n,s*.86,2.15,0,0,0,s*-.28);part(g,BX(.08,1.3,.32),r,s*.73,1,0);for(let k=0;k<3;k++)part(g,CY(0,.07,.36,4),n,s*(.98+k*.03),.5+k*.5,0,0,0,-s*1.15)});
part(g,G("arcp",()=>new T.TorusGeometry(.78,.13,5,14,Math.PI)),n,0,1.75,0);part(g,CY(0,.1,.5,4),r,0,2.75,0);merge(g);
const v=new T.Mesh(new T.CircleGeometry(.92,40),sm(GATE_FS,{uTime:U.uTime,uInt:{value:1.3},uC:{value:new T.Color(0xff3b5c)}}));v.scale.set(.86,1.15,1);v.position.y=1.12;g.add(v);const l=glow(0xff3050,3.4,.55);l.position.y=1.1;g.add(l);
g.position.set(cx(a[0]),0,cz(a[1]));g.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);LV.add(g)}
/* Sens de marche : chevrons lumineux visibles entre les vagues. */
function ruban(){const P=[],V=[],I=[];lvl.path.forEach((c,k)=>{const d=lvl.path[k+1];if(!d)return;const dx=d[0]-c[0],dz=d[1]-c[1],n=P.length/3;[[0,-1],[0,1],[1,-1],[1,1]].forEach(([u,v])=>{P.push(cx(c[0])+dx*CS*u-dz*.34*v,.05,cz(c[1])+dz*CS*u+dx*.34*v);V.push(k+u,v)});I.push(n,n+1,n+2,n+1,n+3,n+2)});
const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("uv",new T.Float32BufferAttribute(V,2));g.setIndex(I);
flux=new T.Mesh(g,sm("uniform float uTime,uA;varying vec2 vUv;void main(){float u=vUv.x+abs(vUv.y)*.3;float f=fract(u-uTime*.7);float c=smoothstep(.1,.0,abs(f-.5))*smoothstep(1.,.6,abs(vUv.y));float o=pow(.5+.5*sin(vUv.x*.35-uTime*2.2),3.);gl_FragColor=vec4(vec3(1.,.68,.3)*c*(.16+.75*o)*uA,1.);}",{uTime:U.uTime,uA:{value:1}}));flux.frustumCulled=false;LV.add(flux)}
function brume(){const c=new T.Color(bio.fog).lerp(new T.Color(bio.acc),.13),m=new T.Mesh(new T.PlaneGeometry(130,110),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,c:{value:c}},vertexShader:"varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
fragmentShader:NZ+"uniform float uTime;uniform vec3 c;varying vec2 p;void main(){vec2 q=max(abs(p)-vec2(13.4,9.2),0.);float d=length(q);float n=noise(p*.16+uTime*.05)*.6+noise(p*.37-uTime*.07)*.4;float a=smoothstep(0.,9.,d+n*6.-3.)*(.3+.55*n);a=mix(a,1.,smoothstep(9.,23.,d+n*4.));gl_FragColor=vec4(c*(.75+.5*n),a);}"}));m.rotation.x=-Math.PI/2;m.position.y=.55;m.renderOrder=3;LV.add(m);scene.background=c.clone().multiplyScalar(.95)}
