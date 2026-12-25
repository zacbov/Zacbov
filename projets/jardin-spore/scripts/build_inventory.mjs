// Écrit INVENTAIRE.md : toutes les plantes du jardin (carré, nom, nom latin, famille, type de modèle), plus les entrées de Plantes.json fusionnées comme doublons.
// Usage : node scripts/build_inventory.mjs [chemin/Plantes.json]
import fs from 'node:fs';
import { BEDS } from '../layout.js';
import { FICHES } from '../fiches.js';
import { DETAIL } from '../detail.js';
import { TG } from '../treegen-map.js';
import { PJM } from '../plantes-json.js';
const model = (id) => DETAIL[id] ? 'modèle détaillé (à la main)' : TG[id] ? `TreeGen${TG[id].approx ? ' (même genre)' : ''}` : PJM[id] ? `archétype ${PJM[id].a}` : 'série d\'origine';
const rows = [], seen = new Set();
for (const b of BEDS) for (const [id] of b.items) { if (seen.has(id) || !FICHES[id]) continue; seen.add(id); const f = FICHES[id]; rows.push([b.label, f.nom, f.latin, f.famille, model(id), id]) }
const esc = (s) => String(s ?? '').replace(/\|/g, '/');
let md = `# Inventaire du jardin des simples\n\n${rows.length} plantes distinctes, avec fiche. Généré par \`scripts/build_inventory.mjs\`.\n\n`;
const by = {}; for (const r of rows) by[r[4].replace(/ \(.*\)/, '')] = (by[r[4].replace(/ \(.*\)/, '')] || 0) + 1;
md += '## Répartition par type de modèle\n\n' + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${k} : ${v}`).join('\n') + '\n\n## Plantes (par carré)\n\n| Carré | Nom | Nom latin | Famille | Modèle | Identifiant |\n|---|---|---|---|---|---|\n' + rows.map((r) => '| ' + r.map(esc).join(' | ') + ' |').join('\n') + '\n';
const src = process.argv[2];
if (src && fs.existsSync(src)) {
  const norm = (s) => (s || '').toLowerCase().replace(/×/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const d = JSON.parse(fs.readFileSync(src, 'utf8')).Plantes, g = new Map();
  for (const p of d) { const k = norm(p.latin); (g.get(k) || g.set(k, []).get(k)).push(p.name) }
  const dups = [...g.entries()].filter(([, v]) => v.length > 1);
  md += `\n## Entrées de Plantes.json fusionnées (même nom latin)\n\n${d.length} entrées pour ${g.size} espèces : ${dups.length} espèces apparaissent deux fois (même plante décrite deux fois) et ne forment qu'une plante au jardin.\n\n` + dups.map(([k, v]) => `- ${v.join(' / ')} (${d.find((p) => norm(p.latin) === k).latin})`).join('\n') + '\n';
}
fs.writeFileSync(new URL('../INVENTAIRE.md', import.meta.url), md);
console.log('INVENTAIRE.md :', rows.length, 'plantes ;', JSON.stringify(by));
