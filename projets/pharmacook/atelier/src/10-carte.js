/* =======================================================================
   CARTE — deux îles en maquette, la ville et la faculté, reliées par un
   pont ; on y conduit l'ambulance et la caméra suit
   ======================================================================= */
const Carte = (function () {
  const s = new THREE.Scene(); s.background = new THREE.Color('#58C4DC'); s.environment = reflets;
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 120);
  const h = new THREE.HemisphereLight('#EAF6FF', '#A9C79A', 1.2), d = new THREE.DirectionalLight('#FFF0D2', 2.2);
  d.position.set(-9, 16, 9); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.normalBias = 0.03; d.shadow.bias = -0.0006; Object.assign(d.shadow.camera, { left: -15, right: 15, top: 12, bottom: -12, far: 45 }); s.add(h, d, d.target);
  const X2 = 31;            // centre de la deuxième île ; la première est centrée sur 0
  /* Position des officines sur la maquette, dans l'ordre des niveaux */
  const ARRETS = [[-8.6, 2.6], [-5.2, -2.4], [-1.2, 2.2], [2.6, -2.5], [6.2, 2.9], [9.2, -1.8],
    [X2 - 9.6, 2.5], [X2 - 6.0, -2.3], [X2 - 1.9, 2.4], [X2 + 2.2, -2.4], [X2 + 6.2, 2.5], [X2 + 9.0, -2.2]];
  const PONT = { x0: 13.0, x1: X2 - 13.0, z: 0.6 };
  const f = new Forme(), route = '#6F7FA8';
  f.boite(27, 1, 14.5, '#8BD17C', 0, -0.5, 0, 0.45); f.boite(27.5, 0.8, 15, '#F2D9A0', 0, -0.75, 0, 0.4);
  f.boite(27, 1, 14.5, '#A6D98A', X2, -0.5, 0, 0.45); f.boite(27.5, 0.8, 15, '#F2D9A0', X2, -0.75, 0, 0.4);
  // Le pont, avec ses arches et ses garde-corps
  { const l = PONT.x1 - PONT.x0 + 1.2, c = (PONT.x0 + PONT.x1) / 2; f.boite(l, 0.3, 2.0, '#F8F0DF', c, -0.16, PONT.z, 0.05); [-0.95, 0.95].forEach(z => { f.boite(l, 0.12, 0.14, '#F8F0DF', c, 0.4, PONT.z + z, 0.03); for (let i = 0; i <= 9; i++) f.cyl(0.055, 0.055, 0.38, '#F8F0DF', c - l / 2 + 0.2 + i * (l - 0.4) / 9, 0.2, PONT.z + z, 0, 0, 0, 8); }); [-1, 1].forEach(k => f.boite(0.7, 1.3, 2.0, '#EBDDC0', c + k * 1.25, -0.75, PONT.z, 0.05)); }
  // Route : segments entre les arrêts, avec un disque à chaque virage
  const pts = [[-11.5, 4.6]].concat(ARRETS.slice(0, 6).map(a => [a[0], a[1] + 1.1]), [[12.2, 0.6], [X2 - 12.2, 0.6]], ARRETS.slice(6).map(a => [a[0], a[1] + 1.1]), [[X2 + 11.9, 0.2]]);
  for (let i = 0; i < pts.length; i++) {
    f.cyl(0.62, 0.62, 0.03, route, pts[i][0], 0.015, pts[i][1]);
    if (!i) continue; const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), r = -Math.atan2(dz, dx);
    f.boite(l, 0.03, 1.24, route, (a[0] + b[0]) / 2, 0.016 + i * 0.0006, (a[1] + b[1]) / 2, 0, 0, r, 0);
    for (let k = 0.7; k < l - 0.4; k += 0.8) f.boite(0.36, 0.01, 0.07, COUL.blanc, a[0] + dx * k / l, 0.045, a[1] + dz * k / l, 0, 0, r, 0);
  }
  f.boite(8.2, 0.06, 2.6, '#2DB9CB', 9.2, 0.0, 5.7, 0.02);     // le bras de Seine
  // Bâtiments
  const M = [
    (x, z) => { f.boite(2.2, 1.5, 1.4, '#FF9E7A', x, 0.75, z, 0.08); f.boite(2.4, 0.2, 1.6, COUL.rouge, x, 1.55, z, 0.06); for (let i = 0; i < 6; i++) f.boite(0.36, 0.08, 0.5, i % 2 ? COUL.blanc : COUL.rouge, x - 0.9 + i * 0.36, 0.95, z + 0.85, 0.02, 0.4); f.boite(1.5, 0.55, 0.06, '#BFE3FF', x, 0.45, z + 0.71, 0.03); },
    (x, z) => { f.boite(2.6, 1.2, 1.5, '#BFEBDD', x, 0.6, z, 0.08); f.boite(1.2, 1.1, 1.2, '#0E9A78', x - 0.5, 1.7, z, 0.08); f.boite(2.7, 0.16, 1.6, '#0B7A60', x, 1.22, z, 0.05); f.boite(0.5, 0.75, 0.06, COUL.encre, x + 0.6, 0.38, z + 0.76, 0.03); [-0.8, -0.2].forEach(k => f.boite(0.4, 0.4, 0.06, '#FFF', x + k, 0.65, z + 0.76, 0.03)); },
    (x, z) => { f.boite(2.7, 0.3, 1.7, '#FFFFFF', x, 0.15, z, 0.05); f.add(new THREE.CapsuleGeometry(0.75, 1.1, 8, 20), '#A7E3C0', x, 0.45, z, 0, 0, Math.PI / 2); [-0.7, 0, 0.7].forEach(k => f.tore(0.77, 0.045, COUL.blanc, x + k, 0.45, z, 0, Math.PI / 2, 0)); arbre(f, x + 1.8, 0, z + 0.2, 'serre', 0.8); },
    (x, z) => { f.boite(2.8, 1.3, 1.1, '#E9DCC4', x, 0.65, z - 0.2, 0.05); for (let i = 0; i < 6; i++) f.cyl(0.1, 0.11, 1.2, COUL.blanc, x - 1.15 + i * 0.46, 0.6, z + 0.55); f.boite(2.9, 0.18, 1.5, COUL.blanc, x, 1.3, z + 0.05, 0.05); f.add(new THREE.CylinderGeometry(0.95, 0.95, 1.2, 3), '#F8F0DF', x, 1.45, z + 0.05, Math.PI / 2, 0, Math.PI, 1, 1, 0.5); arbre(f, x - 1.9, 0, z + 0.5, 'neige', 0.6); arbre(f, x + 1.9, 0, z + 0.5, 'neige', 0.6); },
    (x, z) => { f.boite(3.0, 0.5, 1.1, '#23408F', x + 1.9, 0.25, z + 2.6, 0.2); f.boite(3.1, 0.1, 1.2, COUL.blanc, x + 1.9, 0.48, z + 2.6, 0.05); f.boite(1.5, 0.6, 0.8, COUL.rouge, x + 1.6, 0.85, z + 2.6, 0.06); f.boite(1.7, 0.1, 0.95, COUL.blanc, x + 1.6, 1.18, z + 2.6, 0.04); f.cyl(0.13, 0.13, 0.5, COUL.encre, x + 2.8, 0.75, z + 2.6); f.boite(0.5, 0.05, 1.3, COUL.bois, x + 0.6, 0.16, z + 1.7, 0.01, 0.12); },
    (x, z) => { f.boite(1.8, 2.1, 1.4, '#4B4FA8', x, 1.05, z, 0.07); f.boite(2.0, 0.18, 1.6, '#343880', x, 2.15, z, 0.05); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) f.boite(0.3, 0.34, 0.06, (i + k) % 2 ? '#FFE08A' : '#2C3172', x - 0.52 + i * 0.52, 0.5 + k * 0.58, z + 0.71, 0.02); f.boule(0.34, '#FFE9A8', x + 1.1, 2.9, z - 0.3); f.boule(0.3, '#58C4DC', x + 1.26, 3.0, z - 0.12); reverbere(f, x - 1.4, z + 0.6); },
    // La faculté : pierre blonde, toits d'ardoise, et un objet géant qui dit de quel lieu il s'agit
    (x, z) => { corpsFac(x, z, 2.7, 1.5); fiole(f, x, 2.05, z, 0, 3.6); fiole(f, x - 0.8, 2.05, z + 0.1, 1, 2.3); fiole(f, x + 0.8, 2.05, z + 0.1, 3, 2.3); },
    (x, z) => { f.boite(2.9, 1.05, 1.5, '#FFF6E2', x, 0.52, z, 0.06); f.boite(3.1, 0.18, 1.7, '#1E7A8C', x, 1.12, z, 0.05); for (let i = 0; i < 7; i++) f.boite(0.4, 0.07, 0.6, i % 2 ? COUL.blanc : '#D2502E', x - 1.2 + i * 0.4, 0.86, z + 0.98, 0.02, 0.4); f.boite(2.3, 0.45, 0.06, '#8FC6F0', x, 0.4, z + 0.76, 0.03); f.cyl(0.62, 0.5, 0.1, COUL.blanc, x, 1.62, z, 1.15); f.cyl(0.4, 0.4, 0.04, '#CFE4FB', x, 1.65, z + 0.05, 1.15); f.boite(0.09, 0.95, 0.05, COUL.acier, x - 0.85, 1.7, z + 0.05, 0.02, -0.3); [-0.1, 0, 0.1].forEach(d => f.boite(0.04, 0.3, 0.05, COUL.acier, x - 0.85 + d, 2.2, z - 0.1, 0.01, -0.3)); f.boite(0.11, 1.2, 0.05, COUL.acier, x + 0.85, 1.8, z, 0.03, -0.3); [[-1.9, 0.9], [1.95, 0.95]].forEach((p, k) => { f.cyl(0.03, 0.03, 0.9, COUL.encre, x + p[0], 0.45, z + p[1], 0, 0, 0, 8); f.add(new THREE.ConeGeometry(0.48, 0.24, 8), k ? '#FFC42E' : COUL.rouge, x + p[0], 0.95, z + p[1]); f.cyl(0.24, 0.24, 0.04, COUL.blanc, x + p[0], 0.45, z + p[1]); }); },
    (x, z) => { corpsFac(x, z, 2.7, 1.5); [['#F0442E', 0], ['#1F5BD8', 0.18], ['#12A150', -0.12]].forEach((b, i) => { const y = 2.2 + i * 0.3; f.boite(1.5, 0.27, 1.0, b[0], x + b[1], y, z, 0.05, 0, b[1]); f.boite(1.42, 0.19, 0.96, '#FFF6DE', x + b[1] + 0.06, y, z + 0.05, 0.02, 0, b[1]); }); },
    (x, z) => { f.boite(2.6, 1.6, 1.4, '#E4F2FF', x, 0.8, z, 0.06); for (let i = 0; i < 6; i++) f.boite(0.06, 1.5, 0.04, '#A7BDDA', x - 1.05 + i * 0.42, 0.8, z + 0.71, 0.01); f.boite(0.75, 1.15, 0.08, '#4F78AE', x, 0.6, z + 0.72, 0.03); f.boite(0.07, 0.3, 0.1, COUL.jaune, x + 0.24, 0.6, z + 0.77, 0.02); f.cyl(0.42, 0.42, 0.12, COUL.encre, x - 0.75, 1.65, z, 0, 0, 0, 22); [0, 1, 2].forEach(i => f.boite(1.25, 0.15, 0.15, '#1F5BD8', x + 0.35, 2.32, z + 0.1, 0.06, 0, 0, i * 1.047)); glacon(f, x - 1.85, 0, z + 0.7, 0.55, 0.4); glacon(f, x + 1.85, 0, z + 0.6, 0.7, 1.0); glacon(f, x + 1.6, 0, z + 1.15, 0.36, 0.2); },
    (x, z) => { f.boite(2.5, 0.34, 1.7, '#6B7288', x, 0.17, z, 0.06); f.boite(1.4, 0.05, 1.2, '#0C0F1E', x - 0.3, 0.345, z + 0.05, 0.02); for (let i = 0; i < 4; i++) f.boite(1.3, 0.06, 0.2, '#9A9CA8', x - 0.3, 0.36 - i * 0.012, z + 0.52 - i * 0.24, 0.01); f.cyl(0.03, 0.03, 0.7, COUL.jaune, x - 1.02, 0.65, z + 0.6, 0, 0, 0, 8); f.cyl(0.03, 0.03, 0.7, COUL.jaune, x + 0.42, 0.65, z + 0.6, 0, 0, 0, 8); [-1.02, 0.42].forEach(q => f.cyl(0.03, 0.03, 1.3, COUL.jaune, x + q, 0.98, z, Math.PI / 2, 0, 0, 8)); f.cyl(0.22, 0.22, 1.5, '#C25A2E', x + 0.95, 1.0, z - 0.35); f.tore(0.3, 0.2, '#C25A2E', x + 0.65, 1.72, z - 0.35, 0, 0, 0, Math.PI); f.cyl(0.16, 0.16, 1.0, '#1E9E8A', x + 1.0, 0.8, z + 0.3); f.cyl(0.21, 0.21, 0.1, COUL.jaune, x + 1.0, 1.3, z + 0.3);
      f.boule(0.34, COUL.blanc, x - 1.75, 0.3, z + 0.75, 0.95, 0.85, 1.2); f.boule(0.25, COUL.blanc, x - 1.75, 0.42, z + 1.15); [-1, 1].forEach(k => { f.boule(0.16, COUL.blanc, x - 1.75 + k * 0.2, 0.66, z + 1.05, 1, 1, 0.35); f.boule(0.11, '#FFB3C4', x - 1.75 + k * 0.2, 0.66, z + 1.1, 1, 1, 0.3); f.boule(0.04, COUL.encre, x - 1.75 + k * 0.1, 0.47, z + 1.37); }); f.boule(0.05, '#FF8FA8', x - 1.75, 0.38, z + 1.4); },
    (x, z) => { f.add(new THREE.CylinderGeometry(1.5, 1.6, 1.5, 28, 1, false, -Math.PI / 2, Math.PI), '#F3E2BC', x, 0.75, z - 0.4); f.boite(3.0, 1.5, 0.7, '#F3E2BC', x, 0.75, z - 0.6, 0.04); f.add(new THREE.SphereGeometry(1.52, 26, 12, 0, 6.283, 0, 1.571), '#5C7390', x, 1.5, z - 0.4, 0, 0, 0, 1, 0.55, 1); f.cyl(0.12, 0.16, 0.4, COUL.jaune, x, 2.45, z - 0.4); f.boule(0.15, COUL.rouge, x, 2.72, z - 0.4); for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; f.cyl(0.09, 0.1, 1.35, COUL.blanc, x + Math.sin(a) * 1.62, 0.68, z - 0.4 + Math.cos(a) * 1.62, 0, 0, 0, 10); } f.boite(0.7, 0.95, 0.12, '#7A1830', x, 0.48, z + 1.12, 0.04); [-2.0, 2.0].forEach((d, k) => { f.cyl(0.035, 0.035, 2.1, COUL.encre, x + d, 1.05, z + 0.5, 0, 0, 0, 8); f.boite(0.55, 0.34, 0.03, k ? '#FFC42E' : COUL.rouge, x + d + 0.29, 1.9, z + 0.5, 0.02); }); }
  ];
  function corpsFac(x, z, l, h) { f.boite(l, h, 1.4, '#F3E2BC', x, h / 2, z, 0.05); f.boite(l + 0.16, 0.12, 1.56, '#E2CB9A', x, h, z, 0.03); f.boite(l - 0.05, 0.42, 1.2, '#5C7390', x, h + 0.24, z, 0.1); const n = Math.floor(l / 0.62); for (let i = 0; i < n; i++) { const q = x - (n - 1) * 0.31 + i * 0.62; if (Math.abs(q - x) > 0.2) f.boite(0.32, 0.5, 0.06, '#8FC6F0', q, 0.45, z + 0.71, 0.08); f.boite(0.32, 0.36, 0.06, '#8FC6F0', q, 1.12, z + 0.71, 0.03); } f.boite(0.46, 0.72, 0.08, '#7A4A2A', x, 0.36, z + 0.72, 0.1); }
  ARRETS.forEach((a, i) => { M[i] && M[i](a[0], i === 4 ? a[1] : a[1] - 0.75); });
  [[-11.8, -3.6], [-9.2, -4.6], [-2.6, -4.9], [-0.4, -4.2], [5.8, -4.8], [11.9, -5.0], [-12.2, 1.2], [-4.6, 4.9], [0.6, 5.4], [-6.6, 5.6], [3.4, 5.6], [12.2, 2.9], [-7.8, -0.4], [4.6, 0.2], [0.8, 0.1], [7.6, -4.9], [-3.4, 0.4],
    [X2 - 12.0, -3.8], [X2 - 9.6, -4.9], [X2 - 2.6, -4.7], [X2 - 0.6, -3.9], [X2 + 5.6, -4.6], [X2 + 12.1, -4.8], [X2 - 5.9, 4.6], [X2 - 11.9, 5.0], [X2 + 1.8, 5.2], [X2 + 9.9, 5.0], [X2 + 12.3, 3.0], [X2 - 8.8, -2.4], [X2 + 0.2, 0.0], [X2 + 5.2, -0.7], [X2 + 3.2, 1.9]].forEach((p, i) => arbre(f, p[0], 0, p[1], 'rue', 0.62 + (i % 4) * 0.12));
  const maq = new THREE.Mesh(f.fin(), matiere); maq.castShadow = maq.receiveShadow = true; s.add(maq);
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(190, 90), eauMat); mer.rotation.x = -Math.PI / 2; mer.position.set(X2 / 2, -0.9, 0); s.add(mer);

  // Ambulance
  const amb = new THREE.Group(), caisse = maille(geo('ambulance', q => {
    q.boite(1.35, 0.62, 0.72, COUL.blanc, -0.1, 0.55, 0, 0.12); q.boite(0.5, 0.42, 0.7, COUL.blanc, 0.68, 0.44, 0, 0.12); q.boite(0.1, 0.28, 0.58, '#8FC6F0', 0.66, 0.68, 0, 0.03, 0, 0, 0.5); q.boite(0.3, 0.22, 0.74, '#8FC6F0', 0.42, 0.7, 0, 0.03);
    q.boite(1.37, 0.12, 0.74, COUL.faience, -0.1, 0.42, 0, 0.02); [0.375, -0.375].forEach(z => { q.boite(0.3, 0.1, 0.02, COUL.vert, -0.35, 0.68, z, 0.004); q.boite(0.1, 0.3, 0.02, COUL.vert, -0.35, 0.68, z, 0.004); }); q.boule(0.06, COUL.jaune, 0.92, 0.4, 0.22); q.boule(0.06, COUL.jaune, 0.92, 0.4, -0.22);
    [[0.5, 0.33], [0.5, -0.33], [-0.5, 0.33], [-0.5, -0.33]].forEach(p => { q.cyl(0.18, 0.18, 0.12, COUL.encre, p[0], 0.18, p[1], Math.PI / 2); q.cyl(0.08, 0.08, 0.13, COUL.acier, p[0], 0.18, p[1], Math.PI / 2); });
  }), matiereBrillante);
  const gyro = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.4), new THREE.MeshBasicMaterial({ color: '#2F9BFF' })); gyro.position.set(0.25, 0.92, 0); amb.add(caisse, gyro); s.add(amb);
  const etat = { x: ARRETS[0][0] - 1.4, z: ARRETS[0][1] + 1.4, vx: 0, vz: 0, cap: 0, proche: -1, vue: 0, pont: false };
  const disques = ARRETS.map((a, i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COUL.jaune, transparent: true })); m.position.set(a[0], 0.06, a[1] + 1.1); s.add(m); const p = sprite(null, 0.95, 20); p.position.set(a[0], [2.75, 2.75, 2.75, 2.75, 2.75, 3.4, 4.0, 3.2, 3.75, 3.35, 2.75, 3.7][i], a[1] - 0.6 + (i === 4 ? 1.0 : 0)); s.add(p); return { m: m, p: p }; });

  function panneau(i) {
    const N = NIVEAUX[i], e = Progres.etoiles(i), o = Progres.ouvert(i);
    const w = i > 8 ? 296 : 250;      // deux chiffres : un panneau plus large
    const t = toile(w, 120, g => {
      g.fillStyle = 'rgba(22,34,74,.25)'; rond(g, 6, 12, w - 12, 100, 26); g.fill(); g.fillStyle = o ? '#fff' : '#C9D4E8'; rond(g, 6, 4, w - 12, 100, 26); g.fill(); g.lineWidth = 7; g.strokeStyle = COUL.encre; g.stroke();
      g.fillStyle = o ? COUL.faience : '#7C8AAA'; g.font = '66px Caprasimo, Georgia, serif'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 26, 58);
      for (let k = 0; k < 3; k++) { const x = w - 132 + k * 46, y = 54; g.beginPath(); for (let q = 0; q < 10; q++) { const r = q % 2 ? 9.5 : 21, a = -Math.PI / 2 + q * Math.PI / 5; g[q ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.fillStyle = k < e ? '#FFC42E' : '#E3EAF6'; g.lineWidth = 5; g.strokeStyle = o ? COUL.encre : '#7C8AAA'; g.stroke(); g.fill(); }
    });
    t.ratio = w / 120; const p = disques[i].p; if (p.material.map) p.material.map.dispose(); p.material.map = t; p.material.needsUpdate = true; p.scale.set(p.haut * t.ratio, p.haut, 1);
  }
  function fiche() {
    const i = etat.proche, e = $('fiche'); if (i < 0) { e.classList.remove('on'); return; }
    const N = NIVEAUX[i], o = Progres.ouvert(i), r = Progres.lire(N.id);
    e.innerHTML = '<h2>' + N.nom + '</h2><p>' + N.lieu + '</p><div class="rang">' + [0, 1, 2].map(k => '<span class="' + (k < r.e ? 'eu' : '') + '">' + etoile() + '</span>').join('') + (r.s ? '<b>Record ' + r.s + '</b>' : '') + '</div><div class="apercu">' + N.recettes.map(k => svg(RECETTES[k].forme, couleurMelange(RECETTES[k].ing))).join('') + '</div><p class="appui">' + (o ? '<kbd>A</kbd> ou <kbd>Entrée</kbd> pour entrer' : 'Fermée. Gagnez une étoile à « ' + NIVEAUX[i - 1].nom + ' ».') + '</p>';
    // Du côté opposé à l'arrêt, pour ne jamais cacher l'ambulance
    e.className = 'on' + (o ? '' : ' ferme') + (ARRETS[i][0] - etat.vue < 0 ? ' droite' : '');
  }
  return {
    scene: s, camera: cam, etat: etat,
    cadrer() { cam.aspect = innerWidth / innerHeight; const l = 27.5, dv = 14.2 / 2 / Math.tan(15 * Math.PI / 180), dh = l / 2 / Math.tan(15 * Math.PI / 180) / cam.aspect, D = Math.max(dv, dh) * 1.0; etat.D = D; this.viser(); cam.updateProjectionMatrix(); },
    /* La caméra cadre une île entière et glisse vers l'autre pendant la traversée du pont */
    but() { const k = borne((etat.x - 9.5) / (X2 - 19), 0, 1); return k * k * (3 - 2 * k) * X2; },
    viser() { const x = etat.vue, D = etat.D; cam.position.set(x, Math.sin(0.86) * D, 1.0 + Math.cos(0.86) * D); cam.lookAt(x, 0, 0.6); d.position.set(x - 9, 16, 9); d.target.position.set(x, 0, 0); },
    entrer(i) { NIVEAUX.forEach((_, k) => { if (disques[k]) panneau(k); }); if (i !== undefined && ARRETS[i]) { etat.x = ARRETS[i][0] - 1.2; etat.z = ARRETS[i][1] + 1.9; } etat.vx = etat.vz = 0; etat.proche = -2; etat.pont = false; etat.vue = this.but(); this.cadrer(); $('collection').innerHTML = etoile() + ' ' + NIVEAUX.reduce((t, _, k) => t + Progres.etoiles(k), 0) + ' / ' + NIVEAUX.length * 3; },
    maj(dt, t) {
      let ax = 0, az = 0; Jeu.joueurs.forEach(j => { if (!j.bot) { ax += j.ax; az += j.az; } }); const n = Math.hypot(ax, az); if (n > 1) { ax /= n; az /= n; }
      const k = 1 - Math.exp(-5 * dt); etat.vx += (ax * 5.6 - etat.vx) * k; etat.vz += (az * 5.6 - etat.vz) * k;
      etat.x = borne(etat.x + etat.vx * dt, -12.6, X2 + 12.6); etat.z = borne(etat.z + etat.vz * dt, -6.4, 6.4);
      // Entre les deux îles, on ne passe que par le pont
      if (etat.x > PONT.x0 && etat.x < PONT.x1) { if (etat.pont || Math.abs(etat.z - PONT.z) < 0.9) { etat.pont = true; etat.z = borne(etat.z, PONT.z - 0.5, PONT.z + 0.5); } else { etat.x = etat.x < X2 / 2 ? PONT.x0 : PONT.x1; } } else etat.pont = false;
      etat.vue += (this.but() - etat.vue) * Math.min(1, dt * 5); this.viser();
      // Les bâtiments repoussent l'ambulance
      ARRETS.forEach((a, i) => { if (i === 4) { if (etat.x > 5.0 && etat.x < 13 && etat.z > 4.2) etat.z = 4.2; return; } const cx = a[0], cz = a[1] - 0.75, dx = etat.x - cx, dz = etat.z - cz, px = 1.95 - Math.abs(dx), pz = 1.35 - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) etat.x += Math.sign(dx || 1) * px; else etat.z += Math.sign(dz || 1) * pz; } });
      const v = Math.hypot(etat.vx, etat.vz); if (v > 0.4) { const c = Math.atan2(-etat.vz, etat.vx); let e = c - etat.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); etat.cap += e * Math.min(1, dt * 10); }
      amb.position.set(etat.x, 0.03, etat.z); amb.rotation.y = etat.cap; caisse.position.y = Math.abs(Math.sin(t * 16)) * 0.035 * Math.min(1, v / 3); caisse.rotation.x = Math.sin(t * 9) * 0.03 * Math.min(1, v / 3); gyro.material.color.set(Math.sin(t * 9) > 0 ? '#2F9BFF' : '#BFE0FF');
      let p = -1, pd = 1.5; ARRETS.forEach((a, i) => { if (!NIVEAUX[i]) return; const d = Math.hypot(etat.x - a[0], etat.z - a[1] - 1.1); if (d < pd) { pd = d; p = i; } disques[i].m.material.color.set(Progres.ouvert(i) ? COUL.jaune : '#A9B4CC'); disques[i].m.scale.setScalar(i === etat.proche ? 1.12 + Math.sin(t * 6) * 0.07 : 1); });
      if (p !== etat.proche) { etat.proche = p; fiche(); if (p >= 0) Son.menu(); }
      eauMat.uniforms.t.value = t;
    }
  };
})();
function cadrerCarte() { Carte.cadrer(); }
