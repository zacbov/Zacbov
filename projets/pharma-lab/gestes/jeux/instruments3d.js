/* Instruments des gestes, dessinés en code (taille réelle, mètres). Axe principal le long de x sauf indication. */
import { THREE, V3 } from './kit3d.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* plastiques et métaux : vernis léger (reflets nets du studio), sauf matières mates (roughness ≥ 0,8 : bois, coton, carton) */
const M = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, metalness: 0.05, clearcoat: (o.roughness ?? 0.42) >= 0.8 ? 0 : 0.35, clearcoatRoughness: 0.25, ...o });
const Verre = (o = {}) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transmission: 0.0, transparent: true, opacity: 0.26, clearcoat: 1, clearcoatRoughness: 0.05, ior: 1.5, specularIntensity: 1, depthWrite: false, side: THREE.DoubleSide, ...o });
const mesh = (g, m, p, r) => { const x = new THREE.Mesh(g, m); if (p) x.position.set(...p); if (r) x.rotation.set(...r); return x; };
const cylX = (r, l, m, x = 0, seg = 28) => { const c = mesh(new THREE.CylinderGeometry(r, r, l, seg), m); c.rotation.z = Math.PI / 2; c.position.x = x; return c; };
export function canevas(w, h, px, dessin) { const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const set = (...a) => { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); dessin(g, cv.width, cv.height, ...a); t.needsUpdate = true; }; set(); return { t, set, cv }; }
const plan = (w, h, tex, o = {}) => mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, ...o }));

/* ---------- mobilier ---------- */
export function comptoir(K, y = 0.92, z = 0.55) { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(1.6, 0.04, 0.5), M(0xb89a72, { roughness: 0.6 }), [0, y - 0.02, z])); g.add(mesh(new THREE.BoxGeometry(1.6, y - 0.04, 0.46), M(0xe9e2d4, { roughness: 0.8 }), [0, (y - 0.04) / 2, z + 0.02])); K.add(g); g.userData.y = y; g.userData.z = z; return g; }
/* desserte de soins (inox, deux plateaux à rebord, roulettes) : plus discrète qu'une table ; y = dessus du plateau du haut */
export function desserte(K, { x = 0.45, z = 0.3, y = 0.8, l = 0.5, p = 0.36, rot = 0 } = {}) {
  const g = new THREE.Group(), inox = M(0xc8ced3, { metalness: 0.7, roughness: 0.32, clearcoat: 0 }), dessus = M(0xf3f4f2, { roughness: 0.5 }), noir = M(0x2a2a2a, { roughness: 0.7 });
  const tablette = (h) => { const t = new THREE.Group(); t.add(mesh(new THREE.BoxGeometry(l, 0.012, p), dessus, [0, h - 0.006, 0]));
    for (const [w, d, px, pz] of [[l, 0.006, 0, p / 2], [l, 0.006, 0, -p / 2], [0.006, p, l / 2, 0], [0.006, p, -l / 2, 0]]) t.add(mesh(new THREE.BoxGeometry(w + 0.006, 0.022, d + 0.006), inox, [px, h + 0.005, pz]));
    return t; };
  g.add(tablette(y), tablette(0.24));
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    g.add(mesh(new THREE.CylinderGeometry(0.009, 0.009, y - 0.05, 12), inox, [sx * (l / 2 - 0.01), (y + 0.05) / 2, sz * (p / 2 - 0.01)]));
    const r = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 18), noir, [sx * (l / 2 - 0.01), 0.024, sz * (p / 2 - 0.01)], [Math.PI / 2, 0, 0]); g.add(r);
    g.add(mesh(new THREE.BoxGeometry(0.02, 0.03, 0.02), inox, [sx * (l / 2 - 0.01), 0.05, sz * (p / 2 - 0.01)]));
  }
  const poignee = mesh(new THREE.TorusGeometry(0.1, 0.007, 8, 24, Math.PI), inox, [-l / 2 - 0.02, y + 0.02, 0], [0, Math.PI / 2, -Math.PI / 2]); poignee.scale.set(1, 0.35, 1); g.add(poignee);
  g.position.set(x, 0, z); g.rotation.y = rot; K.add(g); g.userData.y = y; g.userData.haut = y; return g;
}
/* fauteuil de prélèvement : assise, dossier, accoudoir gauche réglable en hauteur (coussin) — setH(h) */
export function fauteuilSoins(K, { z = -0.04 } = {}) {
  const g = new THREE.Group(), sk = M(0x3c6e8f, { roughness: 0.55, clearcoat: 0.15 }), inox = M(0xc8ced3, { metalness: 0.7, roughness: 0.3, clearcoat: 0 });
  const assise = mesh(new THREE.BoxGeometry(0.5, 0.07, 0.46), sk, [0, 0.47, z]); g.add(assise);
  const dos = mesh(new THREE.BoxGeometry(0.5, 0.58, 0.07), sk, [0, 0.8, z - 0.25], [-0.12, 0, 0]); g.add(dos);
  for (const [x, zz] of [[-0.22, 0.17], [0.22, 0.17], [-0.22, -0.2], [0.22, -0.2]]) g.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 12), inox, [x, 0.22, z + zz]));
  const bras = new THREE.Group(), poteau = mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 12), inox), coussin = mesh(new THREE.BoxGeometry(0.15, 0.06, 0.52), sk);
  bras.add(poteau, coussin); g.add(bras); bras.position.set(0.33, 0, z + 0.05);
  const pied = mesh(new THREE.BoxGeometry(0.09, 0.02, 0.09), inox, [0.33, 0.47, z + 0.05]); g.add(pied);
  g.userData.setH = (h) => { coussin.position.set(0, h - 0.03, 0.08); poteau.scale.y = h - 0.5; poteau.position.y = 0.5 + (h - 0.5) / 2; g.userData.h = h; };
  g.userData.setH(0.68); g.userData.coussin = coussin; K.add(g); return g;
}
export function plateau(K, p) { const g = mesh(new THREE.BoxGeometry(0.36, 0.008, 0.24), M(0xdfe6ea, { roughness: 0.4 }), p); K.add(g); return g; }
export function dasri(p) { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.09, 0.11, 0.07), M(0xf2c218), [0, 0.055, 0])); g.add(mesh(new THREE.BoxGeometry(0.095, 0.015, 0.075), M(0xe0a800), [0, 0.115, 0])); const e = canevas(0.07, 0.04, 200, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1b18'; c.font = 'bold 34px monospace'; c.textAlign = 'center'; c.fillText('DASRI', w / 2, h * 0.45); c.font = '22px monospace'; c.fillText('aiguilles', w / 2, h * 0.8); }); g.add(plan(0.07, 0.04, e.t, { }, ), ); g.children[2].position.set(0, 0.06, 0.0351); g.position.set(...p); return g; }
export function poubelle(p) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 28, 1, true), M(0x7d8790, { side: THREE.DoubleSide }), [0, 0.07, 0])); g.position.set(...p); return g; }

