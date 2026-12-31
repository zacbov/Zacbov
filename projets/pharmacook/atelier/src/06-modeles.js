/* =======================================================================
   MODÈLES — tout est construit ici à partir de formes simples, fusionnées
   en un seul maillage par objet (couleurs portées par les sommets).
   ======================================================================= */
const COUL = {
  encre: '#16224A', blanc: '#FFFFFF', porcelaine: '#F4F8FF', faience: '#1F5BD8', rouge: '#F0442E', vert: '#12A150',
  jaune: '#FFC42E', bois: '#D9A15B', boisFonce: '#A8703A', acier: '#AFC0D6', acierFonce: '#6F83A3', ambre: '#B8641E', liege: '#D8A765'
};
const matiere = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
const matiereBrillante = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05 });
const verre = new THREE.MeshStandardMaterial({ color: 0xbfe2ff, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false });
const cerne = new THREE.MeshBasicMaterial({ color: COUL.encre, side: THREE.BackSide });   // contour sombre du verre

class Forme {
  constructor() { this.l = []; }
  add(geo, couleur, x, y, z, rx, ry, rz, sx, sy, sz) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || sx || 1, sz || sx || 1));
    g.applyMatrix4(m);
    const c = new THREE.Color(couleur), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.l.push(g);
    return this;
  }
  boite(l, h, p, c, x, y, z, r, rx, ry, rz) {
    const k = Math.min(r === undefined ? 0.05 : r, l / 2.01, h / 2.01, p / 2.01);
    return this.add(k > 0.004 ? new THREE.RoundedBoxGeometry(l, h, p, 2, k) : new THREE.BoxGeometry(l, h, p), c, x, y, z, rx, ry, rz);
  }
  cyl(r1, r2, h, c, x, y, z, rx, ry, rz, seg) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg || 20), c, x, y, z, rx, ry, rz); }
  boule(r, c, x, y, z, sx, sy, sz, rx, ry, rz) { return this.add(new THREE.SphereGeometry(r, 18, 13), c, x, y, z, rx, ry, rz, sx || 1, sy || 1, sz || 1); }
  tore(r, e, c, x, y, z, rx, ry, rz, arc) { return this.add(new THREE.TorusGeometry(r, e, 9, 24, arc || Math.PI * 2), c, x, y, z, rx, ry, rz); }
  capsule(r, h, c, x, y, z, rx, ry, rz) { return this.add(new THREE.CapsuleGeometry(r, h, 5, 14), c, x, y, z, rx, ry, rz); }
  tour(points, c, x, y, z) { return this.add(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p[0], p[1])), 26), c, x, y, z); }
  /* Assombrit le bas : une ombre de contact bon marché */
  ancrer(y0, y1, k) {
    this.l.forEach(g => { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const t = borne((p.getY(i) - y0) / (y1 - y0), 0, 1), f = k + (1 - k) * t; c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f); } });
    return this;
  }
  fin() { const g = THREE.mergeGeometries(this.l); this.l.forEach(k => k.dispose()); return g; }
}
const cacheGeo = {};
const geo = (nom, faire) => cacheGeo[nom] || (cacheGeo[nom] = (() => { const f = new Forme(); faire(f); return f.fin(); })());
function maille(g, m, ombre) { const k = new THREE.Mesh(g, m || matiere); k.castShadow = ombre !== false; k.receiveShadow = true; return k; }

