'use strict';
/* =======================================================================
   MONDE — sols, murs, eau, glace, décor et atmosphère de chaque chapitre
   ======================================================================= */

/* Hauteur des murs. Les murs intérieurs sont bas (on voit par-dessus), le
   mur du fond est haut (il ne cache rien), celui du premier plan très bas. */
const H_MUR = 1.05, H_NORD = 2.25, H_SUD = 0.5;
function hauteurMur(x, z) { return z === 0 ? H_NORD : (z === HAUT - 1 ? H_SUD : H_MUR); }

/* ------------- Atmosphère : une direction de couleur par chapitre -------------
   cle / ciel / contre : [couleur, intensité]   env : [zénith, horizon, sol, force]
   brume : [couleur, densité, part à l'intérieur (0-1), hauteur]
   ombres / hautes : teinte des ombres et des hautes lumières (étalonnage)      */
const ATMOSPHERE = {
  labo:     { cle: [0xe4e6ff, 2.5], ciel: [0x9a9cc0, 0x5a4438, 1.0], contre: [0xa868ff, 0.7], env: [0x1a2348, 0x8ea6e8, 0x1a1418, 0.55],
              brume: [0x4a5c96, 0.75, 0.13, 0.6], ombres: [0.97, 0.96, 1.08], hautes: [1.05, 1.01, 0.93], expo: 1.1, sat: 1.12 },
  geneve:   { cle: [0xffb98a, 1.7], ciel: [0x9a6a88, 0x40202a, 1.1], contre: [0x5a78ff, 0.9], env: [0x2a1430, 0xe09a7a, 0x20100f, 0.5],
              brume: [0x6a3a5a, 0.6, 0.1, 0.5], ombres: [1.02, 0.92, 1.08], hautes: [1.07, 1.0, 0.9], expo: 1.12, sat: 1.0 },
  village:  { cle: [0xffd09a, 2.5], ciel: [0xb08a6a, 0x4a3020, 1.05], contre: [0x6a8cff, 0.9], env: [0x2a2a4a, 0xf0b070, 0x2a1a0c, 0.5],
              brume: [0x8a6a4a, 0.55, 0.12, 0.55], ombres: [0.98, 0.95, 1.06], hautes: [1.06, 1.01, 0.9], expo: 1.0, sat: 1.1 },
  orcades:  { cle: [0xbfd6e6, 2.3], ciel: [0x8aa6b4, 0x2f3a3e, 1.2], contre: [0xc08cff, 0.9], env: [0x34444e, 0xa8c4d0, 0x182024, 0.6],
              brume: [0x7c98a6, 0.95, 0.2, 0.7], ombres: [0.93, 0.99, 1.08], hautes: [1.02, 1.01, 0.97], expo: 1.02, sat: 1.05 },
  banquise: { cle: [0xffe2c4, 2.3], ciel: [0x9cc4f0, 0x54708c, 0.95], contre: [0x7ab4ff, 0.8], env: [0x3a68a8, 0xffd8b8, 0x24465e, 0.6],
              brume: [0x9cc0dc, 0.42, 0.05, 0.4], ombres: [0.9, 0.98, 1.12], hautes: [1.05, 1.0, 0.95], expo: 0.8, sat: 1.2 }
};