/* ---------- stylo d'insuline (aiguille vers −x) ---------- */
export function styloInsuline({ couleur = 0x6b4fa0, nom = 'Lantus', trouble = false } = {}) {
  const g = new THREE.Group(), L = 0.155;
  g.add(cylX(0.0085, L, M(0xe7e4dd), 0.01));
  g.add(cylX(0.0087, 0.05, M(couleur), 0.035));
  const lab = canevas(0.05, 0.012, 256, (c, w, h) => { c.fillStyle = '#fff'; c.font = `bold ${h * 0.7}px sans-serif`; c.textBaseline = 'middle'; c.fillText(nom, 6, h / 2); });
  const lp = plan(0.046, 0.011, lab.t); lp.position.set(0.035, 0, 0.0089); g.add(lp);
  const res = cylX(0.0062, 0.05, Verre({ opacity: 0.55 }), -0.04); g.add(res);
  const liq = cylX(0.0055, 0.048, M(trouble ? 0xf1ece2 : 0xe8f2f8, { transparent: true, opacity: trouble ? 0.95 : 0.55 }), -0.04); g.add(liq);
  const grains = new THREE.Group(); if (trouble) for (let i = 0; i < 26; i++) grains.add(mesh(new THREE.SphereGeometry(0.0009, 6, 4), M(0xffffff), [-0.06 + Math.random() * 0.012, -0.005 + Math.random() * 0.002, (Math.random() - 0.5) * 0.008])); g.add(grains);
  g.add(cylX(0.004, 0.008, M(0xcfd6da, { metalness: 0.6 }), -0.07));   // embase filetée
  const fen = canevas(0.014, 0.011, 128, (c, w, h, d = 0) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d1b18'; c.lineWidth = 6; c.strokeRect(0, 0, w, h); c.fillStyle = '#1d1b18'; c.font = `bold ${h * 0.62}px monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(d), w / 2, h / 2 + 2); });
  const fp = plan(0.014, 0.011, fen.t); fp.position.set(0.075, 0, 0.0089); g.add(fp);
  const mol = cylX(0.0095, 0.012, M(0x3c3f44, { roughness: 0.7 }), 0.093); g.add(mol);
  const bouton = cylX(0.006, 0.012, M(0x1d1b18), 0.105); g.add(bouton);
  const aig = new THREE.Group(); aig.add(cylX(0.0055, 0.01, M(0xdfe7ea, { transparent: true, opacity: 0.9 }), -0.079)); aig.add(cylX(0.00035, 0.006, M(0xc0c6ca, { metalness: 0.9, roughness: 0.2 }), -0.087)); aig.visible = false; g.add(aig);
  const goutte = mesh(new THREE.SphereGeometry(0.0016, 12, 8), M(0xbfe0f6, { transparent: true, opacity: 0.85 }), [-0.0905, 0, 0]); goutte.scale.setScalar(0.01); g.add(goutte);
  Object.assign(g.userData, { setDose: (d) => fen.set(d), bouton, mol, fen: fp, aig, liq, grains, goutte, res, pointe: () => g.localToWorld(V3(-0.09, 0, 0)) });
  return g;
}
/* ---------- stylo d'adrénaline (embout orange vers −x, capuchon bleu +x) ---------- */
export function styloAdre() {
  const g = new THREE.Group(); g.add(cylX(0.0095, 0.13, M(0xf4d23c))); const emb = cylX(0.0095, 0.022, M(0xef8a2c), -0.076); g.add(emb);
  const cap = cylX(0.0085, 0.022, M(0x2f6fb0), 0.076); g.add(cap);
  const lab = canevas(0.07, 0.014, 256, (c, w, h) => { c.fillStyle = '#1d1b18'; c.font = `bold ${h * 0.55}px sans-serif`; c.textBaseline = 'middle'; c.fillText('ADRÉNALINE 0,3 mg', 4, h / 2); });
  const lp = plan(0.07, 0.014, lab.t); lp.position.set(0, 0, 0.0097); g.add(lp);
  const aig = cylX(0.0004, 0.015, M(0xc0c6ca, { metalness: 0.9 }), -0.095); aig.visible = false; g.add(aig);
  Object.assign(g.userData, { emb, cap, aig }); return g;
}
/* ---------- aérosol doseur (cartouche vers +y, embout vers +z) ---------- */
export function aerosol(couleur = 0x5a8fc9, { nom = 'Ventoline', doses = 120 } = {}) {   /* aérosol doseur pressurisé : boîtier coudé (corps + embout ovale), cartouche alu étiquetée, compteur de doses, capuchon */
  const g = new THREE.Group(), plast = M(couleur, { roughness: 0.35 }), alu = M(0xd4d8dc, { metalness: 0.85, roughness: 0.28, clearcoat: 0 }), gris = M(0x6d737a, { roughness: 0.5 });
  /* corps : tube ovale vertical arrondi (lathe aplati) */
  const pr = [V3(0, -0.035, 0), V3(0.012, -0.035, 0), V3(0.0145, -0.031, 0), V3(0.015, -0.02, 0), V3(0.0152, 0.02, 0), V3(0.0148, 0.026, 0), V3(0.0135, 0.027, 0), V3(0.0118, 0.027, 0)].map((v) => new THREE.Vector2(v.x, v.y));
  const corps = mesh(new THREE.LatheGeometry(pr, 40), plast); corps.scale.set(1, 1, 0.82); g.add(corps);
  /* embout : tube ovale incliné vers l'avant (+z), ouverture sombre */
  const em = new THREE.Group(); em.position.set(0, -0.022, 0.012); em.rotation.x = Math.PI / 2 - 0.18; g.add(em);
  const emb = mesh(new THREE.CylinderGeometry(0.0125, 0.0135, 0.03, 36, 1, true), M(couleur, { roughness: 0.35, side: THREE.DoubleSide }), [0, 0.015, 0]); emb.scale.set(1.25, 1, 0.78); em.add(emb);
  const trou = mesh(new THREE.CircleGeometry(0.0115, 32), M(0x1c1c1c, { roughness: 0.9 }), [0, 0.029, 0], [-Math.PI / 2, 0, 0]); trou.scale.set(1.2, 0.74, 1); em.add(trou);
  const gicleur = mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.006, 12), gris, [0, -0.004, 0]); em.add(gicleur);
  /* cartouche : cylindre alu, collet serti, étiquette */
  const cart = new THREE.Group(); cart.position.y = 0.045; g.add(cart);
  const lab = canevas(0.07, 0.035, 256, (c, w, h) => { c.fillStyle = '#eef1f3'; c.fillRect(0, 0, w, h); c.fillStyle = '#' + new THREE.Color(couleur).getHexString(); c.fillRect(0, 0, w, h * 0.28); c.fillStyle = '#1d1b18'; c.font = `bold ${h * 0.22}px sans-serif`; c.fillText(nom, 6, h * 0.55); c.font = `${h * 0.13}px sans-serif`; c.fillText(`${doses} doses · usage inhalé`, 6, h * 0.78); });
  const cyl = mesh(new THREE.CylinderGeometry(0.0112, 0.0112, 0.052, 32), M(0xffffff, { map: lab.t, metalness: 0.4, roughness: 0.35 }), [0, 0.004, 0]); cart.add(cyl);
  cart.add(mesh(new THREE.SphereGeometry(0.0112, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), alu, [0, 0.03, 0]));
  cart.add(mesh(new THREE.CylinderGeometry(0.0118, 0.0118, 0.006, 32), alu, [0, -0.022, 0]));
  /* compteur de doses (fenêtre) */
  const cpt = canevas(0.012, 0.008, 64, (c, w, h, n = doses) => { c.fillStyle = '#f7f7f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1b18'; c.font = `bold ${h * 0.7}px monospace`; c.textAlign = 'center'; c.fillText(String(n), w / 2, h * 0.78); });
  const fen = plan(0.012, 0.008, cpt.t); fen.position.set(0, -0.008, -0.0126); fen.rotation.y = Math.PI; g.add(fen);
  /* capuchon de l'embout */
  const cap = new THREE.Group(); cap.position.copy(em.position); cap.rotation.copy(em.rotation); g.add(cap);
  const cc = mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.016, 36), M(0x8a8f96, { roughness: 0.45 }), [0, 0.026, 0]); cc.scale.set(1.25, 1, 0.8); cap.add(cc);
  Object.assign(g.userData, { cart, emb, cap, compteur: cpt, bouche: () => g.localToWorld(V3(0, -0.022 + 0.028 * Math.sin(0.18), 0.012 + 0.028 * Math.cos(0.18))) }); return g;
}
/* ---------- tensiomètre automatique et brassards ---------- */
export function tensiometre() {   /* tensiomètre automatique de bras : boîtier arrondi, façade inclinée, écran SYS/DIA/PUL, boutons, prise du tuyau */
  const g = new THREE.Group(), blanc = M(0xf4f4f1, { roughness: 0.35 }), gris = M(0x9aa3ab, { roughness: 0.4 });
  const corps = mesh(new RoundedBoxGeometry(0.12, 0.05, 0.14, 4, 0.012), blanc, [0, 0.025, 0]); g.add(corps);
  const face = mesh(new RoundedBoxGeometry(0.104, 0.012, 0.1, 3, 0.005), M(0xdfe3e6, { roughness: 0.3 }), [0, 0.05, -0.005], [-0.22, 0, 0]); g.add(face);   /* façade relevée vers l'arrière : lisible de face (+z) */
  const ec = canevas(0.07, 0.05, 256, (c, w, h, s = '', d = '', p = '') => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c9d6c0'); gr.addColorStop(1, '#aebca5'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3d4a3a'; c.font = `${h * 0.1}px monospace`; c.textAlign = 'left'; c.fillText('SYS', 8, h * 0.2); c.fillText('DIA', 8, h * 0.55); c.fillText('PUL', 8, h * 0.86); c.fillText('mmHg', 8, h * 0.32);
    c.fillStyle = '#1b231b'; c.textAlign = 'right'; c.font = `bold ${h * 0.34}px monospace`; c.fillText(s, w - 10, h * 0.38); c.font = `bold ${h * 0.28}px monospace`; c.fillText(d, w - 10, h * 0.7); c.font = `${h * 0.18}px monospace`; c.fillText(p ? '♥ ' + p : '', w - 10, h * 0.93); });
  const e = plan(0.07, 0.05, ec.t); e.rotation.x = -Math.PI / 2; e.position.set(-0.008, 0.0062, -0.012); face.add(e);   /* sur la façade inclinée */
  const bouton = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.004, 24), M(0x2f6fb0, { roughness: 0.3 }), [0.036, 0.007, -0.012]); face.add(bouton);
  const marque = canevas(0.05, 0.012, 200, (c, w, h) => { c.fillStyle = '#5b6670'; c.font = `bold ${h * 0.55}px sans-serif`; c.fillText('START', w * 0.66, h * 0.75); c.font = `${h * 0.5}px sans-serif`; c.fillText('BP 300', 2, h * 0.75); });
  const mq = plan(0.05, 0.012, marque.t); mq.rotation.x = -Math.PI / 2; mq.position.set(0.01, 0.0062, 0.035); face.add(mq);
  const prise = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 12), gris, [-0.066, 0.024, 0], [0, 0, Math.PI / 2]); g.add(prise);
  g.userData.ecran = ec; g.userData.prise = prise; g.userData.bouton = bouton; return g;
}
export function brassard(largeur = 0.13, rayon = 0.05, couleur = 0x28527a) {   /* brassard épais (tour de lathe arrondi), bande auto-agrippante, repère « artère », sortie du tuyau */
  const g = new THREE.Group(), e = 0.007, h = largeur / 2, pr = [];
  for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + k / 6 * Math.PI; pr.push(new THREE.Vector2(rayon + e / 2 + Math.cos(a) * e / 2 * -1 + e / 2, -h + 0.004 + Math.sin(a) * 0.004)); }
  pr.length = 0; pr.push(new THREE.Vector2(rayon, -h + 0.003), new THREE.Vector2(rayon + 0.002, -h), new THREE.Vector2(rayon + e - 0.002, -h), new THREE.Vector2(rayon + e, -h + 0.003), new THREE.Vector2(rayon + e, h - 0.003), new THREE.Vector2(rayon + e - 0.002, h), new THREE.Vector2(rayon + 0.002, h), new THREE.Vector2(rayon, h - 0.003));
  const tissu = canevas(0.3, largeur, 256, (c, w, hh) => { c.fillStyle = '#' + new THREE.Color(couleur).getHexString(); c.fillRect(0, 0, w, hh); c.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 0; y < hh; y += 3) c.fillRect(0, y, w, 1); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, w, hh * 0.06); c.fillRect(0, hh * 0.94, w, hh * 0.06); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(w * 0.08, hh * 0.15, w * 0.3, hh * 0.7); });
  tissu.t.wrapS = THREE.RepeatWrapping;
  const b = mesh(new THREE.LatheGeometry(pr, 40), M(0xffffff, { map: tissu.t, roughness: 0.85, side: THREE.DoubleSide })); g.add(b);
  const rep = mesh(new THREE.BoxGeometry(0.012, largeur * 0.55, 0.0015), M(0xffffff, { roughness: 0.6 }), [0, 0, rayon + e + 0.0008]); g.add(rep);
  const embout = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.018, 12), M(0x9aa3ab, { metalness: 0.4 }), [0, h + 0.006, rayon + e]); g.add(embout);
  g.userData.b = b; g.userData.e = e; g.userData.embout = embout; return g;
}
/* ---------- TROD : gorge, écouvillon, tube, flacons, bandelette ---------- */
export function gorge() {
  const g = new THREE.Group(), chair = M(0x9c3b3b, { roughness: 0.55, side: THREE.BackSide });
  const cav = mesh(new THREE.SphereGeometry(0.05, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), chair); cav.rotation.x = -Math.PI / 2; cav.scale.set(1, 1, 0.8); g.add(cav);
  const fond = mesh(new THREE.CircleGeometry(0.03, 32), M(0xa94844), [0, 0.003, -0.039]); g.add(fond);
  const amy = (x) => { const a = mesh(new THREE.SphereGeometry(0.011, 20, 16), M(0xd06a5e, { roughness: 0.6 }), [x, 0.002, -0.028]); a.scale.set(0.8, 1.25, 0.8); return a; };
  const G = amy(-0.026), D = amy(0.026); g.add(G, D);
  const lu = mesh(new THREE.ConeGeometry(0.004, 0.016, 12), M(0xc0605a), [0, 0.022, -0.03]); lu.rotation.x = Math.PI; g.add(lu);
  const langue = mesh(new THREE.SphereGeometry(0.038, 28, 16), M(0xd07a7a, { roughness: 0.5 }), [0, -0.035, 0.002]); langue.scale.set(1, 0.38, 1.15); g.add(langue);
  const ab = mesh(new THREE.BoxGeometry(0.018, 0.0018, 0.11), M(0xdcc191, { roughness: 0.9 }), [0, -0.019, 0.03]); g.add(ab);
  const dents = new THREE.Group(); for (let i = -5; i <= 5; i++) { const a = i * 0.13; dents.add(mesh(new THREE.BoxGeometry(0.006, 0.008, 0.005), M(0xf5f1e6), [Math.sin(a) * 0.045, 0.032, Math.cos(a) * 0.045 - 0.006])); dents.add(mesh(new THREE.BoxGeometry(0.006, 0.007, 0.005), M(0xf5f1e6), [Math.sin(a) * 0.043, -0.03, Math.cos(a) * 0.043 - 0.006])); } g.add(dents);
  const levres = mesh(new THREE.TorusGeometry(0.05, 0.009, 12, 40), M(0xc77a72)); levres.scale.set(1, 0.78, 1); levres.position.z = 0.04; g.add(levres);
  Object.assign(g.userData, { G, D, lu, langue }); return g;
}
/* Intérieur de la bouche à placer derrière les dents du patient (repère : centre de l'ouverture au plan des lèvres, −z vers la gorge).
   B = mesure de P.bouche(). Palais, langue abaissée, piliers, luette, amygdales, paroi du pharynx ; muqueuse humide (vernis). */
