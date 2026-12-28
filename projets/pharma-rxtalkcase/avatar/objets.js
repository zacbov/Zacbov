/* Gestes du pharmacien : catalogue des objets de la réserve, scènes d'application sur le patient, objets dessinés quand le fichier 3D manque.
   Chaque objet a un nom de fichier simple (dossier avatar/equip/). S'il est absent, une version dessinée le remplace (sauf mention).
   Familles : vaccination, TROD, constantes, inhalation, pansement, tique, réanimation, injection IV (hôpital), orthèses et dispositifs. */
import * as THREE from 'three';
import { ouvrirCoupeIM } from './coupe_im.js';
import { lancer as lancerJeu } from './jeux/base.js';
import { contour, ruban, texMetre, tronc, nuage } from './ancrage.js';
import { ITEMS, pose, forearm, forearmSkin, foot, surfW, armOnTable, handsDown, handsOnThighs, P, V3, body } from './equip.js';

/* ---------- repères du visage, des doigts, des bras ---------- */
function headPt(b, off) {                                    // point du visage : décalage (repère du modèle, depuis l'os de la tête) qui suit les mouvements de la tête
  const R = b.rig, hb = R.bones.Head, q = hb.getWorldQuaternion(new THREE.Quaternion()).multiply(R.restWQ.Head.clone().invert());
  return b.W('Head').add(off.clone().applyQuaternion(q));
}
const headDir = (b, d) => { const R = b.rig, q = R.bones.Head.getWorldQuaternion(new THREE.Quaternion()).multiply(R.restWQ.Head.clone().invert()); return d.clone().applyQuaternion(q).normalize(); };
const FACE0 = { front: V3(0, 0.088, 0.112), nez: V3(0, 0.02, 0.118), narine: V3(0.008, 0.0, 0.112), bouche: V3(0, -0.032, 0.108), menton: V3(0, -0.07, 0.1), oeil: V3(0.033, 0.06, 0.1), lobe: V3(0.075, -0.01, 0.0), masque: V3(0, -0.006, 0.112) };
let FACE = FACE0, faceOf = null;
function faceFor(b) {                                        // repères du visage lus sur le modèle (patient ou patiente), en décalage depuis l'os de la tête au repos
  const D = b.D; if (!D || !D.head0 || !D.mouth) return FACE0; if (faceOf === D) return FACE; faceOf = D;
  const h0 = D.head0, rel = (p, dx = 0, dy = 0, dz = 0) => p.clone().sub(h0).add(V3(dx, dy, dz)), e = D.eyes && D.eyes.find((x) => x.x > 0);
  FACE = { front: rel(D.forehead, 0, 0, 0.004), nez: rel(D.nose || D.mouth, 0, 0, 0.003), narine: rel(D.nose || D.mouth, 0.008, -0.014, -0.006), bouche: rel(D.mouth, 0, 0, 0.004), menton: rel(D.chin, 0, 0, 0.004),
    oeil: e ? rel(e, 0, 0, 0.014) : FACE0.oeil, lobe: D.lobe ? rel(D.lobe, -0.004, 0, 0) : FACE0.lobe, masque: D.nose ? rel(D.nose.clone().lerp(D.mouth, 0.5), 0, 0, 0.0) : FACE0.masque };
  return FACE;
}
const fingerTip = (b, s = 'Left') => {                        // bout de l'index : pas d'os au bout sur certains modèles (la direction sortait nulle → oxymètre et autopiqueur à côté du doigt)
  const b3 = b.W(s + 'HandIndex3'), b2 = b.W(s + 'HandIndex2'), b4 = b.W(s + 'HandIndex4'), dir = (b4 && b4.distanceTo(b3) > 0.004 ? b4.clone().sub(b3) : b3.clone().sub(b2)).normalize(), L = Math.max(0.022, b3.distanceTo(b2) * 1.05);
  const hq = b.rig.bones[s + 'Hand'].getWorldQuaternion(new THREE.Quaternion()), pal = b.rig.palmL[s].clone().applyQuaternion(hq); pal.addScaledVector(dir, -pal.dot(dir)).normalize();
  return { p: b3.clone().addScaledVector(dir, L), dir, dos: pal.negate() }; };
const deltoid = (b, s, f = 0.28) => { const a = b.W(s + 'Arm'), e = b.W(s + 'ForeArm'), side = b.side(s), ax = e.clone().sub(a).normalize(); const n = side.clone().sub(ax.clone().multiplyScalar(side.dot(ax))).normalize();
  return { p: a.clone().lerp(e, f).add(n.clone().multiplyScalar(b.rig.armR * 0.8)), n, up: ax.clone().negate() }; };
const TIERS = { deltoide: 0.28, deltoideH: 0.1, deltoideB: 0.46 }, DELTOS = ['deltoide_G', 'deltoide_D', 'deltoideH_G', 'deltoideH_D', 'deltoideB_G', 'deltoideB_D'];   // vaccination : tiers moyen (correct), tiers supérieur et inférieur (erreurs montrées en coupe)
const WOUND = 0.3;                                            // position de la plaie et de la tique sur l'avant-bras gauche

/* ---------- objets dessinés (remplacent un fichier absent) ---------- */
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
const mesh = (g, m, pos, rot) => { const x = new THREE.Mesh(g, m); if (pos) x.position.set(...pos); if (rot) x.rotation.set(...rot); return x; };
function screenTex(lines, w = 256, h = 128, bg = '#0b1a14', fg = '#5dffb0') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(([t, size, y, col]) => { g.font = `700 ${size}px ui-monospace,monospace`; g.fillStyle = col || fg; g.fillText(t, w / 2, y); });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
export const PROC = {
  oxymetre: () => { const g = new THREE.Group();                        // pince de doigt : le doigt entre selon -z, écran sur le dessus (+y)
    g.add(mesh(new THREE.BoxGeometry(0.036, 0.016, 0.055), M(0x2f6fd6), [0, 0.013, 0])); g.add(mesh(new THREE.BoxGeometry(0.034, 0.014, 0.05), M(0xe9eef2), [0, -0.012, 0]));
    const scr = mesh(new THREE.PlaneGeometry(0.026, 0.018), new THREE.MeshBasicMaterial({ map: screenTex([['--', 50, 64]]) }), [0, 0.0215, 0.004], [-Math.PI / 2, 0, 0]); scr.name = 'ecran'; g.add(scr); return g; },
  ecouvillon: () => { const g = new THREE.Group();                      // tige de 15 cm, bout floqué en -y
    g.add(mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.15, 8), M(0xf3f3f3), [0, 0, 0])); g.add(mesh(new THREE.CapsuleGeometry(0.0022, 0.012, 4, 8), M(0xf7f0dc, { roughness: 0.95 }), [0, -0.075, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.004, 10), M(0x3a7bd5), [0, 0.02, 0])); return g; },
  abaisse: () => mesh(new THREE.BoxGeometry(0.018, 0.15, 0.002), M(0xdcc191, { roughness: 0.9 })),   // bâtonnet de bois, bout en -y
  cassette: (res = 'negatif') => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.075, 0.006, 0.022), M(0xf4f4f4)));
    const c = document.createElement('canvas'); c.width = 300; c.height = 90; const x = c.getContext('2d'); x.fillStyle = '#fafafa'; x.fillRect(0, 0, 300, 90); x.fillStyle = '#ddd'; x.fillRect(110, 30, 110, 30);
    x.fillStyle = '#c0306a'; x.fillRect(175, 30, 6, 30); if (res === 'positif') x.fillRect(140, 30, 6, 30); x.fillStyle = '#333'; x.font = '700 22px sans-serif'; x.fillText('C', 170, 80); x.fillText('T', 135, 80); x.beginPath(); x.arc(50, 45, 16, 0, 7); x.fillStyle = '#ddd'; x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; g.add(mesh(new THREE.PlaneGeometry(0.072, 0.0216), new THREE.MeshBasicMaterial({ map: t }), [0, 0.0031, 0], [-Math.PI / 2, 0, 0])); return g; },
  chambre: () => { const g = new THREE.Group();                         // chambre d'inhalation : embout buccal en -z, aérosol doseur au bout (+z)
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 24, 1, true), M(0xcfe8ff, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }), [0, 0, 0], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.03, 20), M(0xffffff), [0, 0, -0.085], [-Math.PI / 2, 0, 0])); g.add(mesh(new THREE.BoxGeometry(0.022, 0.012, 0.025), M(0xf2c14e), [0, 0, -0.11]));
    g.add(mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.02, 24), M(0x2d6bd8), [0, 0, 0.075], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.03, 0.07, 0.022), M(0x3a8be0), [0, 0.035, 0.095])); g.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.05, 16), M(0xdddddd), [0, 0.085, 0.095])); return g; },
  nebuliseur: () => { const g = new THREE.Group();                      // masque facial (ouverture en -z) + godet + tuyau
    const mask = mesh(new THREE.SphereGeometry(0.055, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2.2), M(0xe8f4ff, { transparent: true, opacity: 0.6, side: THREE.DoubleSide }), [0, 0, 0], [-Math.PI / 2, 0, 0]); mask.scale.set(1, 1.25, 0.8); g.add(mask);
    g.add(mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.05, 16), M(0xf7f7f7, { transparent: true, opacity: 0.8 }), [0, -0.05, 0.05]));
    const tube = new THREE.CatmullRomCurve3([V3(0, -0.075, 0.05), V3(0, -0.15, 0.07), V3(0.05, -0.25, 0.04)]); g.add(mesh(new THREE.TubeGeometry(tube, 20, 0.004, 8), M(0x9fd3ff, { transparent: true, opacity: 0.7 })));
    return g; },   // l'élastique est tendu autour de la tête réelle (sangleTete)
  ppc: () => { const g = new THREE.Group();                             // masque nasal de PPC (ouverture en -z), harnais, tuyau
    const sh = mesh(new THREE.SphereGeometry(0.024, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), M(0xdfeaf0, { transparent: true, opacity: 0.75, side: THREE.DoubleSide }), [0, 0.004, 0], [-Math.PI / 2, 0, 0]); sh.scale.set(0.9, 1.25, 0.8);   /* coque nasale : environ 4,5 × 6 cm */ g.add(sh);
    const bord = mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 24), M(0xb9c3cb, { roughness: 0.8 }), [0, 0.006, -0.002]); bord.scale.set(0.95, 1.25, 1); g.add(bord); g.add(mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.03, 14), M(0x9aa3ab), [0, 0, 0.03], [Math.PI / 2, 0, 0]));
    const tube = new THREE.CatmullRomCurve3([V3(0, 0, 0.045), V3(0, -0.04, 0.12), V3(0.02, -0.2, 0.18)]); g.add(mesh(new THREE.TubeGeometry(tube, 24, 0.011, 10), M(0x8e99a3)));
    const har = M(0x3b3f45, { roughness: 0.9 });   // harnais : sangles basses sur les joues (sous les pommettes) vers les oreilles, sangles hautes de l'appui frontal vers les tempes
    g.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.045, 8), M(0x9aa3ab), [0, 0.052, 0.012])); g.add(mesh(new THREE.BoxGeometry(0.05, 0.012, 0.008), M(0xdfe6ea), [0, 0.074, 0.006]));   // tige et coussinet frontal
    return g; },
  antiseptique: () => { const g = new THREE.Group();                    // flacon pulvérisateur : buse en +y
    g.add(mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.09, 20), M(0xffffff), [0, 0, 0])); g.add(mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.035, 20), M(0xd65a31), [0, 0, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.03, 12), M(0xeeeeee), [0, 0.06, 0])); g.add(mesh(new THREE.BoxGeometry(0.012, 0.02, 0.022), M(0xd65a31), [0, 0.08, 0])); return g; },
  compresse: () => { const g = new THREE.Group(); const m = mesh(new THREE.BoxGeometry(0.075, 0.003, 0.075, 16, 1, 16), M(0xffffff, { roughness: 1 })); g.add(m);   // compresse pliée, épaisseur en y
    const lines = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075, 12, 12), new THREE.MeshBasicMaterial({ color: 0xe0e0e0, wireframe: true })); lines.rotation.x = -Math.PI / 2; lines.position.y = 0.0016; g.add(lines); return g; },
  plaie: () => {                                                       // écorchure peinte (texture à bords fondus, à plat contre la peau : normale +z, grand axe en x le long du membre)
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), rnd = (() => { let k = 7; return () => (k = (k * 16807) % 2147483647) / 2147483647; })();
    const tache = (cx, cy, rx, ry, col, a) => { const gr = x.createRadialGradient(cx, cy, 0, cx, cy, 1); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0));
      x.save(); x.translate(cx, cy); x.scale(rx, ry); x.translate(-cx, -cy); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, 1, 0, 7); x.fill(); x.restore(); };
    tache(128, 64, 118, 56, 'rgba(205,110,100,A)', 0.55);                                      // peau irritée autour
    for (let i = 0; i < 26; i++) tache(60 + rnd() * 136, 44 + rnd() * 40, 10 + rnd() * 26, 4 + rnd() * 9, 'rgba(160,28,30,A)', 0.75);   // stries à vif
    for (let i = 0; i < 9; i++) tache(70 + rnd() * 116, 50 + rnd() * 28, 3 + rnd() * 7, 2 + rnd() * 4, 'rgba(90,18,14,A)', 0.85);       // petites croûtes
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = mesh(new THREE.PlaneGeometry(0.036, 0.018), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }));
    const g = new THREE.Group(); g.add(m); return g; },
  tique: () => { const g = new THREE.Group(); const bd = mesh(new THREE.SphereGeometry(0.0028, 12, 10), M(0x3b2416, { roughness: 0.3 })); bd.scale.set(1, 1.35, 0.7); g.add(bd); g.scale.setScalar(1.8);   // tique gorgée, pattes (un peu agrandie pour être visible)
    g.add(mesh(new THREE.SphereGeometry(0.0012, 8, 6), M(0x1a0f08), [0, 0.0036, 0.0003]));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.0002, 0.0002, 0.004, 4), M(0x1a0f08), [s * 0.003, 0.002 - i * 0.0012, 0], [0, 0, s * (1.2 + i * 0.15)])); return g; },
  boite: (c = 0x999999) => mesh(new THREE.BoxGeometry(0.06, 0.04, 0.03), M(c)),
};

/* ---------- valeurs du cas (affichées par les appareils) ---------- */
const num = (s) => parseFloat(String(s).replace(',', '.'));
export function valeursDuCas(cas = {}) {
  const t = [cas.enonce || '', (cas.questions || []).map((q) => q.reponse_modele).join(' ')].join(' '), f = cas.fiche || {}, k = cas.constantes || {};
  const m = (rx) => { const r = rx.exec(t); return r ? num(r[1]) : null; };
  const temp = m(/(3[5-9][,.]\d|4[0-2][,.]\d)\s*°\s*C/i) ?? m(/(?:fièvre|température)[^.\d]{0,20}(3[5-9](?:[,.]\d)?|4[0-2](?:[,.]\d)?)/i);
  const spo2 = m(/(?:SpO2|saturation)[^\d]{0,12}(\d{2})\s*%/i), glyc = m(/glyc[ée]mie[^.\d]{0,25}(\d+(?:[,.]\d+)?)\s*g\/L/i), glycMmol = m(/glyc[ée]mie[^.\d]{0,25}(\d+(?:[,.]\d+)?)\s*mmol/i);
  const tt = m(/tour de taille[^.\d]{0,15}(\d{2,3})/i), trodPos = /TROD[^.]{0,60}positif|positif au TROD|streptocoque A|test (?:antigénique )?positif/i.test(t);
  const poids = f.poids_kg || m(/(\d{2,3})\s*kg/i);
  // mesures des jambes (bas de contention) : lues dans l'énoncé, sinon tirées de façon stable d'après l'identifiant du cas ; plus fortes si œdème
  const h = [...String(cas.id || 'cas')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), r = (k) => ((h >>> k) % 997) / 997, demi = (x) => Math.round(x * 2) / 2;
  const oed = /œdème|oedème|lymph[oœ]d[eè]me|chevilles? gonfl|jambes? gonfl/i.test(t), lym = /lymph[oœ]d[eè]me/i.test(t);
  const chev = m(/cheville[^.\d]{0,20}(\d{2}(?:[,.]\d)?)\s*cm/i) ?? demi(19.5 + r(2) * 7 + (oed ? 2 : 0));
  const mol = m(/mollet[^.\d]{0,20}(\d{2}(?:[,.]\d)?)\s*cm/i) ?? demi(chev * 1.5 + (r(11) - 0.5) * 3 + (lym ? 6 : oed ? 2 : 0));
  const cuisse = m(/cuisse[^.\d]{0,20}(\d{2}(?:[,.]\d)?)\s*cm/i) ?? demi(mol * 1.48 + (r(19) - 0.5) * 4);
  const cl = /classe\s*(IV|III|II|I|[1-4])\b/i.exec(t), classe = cl ? ({ I: 1, II: 2, III: 3, IV: 4 }[cl[1].toUpperCase()] || +cl[1]) : 2;
  const ausc = /pneumo(?:nie|pathie)|crépitant|foyer pulmonaire/i.test(t) ? 'crepitants' : /asthme|bpco|bronchite|bronchiolite|sifflement|wheezing|dyspnée sifflante/i.test(t) ? 'sibilants' : 'normal';
  const tympan = /otite (?:moyenne|aiguë|séro)|tympan (?:rouge|bombé|inflammatoire)|otalgie fébrile/i.test(t) ? 'otite' : /otite externe|conduit (?:rouge|inflammatoire)|baignade/i.test(t) && /otite|oreille/i.test(t) ? 'externe' : /bouchon|cérumen/i.test(t) ? 'bouchon' : 'normal';
  return { ausc, tympan, temp: temp || 36.8, spo2: spo2 || 97, pouls: k.pouls || 76, poids: poids || 74, glyc: glyc || (glycMmol ? +(glycMmol * 0.18).toFixed(2) : 1.02), taille: tt || Math.round(70 + (poids || 74) * 0.35), trod: trodPos ? 'positif' : 'negatif',
    cheville: chev, mollet: mol, cuisse, classe };
}
const fr = (x, d = 1) => Number(x).toFixed(d).replace('.', ',');