/* ------------------------------ Textures ------------------------------ */
function normaleDe(cv, force) {           // relief déduit de la luminosité du dessin
  const L = cv.width, H = cv.height, src = cv.getContext('2d').getImageData(0, 0, L, H).data;
  const out = document.createElement('canvas'); out.width = L; out.height = H;
  const g = out.getContext('2d'), im = g.createImageData(L, H), d = im.data, lum = new Float32Array(L * H);
  for (let i = 0; i < L * H; i++) lum[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
    const i = y * L + x, x1 = y * L + (x + 1) % L, x0 = y * L + (x + L - 1) % L, y1 = ((y + 1) % H) * L + x, y0 = ((y + H - 1) % H) * L + x;
    let nx = (lum[x0] - lum[x1]) * force, ny = (lum[y1] - lum[y0]) * force; const n = Math.hypot(nx, ny, 1);
    d[i * 4] = (nx / n * 0.5 + 0.5) * 255; d[i * 4 + 1] = (ny / n * 0.5 + 0.5) * 255; d[i * 4 + 2] = (1 / n * 0.5 + 0.5) * 255; d[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = texCanvas(out); t.colorSpace = THREE.NoColorSpace; return t;
}
function matTexture(cv, force, rug) {
  const t = texCanvas(cv);
  return patiner(new THREE.MeshStandardMaterial({ map: t, normalMap: normaleDe(cv, force), roughness: rug }), { usure: 0.55 });
}

function dessinerPlancher(cv, L, H) {     // plancher de grange : lames, nœuds, clous
  const P = 96; cv.width = L * P; cv.height = H * P; const g = cv.getContext('2d'), r = rngSol(91);
  const lame = P / 2.5;
  for (let j = 0; j * lame < cv.height; j++) {
    let x = -r() * 300;
    while (x < cv.width) {
      const w = 220 + r() * 260, y = j * lame, t = 0.8 + r() * 0.42;
      g.fillStyle = teinteSol(0x8a5f3c, t); g.fillRect(x, y, w, lame);
      for (let k = 0; k < 7; k++) { g.strokeStyle = 'rgba(40,22,10,' + (0.07 + r() * 0.16) + ')'; g.lineWidth = 0.8 + r() * 1.4; const yy = y + r() * lame; g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy + (r() - 0.5) * 9, x + w * 0.6, yy + (r() - 0.5) * 9, x + w, yy); g.stroke(); }
      if (r() < 0.4) { const nx = x + r() * w, ny = y + lame * (0.3 + r() * 0.4); for (let k = 3; k > 0; k--) { g.strokeStyle = 'rgba(40,20,8,.35)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(nx, ny, k * 4.5, k * 2.4, 0, 0, 6.3); g.stroke(); } }
      g.fillStyle = 'rgba(16,8,4,.85)'; g.fillRect(x, y, 2.4, lame);
      [8, w - 9].forEach(dx => [0.25, 0.75].forEach(f => { g.fillStyle = 'rgba(20,14,10,.8)'; g.beginPath(); g.arc(x + dx, y + lame * f, 1.9, 0, 6.3); g.fill(); }));
      x += w;
    }
    g.fillStyle = 'rgba(16,8,4,.8)'; g.fillRect(0, j * lame, cv.width, 2.4);
  }
  return cv;
}

function dessinerMurs(cv, mode) {         // couvre 4 cases × H_NORD
  const W = cv.width = 1024, H = cv.height = 576, g = cv.getContext('2d'), r = rngSol(mode.length * 77 + 5);
  const bloc = (x, y, w, h, c, k) => { g.fillStyle = teinteSol(c, k); g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, 6); g.fill();
    g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x + 5, y + 3, w - 10, 3); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x + 5, y + h - 7, w - 10, 4); };
  if (mode === 'discretion') {            // chaumière : torchis et colombages
    g.fillStyle = '#b79a72'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,235,200,.09)' : 'rgba(70,45,20,.10)'; g.beginPath(); g.ellipse(r() * W, r() * H, 3 + r() * 16, 2 + r() * 8, r() * 3, 0, 6.3); g.fill(); }
    const poutre = (x, y, w, h) => { g.fillStyle = '#23150b'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = teinteSol(0x5f3f25, 0.85 + r() * 0.3); g.fillRect(x, y, w, h);
      for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(25,12,4,.3)'; w > h ? g.fillRect(x, y + r() * h, w, 1.6) : g.fillRect(x + r() * w, y, 1.6, h); } };
    [0, 256, 512, 768].forEach(x => poutre(x, 0, 44, H)); poutre(0, 0, W, 46); poutre(0, 268, W, 38); poutre(0, H - 60, W, 60);
  } else if (mode === 'defense') {        // manoir : boiseries et damas lie-de-vin
    g.fillStyle = '#7a2f42'; g.fillRect(0, 0, W, H);
    for (let y = -20; y < H; y += 74) for (let x = 0; x < W; x += 64) { const dx = ((y + 20) / 74 % 2) * 32; g.save(); g.translate(x + dx + 16, y + 37); g.fillStyle = 'rgba(214,150,110,.34)';
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -13, 6, 14, 0, 0, 6.3); g.fill(); } g.fillStyle = 'rgba(240,190,130,.4)'; g.beginPath(); g.arc(0, 0, 5, 0, 6.3); g.fill(); g.restore(); }
    g.fillStyle = '#4a2c1c'; g.fillRect(0, H - 250, W, 250); g.fillStyle = '#8a5a38'; g.fillRect(0, H - 262, W, 18); g.fillStyle = '#d0a060'; g.fillRect(0, H - 264, W, 4);
    for (let x = 0; x < W; x += 128) { g.fillStyle = '#6b4228'; g.fillRect(x + 8, H - 232, 112, 190); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 20, H - 220, 88, 166); g.fillStyle = '#7d4e30'; g.fillRect(x + 24, H - 214, 80, 156); }
    g.fillStyle = '#3a2214'; g.fillRect(0, H - 34, W, 34);
  } else {                                // pierre appareillée
    const c = mode === 'demontage' ? 0x7d8f98 : 0x868092, joint = mode === 'demontage' ? '#2b363c' : '#302c3a';
    g.fillStyle = joint; g.fillRect(0, 0, W, H);
    const rangs = 9, h = H / rangs;
    for (let j = 0; j < rangs; j++) { let x = -(j % 2) * 60; while (x < W) { const w = 92 + Math.round(r() * (mode === 'demontage' ? 90 : 46)); bloc(x, j * h, w, h, c, 0.78 + r() * 0.42); if (r() < 0.12) { g.fillStyle = 'rgba(110,150,80,.28)'; g.beginPath(); g.ellipse(x + w / 2, j * h + h * 0.8, w * 0.4, h * 0.3, 0, 0, 6.3); g.fill(); } x += w; } }
  }
  const bas = g.createLinearGradient(0, H * 0.7, 0, H); bas.addColorStop(0, 'rgba(0,0,0,0)'); bas.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = bas; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(r() * W, r() * H, 2, 2); }
  return cv;
}

