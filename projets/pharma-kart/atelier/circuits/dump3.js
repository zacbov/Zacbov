const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:600}});
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
await p.route('**/*',r=>{const u=r.request().url();u.startsWith('file:')||u.startsWith('data:')||u.startsWith('blob:')?r.continue():r.abort()});
await p.goto('file://'+__dirname+'/index.html?mobile=0',{waitUntil:'domcontentloaded'});await p.waitForTimeout(6000);
const out=await p.evaluate(()=>{const o={};for(const l of ['rdc','ssol1','ssol2','ssol3','e1','entresol']){const g=levelGeometry(l);o[l]=JSON.parse(JSON.stringify(g,(k,v)=>v instanceof Map?undefined:v));}
o.keys=Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([a,b])=>[a,Array.isArray(b)?b.length:typeof b]))]));
o.cages=STAIR_CAGES;o.arc=ARCADES;o.fen=FENCES;o.gates=GATES;o.rails=RAILS;o.cour=COUR_FACADE;o.shafts=SHAFTS;try{o.v53=V53}catch(e){};o.places=PLACE_INDEX;o.vz=VZONES;o.part=PARTITIONS;return o;});
fs.writeFileSync('geom3.json',JSON.stringify(out));console.log(JSON.stringify(out.keys));await b.close()})()
