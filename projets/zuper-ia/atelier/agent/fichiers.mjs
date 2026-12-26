// Lecture de la réponse de l'agent et écriture, strictement limitée au dossier du projet.
import fs from 'node:fs';
import path from 'node:path';
import { REGLAGES } from './reglages.mjs';

const TEXTE = /\.(html?|css|m?js|json|md|txt|svg|csv|xml|ya?ml|py|ts|tsx|jsx|glsl|vert|frag|webmanifest)$/i;

export function cheminSur(racine, p) {
  const propre = String(p).trim().replace(/^[`'"]|[`'"]$/g, '').replace(/^\.\//, '');
  if (!propre || propre.includes('\0') || propre.includes('\\') || path.isAbsolute(propre)) throw new Error('chemin refusé : ' + p);
  if (propre.split('/').some((x) => x === '..' || x.startsWith('.'))) throw new Error('chemin refusé : ' + p);
  if (!TEXTE.test(propre)) throw new Error('type de fichier refusé : ' + p);
  const abs = path.resolve(racine, propre);
  if (!abs.startsWith(path.resolve(racine) + path.sep)) throw new Error('chemin refusé : ' + p);
  return { rel: propre, abs };
}
const sansCloture = (t) => {
  const m = t.match(/^\s*```[\w-]*\n([\s\S]*?)\n?```\s*$/);
  return (m ? m[1] : t.replace(/^\n/, '')).replace(/\s*$/, '') + '\n';
};
export function analyser(texte) {
  const actions = []; let m;
  const re = /<<<(FICHIER|REMPLACE|SUPPRIME)\s+([^>\n]+)>>>(?:([\s\S]*?)<<<FIN>>>)?/g;
  while ((m = re.exec(texte))) {
    const [, type, chemin, corps] = m;
    if (type === 'SUPPRIME') { actions.push({ type, chemin }); if (corps !== undefined) re.lastIndex = m.index + m[0].indexOf('>>>') + 3; continue; }
    if (corps === undefined) throw new Error(`bloc ${chemin} non terminé`);
    if (type === 'FICHIER') { actions.push({ type, chemin, contenu: sansCloture(corps) }); continue; }
    const paires = [...corps.matchAll(/<<<CHERCHE>>>\n?([\s\S]*?)\n?<<<PAR>>>\n?([\s\S]*?)(?=\n?<<<CHERCHE>>>|\s*$)/g)].map((x) => [x[1], x[2]]);
    if (!paires.length) throw new Error(`remplacement vide dans ${chemin}`);
    actions.push({ type, chemin, paires });
  }
  const note = (texte.match(/<<<NOTE>>>([\s\S]*?)<<<FIN>>>/) || [])[1];
  return { actions, note: (note || '').trim().slice(0, 600) };
}
/* Tout est vérifié AVANT la première écriture : une réponse à moitié bonne ne laisse rien derrière elle. */
export function preparer(racine, { actions, note }) {
  if (!actions.length) throw new Error('aucun fichier dans la réponse');
  if (actions.length > REGLAGES.fichiersParEtape) throw new Error('trop de fichiers dans une seule étape');
  const etat = new Map();
  const lire = (c) => etat.has(c.rel) ? etat.get(c.rel) : fs.existsSync(c.abs) ? fs.readFileSync(c.abs, 'utf8') : null;
  for (const a of actions) {
    const c = cheminSur(racine, a.chemin);
    if (a.type === 'SUPPRIME') { etat.set(c.rel, null); continue; }
    let contenu = a.contenu;
    if (a.type === 'REMPLACE') {
      contenu = lire(c);
      if (contenu === null) throw new Error('remplacement dans un fichier absent : ' + c.rel);
      for (const [avant, apres] of a.paires) {
        const n = avant ? contenu.split(avant).length - 1 : 0;
        if (n !== 1) throw new Error(`passage ${n ? 'présent ' + n + ' fois' : 'introuvable'} dans ${c.rel} : « ${avant.slice(0, 60)} »`);
        contenu = contenu.replace(avant, () => apres);
      }
    }
    if (contenu.length > REGLAGES.tailleMaxFichier) throw new Error('fichier trop gros : ' + c.rel);
    etat.set(c.rel, contenu);
  }
  return { etat, note };
}
export function ecrire(racine, etat) {
  for (const [rel, contenu] of etat) {
    const { abs } = cheminSur(racine, rel);
    if (contenu === null) { fs.rmSync(abs, { force: true }); continue; }
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, contenu);
  }
}
export function lister(racine, base = '') {
  if (!fs.existsSync(path.join(racine, base))) return [];
  return fs.readdirSync(path.join(racine, base), { withFileTypes: true }).flatMap((d) => {
    const rel = base ? base + '/' + d.name : d.name;
    return d.isDirectory() ? lister(racine, rel) : d.isFile() ? [rel] : [];
  }).sort();
}
export function photographier(racine) { return new Map(lister(racine).map((f) => [f, fs.readFileSync(path.join(racine, f))])); }
export function restaurer(racine, photo) {
  for (const f of lister(racine)) if (!photo.has(f)) fs.rmSync(path.join(racine, f));
  for (const [f, c] of photo) { fs.mkdirSync(path.dirname(path.join(racine, f)), { recursive: true }); fs.writeFileSync(path.join(racine, f), c); }
}
/* Code existant à montrer au modèle, fichiers cités par l'étape d'abord, dans la limite du moteur. */
export function contexte(racine, prioritaires, max) {
  const tous = lister(racine).filter((f) => TEXTE.test(f));
  const ordre = [...new Set([...prioritaires.filter((f) => tous.includes(f)), ...tous.filter((f) => /index\.html$/.test(f)), ...tous])];
  let reste = max; const blocs = [], absents = [];
  for (const f of ordre) {
    const c = fs.readFileSync(path.join(racine, f), 'utf8');
    if (c.length <= reste) { blocs.push(`--- ${f} ---\n${c}`); reste -= c.length; } else absents.push(f);
  }
  return { texte: blocs.join('\n\n') || '(projet encore vide)', absents, arbre: tous.join('\n') || '(aucun fichier)' };
}