/* --------------------------- Ingrédients --------------------------- */
const DESSINS_PLANTES = {
  camomille: (f) => { [[-0.12, 0.2, 0.05], [0.12, 0.23, 0.02], [0, 0.32, -0.08]].forEach((p, k) => {
    f.cyl(0.014, 0.016, p[1], '#4FA36B', p[0] * 0.6, p[1] / 2, p[2], 0, 0, -p[0] * 0.9, 6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; f.boule(0.05, COUL.blanc, p[0] + Math.cos(a) * 0.095, p[1] + 0.01, p[2] + Math.sin(a) * 0.095, 1.25, 0.4, 0.8, 0, -a, 0); }
    f.boule(0.062, '#FFC42E', p[0], p[1] + 0.025, p[2], 1, 0.75, 1); }); },
  souci: (f) => { f.cyl(0.02, 0.025, 0.2, '#3E8F57', 0, 0.1, 0, 0, 0, 0, 7); f.boule(0.08, '#3E8F57', 0.1, 0.1, 0.04, 1.4, 0.3, 0.7, 0, 0.4, 0.4);
    [[14, 0.17, 0.2, '#FF7426'], [11, 0.115, 0.245, '#FF8F2E'], [7, 0.055, 0.28, '#FFA83C']].forEach(c => { for (let i = 0; i < c[0]; i++) { const a = i / c[0] * 6.283 + c[1] * 9; f.boule(0.055, c[3], Math.cos(a) * c[1], c[2], Math.sin(a) * c[1], 1.3, 0.55, 0.8, 0, -a, 0.35); } }); },
  eucalyptus: (f) => { f.cyl(0.016, 0.022, 0.44, '#8A6A48', 0, 0.2, 0, 0, 0, 0.25, 7);
    [[0.12, 0.07, 1], [-0.1, 0.14, -1], [0.07, 0.23, 1], [-0.15, 0.3, -1], [0, 0.4, 1], [-0.02, 0.1, 1]].forEach((p, i) => f.boule(0.105, i % 2 ? '#27B58B' : '#46CBA2', p[0], p[1] + 0.02, (i % 3 - 1) * 0.07, 1, 0.28, 0.8, 0.3 * p[2], i, 0.45 * p[2])); },
  reglisse: (f) => { [[0, 0.09, 0.07, 0], [0.05, 0.09, -0.09, 0.35], [-0.02, 0.2, 0, -0.25]].forEach(p => { f.cyl(0.062, 0.052, 0.46, '#A35A2C', p[0], p[1], p[2], 0, p[3], Math.PI / 2, 9); [-1, 1].forEach(s => f.cyl(0.046, 0.046, 0.012, '#F4C76A', p[0] + s * 0.232 * Math.cos(p[3]), p[1], p[2] - s * 0.232 * Math.sin(p[3]), 0, p[3], Math.PI / 2, 9)); });
    f.tore(0.15, 0.022, COUL.rouge, 0, 0.14, 0, 0, Math.PI / 2, 0); },
  lavande: (f) => { [[-0.1, 0], [0.1, 0.03], [0, -0.07], [0.02, 0.09]].forEach((p, k) => { f.cyl(0.011, 0.012, 0.24, '#4FA36B', p[0] * 0.5, 0.12, p[1], 0, 0, -p[0], 6);
    for (let i = 0; i < 5; i++) f.boule(0.058 - i * 0.007, (i + k) % 2 ? '#8A63E6' : '#A98BF2', p[0] * (0.8 + i * 0.12), 0.22 + i * 0.055, p[1], 1, 0.9, 1); }); f.tore(0.06, 0.016, COUL.jaune, 0, 0.12, 0.01, Math.PI / 2); },
  menthe: (f) => { [[0, 0], [0.11, 0.08], [-0.1, 0.07]].forEach((p, k) => { f.cyl(0.013, 0.016, 0.3, '#3E8F3A', p[0], 0.15, p[1], 0, 0, -p[0] * 1.2, 6);
    for (let i = 0; i < 3; i++) for (let s = -1; s < 2; s += 2) f.boule(0.088 - i * 0.012, (i + k) % 2 ? '#5CC44A' : '#86DE6C', p[0] * 1.3 + s * (0.085 - i * 0.012), 0.1 + i * 0.095, p[1] + (i % 2 ? 0.05 * s : 0), 1.15, 0.3, 0.72, 0, i * 1.4, 0.4 * s); }); },
  tilleul: (f) => { [[-0.07, -0.02, 0.35], [0.09, 0.04, -0.45]].forEach((p, k) => { f.boule(0.13, k ? '#C3CC48' : '#D3DB5A', p[0], 0.2, p[1], 0.62, 0.16, 1.6, 0.5, p[2], 0.2);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + k; f.boule(0.042, i % 2 ? '#FFE27A' : '#FFF3B8', p[0] + Math.cos(a) * 0.09, 0.31 + (i % 3) * 0.025, p[1] + Math.sin(a) * 0.09); f.cyl(0.006, 0.006, 0.1, '#8A9430', p[0] + Math.cos(a) * 0.05, 0.26, p[1] + Math.sin(a) * 0.05, 0, 0, 0, 5); } }); },
  marron: (f) => { [[-0.1, 0.105, 0.04, 0.4], [0.12, 0.1, 0.06, -0.6], [0.01, 0.1, -0.12, 0.1], [0.02, 0.24, 0, 0.9]].forEach((p, i) => { f.boule(0.115, i % 2 ? '#8A3F22' : '#74321A', p[0], p[1], p[2], 1, 0.92, 1); f.boule(0.07, '#EBD0A4', p[0] + Math.sin(p[3]) * 0.05, p[1] - 0.03, p[2] + 0.075, 1, 0.8, 0.6); f.boule(0.02, COUL.blanc, p[0] - 0.035, p[1] + 0.085, p[2] + 0.045, 1.4, 0.6, 1); }); },
  cacao: (f) => { f.boite(0.42, 0.09, 0.3, '#EAD6A6', 0, 0.06, 0, 0.02, 0, 0.3); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const x = -0.13 + i * 0.13, z = -0.065 + k * 0.13; f.boite(0.11, 0.06, 0.11, '#F9EDCF', x * Math.cos(0.3) + z * Math.sin(0.3), 0.12, z * Math.cos(0.3) - x * Math.sin(0.3), 0.02, 0, 0.3); } f.boite(0.13, 0.13, 0.13, '#F9EDCF', 0.05, 0.215, 0.02, 0.025, 0, -0.35); },
  cire: (f) => { f.cyl(0.21, 0.21, 0.15, '#FFD65C', 0, 0.085, 0, 0, 0, 0, 6); for (let i = 0; i < 7; i++) { const a = i / 6 * 6.283, r = i === 6 ? 0 : 0.115; f.cyl(0.048, 0.048, 0.02, '#F2A91E', Math.cos(a) * r, 0.16, Math.sin(a) * r, 0, 0, 0, 6); } }
};
const GEO = {
  plante: (p) => geo('pl_' + p, DESSINS_PLANTES[p]),
  poudre: (p) => geo('po_' + p, f => {
    f.tour([[0.0, 0], [0.1, 0], [0.12, 0.03], [0.2, 0.1], [0.215, 0.115], [0.19, 0.115], [0.1, 0.05], [0, 0.05]], COUL.porcelaine);
    f.tore(0.2, 0.013, COUL.faience, 0, 0.112, 0, Math.PI / 2);
    f.add(new THREE.ConeGeometry(0.165, 0.17, 18), PLANTES[p].c, 0, 0.17, 0); f.boule(0.05, PLANTES[p].c, 0.09, 0.13, 0.07); f.boule(0.04, PLANTES[p].c, -0.08, 0.13, 0.09);
  }),
  ballonBase: () => geo('ballonBase', f => { f.cyl(0.075, 0.075, 0.05, COUL.boisFonce, 0, 0.67, 0); f.cyl(0.06, 0.05, 0.08, '#E8B878', 0, 0.72, 0); f.tore(0.088, 0.024, COUL.acierFonce, 0, 0.53, 0, Math.PI / 2); f.boite(0.24, 0.05, 0.05, COUL.bois, 0.2, 0.53, 0, 0.02); f.tore(0.17, 0.02, COUL.acierFonce, 0, 0.05, 0, Math.PI / 2); }),
  casserole: () => geo('casserole', f => { f.tour([[0, 0], [0.2, 0], [0.26, 0.05], [0.28, 0.3], [0.3, 0.32], [0.25, 0.32], [0.235, 0.08], [0, 0.06]], COUL.porcelaine); f.tore(0.277, 0.022, COUL.vert, 0, 0.2, 0, Math.PI / 2); f.capsule(0.04, 0.24, COUL.boisFonce, 0.44, 0.26, 0, 0, 0, Math.PI / 2 + 0.12); }),
  flaconVide: () => geo('flaconVide', f => { f.cyl(0.125, 0.13, 0.26, '#C97A2E', 0, 0.14, 0); f.boule(0.125, '#C97A2E', 0, 0.26, 0, 1, 0.55, 1); f.cyl(0.055, 0.06, 0.09, '#C97A2E', 0, 0.35, 0); f.cyl(0.066, 0.066, 0.03, '#E39A4C', 0, 0.39, 0); f.cyl(0.045, 0.045, 0.012, '#5E3410', 0, 0.402, 0); f.boite(0.03, 0.16, 0.012, '#F3C48C', -0.07, 0.17, 0.112, 0.005, 0, -0.55); }),
  sirop: (c) => geo('sirop' + c, f => { f.cyl(0.14, 0.145, 0.27, COUL.ambre, 0, 0.145, 0); f.boule(0.14, COUL.ambre, 0, 0.27, 0, 1, 0.55, 1); f.cyl(0.06, 0.065, 0.07, COUL.ambre, 0, 0.36, 0); f.cyl(0.082, 0.082, 0.085, COUL.blanc, 0, 0.42, 0); f.cyl(0.147, 0.147, 0.16, COUL.blanc, 0, 0.15, 0); f.cyl(0.149, 0.149, 0.07, c, 0, 0.15, 0); }),
  gelules: (c) => geo('gelules' + c, f => { f.cyl(0.155, 0.155, 0.28, '#FFFFFF', 0, 0.15, 0); f.cyl(0.158, 0.158, 0.13, c, 0, 0.14, 0); f.cyl(0.17, 0.17, 0.09, COUL.faience, 0, 0.335, 0); [[0.02, 0.4, 0.02, 0.4], [-0.07, 0.4, 0.04, 1.6], [0.05, 0.4, -0.07, 2.6]].forEach(p => { f.capsule(0.032, 0.07, COUL.blanc, p[0], p[1], p[2], 0, p[3], Math.PI / 2); f.boule(0.034, c, p[0] + Math.cos(p[3]) * 0.04, p[1], p[2] - Math.sin(p[3]) * 0.04, 1.2, 1, 1); }); }),
  pommade: (c) => geo('pommade' + c, f => { f.cyl(0.2, 0.19, 0.17, COUL.blanc, 0, 0.09, 0); f.cyl(0.203, 0.203, 0.075, c, 0, 0.09, 0); f.cyl(0.215, 0.215, 0.095, COUL.vert, 0, 0.215, 0); f.cyl(0.16, 0.16, 0.012, '#7BE0A4', 0, 0.266, 0); }),
  theiere: () => geo('theiere', f => { f.boule(0.255, COUL.blanc, 0, 0.24, 0, 1, 0.86, 1); f.tore(0.25, 0.022, '#1E9E8A', 0, 0.2, 0, Math.PI / 2); f.cyl(0.15, 0.17, 0.04, '#1E9E8A', 0, 0.455, 0); f.tore(0.13, 0.03, '#1E9E8A', -0.27, 0.27, 0, 0, 0, Math.PI / 2, Math.PI); f.cyl(0.035, 0.062, 0.26, COUL.blanc, 0.3, 0.32, 0, 0, 0, -0.75, 12); [0, 1, 2].forEach(i => f.boule(0.035, '#7BD0C2', Math.cos(1.2 + i * 0.36) * 0.25, 0.27 + (i % 2) * 0.05, Math.sin(1.2 + i * 0.36) * 0.25, 1, 1.5, 0.4)); f.cyl(0.05, 0.05, 0.02, COUL.acier, 0, 0.02, 0); }),
  tisane: (c) => geo('tisane' + c, f => { f.cyl(0.2, 0.17, 0.025, COUL.blanc, 0, 0.025, 0); f.tour([[0, 0.03], [0.09, 0.03], [0.15, 0.1], [0.175, 0.27], [0.19, 0.28], [0.155, 0.28], [0.14, 0.2], [0, 0.19]], COUL.blanc, 0, 0.01, 0); f.cyl(0.152, 0.145, 0.02, c, 0, 0.26, 0); f.tore(0.168, 0.012, '#1E9E8A', 0, 0.16, 0, Math.PI / 2); f.tore(0.07, 0.02, COUL.blanc, 0.19, 0.17, 0, 0, 0, -Math.PI / 2, Math.PI); f.boite(0.09, 0.09, 0.012, COUL.jaune, -0.1, 0.13, 0.158, 0.004, 0, -0.5); }),
  suppos: (c) => geo('suppos' + c, f => { f.boite(0.42, 0.13, 0.3, COUL.faience, 0, 0.075, 0, 0.025); f.boite(0.38, 0.03, 0.26, COUL.blanc, 0, 0.145, 0, 0.01); [-0.11, 0, 0.11].forEach(x => { f.capsule(0.043, 0.1, c, x, 0.185, 0.035, Math.PI / 2); f.add(new THREE.ConeGeometry(0.043, 0.09, 14), c, x, 0.185, -0.075, -Math.PI / 2); }); }),
  sale: () => geo('sale', f => { f.cyl(0.125, 0.13, 0.26, '#8E8468', 0, 0.14, 0); f.boule(0.125, '#8E8468', 0, 0.26, 0, 1, 0.55, 1); f.cyl(0.055, 0.06, 0.11, '#8E8468', 0, 0.35, 0); [[0.09, 0.2, 0.09], [-0.05, 0.12, 0.12], [-0.1, 0.24, 0.05], [0.04, 0.3, 0.08]].forEach(p => f.boule(0.042, '#5C5138', p[0], p[1], p[2], 1, 1, 0.5)); }),
  extincteur: () => geo('extincteur', f => { f.capsule(0.13, 0.26, COUL.rouge, 0, 0.27, 0); f.cyl(0.05, 0.06, 0.08, COUL.encre, 0, 0.55, 0); f.boite(0.2, 0.035, 0.06, COUL.encre, 0.05, 0.6, 0, 0.012); f.tore(0.12, 0.022, COUL.encre, 0.12, 0.45, 0, 0, 0, -1.2, 2.6); f.add(new THREE.ConeGeometry(0.06, 0.13, 14), COUL.encre, 0.21, 0.33, 0, Math.PI); f.boite(0.15, 0.13, 0.02, COUL.blanc, 0, 0.28, 0.125, 0.008); }),
  ordonnance: () => geo('ordonnance', f => { f.boite(0.3, 0.014, 0.38, COUL.blanc, 0, 0.05, 0, 0.004, 0.12, 0.15); f.boite(0.3, 0.018, 0.07, COUL.vert, -0.022, 0.066, -0.15, 0.004, 0.12, 0.15); [0, 1, 2].forEach(i => f.boite(0.2, 0.018, 0.022, '#8FA3C4', -0.004, 0.058 - i * 0.007, -0.04 + i * 0.07, 0.003, 0.12, 0.15)); }),
  carton: () => geo('carton', f => { f.boite(0.78, 0.62, 0.72, '#C98F52', 0, 0.31, 0, 0.03); f.boite(0.8, 0.05, 0.14, '#EBD3A6', 0, 0.61, 0, 0.01); f.boite(0.14, 0.4, 0.735, '#EBD3A6', 0, 0.42, 0, 0.01); f.boite(0.24, 0.2, 0.01, COUL.blanc, 0.24, 0.3, 0.365, 0.004); f.boite(0.05, 0.14, 0.02, COUL.vert, 0.24, 0.3, 0.366, 0.002); f.boite(0.14, 0.05, 0.02, COUL.vert, 0.24, 0.3, 0.366, 0.002); })
};

