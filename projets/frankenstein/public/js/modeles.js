'use strict';
/* =======================================================================
   MODÈLES — tout est construit par le code : ni fichier 3D, ni image.
   Repère d'un poste : une case (1 × 1), origine au sol, +z vers la caméra.
   Les pièces animées portent userData.vif = true : elles échappent à la
   fusion et le jeu les retrouve par les mêmes clés qu'avant
   (pilon, flamme, liquide, vitre, arcs).
   ======================================================================= */
function mat(c, r, m) {
  return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.82 : r, metalness: m || 0 });
}
/* Matière qui émet sa propre lumière (alimente le bloom). f = intensité. */
function lueur(c, f) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f || 3) });
  m.userData.lueur = 0.001;           // autorise la fusion (la couleur porte déjà l'intensité)
  return m;
}
const vif = (o) => { o.userData.vif = true; return o; };
const pose = (m, x, y, z, rx, ry, rz) => { m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); return m; };
const enMat = (c, r, m) => (c && c.isMaterial) ? c : mat(c, r, m);
/* Boîte à arêtes adoucies : c'est l'arête qui accroche la lumière et donne l'épaisseur */
function boite(w, h, d, c, r, m, arrondi) {
  const a = Math.min(arrondi === undefined ? 0.03 : arrondi, w * 0.45, h * 0.45, d * 0.45);
  return new THREE.Mesh(new THREE.RoundedBoxGeometry(w, h, d, 2, a), enMat(c, r === undefined ? 0.85 : r, m === undefined ? 0.02 : m));
}
const cyl = (rt, rb, h, c, r, m, seg, ouvert) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16, 1, !!ouvert), enMat(c, r, m));
const sph = (R, c, r, m, sx, sy, sz) => { const s = new THREE.Mesh(new THREE.SphereGeometry(R, 18, 14), enMat(c, r, m)); if (sx) s.scale.set(sx, sy, sz); return s; };
const tore = (R, t, c, r, m, arc) => new THREE.Mesh(new THREE.TorusGeometry(R, t, 8, 22, arc || Math.PI * 2), enMat(c, r, m));
const tour = (pts, c, r, m, seg) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg || 20), enMat(c, r, m));
const tuyau = (pts, R, c, r, m) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), 14, R, 8), enMat(c, r, m));
const ROT90 = Math.PI / 2;

const C_BOIS = 0x7a5232, C_BOIS_S = 0x4a3220, C_FER = 0x5b6068, C_LAITON = 0xd9a94a, C_CUIVRE = 0xd0794a, C_PIERRE = 0x8b8d92, C_OS = 0xe6dcc0;

/* Halo additif : simule la lueur d'une flamme sans ajouter de lumière réelle */
let texHaloFx = null;
function halo(c, taille, force) {
  if (!texHaloFx) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.42)'); gr.addColorStop(0.6, 'rgba(255,255,255,.09)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    texHaloFx = new THREE.CanvasTexture(cv);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHaloFx, color: new THREE.Color(c).multiplyScalar(force || 0.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(taille);
  return vif(s);
}