function hubCatheter(api, F) {                              // embout luer du cathéter posé (côté poignet), où se branche la seringue
  const P = (api._placed || []).find((x) => x.piece && x.piece.id === 'catheter' && !x.from); if (!P) return null;
  let c = null; P.g.traverse((o) => { if (!c && o.name === 'corps') c = o; }); if (!c) return null;
  const box = new THREE.Box3().setFromObject(c), ctr = box.getCenter(new THREE.Vector3()); let mn = Infinity;
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const zz of [box.min.z, box.max.z]) mn = Math.min(mn, new THREE.Vector3(x, y, zz).sub(ctr).dot(F.ax));
  return ctr.add(F.ax.clone().multiplyScalar(mn * 0.95));
}
/* ---------- nouvelles scènes d'objets ---------- */
const STAND = (cam, extra = {}) => ({ seat: 0, arms: handsDown, cam, ...extra });
const ARM_L_UP = armOnTable(true);
const faceZone = (key, label) => ({ label, at: (b) => headPt(b, faceFor(b)[key]) });
const faceAt = (key, tilt = 0) => (b) => { const p = headPt(b, faceFor(b)[key]), n = headDir(b, V3(0, Math.sin(tilt), Math.cos(tilt))); return { p, n, up: headDir(b, V3(0, 1, 0)) }; };
const boucheOuverte = (tilt, bas) => (b) => { const p = headPt(b, faceFor(b).bouche.clone().add(V3(0, -bas, -0.004))), n = headDir(b, V3(0, Math.sin(tilt), Math.cos(tilt))); return { p, n, up: headDir(b, V3(0, 1, 0)) }; };   // centre de la bouche ouverte (sous la ligne des lèvres) ; n vers l'avant et un peu vers le haut : l'objet entre en appuyant vers le bas
/* plaie : seulement si le cas en décrit une, à l'endroit décrit (avant-bras, poignet, coude, main, genou, jambe ; gauche/droite) */
const SITE_T = { avantbras: WOUND, poignet: 0.12, coude: 0.88, main: -0.42 };
export function plaieDuCas(cas) {
  if (!cas) return null;
  const t = [cas.enonce, cas.apercu, cas.titre].filter(Boolean).join(' ').toLowerCase();
  const re = /\b(plaies?|coupures?|s'est coupée?|écorchures?|écorchée?s?|égratignures?|éraflures?|entailles?|morsures?|blessures?|s'est brûlée?|brûlures? (?:thermique|superficielle|du (?:1er|premier|2e|second) degré|par|avec|à l'eau|au fer|au four))\b/g;   // « brûlure » seule = sensation : non
  let m;
  while ((m = re.exec(t))) {
    const av = t.slice(Math.max(0, m.index - 30), m.index), w = t.slice(Math.max(0, m.index - 60), m.index + 70);
    if (/\b(ni|pas de|sans|aucune?|absence de|ni de)\s+(\w+\s+)?$/.test(av)) continue;                                // « ni plaie », « pas de blessure »
    if (/brûlures?\s+(d'estomac|gastriques?|rétrostern|mictionn|urinaires?|à la miction|en urinant|pharyng|oculaires?|vaginales?)|plaies?\s+(gastriques?|duodéna|ulcér|opératoire|chirurgicale)|ulcère|antécédent|atcd/.test(w)) continue;
    if (/coups et blessures/.test(w)) continue;
    if (/\b(cuisse|orteil|métatars|pied|talon|plante|cuir chevelu|paupière|canthus|œil|oeil|crâne|visage|front|arcade|lèvre|joue|nez|dos|thorax|abdomen|ventre|fesse|sacr|escarre)/.test(w)) continue;   // endroit non montré : pas de plaie peinte au hasard
    const site = /\b(main|doigt|paume|pouce|phalange)/.test(w) ? 'main' : /poignet/.test(w) ? 'poignet' : /coude/.test(w) ? 'coude' : /avant-bras|\bbras\b/.test(w) ? 'avantbras'
      : /genou/.test(w) ? 'genou' : /\b(jambe|tibia|mollet|cheville)/.test(w) ? 'jambe' : 'avantbras';
    return { site, cote: /\bdroite?\b/.test(w) && !/\bgauche\b/.test(w) ? 'Right' : 'Left' };
  }
  return null;
}
const legSkin = (b, api, s, site, extra = 0) => {             // face antérieure du genou ou du tibia, posée sur la peau (lancer de rayon)
  const k = b.W(s + 'Leg'), a = b.W(s + 'Foot'), hp = b.W(s + 'UpLeg'), p0 = site === 'genou' ? k.clone().lerp(hp, 0.04) : k.clone().lerp(a, 0.4);
  const ax = (site === 'genou' ? hp.clone().sub(k) : k.clone().sub(a)).normalize(), n = b.fwd.clone(); n.sub(ax.clone().multiplyScalar(n.dot(ax))).normalize();
  const key = s + ':' + site, R = (api._rayLeg = api._rayLeg || {});
  if (R[key] == null) { const rc = new THREE.Raycaster(), skins = (api._skin && api._skin.skins) || api.rig.meshes.filter((m) => /body|corps/i.test(m.name));
    rc.set(p0.clone().add(n.clone().multiplyScalar(0.15)), n.clone().negate()); rc.far = 0.15; const h = rc.intersectObjects(skins, false)[0]; R[key] = h ? 0.15 - h.distance : 0.05; }
  return { p: p0.clone().add(n.clone().multiplyScalar(R[key] + extra)), n, ax };
};
const plaieF = (b, api, ctx, extra) => {
  const W = (ctx && ctx.plaie) || (api && api._ctx && api._ctx.plaie) || { site: 'avantbras', cote: 'Left' };
  const PM = api && api.plaieMonde && api.plaieMonde();                 // plaie peinte dans la peau : on vise son centre réel
  if (PM && PM.n) { const leg = /genou|jambe/.test(W.site), ax = (leg ? b.W(W.cote + 'Leg').sub(b.W(W.cote + 'Foot')) : b.W(W.cote + 'ForeArm').sub(b.W(W.cote + 'Hand'))).normalize();
    return { p: PM.p.clone().add(PM.n.clone().multiplyScalar(extra)), n: PM.n, ax }; }
  if (W.site === 'genou' || W.site === 'jambe') return legSkin(b, api, W.cote, W.site, extra);
  if (W.site === 'main') return forearm(b, W.cote, SITE_T.main, 0.016 + extra, Math.PI);          // dos de la main
  if (W.site === 'coude') return forearm(b, W.cote, SITE_T.coude, 0.036 + extra, Math.PI);         // pointe du coude
  return forearmSkin(b, api, W.cote, SITE_T[W.site] ?? WOUND, extra);
};
const tiqueAt = (extra = 0) => (b, z, api) => { const F = forearmSkin(b, api, 'Left', WOUND, extra); return { p: F.p, n: F.n, up: F.ax }; };
const woundAt = (extra = 0) => (b, z, api, ctx) => { const F = plaieF(b, api, ctx, extra); return { p: F.p, n: F.n, up: F.ax }; };
const PLAIE_OS = (c) => { const W = c.plaie || { site: 'avantbras', cote: 'Left' }, g = /genou|jambe/.test(W.site); return { bone: W.cote + (g ? 'Leg' : W.site === 'main' ? 'Hand' : 'ForeArm'), os: g ? /Leg$/ : /ForeArm$|Hand/, peau: true, souple: true }; };
const wristZone = (s, t = 0.1) => ({ label: s === 'Left' ? 'Poignet gauche' : 'Poignet droit', at: (b) => b.W(s + 'Hand').lerp(b.W(s + 'ForeArm'), t) });

/* électrode droite : sous la clavicule, à mi-chemin entre le sternum et l'épaule (l'ellipse du tronc la faisait glisser vers l'aisselle) */
const sousClav = (b) => { const D = b.D, o = b.rig.out.Right, y = D.shoulderY - (D.bustY != null ? 0.025 : 0.06); return { c: b.toW(V3(o * (D.armX || 0.17) * 0.27, y, D.zf(y))), n: b.dirW(V3(o * 0.18, 0.22, 1).normalize()) }; };
const NEW = {
  vaccin: {
    label: 'Vaccination (injection intramusculaire)', consigne: "Injectez le vaccin par voie intramusculaire, puis posez un pansement.", hide: ['Sweatshirt'], manches: true, files: ['seringue.glb', 'pansement.glb'],
    file: null, procs: {}, multi: { seringue: 'seringue.glb', pansement: 'pansement.glb' },
    stage: STAND({ pos: [0.78, 1.46, 0.55], look: [0.17, 1.32, 0.0] }),
    zones: { deltoide_G: { label: 'Deltoïde G, tiers moyen', at: (b) => deltoid(b, 'Left').p }, deltoide_D: { label: 'Deltoïde D, tiers moyen', at: (b) => deltoid(b, 'Right').p },
      deltoideH_G: { label: 'Deltoïde G, tiers sup.', at: (b) => deltoid(b, 'Left', 0.1).p }, deltoideH_D: { label: 'Deltoïde D, tiers sup.', at: (b) => deltoid(b, 'Right', 0.1).p },
      deltoideB_G: { label: 'Deltoïde G, tiers inf.', at: (b) => deltoid(b, 'Left', 0.46).p }, deltoideB_D: { label: 'Deltoïde D, tiers inf.', at: (b) => deltoid(b, 'Right', 0.46).p },
      avantbras_G: { label: 'Avant-bras gauche', at: (b) => b.W('LeftForeArm').lerp(b.W('LeftHand'), 0.4) }, fesse: { label: 'Fesse (quadrant supéro-externe)', at: (b) => b.toW(V3(0.1, b.D.hipsY - 0.02, b.D.zb(b.D.hipsY) - 0.02)) } },
    pieces: [
      { id: 'seringue', node: 'seringue', label: 'Seringue (vaccin)', ephemere: 2600, ok: DELTOS, peau: (z) => ({ bone: (/_D$/.test(z) ? 'Right' : 'Left') + 'Arm', os: /Arm$|Shoulder/, peau: true, axe: true }), pose: { axis: '+y', up: '+z', gap: -0.012 },
        at: (b, z) => deltoid(b, /_D$/.test(z) ? 'Right' : 'Left', TIERS[z.split('_')[0]]),
        coupe: (ctx, api, z) => ouvrirCoupeIM(api._ui, { zone: { deltoideH: 'haut', deltoideB: 'bas' }[z.id.split('_')[0]] || 'milieu', femme: !!api.femme, poids: ctx.poids || 74 }),
        faux: { avantbras_G: "L'avant-bras n'est pas un site d'injection intramusculaire : chez l'adulte, on pique dans le deltoïde.", fesse: "La fesse n'est plus recommandée pour les vaccins chez l'adulte (tissu graisseux épais, nerf sciatique) : préférez le deltoïde." },
        after: (ctx, api, P, co) => co ? { geste: co.geste, msg: co.msg, ok: co.ok } : ({ geste: 'injection intramusculaire du vaccin dans le deltoïde', msg: "Injection dans le deltoïde, aiguille perpendiculaire à la peau." }) },
      { id: 'pansement', node: 'pansement', label: 'Pansement', ok: DELTOS, peau: (z) => ({ bone: (/_D$/.test(z) ? 'Right' : 'Left') + 'Arm', os: /Arm$|Shoulder/, peau: true, souple: true }), pose: { axis: '+z', up: '+x', gap: -0.001 },
        at: (b, z) => { const d = deltoid(b, /_D$/.test(z) ? 'Right' : 'Left', TIERS[z.split('_')[0]]); return { p: d.p, n: d.n, up: d.up }; },
        faux: { avantbras_G: "Le pansement se pose au point d'injection, sur le deltoïde.", fesse: "Le pansement se pose au point d'injection, sur le deltoïde." },
        after: () => ({ geste: "pansement posé au point d'injection" }) },
    ],
  },
  trod_angine: {
    label: 'TROD angine (prélèvement de gorge)', consigne: "Abaissez la langue, puis prélevez au niveau des amygdales.", procs: { abaisse: PROC.abaisse, ecouvillon: PROC.ecouvillon },
    stage: STAND({ pos: [0.18, 1.62, 0.6], look: [0, 1.56, 0.05] }, { morphs: { MouthOpen: 1, Jaw_Down: 0.8, BoucheOuverte: 0.75 } }), headLock: true,
    zones: { bouche: faceZone('bouche', 'Bouche'), nez: faceZone('narine', 'Narine') },
    pieces: [
      { id: 'abaisse', node: 'abaisse', label: 'Abaisse-langue', ok: ['bouche'], pose: { axis: '-y', up: '+z', gap: -0.055 }, at: (b) => { const B = boucheOuverte(0, 0.016)(b), n = b.fwd.clone().multiplyScalar(Math.cos(0.1)).add(b.up.clone().multiplyScalar(Math.sin(0.1))); return { p: B.p, n, up: b.up }; },   // à l'horizontale (même tête basculée), bout vers le bas sur la langue
        faux: { nez: "L'abaisse-langue se pose sur la langue pour dégager la gorge." }, after: () => ({ geste: 'abaisse la langue avec un abaisse-langue' }) },
      { id: 'ecouvillon', node: 'ecouvillon', label: 'Écouvillon de gorge', ok: ['bouche'], pose: { axis: '-y', up: '+z', gap: -0.075 }, at: boucheOuverte(-0.05, 0.006), spin: { dur: 2, f: 14, a: 0.6 },
        faux: { nez: "Pour une angine, le prélèvement est pharyngé : on frotte les amygdales et le fond de gorge, pas le nez." },
        coupe: (ctx, api) => lancerJeu('trod', document.getElementById('wrap') || document.body, { A: api, age: isFinite(ctx.age) ? ctx.age : undefined, resultat: ctx.trod === 'positif' ? 'positif' : 'negatif' }),   // mini-jeu : Mac Isaac, prélèvement, extraction, lecture
        after: (ctx, api, P, co) => co && co.geste ? { geste: co.geste, badge: co.resultat ? `TROD : ${co.resultat === 'positif' ? 'positif' : 'négatif'}` : undefined, msg: co.msg } : ({ geste: `prélèvement pharyngé et TROD angine : résultat ${ctx.trod === 'positif' ? 'POSITIF (streptocoque A)' : 'NÉGATIF'}`, badge: `TROD : ${ctx.trod === 'positif' ? 'positif' : 'négatif'}`, msg: 'Prélèvement fait : lecture du test à 5 minutes.' }) },
    ],
  },
  trod_naso: {
    label: 'TROD Covid / grippe (prélèvement nasal)', consigne: "Inclinez la tête du patient et prélevez dans la narine.", procs: { ecouvillon: PROC.ecouvillon },
    stage: STAND({ pos: [0.42, 1.6, 0.55], look: [0, 1.58, 0.06] }, { headPitch: -0.32 }), headLock: true,
    zones: { nez: faceZone('narine', 'Narine'), bouche: faceZone('bouche', 'Bouche'), oeil: { label: 'Œil', at: (b) => headPt(b, faceFor(b).oeil) } },
    pieces: [{ id: 'ecouvillon', node: 'ecouvillon', label: 'Écouvillon nasal', ok: ['nez'], pose: { axis: '-y', up: '+z', gap: -0.045 },
      at: (b) => { const p = headPt(b, faceFor(b).narine), n = headDir(b, V3(0, -0.35, 1)); return { p, n, up: headDir(b, V3(0, 1, 0)) }; }, spin: { dur: 2.5, f: 10, a: 0.7 },
      faux: { bouche: "Le TROD Covid-grippe se fait par voie nasale : écouvillon horizontal, le long du plancher de la fosse nasale.", oeil: "Pas l'œil ! L'écouvillon s'introduit dans la narine." },
      after: (ctx) => ({ geste: `prélèvement nasal et TROD Covid/grippe : résultat ${ctx.trod === 'positif' ? 'POSITIF' : 'NÉGATIF'}`, badge: `TROD : ${ctx.trod === 'positif' ? 'positif' : 'négatif'}` }) }],
  },
  oxymetre: {
    label: 'Oxymètre de pouls', consigne: "Mesurez la saturation en oxygène.", fallback: { oxymetre: PROC.oxymetre },
    stage: { seat: 1, table: true, arms: armOnTable(false), cam: { pos: [0.45, 0.98, 0.95], look: [0.17, 0.75, 0.45] } },
    zones: { doigt_G: { label: 'Index gauche', at: (b) => fingerTip(b, 'Left').p }, poignet_G: wristZone('Left'), oreille: { label: 'Lobe de l\'oreille', at: (b) => headPt(b, faceFor(b).lobe) } },
    pieces: [{ id: 'oxymetre', node: 'oxymetre', label: 'Oxymètre', ok: ['doigt_G'], pose: { axis: '-y', up: '-z', gap: -0.02 },
      at: (b) => { const f = fingerTip(b, 'Left'); return { p: f.p.clone().sub(f.dir.clone().multiplyScalar(0.014)), n: f.dos, up: f.dir }; },
      faux: { poignet_G: "L'oxymètre de pouls se pince au bout du doigt (pas de vernis), pas au poignet.", oreille: "Possible avec un capteur spécial, mais l'oxymètre de pince se met au bout du doigt." },
      coupe: (ctx, api) => lancerJeu('oxymetre', document.getElementById('wrap') || document.body, { A: api, spo2: ctx.spo2, pouls: ctx.pouls }),   // mini-jeu : conditions, doigt sans vernis, pince, main immobile, signal stable, lecture, désinfection
      after: (ctx, api, Pl, co) => { const scr = Pl.g.getObjectByName('ecran'); if (scr) { scr.material.map = screenTex([['SpO2 ' + ctx.spo2 + '%', 30, 44], ['♥ ' + ctx.pouls, 30, 92, '#ffd166']]); scr.material.needsUpdate = true; }
        if (co && co.geste) return { geste: co.geste, msg: co.msg, badge: `SpO2 ${ctx.spo2} % · pouls ${ctx.pouls}` };
        return { geste: `oxymétrie de pouls à l'index gauche : SpO2 ${ctx.spo2} %, pouls ${ctx.pouls}/min`, badge: `SpO2 ${ctx.spo2} % · pouls ${ctx.pouls}` }; } }],
  },
  thermometre: {
    label: 'Thermomètre sans contact', consigne: "Prenez la température.", file: 'thermometre.glb', fallback: { thermometre: () => PROC.boite(0x8f6fd6) },
    stage: STAND({ pos: [0.45, 1.62, 0.95], look: [0.05, 1.55, 0.05] }),
    zones: { front: faceZone('front', 'Front'), bouche: faceZone('bouche', 'Bouche'), aisselle: { label: 'Aisselle', at: (b) => b.W('LeftArm').add(b.up.clone().multiplyScalar(-0.08)) } },
    pieces: [{ id: 'thermometre', node: 'thermometre', label: 'Thermomètre', ok: ['front'], pose: { axis: '+x', up: '+y', gap: 0.035, c: [0.046, 0.06, 0] }, at: faceAt('front', 0.1),   // c : capteur au bout du canon (le centre de la boîte est dans la poignée, 6 cm plus bas)
      faux: { bouche: "Ce thermomètre infrarouge se vise sur le front (ou la tempe), à quelques centimètres, sans contact.", aisselle: "Ce thermomètre est sans contact : on vise le front, pas l'aisselle." },
      after: (ctx) => ({ geste: `température frontale sans contact : ${fr(ctx.temp)} °C`, badge: `${fr(ctx.temp)} °C` }) }],
  },
  balance: {
    label: 'Pèse-personne', consigne: "Pesez le patient.", file: 'balance.glb', prep: (g) => { const o = g.getObjectByName('balance'); if (o) o.scale.multiplyScalar(1.22); }, fallback: { balance: () => mesh(new THREE.BoxGeometry(0.32, 0.03, 0.3), M(0xdfe6ea)) },
    stage: STAND({ pos: [0.75, 0.7, 1.35], look: [0, 0.25, 0.15] }, { noMocap: true, jointes: 0.075 }),
    zones: { sol: { label: 'Au sol, sous les pieds', at: (b) => b.W('LeftFoot').lerp(b.W('RightFoot'), 0.5).setY(0.02) }, table: { label: 'Comptoir', at: (b) => b.toW(V3(0.45, b.D.hipsY, 0.5)) } },
    pieces: [{ id: 'balance', node: 'balance', label: 'Pèse-personne', ok: ['sol'], pose: { axis: '-y', up: '-z', gap: 0 },
      at: (b) => { const m = b.W('LeftToeBase').lerp(b.W('RightToeBase'), 0.5).lerp(b.W('LeftFoot').lerp(b.W('RightFoot'), 0.5), 0.5); m.y = 0; return { p: m, n: V3(0, 1, 0), up: b.fwd.clone().setY(0).normalize() }; },
      faux: { table: "Le pèse-personne se pose au sol, sur une surface dure et plane, et le patient monte dessus." },
      after: (ctx, api, Pl) => { const bx = new THREE.Box3().setFromObject(Pl.g), h = Math.min(bx.max.x - bx.min.x, bx.max.y - bx.min.y, bx.max.z - bx.min.z); api.stage.lift = Math.min(0.07, Math.max(0.02, h * 0.8));   /* le patient monte dessus */ return { geste: `pesée : ${fr(ctx.poids, 1)} kg`, badge: `${fr(ctx.poids, 1)} kg` }; } }],
  },
  metre_ruban: {
    label: 'Mètre ruban', consigne: "Mesurez le tour de taille.", file: 'metre_ruban.glb', fallback: { metre_ruban: () => PROC.boite(0x5fb4c9) }, hide: ['Sweatshirt'],
    stage: STAND({ pos: [0.3, 1.1, 1.05], look: [0, 1.02, 0.05] }),
    zones: { taille: { label: 'Taille (au-dessus des hanches)', at: (b) => surfW(b, b.D.waistY ?? b.D.hipsY + 0.1, 0, 'Left').c }, poitrine: { label: 'Poitrine', at: (b) => surfW(b, b.D.bustY ?? b.D.chestY, 0, 'Left').c },
      hanches: { label: 'Hanches', at: (b) => surfW(b, b.D.hipY ?? b.D.hipsY - 0.08, 0.95, 'Left').c } },
    pieces: [{ id: 'metre_ruban', node: 'metre_ruban', label: 'Mètre ruban', ok: ['taille'], pose: { axis: '+z', up: '+y', gap: 0.004 },
      at: (b, z, api) => { const S = tronc(b, api, 'metre', surfW(b, b.D.waistY ?? b.D.hipsY + 0.1, 0, 'Left'), 'Spine', pose(api)); return { p: S.c, n: S.n, up: b.up }; },
      faux: { poitrine: "Le tour de taille se mesure à mi-distance entre la dernière côte et la crête iliaque, pas à la poitrine.", hanches: "Le tour de hanches est une autre mesure : le tour de taille se prend plus haut, au-dessus des crêtes iliaques." },
      after: (ctx, api) => { const ring = tapeRing(api); api.root.add(ring); return { geste: `tour de taille : ${ctx.taille} cm`, badge: `Tour de taille : ${ctx.taille} cm`, extra: ring }; } }],
  },
  glucometre: {
    label: 'Lecteur de glycémie', consigne: "Faites une glycémie capillaire.", file: 'glucometre.glb', fallback: { lecteur: () => PROC.boite(0xeeeeee) },
    stage: { seat: 1, table: true, arms: armOnTable(false), cam: { pos: [0.45, 0.98, 0.95], look: [0.17, 0.75, 0.45] } },
    zones: { doigt_G: { label: 'Bout du doigt (côté)', at: (b) => fingerTip(b, 'Left').p }, avantbras_G: { label: 'Avant-bras', at: (b) => forearm(b, 'Left', 0.5).p }, lobe: { label: 'Lobe de l\'oreille', at: (b) => headPt(b, faceFor(b).lobe) } },
    props: [{ id: 'lancettes', node: 'lancettes', pose: { axis: '-y', up: '-z', gap: 0 }, at: (b) => { const f = fingerTip(b, 'Left'), fw = f.dir.clone().setY(0).normalize(), p = f.p.clone().add(fw.clone().multiplyScalar(0.06)).add(b.side('Right').multiplyScalar(0.13)); p.y = b.toW(V3(0, b.D.hipsY + 0.16, 0)).y; return { p, n: V3(0, 1, 0), up: fw }; } }],   // lancettes de rechange posées sur la table
    pieces: [
      { id: 'autopiqueur', node: 'autopiqueur', label: 'Autopiqueur (lancette neuve)', ok: ['doigt_G'], ephemere: 2400, pose: { axis: '+z', up: '+y', gap: 0.002 },   // repère glTF : stylo couché selon z, embout en +z
        at: (b) => { const f = fingerTip(b, 'Left'), n = b.side('Right'); n.sub(f.dir.clone().multiplyScalar(n.dot(f.dir))).addScaledVector(f.dir, 0.55).normalize();   // contre le côté libre de l'index (vers le pouce) ; avant, le stylo traversait les autres doigts
          return { p: f.p.clone().sub(f.dir.clone().multiplyScalar(0.007)).add(n.clone().multiplyScalar(0.007)), n, up: b.up }; },
        faux: { avantbras_G: "La glycémie capillaire se prélève sur le côté de la pulpe du doigt (moins douloureux que le centre).", lobe: "On prélève au bout du doigt, sur le côté de la pulpe." },
        coupe: (ctx, api) => lancerJeu('glycemie', document.getElementById('wrap') || document.body, { A: api, valeur: ctx.glyc }),   // mini-jeu : hygiène, bandelette, autopiqueur, site, goutte, lecture, conduite
        after: (ctx, api, P, co) => { ctx.pique = true; if (co && co.geste) return { geste: co.geste, msg: co.msg, badge: `Glycémie ${fr(ctx.glyc, 2)} g/L` }; return { geste: 'pique le côté de la pulpe du doigt avec l\'autopiqueur (lancette neuve)', msg: 'Lancette neuve à usage unique, côté de la pulpe (pas le centre ni le pouce), mains lavées et séchées.' }; } },
      { id: 'lecteur', nodes: ['lecteur', 'bandelettes'], label: 'Lecteur et bandelette', ok: ['doigt_G'], requiert: ['pique'], requiertMsg: "Piquez d'abord le côté du doigt avec l'autopiqueur.", pose: { axis: '-y', up: '-z', gap: 0.0 },
        at: (b) => { const f = fingerTip(b, 'Left'), fw = f.dir.clone().setY(0).normalize(), p = f.p.clone().add(fw.clone().multiplyScalar(0.08)).add(b.side('Right').multiplyScalar(0.04)); p.y = b.toW(V3(0, b.D.hipsY + 0.16, 0)).y; return { p, n: V3(0, 1, 0), up: fw }; },
        faux: { avantbras_G: "On dépose la goutte du doigt sur la bandelette.", lobe: "On dépose la goutte du doigt sur la bandelette." },
        after: (ctx) => ({ geste: `glycémie capillaire au doigt : ${fr(ctx.glyc, 2)} g/L`, badge: `Glycémie ${fr(ctx.glyc, 2)} g/L` }) }],
  },
  chambre: {
    label: "Chambre d'inhalation", consigne: "Montrez comment utiliser la chambre d'inhalation avec l'aérosol doseur.", fallback: { chambre: PROC.chambre },
    stage: STAND({ pos: [0.32, 1.6, 0.85], look: [0.02, 1.54, 0.1] }),
    zones: { bouche: faceZone('bouche', 'Bouche'), nez: faceZone('nez', 'Nez') },
    pieces: [{ id: 'chambre', node: 'chambre', label: "Chambre d'inhalation", ok: ['bouche'], tient: (D, s, o) => (s === 'Right' ? { c: V3(o * 0.004, (D.mouth || D.chin).y - 0.032, (D.mouth || D.chin).z + 0.115), n: V3(0, -1, 0.12), fing: V3(-o, 0.05, 0.25), pole: P(o, 0.7, -1, 0.1), curl: 0.62, thumb: 0.55, av: 0.085, ep: 0.022 } : null), pose: { axis: '-z', up: '+y', gap: -0.006, c: [0, 0, -0.122] }, at: faceAt('bouche'),
      faux: { nez: "L'embout se met dans la bouche, lèvres bien serrées autour ; chez le petit enfant, on utilise un masque qui couvre nez et bouche." },
      coupe: (ctx, api) => lancerJeu('chambre', document.getElementById('wrap') || document.body, { A: api }),   // mini-jeu : embout, agiter, fixer l'aérosol, une bouffée, 5 à 6 respirations, entretien
      after: (ctx, api, P, co) => (co && co.geste ? { geste: co.geste, msg: co.msg } : { geste: "montre l'utilisation de la chambre d'inhalation : une bouffée dans la chambre, puis respirations lentes par l'embout", msg: "Agiter, une bouffée dans la chambre, puis 5 à 6 respirations calmes, ou une inspiration lente et 10 secondes d'apnée." }) }],
  },
  nebuliseur: {
    label: 'Nébuliseur (masque)', consigne: "Placez le masque du nébuliseur.", fallback: { nebuliseur: PROC.nebuliseur },
    stage: STAND({ pos: [0.32, 1.6, 0.85], look: [0.02, 1.54, 0.1] }),
    zones: { visage: faceZone('nez', 'Nez et bouche'), menton: faceZone('menton', 'Menton') },
    pieces: [{ id: 'nebuliseur', node: 'nebuliseur', label: 'Masque de nébulisation', ok: ['visage'], pose: { axis: '-z', up: '+y', gap: 0.012, c: [0, 0, 0] },
      at: (b) => { const p = headPt(b, faceFor(b).masque); return { p, n: headDir(b, V3(0, 0, 1)), up: headDir(b, V3(0, 1, 0)) }; },
      faux: { menton: "Le masque couvre le nez et la bouche, l'élastique derrière la tête." }, after: (ctx, api) => ({ geste: 'pose le masque du nébuliseur sur le nez et la bouche', extra: sangleTete(api, [['masque', 0, 0.03, 0.05, 0.006, 0x2a9d8f]]) }) }],
  },
  ppc: {
    label: 'Masque de PPC (apnée du sommeil)', consigne: "Placez le masque nasal de PPC.", fallback: { ppc: PROC.ppc },
    stage: STAND({ pos: [0.32, 1.6, 0.85], look: [0.02, 1.54, 0.1] }),
    zones: { nez: faceZone('nez', 'Nez'), bouche: faceZone('bouche', 'Bouche'), front: faceZone('front', 'Front') },
    pieces: [{ id: 'ppc', node: 'ppc', label: 'Masque nasal', ok: ['nez'], pose: { axis: '-z', up: '+y', gap: 0.006, c: [0, 0, 0] }, at: faceAt('nez'),
      faux: { bouche: "Ce masque est nasal : il couvre le nez ; un masque facial (bucco-nasal) se choisit si le patient respire par la bouche.", front: "L'appui frontal n'est pas le masque : celui-ci se pose sur le nez." },
      after: (ctx, api) => ({ extra: sangleTete(api, [['nez', -0.004, -0.012, 0.022, 0.012, 0x3b3f45], ['front', -0.012, 0.012, 0.024, 0.012, 0x3b3f45]]), geste: 'pose le masque nasal de PPC et ajuste le harnais', msg: "Ajuster sans trop serrer : deux doigts doivent passer sous le harnais." }) }],
  },
  pansement: {
    label: 'Désinfection et pansement simple', consigne: "Nettoyez et désinfectez la plaie, puis protégez-la.", hide: ['Sweatshirt'], manches: true, files: ['pansement.glb', 'bande.glb'],
    multi: { pansement: 'pansement.glb', bande: 'bande.glb', ciseaux: 'ciseaux.glb' }, procs: { antiseptique: PROC.antiseptique, compresse: PROC.compresse, plaie: PROC.plaie },
    prep: (g) => { const b = g.getObjectByName('bande'); if (b) b.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.map = null; o.material.color.set(0xf4f4ef); } }); },
    stage: { seat: 1, table: true, arms: ARM_L_UP, cam: { pos: [0.5, 1.05, 0.95], look: [0.2, 0.76, 0.32] } },
    needFor: (ctx) => (ctx.plaie && /genou|jambe/.test(ctx.plaie.site) ? 'jambes' : null),
    stageFor: (ctx) => { const W = ctx.plaie; if (!W) return null; const m = W.cote === 'Right' ? -1 : 1;
      if (W.site === 'genou' || W.site === 'jambe') return { seat: 1, table: false, arms: handsOnThighs, knee: 1.45, drop: 0.36, cam: { pos: [0.7 * m, W.site === 'genou' ? 0.8 : 0.62, 1.25], look: [0.1 * m, W.site === 'genou' ? 0.48 : 0.3, 0.42] } };
      const bras = armOnTable(W.site !== 'main'), arms = m > 0 ? bras : (D, s, o) => bras(D, s === 'Right' ? 'Left' : 'Right', o);
      return { seat: 1, table: true, arms, cam: { pos: [0.5 * m, 1.05, 0.95], look: [0.2 * m, 0.76, 0.32] } }; },
    props: [{ id: 'plaie', node: 'plaie', si: (c) => !!c.plaie && !c.plaiePeinte, pose: { axis: '-z', up: '+x', gap: 0 }, at: woundAt(0.0008) }],
    zones: { plaie: { label: 'Plaie', at: (b, api) => plaieF(b, api, null, 0.002).p }, main: { label: 'Main', at: (b) => b.W('LeftHandMiddle1') } },
    pieces: [
      { id: 'antiseptique', node: 'antiseptique', label: 'Antiseptique', ephemere: 2200, ok: ['plaie'], pose: { axis: '+y', up: '+z', gap: 0.07 }, at: woundAt(0),
        faux: { main: "On désinfecte la plaie elle-même (après l'avoir nettoyée à l'eau et au savon)." }, after: () => ({ geste: 'nettoie puis désinfecte la plaie avec un antiseptique', msg: "Nettoyer à l'eau et au savon, rincer, puis antiseptique du centre vers l'extérieur." }) },
      { id: 'compresse', node: 'compresse', label: 'Compresse stérile', ephemere: 2200, ok: ['plaie'], peau: (z, c) => PLAIE_OS(c), pose: { axis: '-y', up: '+x', gap: 0 }, at: woundAt(0.001),
        faux: { main: "La compresse se pose sur la plaie." }, after: () => ({ geste: 'sèche la plaie avec une compresse stérile' }) },
      { id: 'pansement', node: 'pansement', label: 'Pansement', remplace: ['bande'], ok: ['plaie'], peau: (z, c) => PLAIE_OS(c), pose: { axis: '+z', up: '+x', gap: 0 }, at: woundAt(0.0015),
        faux: { main: "Le pansement couvre la plaie, compresse centrée sur la lésion." }, after: () => ({ geste: 'pose un pansement adhésif sur la plaie' }) },
      { id: 'bande', node: 'bande', label: 'Bande de gaze', remplace: ['pansement'], ok: ['plaie'], pose: { axis: '-x', up: '+y', gap: 0.0 }, at: woundAt(0.004),
        faux: { main: "La bande se déroule autour de l'avant-bras, sur le pansement, sans serrer." },
        after: (ctx, api, Pl) => { ctx.bande = true; const r = bandageRing(api); api.scene.add(r); if (Pl && Pl.holder) setTimeout(() => { Pl.holder.visible = false; }, 1600);   /* la bande enroulée remplace le rouleau */ return { geste: "maintient le pansement avec une bande de gaze, sans serrer", extra: r }; } },
      { id: 'ciseaux', node: 'ciseaux', label: 'Ciseaux à bande', ephemere: 2200, ok: ['plaie'], requiert: ['bande'], requiertMsg: "Déroulez d'abord la bande : les ciseaux servent à la couper.", pose: { axis: '-y', up: '+z', gap: 0.012 }, at: woundAt(0.03),
        faux: { main: "On coupe la bande une fois enroulée, sur l'avant-bras, sans toucher la peau (lame mousse côté peau)." },
        after: () => ({ geste: 'coupe la bande avec les ciseaux à bout mousse et fixe l\'extrémité', msg: "Couper la bande (bout mousse côté peau), fixer l'extrémité avec un sparadrap, sans serrer." }) },
    ],
  },
  tique: {
    label: 'Retrait de tique', hide: ['Sweatshirt'], manches: true, consigne: "Retirez la tique.", file: 'tire_tique.glb', fallback: { tire_tique: () => mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.055, 10), M(0xd0d0d0)) },
    procs: { tique: PROC.tique, antiseptique: PROC.antiseptique },
    stage: { seat: 1, table: true, arms: ARM_L_UP, cam: { pos: [0.45, 1.0, 0.7], look: [0.19, 0.77, 0.24] } },
    props: [{ id: 'tique', node: 'tique', pose: { axis: '-z', up: '+y', gap: 0.0 }, at: tiqueAt(0.001) }],
    zones: { tique: { label: 'Tique', at: (b) => forearm(b, 'Left', WOUND, 0.033).p }, main: { label: 'Main', at: (b) => b.W('LeftHandMiddle1') } },
    pieces: [
      { id: 'tire_tique', node: 'tire_tique', label: 'Tire-tique', ephemere: 2800, ok: ['tique'], pose: { axis: '-y', up: '+z', gap: -0.004 }, at: tiqueAt(0.001), spin: { dur: 2.2, f: 6, a: 1.4 },
        faux: { main: "Le crochet se glisse sous la tique, au ras de la peau." },
        after: () => ({ geste: "retire la tique au tire-tique, en tournant sans tirer", msg: "Glisser le crochet sous la tique, tourner doucement sans tirer, puis vérifier que la tête est retirée.", remove: ['tique'] }) },
      { id: 'antiseptique', node: 'antiseptique', label: 'Antiseptique', ephemere: 2200, ok: ['tique'], pose: { axis: '+y', up: '+z', gap: 0.07 }, at: tiqueAt(0),
        faux: { main: "On désinfecte le point de morsure." }, after: () => ({ geste: 'désinfecte le point de morsure', msg: "Désinfecter, puis surveiller la zone pendant un mois (érythème migrant ?)." }) },
    ],
  },
  reanimation: {
    label: 'Réanimation : DAE et insufflations', consigne: "Le patient est inconscient et ne respire pas : posez les électrodes du DAE, puis le masque du BAVU.", files: ['dae.glb', 'bavu.glb'],
    multi: { dae: 'dae.glb', bavu: 'bavu.glb' }, hide: ['Sweatshirt'], decouvre: ['poitrine'],   // thorax découvert (soutien-gorge retiré) : les électrodes se collent sur la peau
    stage: { seat: 0, lie: 1, arms: (D, s, o) => ({ ...handsDown(D, s, o), w: P(o, D.hx(D.hipsY) + 0.11, D.hipsY + 0.04, -0.085), pole: P(o, 1, 0, 0.35), palm: V3(0, 0, -1) })   /* coude vers l'extérieur : il s'enfonçait dans le tapis */, cam: { pos: [0.7, 1.35, -0.85], look: [0.05, 0.1, -1.3] } },
    props: [{ id: 'dae_sol', nodes: ['boitier', 'ecran', 'bouton_choc', 'marche', 'haut', 'bas', 'ok', 'voyant'], pose: { axis: '-z', up: '+y', gap: 0 },
      at: (b) => { const p = b.W('LeftArm').add(b.side('Left').multiplyScalar(0.35)); p.y = 0.0; return { p, n: V3(0, 1, 0), up: b.up.clone().setY(0).normalize() }; } }],
    zones: { sousclav_D: { label: 'Sous la clavicule droite', at: (b) => sousClav(b).c }, flanc_G: { label: 'Sous l\'aisselle gauche', at: (b) => surfW(b, b.D.chestY - 0.05, 1.25, 'Left').c },
      sternum: { label: 'Sternum', at: (b) => surfW(b, b.D.chestY, 0, 'Left').c }, visage: faceZone('nez', 'Visage') },
    pieces: [
      { id: 'electrode_rouge', node: 'electrode_rouge', label: 'Électrode rouge', ok: ['sousclav_D'], peau: { bone: 'Spine2', os: /Spine|Shoulder|Neck/, souple: true, peau: true, lisse: 0.05, arriere: 0.17 }, pose: { axis: '-z', up: '+y', gap: 0.005 },
        at: (b) => { const S = sousClav(b); return { p: S.c, n: S.n, up: b.up }; },   // sous la clavicule, au-dessus du sein
        faux: { flanc_G: "Cette électrode va sous la clavicule droite ; l'autre se colle sur le côté gauche, sous l'aisselle.", sternum: "Pas sur le sternum : une électrode sous la clavicule droite, l'autre sous l'aisselle gauche, pour que le courant traverse le cœur." },
        coupe: (ctx, api) => lancerJeu('dae', document.getElementById('wrap') || document.body, { A: api }),   // mini-jeu : conscience, respiration, alerte, massage, DAE, électrodes, analyse, choc
        after: (ctx, api, P, co) => co && co.geste ? { geste: co.geste, msg: co.msg } : ({ geste: 'colle une électrode du DAE sous la clavicule droite' }) },
      { id: 'electrode_verte', node: 'electrode_verte', label: 'Électrode verte', ok: ['flanc_G'], peau: { bone: 'Spine1', os: /Spine|Hips/, souple: true, peau: true, lisse: 0.05, arriere: 0.17 }, pose: { axis: '-z', up: '+y', gap: 0.005 },
        at: (b) => { const S = surfW(b, b.D.chestY - 0.05, 1.05, 'Left'); return { p: S.c, n: S.n, up: b.up }; },
        faux: { sousclav_D: "L'électrode verte se colle sur le côté gauche du thorax, sous l'aisselle.", sternum: "Pas sur le sternum : sous l'aisselle gauche." },
        after: () => ({ geste: "colle l'autre électrode sur le côté gauche, sous l'aisselle ; le DAE analyse le rythme", msg: "Ne touchez plus le patient pendant l'analyse ; suivez les consignes vocales du DAE." }) },
      { id: 'bavu', node: 'bavu', label: 'BAVU (masque et ballon)', ok: ['visage'], pose: { axis: '-y', up: '-z', c: [0.01, -0.06, -0.2], gap: 0.004 },   // coussin du masque sur le nez et la bouche, pointe du masque vers le front, ballon vers le thorax
        at: (b) => { const p = headPt(b, faceFor(b).masque.clone().add(V3(0, -0.006, 0))); return { p, n: headDir(b, V3(0, 0.35, 1).normalize()), up: headDir(b, V3(0, 1, -0.35).normalize()) }; },   // masque un peu incliné : le ballon s'écarte du thorax
        faux: { sternum: "Le masque du BAVU se pose sur le nez et la bouche, tête en légère extension.", sousclav_D: "Le masque se pose sur le visage.", flanc_G: "Le masque se pose sur le visage." },
        after: () => ({ geste: 'applique le masque du BAVU sur le nez et la bouche et insuffle', msg: "30 compressions, 2 insufflations ; reprendre le massage sans attendre." }) },
    ],
  },
  injection_iv: {
    label: 'Injection intraveineuse (hôpital)', hide: ['Sweatshirt'], manches: true, consigne: "Posez le cathéter court, puis injectez par le site d'injection.", files: ['catheter.glb', 'seringue.glb'],
    multi: { catheter: 'catheter.glb', seringue: 'seringue.glb' },
    stage: { seat: 1, table: true, arms: ARM_L_UP, cam: { pos: [0.55, 1.08, 0.95], look: [0.2, 0.76, 0.3] } },
    zones: { avantbras_G: { label: 'Veine de l\'avant-bras', at: (b) => forearm(b, 'Left', 0.42).p }, coude_G: { label: 'Pli du coude', at: (b) => forearm(b, 'Left', 0.95).p },
      catheter: { label: 'Site d\'injection du cathéter', at: (b, api) => hubCatheter(api, forearm(b, 'Left', 0.3, 0)) || forearmSkin(b, api, 'Left', 0.3, 0.012).p } },
    pieces: [
      { id: 'catheter', node: 'catheter', label: 'Cathéter court', ok: ['avantbras_G'], pose: { axis: '+y', up: '+z', gap: -0.009 }, dropOnPlace: ['aiguille'], peau: { bone: 'LeftForeArm', os: /LeftForeArm$|LeftHand/, peau: true, axe: true, souple: true, seul: /^pansement/ }, at: (b, z, api) => { const F = forearmSkin(b, api, 'Left', 0.42); return { p: F.p, n: F.n, up: F.ax }; },
        faux: { coude_G: "On évite le pli du coude : la flexion coude le cathéter. Choisissez une veine droite de l'avant-bras.", catheter: "Posez d'abord le cathéter." },
        after: () => ({ geste: 'pose un cathéter veineux périphérique sur l\'avant-bras gauche (mandrin retiré), fixé par un pansement transparent', msg: 'Cathéter en place : le mandrin métallique est retiré, seul le cathéter souple reste dans la veine.' }) },
      { id: 'seringue', node: 'seringue', label: 'Seringue', ok: ['catheter'], pose: { axis: '+y', up: '+x', gap: 0.0 },
        at: (b, z, api) => { const F = forearmSkin(b, api, 'Left', 0.3, 0.012), h = hubCatheter(api, F); return { p: h || F.p, n: F.ax.clone().negate().add(F.n.clone().multiplyScalar(0.6)).normalize(), up: F.n }; },
        faux: { avantbras_G: "L'injection se fait par le site d'injection du cathéter déjà en place, pas en piquant la peau à nouveau.", coude_G: "Injectez par le cathéter en place." },
        after: () => ({ geste: 'injecte lentement par le site du cathéter, après avoir vérifié le reflux et la perméabilité', msg: "Vérifier le reflux, injecter lentement, rincer au sérum physiologique." }) },
    ],
  },
};
/* ---------- hygiène des mains et gants (avant les soins), stéthoscope, otoscope, objets montrés au comptoir ---------- */
const TABLE = (dx, dz) => (b) => { const p = b.toW(V3(dx, b.D.hipsY + 0.16, dz)); return { p, n: V3(0, 1, 0), up: b.fwd.clone().setY(0).normalize() }; };   // dessus de la table (patient assis)
const ASSIS_TABLE = (cam) => ({ seat: 1, table: true, arms: armOnTable(false), cam });   // mains posées sur la table
function handsOnThighsT(D, s, o) { return { w: P(o, 0.13, D.hipsY + 0.06, 0.3), pole: P(o, 0.6, -0.4, -0.6), fing: V3(0, -0.3, 1), palm: V3(0, -1, 0), curl: 0.3 }; }
const CAM_TABLE = { pos: [0.4, 1.3, 1.6], look: [0.08, 0.85, 0.35] };
Object.assign(NEW, {
  hygiene: {
    label: 'Hygiène des mains et gants', consigne: "Avant un soin : friction hydroalcoolique, puis gants si vous touchez du sang, une muqueuse ou une plaie.", multi: { sha: 'sha.glb', gants: 'gants_boite.glb' },
    stage: ASSIS_TABLE(CAM_TABLE),
    zones: { mains: { label: 'Vos mains (pharmacien)', at: (b) => TABLE(0.22, 0.66)(b).p }, patient: { label: 'Mains du patient', at: (b) => TABLE(0.05, 0.36)(b).p } },
    pieces: [
      { id: 'sha', node: 'sha', label: 'Solution hydroalcoolique', ephemere: 2600, ok: ['mains'], pose: { axis: '-y', up: '-z', gap: 0 }, at: TABLE(0.3, 0.62),
        faux: { patient: "C'est d'abord le soignant qui se frictionne les mains, juste avant le soin." },
        after: (ctx, api) => { ctx.mainsFaites = true; (api._hyg = api._hyg || {}).mains = true; return { geste: 'friction hydroalcoolique des mains (30 secondes, jusqu\'à séchage)', msg: "Une dose dans le creux de la main, frictionner paumes, dos, entre les doigts, pouces, ongles et poignets, jusqu'à séchage (20 à 30 s)." }; } },
      { id: 'gants', node: 'gants', label: 'Gants à usage unique', ok: ['mains'], requiert: ['mainsFaites'], requiertMsg: "Frictionnez-vous d'abord les mains : les gants se mettent sur des mains propres et sèches.", pose: { axis: '-y', up: '-z', gap: 0 }, at: TABLE(0.36, 0.48),
        faux: { patient: "Les gants protègent le soignant et le patient : c'est vous qui les enfilez." },
        after: (ctx, api) => { (api._hyg = api._hyg || {}).gants = true; return { geste: 'enfile des gants à usage unique', msg: "Gants non stériles à usage unique : un patient, un soin. Retirez-les et frictionnez-vous les mains après." }; } },
    ],
  },
  auscultation: {
    label: 'Stéthoscope (auscultation pulmonaire)', consigne: "Écoutez la respiration : pavillon sur la peau du thorax, de chaque côté.", multi: { stethoscope: 'stethoscope.glb' }, hide: ['Sweatshirt'], need: 'buste',
    stage: STAND({ pos: [0.3, 1.28, 1.05], look: [0, 1.2, 0.05] }),
    zones: { poumon_D: { label: 'Thorax droit', at: (b) => surfW(b, b.D.chestY + 0.02, 0.55, 'Right').c }, poumon_G: { label: 'Thorax gauche', at: (b) => surfW(b, b.D.chestY + 0.02, 0.55, 'Left').c },
      ventre: { label: 'Ventre', at: (b) => surfW(b, b.D.waistY ?? b.D.hipsY + 0.12, 0, 'Left').c }, cou: { label: 'Cou', at: (b) => b.W('Neck').add(b.fwd.clone().multiplyScalar(0.05)) } },
    pieces: [{ id: 'stethoscope', node: 'stethoscope', label: 'Stéthoscope', ok: ['poumon_D', 'poumon_G'], peau: { bone: 'Spine2', os: /Spine/, peau: true, lisse: 0.04, arriere: 0.17 }, pose: { axis: '-y', up: '+z', gap: 0.004, c: [0.048, 0.012, 0.087] },   // pavillon contre la peau, embouts vers le haut
      at: (b, z) => { const S = surfW(b, b.D.chestY + 0.02, 0.55, z === 'poumon_D' ? 'Right' : 'Left'); return { p: S.c, n: S.n, up: b.up }; },
      faux: { ventre: "Pour les poumons, on ausculte le thorax (devant, sur les côtés et dans le dos), pas le ventre.", cou: "Le cou ne renseigne pas sur la respiration pulmonaire : posez le pavillon sur le thorax." },
      after: (ctx) => { const R = { normal: 'murmure vésiculaire normal, symétrique', sibilants: 'sifflements à l\'expiration (sibilants)', crepitants: 'crépitants en fin d\'inspiration' }[ctx.ausc || 'normal'];
        return { geste: `ausculte le thorax : ${R}`, badge: R[0].toUpperCase() + R.slice(1), msg: (ctx.ausc || 'normal') === 'normal' ? "Respiration calme par la bouche ; comparer droite et gauche." : "Bruit anormal : le patient doit être orienté vers un médecin." }; } }],
  },
  otoscope: {
    label: 'Otoscope (examen du tympan)', consigne: "Regardez le conduit et le tympan : spéculum à usage unique, pavillon de l'oreille tiré en haut et en arrière.", multi: { otoscope: 'otoscope.glb' }, headLock: true,
    stage: STAND({ pos: [0.62, 1.63, 0.62], look: [0.1, 1.57, 0.0] }),
    zones: { oreille: { label: 'Oreille', at: (b) => headPt(b, faceFor(b).lobe.clone().add(V3(0.004, 0.03, 0.012))) }, nez: faceZone('narine', 'Narine'), oeil: { label: 'Œil', at: (b) => headPt(b, faceFor(b).oeil) } },
    pieces: [{ id: 'otoscope', node: 'otoscope', label: 'Otoscope', ok: ['oreille'], pose: { axis: '+y', up: '-z', gap: -0.006, c: [0, 0.15, 0] },
      at: (b) => { const L = faceFor(b).lobe.clone().add(V3(0.004, 0.03, 0.012)), p = headPt(b, L), n = p.clone().sub(headPt(b, V3(0, L.y, L.z))).normalize(); return { p, n, up: headDir(b, V3(0, 1, 0)) }; },   // dans l'axe du conduit, vers l'extérieur de la tête
      faux: { nez: "L'otoscope examine le conduit auditif et le tympan : on le place dans l'oreille.", oeil: "Pas l'œil ! L'otoscope s'introduit doucement à l'entrée du conduit auditif." },
      coupe: (ctx, api) => lancerJeu('otoscope', document.getElementById('wrap') || document.body, { A: api, tympan: ctx.tympan || 'normal' }),   // mini-jeu : préparation, tragus, traction du pavillon, introduction, lecture, conseil
      after: (ctx, api, P, co) => { if (co && co.geste) return { geste: co.geste, msg: co.msg }; const R = { normal: 'tympan gris nacré, translucide : normal', otite: 'tympan rouge et bombé : otite moyenne aiguë probable', externe: 'conduit rouge et gonflé, douloureux : otite externe probable', bouchon: 'conduit obstrué par un bouchon de cérumen' }[ctx.tympan || 'normal'];
        return { geste: `examine l'oreille à l'otoscope : ${R}`, badge: R.split(' : ')[0].replace(/^./, (c) => c.toUpperCase()), msg: (ctx.tympan || 'normal') === 'normal' ? 'Rien d\'anormal au tympan.' : ctx.tympan === 'bouchon' ? 'Bouchon : pas de coton-tige ; un soluté céruménolytique si le tympan est sain, sinon médecin.' : 'Orientez vers un médecin : le pharmacien ne pose pas le diagnostic.' }; } }],
  },
});
/* ---------- objets posés là où le soin les met (logique du geste du pharmacien) ---------- */
const surfaceVue = (b, api, p0, d) => {                     // premier point de peau ou de vêtement visible le long de -d (lancer de rayon depuis l'extérieur)
  const rc = new THREE.Raycaster(p0.clone().add(d.clone().multiplyScalar(0.3)), d.clone().negate(), 0, 0.3), ms = api.rig.meshes.filter((m) => m.visible);
  for (const m of ms) m.traverse((k) => { if (k.isSkinnedMesh) k.computeBoundingSphere(); });
  const h = rc.intersectObjects(ms, true).find((x) => x.object.visible); return h ? h.point : p0;
};
const sein = (s) => (b, z, api) => { const S0 = surfW(b, b.D.bustY ?? b.D.shoulderY - 0.11, 0.45, s), S = api ? tronc(b, api, 'sein' + s, S0, 'Spine2', pose(api)) : S0;   /* sans relief net (ventre plus saillant que la poitrine, Crowd84) : mamelon ≈ 11 cm sous l'épaule */ return { p: S.c, n: S.n, up: b.up }; };
const mollet = (b, api) => { const k = b.W('RightLeg'), a = b.W('RightFoot'), d = b.side('Right'); const p = surfaceVue(b, api, k.clone().lerp(a, 0.48), d); return { p, n: d, up: k.clone().sub(a).normalize() }; };
const bassin = (b, api) => { const p0 = b.W('Hips').add(b.up.clone().multiplyScalar(-0.04)); return { p: surfaceVue(b, api, p0, b.fwd.clone()), n: b.fwd.clone(), up: b.up }; };
Object.assign(NEW, {
  tire_lait: {
    label: 'Tire-lait manuel', femme: true, consigne: "Montrez la mise en place : téterelle centrée sur le mamelon, à faire sur la peau, ici par-dessus le vêtement pour l'explication.", multi: { tire_lait: 'tire_lait.glb' },
    stage: STAND({ pos: [0.45, 1.3, 1.0], look: [0.02, 1.2, 0.1] }),
    zones: { sein_G: { label: 'Sein gauche', at: (b) => sein('Left')(b).p }, sein_D: { label: 'Sein droit', at: (b) => sein('Right')(b).p }, ventre: { label: 'Ventre', at: (b) => surfW(b, b.D.waistY ?? b.D.hipsY + 0.1, 0, 'Left').c } },
    pieces: [{ id: 'tire_lait', node: 'tire_lait', label: 'Tire-lait', ok: ['sein_G', 'sein_D'], tient: (D, s, o, z, api) => { const c = z === 'sein_D' ? 'Right' : 'Left'; if (s !== c) return null; const p = api.root.worldToLocal(sein(c)(body(api), z, api).p.clone()); return { c: p.add(V3(o * 0.028, -0.115, 0.075)), n: P(o, 1, 0, 0.15), fing: P(o, -0.1, 0.12, 1), pole: P(o, 0.9, -1, -0.5), curl: 0.62, thumb: 0.6, av: 0.075, ep: 0.02 }; }, pose: { axis: '+z', up: '+y', gap: 0.012, c: [0, 0.16, 0.04] },   // téterelle (ouverture vers +z) contre le sein, biberon vers le bas
      at: (b, z, api) => sein(z === 'sein_D' ? 'Right' : 'Left')(b, z, api), faux: { ventre: "La téterelle se centre sur le mamelon." },
      after: () => ({ geste: 'montre la mise en place du tire-lait (téterelle centrée sur le mamelon)', msg: "Mains lavées, matériel propre ; téterelle centrée, aspiration douce et sans douleur ; lait : 4 h à température ambiante, 48 h au réfrigérateur (au fond, pas dans la porte)." }) }],
  },
  poche_urine: {
    label: 'Poche à urine (de jambe)', consigne: "Fixez la poche de jambe sur le mollet, sous le niveau de la vessie.", multi: { poche_urine: 'poche_urine.glb' },
    stage: STAND({ pos: [0.75, 0.6, 1.0], look: [0.05, 0.42, 0.05] }),
    zones: { mollet: { label: 'Mollet (côté)', at: (b) => mollet(b, { rig: b.rig }).p }, cuisse: { label: 'Cuisse (côté)', at: (b) => b.W('RightUpLeg').lerp(b.W('RightLeg'), 0.5).add(b.side('Right').multiplyScalar(0.09)) }, ventre: { label: 'Ventre', at: (b) => surfW(b, b.D.waistY ?? b.D.hipsY + 0.1, 0, 'Left').c } },
    pieces: [{ id: 'poche_urine', node: 'poche_urine', label: 'Poche à urine', ok: ['mollet', 'cuisse'], pose: { axis: '-y', up: [0.56, 0, 0.83], gap: 0.006, c: [-0.018, 0, -0.004] },   // la poche est en diagonale dans son fichier : raccord (haut) vers +x+z
      at: (b, z) => z === 'cuisse' ? { p: b.W('RightUpLeg').lerp(b.W('RightLeg'), 0.5).add(b.side('Right').multiplyScalar(0.09)), n: b.side('Right'), up: b.up } : mollet(b, { rig: b.rig }),
      faux: { ventre: "Jamais au-dessus de la vessie : l'urine refluerait. La poche se porte sur la jambe, plus bas." },
      after: (ctx, api, Pl) => ({ extra: Pl && Pl.zone === 'cuisse' ? undefined : (() => { const g = sanglesMollet(api); api.scene.add(g); return g; })(), geste: 'fixe la poche à urine de jambe au mollet, sous le niveau de la vessie', msg: "Poche toujours sous la vessie, tuyau sans coude ; vider aux deux tiers ; système clos, robinet nettoyé ; poche de nuit raccordée sans ouvrir le système." }) }],
  },
  change_complet: {
    label: 'Culotte absorbante', consigne: "Choisissez la taille : présentez la culotte à hauteur du bassin (tour de taille).", multi: { change_complet: 'change_complet.glb' },
    stage: STAND({ pos: [0.4, 1.0, 1.25], look: [0.02, 0.92, 0.1] }),
    zones: { bassin: { label: 'Bassin (taille)', at: (b) => b.W('Hips').add(b.fwd.clone().multiplyScalar(0.14)) }, ventre: { label: 'Poitrine', at: (b) => surfW(b, b.D.chestY, 0, 'Left').c } },
    pieces: [{ id: 'change_complet', node: 'change_complet', label: 'Culotte absorbante', ok: ['bassin'], tient: (D, s, o) => ({ w: P(o, 0.175, D.hipsY + 0.075, D.zf(D.hipsY) + 0.075), pole: P(o, 1, -0.6, -0.4), fing: P(o, -0.75, -0.1, 0.65), palm: P(o, -0.5, -0.2, -0.8), curl: 0.6, thumb: 0.7, suit: 0.45 }), pose: { axis: '-z', up: '+y', gap: 0.03 }, at: (b) => bassin(b, { rig: b.rig }),
      faux: { ventre: "La taille se choisit au tour de taille et des hanches." },
      after: () => ({ geste: 'présente la culotte absorbante au niveau du bassin pour choisir la taille', msg: "Taille selon le tour de taille ; absorption selon les fuites ; changer dès qu'elle est mouillée ; toilette douce et crème barrière." }) }],
  },
  sonde_ng: {
    label: 'Sonde nasogastrique (vérification, fixation)', consigne: "Vérifiez la sonde du patient : repère de longueur à la narine, fixation sur le nez et la joue.", multi: { sonde_ng: 'sonde_ng.glb' }, headLock: true,
    stage: STAND({ pos: [-0.4, 1.6, 0.7], look: [-0.03, 1.52, 0.05] }),   // côté droit du visage (sonde fixée sur la joue droite)
    zones: { narine: faceZone('narine', 'Narine'), bouche: faceZone('bouche', 'Bouche'), oreille: { label: 'Oreille', at: (b) => headPt(b, faceFor(b).lobe) } },
    pieces: [{ id: 'sonde', node: 'sonde_ng', label: 'Sonde', ephemere: 300, ok: ['narine'], pose: { axis: '-y', up: '-z', gap: 0 }, at: (b) => ({ p: headPt(b, faceFor(b).narine), n: b.fwd, up: b.up }),
      faux: { bouche: "Une sonde nasogastrique passe par la narine.", oreille: "La sonde passe par la narine ; elle est fixée sur le nez puis la joue." },
      after: (ctx, api) => ({ geste: 'vérifie la sonde nasogastrique (repère de longueur à la narine, fixation sur le nez et la joue)', msg: "Repère inchangé avant chaque utilisation ; rincer à l'eau avant et après nutrition ou médicaments (formes broyables seulement) ; patient demi-assis pendant et 1 h après.", extra: (() => { const g = sondeTube(api); api.scene.add(g); return g; })() }) }],
  },
  bracelet_id: {
    label: "Bracelet d'identification", consigne: "Posez le bracelet au poignet, puis vérifiez l'identité avec le patient.", multi: { bracelet_id: 'bracelet_id.glb' },
    stage: { seat: 1, table: true, arms: armOnTable(false), cam: { pos: [0.4, 1.0, 0.95], look: [0.17, 0.77, 0.4] } },
    zones: { poignet: { label: 'Poignet', at: (b) => forearm(b, 'Left', 0.07, 0.03).p }, cheville: { label: 'Cheville', at: (b) => b.W('LeftFoot').add(b.up.clone().multiplyScalar(0.06)) } },
    pieces: [{ id: 'bracelet', node: 'bracelet_id', label: 'Bracelet', ephemere: 300, ok: ['poignet', 'cheville'], pose: { axis: '-y', up: '-z', gap: 0 }, at: (b) => ({ p: forearm(b, 'Left', 0.07, 0.03).p, n: V3(0, 1, 0), up: b.fwd }),
      after: (ctx, api, z) => ({ geste: "pose le bracelet d'identification au poignet et fait dire au patient ses nom, prénom et date de naissance", msg: "Identitovigilance : faire énoncer nom, prénom, date de naissance et comparer au bracelet avant chaque soin ou délivrance.", extra: (() => { const g = braceletRing(api); api.scene.add(g); return g; })() }) }],
  },
});
/* ---------- oxygénothérapie (lunettes nasales) et PICC : modèle montré, puis version portée dessinée sur le patient ---------- */
const brasAnt = (b, api, s = 'Left', t = 0.62) => {           // face antérieure du bras, tiers inférieur (point d'émergence d'un PICC)
  const a = b.W(s + 'Arm'), e = b.W(s + 'ForeArm'), ax = e.clone().sub(a).normalize(); const n = b.fwd.clone().sub(ax.clone().multiplyScalar(b.fwd.dot(ax))).normalize();
  const p0 = a.clone().lerp(e, t); return { p: surfaceVue(b, api, p0, n), n, ax };
};
Object.assign(NEW, {
  oxygene: {
    label: 'Lunettes à oxygène (pose)', consigne: "Posez les lunettes : embouts dans les narines, tubulure passée sur les oreilles, coulisseau sous le menton.", multi: { lunettes_o2: 'lunettes_o2.glb' }, headLock: true,
    stage: STAND({ pos: [0.3, 1.6, 0.66], look: [0.02, 1.52, 0.05] }),
    zones: { narine: faceZone('narine', 'Narines'), bouche: faceZone('bouche', 'Bouche'), oreille: { label: 'Oreille', at: (b) => headPt(b, faceFor(b).lobe) } },
    pieces: [{ id: 'lunettes', node: 'lunettes_o2', label: 'Lunettes à oxygène', ephemere: 400, ok: ['narine'], pose: { axis: '+z', up: '+y', gap: 0.04 }, at: (b) => ({ p: headPt(b, faceFor(b).narine), n: b.fwd, up: b.up }),
      faux: { bouche: "Les lunettes délivrent l'oxygène par le nez : les deux embouts vont dans les narines.", oreille: "Commencez par les embouts dans les narines, puis passez la tubulure sur les oreilles." },
      coupe: (ctx, api) => lancerJeu('oxygene', document.getElementById('wrap') || document.body, { A: api, debit: ctx.debit }),   // mini-jeu : sécurité, branchement, débit, embouts, oreilles, coulisseau, conseils
      after: (ctx, api, P, co) => (co && co.geste) ? { geste: co.geste, msg: co.msg, extra: (() => { const g = lunettesO2(api); api.scene.add(g); return g; })() } : ({ geste: "pose les lunettes à oxygène (embouts dans les narines, tubulure sur les oreilles, coulisseau sous le menton) et rappelle le débit prescrit",
        msg: "Débit prescrit, sans le modifier soi-même ; ni flamme ni tabac ou cigarette électronique ; pas de crème grasse, huile ou pommade sur le visage ni dans le nez (produits à base d'eau) ; aérer la pièce ; protéger le dessus des oreilles si la tubulure irrite.",
        extra: (() => { const g = lunettesO2(api); api.scene.add(g); return g; })() }) }],
  },
  picc: {
    label: 'PICC (surveillance du point d\'émergence)', consigne: "Montrez le PICC du patient : point d'émergence sur le bras, sous un pansement transparent, lumières clampées et bouchées.", hide: ['Sweatshirt'], manches: true, multi: { picc: 'picc.glb' },
    stage: STAND({ pos: [0.62, 1.32, 0.62], look: [0.2, 1.18, 0.02] }),
    zones: { bras_G: { label: 'Bras gauche (face antérieure)', at: (b) => brasAnt(b, { rig: b.rig }).p }, pli_coude: { label: 'Pli du coude', at: (b) => b.W('LeftForeArm').add(b.fwd.clone().multiplyScalar(0.04)) }, cou: { label: 'Cou', at: (b) => b.W('Neck').add(b.fwd.clone().multiplyScalar(0.06)) } },
    pieces: [{ id: 'picc', node: 'picc', label: 'PICC', ephemere: 400, ok: ['bras_G'], pose: { axis: '+z', up: '+y', gap: 0.03 }, at: (b, z, api) => { const F = brasAnt(b, api); return { p: F.p, n: F.n, up: F.ax.clone().negate() }; },
      faux: { pli_coude: "Un PICC est posé au-dessus du pli du coude, sur le bras (veine basilique ou brachiale, sous échographie).", cou: "Au cou, c'est un cathéter veineux central classique (jugulaire) ; le PICC sort sur le bras." },
      after: (ctx, api) => ({ geste: "vérifie le PICC : point d'émergence sous un pansement occlusif, longueur externe notée, lumières clampées et bouchées",
        msg: "Pansement occlusif vérifié chaque jour, refait une fois par semaine avec la valve ; longueur externe notée à chaque réfection ; rinçage pulsé de 10 mL de NaCl 0,9 % avant et après chaque médicament, au moins une fois par semaine s'il ne sert pas ; alerter en cas de fièvre, rougeur, douleur, œdème, fuite ou essoufflement.",
        extra: (() => { const g = piccLigne(api); api.scene.add(g); return g; })() }) }],
  },
});
/* sangle tendue autour de la tête (peau et cheveux) : part des bords du masque, passe derrière ; [repère, décalage vertical devant, montée vers l'arrière, demi-largeur du masque, hauteur, couleur] */
function sangleTete(api, L) {
  const b = body(api), G = new THREE.Group(), H = api.rig.bones.Head, F = faceFor(b), q = H.getWorldQuaternion(new THREE.Quaternion()).multiply(api.rig.restWQ.Head.clone().invert()), qi = q.clone().invert(), h0 = b.W('Head');
  const pts = nuage(api, h0.clone().add(V3(0, 0.08, 0).applyQuaternion(q)), 0.26, { os: /Head|Neck|Jaw|Eye/, cheveux: true }).map((x) => x.p.clone().sub(h0).applyQuaternion(qi));
  for (const [cle, dy, monte, dl, h, col] of L) {
    const f = F[cle], z0 = f.z, pente = monte / 0.2, y = (z) => f.y + dy + (z0 - z) * pente, S = pts.filter((p) => Math.abs(p.y - y(p.z)) < 0.011); if (S.length < 12) continue;
    const cz = (Math.max(...S.map((p) => p.z)) + Math.min(...S.map((p) => p.z))) / 2, N = 64, R = new Array(N).fill(0); for (const p of S) { const a = Math.atan2(p.x, p.z - cz), r = Math.hypot(p.x, p.z - cz), k = ((Math.round(a / (Math.PI * 2) * N) % N) + N) % N; for (const j of [k - 1, k, k + 1]) { const i = (j + N) % N; if (r < 0.122) R[i] = Math.max(R[i], r); } }   /* queue de cheval et chignon ignorés */
    for (let it = 0; it < 6; it++) { const Q = R.slice(); for (let i = 0; i < N; i++) { const m = (Q[(i + 1) % N] + Q[(i + N - 1) % N]) / 2; R[i] = Math.max(Q[i] * 0.995, m); } }   // tendue : enjambe les creux
    const P0 = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = R[i % N] + 0.0035, x = r * Math.sin(a), z = cz + r * Math.cos(a); if (z > z0 - 0.03 && Math.abs(x) < dl) continue; P0.push(V3(x, y(z), z)); }
    if (P0.length < 8) continue; const deb = V3(dl * 0.92, f.y + dy, z0 + 0.004), fin = V3(-dl * 0.92, f.y + dy, z0 + 0.004), C = new THREE.CatmullRomCurve3([deb, ...P0, fin]).getSpacedPoints(110), p = [], ix = [];
    C.forEach((c, i) => { for (const s of [1, -1]) { const v = V3(c.x, c.y + s * h / 2, c.z).applyQuaternion(q).add(h0); p.push(v.x, v.y, v.z); } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); G.add(new THREE.Mesh(g, M(col, { roughness: 0.9, side: THREE.DoubleSide }))); }
  suitOs(api, G, 'Head'); api.scene.add(G); return G;
}
function suitOs(api, g, os) {                                   // le groupe suit l'os depuis sa pose au moment de la création
  const B = api.rig.bones[os]; B.updateMatrixWorld(true); const inv = B.matrixWorld.clone().invert();
  g.matrixAutoUpdate = false; g.userData.follow = true; api.extras.push(() => { g.matrix.copy(B.matrixWorld).multiply(inv); g.matrixWorldNeedsUpdate = true; }); return g;
}
function lunettesO2(api) {
  const b = body(api), F = faceFor(b), N0 = F.narine.clone().setX(0), Lb = F.lobe.clone(), Mn = F.menton.clone(), lx = Math.abs(Lb.x);
  const P = (v) => headPt(b, v); const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xd6efe2, transparent: true, opacity: 0.88, roughness: 0.3 });
  const tube = (pts, r = 0.0021) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(P)), Math.max(24, pts.length * 14), r, 8), mat));
  const bras = (s) => [N0.clone().add(V3(s * 0.009, -0.009, 0.004)), N0.clone().add(V3(s * 0.024, -0.013, -0.004)), N0.clone().add(V3(s * 0.045, -0.016, -0.022)),
    V3(s * lx * 0.8, F.nez.y - 0.03, (N0.z + Lb.z) * 0.5 + 0.006), V3(s * (lx - 0.002), Lb.y + 0.022, Lb.z + 0.014), V3(s * (lx - 0.004), Lb.y + 0.034, Lb.z - 0.002),
    V3(s * (lx - 0.006), Lb.y + 0.016, Lb.z - 0.022), V3(s * (lx - 0.008), Lb.y - 0.02, Lb.z - 0.02), V3(s * (lx - 0.02), Mn.y - 0.035, Lb.z + 0.006), Mn.clone().add(V3(s * 0.012, -0.05, -0.045)), Mn.clone().add(V3(0, -0.058, -0.05))];
  tube([N0.clone().add(V3(-0.009, -0.009, 0.004)), N0.clone().add(V3(0, -0.01, 0.006)), N0.clone().add(V3(0.009, -0.009, 0.004))], 0.0025);   // pièce faciale sous le nez
  for (const s of [1, -1]) {
    tube(bras(s));
    tube([N0.clone().add(V3(s * 0.006, -0.008, 0.005)), N0.clone().add(V3(s * 0.0065, -0.001, 0.0)), N0.clone().add(V3(s * 0.0062, 0.004, -0.008))], 0.0016);   // embout dans la narine
  }
  const coul = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.012, 12), mat); coul.position.copy(P(Mn.clone().add(V3(0, -0.058, -0.05)))); g.add(coul);
  tube([Mn.clone().add(V3(0, -0.064, -0.05)), Mn.clone().add(V3(0.004, -0.14, -0.04)), Mn.clone().add(V3(0.02, -0.3, 0.0))], 0.0024);       // tubulure vers la source
  return suitOs(api, g, 'Head');
}
function piccLigne(api) {
  const b = body(api), F = brasAnt(b, api), x = F.ax.clone().cross(F.n).normalize(), g = new THREE.Group();
  const at = (u, v, w = 0.004) => F.p.clone().add(F.ax.clone().multiplyScalar(u)).add(x.clone().multiplyScalar(v)).add(F.n.clone().multiplyScalar(w));
  const pans = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.085), new THREE.MeshStandardMaterial({ color: 0xe8f1f6, transparent: true, opacity: 0.22, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false }));
  pans.position.copy(at(0.01, 0, 0.0035)); pans.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, F.ax, F.n)); g.add(pans);
  const blanc = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }), violet = new THREE.MeshStandardMaterial({ color: 0x6b3fa0, roughness: 0.4 }), bleu = new THREE.MeshStandardMaterial({ color: 0x3f7fd0, roughness: 0.4 });
  const fix = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.004), blanc); fix.position.copy(at(0.016, 0, 0.005)); fix.quaternion.copy(pans.quaternion); g.add(fix);
  const ligne = (pts, r, m) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 8), m));
  ligne([at(-0.004, 0, 0.002), at(0.012, 0, 0.005), at(0.03, 0.002, 0.006)], 0.0013, violet);
  for (const s of [1, -1]) {
    ligne([at(0.03, 0.002, 0.006), at(0.05, s * 0.01, 0.008), at(0.085, s * 0.016, 0.01), at(0.11, s * 0.018, 0.012)], 0.0016, violet);
    const cl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.006), s > 0 ? blanc : violet); cl.position.copy(at(0.07, s * 0.0145, 0.012)); cl.quaternion.copy(pans.quaternion); g.add(cl);
    const bo = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.014, 12), s > 0 ? bleu : blanc); bo.position.copy(at(0.117, s * 0.018, 0.012)); bo.quaternion.setFromUnitVectors(V3(0, 1, 0), F.ax); g.add(bo);
  }
  return suitOs(api, g, 'LeftArm');
}

