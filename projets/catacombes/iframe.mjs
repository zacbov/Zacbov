/* Lance le jeu dans une iframe restrictive : sans manette, sans stockage, sans son au besoin. */
import {chromium} from 'playwright'; import http from 'http'; import fs from 'fs';
const F={'/ancien':'/tmp/ancien.html','/neuf':'dist/catacombes.html'};
const srv=http.createServer((q,r)=>{ const u=new URL(q.url,'http://x'); r.setHeader('content-type','text/html;charset=utf-8'); if(F[u.pathname]) return r.end(fs.readFileSync(F[u.pathname]));
  r.end(`<body style="margin:0"><iframe id=f style="border:0;width:420px;height:320px" ${u.searchParams.get('sb')||''} allow="gamepad 'none'; autoplay 'none'; fullscreen 'none'" src="${u.searchParams.get('p')}?q=low"></iframe>`); }).listen(8123);
const b=await chromium.launch({executablePath:process.env.CH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [nom,p,sb,init] of [['ANCIEN, iframe bac à sable','/ancien','sandbox="allow-scripts"'],['NEUF, iframe bac à sable','/neuf','sandbox="allow-scripts"'],['NEUF, iframe simple','/neuf',''],['NEUF, son refusé','/neuf','sandbox="allow-scripts"','window.AudioContext=class{constructor(){throw new Error("refusé")}}']]){
  const c=await b.newContext({viewport:{width:420,height:320}}); if(init) await c.addInitScript(init); const pg=await c.newPage(); const E={}; pg.on('pageerror',e=>E[e.message]=(E[e.message]||0)+1); pg.on('console',m=>{ if(m.type()==='error'&&!/ERR_|status of/.test(m.text())) E[m.text().slice(0,160)]=1; });
  await pg.goto('http://localhost:8123/?p='+p+'&sb='+encodeURIComponent(sb)); const fr=await (await pg.waitForSelector('#f')).contentFrame();
  let r; try{ await fr.waitForFunction('window.__pret===true',null,{timeout:60000}); await pg.waitForTimeout(800); await fr.click('#bStart',{timeout:8000}); await pg.waitForTimeout(2500);
    const a=await fr.evaluate('[__jeu.L.G.time,__jeu.L.G.p.x,__jeu.L.G.p.y]'); await pg.keyboard.down('KeyD'); await pg.waitForTimeout(900); await pg.keyboard.up('KeyD'); await pg.keyboard.down('KeyA'); await pg.waitForTimeout(900); await pg.keyboard.up('KeyA'); await pg.keyboard.press('Space'); const z=await fr.evaluate('[__jeu.L.G.time,__jeu.L.G.p.rollCd>0]');
    r={tempsAvance:z[0]>a[0]&&z[0]>0,esquive:z[1]}; if(nom.includes('NEUF, iframe bac')) await pg.screenshot({path:'if.png'}); }catch(e){ r='BLOQUÉ '+e.message.slice(0,120); }
  console.log(nom,JSON.stringify(r),JSON.stringify(E)); await c.close(); }
await b.close(); srv.close();
