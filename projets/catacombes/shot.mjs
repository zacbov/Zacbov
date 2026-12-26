import {chromium} from 'playwright';
// usage: node shot.mjs sortie.png "q=high" largeur hauteur 'code'  attente_ms
const [,,out,q='',w='1280',h='720',code='',wait='600']=process.argv;
const b=await chromium.launch({executablePath:process.env.CH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h}}); const E=[]; p.on('pageerror',e=>E.push('PAGE '+e.message)); p.on('console',m=>{ if(['error','warning'].includes(m.type())&&!/ERR_|GPU stall|fonts/.test(m.text())) E.push(m.type()+' '+m.text().slice(0,900)); });
await p.goto('file://'+process.cwd()+'/dist/catacombes.html?shot=1&dyn=0&'+q); const t0=Date.now();
try{ await p.waitForFunction('window.__pret===true',null,{timeout:150000}); }catch(e){ E.push('PAS PRÊT'); }
console.log('prêt en',Date.now()-t0,'ms'); if(code){ const r=await p.evaluate(code); if(r!==undefined) console.log(JSON.stringify(r)); } await p.waitForTimeout(+wait);
await p.screenshot({path:out,timeout:120000}); const er=await p.evaluate(()=>window.__errs||[]); console.log([...new Set([...E,...er])].slice(0,8).join('\n')||'aucune erreur'); await b.close();