/* bracelet : bande ajustée au poignet (épaisseur mesurée par lancer de rayon, poignet ovale), étiquette d'identité */
function braceletRing(api, cote = 'Left') {
  const b = body(api), F0 = forearm(b, cote, 0.07, 0), x0 = F0.ax.clone().cross(F0.n).normalize(), skins = api.rig.meshes.filter((m) => /body|corps|tete/i.test(m.name));
  for (const m of skins) m.traverse((k) => { if (k.isSkinnedMesh) { k.computeBoundingSphere(); k.computeBoundingBox(); } });   // enveloppes du maillage posé (sinon les rayons manquent le bras ramené devant)
  const bord = (d) => { const rc = new THREE.Raycaster(F0.p.clone().add(d.clone().multiplyScalar(0.12)), d.clone().negate(), 0, 0.12); const h = rc.intersectObjects(skins, true)[0]; return h ? 0.12 - h.distance : 0.025; };
  const np = bord(F0.n), nm = bord(F0.n.clone().negate()), xp = bord(x0), xm = bord(x0.clone().negate());
  const cn = (np - nm) / 2, cx = (xp - xm) / 2, rn = (np + nm) / 2 + 0.003, rx = (xp + xm) / 2 + 0.003;
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#f4f8fb'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#9cc7e8'; g.fillRect(150, 6, 210, 52); g.fillStyle = '#1d2a35'; g.font = 'bold 15px sans-serif'; g.fillText('NOM Prénom', 160, 26); g.font = '13px sans-serif'; g.fillText('né(e) le --/--/----', 160, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.016, 40, 1, true), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.55 }));
  m.scale.set(rx, 1, rn); m.userData.follow = true;
  api.extras.push(() => { const F = forearm(b, cote, 0.07, 0), x = F.ax.clone().cross(F.n).normalize();   // repère direct (x, axe, normale)
    m.position.copy(F.p).add(F.n.clone().multiplyScalar(cn)).add(x.clone().multiplyScalar(cx)); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, F.ax, F.n)); });
  return m;
}
/* sonde nasogastrique : tuyau de la narine droite vers la joue (sparadrap), l'oreille puis le cou ; suit la tête */
function sondeTube(api) {
  const b = body(api), N = faceFor(b).narine.clone(); N.x = -Math.abs(N.x); const L = (x, y, z) => headPt(b, N.clone().add(V3(x, y, z)));
  const pts = [L(0, 0.012, -0.04), L(0, 0, 0), L(-0.008, -0.006, 0.007), L(-0.032, -0.014, 0), L(-0.06, -0.02, -0.035), L(-0.075, -0.05, -0.075), L(-0.07, -0.11, -0.065), L(-0.05, -0.19, -0.02)];
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xd9ecf2, transparent: true, opacity: 0.85, roughness: 0.3 });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.0022, 8), mat));
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.0015), new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.9 }));
  tape.position.copy(L(-0.034, -0.014, 0.002)); tape.lookAt(tape.position.clone().add(b.fwd)); g.add(tape);
  const bout = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.03, 12), new THREE.MeshStandardMaterial({ color: 0x3aa7a0, roughness: 0.4 }));
  bout.position.copy(pts[pts.length - 1]).add(V3(0, -0.015, 0)); g.add(bout);
  const H = api.rig.bones.Head; H.updateMatrixWorld(true); const Linv = H.matrixWorld.clone().invert();
  g.matrixAutoUpdate = false; g.userData.follow = true;
  api.extras.push(() => { g.matrix.copy(H.matrixWorld).multiply(Linv); g.matrixWorldNeedsUpdate = true; });
  return g;
}

