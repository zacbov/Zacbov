/* Instruments des gestes, dessinés en code (taille réelle, mètres). Axe principal le long de x sauf indication. */
import { THREE, V3 } from './kit3d.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.05, ...o });
const Verre = (o = {}) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, ...o });
const mesh = (g, m, p, r) => { const x = new THREE.Mesh(g, m); if (p) x.position.set(...p); if (r) x.rotation.set(...r); return x; };
const cylX = (r, l, m, x = 0, seg = 28) => { const c = mesh(new THREE.CylinderGeometry(r, r, l, seg), m); c.rotation.z = Math.PI / 2; c.position.x = x; return c; };
export function canevas(w, h, px, dessin) { const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const set = (...a) => { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); dessin(g, cv.width, cv.height, ...a); t.needsUpdate = true; }; set(); return { t, set, cv }; }
const plan = (w, h, tex, o = {}) => mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, ...o }));

/* ---------- mobilier ---------- */
export function comptoir(K, y = 0.92, z = 0.55) { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(1.6, 0.04, 0.5), M(0xb89a72, { roughness: 0.6 }), [0, y - 0.02, z])); g.add(mesh(new THREE.BoxGeometry(1.6, y - 0.04, 0.46), M(0xe9e2d4, { roughness: 0.8 }), [0, (y - 0.04) / 2, z + 0.02])); K.add(g); g.userData.y = y; g.userData.z = z; return g; }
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
export function aerosol(couleur = 0x5a8fc9) {
  const g = new THREE.Group(); const cart = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.06, 24), M(couleur, { metalness: 0.3 }), [0, 0.045, 0]); g.add(cart);
  g.add(mesh(new THREE.BoxGeometry(0.032, 0.06, 0.03), M(0xe9e6df), [0, 0.012, 0]));
  const emb = mesh(new THREE.BoxGeometry(0.026, 0.02, 0.03), M(0xe9e6df), [0, -0.012, 0.028]); g.add(emb);
  const cap = mesh(new THREE.BoxGeometry(0.028, 0.022, 0.012), M(0x8a8a8a), [0, -0.012, 0.048]); g.add(cap);
  Object.assign(g.userData, { cart, emb, cap, bouche: () => g.localToWorld(V3(0, -0.012, 0.044)) }); return g;
}
/* ---------- tensiomètre automatique et brassards ---------- */
export function tensiometre() {
  const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.11, 0.05, 0.13), M(0xf2f2ef), [0, 0.025, 0])); const ec = canevas(0.07, 0.05, 256, (c, w, h, s = '', d = '', p = '') => { c.fillStyle = '#b9c7b0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b231b'; c.textAlign = 'right'; c.font = `bold ${h * 0.34}px monospace`; c.fillText(s, w - 10, h * 0.38); c.font = `bold ${h * 0.28}px monospace`; c.fillText(d, w - 10, h * 0.7); c.font = `${h * 0.18}px monospace`; c.fillText(p ? '♥ ' + p : '', w - 10, h * 0.93); });
  const e = plan(0.07, 0.05, ec.t); e.rotation.x = -Math.PI / 2 + 0.35; e.position.set(0, 0.052, -0.01); g.add(e); g.userData.ecran = ec; return g;
}
export function brassard(largeur = 0.13, rayon = 0.05, couleur = 0x28527a) { const g = new THREE.Group(); const b = mesh(new THREE.CylinderGeometry(rayon, rayon, largeur, 32, 1, true), M(couleur, { side: THREE.DoubleSide, roughness: 0.8 })); g.add(b); const rep = mesh(new THREE.BoxGeometry(0.012, largeur * 0.6, 0.003), M(0xffffff), [0, 0, rayon + 0.001]); g.add(rep); g.userData.b = b; return g; }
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