/* Vue 3D d'un objet. Le contenu est relu à chaque changement (majObjet). */
function vueObjet(o) {
  const g = new THREE.Group();
  o.vue = g; o.sig = null;
  majObjet(o);
  return g;
}
const signature = (o) => o.k + (o.p || '') + (o.forme || '') + (o.contenu ? o.contenu.join('') : '') + (o.n || '') + (o.brulee ? 'B' : '');
function majObjet(o) {
  const s = signature(o);
  if (s === o.sig) return;
  o.sig = s;
  const g = o.vue; g.clear(); o.liquide = null;
  const c = o.contenu && o.contenu.length ? (o.brulee ? '#2B2430' : couleurMelange(o.contenu)) : null;
  if (o.k === 'plante') g.add(maille(GEO.plante(o.p)));
  else if (o.k === 'poudre') g.add(maille(GEO.poudre(o.p)));
  else if (o.k === 'cuve' && o.forme === 'sirop') {
    g.add(maille(GEO.ballonBase()));
    if (c) { const l = new THREE.Mesh(geo('liq', f => f.boule(0.225, COUL.blanc, 0, 0, 0)), new THREE.MeshStandardMaterial({ color: c, roughness: 0.25 })); const h = 0.5 + o.contenu.length * 0.16; l.position.y = 0.27 - (1 - h) * 0.2; l.scale.set(0.8 + h * 0.2, h, 0.8 + h * 0.2); l.castShadow = true; g.add(l); o.liquide = l; }
    const v = new THREE.Mesh(geo('ballonVerre', f => { f.boule(0.26, COUL.blanc, 0, 0.29, 0); f.cyl(0.075, 0.09, 0.2, COUL.blanc, 0, 0.58, 0); }), verre); v.renderOrder = 3; g.add(v);
    g.add(new THREE.Mesh(geo('ballonCerne', f => { f.boule(0.282, COUL.blanc, 0, 0.29, 0); f.cyl(0.097, 0.112, 0.2, COUL.blanc, 0, 0.58, 0); }), cerne));
    g.add(maille(geo('ballonReflet', f => { f.boule(0.045, COUL.blanc, -0.13, 0.4, 0.19, 1, 1.7, 0.4, 0, -0.5, 0.5); }), matiereBrillante, false));
  } else if (o.k === 'cuve' && o.forme === 'tisane') {
    g.add(maille(GEO.theiere(), matiereBrillante));
    // Le couvercle prend la couleur de l'infusion : on voit d'en haut ce qu'il y a dedans
    const l = new THREE.Mesh(geo('couvercle', f => { f.cyl(0.125, 0.145, 0.05, COUL.blanc, 0, 0, 0); f.boule(0.045, COUL.blanc, 0, 0.05, 0); }), new THREE.MeshStandardMaterial({ color: c || '#DDF3EE', roughness: 0.4 })); l.position.y = 0.49; l.castShadow = true; g.add(l);
  } else if (o.k === 'cuve') {
    g.add(maille(GEO.casserole(), matiereBrillante));
    if (c) { const l = new THREE.Mesh(geo('liqc', f => { f.cyl(0.245, 0.24, 0.02, COUL.blanc, 0, 0, 0); f.boule(0.05, COUL.blanc, 0.09, 0.01, 0.05, 1, 0.5, 1); f.boule(0.035, COUL.blanc, -0.1, 0.01, -0.06, 1, 0.5, 1); f.boule(0.03, COUL.blanc, -0.05, 0.01, 0.11, 1, 0.5, 1); }), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })); l.position.y = 0.16 + o.contenu.length * 0.04; g.add(l); o.liquide = l; }
  } else if (o.k === 'flacon') g.add(maille(o.forme ? GEO[o.forme](c) : GEO.flaconVide(), matiereBrillante));
  else if (o.k === 'sales') for (let i = 0; i < Math.min(o.n, 5); i++) { const m = maille(GEO.sale()); m.position.set((i % 2 ? 0.13 : -0.13) * (o.n > 1 ? 1 : 0), Math.floor(i / 2) * 0.3, 0); g.add(m); }
  else if (o.k === 'extincteur') g.add(maille(GEO.extincteur(), matiereBrillante));
  else if (o.k === 'ordonnance') g.add(maille(GEO.ordonnance()));
}