/* --------------------------------- Eau -------------------------------- */
const MAT_EAU = new THREE.ShaderMaterial({
  uniforms: { temps: { value: 0 }, fond: { value: new THREE.Color(0x06202e) }, ciel: { value: new THREE.Color(0x7fa8c8) }, lune: { value: new THREE.Vector3(-0.45, 0.75, 0.45).normalize() }, houle: { value: 1 }, eclat: { value: 1 } },
  vertexShader: `varying vec3 vP; uniform float temps, houle; void main(){ vec4 w = modelMatrix * vec4(position, 1.0);
    w.y += (sin(w.x * 0.9 + temps * 1.1) + sin(w.z * 1.3 - temps * 0.8)) * 0.035 * houle; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vP; uniform float temps, houle, eclat; uniform vec3 fond, ciel, lune; ${GLSL_BRUIT3}
    float vague(vec2 p){ return nB(vec3(p * 1.1 + vec2(temps * 0.16, temps * 0.10), temps * 0.22)) * 0.6 + nB(vec3(p * 2.7 - vec2(temps * 0.22, temps * 0.05), temps * 0.35)) * 0.28 + nB(vec3(p * 6.3 + temps * 0.2, temps * 0.6)) * 0.12; }
    void main(){ vec2 p = vP.xz; float e = 0.06, h = vague(p);
      vec3 n = normalize(vec3((h - vague(p + vec2(e, 0.0))) / e * 0.55 * houle, 1.0, (h - vague(p + vec2(0.0, e))) / e * 0.55 * houle));
      vec3 v = normalize(cameraPosition - vP); float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      vec3 r = reflect(-v, n);
      vec3 c = mix(fond * (0.65 + h * 0.9), ciel, clamp(fr * 2.2 + smoothstep(0.62, 0.95, h) * 0.12, 0.0, 1.0));
      c += ciel * pow(max(dot(r, lune), 0.0), 90.0) * 5.0 * eclat + ciel * smoothstep(0.71, 0.80, h) * 0.22 * houle;
      gl_FragColor = vec4(c, 1.0); }`
});
MAT_EAU.userData.partage = true;

/* -------------------------------- Glace -------------------------------
   Vraies plaques en volume : contour facetté qui remplit son rectangle,
   tranche bleutée, dessus neigeux. Remplacent les images étirées.        */
function plaqueGlace(l, h, graine, epaisseur) {
  const n = 16, pts = [], sh = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a = (i + (bruitHash(graine + i * 3.7) - 0.5) * 0.5) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const k = 1 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), 0.2), j = 0.93 + bruitHash(graine * 2.3 + i * 1.9) * 0.07;
    pts.push(new THREE.Vector2(c * k * j * l / 2, s * k * j * h / 2));
  }
  sh.setFromPoints(pts);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: epaisseur, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.07, bevelSegments: 2, steps: 1 });
  geo.rotateX(-ROT90); geo.translate(0, -epaisseur - 0.05 + 0.012, 0);
  // Dessus blanc, tranche bleue : par sommets, un seul matériau
  const N = geo.attributes.normal, nb = N.count, col = new Float32Array(nb * 3), rm = new Float32Array(nb * 3), a = new THREE.Color(0xcfe3f0), b = new THREE.Color(0x3f9ad0);
  for (let i = 0; i < nb; i++) { const t = Math.max(0, N.getY(i)); const k = t > 0.9 ? a : b; col[i * 3] = k.r; col[i * 3 + 1] = k.g; col[i * 3 + 2] = k.b; rm[i * 3] = t > 0.9 ? 0.62 : 0.2; rm[i * 3 + 2] = t > 0.9 ? 0 : 0.35; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aRM', new THREE.BufferAttribute(rm, 3));
  const m = new THREE.Mesh(geo, MAT_FUSION); m.castShadow = m.receiveShadow = true;
  // Fractures fines prises dans la glace
  const g = new THREE.Group(); g.add(m);
  const mf = new THREE.LineBasicMaterial({ color: 0x8cc0dc, transparent: true, opacity: 0.55 }), seg = [];
  for (let i = 0; i < Math.max(3, Math.round(l)); i++) { let x = (bruitHash(graine + i * 5.1) - 0.5) * l * 0.7, z = (bruitHash(graine + i * 8.3) - 0.5) * h * 0.7, d = bruitHash(graine + i) * 6.3;
    for (let k = 0; k < 4; k++) { const nx = x + Math.cos(d) * 0.32, nz = z + Math.sin(d) * 0.32; if (Math.abs(nx) > l * 0.42 || Math.abs(nz) > h * 0.42) break; seg.push(x, 0.018, z, nx, 0.018, nz); x = nx; z = nz; d += (bruitHash(graine + i * 2 + k) - 0.5) * 1.7; } }
  const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); g.add(new THREE.LineSegments(gl, mf));
  return g;
}
function iceberg(h, R, graine) {
  const g = new THREE.Group(), n = 3 + Math.floor(bruitHash(graine) * 2);
  for (let i = 0; i < n; i++) {
    const hh = h * (i ? 0.45 + bruitHash(graine + i) * 0.35 : 1), geo = new THREE.IcosahedronGeometry(1, 1), P = geo.attributes.position;
    for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k), j = 0.78 + bruitHash(Math.round(x * 9) + Math.round(y * 9) * 3.1 + Math.round(z * 9) * 7.7 + graine + i) * 0.4; P.setXYZ(k, x * j * R * (y > 0 ? 1 - y * 0.55 : 1), y * hh * j * (y < 0 ? 0.3 : 1), z * j * R * (y > 0 ? 1 - y * 0.55 : 1)); }
    geo.computeVertexNormals();
    g.add(pose(new THREE.Mesh(geo, mat(i % 2 ? 0x9ccbe6 : 0xdcecf6, 0.45)), i ? (bruitHash(graine + i * 4) - 0.5) * R * 1.7 : 0, -0.08, i ? (bruitHash(graine + i * 6) - 0.5) * R * 1.2 : 0, 0, bruitHash(graine + i * 9) * 6));
  }
  return g;
}