/* anneaux procéduraux : ruban autour de la taille, bande autour de l'avant-bras */
function tapeRing(api) {
  const D = api.D, y = D.waistY ?? D.hipsY + 0.1; { const C = contour(api, y, 0.0085); if (C) return ruban(C, 0.014, new THREE.MeshStandardMaterial({ map: texMetre(), side: THREE.DoubleSide, roughness: 0.7 })); }   // ruban plat posé sur le contour réel (avant : ellipse, écartée sur les côtés)
  const rx = D.hx(y) + 0.004, zf = D.zf(y) + 0.004, zb = D.zb(y) - 0.004, zc = (zf + zb) / 2, rz = (zf - zb) / 2, pts = [];
  for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; pts.push(V3(rx * Math.sin(a), y, zc + rz * Math.cos(a))); }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 128, 0.004, 4, true), M(0xf2d04a));
}
function bandageRing(api) {                                 // bande de gaze : tours qui se chevauchent, ajustés à la section mesurée de l'avant-bras
  const g = new THREE.Group(), mat = M(0xf7f7f2, { roughness: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) g.add(anneauMembre(api, ['LeftHand', 'LeftForeArm'], 0.34 + i * 0.045, 0.05, mat, 0.004 + (i % 2) * 0.0012, true));
  g.userData.follow = true; return g;
}
function sanglesMollet(api) {                                // deux sangles élastiques autour du mollet droit, en haut et en bas de la poche
  const g = new THREE.Group(), mat = M(0xe9e4da, { roughness: 0.95, side: THREE.DoubleSide });
  for (const t of [0.34, 0.62]) g.add(anneauMembre(api, ['RightFoot', 'RightLeg'], t, 0.028, mat, 0.0125, false));   // par-dessus les plis du pantalon
  g.userData.follow = true; return g;
}
/* anneau autour d'un membre (bande, sangle) : section elliptique mesurée une fois par lancers de rayon (peau, ou ce qui est visible : vêtement), puis suit le membre */
function anneauMembre(api, os, t, h, mat, marge, peau) {
  const b = body(api), meshes = api.rig.meshes.filter((m) => (peau ? /body|corps|tete/i.test(m.name) : m.visible));
  const repere = () => { const A = b.W(os[0]), B = b.W(os[1]), ax = B.clone().sub(A).normalize(), p = A.clone().lerp(B, t), n = b.fwd.clone(); n.sub(ax.clone().multiplyScalar(n.dot(ax))).normalize(); return { p, ax, n, x: ax.clone().cross(n).normalize() }; };
  for (const m of meshes) m.traverse((k) => { if (k.isSkinnedMesh) { k.computeBoundingSphere(); k.computeBoundingBox(); } });
  const F0 = repere(), bord = (d) => { const rc = new THREE.Raycaster(F0.p.clone().add(d.clone().multiplyScalar(0.15)), d.clone().negate(), 0, 0.15); const x = rc.intersectObjects(meshes, true).find((k) => k.object.visible); return x ? 0.15 - x.distance : 0.035; };
  const np = bord(F0.n), nm = bord(F0.n.clone().negate()), xp = bord(F0.x), xm = bord(F0.x.clone().negate());
  const cn = (np - nm) / 2, cx = (xp - xm) / 2, rn = (np + nm) / 2 + marge, rx = (xp + xm) / 2 + marge;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h, 40, 1, true), mat); m.scale.set(rx, 1, rn);
  api.extras.push(() => { const F = repere(); m.position.copy(F.p).add(F.n.clone().multiplyScalar(cn)).add(F.x.clone().multiplyScalar(cx)); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.x, F.ax, F.n)); });
  return m;
}