/* ------------------------------ Meubles ------------------------------ */
const HP = 0.92;      // hauteur d'un plan de travail
function corpsMeuble(f, T, haut) {
  f.boite(0.98, 0.1, 0.98, COUL.encre, 0, 0.05, 0, 0.02);
  f.boite(0.96, HP - 0.18, 0.96, T.meuble, 0, 0.1 + (HP - 0.18) / 2, 0, 0.05);
  f.boite(1.0, 0.1, 1.0, haut || T.plan, 0, HP - 0.05, 0, 0.035);
  return f;
}
function portes(f, T) {
  f.boite(0.4, 0.5, 0.03, T.porte, -0.22, 0.44, 0.48, 0.03); f.boite(0.4, 0.5, 0.03, T.porte, 0.22, 0.44, 0.48, 0.03);
  f.boule(0.03, COUL.jaune, -0.07, 0.5, 0.505); f.boule(0.03, COUL.jaune, 0.07, 0.5, 0.505);
}
const MEUBLES = {
  plan: (f, T) => { corpsMeuble(f, T); portes(f, T); },
  bac: (f, T, s) => {
    corpsMeuble(f, T);
    const b = COUL.bois, b2 = COUL.boisFonce;
    f.boite(0.92, 0.3, 0.07, b, 0, HP + 0.12, 0.42, 0.02); f.boite(0.92, 0.36, 0.07, b2, 0, HP + 0.15, -0.42, 0.02);
    f.boite(0.07, 0.33, 0.9, b, -0.43, HP + 0.135, 0, 0.02); f.boite(0.07, 0.33, 0.9, b, 0.43, HP + 0.135, 0, 0.02);
    f.boite(0.8, 0.12, 0.8, '#5A3A20', 0, HP + 0.08, 0, 0.01);
    [[-0.2, -0.17], [0.2, -0.17], [0, 0.03], [-0.22, 0.2], [0.22, 0.2]].forEach((p, i) => {
      const t = new Forme(); DESSINS_PLANTES[s.p](t); const g = t.fin(), e = 0.95; g.rotateY(i * 1.7); g.scale(e, e, e); g.translate(p[0], HP + 0.1, p[1]); f.l.push(g);
    });
  },
  mortier: (f, T) => {
    corpsMeuble(f, T); portes(f, T);
    f.tour([[0, 0], [0.2, 0], [0.22, 0.04], [0.17, 0.08], [0.3, 0.2], [0.35, 0.34], [0.37, 0.36], [0.31, 0.36], [0.24, 0.2], [0.1, 0.13], [0, 0.12]], COUL.porcelaine, 0, HP, 0);
    f.tore(0.335, 0.026, COUL.faience, 0, HP + 0.27, 0, Math.PI / 2); f.tore(0.2, 0.018, COUL.faience, 0, HP + 0.03, 0, Math.PI / 2);
  },
  rechaud: (f, T) => {
    corpsMeuble(f, T, COUL.acier);
    f.boite(0.84, 0.44, 0.03, COUL.encre, 0, 0.4, 0.48, 0.03); f.boite(0.66, 0.26, 0.035, '#3C5178', 0, 0.38, 0.485, 0.03); f.boite(0.6, 0.05, 0.06, COUL.acier, 0, 0.58, 0.5, 0.02);
    [-0.3, 0, 0.3].forEach((x, i) => f.cyl(0.05, 0.05, 0.05, [COUL.rouge, COUL.jaune, COUL.rouge][i], x, 0.73, 0.49, Math.PI / 2));
    f.cyl(0.36, 0.38, 0.04, COUL.encre, 0, HP + 0.02, 0); f.tore(0.3, 0.026, COUL.acierFonce, 0, HP + 0.05, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) f.boite(0.36, 0.03, 0.045, COUL.acierFonce, Math.cos(i * 1.571) * 0.2, HP + 0.055, Math.sin(i * 1.571) * 0.2, 0.01, 0, -i * 1.571);
  },
  gelulier: (f, T) => {
    corpsMeuble(f, T); portes(f, T);
    f.boite(0.86, 0.14, 0.74, COUL.acierFonce, 0, HP + 0.07, 0.04, 0.04); f.boite(0.78, 0.05, 0.66, COUL.porcelaine, 0, HP + 0.155, 0.04, 0.02);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) f.cyl(0.05, 0.05, 0.014, '#93A9C8', -0.3 + i * 0.15, HP + 0.184, -0.17 + k * 0.145, 0, 0, 0, 12);
    [-0.36, 0.36].forEach(x => f.cyl(0.045, 0.045, 0.72, COUL.acier, x, HP + 0.46, -0.34)); f.boite(0.86, 0.12, 0.14, COUL.faience, 0, HP + 0.82, -0.34, 0.04);
  },
  moule: (f, T) => {
    corpsMeuble(f, T, '#DCEBFA');
    f.boite(0.88, 0.52, 0.03, '#BFE0F7', 0, 0.44, 0.48, 0.04); f.boite(0.05, 0.3, 0.05, COUL.acierFonce, 0.34, 0.46, 0.5, 0.02);
    [0, 1, 2].forEach(i => f.boite(0.32, 0.04, 0.02, COUL.faience, -0.08, 0.46, 0.5, 0.01, 0, 0, i * 1.047));
    f.boite(0.88, 0.12, 0.78, '#8FC4EA', 0, HP + 0.06, 0, 0.04); f.boite(0.78, 0.04, 0.68, '#E9F6FF', 0, HP + 0.125, 0, 0.02);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) f.capsule(0.062, 0.13, '#6FA9D6', -0.27 + i * 0.18, HP + 0.1, -0.16 + k * 0.32, Math.PI / 2);
  },
  tube: (f, T) => {
    corpsMeuble(f, T, COUL.acier);
    f.boite(0.5, 0.34, 0.03, COUL.encre, 0, 0.42, 0.48, 0.04); f.add(new THREE.ConeGeometry(0.1, 0.16, 3), COUL.jaune, 0, 0.47, 0.5, 0, Math.PI, 0, 1, 1, 0.3); f.boite(0.07, 0.12, 0.03, COUL.jaune, 0, 0.35, 0.5, 0.005);
    f.cyl(0.4, 0.43, 0.09, COUL.rouge, 0, HP + 0.045, 0); f.cyl(0.33, 0.33, 0.02, COUL.porcelaine, 0, HP + 0.09, 0);
    f.cyl(0.2, 0.4, 0.2, COUL.rouge, 0, HP + 1.12, 0); f.cyl(0.2, 0.2, 0.42, COUL.jaune, 0, HP + 1.42, 0); f.cyl(0.235, 0.235, 0.09, COUL.rouge, 0, HP + 1.62, 0);
  },
  distributeur: (f, T) => { f.boite(1.0, 1.55, 1.0, COUL.jaune, 0, 0.775, 0, 0.08); f.boite(1.06, 0.12, 1.06, COUL.rouge, 0, 1.56, 0, 0.04); f.boite(0.04, 0.5, 0.8, COUL.encre, 0.5, 1.18, 0, 0.01); [-0.28, -0.09, 0.1, 0.29].forEach(z => f.boite(0.03, 0.42, 0.16, COUL.rouge, 0.525, 1.2, z, 0.008)); f.boite(0.5, 0.5, 0.03, COUL.blanc, 0, 0.75, 0.5, 0.06); f.boule(0.14, '#5CC44A', -0.06, 0.78, 0.52, 1.2, 0.7, 0.3, 0, 0, 0.6); f.boule(0.11, '#86DE6C', 0.1, 0.7, 0.52, 1.2, 0.7, 0.3, 0, 0, -0.5); },
  trappe: (f, T) => { f.boite(1.0, 1.25, 1.0, COUL.acierFonce, 0, 0.625, 0, 0.06); f.boite(1.06, 0.12, 1.06, COUL.encre, 0, 1.26, 0, 0.04); f.boite(0.04, 0.36, 0.8, COUL.encre, -0.5, 1.02, 0, 0.01); f.boite(0.42, 0.42, 0.03, COUL.jaune, 0, 0.66, 0.5, 0.05); f.add(new THREE.ConeGeometry(0.13, 0.18, 3), COUL.encre, 0, 0.6, 0.52, 0, 0, Math.PI, 1, 1, 0.3); f.boite(0.08, 0.12, 0.03, COUL.encre, 0, 0.75, 0.52, 0.005); },
  flacons: (f, T) => { corpsMeuble(f, T); portes(f, T); f.boite(0.9, 0.05, 0.9, COUL.porcelaine, 0, HP + 0.025, 0, 0.02); [[0, 0.43, 0.9, 0.05], [0, -0.43, 0.9, 0.05], [0.43, 0, 0.05, 0.9], [-0.43, 0, 0.05, 0.9]].forEach(b => f.boite(b[2], 0.12, b[3], COUL.faience, b[0], HP + 0.08, b[1], 0.02)); },
  evier: (f, T) => {
    corpsMeuble(f, T, COUL.acier); portes(f, T);
    f.boite(0.5, 0.05, 0.72, '#4E8FD9', -0.2, HP + 0.005, 0.05, 0.02); [[-0.2, 0.43, 0.6, 0.06], [-0.2, -0.33, 0.6, 0.06], [0.08, 0.05, 0.06, 0.82], [-0.47, 0.05, 0.06, 0.82]].forEach(b => f.boite(b[2], 0.1, b[3], COUL.porcelaine, b[0], HP + 0.03, b[1], 0.02));
    f.cyl(0.035, 0.04, 0.36, COUL.acierFonce, -0.2, HP + 0.18, -0.4); f.tore(0.1, 0.034, COUL.acierFonce, -0.2, HP + 0.35, -0.3, 0, Math.PI / 2, 0, Math.PI); f.boule(0.045, COUL.rouge, -0.34, HP + 0.12, -0.4); f.boule(0.045, COUL.faience, -0.06, HP + 0.12, -0.4);
    [0, 1, 2].forEach(i => f.boite(0.34, 0.02, 0.05, COUL.acierFonce, 0.29, HP + 0.01, -0.2 + i * 0.22, 0.01));
  },
  retour: (f, T) => { corpsMeuble(f, T, COUL.acierFonce); portes(f, T); f.boite(0.84, 0.05, 0.84, '#8E8468', 0, HP + 0.02, 0, 0.02); f.boite(0.14, 0.02, 0.4, COUL.blanc, 0, HP + 0.05, -0.08, 0.005); f.add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 3), COUL.blanc, 0, HP + 0.05, 0.2, 0, 0, 0); },
  comptoir: (f, T) => {
    f.boite(0.98, 0.1, 0.98, COUL.encre, 0, 0.05, 0, 0.02); f.boite(1.0, HP - 0.18, 0.9, COUL.vert, 0, 0.1 + (HP - 0.18) / 2, 0, 0.03);
    [-0.25, 0.25].forEach(x => f.boite(0.36, 0.48, 0.03, '#1DBF66', x, 0.45, 0.455, 0.03)); f.boite(1.0, 0.12, 1.06, COUL.blanc, 0, HP - 0.04, 0, 0.04);
    f.boite(0.46, 0.02, 0.15, COUL.vert, 0, HP + 0.025, 0, 0.005); f.boite(0.15, 0.022, 0.46, COUL.vert, 0, HP + 0.025, 0, 0.005);
  },
  guichet: (f, T) => { corpsMeuble(f, T); portes(f, T); f.boite(0.62, 0.05, 0.72, COUL.encre, 0, HP + 0.025, 0, 0.02); f.boite(0.54, 0.03, 0.64, COUL.jaune, 0, HP + 0.05, 0, 0.01); f.boule(0.1, COUL.jaune, 0.36, HP + 0.03, -0.3, 1, 0.8, 1); f.boule(0.025, COUL.encre, 0.36, HP + 0.12, -0.3); },
  tableau: (f, T) => { corpsMeuble(f, T); portes(f, T); f.boite(0.98, 0.8, 0.09, COUL.boisFonce, 0, HP + 0.42, -0.3, 0.03, -0.1); f.boite(0.84, 0.66, 0.05, COUL.liege, 0, HP + 0.43, -0.255, 0.01, -0.1); [[-0.22, 0.52, -0.1], [0.2, 0.45, 0.08]].forEach(p => { f.boite(0.26, 0.34, 0.015, COUL.blanc, p[0], HP + p[1] - 0.05, -0.215, 0.004, -0.1, 0, p[2]); f.boule(0.028, COUL.rouge, p[0], HP + p[1] + 0.09, -0.2); }); },
  poubelle: (f, T) => { f.boite(0.98, 0.1, 0.98, COUL.encre, 0, 0.05, 0, 0.02); f.boite(0.86, 0.72, 0.86, '#FFCF1F', 0, 0.44, 0, 0.09); f.boite(0.94, 0.1, 0.94, '#F2A900', 0, 0.82, 0, 0.04); f.boite(0.66, 0.06, 0.66, COUL.encre, 0, 0.86, 0, 0.05); f.boite(0.36, 0.36, 0.02, COUL.blanc, 0, 0.42, 0.435, 0.02); f.tore(0.075, 0.022, COUL.encre, 0, 0.49, 0.45); f.tore(0.075, 0.022, COUL.encre, -0.065, 0.38, 0.45); f.tore(0.075, 0.022, COUL.encre, 0.065, 0.38, 0.45); },
  tapis: (f, T) => { f.boite(1.0, 0.1, 0.94, COUL.encre, 0, 0.05, 0, 0.02); f.boite(1.0, HP - 0.24, 0.86, COUL.acierFonce, 0, 0.42, 0, 0.02); [-0.47, 0.47].forEach(z => f.boite(1.0, 0.14, 0.08, COUL.jaune, 0, HP - 0.02, z, 0.02)); }
};
const geoPilon = () => geo('pilon', f => { f.cyl(0.035, 0.045, 0.42, COUL.bois, 0, 0.3, 0); f.boule(0.085, COUL.porcelaine, 0, 0.07, 0, 1, 1.1, 1); f.boule(0.05, COUL.boisFonce, 0, 0.52, 0); });
const geoPresse = () => geo('presse', f => { f.boite(0.7, 0.09, 0.6, COUL.acier, 0, 0, 0.36, 0.03); f.cyl(0.05, 0.05, 0.34, COUL.acier, 0, 0.2, 0.3); f.boite(0.09, 0.09, 0.5, COUL.acierFonce, 0, 0.36, 0.14, 0.03); f.boule(0.09, COUL.rouge, 0, 0.36, 0.44); });
const geoSupposRanges = () => geo('supRang', f => { for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) f.capsule(0.055, 0.13, COUL.blanc, -0.27 + i * 0.18, 0, -0.16 + k * 0.32, Math.PI / 2); });
const geoGelulesRangees = () => geo('gelRang', f => { for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) f.capsule(0.042, 0.03, (i + k) % 2 ? COUL.faience : COUL.rouge, -0.3 + i * 0.15, 0, -0.17 + k * 0.145); });
const geoCone = (c) => geo('tas' + c, f => f.add(new THREE.ConeGeometry(0.11, 0.1, 14), c, 0, 0.05, 0));