/* ------------------------------ Mobilier ------------------------------ */
function fenetre(x, l, h, teinte, force, rideaux) {
  const g = new THREE.Group(), y0 = 0.72, ch = h - l / 2;
  g.add(pose(boite(l + 0.2, ch + 0.1, 0.1, 0x6e6a74, 0.9), 0, y0 + ch / 2, 0), pose(cyl(l / 2 + 0.1, l / 2 + 0.1, 0.1, 0x6e6a74, 0.9, 0, 26), 0, y0 + ch, 0, ROT90));
  g.add(pose(boite(l, ch, 0.04, lueur(teinte, force), 0, 0, 0.004), 0, y0 + ch / 2, 0.045), pose(cyl(l / 2, l / 2, 0.04, lueur(teinte, force), 0, 0, 26), 0, y0 + ch, 0.045, ROT90));
  g.add(pose(boite(0.035, h, 0.05, 0x2a2622, 0.7), 0, y0 + h / 2, 0.075)); [0.28, 0.62, 0.95].forEach(f => g.add(pose(boite(l, 0.03, 0.05, 0x2a2622, 0.7), 0, y0 + ch * f, 0.075)));
  g.add(pose(boite(l + 0.34, 0.09, 0.24, 0x8a8690, 0.85), 0, y0 - 0.03, 0.06));
  if (rideaux) [-1, 1].forEach(s => { for (let k = 0; k < 4; k++) g.add(pose(cyl(0.05, 0.075, h + 0.25, rideaux, 0.8, 0, 8), s * (l / 2 + 0.02 + k * 0.075), y0 + h / 2 - 0.12, 0.11 + (k % 2) * 0.03)); g.add(pose(boite(0.3, 0.05, 0.12, C_LAITON, 0.3, 0.9), s * (l / 2 + 0.14), y0 + h * 0.42, 0.14)); });
  if (rideaux) g.add(pose(cyl(0.025, 0.025, l + 0.9, C_LAITON, 0.3, 0.9, 8), 0, y0 + h + 0.06, 0.13, 0, 0, ROT90));
  g.position.set(x, 0, 1.0); return g;
}
/* Tache de lumière projetée au sol par une fenêtre */
function lumiereAuSol(x, l, c, force) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d');
  g.filter = 'blur(3px)'; g.fillStyle = '#fff'; [[14, 54], [62, 54]].forEach(([px]) => [[96, 40], [142, 42], [190, 52]].forEach(([py, ph]) => g.fillRect(px, py, 46, ph))); g.beginPath(); g.ellipse(61, 90, 46, 50, 0, Math.PI, 0); g.fill();
  g.filter = 'none'; g.globalCompositeOperation = 'destination-in'; const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  const t = texCanvas(cv), m = new THREE.Mesh(new THREE.PlaneGeometry(l * 1.5, 3), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(c).multiplyScalar(force), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.set(-ROT90, 0, -0.12); m.position.set(x + 0.25, 0.024, 2.6); return m;
}
function etagere(x, graine) {
  const g = new THREE.Group(), r = rngSol(graine), T = [0x7fd8b0, 0xd88a4a, 0xb06bd8, 0x6ab0e0, 0xe0c060];
  [1.0, 1.5].forEach(y => { g.add(pose(boite(1.25, 0.06, 0.26, C_BOIS, 0.7), 0, y, 0.1)); let px = -0.54;
    while (px < 0.52) { const k = r(); if (k < 0.45) { const h = 0.14 + r() * 0.16, R = 0.045 + r() * 0.03, c = T[Math.floor(r() * 5)]; g.add(pose(cyl(R, R, h, c, 0.15, 0.1), px + R, y + 0.03 + h / 2, 0.12), pose(cyl(R * 0.6, R * 0.6, 0.04, C_BOIS_S, 0.8), px + R, y + 0.05 + h, 0.12)); px += R * 2 + 0.03; }
      else if (k < 0.85) { const h = 0.2 + r() * 0.12, w = 0.045 + r() * 0.03; g.add(pose(boite(w, h, 0.17, [0x7a2a2a, 0x2a4a7a, 0x3a6a3a, 0x6a4a2a, 0x5a2a5a][Math.floor(r() * 5)], 0.75, 0, 0.008), px + w / 2, y + 0.03 + h / 2, 0.11, 0, 0, (r() - 0.5) * 0.1)); px += w + 0.008; }
      else { g.add(pose(sph(0.075, C_OS, 0.6, 0, 1, 1.05, 1.1), px + 0.08, y + 0.1, 0.13), pose(sph(0.02, 0x15100c), px + 0.055, y + 0.115, 0.2), pose(sph(0.02, 0x15100c), px + 0.105, y + 0.115, 0.2)); px += 0.2; } } });
  g.position.set(x, 0, 1.0); return g;
}
function torche(x, c) {
  const g = new THREE.Group(); g.add(pose(boite(0.1, 0.24, 0.05, C_FER, 0.5, 0.8), 0, 1.28, 0.03), pose(cyl(0.035, 0.025, 0.36, C_BOIS_S, 0.9), 0, 1.42, 0.13, 0.35), pose(tore(0.05, 0.014, C_FER, 0.4, 0.8), 0, 1.57, 0.185, ROT90 + 0.35));
  const f = creerFlamme(c || 0xffa850, 1, 5, false, 1.5); f.position.set(0, 1.62, 0.21); g.add(f); g.position.set(x, 0, 1.0); return g;
}
function portrait(x, c, graine) {
  const g = new THREE.Group(); g.add(pose(boite(0.62, 0.8, 0.07, C_LAITON, 0.35, 0.85), 0, 1.55, 0.03), pose(boite(0.48, 0.66, 0.03, c, 0.7), 0, 1.55, 0.07));
  g.add(pose(sph(0.09, 0xd8b090, 0.8, 0, 1, 1.2, 0.2), 0, 1.65, 0.085), pose(sph(0.1, [0x2a1a12, 0x6a4a2a, 0x8a8078][graine % 3], 0.9, 0, 1, 0.8, 0.18), 0, 1.72, 0.082), pose(sph(0.18, [0x2a3040, 0x5a2030, 0x2a3a2a][graine % 3], 0.9, 0, 1, 0.8, 0.12), 0, 1.35, 0.082), pose(boite(0.07, 0.09, 0.02, 0xf0eadc, 0.9), 0, 1.49, 0.1));
  g.position.set(x, 0, 1.0); return g;
}
function arbreMort(h, graine) {
  const g = new THREE.Group(), r = rngSol(graine), c = 0x3c332e;
  g.add(pose(cyl(0.05, 0.14, h, c, 1, 0, 7), 0, h / 2, 0, 0, 0, (r() - 0.5) * 0.14));
  for (let i = 0; i < 9; i++) { const y = h * (0.35 + r() * 0.62), l = h * (0.2 + r() * 0.25), a = r() * 6.28, b = new THREE.Group(); b.add(pose(cyl(0.012, 0.04, l, c, 1, 0, 5), 0, l / 2, 0), pose(cyl(0.006, 0.018, l * 0.5, c, 1, 0, 4), l * 0.12, l * 0.78, 0, 0, 0, -0.7)); g.add(pose(b, 0, y, 0, 0, a, 0.75 + r() * 0.5)); }
  return g;
}
function sapin(h) { const g = new THREE.Group(); g.add(pose(cyl(0.06, 0.09, h * 0.3, 0x4a3526, 1, 0, 6), 0, h * 0.15, 0)); for (let i = 0; i < 4; i++) g.add(pose(new THREE.Mesh(new THREE.ConeGeometry(h * (0.26 - i * 0.05), h * 0.36, 8), mat([0x2f4a3a, 0x38583f][i % 2], 1)), 0, h * (0.36 + i * 0.19), 0, 0, i)); return g; }