/* ---------- catalogue de la réserve : nom affiché, famille, fichiers, mots du cas qui rendent l'objet pertinent ---------- */
export const RESERVE = [
  { id: 'vaccin', nom: 'Seringue et vaccin', famille: 'Vaccination', fichier: 'seringue.glb', pert: /vaccin|rappel|grippe saisonnière|zona|tétanos|pneumocoque|hpv|covid/i },
  { id: 'trod_angine', nom: 'TROD angine', famille: 'TROD', fichier: 'abaisse_langue.glb', pert: /angine|gorge|amygdal|pharyng|streptoc/i },
  { id: 'trod_naso', nom: 'TROD Covid / grippe', famille: 'TROD', proc: 'ecouvillon', pert: /covid|grippe|syndrome grippal|nez qui coule|rhinite|fièvre/i },
  { id: 'thermometre', nom: 'Thermomètre', famille: 'Constantes', fichier: 'thermometre.glb', pert: /fièvre|fébrile|température|°C|frisson|infection|grippe|angine|cystite|pyélo/i },
  { id: 'oxymetre', nom: 'Oxymètre', famille: 'Constantes', proc: 'oxymetre', pert: /essouffl|dyspnée|souffle|bpco|asthme|covid|saturation|spo2|respir/i },
  { id: 'tension', nom: 'Tensiomètre', famille: 'Constantes', fichier: '../tensiometre-draco.glb', pert: /tension|hta|hypertens|cœur|coeur|cardiaque|vertige|céphal|malaise|palpitation|pouls|ains|ibuprofène|diabète/i },
  { id: 'balance', nom: 'Pèse-personne', famille: 'Constantes', fichier: 'balance.glb', pert: /poids|kg|obésit|imc|maigr|dénutrition|nourrisson|œdème|oedème|insuffisance cardiaque|diabète/i },
  { id: 'metre_ruban', nom: 'Mètre ruban', famille: 'Constantes', fichier: 'metre_ruban.glb', pert: /tour de taille|obésit|surpoids|syndrome métabolique|diabète|imc|poids/i },
  { id: 'glucometre', nom: 'Lecteur de glycémie', famille: 'Constantes', fichier: 'glucometre.glb', pert: /diabèt|glyc|insuline|hypoglyc|sucre|metformine/i },
  { id: 'jeu_insuline', nom: "Stylo d'insuline", famille: 'Auto-injection', proc: 'stylo', jeu: 'insuline', pert: /insuline|diabète de type 1|lantus|toujeo|novorapid|humalog|insulatard|abasaglar|glargine|stylo injecteur/i },
  { id: 'jeu_adrenaline', nom: "Stylo d'adrénaline", famille: 'Auto-injection', proc: 'styloAdre', jeu: 'adrenaline', pert: /anaphyla|œdème de quincke|oedème de quincke|allergie (?:grave|sévère)|piqûre d'(?:abeille|hyménoptère|guêpe)|guêpe|arachide|anapen|epipen|jext|adrénaline/i },
  { id: 'jeu_inhalateur', nom: 'Aérosol doseur', famille: 'Inhalation', proc: 'aerosol', jeu: 'inhalateur', pert: /asthme|bpco|inhal|ventoline|salbutamol|aérosol|bronch|flixotide|seretide|symbicort|ventilastin/i },
  { id: 'jeu_reconstitution', nom: 'Antibiotique buvable', famille: 'Conseil', proc: 'flaconBuvable', jeu: 'reconstitution', pert: /suspension buvable|poudre pour suspension|amoxicilline|clamoxyl|augmentin|sirop|antibiotique[^.]{0,40}enfant|enfant[^.]{0,40}antibiotique/i },
  { id: 'jeu_seringue', nom: 'Seringues préparées (double contrôle)', famille: 'Hôpital', proc: 'seringues', jeu: 'seringue', pert: /préparation|injectable|seringue|perfusion|chimiothérapie|double contrôle|pousse-seringue/i, pop: 'hospitalier' },
  { id: 'chambre', nom: "Chambre d'inhalation", famille: 'Inhalation', proc: 'chambre', pert: /asthme|bpco|inhal|ventoline|salbutamol|aérosol|bronch/i },
  { id: 'nebuliseur', nom: 'Nébuliseur', famille: 'Inhalation', proc: 'nebuliseur', pert: /nébulis|aérosol|bronchiolite|bpco|mucovisc|asthme/i },
  { id: 'ppc', nom: 'Masque de PPC', famille: 'Inhalation', proc: 'ppc', pert: /apnée|ronfl|ppc|cpap|somnolence/i },
  { id: 'pansement', nom: 'Antiseptique et pansements', famille: 'Plaies', fichier: 'pansement.glb', pert: /plaie|coupure|écorch|brûlure|égratign|blessure|saign|chute/i },
  { id: 'tique', nom: 'Tire-tique', famille: 'Plaies', fichier: 'tire_tique.glb', pert: /tique|lyme|morsure|forêt|randonnée/i },
  { id: 'reanimation', nom: 'DAE et BAVU', famille: 'Réanimation', fichier: 'dae.glb', pert: /arrêt cardiaque|inconscient|ne respire|malaise grave|réanimation|massage cardiaque|défibrill/i },
  { id: 'injection_iv', nom: 'Cathéter et seringue', famille: 'Hôpital', fichier: 'catheter.glb', pert: /perfusion|intraveineu|IV\b|cathéter|injection|hospitalis/i, pop: 'hospitalier' },
  { id: 'pouce', nom: 'Orthèse de pouce', famille: 'Orthèses', fichier: 'orthese_pouce.glb', pert: /pouce|rhizarthrose|entorse du pouce|poignet|canal carpien|tendinite de de quervain/i },
  { id: 'releveur', nom: 'Releveur', famille: 'Orthèses', fichier: 'releveur.glb', pert: /releveur|steppage|pied tombant|sciatique paralysante|avc|hémiplég|neuropathie/i },
  { id: 'semelles', nom: 'Semelles', famille: 'Orthèses', fichier: 'semelles.glb', pert: /semelle|pied plat|voûte plantaire|talalgie|aponévros|diabète|pied diabétique/i },
  { id: 'collier', nom: 'Collier cervical', famille: 'Orthèses', fichier: 'colliers.glb', pert: /cervical|torticolis|cou|nuque|coup du lapin|cervicalgie/i },
  { id: 'stomie', nom: 'Poche de stomie', famille: 'Dispositifs', fichier: 'stomie.glb', pert: /stomie|colostomie|iléostomie|urostomie|côlon|colectomie/i },
  { id: 'perfusion', nom: 'Perfusion', famille: 'Dispositifs', fichier: 'perfusion.glb', pert: /perfusion|hospitalisation à domicile|HAD|soluté|déshydrat/i },
];
export function pertinent(id, cas) {
  const r = RESERVE.find((x) => x.id === id); if (!r || !cas) return true;
  const txt = [cas.enonce, cas.apercu, cas.fiche_source && cas.fiche_source.nom, (cas.questions || []).map((q) => q.question + ' ' + q.reponse_modele).join(' ')].join(' ');
  if (id === 'tension' && cas.constantes) return true;
  return r.pert.test(txt);
}
export const ETONNEMENT = ["Vous êtes sûr ? Je ne vois pas trop le rapport avec ce qui m'amène…", "Euh… vous êtes sûr ? C'est pour quoi faire ?", "Vous êtes sûr ? Je ne pensais pas que c'était nécessaire.", "Ah bon ? Vous êtes sûr d'avoir besoin de ça ?"];

/* ---------- objets des mini-jeux (silhouettes pour la réserve) ---------- */
Object.assign(PROC, {
  stylo: () => { const g = new THREE.Group(); const b = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 20), M(0xe9e6df)); g.add(b); const l = mesh(new THREE.CylinderGeometry(0.0082, 0.0082, 0.05, 20), M(0x6b4fa0)); l.position.y = 0.01; g.add(l); const c = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.02, 16), M(0x1d1b18)); c.position.y = 0.09; g.add(c); g.rotation.z = Math.PI / 2; return g; },
  styloAdre: () => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.15, 20), M(0xf4d23c))); const a = mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.025, 20), M(0xef8a2c)); a.position.y = -0.087; g.add(a); const c = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 16), M(0x2f6fb0)); c.position.y = 0.085; g.add(c); g.rotation.z = Math.PI / 2; return g; },
  aerosol: () => { const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.06, 20), M(0x5a8fc9)); c.position.y = 0.05; g.add(c); g.add(mesh(new THREE.BoxGeometry(0.032, 0.05, 0.03), M(0xe9e6df))); const e = mesh(new THREE.BoxGeometry(0.03, 0.02, 0.026), M(0xe9e6df)); e.position.set(0.03, -0.015, 0); g.add(e); return g; },
  flaconBuvable: () => { const g = new THREE.Group(); const f = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 24), M(0xf6efe0, { transparent: true, opacity: 0.8 })); f.position.y = 0.04; g.add(f); const b = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 20), M(0xe9e6df)); b.position.y = 0.09; g.add(b); const e = mesh(new THREE.CylinderGeometry(0.0253, 0.0253, 0.035, 24), M(0xffffff)); e.position.y = 0.035; g.add(e); return g; },
  seringues: () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 16), M(0xf4f8fa, { transparent: true, opacity: 0.85 })); s.rotation.z = Math.PI / 2; s.position.set(0, 0.006 + i * 0.013, 0); g.add(s); } return g; },
});

