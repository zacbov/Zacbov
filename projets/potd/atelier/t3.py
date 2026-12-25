from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8103); p,b,g=ouvre('http://127.0.0.1:8103/essai.html?qualite=moyenne',640,360,False)
g.wait_for_function('window.PRET',timeout=240000)
print(g.evaluate('''()=>{ const R=[]; const rt=new THREE.WebGLRenderTarget(128,128,{type:THREE.HalfFloatType}), c=new THREE.PerspectiveCamera(90,1,.3,300), buf=new Uint16Array(128*128*4);
 vueA(2200,1700,-3.3,2500,1560,-1,1,0); E.scene.environment=null; E.uMiroir.ok.value=0; c.position.set(-37.7,-1.6,8.9); E.uTorche.P.value.set(0,-99,0); E.uTorche.C.value.set(0,0,0);
 const nan=()=>{ let n=0; for(const d of [[1,0,0],[-1,0,0],[0,1,.001],[0,-1,.001],[0,0,1],[0,0,-1]]){ c.lookAt(-37.7+d[0],-1.6+d[1],8.9+d[2]); c.updateMatrixWorld(); E.renderer.setRenderTarget(rt); E.renderer.render(E.scene,c); E.renderer.readRenderTargetPixels(rt,0,0,128,128,buf); for(let i=0;i<buf.length;i++) if((buf[i]&0x7c00)===0x7c00&&i%4<3) n++; } return n; };
 R.push('tout '+nan()); const L=[...E.DECOR.map(d=>d.o),...E.SOLS.map(d=>d.o)].filter(o=>o.visible); L.forEach(o=>o.visible=false); R.push('rien '+nan());
 for(const o of L){ o.visible=true; const n=nan(); if(n) R.push(n+' '+o.material.type+' '+JSON.stringify(o.material.defines||{})+' '+Object.keys(E.MC).find(k=>E.MC[k]===o.material)); o.visible=false; } return R; }'''))
b.close(); p.stop()