/* ============================== POSTES ============================== */
const Modeles = {

  tombe(p, couleur, graine) {
    const g = new THREE.Group(), r = rngSol(graine);
    // Bordure de pierre et tertre fraîchement remué
    [[0, 0.46, 0.94, 0.1], [0, -0.44, 0.94, 0.12]].forEach(([x, z, w, h]) => g.add(pose(boite(w, h, 0.09, C_PIERRE, 0.95), x, h / 2, z)));
    [-0.43, 0.43].forEach(x => g.add(pose(boite(0.09, 0.11, 0.86, C_PIERRE, 0.95), x, 0.055, 0)));
    g.add(pose(sph(0.44, 0x4b3524, 1, 0, 0.88, 0.5, 0.86), 0, 0.04, 0.04));
    for (let i = 0; i < 9; i++) g.add(pose(new THREE.Mesh(new THREE.DodecahedronGeometry(0.035 + r() * 0.05), mat(i % 2 ? 0x5c422d : 0x3a291b, 1)), (r() - 0.5) * 0.66, 0.17 + r() * 0.05, (r() - 0.5) * 0.6 + 0.05));
    if (p === 0) {                       // Vagabond : une croix de planches, de guingois
      const croix = new THREE.Group();
      croix.add(pose(boite(0.1, 0.92, 0.07, C_BOIS, 0.95, 0, 0.015), 0, 0.46, 0), pose(boite(0.5, 0.1, 0.07, 0x86603c, 0.95, 0, 0.015), 0, 0.66, 0.012, 0, 0, 0.07));
      croix.add(pose(tore(0.065, 0.016, 0xb99a62, 1), 0, 0.66, 0.02));
      g.add(pose(croix, 0, 0.02, -0.33, -0.08, 0, -0.09));
    } else if (p === 1) {                // Soldat : stèle cintrée et sabre planté
      g.add(pose(boite(0.56, 0.62, 0.13, C_PIERRE, 0.92), 0, 0.33, -0.36));
      g.add(pose(cyl(0.28, 0.28, 0.13, C_PIERRE, 0.92, 0, 24), 0, 0.64, -0.36, ROT90));
      const sabre = new THREE.Group();
      sabre.add(pose(boite(0.045, 0.6, 0.014, 0xcfd6dc, 0.25, 0.9, 0.006), 0, 0.3, 0), pose(boite(0.2, 0.035, 0.05, C_LAITON, 0.35, 0.9), 0, 0.61, 0), pose(cyl(0.022, 0.026, 0.15, 0x3a2418, 0.8), 0, 0.7, 0), pose(sph(0.034, C_LAITON, 0.3, 0.9), 0, 0.79, 0));
      g.add(pose(sabre, 0.27, 0.1, -0.14, 0.12, 0.3, -0.2));
    } else {                             // Noble : obélisque de marbre et urne
      g.add(pose(boite(0.5, 0.16, 0.26, 0xd9d6e0, 0.35), 0, 0.12, -0.34), pose(boite(0.4, 0.1, 0.2, 0xc9c5d4, 0.35), 0, 0.25, -0.34));
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.62, 4), mat(0xdedbe6, 0.3)); g.add(pose(ob, 0, 0.6, -0.34, 0, Math.PI / 4));
      g.add(pose(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.12, 4), mat(C_LAITON, 0.3, 0.9)), 0, 0.97, -0.34, 0, Math.PI / 4));
    }
    // Ruban du donneur : même couleur que sur les contrats
    g.add(pose(boite(0.46, 0.075, 0.03, couleur, 0.5), 0, p === 2 ? 0.25 : 0.42, p === 2 ? -0.225 : -0.275, 0, 0, 0.05));
    // Une main sort de la terre
    const main = new THREE.Group();
    main.add(pose(cyl(0.028, 0.034, 0.2, C_OS, 0.6, 0, 8), 0, 0.1, 0));
    for (let k = 0; k < 4; k++) main.add(pose(cyl(0.01, 0.014, 0.11, C_OS, 0.6, 0, 6), -0.034 + k * 0.023, 0.25, 0.01, 0.28, 0, 0.25 - k * 0.17));
    main.add(pose(cyl(0.01, 0.013, 0.08, C_OS, 0.6, 0, 6), 0.05, 0.2, 0.01, 0.2, 0, -0.9));
    g.add(pose(main, 0.2, 0.17, 0.2, 0.25, 0.4, -0.25));
    // Pelle ou lanterne
    if (graine % 2) {
      const pelle = new THREE.Group();
      pelle.add(pose(cyl(0.018, 0.018, 0.62, C_BOIS, 0.9, 0, 8), 0, 0.42, 0), pose(boite(0.15, 0.2, 0.025, C_FER, 0.45, 0.8), 0, 0.06, 0), pose(boite(0.13, 0.03, 0.03, C_BOIS, 0.9), 0, 0.74, 0));
      g.add(pose(pelle, -0.3, 0.13, 0.14, -0.2, 0.3, 0.24));
    }
    return g;
  },

  table() {                              // Table de découpe
    const g = new THREE.Group();
    [-0.36, 0.36].forEach(x => [-0.34, 0.34].forEach(z => g.add(pose(boite(0.12, 0.74, 0.12, C_BOIS_S, 0.9), x, 0.37, z))));
    g.add(pose(boite(0.82, 0.06, 0.78, C_BOIS_S, 0.9), 0, 0.2, 0));
    g.add(pose(boite(0.28, 0.2, 0.24, 0xa98a5c, 0.95), -0.18, 0.33, 0.12), pose(cyl(0.1, 0.12, 0.2, 0xb9c1c4, 0.35, 0.8), 0.2, 0.33, 0.14));
    g.add(pose(boite(1.0, 0.13, 0.98, C_BOIS, 0.75), 0, 0.79, 0));
    [-0.33, 0, 0.33].forEach(z => g.add(pose(boite(0.98, 0.012, 0.012, 0x3a2616, 1, 0, 0.004), 0, 0.857, z)));
    // Bac de zinc et rigole
    g.add(pose(boite(0.66, 0.05, 0.54, 0xaab4ba, 0.3, 0.85), 0, 0.875, 0.02));
    g.add(pose(boite(0.56, 0.03, 0.44, 0x7d3a34, 0.35, 0.1), 0, 0.895, 0.02));
    [[0, 0.29, 0.66, 0.05], [0, -0.25, 0.66, 0.05]].forEach(([x, z, w, d]) => g.add(pose(boite(w, 0.08, d, 0xc2ccd1, 0.28, 0.85), x, 0.91, z)));
    [-0.31, 0.31].forEach(x => g.add(pose(boite(0.05, 0.08, 0.54, 0xc2ccd1, 0.28, 0.85), x, 0.91, 0.02)));
    // Outils rangés
    g.add(pose(boite(0.3, 0.02, 0.05, 0xd5dde0, 0.2, 0.9), -0.28, 0.87, -0.37), pose(boite(0.13, 0.035, 0.045, C_BOIS_S, 0.8), -0.06, 0.875, -0.37));
    g.add(pose(cyl(0.05, 0.05, 0.12, 0x6aa86a, 0.25, 0.1), 0.24, 0.92, -0.38), pose(cyl(0.02, 0.02, 0.05, C_BOIS, 0.8), 0.24, 1.0, -0.38));
    // Couperet animé
    const pilon = vif(new THREE.Group());
    pilon.add(pose(boite(0.24, 0.17, 0.018, 0xdfe6ea, 0.18, 0.95, 0.006), 0, 0, 0), pose(boite(0.24, 0.03, 0.03, 0x6b7278, 0.4, 0.8), 0, 0.085, 0), pose(cyl(0.024, 0.028, 0.19, C_BOIS_S, 0.8), 0.21, 0.06, 0, 0, 0, ROT90));
    pilon.position.set(0.08, 1.13, 0.02); pilon.rotation.set(0.1, 0.35, -0.55);
    fusionner(pilon);
    g.add(pilon); g.userData.pilon = pilon;
    g.add(pose(cyl(0.018, 0.018, 0.36, C_FER, 0.5, 0.8, 8), 0.43, 1.0, -0.42), pose(tuyau([[0.43, 1.17, -0.42], [0.42, 1.23, -0.4], [0.36, 1.22, -0.36]], 0.012, C_FER, 0.5, 0.8)));
    return g;
  },

  cuve() {                               // Cuve de formol
    const g = new THREE.Group();
    g.add(pose(tour([[0, 0], [0.47, 0], [0.47, 0.08], [0.4, 0.13], [0.38, 0.5], [0.46, 0.58], [0.46, 0.66], [0, 0.66]], 0x4d535c, 0.42, 0.75, 24), 0, 0, 0));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.add(pose(sph(0.026, C_LAITON, 0.3, 0.9), Math.cos(a) * 0.46, 0.62, Math.sin(a) * 0.46)); }
    // Porte du foyer et volants
    g.add(pose(boite(0.24, 0.2, 0.05, 0x2f343b, 0.5, 0.8), 0, 0.29, 0.385), pose(boite(0.14, 0.05, 0.03, lueur(0xff8a3c, 2.4)), 0, 0.27, 0.412));
    g.add(pose(tore(0.075, 0.015, 0xc2452f, 0.4, 0.4), 0.29, 0.4, 0.3, 0, 0.75, 0), pose(cyl(0.012, 0.012, 0.1, C_FER, 0.4, 0.8), 0.26, 0.4, 0.27, ROT90, 0, 0.75));
    // Foyer (animé par le jeu quand on touille)
    const flamme = vif(new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0x8b3fbf, transparent: true, opacity: 0.8 })));
    flamme.position.set(0, 0.71, 0); g.add(flamme); g.userData.flamme = flamme;
    // Verre
    const verre = new THREE.MeshStandardMaterial({ color: 0xcdeccf, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 3 });
    const cuve = vif(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.72, 28, 1, true), verre));
    cuve.position.y = 1.02; cuve.renderOrder = 3; g.add(cuve);
    const liquide = vif(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.52, 24),
      new THREE.MeshStandardMaterial({ color: 0x3fbf8f, roughness: 0.12, transparent: true, opacity: 0.78, emissive: 0x3fbf8f, emissiveIntensity: 0.6 })));
    liquide.position.y = 0.94; liquide.visible = false; liquide.renderOrder = 2;
    g.add(liquide); g.userData.liquide = liquide;
    // Montants, cerclage, dôme de cuivre
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.785; g.add(pose(cyl(0.022, 0.022, 0.74, C_LAITON, 0.3, 0.9, 8), Math.cos(a) * 0.38, 1.02, Math.sin(a) * 0.38)); }
    [0.68, 1.39].forEach(y => g.add(pose(tore(0.38, 0.03, C_LAITON, 0.28, 0.95), 0, y, 0, ROT90)));
    g.add(pose(tour([[0.4, 0], [0.38, 0.06], [0.27, 0.15], [0.1, 0.2], [0.07, 0.27], [0, 0.28]], C_CUIVRE, 0.26, 0.95, 24), 0, 1.4, 0));
    g.add(tuyau([[0, 1.66, 0], [0.05, 1.78, -0.1], [0.3, 1.74, -0.3], [0.46, 1.4, -0.42], [0.46, 0.5, -0.43], [0.42, 0.2, -0.36]], 0.036, C_CUIVRE, 0.28, 0.95));
    g.add(pose(cyl(0.075, 0.075, 0.04, 0xf2ead2, 0.4, 0, 18), -0.28, 0.5, 0.31, ROT90, 0, 0.7), pose(tore(0.075, 0.014, C_LAITON, 0.3, 0.9), -0.29, 0.5, 0.325, 0, -0.7, 0));
    return g;
  },

  tesla() {                              // Tour Tesla
    const g = new THREE.Group();
    g.add(pose(boite(0.96, 0.14, 0.94, 0x3b3f49, 0.6, 0.5), 0, 0.07, 0), pose(boite(0.86, 0.42, 0.8, 0x59463a, 0.6, 0.1), 0, 0.33, 0), pose(boite(0.94, 0.07, 0.88, C_LAITON, 0.35, 0.85), 0, 0.57, 0));
    const vitre = vif(new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ color: 0x241a30 })));
    vitre.position.set(-0.12, 0.34, 0.408); g.add(vitre); g.userData.vitre = vitre;
    g.add(pose(boite(0.4, 0.26, 0.03, C_LAITON, 0.35, 0.85), -0.12, 0.34, 0.39));
    [0.16, 0.26, 0.36].forEach((x, i) => { g.add(pose(cyl(0.03, 0.03, 0.04, 0x22252b, 0.5, 0.4), x, 0.27, 0.41, ROT90), pose(boite(0.02, 0.1, 0.02, i === 1 ? 0xc2452f : 0xe6dcc0, 0.5), x, 0.34, 0.42, -0.4)); });
    // Isolateurs de porcelaine, bobine de cuivre, tore sommital
    [[-0.34, -0.3], [0.34, -0.3], [-0.34, 0.28], [0.34, 0.28]].forEach(([x, z]) => { for (let k = 0; k < 3; k++) g.add(pose(cyl(0.05, 0.065, 0.05, 0xf0ece2, 0.18), x, 0.63 + k * 0.055, z)); g.add(pose(sph(0.035, C_CUIVRE, 0.25, 0.95), x, 0.81, z)); });
    g.add(pose(cyl(0.13, 0.17, 0.82, 0x2c2f3a, 0.5, 0.3, 20), 0, 1.0, 0));
    const spire = []; for (let i = 0; i <= 150; i++) { const a = i / 150 * 9 * 6.283, y = 0.64 + i / 150 * 0.72, R = 0.2 - i / 150 * 0.045; spire.push(new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spire), 220, 0.021, 6), mat(C_CUIVRE, 0.22, 0.98)));
    g.add(pose(tore(0.2, 0.085, 0xd6dbe2, 0.14, 1), 0, 1.52, 0, ROT90), pose(sph(0.12, 0xe6eaf0, 0.12, 1, 1, 0.8, 1), 0, 1.55, 0));
    // Trois éclairs : tubes brisés, retirés au hasard par majAmbiance
    const arcs = [];
    for (let k = 0; k < 3; k++) {
      const arc = vif(new THREE.Mesh(eclairGeo(0.3 + k * 0.08), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xb48cff).multiplyScalar(4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
      arc.position.y = 1.52; arc.rotation.y = k * 2.1; g.add(arc); arcs.push(arc);
    }
    g.userData.arcs = arcs;
    return g;
  },

  fosse() {                              // Fosse à rebuts
    const g = new THREE.Group();
    g.add(tour([[0.3, 0.02], [0.3, 0.46], [0.34, 0.52], [0.47, 0.52], [0.49, 0.46], [0.47, 0], [0.3, 0.02]], 0x7f7a76, 0.95, 0, 14));
    g.add(pose(cyl(0.31, 0.31, 0.02, 0x120c0c, 1), 0, 0.3, 0), pose(cyl(0.16, 0.16, 0.02, lueur(0xc23a1c, 0.7)), 0, 0.315, 0));
    [[0.1, 0.05, 0.5], [-0.12, 0.08, 2.2], [0.02, -0.13, 1.3]].forEach(([x, z, a]) => {
      const os = new THREE.Group(); os.add(pose(cyl(0.02, 0.02, 0.26, C_OS, 0.6), 0, 0, 0, 0, 0, ROT90)); [-0.14, 0.14].forEach(s => [-0.02, 0.02].forEach(t => os.add(pose(sph(0.03, C_OS, 0.6), s, t, 0))));
      g.add(pose(os, x, 0.4, z, 0.2, a, 0.25)); });
    g.add(pose(sph(0.1, C_OS, 0.6, 0, 1, 1.05, 1.1), 0.16, 0.44, 0.12), pose(sph(0.027, 0x1c1410), 0.13, 0.46, 0.215), pose(sph(0.027, 0x1c1410), 0.2, 0.46, 0.205));
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.add(pose(boite(0.2, 0.13, 0.15, i % 2 ? 0x908b86 : 0x716c68, 0.95), Math.cos(a) * 0.41, 0.5, Math.sin(a) * 0.41, 0, -a + ROT90)); }
    return g;
  },

  trappe() {                             // Trappe d'expédition
    const g = new THREE.Group();
    g.add(pose(boite(1.0, 0.84, 0.94, 0x5a4432, 0.85), 0, 0.42, 0));
    [-0.47, 0.47].forEach(x => { g.add(pose(boite(0.09, 0.88, 0.98, C_FER, 0.45, 0.8), x, 0.44, 0)); g.add(pose(boite(0.11, 1.5, 0.11, C_BOIS_S, 0.85), x, 0.75, -0.36)); });
    g.add(pose(boite(1.14, 0.13, 0.17, C_BOIS, 0.85), 0, 1.5, -0.36));
    g.add(pose(tore(0.12, 0.03, C_LAITON, 0.3, 0.9), 0, 1.36, -0.28), pose(cyl(0.03, 0.03, 0.12, C_FER, 0.4, 0.8), 0, 1.36, -0.28, ROT90));
    g.add(tuyau([[-0.12, 1.36, -0.28], [-0.13, 1.1, -0.28], [-0.16, 0.95, -0.24]], 0.014, 0xc8a56a, 1), tuyau([[0.12, 1.36, -0.28], [0.14, 1.1, -0.28], [0.2, 0.92, -0.2]], 0.014, 0xc8a56a, 1));
    for (let k = 0; k < 4; k++) g.add(pose(cyl(0.065, 0.065, 0.84, 0x9aa5ad, 0.3, 0.85, 14), 0, 0.88, -0.22 + k * 0.17, 0, 0, ROT90));
    [-0.44, 0.44].forEach(x => g.add(pose(boite(0.07, 0.15, 0.8, C_LAITON, 0.35, 0.85), x, 0.9, 0.05)));
    // Flèche lumineuse : c'est ici que part la marchandise
    [-1, 1].forEach(s => g.add(pose(boite(0.26, 0.055, 0.02, lueur(0xc8ff3f, 1.7)), s * 0.085, 0.45, 0.478, 0, 0, s * 0.75)));
    return g;
  },

  reception() {                          // Table de réception
    const g = new THREE.Group();
    [-0.4, 0.4].forEach(x => [-0.38, 0.38].forEach(z => g.add(pose(tour([[0.07, 0], [0.05, 0.1], [0.075, 0.25], [0.045, 0.4], [0.075, 0.62], [0.05, 0.76]], C_BOIS_S, 0.6, 0, 10), x, 0, z))));
    g.add(pose(boite(0.9, 0.2, 0.86, C_BOIS, 0.6), 0, 0.68, 0), pose(boite(1.04, 0.09, 1.0, 0x8a5f3a, 0.45), 0, 0.82, 0), pose(boite(0.82, 0.02, 0.76, 0x2f5a48, 0.8), 0, 0.872, 0));
    [[-0.41, 0], [0.41, 0]].forEach(([x]) => g.add(pose(boite(0.025, 0.03, 0.78, C_LAITON, 0.3, 0.9, 0.008), x, 0.872, 0)));
    [-0.39, 0.39].forEach(z => g.add(pose(boite(0.84, 0.03, 0.025, C_LAITON, 0.3, 0.9, 0.008), 0, 0.872, z)));
    g.add(pose(boite(0.3, 0.1, 0.03, C_LAITON, 0.35, 0.8), 0, 0.68, 0.44), pose(sph(0.025, 0x2a1a10, 0.4), 0, 0.68, 0.47));
    g.add(pose(tour([[0.08, 0], [0.078, 0.03], [0.05, 0.075], [0.012, 0.085], [0, 0.11]], C_LAITON, 0.2, 0.95), 0.36, 0.88, 0.33));
    return g;
  },

  portail() {                            // Comptoir du portail
    const g = new THREE.Group();
    g.add(pose(boite(1.0, 0.86, 0.72, 0x6b4a30, 0.75), 0, 0.43, 0));
    [-0.31, 0, 0.31].forEach(x => { g.add(pose(boite(0.24, 0.52, 0.03, 0x85603f, 0.7), x, 0.44, -0.365)); g.add(pose(boite(0.24, 0.52, 0.03, 0x85603f, 0.7), x, 0.44, 0.365)); });
    g.add(pose(boite(1.04, 0.1, 0.78, C_FER, 0.45, 0.8), 0, 0.06, 0), pose(boite(1.1, 0.1, 0.9, 0x9a6b42, 0.38), 0, 0.91, 0), pose(boite(1.12, 0.03, 0.92, C_LAITON, 0.3, 0.9), 0, 0.855, 0));
    // Registre ouvert, plume, clochette
    g.add(pose(boite(0.4, 0.03, 0.28, 0x5a2030, 0.7), -0.22, 0.975, -0.05, 0, 0.18), pose(boite(0.18, 0.025, 0.25, 0xf0e6cc, 0.9), -0.31, 1.0, -0.035, 0, 0.18, 0.06), pose(boite(0.18, 0.025, 0.25, 0xf0e6cc, 0.9), -0.125, 1.0, -0.07, 0, 0.18, -0.06));
    g.add(pose(cyl(0.035, 0.045, 0.06, 0x20242c, 0.2, 0.2), 0.12, 0.99, -0.26), pose(boite(0.02, 0.2, 0.045, 0xf4efe4, 0.8, 0, 0.008), 0.15, 1.08, -0.26, 0.3, 0.4, -0.45));
    g.add(pose(tour([[0.085, 0], [0.082, 0.03], [0.05, 0.08], [0.012, 0.09], [0, 0.12]], C_LAITON, 0.18, 0.95), 0.36, 0.96, 0.18));
    return g;
  },
  /* La grille derrière le comptoir : deux piliers et leurs lanternes */
  piliers() {
    const g = new THREE.Group();
    [-0.62, 0.62].forEach(x => {
      g.add(pose(boite(0.26, 0.98, 0.3, C_PIERRE, 0.92), x, 0.49, 1.05), pose(boite(0.34, 0.1, 0.38, 0xa2a4a8, 0.9), x, 1.02, 1.05), pose(boite(0.34, 0.12, 0.38, 0x74767c, 0.95), x, 0.06, 1.05));
      g.add(pose(boite(0.15, 0.03, 0.15, C_FER, 0.4, 0.8), x, 1.09, 1.05), pose(sph(0.05, lueur(0xffc06a, 3.2)), x, 1.18, 1.05), pose(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 4), mat(C_FER, 0.4, 0.8)), x, 1.33, 1.05, 0, 0.785));
      [-1, 1].forEach(s => [-1, 1].forEach(t => g.add(pose(cyl(0.009, 0.009, 0.2, C_FER, 0.4, 0.8, 6), x + s * 0.06, 1.19, 1.05 + t * 0.06))));
    });
    return g;
  },

  tableau() {                            // Tableau des contrats
    const g = new THREE.Group();
    [-0.42, 0.42].forEach(x => g.add(pose(boite(0.09, 1.55, 0.09, C_BOIS_S, 0.85), x, 0.775, -0.12)));
    g.add(pose(boite(0.96, 0.34, 0.42, 0x6b4a30, 0.8), 0, 0.17, -0.1), pose(boite(1.02, 0.06, 0.48, 0x8a5f3a, 0.6), 0, 0.37, -0.1));
    const pan = new THREE.Group();
    pan.add(boite(1.02, 0.8, 0.07, 0x7a5232, 0.7), pose(boite(0.9, 0.68, 0.03, 0xc79f66, 0.98), 0, 0, 0.035));
    [[-0.26, 0.13, 0.08], [0.02, 0.1, -0.06], [0.28, 0.14, 0.05], [-0.16, -0.17, -0.09], [0.18, -0.16, 0.07]].forEach(([x, y, a], i) => {
      pan.add(pose(boite(0.21, 0.25, 0.008, 0xf1e6c8, 0.95, 0, 0.003), x, y, 0.056 + i * 0.002, 0, 0, a), pose(sph(0.02, [0xc2452f, 0xd9a94a, 0x8b3fbf][i % 3], 0.3), x, y + 0.1, 0.07));
      for (let k = 0; k < 3; k++) pan.add(pose(boite(0.14, 0.012, 0.004, 0x6a5538, 1, 0, 0.001), x, y + 0.045 - k * 0.045, 0.063 + i * 0.002, 0, 0, a)); });
    g.add(pose(pan, 0, 1.02, -0.02, -0.42));
    g.add(pose(boite(1.12, 0.05, 0.3, C_BOIS_S, 0.85), 0, 1.5, -0.2, 0.2));
    return g;
  },

  panier() {                             // Glands, baies et racines : l'ordinaire de la créature
    const g = new THREE.Group();
    g.add(tour([[0.26, 0], [0.33, 0.12], [0.39, 0.32], [0.36, 0.32], [0.3, 0.14], [0, 0.1]], 0xa57a42, 0.95, 0, 18));
    [0.09, 0.18, 0.27].forEach((y, i) => g.add(pose(tore(0.31 + i * 0.027, 0.02, i % 2 ? 0x8a6232 : 0xb98a4e, 0.95), 0, y, 0, ROT90)));
    g.add(pose(tore(0.385, 0.036, 0x8a6232, 0.95), 0, 0.33, 0, ROT90), pose(tore(0.35, 0.022, 0x8a6232, 0.95, 0, Math.PI), 0, 0.34, 0, 0, 0.5));
    const r = rngSol(7);
    for (let k = 0; k < 24; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.28, baie = k % 2;
      g.add(pose(sph(baie ? 0.045 : 0.055, baie ? (k % 4 === 1 ? 0xb02a4c : 0x5a2a8a) : 0xb5762f, baie ? 0.25 : 0.55, 0, 1, baie ? 1 : 1.25, 1), Math.cos(a) * d, 0.31 + (0.3 - d) * 0.25, Math.sin(a) * d));
      if (!baie) g.add(pose(sph(0.05, 0x6b4a26, 0.9, 0, 1, 0.5, 1), Math.cos(a) * d, 0.355 + (0.3 - d) * 0.25, Math.sin(a) * d)); }
    g.add(pose(cyl(0.02, 0.05, 0.4, 0xe0c58c, 0.9, 0, 8), 0.1, 0.44, -0.08, 0.2, 0.3, 1.1));
    return g;
  }
};