/* ---------- matériel porté par la patiente (couches du modèle 3D, révélées au geste) ---------- */
Object.assign(PROC, {
  bas: () => { const g = new THREE.Group(), pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.028 + 0.03 * t + 0.008 * Math.sin(t * 6), t * 0.36)); }
    const leg = mesh(new THREE.LatheGeometry(pts, 24), M(0xcda48a, { roughness: 0.75, side: THREE.DoubleSide })); g.add(leg);
    g.add(mesh(new THREE.TorusGeometry(0.062, 0.006, 8, 24), M(0x9c7a66), [0, 0.355, 0], [Math.PI / 2, 0, 0]));
    const ft = mesh(new THREE.CapsuleGeometry(0.026, 0.07, 6, 12), M(0xcda48a, { roughness: 0.75 }), [0, 0.0, 0.04], [Math.PI / 2, 0, 0]); g.add(ft); return g; },
  ceinture: () => { const g = new THREE.Group(); const b = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.17, 32, 1, true, 0.3, 5.6), M(0x111214, { roughness: 0.9, side: THREE.DoubleSide })); b.scale.set(1, 1, 0.75); g.add(b);
    for (const y of [-0.03, 0.03]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.004), M(0x2b2f36), [0.11, y, 0.05])); return g; },
  corset: () => { const g = new THREE.Group(); const b = mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.3, 32, 1, true, 0.4, 5.5), M(0xeceae4, { roughness: 0.55, side: THREE.DoubleSide })); b.scale.set(1, 1, 0.75); g.add(b);
    for (const x of [-0.05, 0, 0.05]) g.add(mesh(new THREE.BoxGeometry(0.012, 0.28, 0.004), M(0xb9bcc2, { metalness: 0.4 }), [x, 0, -0.099])); return g; },
  prothese: () => { const g = new THREE.Group(); const s = mesh(new THREE.SphereGeometry(0.06, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(0xdcb39b, { roughness: 0.3, transparent: true, opacity: 0.92 })); s.scale.set(1, 0.55, 1.15); s.rotation.x = -Math.PI / 2; g.add(s);
    g.add(mesh(new THREE.CircleGeometry(0.06, 24), M(0xcfa48c, { roughness: 0.4 }), [0, 0, -0.001])); g.children[1].scale.set(1, 1.15, 1); return g; },
});
const PORTE_FAUX = (txt) => ({ faux: txt });
/* ---------- tailles : mesures prises au mètre ruban, tableau type de fabricant (valeurs pédagogiques) ---------- */
export const TAILLES_BAS = [{ t: '1', B: [18, 21], C: [28, 35] }, { t: '2', B: [21, 24], C: [32, 38] }, { t: '3', B: [24, 27], C: [35, 42] }, { t: '4', B: [27, 30], C: [39, 46] }];
export const TAILLES_TAILLE = [{ t: '1', T: [65, 80] }, { t: '2', T: [80, 95] }, { t: '3', T: [95, 110] }, { t: '4', T: [110, 125] }];
const cm = (x) => (Number.isInteger(+x) ? String(x) : fr(x));
const CLASSES = { 1: '10 à 15 mmHg', 2: '15 à 20 mmHg', 3: '20 à 36 mmHg', 4: 'plus de 36 mmHg' };
export function tailleBas(B, C) {
  const s = TAILLES_BAS.find((x) => B >= x.B[0] && B < x.B[1]);
  if (!s) return { t: 'Sur mesure', pourquoi: `la cheville (${cm(B)} cm) sort du tableau` };
  if (C < s.C[0] || C > s.C[1]) return { t: 'Sur mesure', pourquoi: `le mollet (${cm(C)} cm) sort de la plage de la taille ${s.t} (${s.C[0]} à ${s.C[1]} cm)` };
  return { t: s.t };
}
export function tailleTaille(T) { const s = TAILLES_TAILLE.find((x) => T >= x.T[0] && T < x.T[1]); return s ? { t: s.t } : { t: 'Sur mesure', pourquoi: `le tour de taille (${T} cm) sort du tableau` }; }
const ordreT = (t) => (t === 'Sur mesure' ? 9 : +t);
function jugeTaille(choisie, bonne, quoi) {                 // trop petit = serre, trop grand = glisse
  if (choisie === bonne.t) return { ok: true, sens: null, txt: `Taille ${bonne.t} : adaptée aux mesures.` };
  if (bonne.t === 'Sur mesure') return { ok: false, sens: 'petit', txt: `Aucune taille standard ne convient : ${bonne.pourquoi}. Il faut un ${quoi} sur mesure.` };
  if (choisie === 'Sur mesure') return { ok: false, sens: null, txt: `Pas besoin de sur mesure : la taille ${bonne.t} du tableau convient (le sur mesure coûte plus cher et demande un délai).` };
  return ordreT(choisie) < ordreT(bonne.t) ? { ok: false, sens: 'petit', txt: `Taille ${choisie} trop petite : il fallait la taille ${bonne.t}. Elle serre trop et peut faire garrot.` }
    : { ok: false, sens: 'grand', txt: `Taille ${choisie} trop grande : il fallait la taille ${bonne.t}. Elle glisse, fait des plis et ne comprime pas assez.` };
}
const tableBas = (M) => '<table><tr><th>Taille</th><th>Cheville B (cm)</th><th>Mollet C (cm)</th></tr>' + TAILLES_BAS.map((x) => `<tr><td>${x.t}</td><td>${x.B[0]} à ${x.B[1]}</td><td>${x.C[0]} à ${x.C[1]}</td></tr>`).join('') + '</table>';
const tableTaille = () => '<table><tr><th>Taille</th><th>Tour de taille (cm)</th></tr>' + TAILLES_TAILLE.map((x) => `<tr><td>${x.t}</td><td>${x.T[0]} à ${x.T[1]}</td></tr>`).join('') + '</table>';
const CHOIX_BAS = {
  titre: 'Choisir les bas',
  aide: (c, M) => `Mesures : cheville ${cm(M.cheville)} cm, mollet ${cm(M.mollet)} cm${M.cuisse != null ? ', cuisse ' + cm(M.cuisse) + ' cm' : ''}. Ordonnance : bas de contention, classe ${c.classe || 2}.` + tableBas() + 'Classes : ' + Object.entries(CLASSES).map(([k, v]) => `${k} = ${v}`).join(' · '),
  champs: [{ id: 'classe', label: 'Classe', options: ['1', '2', '3', '4'] }, { id: 'taille', label: 'Taille', options: ['1', '2', '3', '4', 'Sur mesure'] }],
  juger: (sel, c, M) => {
    const bonne = tailleBas(M.cheville, M.mollet), j = jugeTaille(sel.taille, bonne, 'bas'), cl = String(c.classe || 2), okc = sel.classe === cl;
    const txt = (okc ? '' : `Classe ${sel.classe} : ce n'est pas la classe prescrite (classe ${cl}, ${CLASSES[cl]}). `) + j.txt;
    return { ok: j.ok && okc, sens: j.sens || (okc ? null : +sel.classe > +cl ? 'petit' : 'grand'), txt, resume: `classe ${sel.classe}, taille ${sel.taille}` };
  },
};
const choixTaille = (quoi, titre) => ({
  titre, aide: (c, M) => `Tour de taille mesuré : ${fr(M.taille, 0)} cm.` + tableTaille(),
  champs: [{ id: 'taille', label: 'Taille', options: ['1', '2', '3', '4', 'Sur mesure'] }],
  juger: (sel, c, M) => ({ ...jugeTaille(sel.taille, tailleTaille(M.taille), quoi), resume: `taille ${sel.taille}` }),
});
const METRE_TAILLE = { id: 'metre', label: 'Mètre ruban', repeat: true, ok: ['taille'], cle: 'taille', nom: 'Tour de taille', mesure: (c) => c.taille, ring: (api) => { const r = tapeRing(api); api.root.add(r); return r; },
  faux: { poitrine: "Le tour de taille se mesure entre la dernière côte et la crête iliaque, pas à la poitrine." } };