/* ============================ CONSTRUCTION ============================ */
function construireSol(fixe) {
  const mode = niveauCourant.mode;
  if (mode === 'glace') return;
  const cv = document.createElement('canvas');
  if (mode === 'discretion') dessinerPlancher(cv, LARG, HAUT);
  else dessinerSol(cv, mode, LARG, HAUT, niveauCourant.sol, niveauCourant.damier, null);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(LARG, HAUT), matTexture(cv, 2.2, mode === 'defense' ? 0.45 : 0.62));
  sol.rotation.x = -ROT90; sol.position.set(LARG / 2, 0, HAUT / 2); sol.receiveShadow = true;
  groupeMonde.add(sol);
}
function construireMurs(fixe) {
  if (niveauCourant.mode === 'glace') {
    for (let z = 0; z < HAUT; z++) for (let x = 0; x < LARG; x++) {
      if (PLAN[z][x] !== '#' || !(x === 0 || z === 0 || x === LARG - 1 || z === HAUT - 1) || (z > 0 && PLAN[z - 1][x] === 'K')) continue;
      const gr = x * 7.3 + z * 13.1, sud = z === HAUT - 1;
      fixe.add(pose(iceberg(sud ? 0.45 : 0.8 + bruitHash(gr) * (z === 0 ? 1.5 : 0.8), 0.5 + bruitHash(gr + 2) * 0.16, gr), x + 0.5, 0, z + 0.5 + (sud ? 0.2 : 0)));
    }
    return;
  }
  const geos = [], chaperon = { aucun: 0x5a5662, defense: 0x573424, discretion: 0x4a3120, demontage: 0x5e6f78 }[niveauCourant.mode];
  for (let z = 0; z < HAUT; z++) for (let x = 0; x < LARG; x++) {
    if (PLAN[z][x] !== '#' || (z > 0 && PLAN[z - 1][x] === 'K')) continue;
    const h = hauteurMur(x, z), b = new THREE.BoxGeometry(1, h, 1); b.translate(x + 0.5, h / 2, z + 0.5);
    const P = b.attributes.position, N = b.attributes.normal, uv = b.attributes.uv;     // UV du monde : pas de motif répété à chaque case
    for (let i = 0; i < P.count; i++) uv.setXY(i, (Math.abs(N.getX(i)) > 0.5 ? P.getZ(i) : P.getX(i)) / 4, P.getY(i) / H_NORD);
    geos.push(b);
    fixe.add(pose(boite(1.06, 0.13, 1.06, chaperon, 0.8, 0, 0.035), x + 0.5, h + 0.055, z + 0.5));
  }
  const m = matTexture(dessinerMurs(document.createElement('canvas'), niveauCourant.mode), 3.2, 0.85);
  [m.map, m.normalMap].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; });
  const murs = new THREE.Mesh(THREE.mergeGeometries(geos), m); murs.castShadow = murs.receiveShadow = true;
  geos.forEach(g => g.dispose()); groupeMonde.add(murs);
}
function construireTapis(fixe) {
  const n = PLAN[Math.floor(TAPIS_Z)].split('').filter(c => c === '>').length, x0 = PLAN[Math.floor(TAPIS_Z)].indexOf('>'), glace = niveauCourant.mode === 'glace';
  if (glace) for (let i = 0; i < n * 3; i++) fixe.add(pose(boite(0.3, 0.06, 0.94, [0x9a7048, 0x86603c, 0xa87c52][i % 3], 0.85, 0, 0.015), x0 + 0.17 + i / 3, 0.035, TAPIS_Z, 0, (bruitHash(i) - 0.5) * 0.05));
  else {
    texTapis.repeat.set(n, 1);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(n, 0.84), patiner(new THREE.MeshStandardMaterial({ map: texTapis, roughness: 0.6 }), { usure: 0.6 }));
    b.rotation.x = -ROT90; b.position.set(x0 + n / 2, 0.045, TAPIS_Z); b.receiveShadow = true; groupeMonde.add(b);
    [-0.46, 0.46].forEach(dz => { fixe.add(pose(boite(n, 0.09, 0.08, C_LAITON, 0.35, 0.85, 0.02), x0 + n / 2, 0.045, TAPIS_Z + dz)); for (let i = 0; i <= n; i++) fixe.add(pose(sph(0.03, 0x8a6a30, 0.3, 0.9), x0 + i, 0.09, TAPIS_Z + dz)); });
  }
}
function construireExterieur(fixe) {
  const mode = niveauCourant.mode, r = rngSol(mode.length * 31 + 3), marin = mode === 'glace' || mode === 'demontage';
  if (marin) {
    const eau = new THREE.Mesh(new THREE.PlaneGeometry(70, 50, 70, 50), MAT_EAU); eau.rotation.x = -ROT90; eau.position.set(LARG / 2, mode === 'glace' ? -0.2 : -0.35, HAUT / 2); groupeMonde.add(eau);
    const u = MAT_EAU.uniforms; if (mode === 'glace') { u.fond.value.set(0x0b4a6e); u.ciel.value.set(0xffd9b8); u.houle.value = 0.75; u.eclat.value = 1; } else { u.fond.value.set(0x1a3c48); u.ciel.value.set(0xa8c4d0); u.houle.value = 1.7; u.eclat.value = 0.4; }
  } else {
    const c = { aucun: 0x3c4438, defense: 0x3a4a34, discretion: 0x4a5232 }[mode];
    const t = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), patiner(mat(c, 1), { usure: 1.7 })); t.rotation.x = -ROT90; t.position.set(LARG / 2, -0.05, HAUT / 2); t.receiveShadow = true; groupeMonde.add(t);
  }
  const bord = (n, d, f) => { for (let i = 0; i < n; i++) { const k = i % 4, e = 0.7 + r() * d; const x = k === 0 ? -e : k === 1 ? LARG + e : r() * LARG, z = k < 2 ? r() * HAUT : k === 2 ? -e * 0.8 : HAUT + e * 0.7; const o = f(i, k, z); if (o) fixe.add(pose(o, x, o.userData.y || 0, z, 0, r() * 6.28)); } };
  if (mode === 'aucun') bord(46, 4, (i, k, z) => i % 3 === 0 && k !== 3 ? arbreMort(1.6 + r() * 1.6, i + 5) : pose(boite(0.4, 0.4 + r() * 0.3, 0.12, 0x6e7278, 0.95), 0, 0, 0));
  if (mode === 'defense') bord(44, 4, (i, k) => k === 3 ? sph(0.35 + r() * 0.2, 0x33482f, 1, 0, 1, 0.8, 1) : sapin(1.2 + r() * 1.5));
  if (mode === 'discretion') bord(48, 4, (i, k) => k !== 3 && i % 2 ? arbreMort(1.4 + r() * 1.3, i + 40) : sph(0.2 + r() * 0.25, i % 3 ? 0x6b7038 : 0x8a7a3a, 1, 0, 1, 0.7, 1));
  if (mode === 'demontage') bord(60, 2.6, () => { const o = sph(0.35 + r() * 0.6, 0x5a6a72, 0.8, 0, 1, 0.5 + r() * 0.5, 1); o.userData.y = -0.2; return o; });
}
function construireDecorFond(fixe) {
  const m = niveauCourant.mode;
  if (m === 'aucun') {
    [5.6, 13.4].forEach(x => { fixe.add(fenetre(x, 0.85, 1.35, 0x9fb8ff, 1.7)); groupeMonde.add(lumiereAuSol(x, 0.85, 0x7f9cff, 0.5)); });
    fixe.add(etagere(7.4, 3), etagere(11.8, 9), etagere(15, 14)); [4.4, 14.6 - 0.4].forEach(() => 0); fixe.add(torche(1.4), torche(18.2));
  } else if (m === 'defense') {
    [4.4, 16.4].forEach(x => { fixe.add(fenetre(x, 0.95, 1.35, 0x8aa0e8, 1.3, 0x8a2438)); groupeMonde.add(lumiereAuSol(x, 0.95, 0x7088e0, 0.4)); });
    fixe.add(portrait(2.3, 0x3a3040, 0), portrait(8.5, 0x2a3a34, 1), portrait(11.5, 0x40302a, 2), portrait(14.2, 0x30283a, 1), torche(6.2, 0xffc070), torche(18.2, 0xffc070));
    const t = new THREE.Group();                                                       // tapis d'apparat, avec sa bordure
    t.add(pose(boite(3.2, 0.02, HAUT - 5, 0xb8893e, 0.95, 0, 0.006), 0, 0, 0), pose(boite(2.96, 0.024, HAUT - 5.24, 0x7a1f30, 0.95, 0, 0.006), 0, 0, 0), pose(boite(2.6, 0.027, HAUT - 5.6, 0xa03044, 0.95, 0, 0.006), 0, 0, 0));
    for (let k = 0; k < 3; k++) t.add(pose(boite(0.62, 0.03, 0.62, 0xb8893e, 0.95, 0, 0.006), 0, 0, -1.4 + k * 1.4, 0, 0.785), pose(boite(0.44, 0.034, 0.44, 0x7a1f30, 0.95, 0, 0.006), 0, 0, -1.4 + k * 1.4, 0, 0.785));
    fixe.add(pose(t, LARG / 2, 0.012, 3.5));
  } else if (m === 'discretion') {
    [13.2, 16.2].forEach(x => { fixe.add(fenetre(x, 0.9, 1.2, 0xffb060, 1.5)); groupeMonde.add(lumiereAuSol(x, 0.9, 0xff9a48, 0.45)); });
    fixe.add(torche(3.5), torche(6.5), torche(18.4));
    [[11.6, 0], [14.7, 1], [17.6, 0]].forEach(([x, k]) => { const o = new THREE.Group(); o.add(pose(cyl(0.022, 0.022, 1.1, C_BOIS, 0.9, 0, 8), 0, 1.3, 0.06, 0, 0, 0.1)); if (k) o.add(pose(boite(0.36, 0.06, 0.04, C_FER, 0.4, 0.8), 0.05, 0.76, 0.06, 0, 0, 0.5)); else [-0.08, 0, 0.08].forEach(d => o.add(pose(cyl(0.01, 0.01, 0.3, C_FER, 0.4, 0.8, 6), 0.07 + d, 0.65, 0.06))); fixe.add(pose(o, x, 0, 1)); });
    // La charpente n'est plus qu'aux murs : les poutres traversantes cachaient les joueurs
    for (let x = 1; x < LARG - 1; x += 3.6) fixe.add(pose(boite(0.2, 0.2, 0.7, C_BOIS_S, 0.95), x + 0.5, 2.1, 1.25), pose(boite(0.13, 0.13, 0.75, C_BOIS_S, 0.95), x + 0.5, 1.75, 1.2, 0.8));
    const g2 = rngSol(12); niveauCourant.points.slice(0, 3).concat([[18.4, 2.2], [13.2, 5.2]]).forEach(([x, z], i) => { fixe.add(pose(cyl(0.34, 0.34, 0.52, 0xd6ae52, 1, 0, 14), x + 0.9, 0.3, z + 0.9, 0, i, ROT90), pose(tore(0.345, 0.014, 0x8a6a30, 1), x + 0.9, 0.3, z + 0.9, 0, i + ROT90, 0)); for (let k = 0; k < 16; k++) fixe.add(pose(boite(0.26, 0.01, 0.018, k % 2 ? 0xe0bc62 : 0xb8923e, 1, 0, 0.002), x + 0.4 + g2() * 1.1, 0.012, z + 0.4 + g2() * 1.1, 0, g2() * 3.1)); });
  } else if (m === 'demontage') {
    [4, 10.5, 17].forEach(x => { fixe.add(fenetre(x, 0.8, 1.2, 0xb4d0dc, 1.35)); groupeMonde.add(lumiereAuSol(x, 0.8, 0x9cc0d0, 0.34)); });
    fixe.add(torche(7), torche(14), etagere(12.3, 21));
    [8.6, 1.9].forEach(x => { const o = new THREE.Group(); o.add(pose(tore(0.22, 0.05, 0xd8c08a, 1), 0, 1.45, 0.08), pose(tore(0.17, 0.04, 0xc8ac72, 1), 0.02, 1.42, 0.13)); fixe.add(pose(o, x, 0, 1)); });
  } else if (m === 'glace') {
    for (let i = 0; i < 8; i++) { const c = i % 2 ? -1 : 1, b = iceberg(1.2 + bruitHash(i) * 2, 0.9 + bruitHash(i + 4) * 0.8, i * 17 + 3); b.position.set(LARG / 2 + c * (LARG / 2 + 1.8 + bruitHash(i * 3) * 4), -0.1, 1 + bruitHash(i * 5) * (HAUT - 2)); fusionner(b); groupeMonde.add(b); Mode.derive.push({ mesh: b, base: b.position.y, ph: i }); }
    niveauCourant.blocs.forEach((b, i) => groupeMonde.add(pose(plaqueGlace(b.w, b.h, i * 11 + 2, 0.3), b.cx, i * 0.0015, b.cz)));
    niveauCourant.ponts.forEach(([x, z], i) => groupeMonde.add(pose(plaqueGlace(3.5, 2.4, i * 7 + 60, 0.26), x, 0.008 + i * 0.002, z)));
    for (let i = 0; i < 34; i++) { const x = bruitHash(i * 2.1) * LARG, z = bruitHash(i * 4.7) * HAUT; if (estSolide(Math.floor(x), Math.floor(z))) continue; groupeMonde.add(pose(plaqueGlace(0.35 + bruitHash(i) * 0.4, 0.3 + bruitHash(i + 9) * 0.35, i * 3 + 100, 0.06), x, -0.17, z, 0, i)); }
  }
}
function appliquerAtmosphere() {
  const A = ATMOSPHERE[niveauCourant.id], cx = LARG / 2, cz = HAUT / 2;
  soleil.color.set(A.cle[0]); soleil.intensity = soleil.userData.base = A.cle[1];
  soleil.target.position.set(cx, 0, cz); soleil.target.updateMatrixWorld(); soleil.position.set(cx - 7.5, 15, cz + 7);
  const d = Math.hypot(LARG, HAUT) / 2 + 1.5, o = soleil.shadow.camera; o.left = -d; o.right = d; o.top = d * 0.75; o.bottom = -d * 0.75; o.near = 2; o.far = 40; o.updateProjectionMatrix();
  hemisphere.color.set(A.ciel[0]); hemisphere.groundColor.set(A.ciel[1]); hemisphere.intensity = A.ciel[2];
  appoint.color.set(A.contre[0]); appoint.intensity = A.contre[1]; appoint.position.set(cx + 8, 7, cz - 9); appoint.target.position.set(cx, 0, cz); appoint.target.updateMatrixWorld();
  const e = Rendu.environnement(A.env[0], A.env[1], A.env[2], A.env[3]); scene.environment = e.texture; scene.environmentIntensity = e.force;
  const U = Rendu.U; U.brumeCoul.value.set(A.brume[0]); U.brume.value = A.brume[1]; U.brumeDedans.value = A.brume[2]; U.brumeHaut.value = A.brume[3];
  U.ombresT.value.setRGB(...A.ombres); U.hautesT.value.setRGB(...A.hautes); U.exposition.value = A.expo * ((window.REGLAGES_RENDU || {}).exposition || 1); U.saturation.value = A.sat; U.monde.value.set(LARG, HAUT);
  renderer.setClearColor(new THREE.Color(A.brume[0]).multiplyScalar(0.35), 1);
}
