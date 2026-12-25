// BÂTIMENTS — une silhouette par carte. Les modèles de Tice (donnees/modeles.json) sont réutilisés, les autres sont assemblés ici.
// Zones : 0 = matière · 1 = couleur de la carte · 2 = fenêtre (s'allume la nuit) · 3 = enseigne ou lampe toujours vive
const GEO = {}; // nom -> BufferGeometry prête à instancier (position, color, zone)
const _b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const TON = { blanc: 0xf3efe6, creme: 0xe9dcc0, pierre: 0xcfc4ae, gris: 0x8f979c, fonce: 0x3d464d, brique: 0xb4573a, toit: 0x6b6f73, zinc: 0x9fb0b8,
  bois: 0x9a6b43, vert: 0x4f8f4a, or: 0xf0b83a, verre: 0x6fb0c8, noir: 0x23292e, rouge: 0xd8432f, bleu: 0x3f82f0, orange: 0xe88a2e, menthe: 0x8fd6b8 };
class Atelier {
  constructor() { this.p = []; this.c = []; this.z = []; this.col = new THREE.Color(); }
  // g : géométrie THREE ; elle est posée par la matrice (x,y,z, rotation, échelle)
  met(g, x, y, z, col, zone = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position, v = new THREE.Vector3();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
    this.col.set(col === "carte" ? 0xffffff : col);
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.c.push(this.col.r, this.col.g, this.col.b); this.z.push(zone); }
    return this;
  }
  boite(x, y, z, w, h, d, col, zone, ry) { return this.met(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, col, zone, 0, ry || 0); }
  cyl(x, y, z, r, h, col, zone, r2 = r, n = 14) { return this.met(new THREE.CylinderGeometry(r2, r, h, n), x, y + h / 2, z, col, zone); }
  dome(x, y, z, r, col, zone, k = 1) { return this.met(new THREE.SphereGeometry(r, 16, 7, 0, 6.2832, 0, 1.5708).scale(1, k, 1), x, y, z, col, zone); }
  boule(x, y, z, r, col, zone) { return this.met(new THREE.SphereGeometry(r, 14, 10), x, y, z, col, zone); }
  // toit à deux pentes, faîtage selon x
  toit(x, y, z, w, h, d, col, zone) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2); g.scale(w, h / 1.5, d / 1.732);
    return this.met(g, x, y + h / 3, z, col, zone);
  }
  gelule(x, y, z, r, l, c1, c2, axe = "z", zone = 0) {
    for (const [s, c] of [[-1, c1], [1, c2]]) {
      const g = new THREE.CapsuleGeometry(r, l / 2, 5, 14).translate(0, (s * l) / 4 + s * 0.001, 0), a = g.toNonIndexed(), p = a.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) * s < 0) p.setY(i, 0);
      if (axe === "x") a.rotateZ(Math.PI / 2); if (axe === "z") a.rotateX(Math.PI / 2);
      this.met(a, x, y, z, c, c === "carte" ? 1 : zone);
    }
    return this;
  }
  // fenêtres régulières sur les quatre faces d'un volume centré en (x,z)
  fen(x, y, z, w, h, d, nx, ny, nz, o = {}) {
    const lw = (w / nx) * (o.l || 0.62), lh = (h / ny) * (o.h || 0.6), ld = nz ? (d / nz) * (o.l || 0.62) : 0;
    for (let j = 0; j < ny; j++) {
      const Y = y + ((j + 0.5) * h) / ny - lh / 2;
      for (let i = 0; i < nx; i++) { const X = x - w / 2 + ((i + 0.5) * w) / nx; this.boite(X, Y, z + d / 2, lw, lh, 0.014, TON.verre, 2); if (!o.face) this.boite(X, Y, z - d / 2, lw, lh, 0.014, TON.verre, 2); }
      for (let i = 0; i < nz; i++) { const Z = z - d / 2 + ((i + 0.5) * d) / nz; for (const s of [-1, 1]) this.boite(x + (s * w) / 2, Y, Z, 0.014, lh, ld, TON.verre, 2); }
    }
    return this;
  }
  croix(x, y, z, t, zone = 3, col = 0x2bd98a) { return this.boite(x, y - t / 2, z, t / 3, t, 0.03, col, zone).boite(x, y - t / 6, z, t, t / 3, 0.03, col, zone); }
  // corps de bâtiment : murs, corniche, bandeau de couleur, porte
  corps(x, z, w, h, d, col, o = {}) {
    this.boite(x, 0, z, w + 0.03, 0.035, d + 0.03, TON.gris).boite(x, 0.03, z, w, h - 0.03, d, col);
    this.boite(x, h, z, w + 0.04, 0.035, d + 0.04, o.corniche ?? TON.pierre).boite(x, h + 0.02, z, w - 0.05, 0.02, d - 0.05, TON.toit);
    if (o.bandeau) this.boite(x, o.bandeau, z, w + 0.022, 0.05, d + 0.022, 0xffffff, 1);
    if (o.porte !== undefined) this.boite(x + o.porte, 0.03, z + d / 2, 0.11, 0.16, 0.02, TON.noir).boite(x + o.porte, 0.2, z + d / 2 + 0.04, 0.17, 0.02, 0.09, 0xffffff, 1);
    return this;
  }
  clim(x, y, z) { return this.boite(x, y, z, 0.09, 0.06, 0.07, TON.zinc).cyl(x, y + 0.06, z, 0.025, 0.01, TON.fonce); }
  camion(x, z, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry), a = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c], [bx, bz] = a(-0.04, 0), [cx, cz] = a(0.11, 0);
    this.boite(bx, 0.035, bz, 0.2, 0.12, 0.1, TON.blanc, 0, ry).boite(bx, 0.07, bz, 0.202, 0.035, 0.103, 0xffffff, 1, ry).boite(cx, 0.03, cz, 0.07, 0.085, 0.095, 0xffffff, 1, ry);
    for (const dx of [-0.1, 0.02, 0.11]) for (const dz of [-0.045, 0.045]) { const [wx, wz] = a(dx, dz); this.met(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 8).rotateX(1.5708).rotateY(ry), wx, 0.02, wz, TON.noir); }
    return this;
  }
  // modèle de Tice, ramené à une emprise donnée
  modele(nom, taille, x = 0, y = 0, z = 0, ry = 0) {
    const g = GEO["_" + nom], q = g.toNonIndexed(), p = q.attributes.position, c = q.attributes.color, w = q.attributes.zone, k = Math.cos(ry), s = Math.sin(ry), e = taille / Math.max(MODELES[nom].t[0], MODELES[nom].t[2]);
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i) * e, Z = p.getZ(i) * e;
      this.p.push(x + X * k + Z * s, y + p.getY(i) * e, z - X * s + Z * k); this.c.push(c.getX(i), c.getY(i), c.getZ(i)); this.z.push(w.getX(i));
    }
    return this;
  }
  fini(nom) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute("zone", new THREE.Float32BufferAttribute(this.z, 1));
    g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
    return (GEO[nom] = g);
  }
}
for (const nom in MODELES) {
  const m = MODELES[nom], P = new Int16Array(_b64(m.p)), C = new Uint8Array(_b64(m.c)), n = P.length / 3, g = new THREE.BufferGeometry();
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3), z = new Float32Array(n);
  for (let i = 0; i < n * 3; i++) p[i] = P[i] / 32000;
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) c[i * 3 + j] = Math.pow(C[i * 4 + j] / 255, 2.2); z[i] = C[i * 4 + 3]; }
  g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("zone", new THREE.BufferAttribute(z, 1));
  const I = _b64(m.i); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1)); g.computeVertexNormals();
  GEO["_" + nom] = g;
}
const T = TON;
const PLANS = {
  pharmacie_base: (a) => a.modele("hopital", 1, 0, 0, 0, 0),
  labo_base(a) {
    a.corps(0, 0, 0.72, 0.36, 0.56, T.blanc, { bandeau: 0.3, porte: 0.2 }).fen(-0.1, 0.08, 0, 0.5, 0.2, 0.56, 3, 1, 2);
    a.cyl(-0.12, 0.38, 0, 0.2, 0.08, T.pierre).dome(-0.12, 0.46, 0, 0.2, 0xffffff, 1).boite(-0.12, 0.47, 0.1, 0.05, 0.17, 0.13, T.noir).met(new THREE.CylinderGeometry(0.022, 0.03, 0.2, 10), -0.12, 0.6, 0.15, T.zinc, 0, 0.8);
    a.clim(0.22, 0.39, -0.1).cyl(0.26, 0.39, 0.14, 0.02, 0.16, T.zinc);
  },
  hopital(a) {
    a.corps(0, -0.16, 0.92, 0.78, 0.34, T.blanc, { bandeau: 0.7 }).fen(0, 0.1, -0.16, 0.86, 0.6, 0.34, 8, 4, 3);
    a.corps(-0.3, 0.16, 0.26, 0.5, 0.34, T.creme).fen(-0.3, 0.08, 0.16, 0.24, 0.4, 0.34, 2, 3, 3).corps(0.3, 0.16, 0.26, 0.5, 0.34, T.creme).fen(0.3, 0.08, 0.16, 0.24, 0.4, 0.34, 2, 3, 3);
    a.boite(0, 0.16, 0.1, 0.3, 0.03, 0.22, 0xffffff, 1).boite(0, 0.03, 0.015, 0.2, 0.14, 0.02, T.verre, 2).cyl(-0.12, 0, 0.19, 0.01, 0.17, T.gris).cyl(0.12, 0, 0.19, 0.01, 0.17, T.gris);
    a.cyl(0.24, 0.815, -0.16, 0.13, 0.02, T.fonce, 0, 0.13, 20).boite(0.2, 0.835, -0.16, 0.02, 0.006, 0.12, T.blanc).boite(0.28, 0.835, -0.16, 0.02, 0.006, 0.12, T.blanc).boite(0.24, 0.835, -0.16, 0.08, 0.006, 0.02, T.blanc);
    a.boite(-0.2, 0.8, -0.16, 0.24, 0.2, 0.05, T.blanc).croix(-0.2, 0.9, -0.125, 0.16, 3, 0xff4a3a).camion(0.02, 0.38, 0);
  },
  clinique(a) {
    a.met(new THREE.CylinderGeometry(0.4, 0.4, 0.42, 26, 1, false, -1.5708, 3.1416), 0, 0.21, -0.02, T.blanc).boite(0, 0, -0.14, 0.8, 0.42, 0.24, T.blanc);
    for (const y of [0.1, 0.27]) a.met(new THREE.CylinderGeometry(0.408, 0.408, 0.1, 26, 1, true, -1.4, 2.8), 0, y + 0.03, -0.02, T.verre, 2);
    a.met(new THREE.CylinderGeometry(0.43, 0.43, 0.04, 26, 1, false, -1.5708, 3.1416), 0, 0.44, -0.02, 0xffffff, 1).boite(0, 0.42, -0.14, 0.86, 0.04, 0.28, 0xffffff, 1);
    a.corps(0, -0.14, 0.4, 0.66, 0.24, T.creme).fen(0, 0.46, -0.14, 0.38, 0.18, 0.24, 4, 1, 2).croix(0, 0.8, -0.14, 0.18).clim(0.28, 0.46, -0.14);
  },
  boironelle(a) {
    for (const x of [-0.22, 0.22]) {
      a.boite(x, 0, -0.08, 0.4, 0.06, 0.62, T.bois).boite(x, 0.06, -0.08, 0.36, 0.2, 0.58, T.verre, 2).toit(x, 0.25, -0.08, 0.38, 0.16, 0.62, T.verre, 2);
      for (let i = 0; i < 5; i++) a.boite(x, 0.05, -0.36 + i * 0.14, 0.385, 0.22, 0.014, T.blanc);
      a.boite(x, 0.4, -0.08, 0.39, 0.02, 0.03, 0xffffff, 1);
    }
    for (let i = 0; i < 4; i++) { const x = -0.33 + i * 0.22; a.boite(x, 0, 0.34, 0.17, 0.05, 0.14, T.bois); for (let k = 0; k < 3; k++) a.boule(x - 0.05 + k * 0.05, 0.075, 0.34, 0.034, [0xb48be0, 0xf2c14b, 0x6cbf5a, 0xe5688c][i]); }
  },
  biogaranne(a) {
    a.corps(0.08, 0, 0.62, 0.4, 0.62, T.blanc, { bandeau: 0.33, porte: 0.12 }).fen(0.08, 0.1, 0, 0.58, 0.2, 0.62, 4, 1, 4);
    for (const z of [-0.2, 0.02, 0.24]) a.cyl(-0.34, 0, z, 0.09, 0.44, T.zinc).dome(-0.34, 0.44, z, 0.09, 0xffffff, 1, 0.6);
    a.cyl(0.08, 0.43, 0, 0.19, 0.05, 0xffffff, 1, 0.19, 24).cyl(0.08, 0.47, 0, 0.165, 0.02, T.menthe, 0, 0.165, 24);
    for (const [x, z] of [[0, 0.05], [0.13, -0.04], [0.1, 0.09], [0.05, -0.08]]) a.boule(x, 0.49, z, 0.022, 0x4fae6b);
  },
  fabrication(a) {
    a.corps(0, 0.02, 0.86, 0.3, 0.6, T.brique, { porte: -0.3 }).fen(0.08, 0.08, 0.02, 0.6, 0.16, 0.6, 5, 1, 4);
    for (let i = 0; i < 4; i++) a.met(new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateX(-1.5708).scale(0.125, 0.11, 0.58), -0.31 + i * 0.207, 0.38, 0.02, T.zinc).boite(-0.235 + i * 0.207, 0.33, 0.02, 0.012, 0.12, 0.5, T.verre, 2);
    a.gelule(0.0, 0.62, -0.05, 0.1, 0.32, "carte", T.blanc, "x").boite(-0.12, 0.44, -0.05, 0.03, 0.12, 0.05, T.fonce).boite(0.12, 0.44, -0.05, 0.03, 0.12, 0.05, T.fonce);
  },
  recherche(a) {
    a.corps(0, 0, 0.84, 0.14, 0.7, T.pierre, { porte: 0 });
    for (const [x, z, w, h, d] of [[-0.2, -0.08, 0.34, 0.96, 0.34], [0.2, 0.04, 0.3, 0.66, 0.36]]) {
      a.boite(x, 0.16, z, w, h, d, T.verre, 2);
      for (let i = 0; i <= 5; i++) a.boite(x, 0.16 + (h * i) / 5, z, w + 0.02, 0.018, d + 0.02, i % 5 ? T.blanc : 0xffffff, i % 5 ? 0 : 1);
      for (const s of [-1, 0, 1]) a.boite(x + (s * w) / 2.03, 0.16, z, 0.014, h, d + 0.024, T.blanc);
    }
    a.boite(0.0, 0.5, -0.02, 0.2, 0.09, 0.12, T.verre, 2).cyl(-0.2, 1.14, -0.08, 0.008, 0.22, T.fonce).clim(0.2, 0.84, 0.04);
  },
  biotech(a) {
    a.corps(-0.16, -0.06, 0.48, 0.5, 0.6, T.fonce, { bandeau: 0.42, porte: 0.1 }).fen(-0.16, 0.1, -0.06, 0.46, 0.28, 0.6, 3, 2, 4);
    for (const [x, z, h] of [[0.2, -0.22, 0.72], [0.38, -0.2, 0.56], [0.22, 0.02, 0.6], [0.38, 0.06, 0.44]]) {
      a.cyl(x, 0.04, z, 0.082, h, 0xdfe6ea).dome(x, h + 0.04, z, 0.082, 0xdfe6ea).cyl(x, h * 0.55, z, 0.086, 0.05, 0xffffff, 1).cyl(x, h + 0.1, z, 0.012, 0.06, T.fonce);
    }
    a.met(new THREE.TorusGeometry(0.12, 0.014, 6, 14, 3.1416), 0.3, 0.6, -0.21, T.or).boite(0.05, 0.3, 0.02, 0.24, 0.022, 0.022, T.or).boite(0.05, 0.24, 0.06, 0.24, 0.022, 0.022, T.or);
    a.boite(0.29, 0, 0.32, 0.26, 0.04, 0.16, T.gris).cyl(0.23, 0.04, 0.32, 0.045, 0.1, T.or).cyl(0.35, 0.04, 0.32, 0.045, 0.1, T.or);
  },
  startup(a) {
    a.modele("appart", 0.62, -0.14, 0, -0.04);
    a.boite(0.33, 0, 0.12, 0.26, 0.03, 0.34, T.gris).cyl(0.33, 0.12, 0.12, 0.062, 0.34, T.blanc).met(new THREE.ConeGeometry(0.062, 0.15, 14), 0.33, 0.535, 0.12, 0xffffff, 1).cyl(0.33, 0.08, 0.12, 0.05, 0.05, T.fonce, 0, 0.035);
    for (let i = 0; i < 3; i++) a.met(new THREE.BoxGeometry(0.012, 0.13, 0.09).translate(0, 0, 0.085), 0.33, 0.13, 0.12, 0xffffff, 1, 0, i * 2.094);
    a.boule(0.33, 0.36, 0.175, 0.024, T.verre, 2).boite(0.24, 0.03, 0.12, 0.02, 0.44, 0.02, T.orange);
  },
  labo_innov(a) {
    a.corps(-0.12, 0, 0.56, 0.34, 0.66, T.blanc, { porte: 0.1 }).fen(-0.12, 0.08, 0, 0.54, 0.22, 0.66, 3, 1, 4, { l: 0.8 }).boite(-0.06, 0.37, -0.04, 0.6, 0.2, 0.44, T.verre, 2).boite(-0.06, 0.57, -0.04, 0.66, 0.03, 0.5, 0xffffff, 1);
    for (let i = 0; i < 15; i++) {
      const t = i * 0.5, y = 0.06 + i * 0.05, x = Math.cos(t) * 0.075, z = Math.sin(t) * 0.075;
      a.boule(0.32 + x, y, 0.2 + z, 0.024, 0xffffff, 1).boule(0.32 - x, y, 0.2 - z, 0.024, T.blanc);
      if (i % 2) a.met(new THREE.CylinderGeometry(0.007, 0.007, 0.15, 5).rotateZ(1.5708), 0.32, y, 0.2, T.or, 0, 0, -t);
    }
    a.cyl(0.32, 0, 0.2, 0.12, 0.04, T.pierre);
  },
  centre_essais(a) {
    a.modele("store2", 0.7, -0.08, 0, -0.06);
    a.boite(0.33, 0, 0.16, 0.2, 0.05, 0.42, T.bois).boite(0.33, 0.2, 0.16, 0.13, 0.02, 0.42, T.bois);
    [0xe5688c, 0x6fd0c0, 0xf2c14b].forEach((c, i) => a.cyl(0.33, 0.05, 0.03 + i * 0.13, 0.04, 0.2, c, 3).cyl(0.33, 0.25, 0.03 + i * 0.13, 0.04, 0.1, 0xdfeff2).cyl(0.33, 0.35, 0.03 + i * 0.13, 0.05, 0.015, T.blanc));
  },
  pharma_vdg(a) { a.modele("pharmacie", 0.95).croix(0, 0.1, 0.36, 0.12); },
  usine_gerbet(a) {
    a.corps(-0.04, 0.06, 0.8, 0.32, 0.56, T.brique, { bandeau: 0.26, porte: 0.24 }).fen(-0.08, 0.08, 0.06, 0.6, 0.15, 0.56, 5, 1, 4).corps(-0.24, -0.02, 0.32, 0.56, 0.4, T.brique).fen(-0.24, 0.38, -0.02, 0.3, 0.14, 0.4, 3, 1, 3);
    for (const [x, z, h] of [[0.12, -0.28, 0.98], [0.32, -0.28, 0.84]]) a.cyl(x, 0, z, 0.07, h, T.brique, 0, 0.05).cyl(x, h - 0.14, z, 0.054, 0.07, T.blanc).cyl(x, h - 0.02, z, 0.058, 0.03, 0xffffff, 1);
    a.boite(0.16, 0.35, 0.08, 0.2, 0.07, 0.2, T.zinc).met(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10).rotateX(1.5708), 0.12, 0.44, -0.1, T.zinc);
  },
  grossiste(a) {
    a.boite(0, 0, -0.08, 0.92, 0.04, 0.66, T.gris).boite(0, 0.04, -0.08, 0.86, 0.32, 0.6, T.creme).met(new THREE.CylinderGeometry(0.44, 0.44, 0.6, 24, 1, false, -0.79, 1.58).rotateX(-1.5708).scale(0.97, 0.62, 1), 0, 0.175, -0.08, 0xffffff, 1);
    for (const x of [-0.27, 0, 0.27]) a.boite(x, 0.04, 0.225, 0.19, 0.2, 0.02, T.zinc).boite(x, 0.25, 0.25, 0.21, 0.02, 0.07, T.fonce);
    a.camion(0.27, 0.37, 1.5708); for (const [x, y] of [[-0.3, 0], [-0.2, 0], [-0.25, 0.08]]) a.boite(x, y, 0.38, 0.085, 0.08, 0.085, T.bois);
  },
  ceropharm(a) {
    a.boite(0, 0, 0, 0.94, 0.035, 0.88, T.gris); const C = [T.rouge, T.bleu, T.orange, T.menthe, T.blanc];
    let n = 0; for (const [x, z, h] of [[-0.3, -0.26, 3], [-0.3, -0.12, 2], [-0.3, 0.02, 1], [0.04, -0.26, 2], [0.04, -0.12, 3]])
      for (let i = 0; i < h; i++) { const c = n % 3 === 0; a.boite(x, 0.035 + i * 0.115, z, 0.3, 0.11, 0.12, c ? 0xffffff : C[n % 5], c ? 1 : 0); for (let k = 0; k < 6; k++) a.boite(x - 0.125 + k * 0.05, 0.045 + i * 0.115, z + 0.06, 0.012, 0.09, 0.006, T.noir); n++; }
    for (const x of [0.28, 0.42]) a.boite(x, 0.03, 0.3, 0.025, 0.72, 0.025, T.orange).boite(x, 0.03, -0.1, 0.025, 0.72, 0.025, T.orange);
    a.boite(0.35, 0.74, 0.1, 0.19, 0.04, 0.46, T.orange).boite(-0.02, 0.77, 0.12, 0.9, 0.04, 0.05, 0xffffff, 1).boite(0.35, 0.79, 0.12, 0.14, 0.1, 0.12, T.blanc).boite(-0.2, 0.42, 0.12, 0.008, 0.36, 0.008, T.noir).boite(-0.2, 0.32, 0.12, 0.26, 0.1, 0.11, T.bleu).camion(-0.14, 0.32, 0);
  },
  distributeur(a) {
    a.corps(0, -0.16, 0.88, 0.34, 0.46, T.zinc, { bandeau: 0.27 }).fen(0.26, 0.08, -0.16, 0.3, 0.16, 0.46, 2, 1, 0, { face: 1 });
    for (const x of [-0.3, -0.08]) a.boite(x, 0.03, 0.075, 0.18, 0.19, 0.02, T.blanc);
    a.camion(-0.3, 0.24, 1.5708).camion(-0.08, 0.24, 1.5708).camion(0.24, 0.3, 0).boite(0.3, 0.36, -0.2, 0.2, 0.12, 0.05, T.blanc).gelule(0.3, 0.55, -0.2, 0.05, 0.16, "carte", T.blanc, "x");
  },
  courtier(a) {
    a.modele("store", 0.86, 0, 0, -0.02); a.boite(0, 0.6, 0.1, 0.62, 0.24, 0.03, T.noir).boite(-0.24, 0.55, 0.1, 0.02, 0.08, 0.02, T.fonce).boite(0.24, 0.55, 0.1, 0.02, 0.08, 0.02, T.fonce);
    [0.05, 0.09, 0.07, 0.13, 0.11, 0.17].forEach((h, i) => a.boite(-0.23 + i * 0.092, 0.625, 0.12, 0.05, h, 0.012, i % 2 ? 0xff5a45 : 0x39e08f, 3));
  },
  centrale(a) { a.modele("store3", 0.8, 0, 0, -0.04).boite(-0.28, 0, 0.42, 0.2, 0.07, 0.1, T.bois).boite(0.26, 0, 0.42, 0.24, 0.07, 0.1, T.bois); for (let i = 0; i < 5; i++) a.boule(0.17 + i * 0.045, 0.08, 0.42, 0.024, [T.rouge, T.or, T.vert, T.orange, T.rouge][i]); },
  cardinalsante(a) {
    a.cyl(0, 0, -0.04, 0.44, 0.04, T.gris, 0, 0.44, 30).cyl(0, 0.04, -0.04, 0.38, 0.26, T.creme, 0, 0.38, 30).cyl(0, 0.13, -0.04, 0.385, 0.1, T.verre, 2, 0.385, 30).cyl(0, 0.3, -0.04, 0.42, 0.045, 0xffffff, 1, 0.4, 30);
    a.met(new THREE.ConeGeometry(0.38, 0.16, 30), 0, 0.425, -0.04, T.zinc).cyl(0, 0.44, -0.04, 0.06, 0.26, T.blanc).boule(0, 0.74, -0.04, 0.07, 0xffffff, 1).camion(-0.24, 0.36, 0.5).camion(0.24, 0.36, 2.64);
  },
  rachat(a) {
    a.corps(0, 0, 0.7, 0.2, 0.66, T.pierre, { porte: 0 }).boite(0, 0.22, 0, 0.42, 1.0, 0.42, T.fonce).fen(0, 0.26, 0, 0.4, 0.92, 0.42, 4, 8, 4, { h: 0.55 }).boite(0, 1.22, 0, 0.46, 0.04, 0.46, 0xffffff, 1);
    a.met(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 28).rotateX(1.5708), 0, 1.45, 0, T.or, 0).met(new THREE.CylinderGeometry(0.13, 0.13, 0.052, 28).rotateX(1.5708), 0, 1.45, 0, 0xffd870, 3).boite(0, 1.24, 0, 0.06, 0.06, 0.06, T.fonce);
  },
  fusion(a) {
    a.corps(0, 0, 0.88, 0.14, 0.6, T.pierre, { porte: 0 });
    for (const [x, c] of [[-0.25, T.verre], [0.25, T.verre]]) { a.boite(x, 0.16, 0, 0.27, 1.18, 0.3, T.blanc).fen(x, 0.2, 0, 0.25, 1.1, 0.3, 3, 10, 3, { l: 0.72 }).boite(x, 1.34, 0, 0.3, 0.04, 0.33, 0xffffff, 1); }
    a.boite(0, 0.84, 0, 0.26, 0.13, 0.16, T.verre, 2).boite(0, 0.82, 0, 0.26, 0.022, 0.2, 0xffffff, 1).boite(0, 0.97, 0, 0.26, 0.022, 0.2, 0xffffff, 1).cyl(-0.25, 1.38, 0, 0.01, 0.2, T.zinc);
  },
  opa(a) {
    a.corps(0, 0, 0.66, 0.12, 0.66, T.noir, { corniche: T.fonce });
    a.met(new THREE.CylinderGeometry(0.15, 0.36, 1.2, 4).rotateY(0.7854), 0, 0.74, 0, T.noir);
    for (let i = 0; i < 7; i++) { const r = 0.352 - i * 0.026; a.met(new THREE.CylinderGeometry(r - 0.012, r, 0.055, 4, 1, true).rotateY(0.7854), 0, 0.24 + i * 0.15, 0, T.verre, 2); }
    a.met(new THREE.ConeGeometry(0.15, 0.42, 4).rotateY(0.7854), 0, 1.55, 0, 0xffffff, 1).boule(0, 1.77, 0, 0.03, 0xff5a45, 3);
  },
  lobbying(a) {
    a.boite(0, 0, 0, 0.94, 0.05, 0.78, T.pierre).boite(0, 0.05, 0, 0.88, 0.04, 0.72, T.pierre).boite(0, 0.09, -0.06, 0.72, 0.36, 0.5, T.creme).fen(0, 0.14, -0.06, 0.7, 0.26, 0.5, 5, 1, 3);
    for (let i = 0; i < 6; i++) a.cyl(-0.35 + i * 0.14, 0.09, 0.28, 0.027, 0.36, T.blanc, 0, 0.022).boite(-0.35 + i * 0.14, 0.44, 0.28, 0.065, 0.02, 0.065, T.blanc);
    a.boite(0, 0.46, 0.02, 0.86, 0.05, 0.66, 0xffffff, 1).toit(0, 0.51, 0.02, 0.84, 0.15, 0.66, T.pierre).cyl(0, 0.56, -0.02, 0.17, 0.14, T.blanc, 0, 0.17, 20).dome(0, 0.7, -0.02, 0.17, 0xffffff, 1).cyl(0, 0.86, -0.02, 0.012, 0.14, T.or);
  },
  brevet_vol(a) {
    a.corps(0, -0.04, 0.78, 0.5, 0.6, 0x6f6a78, { bandeau: 0.43 }).fen(0, 0.3, -0.04, 0.74, 0.1, 0.6, 6, 1, 4);
    a.met(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 26).rotateX(1.5708), 0, 0.2, 0.28, T.zinc).met(new THREE.TorusGeometry(0.13, 0.014, 8, 26), 0, 0.2, 0.32, T.or);
    for (let i = 0; i < 3; i++) a.met(new THREE.BoxGeometry(0.2, 0.018, 0.018), 0, 0.2, 0.33, T.fonce, 0, 0, 0, i * 1.047);
    a.boite(-0.08, 0.53, -0.04, 0.24, 0.32, 0.02, T.creme, 0, 0.2).boite(0.12, 0.53, -0.1, 0.24, 0.26, 0.02, T.creme, 0, -0.25); for (let i = 0; i < 4; i++) a.boite(-0.077, 0.6 + i * 0.055, -0.028, 0.16, 0.016, 0.01, 0xffffff, 1, 0.2);
  },
  espionnage(a) {
    a.corps(0, 0, 0.6, 0.74, 0.56, 0x55606a, { porte: 0.14 }).fen(0, 0.24, 0, 0.58, 0.46, 0.56, 6, 4, 5, { h: 0.34, l: 0.8 });
    for (const [x, z, r, ry] of [[-0.13, 0.1, 0.17, 0.5], [0.17, -0.12, 0.12, -0.7]]) a.cyl(x, 0.76, z, 0.014, 0.13, T.zinc).met(new THREE.SphereGeometry(r, 18, 6, 0, 6.2832, 0, 1.0).scale(1, 0.6, 1).translate(0, -r * 0.6, 0).rotateX(3.1416 + 0.95), x, 0.95, z, 0xffffff, 1, 0, ry).boule(x + Math.sin(ry) * r * 0.75, 1.0, z + Math.cos(ry) * r * 0.75, 0.018, 0xff5a45, 3);
    a.cyl(0.2, 0.76, 0.18, 0.012, 0.46, T.zinc).boite(0.2, 1.05, 0.18, 0.14, 0.012, 0.012, T.zinc).boite(0.2, 1.13, 0.18, 0.09, 0.012, 0.012, T.zinc);
  },
  mylanotek(a) {
    a.boite(0, 0, 0, 0.9, 0.06, 0.8, T.pierre).boite(0, 0.06, -0.05, 0.76, 0.6, 0.58, T.creme).fen(0, 0.12, -0.05, 0.74, 0.46, 0.58, 5, 3, 4).boite(0, 0.66, -0.03, 0.84, 0.05, 0.68, 0xffffff, 1);
    for (const x of [-0.34, -0.12, 0.12, 0.34]) a.cyl(x, 0.06, 0.29, 0.036, 0.6, T.blanc, 0, 0.03);
    a.corps(0, -0.05, 0.46, 0.2, 0.4, T.creme); a.boite(0, 0.7, -0.05, 0.46, 0.2, 0.4, T.creme).cyl(0, 0.9, -0.05, 0.19, 0.06, T.blanc, 0, 0.19, 22).dome(0, 0.96, -0.05, 0.19, T.or, 0, 1.1).cyl(0, 1.15, -0.05, 0.03, 0.08, T.or).boule(0, 1.25, -0.05, 0.03, 0xffd870, 3);
  },
  // monuments : deux fois plus larges
  gare(a) {
    a.boite(0, 0, 0, 2.1, 0.05, 1.7, T.gris).corps(0, 0.32, 1.7, 0.56, 0.5, T.creme, { bandeau: 0.47 }).fen(0, 0.1, 0.32, 1.6, 0.34, 0.5, 9, 1, 2, { l: 0.55, h: 0.9 });
    a.corps(0, 0.34, 0.56, 0.8, 0.56, T.creme).met(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 26, 1, false, -1.5708, 3.1416).rotateX(-1.5708), 0, 0.36, 0.63, T.verre, 2).boite(0, 0.05, 0.63, 0.36, 0.32, 0.03, T.verre, 2).toit(0, 0.83, 0.34, 0.62, 0.2, 0.64, T.zinc);
    a.boite(-0.62, 0.55, 0.34, 0.26, 0.72, 0.26, T.creme).boite(-0.62, 1.27, 0.34, 0.32, 0.05, 0.32, 0xffffff, 1).met(new THREE.ConeGeometry(0.21, 0.36, 4).rotateY(0.7854), -0.62, 1.5, 0.34, T.zinc);
    a.met(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 22).rotateX(1.5708), -0.62, 1.08, 0.475, 0xfff2cf, 3).boite(-0.62, 1.08, 0.49, 0.012, 0.075, 0.01, T.noir).boite(-0.595, 1.074, 0.49, 0.05, 0.012, 0.01, T.noir);
    for (let i = 0; i < 9; i++) a.met(new THREE.TorusGeometry(0.42, 0.017, 5, 16, 3.1416).rotateY(1.5708), -0.88 + i * 0.22, 0.32, -0.36, 0xffffff, 1);
    a.met(new THREE.CylinderGeometry(0.42, 0.42, 1.78, 20, 1, true, 0.35, 0.95).rotateZ(1.5708), 0, 0.32, -0.36, T.zinc);
    for (const z of [-0.2, -0.52]) { a.boite(0, 0.05, z - 0.05, 2.1, 0.02, 0.015, T.fonce).boite(0, 0.05, z + 0.05, 2.1, 0.02, 0.015, T.fonce); }
    a.boite(0, 0.05, -0.36, 1.9, 0.07, 0.1, T.pierre);
  },
  cc(a) {
    a.boite(0, 0, 0, 2.1, 0.05, 1.7, T.gris).boite(-0.5, 0.05, -0.12, 0.98, 0.62, 1.2, T.blanc).boite(0.5, 0.05, -0.12, 0.98, 0.5, 1.2, T.creme).fen(-0.5, 0.1, -0.12, 0.96, 0.52, 1.2, 5, 2, 6, { l: 0.8 }).fen(0.5, 0.1, -0.12, 0.96, 0.4, 1.2, 5, 1, 6, { l: 0.86, h: 0.8 });
    a.boite(-0.5, 0.67, -0.12, 1.02, 0.05, 1.24, 0xffffff, 1).boite(0.5, 0.55, -0.12, 1.02, 0.05, 1.24, 0xffffff, 1);
    a.met(new THREE.CylinderGeometry(0.34, 0.34, 1.42, 24, 1, false, -1.5708, 3.1416).rotateX(-1.5708), 0, 0.5, -0.04, T.verre, 2).boite(0, 0.05, 0.6, 0.68, 0.46, 0.14, T.verre, 2);
    for (let i = 0; i < 7; i++) a.met(new THREE.TorusGeometry(0.345, 0.013, 5, 18, 3.1416), 0, 0.5, -0.74 + i * 0.236, T.blanc);
    a.boite(0.62, 0.6, 0.42, 0.6, 0.24, 0.05, T.noir).gelule(0.45, 0.72, 0.45, 0.055, 0.14, T.rouge, T.blanc, "x", 3).boite(0.72, 0.67, 0.45, 0.28, 0.035, 0.012, 0xffc861, 3).boite(0.72, 0.74, 0.45, 0.28, 0.035, 0.012, 0xffc861, 3);
    for (let i = 0; i < 6; i++) a.boite(-0.85 + i * 0.16, 0.36, 0.52, 0.15, 0.03, 0.14, i % 2 ? T.blanc : 0xffffff, i % 2 ? 0 : 1); a.cyl(0, 0.05, 0.76, 0.1, 0.06, T.pierre).dome(0, 0.1, 0.76, 0.09, T.vert);
  },
  parc(a) {
    a.cyl(0, 0, 0, 1.02, 0.05, 0x7fb06a, 0, 1.02, 36).cyl(0, 0.03, 0, 0.62, 0.035, T.pierre, 0, 0.62, 30).cyl(-0.62, 0.05, 0.5, 0.24, 0.02, 0x4fb3d9, 2, 0.24, 20);
    for (const s of [-1, 1]) { for (const k of [-1, 1]) a.met(new THREE.CylinderGeometry(0.03, 0.04, 1.32, 8), k * 0.26, 0.66, s * 0.15, T.blanc, 0, 0, 0, k * 0.4); a.met(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 16).rotateX(1.5708), 0, 1.25, s * 0.15, 0xffffff, 1); }
    a.boite(0.62, 0.05, 0.5, 0.26, 0.2, 0.2, T.creme).toit(0.62, 0.25, 0.5, 0.32, 0.13, 0.28, 0xffffff, 1);
    for (let i = 0; i < 9; i++) { const g = i * 0.7 + 0.3, r = 0.86; a.cyl(Math.cos(g) * r, 0.05, Math.sin(g) * r, 0.02, 0.12, T.bois).boule(Math.cos(g) * r, 0.24, Math.sin(g) * r, 0.09 + (i % 3) * 0.02, i % 2 ? 0x5f9e4c : 0x79b65a); }
  },
  roue(a) { // partie tournante, centrée sur l'axe
    for (const z of [-0.09, 0.09]) { a.met(new THREE.TorusGeometry(0.98, 0.024, 6, 44), 0, 0, z, 0xffffff, 1).met(new THREE.TorusGeometry(0.72, 0.012, 5, 40), 0, 0, z, T.blanc); for (let i = 0; i < 12; i++) { const g = (i * Math.PI) / 6; a.met(new THREE.BoxGeometry(0.98, 0.013, 0.013).translate(0.49, 0, 0), 0, 0, z, T.blanc, 0, 0, 0, g).boule(Math.cos(g + 0.26) * 0.98, Math.sin(g + 0.26) * 0.98, z * 1.3, 0.026, i % 2 ? 0xffc861 : 0xff7a5c, 3); } }
    a.met(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 12).rotateX(1.5708), 0, 0, 0, T.fonce);
  },
  nacelle(a) { a.gelule(0, -0.12, 0, 0.075, 0.1, "carte", T.blanc, "y").cyl(0, -0.03, 0, 0.008, 0.04, T.fonce); },
  radio(a) {
    a.boite(0, 0, 0, 1.7, 0.05, 1.5, T.gris).corps(0, 0.18, 1.2, 0.34, 0.8, T.blanc, { bandeau: 0.27, porte: 0 }).fen(0, 0.09, 0.18, 1.16, 0.17, 0.8, 8, 1, 5);
    const h = 2.3; for (const x of [-1, 1]) for (const z of [-1, 1]) a.met(new THREE.CylinderGeometry(0.022, 0.034, h, 6), x * 0.13, 0.36 + h / 2, z * 0.13, 0xffffff, 1, -z * 0.045, 0, x * 0.045);
    for (let i = 0; i < 9; i++) { const y = 0.46 + i * 0.235, w = 0.36 - i * 0.021; a.boite(0, y, 0, w, 0.016, w, i % 2 ? T.blanc : 0xffffff, i % 2 ? 0 : 1); for (const r of [0, 1.5708]) a.met(new THREE.BoxGeometry(w * 1.32, 0.012, 0.012), Math.sin(r) * w / 2, y + 0.12, Math.cos(r) * w / 2, T.blanc, 0, 0, r, 0.72); }
    a.cyl(0, 1.75, 0, 0.27, 0.05, T.blanc, 0, 0.31, 24).cyl(0, 1.8, 0, 0.27, 0.16, T.verre, 2, 0.27, 24).cyl(0, 1.96, 0, 0.32, 0.04, 0xffffff, 1, 0.26, 24).cyl(0, 2.6, 0, 0.018, 0.62, T.blanc, 0, 0.008).boule(0, 3.24, 0, 0.045, 0xff4a3a, 3);
  },
  parabole(a) { a.met(new THREE.SphereGeometry(0.36, 22, 7, 0, 6.2832, 0, 1.05).scale(1, 0.55, 1).translate(0, -0.2, 0).rotateX(3.1416 + 1.05), 0, 0.2, 0, T.blanc).cyl(0, 0, 0, 0.03, 0.16, T.fonce).met(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 5).rotateX(1.05), 0, 0.27, 0.11, T.fonce).boule(0, 0.33, 0.23, 0.028, 0xff4a3a, 3); },
  train(a) { for (let i = 0; i < 4; i++) { const x = 0.45 - i * 0.31; a.boite(x, 0.05, 0, 0.29, 0.13, 0.11, i ? T.blanc : 0xffffff, i ? 0 : 1).boite(x, 0.11, 0, 0.25, 0.045, 0.114, T.verre, 2).boite(x, 0.18, 0, 0.27, 0.015, 0.09, T.gris).boite(x, 0.03, 0, 0.2, 0.03, 0.08, T.noir); } },
  // décor
  arbre(a) { a.cyl(0, 0, 0, 0.026, 0.16, T.bois, 0, 0.018, 6); for (const [x, y, z, r] of [[0, 0.27, 0, 0.13], [0.07, 0.22, 0.04, 0.085], [-0.06, 0.23, -0.04, 0.09], [0.01, 0.35, 0.01, 0.085]]) a.met(new THREE.IcosahedronGeometry(r, 1), x, y, z, 0xffffff, 1); },
  sapin(a) { a.cyl(0, 0, 0, 0.024, 0.1, T.bois, 0, 0.02, 6); for (let i = 0; i < 3; i++) a.met(new THREE.ConeGeometry(0.145 - i * 0.034, 0.2, 8), 0, 0.17 + i * 0.1, 0, 0xffffff, 1, 0, i); },
  buisson(a) { for (const [x, z, r] of [[0, 0, 0.075], [0.08, 0.02, 0.055], [-0.07, 0.03, 0.06]]) a.met(new THREE.IcosahedronGeometry(r, 1), x, r * 0.7, z, 0xffffff, 1); },
  piece(a) { a.met(new THREE.CylinderGeometry(0.13, 0.13, 0.034, 22).rotateX(1.5708), 0, 0, 0, 0xffb92e).met(new THREE.TorusGeometry(0.125, 0.016, 6, 22), 0, 0, 0, 0xffd878).boite(-0.02, -0.055, 0, 0.022, 0.11, 0.046, 0xffe9a8).boite(0.02, 0.035, 0, 0.06, 0.02, 0.046, 0xffe9a8).boite(0.02, -0.055, 0, 0.06, 0.02, 0.046, 0xffe9a8); },
  passant(a) { a.met(new THREE.CapsuleGeometry(0.026, 0.05, 3, 8), 0, 0.075, 0, 0xffffff, 1).boule(0, 0.145, 0, 0.022, 0xe0ac86).boite(-0.012, 0, 0, 0.016, 0.04, 0.018, T.fonce).boite(0.012, 0, 0, 0.016, 0.04, 0.018, T.fonce); },
  bateau(a) { a.met(new THREE.SphereGeometry(0.3, 14, 6, 0, 6.2832, 1.5708, 1.5708).scale(1, 0.5, 0.42), 0, 0.12, 0, T.blanc).boite(0, 0.12, 0, 0.42, 0.02, 0.18, T.bois).cyl(0.02, 0.12, 0, 0.01, 0.72, T.bois); const v = new THREE.BufferGeometry(); v.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0.62, 0, -0.27, 0, 0.05, 0.04, 0, 0, 0.26, 0.02, 0.04, 0.04, 0.52, 0], 3)); a.met(v, 0, 0.2, 0, 0xffffff, 1); },
  dirigeable(a) { a.gelule(0, 0, 0, 0.5, 1.5, T.rouge, T.blanc, "x").boite(0, -0.68, 0, 0.6, 0.18, 0.24, T.creme).boite(0, -0.62, 0, 0.62, 0.07, 0.25, T.verre, 2); for (let i = 0; i < 4; i++) a.met(new THREE.BoxGeometry(0.34, 0.4, 0.03).translate(0, 0.55, 0), -0.98, 0, 0, T.rouge, 0, (i * Math.PI) / 2 + 0.785); },
  mouette(a) { const v = new THREE.BufferGeometry(); v.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.06, 0, 0, -0.05, 0.2, 0.05, -0.03, 0, 0, 0.06, -0.2, 0.05, -0.03, 0, 0, -0.05], 3)); a.met(v, 0, 0, 0, 0xffffff); },
};
for (const k in PLANS) { const a = new Atelier(); PLANS[k](a); a.fini(k); }