const LEG = { cheville: ['LeftLeg', 'LeftFoot', 0.88], mollet: ['LeftLeg', 'LeftFoot', 0.3], cuisse: ['LeftUpLeg', 'LeftLeg', 0.3], genou: ['LeftLeg', 'LeftLeg', 0] };
const legPt = (b, z, out = 0) => { const [a, c, t] = LEG[z]; return b.W(a).lerp(b.W(c), t).add(b.fwd.clone().multiplyScalar(out)); };
function legRing(api, z) {                                  // anneau du mètre ruban épousant la jambe (rayons trouvés par lancer de rayons sur la peau)
  const b = body(api), [a, c, t] = LEG[z], A = b.W(a), C = b.W(c), ax = C.clone().sub(A).normalize(), ctr = A.clone().lerp(C, t);
  const u = b.fwd.clone().sub(ax.clone().multiplyScalar(b.fwd.dot(ax))).normalize(), v = ax.clone().cross(u).normalize();
  const skins = (api._skin && api._skin.skins) || api.rig.meshes, rc = new THREE.Raycaster(), pts = [];
  api.root.updateMatrixWorld(true);
  for (let i = 0; i < 24; i++) {
    const g = i / 24 * Math.PI * 2, d = u.clone().multiplyScalar(Math.cos(g)).add(v.clone().multiplyScalar(Math.sin(g)));
    rc.set(ctr.clone().add(d.clone().multiplyScalar(0.11)), d.clone().negate()); rc.far = 0.11;
    const hit = rc.intersectObjects(skins, false)[0], rr = hit ? 0.11 - hit.distance : 0.05;
    pts.push(ctr.clone().add(d.multiplyScalar(rr + 0.003)));
  }
  const ring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, 0.0035, 4, true), M(0xf2d04a));
  (api.root.parent || api.root).add(ring); const bone = api.rig.bones[a]; if (bone) bone.attach(ring); return ring;
}
const METRE_JAMBE = { id: 'metre', label: 'Mètre ruban', repeat: true, ok: ['cheville', 'mollet', 'cuisse'], mesure: (c, z) => c[z], ring: legRing,
  faux: { genou: "On ne mesure pas au genou : cheville (point B, juste au-dessus des malléoles), mollet (point C, à l'endroit le plus large) et, pour un bas-cuisse, la cuisse.",
    jambes: "Choisissez un point de mesure précis : cheville, mollet ou cuisse.", ventre: "Les bas se choisissent sur les mesures de la jambe : cheville et mollet." } };