export function cavite(B, { exsudat = false, rouge = true } = {}) {
  const g = new THREE.Group(); g.userData.ombre = false;
  const W = Math.max(0.026, B.largeur * 0.95), H = Math.max(0.022, B.hauteur * 0.62), zc = -(B.zLevres - B.zCoupe);
  const muq = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.18, ...o });
  /* voûte et joues : demi-ellipsoïde ouvert vers l'avant */
  const voute = mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), muq(0xb4545c, { side: THREE.BackSide }), [0, 0, zc]); voute.rotation.x = -Math.PI / 2; voute.scale.set(W, 0.075, H); g.add(voute);
  /* raphé du palais */
  const raphe = mesh(new THREE.BoxGeometry(0.0012, 0.0006, 0.03), muq(0xd07c82), [0, H * 0.93, zc - 0.022]); raphe.rotation.x = 0.35; g.add(raphe);
  /* langue abaissée */
  const yL = -H * 0.42, langue = mesh(new THREE.SphereGeometry(1, 40, 20), muq(0xd47b7f, { roughness: 0.55, clearcoat: 0.5 }), [0, yL - 0.011, zc - 0.03]); langue.scale.set(W * 0.86, 0.012, 0.05); g.add(langue);
  const sillon = mesh(new THREE.BoxGeometry(0.0014, 0.0008, 0.05), muq(0xb8606a), [0, yL + 0.0003, zc - 0.03]); g.add(sillon);
  /* paroi postérieure du pharynx et entrée de la gorge */
  const zP = zc - 0.062, paroi = mesh(new THREE.CircleGeometry(1, 40), muq(rouge ? 0xa8353f : 0xb4525a), [0, -0.002, zP]); paroi.scale.set(W * 0.62, H * 0.95, 1); g.add(paroi);
  for (let i = 0; i < 14; i++) { const f = mesh(new THREE.SphereGeometry(0.0008 + Math.random() * 0.0005, 10, 6), muq(rouge ? 0xb63e48 : 0xbc6066, { clearcoat: 0.4 }), [(Math.random() - 0.5) * W * 0.9, (Math.random() - 0.3) * H * 0.9, zP + 0.0002]); f.scale.z = 0.22; g.add(f); }
  const trou = mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x1e0507 }), [0, yL - 0.003, zP + 0.001]); trou.scale.set(W * 0.34, 0.0045, 1); g.add(trou);
  /* piliers antérieurs (arcade) et voile */
  const zA = zc - 0.044, rA = W * 0.62, arc = mesh(new THREE.TorusGeometry(1, 0.085, 10, 48, Math.PI), muq(rouge ? 0xb84650 : 0xc0646a, { roughness: 0.45, clearcoat: 0.5 }), [0, yL - 0.002, zA]); arc.scale.set(rA, H * 1.2, rA * 2.2); g.add(arc);
  /* luette */
  const yLu = yL + H * 1.2 - 0.013, lu = new THREE.Group(); lu.position.set(0, yLu, zA - 0.006); const tige = mesh(new THREE.SphereGeometry(1, 20, 14), muq(rouge ? 0xbc4a54 : 0xc4646a, { roughness: 0.45 })); tige.scale.set(0.0019, 0.0062, 0.0017); { const pp = tige.geometry.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); const k = 0.75 + 0.35 * (1 - y) / 2; pp.setX(i, pp.getX(i) * k); pp.setZ(i, pp.getZ(i) * k); } tige.geometry.computeVertexNormals(); } lu.add(tige); g.add(lu);
  /* amygdales (loges entre piliers) */
  const amy = (s) => { const a = new THREE.Group(); a.position.set(s * rA * 0.78, yL + H * 0.42, zA - 0.009);
    const geo = new THREE.SphereGeometry(1, 40, 28), pp = geo.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), k = 1 + 0.05 * Math.sin(x * 9 + y * 5) * Math.cos(y * 11 - z * 7) + 0.03 * Math.sin(z * 17 + x * 13); pp.setXYZ(i, x * k, y * k, z * k); } geo.computeVertexNormals();
    const m = mesh(geo, muq(rouge ? 0xbd3540 : 0xc8676c, { roughness: 0.5, clearcoat: 0.55 })); m.scale.set(0.0068, 0.0095, 0.0062); a.add(m);
    for (let i = 0; i < 4; i++) { const c = mesh(new THREE.SphereGeometry(0.0009, 8, 6), muq(0x8d1f28), [(Math.random() - 0.5) * 0.008, (Math.random() - 0.5) * 0.012, 0.0057]); c.scale.z = 0.4; a.add(c); }
    if (exsudat) for (let i = 0; i < 8; i++) { const t = Math.random() * Math.PI * 2, f = Math.sqrt(Math.random()) * 0.8, d = mesh(new THREE.SphereGeometry(0.001 + Math.random() * 0.0008, 12, 8), muq(0xeadfbf, { roughness: 0.75, clearcoat: 0.1 }), [Math.cos(t) * 0.0055 * f, Math.sin(t) * 0.008 * f, 0.0054 * Math.sqrt(1 - f * f * 0.6)]); d.scale.set(1.5, 0.9, 0.22); d.rotation.z = Math.random() * 3; d.lookAt(d.position.clone().multiply(V3(1 / 0.0068 ** 2, 1 / 0.0095 ** 2, 1 / 0.0062 ** 2)).add(d.position)); a.add(d); }
    a.userData.r = V3(0.0068, 0.0095, 0.0062); g.add(a); return a; };
  const G = amy(1), D = amy(-1);   /* G = amygdale gauche du patient (à droite à l'écran) */
  /* abaisse-langue en bois, sorti de la bouche */
  const ab = mesh(new THREE.BoxGeometry(0.018, 0.0018, 0.15), M(0xdcc191, { roughness: 0.85 }), [0, yL + 0.0012, zc - 0.035 + 0.075]); ab.rotation.x = -0.08; g.add(ab);
  Object.assign(g.userData, { G, D, lu, langue, yLangue: yL, W, H, zA, zP, ab });
  return g;
}
export function ecouvillon() { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.15, 10), M(0xf4f4f0), [0, 0.075, 0])); const b = mesh(new THREE.SphereGeometry(0.003, 12, 10), M(0xffffff, { roughness: 0.95 }), [0, 0.001, 0]); b.scale.set(1, 2.2, 1); g.add(b); g.userData.bout = b; return g; }
export function tube(liqCouleur = 0xe9d98a) { const g = new THREE.Group(); const pts = [V3(0.004, 0, 0), V3(0.0075, 0.006, 0), V3(0.0075, 0.08, 0)].map((v) => new THREE.Vector2(v.x, v.y)); g.add(mesh(new THREE.LatheGeometry(pts, 28), Verre({ opacity: 0.3 }))); const l = mesh(new THREE.CylinderGeometry(0.007, 0.0045, 0.012, 20), M(liqCouleur, { transparent: true, opacity: 0.8 }), [0, 0.008, 0]); l.scale.y = 0.001; g.add(l); g.userData.liq = l; return g; }
export function flaconGouttes(lettre, couleur) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 20), M(couleur), [0, 0.025, 0])); g.add(mesh(new THREE.ConeGeometry(0.006, 0.02, 16), M(0xf5f5f5), [0, 0.06, 0])); const e = canevas(0.02, 0.02, 64, (c, w, h) => { c.fillStyle = '#fff'; c.font = `bold ${h * 0.8}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lettre, w / 2, h / 2 + 2); }); const p = plan(0.018, 0.018, e.t); p.position.set(0, 0.026, 0.0121); g.add(p); return g; }
export function bandelette() { const g = new THREE.Group(); const c = canevas(0.008, 0.07, 64, (x, w, h, C = 0, T = 0) => { x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a6f60'; x.font = `${w * 0.5}px monospace`; x.fillText('C', 2, h * 0.36); x.fillText('T', 2, h * 0.56);
    x.fillStyle = `rgba(176,48,106,${C})`; x.fillRect(w * 0.55, h * 0.33, w * 0.4, h * 0.018); x.fillStyle = `rgba(176,48,106,${T})`; x.fillRect(w * 0.55, h * 0.53, w * 0.4, h * 0.018); x.fillStyle = '#4a6b94'; x.fillRect(0, h * 0.86, w, h * 0.14); });
  g.add(mesh(new THREE.BoxGeometry(0.008, 0.07, 0.0008), M(0xfbfbf8))); const p = plan(0.008, 0.07, c.t); p.position.z = 0.0005; g.add(p); g.userData.set = c.set; return g; }
/* ---------- flacon de suspension buvable (60 mL) ---------- */
export function flaconBuvable() {
  const g = new THREE.Group(), R = 0.024, H = 0.085;
  const prof = [[0, 0], [R, 0], [R, H * 0.78], [R * 0.52, H * 0.9], [R * 0.45, H]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(prof, 40), Verre({ color: 0xffe2b0, opacity: 0.32 })));
  const poudre = mesh(new THREE.CylinderGeometry(R * 0.96, R * 0.96, 0.02, 32), M(0xfbf6ea, { roughness: 0.95 }), [0, 0.01, 0]); g.add(poudre);
  const eau = mesh(new THREE.CylinderGeometry(R * 0.95, R * 0.95, 1, 32), M(0xf3d89a, { transparent: true, opacity: 0.85 }), [0, 0, 0]); eau.scale.y = 0.0001; g.add(eau);
  const mousse = mesh(new THREE.CylinderGeometry(R * 0.95, R * 0.95, 1, 32), M(0xfffdf6, { roughness: 1 })); mousse.scale.y = 0.0001; g.add(mousse);
  const trait = mesh(new THREE.TorusGeometry(R * 1.01, 0.0005, 6, 48), M(0xb03a2e), [0, 0.062, 0]); trait.rotation.x = Math.PI / 2; g.add(trait);
  const lab = canevas(0.045, 0.03, 256, (c, w, h, date = '') => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f5f9e'; c.fillRect(0, 0, w, h * 0.2); c.fillStyle = '#1d1b18'; c.font = `bold ${h * 0.17}px sans-serif`; c.fillText('AMOXICILLINE', 8, h * 0.42); c.font = `${h * 0.15}px sans-serif`; c.fillText('250 mg/5 mL — 60 mL', 8, h * 0.62); c.fillStyle = '#2f6f5e'; c.fillText(date, 8, h * 0.85); });
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.005, R * 1.005, 0.03, 40, 1, true, -0.9, 1.8), new THREE.MeshBasicMaterial({ map: lab.t, toneMapped: false })); lb.position.y = 0.035; g.add(lb);
  const bouchon = mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.55, 0.016, 28), M(0xeae6dd), [0, H + 0.008, 0]); g.add(bouchon);
  const op = mesh(new THREE.TorusGeometry(R * 0.5, 0.0012, 6, 30), M(0xc9a24a), [0, H + 0.0005, 0]); op.rotation.x = Math.PI / 2; g.add(op);
  const yDe = (mL) => 0.02 + (mL - 13) / 47 * 0.042;   // 13 mL de poudre au fond, trait à 60 mL (y 0,062)
  const niveau = (mL, foam = 0) => { const y = Math.max(0.0001, yDe(mL)); eau.scale.y = y; eau.position.y = y / 2; poudre.visible = mL < 24; mousse.scale.y = Math.max(0.0001, foam); mousse.position.y = y + foam / 2; };
  Object.assign(g.userData, { niveau, yDe, op, bouchon, etiquette: lab.set }); return g;
}
/* carafe d'eau en verre (lathe), anse, bec verseur vers −x ; eau dont le niveau suit le volume ; userData.bec = point de versement */
export function carafe({ h = 0.16, r = 0.042 } = {}) {
  const g = new THREE.Group(), pr = [[0, 0.002], [r * 0.82, 0], [r * 0.9, 0.006], [r, h * 0.35], [r * 0.93, h * 0.75], [r * 0.82, h * 0.92], [r * 0.9, h]].map(([x, y]) => new THREE.Vector2(x, y));
  const verre = mesh(new THREE.LatheGeometry(pr, 48), Verre({ opacity: 0.22 })); g.add(verre);
  const fond = mesh(new THREE.CircleGeometry(r * 0.82, 40), Verre({ opacity: 0.35 }), [0, 0.003, 0], [-Math.PI / 2, 0, 0]); g.add(fond);
  const anse = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(r * 0.95, h * 0.82, 0), V3(r * 1.7, h * 0.78, 0), V3(r * 1.75, h * 0.45, 0), V3(r * 1.0, h * 0.28, 0)]), 24, 0.005, 10), Verre({ opacity: 0.35 })); g.add(anse);
  const bec = new THREE.Group(); bec.position.set(-r * 1.02, h, 0); g.add(bec);
  const eauM = new THREE.MeshPhysicalMaterial({ color: 0xcfe8f7, roughness: 0.05, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: 1 });
  const eau = mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.8, 1, 40), eauM); g.add(eau);
  const surf = mesh(new THREE.CircleGeometry(r * 0.9, 40), new THREE.MeshPhysicalMaterial({ color: 0xe6f4fc, roughness: 0.02, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false }), [0, 0, 0], [-Math.PI / 2, 0, 0]); g.add(surf);
  const setEau = (k) => { const y = Math.max(0.004, k * h * 0.72); eau.scale.y = y; eau.position.y = y / 2 + 0.003; surf.position.y = y + 0.003; surf.visible = k > 0.02; };
  setEau(0.75); Object.assign(g.userData, { bec, setEau, h }); return g;
}
export function cuillereMesure() { const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.022, 24, 1, true), M(0xffffff, { side: THREE.DoubleSide, transparent: true, opacity: 0.9 }), [0, 0.011, 0]); g.add(c); g.add(mesh(new THREE.BoxGeometry(0.07, 0.003, 0.012), M(0xffffff), [0.045, 0.022, 0])); const t = mesh(new THREE.TorusGeometry(0.0128, 0.0004, 6, 30), M(0x2f5f9e), [0, 0.013, 0]); t.rotation.x = Math.PI / 2; g.add(t); return g; }
/* ---------- seringue graduée (embout vers −x) ---------- */
export function seringue({ cap = 10, vol = 5, bulle = false, patient = 'DURAND Lucie' } = {}) {
  const g = new THREE.Group(), L = { 1: 0.06, 5: 0.06, 10: 0.07, 20: 0.08 }[cap], R = { 1: 0.0035, 5: 0.0065, 10: 0.0085, 20: 0.011 }[cap];
  const pas = { 1: 0.01, 5: 0.2, 10: 0.2, 20: 1 }[cap], maj = { 1: 0.1, 5: 1, 10: 1, 20: 5 }[cap], lab = { 1: 0.1, 5: 1, 10: 2, 20: 5 }[cap];
  g.add(cylX(R, L, Verre({ opacity: 0.22 }), L / 2));
  g.add(mesh(new THREE.ConeGeometry(R * 0.5, 0.01, 16), Verre({ opacity: 0.5 }), [-0.005, 0, 0], [0, 0, Math.PI / 2]));
  const x = (v) => (v / cap) * L;
  const liq = cylX(R * 0.94, 1, M(0xf6e7a8, { transparent: true, opacity: 0.75 })); liq.scale.y = Math.max(0.0001, x(vol)); liq.position.x = x(vol) / 2; g.add(liq);
  const joint = cylX(R * 0.97, 0.004, M(0x1d1b18), x(vol) + 0.002); g.add(joint);
  g.add(cylX(R * 0.35, L + 0.02 - x(vol), M(0xe9e6df), x(vol) + 0.004 + (L + 0.02 - x(vol)) / 2));
  g.add(mesh(new THREE.CylinderGeometry(R * 1.4, R * 1.4, 0.003, 24), M(0xe9e6df), [L + 0.025, 0, 0], [0, 0, Math.PI / 2]));
  if (bulle) { const b = mesh(new THREE.SphereGeometry(R * 0.45, 16, 12), M(0xffffff, { transparent: true, opacity: 0.85, roughness: 0.1 }), [x(vol) * 0.5, R * 0.5, 0]); g.add(b); }
  const gr = canevas(L, R * 1.2, 1024, (c, w, h) => { c.strokeStyle = '#1d1b18'; c.fillStyle = '#1d1b18'; c.font = `${h * 0.3}px monospace`; c.textAlign = 'center';
    for (let v = 0; v <= cap + 1e-9; v += pas) { const X = v / cap * w, mj = Math.abs(v / maj - Math.round(v / maj)) < 1e-6; c.lineWidth = mj ? 2.4 : 1.2; c.beginPath(); c.moveTo(X, h); c.lineTo(X, h - (mj ? h * 0.5 : h * 0.28)); c.stroke();
      if (Math.abs(v / lab - Math.round(v / lab)) < 1e-6) c.fillText(cap === 1 ? v.toFixed(1) : String(Math.round(v)), Math.min(w - 12, Math.max(12, X)), h * 0.32); } });
  const gp = plan(L, R * 1.2, gr.t); gp.position.set(L / 2, R * 0.35, R + 0.0003); g.add(gp);
  const et = canevas(0.05, 0.016, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c2410c'; c.lineWidth = 6; c.strokeRect(0, 0, w, h); c.fillStyle = '#1d1b18'; c.font = `bold ${h * 0.3}px sans-serif`; c.fillText(patient, 8, h * 0.42); c.font = `${h * 0.25}px sans-serif`; c.fillText('Produit X — IV', 8, h * 0.8); });
  const ep = plan(0.05, 0.016, et.t); ep.position.set(L / 2, -R * 1.6 - 0.011, R + 0.002); g.add(ep);
  return g;
}
