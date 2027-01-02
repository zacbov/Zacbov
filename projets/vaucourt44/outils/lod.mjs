// Maillages très légers des soldats et des armes : node outils/lod.mjs (après outils/modeles3.py), puis assembler. Écrit res/lod.bin et res/lod.json
import fs from 'fs'; import { execFileSync } from 'child_process'; import { MeshoptSimplifier as M } from 'meshoptimizer'; await M.ready;
const PY = `import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':320,'height':180}); g.goto('file://${process.cwd()}/public/index.html?photo=1&q=bas'); g.wait_for_function('window.__pret',timeout=300000)
    r=g.evaluate("""()=>{const V=__V,o={},b=a=>{const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},f=(k,G)=>{const p=G.attributes.position,P=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){P[i*3]=p.getX(i);P[i*3+1]=p.getY(i);P[i*3+2]=p.getZ(i)}o[k]=[b(P),b(new Uint32Array(G.index.array))]};V.modeles.forEach((l,c)=>l.forEach((m,i)=>f('s'+c+i,m.loin)));for(const A of V.jeu.armesCamp)for(const n in A)f('a'+n,A[n].tout);return o}""")
    json.dump(r,open('/tmp/lod-src.json','w')); b.close()`;
execFileSync('python3', ['-c', PY], { stdio: 'inherit' }); const S = JSON.parse(fs.readFileSync('/tmp/lod-src.json')), L = {}, T = []; let o = 0;
for (const k in S) { const f = x => { const b = Buffer.from(x, 'base64'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, P = new Float32Array(f(S[k][0])), I = new Uint32Array(f(S[k][1])), but = k[0] === 's' ? 1500 : 420, n = Math.min(I.length, but * 3); let [J] = M.simplify(I, P, 3, n, .06); if (J.length > n * 1.5) [J] = M.simplify(I, P, 3, n, .3); L[k] = [o, J.length, P.length / 3]; T.push(Buffer.from(J.buffer, J.byteOffset, J.byteLength)); o += J.byteLength; console.log(k, I.length / 3, '->', J.length / 3); }
fs.writeFileSync('res/lod.bin', Buffer.concat(T)); fs.writeFileSync('res/lod.json', JSON.stringify(L));