function eclairGeo(portee) {
  const pts = []; let x = 0.18, y = 0, z = 0;
  for (let i = 0; i < 6; i++) { pts.push(new THREE.Vector3(x, y, z)); x += portee / 5; y += (Math.random() - 0.62) * 0.22; z += (Math.random() - 0.5) * 0.2; }
  const c = new THREE.CurvePath(); for (let i = 0; i < 5; i++) c.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  return new THREE.TubeGeometry(c, 10, 0.012, 4);
}

/* ============================ PERSONNAGES ============================
   Silhouettes trapues à grosse tête, lisibles vues de haut. Mêmes clés
   userData qu'avant (membres, traits, coiffe, tenueMat, pantalonMat),
   plus `tete` et `torse`, qui n'étaient jamais renseignées : la
   respiration et le regard au repos ne fonctionnaient donc pas.
====================================================================== */
const Y_TETE = 1.4, ECH_TETE = 1.42;
function humanoide(o) {
  const g = new THREE.Group(), membres = {};
  const tenueMat = patiner(mat(o.tenue, 0.82), { usure: 0.45, liseré: 0.45 });
  const pantalonMat = patiner(mat(o.pantalon || 0x2b3a33, 0.9), { usure: 0.45, liseré: 0.3 });
  tenueMat.userData.unique = pantalonMat.userData.unique = true;
  const peau = o.peau, bottes = 0x3a2a22;

  [-1, 1].forEach((s, i) => {
    const j = vif(new THREE.Group()); j.position.set(s * 0.12, 0.5, 0);
    j.add(pose(cyl(0.1, 0.088, 0.34, pantalonMat, 0, 0, 12), 0, -0.14, 0));
    j.add(pose(cyl(0.1, 0.1, 0.16, bottes, 0.5), 0, -0.36, 0), pose(tore(0.1, 0.018, 0x5a4334, 0.5), 0, -0.29, 0, ROT90));
    j.add(pose(sph(0.105, bottes, 0.45, 0, 0.95, 0.62, 1.4), 0, -0.445, 0.05));
    fusionner(j, MAT_FUSION_PERSO); g.add(j); membres[i ? 'jambeD' : 'jambeG'] = j;
  });

  const torse = vif(new THREE.Group());
  torse.add(tour([[0, 0.4], [0.27, 0.4], [0.285, 0.44], [0.25, 0.66], [0.255, 0.86], [0.24, 1.04], [0.17, 1.17], [0.09, 1.2], [0, 1.2]], tenueMat, 0, 0, 20));
  torse.add(pose(tore(0.253, 0.03, 0x4a3324, 0.6), 0, 0.7, 0, ROT90), pose(boite(0.09, 0.075, 0.03, C_LAITON, 0.3, 0.9), 0, 0.7, 0.262));
  torse.add(pose(tore(0.145, 0.06, o.accent, 0.75), 0, 1.16, 0, ROT90));                 // foulard = couleur du joueur
  torse.add(pose(boite(0.09, 0.2, 0.04, o.accent, 0.75), 0.07, 1.03, 0.215, -0.22, 0, 0.12));
  [0.82, 0.93].forEach(y => torse.add(pose(sph(0.02, C_LAITON, 0.3, 0.9), -0.03, y, 0.25)));
  if (o.creature) for (let k = 0; k < 5; k++) torse.add(pose(boite(0.07, 0.014, 0.02, 0x2a1c14, 1, 0, 0.004), -0.12, 0.8 + k * 0.06, 0.238, 0, 0, 0.2));
  torse.scale.z = 0.9; fusionner(torse, MAT_FUSION_PERSO); g.add(torse);

  [-1, 1].forEach((s, i) => {
    const e = vif(new THREE.Group()); e.position.set(s * 0.255, 1.08, 0);
    const autre = o.creature && s < 0;                                                  // membres dépareillés
    const manche = autre ? mat(0x7a6a52, 0.9) : tenueMat;
    e.add(pose(sph(0.095, manche), 0, 0, 0), pose(cyl(0.085, 0.075, 0.3, manche, 0, 0, 12), 0, -0.15, 0), pose(tore(0.075, 0.022, o.accent, 0.7), 0, -0.29, 0, ROT90));
    e.add(pose(sph(0.092, autre ? 0xb8a878 : peau, 0.7), 0, -0.39, 0), pose(sph(0.036, autre ? 0xb8a878 : peau, 0.7), -s * 0.06, -0.37, 0.06));
    if (o.creature) for (let k = 0; k < 4; k++) e.add(pose(boite(0.012, 0.05, 0.03, 0x2a1c14, 1, 0, 0.004), Math.sin(k * 1.5) * 0.086, -0.08, Math.cos(k * 1.5) * 0.086, 0, k * 1.5));
    fusionner(e, MAT_FUSION_PERSO); g.add(e); membres[i ? 'brasD' : 'brasG'] = e;
  });

  /* Tête : son propre pivot, agrandie. Les accessoires s'y accrochent. */
  const tete = vif(new THREE.Group()); tete.position.y = Y_TETE; tete.scale.setScalar(ECH_TETE);
  const crane = new THREE.Group();
  crane.add(sph(0.185, peau, 0.68, 0, 1, 1.04, 0.95), pose(sph(0.04, peau, 0.68), -0.183, -0.01, 0), pose(sph(0.04, peau, 0.68), 0.183, -0.01, 0));
  tete.add(crane);
  const visage = vif(new THREE.Group());
  visage.add(pose(sph(0.03, new THREE.Color(peau).multiplyScalar(0.86).getHex(), 0.6, 0, 1, 0.9, 1.1), 0, -0.02, 0.18));
  const paupieres = [];
  [-1, 1].forEach(s => {
    visage.add(pose(sph(0.043, o.creature ? 0xe9dfae : 0xffffff, 0.25, 0, 1, 1.15, 0.5), s * 0.068, 0.035, 0.157), pose(sph(0.022, o.creature ? 0xb79a3a : 0x20150f, 0.15, 0, 1, 1.1, 0.5), s * 0.064, 0.032, 0.177));
    visage.add(pose(boite(0.075, 0.017, 0.022, o.creature ? 0x0c0a0c : (o.cheveux || 0x3a2618), 0.9, 0, 0.007), s * 0.07, 0.1, 0.16, -0.2, 0, -s * (o.creature ? -0.28 : 0.1)));
    if (!o.creature) visage.add(pose(sph(0.028, 0xe08a72, 0.8, 0, 1, 0.7, 0.4), s * 0.115, -0.04, 0.135));
  });
  if (o.creature) {                       // « lèvres noires et droites », paupières lourdes
    visage.add(pose(boite(0.115, 0.017, 0.02, 0x0c0a0c, 0.5, 0, 0.007), 0, -0.088, 0.158, 0.2), pose(boite(0.075, 0.01, 0.016, 0xf4f2ea, 0.3, 0, 0.003), 0, -0.079, 0.163, 0.2));
    [-1, 1].forEach(s => visage.add(pose(sph(0.05, new THREE.Color(peau).multiplyScalar(0.72).getHex(), 0.7, 0, 1.1, 0.7, 0.6), s * 0.068, 0.068, 0.157, 0.2, 0, s * 0.22)));
  } else visage.add(pose(tore(0.036, 0.009, 0x7a3a30, 0.7, 0, Math.PI), 0, -0.065, 0.158, 0, 0, Math.PI));
  if (o.creature) { [-1, 1].forEach(s => visage.add(pose(boite(0.085, 0.012, 0.012, 0x4a3a20, 1, 0, 0.004), s * 0.1, -0.03 - s * 0.03, 0.15, 0, s * 0.6, 0.5 * s))); }
  fusionner(visage, MAT_FUSION_PERSO); tete.add(visage);
  if (!o.creature) [-1, 1].forEach(s => { const p = vif(sph(0.046, peau, 0.7, 0, 1.05, 1.2, 0.55)); p.position.set(s * 0.068, 0.036, 0.16); p.visible = false; tete.add(p); paupieres.push(p); });

  if (o.charlotte) {
    const cal = vif(new THREE.Group());                                                  // bonnet aux couleurs du joueur
    const calotte = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, ROT90), mat(o.accent, 0.85));
    calotte.position.y = 0.03; calotte.scale.set(1, 1.12, 0.98);
    cal.add(calotte, pose(tore(0.192, 0.034, o.accent, 0.9), 0, 0.045, 0, ROT90), pose(sph(0.05, 0xf4efe4, 0.95), 0, 0.26, 0));
    cal.rotation.x = -0.5; cal.position.set(0, 0.015, -0.035);                              // porté en arrière : on voit le visage
    fusionner(cal, MAT_FUSION_PERSO); tete.add(cal);
    crane.add(pose(sph(0.182, o.cheveux || 0x4a3020, 0.95, 0, 1.03, 0.8, 0.8), 0, -0.02, -0.05));
    g.userData.coiffe = [cal];
  } else {
    const c = o.cheveux;
    const chev = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 1.9), mat(c, o.creature ? 0.35 : 0.9));
    crane.add(pose(chev, 0, 0.03, -0.02, -0.32));
    if (o.creature || o.long) {                                                          // longue chevelure noire et lustrée
      for (let k = 0; k < 9; k++) { const a = Math.PI * (0.04 + k / 8 * 0.92); crane.add(pose(cyl(0.042, 0.022, 0.34, c, 0.35, 0, 8), Math.cos(a) * 0.165, -0.13, -Math.sin(a) * 0.165 + 0.01, 0.12, 0, Math.cos(a) * 0.14)); }
    }
    if (o.chapeau) crane.add(pose(cyl(0.3, 0.3, 0.025, o.chapeau, 0.8, 0, 24), 0, 0.1, -0.01, -0.06), pose(cyl(0.165, 0.19, o.hautChapeau || 0.13, o.chapeau, 0.8, 0, 20), 0, 0.1 + (o.hautChapeau || 0.13) / 2, -0.02, -0.06), pose(cyl(0.192, 0.196, 0.035, o.accent, 0.6, 0, 20), 0, 0.13, -0.013, -0.06));
  }
  fusionner(crane, MAT_FUSION_PERSO);
  tete.rotation.x = -0.26;                                                                // regard levé vers la caméra
  g.add(tete);

  g.userData.membres = membres; g.userData.traits = [visage, ...paupieres];
  g.userData.paupieres = paupieres; g.userData.torse = torse; g.userData.tete = tete;
  g.userData.offsetIdle = Math.random() * 20;
  g.userData.tenueMat = tenueMat; g.userData.pantalonMat = pantalonMat;
  g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  g.traverse(m => { if (m.isMesh && (visage === m.parent || paupieres.includes(m))) m.castShadow = false; });
  return g;
}

/* Ombre de contact : ancre les personnages au sol, même hors du soleil */
let matOmbreContact = null;
function ombreContact(R) {
  if (!matOmbreContact) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    matOmbreContact = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    matOmbreContact.userData.partage = true;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), matOmbreContact);
  m.rotation.x = -ROT90; m.position.y = 0.022; m.userData.fantome = true;
  return m;
}