/* La souris échappée du laboratoire : corps, oreilles et une queue qui remue */
function modeleSouris() {
  const g = new THREE.Group();
  g.add(maille(geo('souris', f => {
    f.boule(0.17, COUL.blanc, 0, 0.16, -0.05, 0.95, 0.88, 1.25); f.boule(0.125, COUL.blanc, 0, 0.21, 0.17, 1, 0.92, 1.1); f.boule(0.028, '#FF8FA8', 0, 0.2, 0.31);
    [-1, 1].forEach(s => { f.boule(0.085, COUL.blanc, s * 0.105, 0.33, 0.11, 1, 1, 0.35); f.boule(0.058, '#FFB3C4', s * 0.105, 0.33, 0.138, 1, 1, 0.3); f.boule(0.024, '#C2183A', s * 0.06, 0.25, 0.275); f.boule(0.045, '#FFB3C4', s * 0.09, 0.03, 0.12, 0.8, 0.6, 1.3); f.boule(0.05, '#FFB3C4', s * 0.11, 0.03, -0.14, 0.8, 0.6, 1.4); });
  })));
  const q = maille(geo('queue', f => { f.cyl(0.012, 0.024, 0.34, '#FFB3C4', 0, 0, -0.17, -Math.PI / 2 + 0.25, 0, 0, 7); })); q.position.set(0, 0.12, -0.22); g.add(q); g.userData.queue = q;
  g.scale.setScalar(1.6);
  return g;
}

