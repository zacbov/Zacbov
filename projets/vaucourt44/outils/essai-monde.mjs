import fs from 'fs';import vm from 'vm';vm.runInThisContext(fs.readFileSync('src/fabrique.js','utf8'));
const {batir}=await import('../src/monde.js');console.time('batir');const m=batir(globalThis.FAB);console.timeEnd('batir');let t=0;for(const k in m.lots){const n=m.lots[k].P.length/9;t+=n;console.log(k,n,m.lots[k].P.some(x=>!isFinite(x))?'NaN!':'')}
console.log('total',t,'sol',m.sol.I.length/3,'col',m.col.S.length,m.col.P.length/9,'haie',m.haieCol.S.length,'feuilles',m.feuilles.length/10);
