// Fait correspondre les plantes de plantes-json.js aux espèces du générateur TreeGen (vendor/treegen, MIT) et écrit treegen-map.js.
// Règle : même nom latin (exact) ; à défaut, même genre pour les arbres, arbustes et grimpantes (approximatif, signalé). Les plantes qui ont
// un modèle détaillé écrit à la main (detail.js) gardent le leur. Lots : 1 arbres, 2 arbustes, 3 grimpantes/fougères/mousses, 4 fleurs, cultures, graminées…
// Usage : node scripts/build_treegen_map.mjs
import fs from 'node:fs';
import { findSpecies } from '../vendor/treegen/catalog.js';
import { PJM } from '../plantes-json.js';
import { FICHES_JSON } from '../fiches-json.js';
import { DETAIL } from '../detail.js';
const norm=s=>(s||'').toLowerCase().replace(/×/g,'').replace(/\s+/g,' ').trim(),genus=s=>norm(s).split(' ')[0];
const sp=findSpecies({}),byLat=new Map(),byGen=new Map();
for(const s of sp){byLat.set(norm(s.botanicalName),s);const g=genus(s.botanicalName);(byGen.get(g)||byGen.set(g,[]).get(g)).push(s)}
const LOT={tree:1,shrub:2,climber:3,fern:3,moss:3,marine:3,succulent:3};
const out={};
for(const [id,v] of Object.entries(PJM)){
  if(DETAIL[id])continue;
  const lat=norm(FICHES_JSON[id].latin);let m=byLat.get(lat),approx=false;
  if(!m&&['arbre','arbuste','liane'].includes(v.a)){const g=byGen.get(genus(lat));if(g){m=g.find(x=>x.kind==='tree'||x.kind==='shrub'||x.kind==='climber')||null;approx=!!m}}
  if(!m)continue;
  out[id]={s:m.name,k:m.kind,lot:LOT[m.kind]||4,approx,h:v.h};
}
const lots={};for(const [id,r] of Object.entries(out))(lots[r.lot]=lots[r.lot]||[]).push(id);
let js="// Correspondance plantes du jardin ↔ espèces TreeGen, générée par scripts/build_treegen_map.mjs (ne pas éditer à la main).\n// s = espèce TreeGen, k = type, lot = lot d'intégration, approx = même genre seulement, h = hauteur cible en mètres (celle de plantes-json.js).\nexport const TG={\n";
for(const [id,r] of Object.entries(out))js+=`  ${id}:${JSON.stringify(r)},\n`;
js+="};\nexport const TG_LOTS="+JSON.stringify(lots)+";\n";
fs.writeFileSync(new URL('../treegen-map.js',import.meta.url),js);
console.log('plantes mappées:',Object.keys(out).length,'| par lot:',Object.fromEntries(Object.entries(lots).map(([k,v])=>[k,v.length])),'| approximatives:',Object.values(out).filter(r=>r.approx).length);
for(const k of ['hetre','erable_a_sucre','camphrier','savonnier'])console.log(k,'→',Object.keys(PJM).filter(i=>i.startsWith(k)).join(',')||'absent de plantes-json.js');