/* ---------------------------- Personnages ----------------------------
   Grosse tête, corps court, mains flottantes : lisible de loin et de haut.
   Chaque place a sa coiffe, en plus de sa couleur.
---------------------------------------------------------------------- */
const PEAUX = ['#F6CDA6', '#D99A6C', '#8F5B3C', '#FFDDBE', '#B97A4E'];
const COIFFES = [
  (f, c) => { f.cyl(0.25, 0.24, 0.12, c, 0, 0.27, 0); f.boule(0.27, COUL.blanc, 0, 0.42, 0, 1.08, 0.72, 1.08); f.boule(0.15, COUL.blanc, 0.14, 0.5, 0.05); f.boule(0.15, COUL.blanc, -0.13, 0.5, 0.07); f.boule(0.15, COUL.blanc, 0, 0.52, -0.1); },
  (f, c) => { f.cyl(0.24, 0.29, 0.17, c, 0, 0.27, 0); f.cyl(0.23, 0.24, 0.03, c, 0, 0.36, 0); f.boite(0.15, 0.045, 0.02, COUL.blanc, 0, 0.28, 0.265, 0.005, -0.25); f.boite(0.045, 0.15, 0.02, COUL.blanc, 0, 0.28, 0.265, 0.005, -0.25); },
  (f, c) => { f.boule(0.35, c, 0, 0.2, -0.05, 1.03, 0.8, 1.03); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; f.boule(0.062, '#7FE0A6', Math.cos(a) * 0.315, 0.13, Math.sin(a) * 0.315 - 0.03); } },
  (f, c) => { f.boule(0.325, '#5A3A20', 0, 0.09, -0.05, 1, 1, 1); f.boule(0.15, '#5A3A20', 0, 0.42, -0.08); f.tore(0.31, 0.045, c, 0, 0.12, 0, Math.PI / 2 - 0.25); f.boule(0.06, c, 0.24, 0.24, 0.18); }
];
function personnage(o) {
  const g = new THREE.Group(), corps = new THREE.Group(), tete = new THREE.Group();
  const cle = 'corps' + o.tenue + o.accent + (o.blouse ? 'b' : 'c');
  corps.add(maille(geo(cle, f => {
    f.tour([[0, 0.12], [0.25, 0.12], [0.28, 0.2], [0.265, 0.45], [0.19, 0.66], [0.1, 0.72], [0, 0.72]], o.tenue);
    if (o.blouse) { f.tore(0.17, 0.055, o.accent, 0, 0.67, 0, Math.PI / 2); f.boite(0.035, 0.42, 0.03, '#C9D8EC', 0, 0.38, 0.262, 0.01, -0.12); [0.28, 0.4, 0.52].forEach(y => f.boule(0.024, o.accent, 0.05, y, 0.287 - Math.max(0, y - 0.4) * 0.35)); f.boite(0.13, 0.1, 0.03, o.accent, -0.14, 0.48, 0.21, 0.01, -0.25, -0.5); f.tore(0.281, 0.02, o.accent, 0, 0.18, 0, Math.PI / 2); }
    else { f.tore(0.16, 0.075, o.accent, 0, 0.67, 0, Math.PI / 2); f.boite(0.11, 0.26, 0.05, o.accent, 0.1, 0.52, 0.22, 0.02, -0.2); }
  })));
  const peau = o.peau;
  tete.add(maille(geo('tete' + peau + (o.photo ? 'p' : ''), f => {
    f.boule(0.31, peau, 0, 0, 0, 1.03, 0.98, 1); f.boule(0.06, peau, -0.31, -0.02, 0); f.boule(0.06, peau, 0.31, -0.02, 0);
    if (!o.photo) { f.boule(0.052, peau, 0, -0.045, 0.315, 1.1, 0.9, 1); [-1, 1].forEach(s => { f.boule(0.046, COUL.encre, s * 0.115, 0.03, 0.283, 0.8, 1.25, 0.5); f.boule(0.015, COUL.blanc, s * 0.115 + 0.014, 0.055, 0.312); f.boule(0.05, '#FF9A8A', s * 0.19, -0.075, 0.232, 1, 0.65, 0.4, 0, s * 0.6); }); f.tore(0.07, 0.013, '#8A3B2E', 0, -0.105, 0.283, 0.25, 0, Math.PI, Math.PI); }
  })));
  if (o.coiffe !== undefined) tete.add(maille(geo('coiffe' + o.coiffe + o.accent, f => COIFFES[o.coiffe](f, o.accent))));
  else tete.add(maille(geo('chev' + o.cheveux + o.style, f => {
    f.boule(0.325, o.cheveux, 0, 0.075, -0.045, 1.02, 0.98, 1);
    if (o.style === 1) f.boule(0.15, o.cheveux, 0, 0.36, -0.12); if (o.style === 2) { f.boule(0.13, o.cheveux, 0.3, -0.05, -0.08, 1, 1.7, 1); f.boule(0.13, o.cheveux, -0.3, -0.05, -0.08, 1, 1.7, 1); }
    if (o.style === 3) { f.cyl(0.3, 0.33, 0.14, o.accent, 0, 0.2, 0); f.boule(0.3, o.accent, 0, 0.26, 0, 1, 0.75, 1); f.boule(0.08, COUL.blanc, 0, 0.5, 0); }
    if (o.lunettes) { [-1, 1].forEach(s => f.tore(0.085, 0.016, COUL.encre, s * 0.115, 0.03, 0.305)); f.boite(0.07, 0.016, 0.016, COUL.encre, 0, 0.04, 0.33, 0.004); }
  })));
  if (o.photo) {
    const d = visagePhoto(o.photo, o.accent); d.rotation.x = -0.24; tete.add(d);
  }
  tete.position.y = 0.98; corps.add(tete); g.add(corps);
  const main = () => maille(geo('main' + peau + o.tenue, f => { f.boule(0.088, peau, 0, 0, 0); f.tore(0.07, 0.03, o.tenue, 0, 0.05, -0.02, Math.PI / 2); }));
  const pied = () => maille(geo('pied' + (o.chaussures || o.accent), f => f.boule(0.105, o.chaussures || o.accent, 0, 0.06, 0.03, 0.9, 0.7, 1.35)));
  const mg = main(), md = main(), pg = pied(), pd = pied();
  g.add(mg, md, pg, pd);
  g.userData = { corps: corps, tete: tete, mg: mg, md: md, pg: pg, pd: pd };
  poserMembres(g, 0, 0, 'libre', 0);
  return g;
}
/* Pose des mains, des pieds et du corps selon l'activité */
function poserMembres(g, phase, allure, geste, t) {
  const u = g.userData, s = Math.sin(phase), c = Math.cos(phase);
  u.pg.position.set(-0.13, Math.max(0, s) * 0.13 * allure, c * 0.17 * allure); u.pd.position.set(0.13, Math.max(0, -s) * 0.13 * allure, -c * 0.17 * allure);
  u.corps.position.y = Math.abs(c) * 0.06 * allure + Math.sin(t * 3) * 0.008; u.corps.rotation.x = 0.13 * allure; u.corps.rotation.z = s * 0.05 * allure;
  u.tete.rotation.z = -s * 0.05 * allure; u.tete.rotation.x = 0;
  const b = u.corps.position.y;
  if (geste === 'porte') { u.mg.position.set(-0.19, 0.6 + b, 0.33); u.md.position.set(0.19, 0.6 + b, 0.33); }
  else if (geste === 'vise') { u.mg.position.set(-0.2, 1.58 + b, 0); u.md.position.set(0.2, 1.58 + b, 0); u.corps.rotation.x = -0.12; }
  else if (geste === 'travail') { const k = Math.sin(t * 17); u.mg.position.set(-0.13, 0.72 + k * 0.1, 0.42); u.md.position.set(0.13, 0.8 - k * 0.1, 0.42); u.corps.rotation.x = 0.16 + k * 0.03; u.tete.rotation.x = 0.12; }
  else if (geste === 'salut') { u.mg.position.set(-0.36, 0.42 + b, 0.05); u.md.position.set(0.4 + Math.sin(t * 14) * 0.08, 1.12, 0.1); }
  else if (geste === 'joie') { const k = Math.abs(Math.sin(t * 9)); u.mg.position.set(-0.36, 1.0 + k * 0.2, 0.05); u.md.position.set(0.36, 1.0 + k * 0.2, 0.05); u.corps.position.y = k * 0.18; }
  else { u.mg.position.set(-0.35, 0.42 + b, c * 0.18 * allure + 0.05); u.md.position.set(0.35, 0.42 + b, -c * 0.18 * allure + 0.05); }
}

/* Photo du joueur plaquée sur le visage */
function visagePhoto(photo, couleur) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const im = new Image();
  im.onload = () => {
    const g = cv.getContext('2d'), c = Math.min(im.width, im.height);
    g.save(); g.beginPath(); g.arc(128, 128, 120, 0, 6.284); g.clip(); g.drawImage(im, (im.width - c) / 2, (im.height - c) / 2, c, c, 0, 0, 256, 256); g.restore();
    g.beginPath(); g.arc(128, 128, 118, 0, 6.284); g.lineWidth = 14; g.strokeStyle = couleur; g.stroke(); tex.needsUpdate = true;
  };
  im.src = photo;
  // Calotte qui épouse la tête : aucun bord ne s'enfonce dans le crâne
  const g = new THREE.RingGeometry(0.001, 0.275, 36, 7), p = g.attributes.position, R = 0.338;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sqrt(R * R - p.getX(i) ** 2 - p.getY(i) ** 2));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, alphaTest: 0.4 }));
}