Object.assign(NEW, {
  bas_contention: {
    label: 'Bas de contention', femme: true, need: 'jambes', consigne: "Mesurez la jambe (cheville, mollet), choisissez la classe prescrite et la taille, puis enfilez les bas du pied à la cuisse, sans pli.",
    stage: STAND({ pos: [0.75, 0.75, 1.75], look: [0, 0.48, 0] }),
    zones: { jambes: { label: 'Jambes (enfiler)', at: (b) => b.W('RightLeg').lerp(b.W('RightFoot'), 0.5).add(b.fwd.clone().multiplyScalar(0.05)) },
      cheville: { label: 'Cheville (B)', at: (b) => legPt(b, 'cheville', 0.05) }, mollet: { label: 'Mollet (C)', at: (b) => legPt(b, 'mollet', 0.06) },
      genou: { label: 'Genou', at: (b) => legPt(b, 'genou', 0.06) }, cuisse: { label: 'Cuisse (G)', at: (b) => legPt(b, 'cuisse', 0.08) },
      ventre: { label: 'Ventre', at: (b) => b.W('Spine').add(b.fwd.clone().multiplyScalar(0.11)) } },
    pieces: [METRE_JAMBE, { id: 'bas', label: 'Bas de contention', wear: 'BasContention', ok: ['jambes'], requiert: ['cheville', 'mollet'], choix: CHOIX_BAS,
      requiertMsg: "Mesurez d'abord la cheville et le mollet : la taille se choisit sur ces mesures, prises le matin, jambes non gonflées.",
      ...PORTE_FAUX({ ventre: "Ce n'est pas une ceinture : les bas se mettent sur les jambes, du pied vers la cuisse, de préférence le matin au lever.", cheville: "Les bas s'enfilent sur toute la jambe : déposez-les sur « Jambes (enfiler) ».", mollet: "Les bas s'enfilent sur toute la jambe : déposez-les sur « Jambes (enfiler) ».", genou: "Les bas s'enfilent du pied jusqu'à la cuisse : déposez-les sur « Jambes (enfiler) ».", cuisse: "Les bas s'enfilent du pied jusqu'à la cuisse : déposez-les sur « Jambes (enfiler) »." }),
      after: () => ({ msg: 'Bas enfilés : talon bien en place, pas de pli ni de bourrelet en haut de cuisse.', geste: 'enfile les bas de contention (pied jusqu\'à la cuisse)' }) }],
  },
  ceinture_lombaire: {
    label: 'Ceinture lombaire', femme: true, need: 'buste', consigne: "Mesurez le tour de taille, choisissez la taille de la ceinture, puis placez-la au bon niveau.",
    stage: STAND({ pos: [0.55, 1.05, 1.35], look: [0, 0.95, 0] }),
    zones: { taille: { label: 'Bas du dos / taille', at: (b) => b.W('Spine').lerp(b.W('Hips'), 0.3).add(b.fwd.clone().multiplyScalar(0.11)) },
      poitrine: { label: 'Poitrine', at: (b) => b.W('Spine2').add(b.fwd.clone().multiplyScalar(0.12)) } },
    pieces: [METRE_TAILLE, { id: 'ceinture', label: 'Ceinture lombaire', wear: 'CeintureLombaire', ok: ['taille'], requiert: ['taille'], choix: choixTaille('ceinture', 'Choisir la taille de la ceinture'), requiertMsg: "Mesurez d'abord le tour de taille : la taille de la ceinture se choisit sur cette mesure.", ...PORTE_FAUX({ poitrine: "Trop haut : la ceinture lombaire se centre sur le bas du dos, entre les côtes et le bassin." }),
      after: () => ({ msg: 'Ceinture en place : centrée sur les lombaires, serrée sans gêner la respiration.', geste: 'pose la ceinture de soutien lombaire au niveau des lombaires' }) }],
  },
  corset: {
    label: "Corset d'immobilisation", femme: true, need: 'buste', consigne: "Mesurez le tour de taille, choisissez la taille du corset, puis mettez en place l'orthèse thoraco-lombaire d'immobilisation.",
    stage: STAND({ pos: [0.6, 1.1, 1.4], look: [0, 1.0, 0] }),
    zones: { tronc: { label: 'Tronc', at: (b) => b.W('Spine1').add(b.fwd.clone().multiplyScalar(0.12)) },
      cou: { label: 'Cou', at: (b) => b.W('Neck').add(b.fwd.clone().multiplyScalar(0.05)) } },
    pieces: [{ ...METRE_TAILLE, ok: ['tronc'], mesure: (c) => c.taille, faux: { cou: "Le tour de taille se mesure au-dessus des hanches, pas au cou." } }, { id: 'corset', label: 'Corset', wear: 'Corset', ok: ['tronc'], requiert: ['taille'], choix: choixTaille('corset', 'Choisir la taille du corset'), requiertMsg: "Mesurez d'abord le tour de taille : la taille du corset se choisit sur cette mesure.", ...PORTE_FAUX({ cou: "Ce n'est pas un collier cervical : le corset maintient le tronc, du bassin jusque sous la poitrine." }),
      after: () => ({ msg: "Corset en place : bord bas au-dessus du bassin, sangles serrées en position debout.", geste: 'met en place le corset d\'immobilisation thoraco-lombaire' }) }],
  },
  prothese_mammaire: {
    label: 'Prothèse mammaire externe', femme: true, need: 'poitrine', consigne: "Essayage après mastectomie : soutien-gorge adapté, puis prothèse du côté opéré.",
    stage: STAND({ pos: [0.3, 1.18, 1.05], look: [0, 1.12, 0] }),
    zones: { poitrine: { label: 'Poitrine', at: (b) => b.W('Spine2').add(b.fwd.clone().multiplyScalar(0.13)).add(b.up.clone().multiplyScalar(-0.04)) },
      sein_G: { label: 'Côté gauche', at: (b) => b.W('Spine2').add(b.fwd.clone().multiplyScalar(0.12)).add(b.side('Left').multiplyScalar(0.08)).add(b.up.clone().multiplyScalar(-0.03)) },
      sein_D: { label: 'Côté droit', at: (b) => b.W('Spine2').add(b.fwd.clone().multiplyScalar(0.12)).add(b.side('Right').multiplyScalar(0.08)).add(b.up.clone().multiplyScalar(-0.03)) } },
    pieces: [
      { id: 'soutien', label: 'Soutien-gorge post-mastectomie', wear: 'SoutienGorgeMastectomie', ok: ['poitrine', 'sein_G', 'sein_D'],
        after: () => ({ msg: 'Soutien-gorge à poches, sans armature, fermeture devant.', geste: 'fait essayer un soutien-gorge post-mastectomie' }) },
      { id: 'prothese', label: 'Prothèse mammaire', wear: (c) => 'ProtheseMammaire_' + (c.mast === 'droite' ? 'D' : 'G'), ok: ['sein_G'],
        faux: { sein_D: "Pas de ce côté : la prothèse remplace le sein retiré, du côté de la mastectomie.", sein_G: "Pas de ce côté : la prothèse remplace le sein retiré, du côté de la mastectomie.", poitrine: "La prothèse se glisse dans la poche du soutien-gorge, du côté opéré." },
        after: (c) => ({ msg: 'Prothèse en place dans la poche : symétrie vérifiée, bord bien couvert.', geste: `place la prothèse mammaire externe dans la poche du soutien-gorge, côté ${c.mast || 'gauche'}` }) },
    ],
  },
});
RESERVE.push(
  { id: 'bas_contention', nom: 'Bas de contention', famille: 'Contention', fichier: 'bas_produit.glb', proc: 'bas', pert: /contention|varice|insuffisance veineuse|phl[ée]bite|thrombose|lymph[oœ]d[eè]me|jambes lourdes|chevilles gonfl/i },
  { id: 'ceinture_lombaire', nom: 'Ceinture lombaire', famille: 'Orthèses', proc: 'ceinture', pert: /lombalgie|lumbago|lombaire|hernie discale|sciatique|mal de dos|mal au dos/i },
  { id: 'corset', nom: "Corset d'immobilisation", famille: 'Orthèses', proc: 'corset', pert: /tassement|fracture vert[ée]bral|ost[ée]oporose|corset|dorsalgie|scoliose/i },
  { id: 'prothese_mammaire', nom: 'Prothèse mammaire', famille: 'Orthèses', proc: 'prothese', pert: /mastectomie|cancer du sein|tumorectomie|prothèse mammaire|sein/i },
  { id: 'hygiene', nom: 'Solution hydroalcoolique et gants', famille: 'Hygiène', fichier: 'sha.glb', pert: /./ },
  { id: 'auscultation', nom: 'Stéthoscope', famille: 'Examen', fichier: 'stethoscope.glb', pert: /toux|essouffl|dyspnée|asthme|bpco|bronch|pneumo|respir|sifflement|poumon/i },
  { id: 'otoscope', nom: 'Otoscope', famille: 'Examen', fichier: 'otoscope.glb', pert: /oreille|otite|otalgie|tympan|bouchon|cérumen|audition|acouphène/i },
  { id: 'tire_lait', nom: 'Tire-lait', famille: 'Conseil', fichier: 'tire_lait.glb', pert: /allaite|allaitement|tire-lait|lait maternel|engorgement|crevasse|mamelon/i },
  { id: 'change_complet', nom: 'Culotte absorbante', famille: 'Conseil', fichier: 'change_complet.glb', pert: /incontinence|fuites urinaires|énurésie|pipi au lit|protection|couche/i },
  { id: 'poche_urine', nom: 'Poche à urine', famille: 'Hôpital', fichier: 'poche_urine.glb', pert: /sonde urinaire|sondage|poche à urine|rétention urinaire|prostate|vessie/i },
  { id: 'sonde_ng', nom: 'Sonde nasogastrique', famille: 'Hôpital', fichier: 'sonde_ng.glb', pert: /nasogastrique|nutrition entérale|sonde gastrique|gastrostomie|dénutrition|troubles de la déglutition/i },
  { id: 'oxygene', nom: 'Lunettes à oxygène', famille: 'Hôpital', fichier: 'lunettes_o2.glb', pert: /oxyg[èe]n|O2\b|bpco|insuffisance respiratoire|hypox|d[ée]saturation|lunettes nasales|concentrateur/i },
  { id: 'picc', nom: 'PICC', famille: 'Hôpital', fichier: 'picc.glb', pert: /picc|midline|chimioth[ée]rapie|nutrition parent[ée]rale|antibioth[ée]rapie (intraveineuse|IV|prolong)|voie veineuse centrale/i, pop: 'hospitalier' },
  { id: 'bracelet_id', nom: "Bracelet d'identification", famille: 'Hôpital', fichier: 'bracelet_id.glb', pert: /./, pop: 'hospitalier' },
);

/* enregistrement : chaque scène reçoit un modèle composé de plusieurs fichiers (multi) ; equip.js charge item.file, on gère ici les fichiers multiples */
for (const [id, it] of Object.entries(NEW)) {
  if (it.multi) {   // plusieurs fichiers : on les charge nous-mêmes dans prep (via un chargeur partagé), noms de nœuds = clés
    it.fileList = it.multi;
  }
  ITEMS[id] = it;
}
/* perfusion : le bracelet du fichier est une plaque rigide → même bracelet souple que l'identification, au poignet choisi */
{ const br = ITEMS.perfusion.pieces.find((p) => p.id === 'bracelet'); br.ephemere = 350; br.after = (ctx, api, Pl) => ({ geste: "pose le bracelet d'identification au poignet et vérifie l'identité", msg: 'Bracelet en place : faire énoncer nom, prénom et date de naissance.', extra: (() => { const g = braceletRing(api, Pl && Pl.zone === 'avantbras_G' ? 'Left' : 'Right'); api.scene.add(g); return g; })() }); }
export { NEW as SCENES_GESTES };

/* ---------- réactions de la patiente aux gestes (sensation, surprise, gêne) : [réplique, émotion, zone touchée] ---------- */
export const REACTIONS = {
  ok: {
    'vaccin.seringue': ["Aïe ! … Bon, c'était rapide.", 'douleur', 'epaule'],
    'trod_angine.abaisse': ['Aaah… ça donne envie de vomir.', 'degout'],
    'trod_angine.ecouvillon': ["Kof ! C'est vraiment désagréable…", 'degout', 'gorge'],
    'trod_naso.ecouvillon': ["Ouh ! Ça pique, j'en ai les larmes aux yeux.", 'douleur', 'front'],
    'thermometre.thermometre': ["C'est déjà fini ? Je n'ai rien senti.", 'surprise'],
    'glucometre.autopiqueur': ['Aïe, ça pique un peu.', 'douleur'], 'glucometre.lecteur': ['Alors, c\'est bon ?', 'doute'],
    'metre_ruban.metre_ruban': ["Ah, c'est froid !", 'surprise', 'ventre'],
    'pansement.antiseptique': ['Ça pique !', 'douleur', 'bras'],
    'tique.tire_tique': ["Elle est partie entière ? Je n'ai rien senti.", 'doute'],
    'injection_iv.catheter': ["Aïe ! C'est normal que ça fasse mal comme ça ?", 'douleur', 'bras'],
    'bas_contention.metre': ['Ah, ça chatouille !', 'joie'], 'ceinture_lombaire.metre': ["Ah, c'est froid !", 'surprise'], 'corset.metre': ["Ah, c'est froid !", 'surprise'],
    'chambre.chambre': ['Je respire normalement dedans, c\'est tout ?', 'doute'],
    'bas_contention.bas': ['Ça serre, mais c\'est supportable. Je dois les mettre tous les jours ?', 'doute', 'cuisse'],
    'ceinture_lombaire.ceinture': ['Ah, je me sens maintenue. Je peux la garder la nuit ?', 'doute', 'reins'],
    'corset.corset': ["C'est rigide… je ne vais plus pouvoir me pencher.", 'anxieux', 'ventre'],
    'auscultation.stethoscope': ["C'est froid ! Je respire fort par la bouche ?", 'surprise', 'poitrine'],
    'otoscope.otoscope': ["Ouh, ça chatouille… vous voyez quelque chose ?", 'doute'],
    'pansement.ciseaux': ["Attention avec les ciseaux…", 'anxieux'],
    'prothese_mammaire.prothese': ["C'est… étrange. Ça fait du bien de se revoir comme avant.", 'tristesse', 'poitrine'],
  },
  faux: {                                                    // par zone (puis par objet.zone si besoin)
    oeil: ["Hé ! Pas dans l'œil !", 'peur'], fesse: ['Dans la fesse ?! Je dois baisser mon pantalon ?', 'surprise'],
    'thermometre.bouche': ["Dans la bouche ? Je croyais qu'il était sans contact…", 'doute'], 'thermometre.aisselle': ["Sous le bras ? Il ne faut pas le viser sur le front ?", 'doute'],
    'auscultation.ventre': ["Sur le ventre ? Je croyais que c'était pour les poumons…", 'doute'], 'otoscope.nez': ['Dans le nez ? Mais c\'est l\'oreille qui me fait mal…', 'doute'],
    'trod_angine.nez': ["Dans le nez ? Mais c'est la gorge qui me fait mal…", 'doute'], 'trod_naso.bouche': ["Dans la bouche ? Pour la grippe, on m'avait fait le nez…", 'doute'],
    'ceinture_lombaire.poitrine': ["Si haut ? J'ai mal en bas du dos, pourtant.", 'doute'], 'corset.cou': ["Autour du cou ? C'est pour le dos, non ?", 'doute'],
    'prothese_mammaire.sein_D': ["Ce n'est pas de ce côté-là qu'on m'a opérée…", 'tristesse'], 'prothese_mammaire.sein_G': ["Ce n'est pas de ce côté-là qu'on m'a opérée…", 'tristesse'],
    ventre: ['Sur le ventre ?', 'surprise'], genou: ['Au genou ? Ce n\'est pas plutôt la cheville ?', 'doute'],
  },
  generique: [['Euh… là ?', 'doute'], ['Vous êtes sûr que c\'est là ?', 'doute'], ['Vous avez l\'habitude de faire ça ?', 'anxieux'], ['Je commence à m\'inquiéter… vous pouvez demander à un collègue ?', 'anxieux']],
  taille: {
    petit: { bas_contention: ["Aïe, ça serre beaucoup trop ! J'ai les orteils qui fourmillent.", 'douleur', 'cuisse'], defaut: ["Je n'arrive plus à respirer, c'est beaucoup trop serré !", 'douleur', 'ventre'] },
    grand: { bas_contention: ['Ils glissent déjà, ça fait des plis à la cheville.', 'doute', 'cuisse'], defaut: ['Elle remonte toute seule, elle ne me tient pas du tout.', 'doute', 'ventre'] },
    classe: ["Ce sont bien ceux de mon ordonnance ? Ma prescription disait autre chose, non ?", 'doute'],
    surmesure: ['Sur mesure ? Ça va coûter combien, et il faudra attendre ?', 'anxieux'],
  },
  sans_mesure: { bas_contention: ["Vous ne prenez pas mes mesures ? À ma voisine, on lui avait mesuré les jambes.", 'doute'], defaut: ['Vous ne mesurez pas mon tour de taille avant ?', 'doute'] },
  muets: ['reanimation'],                                    // patient inconscient : pas de réaction
};
export const _plaieF = plaieF;
