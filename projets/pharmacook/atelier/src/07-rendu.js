/* =======================================================================
   RENDU — scène, lumière, décor, personnages, effets
   ======================================================================= */
/* Une palette par décor : sol en damier, meubles, plan de travail, extérieur */
const DECORS = {
  rue:       { sol: ['#EAF3FB', '#B9D8F2'], joint: '#8FB6DC', meuble: '#2F6BE0', porte: '#4C86F2', plan: '#F6C98A', mur: '#FFD257', murBas: '#F0442E', dehors: '#8FA9C6', dehors2: '#7E98B8', ciel: '#BFE3FF', soleil: 2.15, hemi: 1.15, hemiSol: '#C9B79C' },
  carrelage: { sol: ['#FFE9DC', '#F7A98C'], joint: '#D97E62', meuble: '#0E9A78', porte: '#2BBE98', plan: '#F4F8FF', mur: '#8FD6C6', murBas: '#0B7A60', dehors: '#8FA9C6', dehors2: '#7E98B8', ciel: '#C9F0E6', soleil: 2.15, hemi: 1.15, hemiSol: '#C9B79C' },
  serre:     { sol: ['#D9EDB4', '#A9D480'], joint: '#7DB35C', meuble: '#B86B34', porte: '#D98A4C', plan: '#FFE7B0', mur: '#7CCB8D', murBas: '#2E8B57', dehors: '#5DAF5F', dehors2: '#4C9C55', ciel: '#D7F7D0', soleil: 2.15, hemi: 1.15, hemiSol: '#8FBF6A' },
  neige:     { sol: ['#A9D3F5', '#8CC0EC'], joint: '#6FA9DC', meuble: '#D93A3A', porte: '#F05A50', plan: '#FFFFFF', mur: '#E9DCC4', murBas: '#C4B08E', dehors: '#F1F7FF', dehors2: '#DCEBFA', ciel: '#CFE6FA', soleil: 1.9, hemi: 1.3, hemiSol: '#CFE0F5' },
  eau:       { sol: ['#E8B273', '#DDA160'], joint: '#A86F38', meuble: '#23408F', porte: '#3A5CB8', plan: '#FFF1D6', mur: '#F0442E', murBas: '#23408F', dehors: '#C9BCA4', dehors2: '#B8AA90', ciel: '#BDEBF2', soleil: 2.15, hemi: 1.15, hemiSol: '#7FCAD6' },
  nuit:      { sol: ['#7C86D6', '#6670C4'], joint: '#4A52A0', meuble: '#7B45C9', porte: '#9A63E8', plan: '#E9E4FF', mur: '#4B4FA8', murBas: '#343880', dehors: '#3B4384', dehors2: '#333A75', ciel: '#141A44', soleil: 0.34, hemi: 0.42, hemiSol: '#3A3F86' },
  /* La faculté. « lames: true » : sol en parquet plutôt qu'en damier */
  tp:        { sol: ['#EFF3FA', '#CBD8EE'], joint: '#A3B6D6', meuble: '#5B4BC4', porte: '#7A69DE', plan: '#F7FAFF', mur: '#FFE9B0', murBas: '#E0A23C', dehors: '#D3DBEA', dehors2: '#C3CDE0', ciel: '#E6ECF7', soleil: 2.15, hemi: 1.15, hemiSol: '#B9B2D9' },
  restou:    { sol: ['#FFE9C2', '#F3A55C'], joint: '#CF7F38', meuble: '#1E7A8C', porte: '#2FA0B2', plan: '#FFF6E2', mur: '#FFC42E', murBas: '#D2502E', dehors: '#E8CBA4', dehors2: '#DDBB8E', ciel: '#FCE7C4', soleil: 2.15, hemi: 1.15, hemiSol: '#D9A878' },
  biblio:    { sol: ['#D79C60', '#C98C50'], joint: '#8E5A2C', meuble: '#2E6A50', porte: '#418A6A', plan: '#FBE6BC', mur: '#C9824A', murBas: '#8A4F2A', dehors: '#B07A48', dehors2: '#A46E3E', ciel: '#E9CFA6', soleil: 2.0, hemi: 1.1, hemiSol: '#B98A5A', lames: true },
  froid:     { sol: ['#C2EAFF', '#96D3F6'], joint: '#6DB6E4', meuble: '#7E97BA', porte: '#A7BDDA', plan: '#FFFFFF', mur: '#E4F2FF', murBas: '#4F78AE', dehors: '#B4D3EC', dehors2: '#A2C5E2', ciel: '#D9EEFB', soleil: 1.8, hemi: 1.35, hemiSol: '#BFDDF5' },
  soussol:   { sol: ['#9A9CA8', '#878A98'], joint: '#565A6B', meuble: '#C25A2E', porte: '#DD7A46', plan: '#F0E6D2', mur: '#6B7288', murBas: '#4A5066', dehors: '#4B5064', dehors2: '#414659', ciel: '#1B1E2B', soleil: 0.42, hemi: 0.5, hemiSol: '#55485A', lune: '#FFD9A8' },
  amphi:     { sol: ['#E9B473', '#DDA160'], joint: '#9A6230', meuble: '#A3213F', porte: '#C73A58', plan: '#FFF3DA', mur: '#F6DFB0', murBas: '#7A1830', dehors: '#96613A', dehors2: '#895631', ciel: '#EBCFA4', soleil: 2.1, hemi: 1.1, hemiSol: '#C08A5E', lames: true }
};

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 1, 120);
const rendu = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
rendu.setSize(innerWidth, innerHeight);
rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('scene').appendChild(rendu.domElement);

/* Reflets doux : un petit studio lumineux calculé au démarrage */
const reflets = (function () {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), p = g.attributes.position, c = new Float32Array(p.count * 3);
  const haut = new THREE.Color('#DDF0FF'), bas = new THREE.Color('#B59A86'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { t.copy(bas).lerp(haut, borne(p.getY(i) / 12 + 0.45, 0, 1)); c.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  [[-4, 6, 3], [5, 6, -2]].forEach(q => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5), side: THREE.DoubleSide })); m.position.set(...q); m.lookAt(0, 0, 0); s.add(m); });
  const pm = new THREE.PMREMGenerator(rendu), r = pm.fromScene(s, 0.03).texture; pm.dispose(); return r;
})();

const hemi = new THREE.HemisphereLight('#EAF6FF', '#C9B79C', 2);
const soleil = new THREE.DirectionalLight('#FFF3DC', 3);
soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.025; soleil.shadow.radius = 5;
scene.add(hemi, soleil, soleil.target);
const lampes = COULEURS_J.map(() => { const l = new THREE.PointLight('#FFE2B0', 0, 6.5, 1.6); scene.add(l); return l; });
const lanternes = [0, 1, 2].map(() => { const l = new THREE.PointLight('#FFC46B', 0, 7, 1.7); scene.add(l); return l; });
const lueursFeu = [0, 1].map(() => { const l = new THREE.PointLight('#FF7A2A', 0, 6, 1.5); scene.add(l); return l; });

let monde = null;                      // décor et meubles du niveau
const gObjets = new THREE.Group(), gGens = new THREE.Group(), gUi = new THREE.Group();
scene.add(gObjets, gGens, gUi);

/* ------------------------------ Caméra ------------------------------ */
const INCLINAISON = 0.96;              // 55° : assez haut pour lire le plan, assez bas pour voir les visages
const Cam = { cx: 0, cz: 0, d: 20, secousse: 0, zoom: 1, px: 0 };
function cadrer() {
  // Marges laissées à l'interface : tickets en haut, titre et panneaux dans la salle d'attente
  const lobby = Jeu.phase === 'lobby', mBas = lobby ? -0.6 : -0.93, mHaut = lobby ? 0.62 : 0.655;
  camera.aspect = innerWidth / innerHeight;
  const L = Jeu.L, H = Jeu.H, v = new THREE.Vector3();
  const pose = (d, z) => { camera.position.set(L / 2, Math.sin(INCLINAISON) * d, z + Math.cos(INCLINAISON) * d); camera.lookAt(L / 2, 0, z); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); };
  const y = (x, h, z) => v.set(x, h, z).project(camera).y;
  let a = 6, b = 70, z = H / 2;
  for (let i = 0; i < 26; i++) {
    const d = (a + b) / 2;
    let z0 = -6, z1 = H + 6;
    for (let k = 0; k < 18; k++) { z = (z0 + z1) / 2; pose(d, z); if (y(L / 2, 0, H + 0.12) < mBas) z0 = z; else z1 = z; }
    const haut = y(L / 2, 1.95, -0.62), cote = Math.max(Math.abs(v.set(L + 0.35, 0.9, H).project(camera).x), Math.abs(v.set(L + 0.35, 0.9, 0).project(camera).x));
    if (haut > mHaut || cote > 0.965) a = d; else b = d;
  }
  pose(b, z); Cam.cx = Cam.px = L / 2; Cam.cz = z; Cam.d = b;
}
addEventListener('resize', () => { rendu.setSize(innerWidth, innerHeight); cadrer(); if (typeof cadrerCarte === 'function') cadrerCarte(); });

/* ------------------------------ Textures ------------------------------ */
function toile(l, h, dessiner) { const c = document.createElement('canvas'); c.width = l; c.height = h; dessiner(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function textureSol(D, nom) {
  const P = 64, L = Jeu.L, H = Jeu.H;
  return toile(L * P, H * P, g => {
    for (let z = 0; z < H; z++) for (let x = 0; x < L; x++) {
      const X = x * P, Z = z * P, alea = ((x * 37 + z * 91) % 13) / 13;
      if (nom === 'eau' || D.lames) {        // pont de bateau ou parquet : lames
        for (let i = 0; i < 4; i++) { g.fillStyle = D.sol[(i + x * 3 + z) % 2]; g.fillRect(X, Z + i * 16, P, 16); g.fillStyle = D.joint; g.globalAlpha = 0.5; g.fillRect(X, Z + i * 16, P, 1.5); if ((x + i * 2 + z) % 3 === 0) g.fillRect(X + 20 + i * 8, Z + i * 16, 1.5, 16); g.globalAlpha = 1; }
      } else {
        const demi = nom === 'nuit' || nom === 'tp' ? 2 : 1, q = P / demi;
        for (let a = 0; a < demi; a++) for (let b = 0; b < demi; b++) { g.fillStyle = D.sol[(x * demi + z * demi + a + b) % 2]; g.fillRect(X + a * q, Z + b * q, q, q); g.strokeStyle = D.joint; g.globalAlpha = 0.45; g.lineWidth = 1.5; g.strokeRect(X + a * q, Z + b * q, q, q); g.globalAlpha = 1; }
        g.fillStyle = '#fff'; g.globalAlpha = alea * 0.12; g.fillRect(X, Z, P, P); g.globalAlpha = 1;
        if (nom === 'soussol') { g.fillStyle = '#2E3142'; g.globalAlpha = 0.16; g.beginPath(); g.ellipse(X + 14 + alea * 34, Z + 20 + (alea * 71 % 26), 9 + alea * 12, 6 + alea * 5, alea * 3, 0, 7); g.fill(); g.globalAlpha = 1; }
        if (nom === 'neige' || nom === 'froid') { g.strokeStyle = '#fff'; g.globalAlpha = 0.7; g.lineWidth = 2.5; g.lineCap = 'round'; for (let k = 0; k < 2; k++) { const a = X + 10 + ((alea * 97 + k * 23) % 40), b = Z + 12 + ((alea * 53 + k * 29) % 38); g.beginPath(); g.moveTo(a, b); g.lineTo(a + 14, b - 8); g.stroke(); } g.globalAlpha = 1; }
        if (nom === 'rue' && (x + z) % 2 === 0) { g.strokeStyle = '#1F5BD8'; g.globalAlpha = 0.22; g.lineWidth = 3; g.beginPath(); g.arc(X + 32, Z + 32, 11, 0, 7); g.stroke(); g.beginPath(); g.moveTo(X + 32, Z + 12); g.lineTo(X + 32, Z + 52); g.moveTo(X + 12, Z + 32); g.lineTo(X + 52, Z + 32); g.stroke(); g.globalAlpha = 1; }
      }
    }
    // Rails des rayonnages mobiles : on voit au sol où ils vont passer
    for (let z = 0; z < H; z++) for (let x = 0; x < L; x++) {
      const c = caseA(x, z); if (c !== '3' && c !== '4') continue;
      const X = x * P, Z = z * P; g.fillStyle = 'rgba(22,34,74,.16)'; g.fillRect(X + 3, Z, P - 6, P);
      [8, P - 16].forEach(d => { g.fillStyle = '#3B4768'; g.fillRect(X + d, Z, 8, P); g.fillStyle = '#C9D8EC'; g.fillRect(X + d + 2.5, Z, 3, P); });
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? COUL.encre : COUL.jaune; g.fillRect(X, Z + i * 16, 5, 16); g.fillRect(X + P - 5, Z + i * 16, 5, 16); }
    }
    // Ombre douce au pied des meubles
    for (let z = 0; z < H; z++) for (let x = 0; x < L; x++) {
      if (estMur(x, z)) continue;
      [[-1, 0, x * P, z * P, 26, 0], [1, 0, (x + 1) * P, z * P, -26, 0], [0, -1, x * P, z * P, 0, 34], [0, 1, x * P, (z + 1) * P, 0, -16]].forEach(o => {
        if (!estMur(x + o[0], z + o[1])) return;
        const gr = g.createLinearGradient(o[2], o[3], o[2] + o[4], o[3] + o[5]); gr.addColorStop(0, 'rgba(18,28,70,.34)'); gr.addColorStop(1, 'rgba(18,28,70,0)');
        g.fillStyle = gr; g.fillRect(x * P, z * P, P, P);
      });
    }
  });
}
const texChevron = (fond, trait) => { const t = toile(64, 64, g => { g.fillStyle = fond; g.fillRect(0, 0, 64, 64); g.strokeStyle = trait; g.lineWidth = 11; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(22, 14); g.lineTo(42, 32); g.lineTo(22, 50); g.stroke(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const texTapisSol = texChevron('#3D4E78', '#FFC42E'), texTapisPlan = texChevron('#22305C', '#7FA8F0');

/* Eau stylisée : deux tons et une écume qui ondule */
const eauMat = new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, a: { value: new THREE.Color('#1593AE') }, b: { value: new THREE.Color('#2DB9CB') }, e: { value: new THREE.Color('#D8FAFF') } },
  vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position,1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'varying vec2 p; uniform float t; uniform vec3 a,b,e; float o(vec2 q){ return sin(q.x*1.7+t*.7+sin(q.y*1.3+t*.4)*1.4)*sin(q.y*2.1-t*.55+sin(q.x*.9-t*.3)*1.2); } void main(){ float h = o(p)*.6 + o(p*2.3+4.)*.4; vec3 c = mix(a,b,smoothstep(-.1,.12,h)); c = mix(c,e,smoothstep(.50,.54,h)*(1.-smoothstep(.60,.64,h))*.85); gl_FragColor = vec4(c,1.);\n#include <colorspace_fragment>\n }'
});

/* ------------------------------ Étiquettes et bulles ------------------------------ */
const cacheTex = {};
function texBulle(icones, fond) {
  const k = icones.map(i => i[0] + (i[1] || '')).join('|') + (fond || '');
  if (cacheTex[k]) return cacheTex[k];
  const n = icones.length, C = 92, l = n * C + 28, h = C + 28;
  const t = toile(l, h, g => {
    if (fond !== 'nu') { g.fillStyle = 'rgba(22,34,74,.28)'; rond(g, 5, 10, l - 10, h - 14, 34); g.fill(); g.fillStyle = fond || '#fff'; rond(g, 5, 4, l - 10, h - 14, 34); g.fill(); g.lineWidth = 6; g.strokeStyle = COUL.encre; g.stroke(); }
  });
  icones.forEach((ic, i) => imageIcone(ic[0], ic[1], (im) => { t.image.getContext('2d').drawImage(im, 14 + i * C + 6, 8 + 6, C - 12, C - 12); t.needsUpdate = true; }));
  t.ratio = l / h; cacheTex[k] = t; return t;
}
function rond(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function sprite(tex, haut, ordre) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex || null, transparent: true, depthTest: false, depthWrite: false })); s.renderOrder = ordre || 30; if (tex) s.scale.set(haut * (tex.ratio || 1), haut, 1); s.haut = haut; return s; }
function changerBulle(s, icones, fond) { const t = texBulle(icones, fond); if (s.material.map !== t) { s.material.map = t; s.material.needsUpdate = true; s.scale.set(s.haut * t.ratio, s.haut, 1); } s.visible = true; }

const texFlamme = toile(128, 160, g => {
  const f = (c, x, y, l, h) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - l * 0.95, y, x - l * 0.95, y - h * 0.42, x - l * 0.42, y - h * 0.66); g.bezierCurveTo(x - l * 0.34, y - h * 0.52, x - l * 0.2, y - h * 0.5, x - l * 0.14, y - h * 0.56); g.bezierCurveTo(x - l * 0.02, y - h * 0.72, x + l * 0.02, y - h * 0.86, x - l * 0.02, y - h); g.bezierCurveTo(x + l * 0.5, y - h * 0.8, x + l * 0.98, y - h * 0.5, x + l * 0.86, y - h * 0.24); g.bezierCurveTo(x + l * 0.78, y - h * 0.06, x + l * 0.4, y, x, y); g.fill(); };
  f('#E8331C', 64, 156, 60, 152); f('#FF7426', 64, 154, 48, 124); f('#FFC42E', 64, 152, 33, 84); f('#FFF3C2', 64, 150, 18, 46);
});
const texPilule = toile(128, 32, g => { g.fillStyle = '#fff'; rond(g, 1, 1, 126, 30, 15); g.fill(); });
function jauge() {
  const g = new THREE.Group(), f = sprite(texPilule, 0.2, 40), b = sprite(texPilule, 0.13, 41);
  f.material = f.material.clone(); f.material.color.set(COUL.encre); f.scale.set(0.92, 0.2, 1); b.center.set(0, 0.5); b.position.x = -0.42; g.add(f, b); g.visible = false; g.barre = b; return g;
}
function majJauge(g, r, c) { g.visible = true; g.barre.scale.set(Math.max(0.1, 0.84 * borne(r, 0, 1)), 0.13, 1); g.barre.material.color.set(c); }

function texTexte(txt, couleur, taille) {
  const mes = document.createElement('canvas').getContext('2d'), P = taille || 54; mes.font = P + 'px Caprasimo, Georgia, serif';
  const l = Math.ceil(mes.measureText(txt).width) + 34, h = Math.round(P * 1.5);
  const t = toile(l, h, g => { g.font = P + 'px Caprasimo, Georgia, serif'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = P * 0.28; g.strokeStyle = '#fff'; g.strokeText(txt, 17, h / 2 + 2); g.fillStyle = couleur; g.fillText(txt, 17, h / 2 + 2); });
  t.ratio = l / h; return t;
}

/* ------------------------------ Particules ------------------------------ */
const Part = (function () {
  const N = 900, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), inf = new Float32Array(N * 2), P = [];
  for (let i = 0; i < N; i++) P.push({ v: 0 });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('inf', new THREE.BufferAttribute(inf, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ech: { value: 1 } }, vertexColors: true,
    vertexShader: 'attribute vec2 inf; varying vec3 c; varying float a; uniform float ech; void main(){ c = color; a = inf.y; vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_PointSize = inf.x * ech / -p.z; }',
    fragmentShader: 'varying vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5); if (d > .5 || a <= 0.) discard; gl_FragColor = vec4(c, a * smoothstep(.5,.42,d));\n#include <colorspace_fragment>\n }'
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 12; scene.add(pts);
  let k = 0; const c = new THREE.Color();
  return {
    pts: pts, mat: m,
    /* o : x y z vx vy vz taille fin(taille finale) vie couleur g(gravité) a(opacité) frein */
    jet(o) { const p = P[k]; k = (k + 1) % N; Object.assign(p, { vx: 0, vy: 0, vz: 0, g: 0, a: 1, frein: 1.5, fin: 0 }, o); p.v = p.vie; c.set(o.couleur); p.r = c.r; p.gg = c.g; p.b = c.b; },
    maj(dt) {
      for (let i = 0; i < N; i++) {
        const p = P[i];
        if (p.v <= 0) { inf[i * 2 + 1] = 0; continue; }
        p.v -= dt; p.vy -= p.g * dt; const f = Math.exp(-p.frein * dt); p.vx *= f; p.vz *= f; if (!p.g) p.vy *= f;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g && p.y < 0.03) { p.y = 0.03; p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; }
        const r = Math.max(0, p.v / p.vie);
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; col[i * 3] = p.r; col[i * 3 + 1] = p.gg; col[i * 3 + 2] = p.b;
        inf[i * 2] = p.fin + (p.taille - p.fin) * r; inf[i * 2 + 1] = p.a * Math.min(1, r * 2.2);
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.inf.needsUpdate = true;
      m.uniforms.ech.value = rendu.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
    }
  };
})();
const gerbe = (n, f) => { for (let i = 0; i < n; i++) Part.jet(f(i, i / n * 6.283)); };

/* ------------------------------ Construction ------------------------------ */
function poserMeuble(s, D, statiques) {
  const nomG = 'm_' + Jeu.N.decor + '_' + s.t + (s.p || '');
  const g = geo(nomG, f => { MEUBLES[s.t](f, D, s); f.ancrer(0, 0.55, 0.62); });
  const oriente = ['tableau', 'gelulier', 'moule', 'tube', 'rechaud', 'evier', 'retour'].includes(s.t);
  // Les postes adossés regardent leur seul accès ; de face, la caméra voit toujours leur dessus
  s.rot = oriente ? Math.atan2(s.face[0], s.face[1]) : 0;
  if (s.face[1] < 0 && oriente) s.rot = 0;
  const m = new THREE.Matrix4().makeRotationY(s.rot).setPosition(s.x, 0, s.z);
  statiques.push(g.clone().applyMatrix4(m));

  const u = s.ui = { g: new THREE.Group() }; u.g.position.set(s.x, 0, s.z); monde.add(u.g);
  const loc = new THREE.Group(); loc.rotation.y = s.rot; u.g.add(loc); u.loc = loc;
  if (['mortier', 'gelulier', 'moule', 'evier', 'rechaud'].includes(s.t)) { u.jauge = jauge(); u.jauge.position.set(0, 1.62, 0); u.g.add(u.jauge); }
  if (['mortier', 'gelulier', 'moule', 'rechaud'].includes(s.t)) { u.bulle = sprite(null, 0.62, 32); u.bulle.position.set(0, 2.12, 0); u.bulle.visible = false; u.g.add(u.bulle); }
  if (s.t === 'rechaud') { u.icone = sprite(null, 0.6, 34); u.icone.position.set(0.05, 1.62, 0); u.icone.visible = false; u.g.add(u.icone); u.anneau = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 24), new THREE.MeshBasicMaterial({ color: '#33405E' })); u.anneau.rotation.x = Math.PI / 2; u.anneau.position.y = HP + 0.06; u.g.add(u.anneau); }
  if (s.t === 'mortier') { u.pilon = maille(geoPilon()); u.pilon.position.set(0.1, HP + 0.14, 0); u.pilon.rotation.z = -0.5; loc.add(u.pilon); }
  if (s.t === 'gelulier') { u.presse = maille(geoPresse()); u.presse.position.set(0, HP + 0.5, -0.32); loc.add(u.presse); u.caps = maille(geoGelulesRangees()); u.caps.position.y = HP + 0.2; u.caps.visible = false; loc.add(u.caps); u.tas = new THREE.Group(); u.tas.position.y = HP + 0.18; loc.add(u.tas); }
  if (s.t === 'moule') { u.caps = maille(geoSupposRanges(), new THREE.MeshStandardMaterial({ roughness: 0.45 })); u.caps.position.y = HP + 0.15; u.caps.visible = false; loc.add(u.caps); u.tas = new THREE.Group(); u.tas.position.y = HP + 0.16; loc.add(u.tas); }
  if (s.t === 'tube') { const v = new THREE.Mesh(geo('tubeVerre', f => f.cyl(0.36, 0.36, 0.96, COUL.blanc, 0, 0, 0)), verre); v.position.y = HP + 0.56; v.renderOrder = 3; loc.add(v); }
  if (s.t === 'flacons' || s.t === 'evier') { u.pile = []; for (let i = 0; i < 6; i++) { const k = maille(GEO.flaconVide(), matiereBrillante); if (s.t === 'flacons') k.position.set(-0.24 + (i % 3) * 0.24, HP + 0.05, i < 3 ? -0.17 : 0.17); else k.position.set(0.21 + (i % 2) * 0.18, HP + 0.02, -0.28 + Math.floor(i / 2) * 0.27); loc.add(k); u.pile.push(k); } }
  if (s.t === 'evier') { u.sales = []; for (let i = 0; i < 4; i++) { const k = maille(GEO.sale()); k.position.set(-0.3 + (i % 2) * 0.2, HP - 0.05, -0.05 + Math.floor(i / 2) * 0.25); k.rotation.z = 0.5; k.scale.setScalar(0.85); loc.add(k); u.sales.push(k); } }
  if (s.t === 'retour') { u.pile = []; for (let i = 0; i < 5; i++) { const k = maille(GEO.sale()); k.position.set(-0.2 + (i % 3) * 0.2, HP + 0.04, -0.12 + Math.floor(i / 3) * 0.26); loc.add(k); u.pile.push(k); } }
  if (s.t === 'guichet') { u.pile = []; for (let i = 0; i < 4; i++) { const k = maille(GEO.ordonnance()); k.position.set(-0.05, HP + 0.05 + i * 0.045, 0); k.rotation.y = i * 0.35 - 0.3; u.g.add(k); u.pile.push(k); } u.bulle = sprite(null, 0.62, 32); u.bulle.position.set(0, 1.85, 0); u.bulle.visible = false; u.g.add(u.bulle); }
  if (s.t === 'tapis') { const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.84), new THREE.MeshStandardMaterial({ map: texTapisPlan, roughness: 0.7 })); b.rotation.x = -Math.PI / 2; if (s.dir < 0) b.rotation.z = Math.PI; b.position.y = HP + 0.001; b.receiveShadow = true; u.g.add(b); }
  if (s.t === 'bac') { const e = sprite(texBulle([[s.p]]), 0.46, 28); e.position.set(0, 0.62, 0.5); e.material.depthTest = true; u.g.add(e); u.etiq = e; }
  // Flammes, créées une fois et cachées
  u.feu = new THREE.Group(); u.feu.visible = false; u.feu.position.y = HP;
  [[-0.22, 0.2, 0.75], [0.24, 0.12, 0.85], [0, -0.12, 1.2]].forEach((p, i) => { const a = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFlamme, transparent: true, depthWrite: false })); a.center.set(0.5, 0.04); a.position.set(p[0], -0.02, p[1]); a.ech = p[2]; a.renderOrder = 10 + (2 - i); u.feu.add(a); });
  u.g.add(u.feu);
}

let ponts3d = { 1: [], 2: [] }, rayons3d = [], neige = null, souris3d = null;
function construireNiveau() {
  if (monde) { scene.remove(monde); monde.traverse(o => { if (o.geometry && !Object.values(cacheGeo).includes(o.geometry)) o.geometry.dispose(); if (o.userData.jeter) { o.material.map.dispose(); o.material.dispose(); } }); }
  monde = new THREE.Group(); scene.add(monde);
  const N = Jeu.N, D = DECORS[N.decor], L = Jeu.L, H = Jeu.H, statiques = [];
  scene.background = new THREE.Color(D.ciel); scene.environment = reflets;
  const env = N.nuit ? 0.12 : 0.36; matiere.envMapIntensity = env; matiereBrillante.envMapIntensity = env * 1.8; verre.envMapIntensity = env * 3;
  hemi.intensity = D.hemi; hemi.groundColor.set(D.hemiSol); soleil.intensity = D.soleil; soleil.color.set(D.lune || (N.nuit ? '#8FA6FF' : '#FFF3DC'));
  soleil.position.set(L / 2 - 7, 15, H / 2 + 6); soleil.target.position.set(L / 2, 0, H / 2);
  const o = soleil.shadow.camera, R = Math.max(L, H) / 2 + 3; o.left = -R; o.right = R; o.top = R; o.bottom = -R; o.near = 1; o.far = 40; o.updateProjectionMatrix();

  // Sol : une dalle par case, sauf l'eau
  const p = [], uv = [], n = [];
  for (let z = 0; z < H; z++) for (let x = 0; x < L; x++) {
    if ('~12'.includes(caseA(x, z))) continue;
    [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]].forEach(c => { p.push(x + c[0], 0, z + c[1]); uv.push((x + c[0]) / L, 1 - (z + c[1]) / H); n.push(0, 1, 0); });
  }
  const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gs.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gs.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  const sol = new THREE.Mesh(gs, new THREE.MeshStandardMaterial({ map: textureSol(D, N.decor), roughness: N.glace ? 0.12 : 0.75, envMapIntensity: N.glace ? 0.55 : env })); sol.receiveShadow = true; sol.userData.jeter = true; monde.add(sol);

  // Tapis au sol
  const tapis = [];
  for (let z = 0; z < H; z++) for (let x = 0; x < L; x++) { const v = VENTS[caseA(x, z)]; if (v) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(-v[1], v[0])); g.translate(x + 0.5, 0.012, z + 0.5); tapis.push(g); } }
  if (tapis.length) { const m = new THREE.Mesh(THREE.mergeGeometries(tapis), new THREE.MeshStandardMaterial({ map: texTapisSol, roughness: 0.8 })); m.receiveShadow = true; monde.add(m); }

  // Passerelles
  ponts3d = { 1: [], 2: [] };
  for (let z = 0; z < H; z++) for (let x = 0; x < L; x++) {
    const c = caseA(x, z); if (c !== '1' && c !== '2') continue;
    const g = new THREE.Group(); g.add(maille(geo('passerelle', f => { for (let i = 0; i < 4; i++) f.boite(0.23, 0.09, 0.94, i % 2 ? '#FFC42E' : '#F2A900', -0.375 + i * 0.25, -0.045, 0, 0.02); [-0.45, 0.45].forEach(k => f.boite(1, 0.1, 0.06, COUL.encre, 0, 0, k, 0.02)); })));
    g.position.set(x + 0.5, 0.0, z + 0.5); monde.add(g); ponts3d[c].push(g);
  }

  construireRayons(N.decor);

  // Trou de la souris, au pied du mur derrière elle
  if (souris3d) { gGens.remove(souris3d); souris3d = null; }
  if (N.souris) {
    const t = maille(geo('trou', f => { f.boule(0.27, '#0C0F1E', 0, 0, 0, 1, 1.15, 0.12); f.tore(0.27, 0.045, COUL.bois, 0, 0, 0.02, 0, 0, 0, Math.PI); }), null, false); t.position.set(N.souris[0] + 0.5, 0.02, N.souris[1] + 0.02); monde.add(t);
    souris3d = modeleSouris(); souris3d.visible = false; gGens.add(souris3d);
    const h = souris3d.bulle = sprite(null, 0.66, 33); monde.add(h); h.visible = false;
  }

  // Murs
  const f = new Forme();
  for (let z = 0; z < H; z++) for (let x = 0; x < L; x++) {
    const c = caseA(x, z);
    if (c === '#') {
      const coin = (x === 0 || x === L - 1) && (z === 0 || z === H - 1), h = z === 0 ? 1.0 : (z === H - 1 || x === 0 || x === L - 1) ? 0.78 : 1.05;
      f.boite(0.98, h, 0.98, D.murBas, x + 0.5, h / 2, z + 0.5, 0.05); f.boite(1.02, 0.12, 1.02, D.mur, x + 0.5, h, z + 0.5, 0.04);
      if (coin) pot(f, x + 0.5, h + 0.05, z + 0.5, N.decor); else if (z > 0 && z < H - 1) surMur(f, x + 0.5, h + 0.06, z + 0.5, N.decor, x, z);
    }
    if (c === 'A') arbre(f, x + 0.5, 0, z + 0.5, N.decor, 0.8);
  }
  // Cloison du fond, ouverte devant le comptoir
  const ouvert = (x) => 'KO'.includes(caseA(x, 0));
  for (let x = 0; x < L; x++) if (!ouvert(x) && caseA(x, 0) !== '~') {
    f.boite(1.0, 1.75, 0.18, D.mur, x + 0.5, 0.87, -0.12, 0.02); f.boite(1.0, 0.12, 0.3, D.murBas, x + 0.5, 1.76, -0.12, 0.04);
    if (x > 0 && x < L - 1) { f.boite(0.98, 0.06, 0.26, COUL.boisFonce, x + 0.5, 1.28, 0.08, 0.015); for (let i = 0; i < 3; i++) bocal(f, x + 0.2 + i * 0.3, 1.31, 0.08, (x * 3 + i) % 6); }
  }
  // Croix de pharmacie de part et d'autre de l'ouverture
  const kx = Jeu.stations.filter(s => s.t === 'comptoir' || s.t === 'guichet').map(s => s.gx), k0 = Math.min(...kx), k1 = Math.max(...kx) + 1;
  [k0 - 0.02, k1 + 0.02].forEach(x => { f.cyl(0.07, 0.07, 1.9, COUL.encre, x, 0.95, -0.12); });
  if (N.decor === 'eau') coques(f);
  const U = Jeu.parType.tube;      // deux pneumatiques côte à côte : un tuyau les relie, on comprend d'un coup d'œil
  if (U && U[0].gz === U[1].gz && Math.abs(U[0].gx - U[1].gx) < 4) { const r = Math.abs(U[0].x - U[1].x) / 2; f.tore(r, 0.13, COUL.jaune, (U[0].x + U[1].x) / 2, HP + 1.6, U[0].z, 0, 0, 0, Math.PI); [0.25, 0.5, 0.75].forEach(k => f.tore(0.14, 0.05, COUL.rouge, (U[0].x + U[1].x) / 2 + Math.cos(k * Math.PI) * r, HP + 1.6 + Math.sin(k * Math.PI) * r, U[0].z, Math.PI / 2, k * Math.PI, 0)); }
  statiques.push(f.fin());
  Jeu.stations.forEach(s => poserMeuble(s, D, statiques));
  const bloc = new THREE.Mesh(THREE.mergeGeometries(statiques), matiere); bloc.castShadow = bloc.receiveShadow = true; monde.add(bloc);
  const croix = [k0 - 0.02, k1 + 0.02].map(x => { const m = new THREE.Mesh(geo('croix', q => { q.boite(0.5, 0.17, 0.1, COUL.blanc, 0, 0, 0, 0.02); q.boite(0.17, 0.5, 0.1, COUL.blanc, 0, 0, 0, 0.02); }), new THREE.MeshBasicMaterial({ color: '#16D06A' })); m.position.set(x, 2.05, -0.05); monde.add(m); return m; });
  monde.croix = croix;
  dehors(D, N.decor);

  // Anneaux et viseurs des joueurs, recréés avec le niveau
  Jeu.joueurs.forEach(j => { if (j.vue3) gGens.add(j.vue3); });
  if (neige) { scene.remove(neige); neige = null; }
  if (N.decor === 'neige') {
    const q = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) q.set([hasard(-6, L + 6), hasard(0, 9), hasard(-6, H + 4)], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); neige = new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.13, transparent: true, opacity: 0.95, depthWrite: false })); scene.add(neige);
  }
  lampes.concat(lanternes).forEach(l => { l.visible = !!N.nuit; });      // le jour, ces lumières ne coûtent rien
  const lan = N.nuit ? [[(k0 + k1) / 2, 1.8, 0.4], [1.5, 2, H * 0.62], [L - 1.5, 2, H * 0.45]] : [];
  lanternes.forEach((l, i) => { l.intensity = lan[i] ? (i ? 7 : 12) : 0; if (lan[i]) l.position.set(...lan[i]); });
  cadrer();
}

/* Petits éléments de décor */
function bocal(f, x, y, z, i) { const c = [COUL.faience, '#F0442E', '#12A150', '#FFC42E', '#8A63E6', '#1593AE'][i]; if (i % 2) { f.cyl(0.085, 0.07, 0.2, COUL.porcelaine, x, y + 0.1, z, 0, 0, 0, 12); f.cyl(0.088, 0.085, 0.07, c, x, y + 0.11, z, 0, 0, 0, 12); f.boule(0.06, c, x, y + 0.22, z, 1, 0.7, 1); } else { f.cyl(0.075, 0.08, 0.16, c, x, y + 0.08, z, 0, 0, 0, 12); f.cyl(0.06, 0.06, 0.05, COUL.bois, x, y + 0.185, z, 0, 0, 0, 12); } }
/* Ce qui est posé sur les murs intérieurs, selon le lieu */
function surMur(f, x, y, z, d, gx, gz) {
  if (d === 'tp') { [[-0.25, -0.2, 0], [0.22, -0.05, 1], [-0.1, 0.24, 2]].forEach(p => fiole(f, x + p[0], y, z + p[1], (gx * 3 + gz + p[2]) % 5, 1.15)); return; }
  if (d === 'soussol') { chaudiere(f, x, y, z, gx + gz); return; }
  if ((gx + gz) % 2) pot(f, x, y - 0.01, z, d, 0.8);
}
function fiole(f, x, y, z, i, e) { const c = ['#F0442E', '#12A150', '#FFC42E', '#1F5BD8', '#8A63E6'][i]; e = e || 1; if (i % 2) { f.cyl(0.03 * e, 0.12 * e, 0.2 * e, c, x, y + 0.1 * e, z, 0, 0, 0, 14); f.cyl(0.03 * e, 0.03 * e, 0.12 * e, '#DDF0FF', x, y + 0.25 * e, z, 0, 0, 0, 10); f.cyl(0.045 * e, 0.045 * e, 0.025 * e, '#DDF0FF', x, y + 0.31 * e, z, 0, 0, 0, 10); } else { f.boule(0.105 * e, c, x, y + 0.1 * e, z); f.cyl(0.03 * e, 0.03 * e, 0.16 * e, '#DDF0FF', x, y + 0.25 * e, z, 0, 0, 0, 10); f.cyl(0.036 * e, 0.036 * e, 0.045 * e, COUL.bois, x, y + 0.34 * e, z, 0, 0, 0, 10); } }
function chaudiere(f, x, y, z, i) { if (i % 2) { f.cyl(0.34, 0.36, 0.5, '#C25A2E', x, y + 0.24, z); f.boule(0.34, '#C25A2E', x, y + 0.48, z, 1, 0.5, 1); f.tore(0.35, 0.03, COUL.acier, x, y + 0.2, z, Math.PI / 2); f.cyl(0.1, 0.1, 0.04, COUL.blanc, x, y + 0.3, z + 0.35, Math.PI / 2); f.boite(0.02, 0.09, 0.02, COUL.rouge, x + 0.02, y + 0.32, z + 0.375, 0.003, 0, 0, -0.6); } else { [-0.22, 0.02, 0.26].forEach((d, k) => { f.cyl(0.085, 0.085, 0.42, [COUL.acier, '#1E9E8A', COUL.jaune][k], x + d, y + 0.2, z); f.cyl(0.11, 0.11, 0.06, COUL.acierFonce, x + d, y + 0.32, z); }); f.tore(0.11, 0.025, COUL.rouge, x + 0.02, y + 0.46, z, Math.PI / 2); } }
function livre(f, x, y, z, i, l, h, couche) { const c = ['#F0442E', '#1F5BD8', '#12A150', '#FFC42E', '#8A63E6', '#F6E7C4', '#1E9E8A', '#A3213F'][i % 8]; if (couche) f.boite(0.34, 0.07, 0.24, c, x, y, z, 0.01, 0, i); else f.boite(l, h, 0.2, c, x, y + h / 2, z, 0.008); }

/* Rayonnages mobiles : chaque bloc couvre tour à tour ses cases 4, puis ses cases 3 */
function construireRayons(d) {
  rayons3d = [];
  const vu = new Set(), suite = (x, z, c) => { let n = 0; while (caseA(x, z + n) === c) { vu.add(x + '_' + (z + n)); n++; } return n; };
  const blocs = [];
  for (let x = 0; x < Jeu.L; x++) for (let z = 0; z < Jeu.H; z++) { const c = caseA(x, z); if ((c === '3' || c === '4') && !vu.has(x + '_' + z)) blocs.push({ x: x, z: z, c: c, n: suite(x, z, c) }); }
  blocs.filter(b => b.c === '3').forEach(b => {
    const q = blocs.find(k => k.c === '4' && k.x === b.x && k.n === b.n && Math.abs(k.z - b.z) === b.n);
    if (!q) { console.error('Rayonnage : les 3 de la colonne ' + b.x + ' n’ont pas de 4 à la suite'); return; }
    const g = maille(geo((d === 'amphi' ? 'tableauN' : 'rayon') + b.n, f => (d === 'amphi' ? tableauMobile : rayonnage)(f, b.n)));
    g.position.set(b.x + 0.5, 0, 0); g.z3 = b.z + b.n / 2; g.z4 = q.z + q.n / 2; monde.add(g); rayons3d.push(g);
  });
}
function rayonnage(f, n) {
  const p = n - 0.08; f.boite(0.74, 0.14, p, COUL.encre, 0, 0.12, 0, 0.03); f.boite(0.1, 1.2, p, '#8A4F2A', 0, 0.76, 0, 0.01);
  [-1, 1].forEach(s => { f.boite(0.8, 1.3, 0.09, '#C9824A', 0, 0.78, s * (p / 2 - 0.045), 0.03); });
  [0.2, 0.62, 1.04].forEach(y => f.boite(0.76, 0.05, p, '#C9824A', 0, y, 0, 0.01));
  let i = 0; [-1, 1].forEach(s => [0.23, 0.65, 1.07].forEach((y, r) => { for (let z = -p / 2 + 0.15; z < p / 2 - 0.16; i++) { const e = 0.07 + (i * 37 % 5) * 0.012, h = 0.25 + (i * 53 % 7) * 0.014, c = ['#F0442E', '#1F5BD8', '#12A150', '#FFC42E', '#8A63E6', '#F6E7C4', '#1E9E8A', '#A3213F'][i * 5 % 8]; f.boite(0.2, r === 2 ? h * 1.1 : h, e, c, s * 0.24, y + h / 2, z + e / 2, 0.008); z += e + 0.012; } }));
  f.boite(0.4, 0.34, 0.03, COUL.jaune, 0, 0.84, p / 2 + 0.01, 0.03); f.tore(0.12, 0.028, COUL.encre, 0, 0.84, p / 2 + 0.04);
}
/* Deux tableaux noirs dos à dos, inclinés : on lit la craie d'en haut */
function tableauMobile(f, n) {
  const p = n - 0.08, a = 0.3; f.boite(0.84, 0.12, p, COUL.encre, 0, 0.1, 0, 0.03);
  [-1, 1].forEach(s => {
    const q = new THREE.Matrix4().makeRotationZ(s * a).setPosition(s * 0.24, 0.76, 0), w = new Forme();
    w.boite(0.07, 1.26, p, '#C9824A', 0, 0, 0, 0.02); w.boite(0.03, 1.1, p - 0.16, '#1F6B52', s * 0.04, 0, 0, 0.005);
    const t = (l, h, y, z, r) => w.boite(0.012, h, l, '#F4FFF8', s * 0.058, y, z, 0.002, r || 0);
    for (let k = 0; k < n; k++) { const z = -p / 2 + 0.5 + k * (p / n); for (let i = 0; i < 6; i++) { const b = i * 1.047; t(0.17, 0.022, 0.18 + Math.sin(b) * 0.145, z + Math.cos(b) * 0.145, -b + Math.PI / 2); } t(0.14, 0.022, 0.18, z + 0.24); t(0.5, 0.022, -0.16, z); t(0.34, 0.022, -0.27, z - 0.08); t(0.42, 0.022, -0.38, z - 0.03); }
    w.l.forEach(g => { g.applyMatrix4(q); f.l.push(g); });
  });
  f.boite(0.16, 0.08, p, '#C9824A', 0, 1.36, 0, 0.02);
  [-1, 1].forEach(s => { f.boite(0.56, 0.42, 0.05, '#C9824A', 0, 0.38, s * (p / 2 - 0.03), 0.02); f.boite(0.32, 0.34, 0.05, '#C9824A', 0, 0.76, s * (p / 2 - 0.03), 0.02); });
}

/* ------------------------------ Intérieurs de la faculté ------------------------------ */
function tabouret(f, x, z, c) { f.cyl(0.2, 0.2, 0.07, c, x, 0.55, z); f.cyl(0.035, 0.035, 0.5, COUL.acierFonce, x, 0.27, z, 0, 0, 0, 8); f.cyl(0.17, 0.19, 0.04, COUL.acierFonce, x, 0.03, z); }
function paillasse(f, x, z, k) { f.boite(2.6, 0.72, 0.9, '#5B4BC4', x, 0.36, z, 0.04); f.boite(2.75, 0.1, 1.02, COUL.blanc, x, 0.77, z, 0.03); f.boite(2.4, 0.06, 0.24, '#CBD8EE', x, 1.22, z - 0.28, 0.02); [-1.1, 1.1].forEach(d => f.boite(0.05, 0.42, 0.05, COUL.acier, x + d, 1.0, z - 0.28, 0.01)); for (let i = 0; i < 5; i++) { fiole(f, x - 1.0 + i * 0.5, 0.82, z + 0.12 + (i % 2) * 0.12, (i + k) % 5, 1); fiole(f, x - 0.95 + i * 0.47, 1.25, z - 0.28, (i * 2 + k) % 5, 0.75); } [-0.75, 0.1, 0.9].forEach((d, i) => tabouret(f, x + d, z + 0.95, ['#F0442E', '#FFC42E', '#12A150'][(i + k) % 3])); }
function convive(f, x, z, cap, i) { const t = TENUES[i * 3 % TENUES.length], c = CHEVEUX[i * 5 % CHEVEUX.length], dx = Math.sin(cap), dz = Math.cos(cap); f.add(new THREE.CapsuleGeometry(0.17, 0.26, 3, 9), t, x, 0.72, z); f.add(new THREE.SphereGeometry(0.2, 11, 8), PEAUX[i % PEAUX.length], x, 1.17, z); f.add(new THREE.SphereGeometry(0.215, 11, 8), c, x - dx * 0.045, 1.23, z - dz * 0.045); }
function tableRepas(f, x, z, k) { const c = ['#1E7A8C', '#D2502E', '#F2A900'][k % 3]; f.boite(2.2, 0.09, 1.0, '#FFF6E2', x, 0.78, z, 0.05); [-0.8, 0.8].forEach(d => f.boite(0.1, 0.74, 0.6, COUL.encre, x + d, 0.37, z, 0.03)); [-0.55, 0.55].forEach((d, i) => { [-1, 1].forEach(s => { f.boite(0.52, 0.09, 0.44, c, x + d, 0.48, z + s * 0.85, 0.05); f.boite(0.52, 0.42, 0.07, c, x + d, 0.76, z + s * 1.06, 0.05); f.boite(0.06, 0.46, 0.34, COUL.encre, x + d, 0.23, z + s * 0.85, 0.02); f.boite(0.46, 0.03, 0.32, ['#F0442E', '#12A150', '#8A63E6'][(k + i) % 3], x + d, 0.84, z + s * 0.24, 0.02); f.cyl(0.11, 0.09, 0.03, COUL.blanc, x + d - 0.06, 0.87, z + s * 0.24); f.boule(0.06, ['#FFC42E', '#5CC44A', '#F0703C'][(k + i + (s > 0 ? 1 : 0)) % 3], x + d - 0.06, 0.9, z + s * 0.24, 1, 0.6, 1); f.cyl(0.04, 0.035, 0.1, '#8FC6F0', x + d + 0.15, 0.9, z + s * 0.24); }); }); [[-0.55, -1, 0], [0.55, 1, 1], [0.55, -1, 2]].forEach(p => { if ((k + p[2]) % 4) convive(f, x + p[0], z + p[1] * 0.85, p[1] > 0 ? Math.PI : 0, k * 3 + p[2]); }); }
function rayonMural(f, x, z, l, h) { f.boite(l, h, 0.42, '#8A4F2A', x, h / 2, z - 0.12, 0.03); const e = Math.round(h / 0.62); for (let r = 0; r < e; r++) { const y = 0.12 + r * (h - 0.16) / e; f.boite(l - 0.1, 0.05, 0.5, '#C9824A', x, y, z + 0.02, 0.01); let i = r * 11 + Math.round(Math.abs(x) * 7); for (let d = -l / 2 + 0.1; d < l / 2 - 0.2; i++) { const w = 0.1 + (i * 37 % 5) * 0.022, q = 0.3 + (i * 53 % 7) * 0.02; f.add(new THREE.BoxGeometry(w, q, 0.24), ['#F0442E', '#1F5BD8', '#12A150', '#FFC42E', '#8A63E6', '#F6E7C4', '#1E9E8A', '#A3213F'][i * 5 % 8], x + d + w / 2, y + 0.03 + q / 2, z + 0.12); d += w + 0.015; } } f.boite(l + 0.14, 0.12, 0.6, '#C9824A', x, h + 0.02, z - 0.04, 0.03); }
function tableLecture(f, x, z, l, k) { f.boite(l, 0.1, 1.1, '#C9824A', x, 0.78, z, 0.04); [-1, 1].forEach(s => f.boite(0.14, 0.74, 0.8, '#8A4F2A', x + s * (l / 2 - 0.25), 0.37, z, 0.03)); for (let d = -l / 2 + 0.7; d < l / 2 - 0.3; d += 1.5) { f.cyl(0.1, 0.12, 0.04, COUL.jaune, x + d, 0.85, z); f.cyl(0.02, 0.02, 0.32, COUL.jaune, x + d, 1.0, z, 0, 0, 0, 8); f.boite(0.46, 0.13, 0.2, '#12A150', x + d, 1.2, z, 0.06); f.boite(0.34, 0.025, 0.26, COUL.blanc, x + d + 0.55, 0.845, z + 0.25, 0.005, 0, 0.2); livre(f, x + d + 0.5, 0.87, z - 0.26, k + Math.round(d * 2) + 9, 0, 0, true); } }
function glacon(f, x, y, z, e, r) { f.boite(e, e * 0.9, e, '#A9DCF7', x, y + e * 0.45, z, e * 0.12, 0, r); f.boite(e * 0.5, e * 0.3, 0.02, '#E9F8FF', x - e * 0.1 * Math.cos(r), y + e * 0.62, z + e * 0.505, 0.008, 0, r); }
function caisse(f, x, z, e, k) { f.boite(e, e * 0.72, e * 0.8, k % 2 ? '#1F5BD8' : '#FFFFFF', x, e * 0.36, z, 0.05); f.boite(e * 1.05, 0.1, e * 0.85, k % 2 ? '#FFFFFF' : '#1F5BD8', x, e * 0.74, z, 0.03); f.boite(e * 0.3, 0.07, 0.02, COUL.vert, x, e * 0.4, z + e * 0.41, 0.004); f.boite(0.07, e * 0.3, 0.02, COUL.vert, x, e * 0.4, z + e * 0.41, 0.004); }
const INTERIEURS = {
  tp(f, L, H) {
    for (let x = -5.2, k = 0; x < L + 6; x += 3.7, k++) paillasse(f, x, -4.3, k);
    [2.0, 5.6].forEach((z, k) => { paillasse(f, -3.0, z, k + 1); paillasse(f, L + 3.0, z, k + 3); });
    f.boite(70, 3.2, 0.3, '#FFF3D2', L / 2, 1.6, -6.3, 0.02); f.boite(70, 0.5, 0.4, '#5B4BC4', L / 2, 0.25, -6.25, 0.02);
    // Au mur : la classification périodique, en couleurs
    const C = ['#F0442E', '#FFC42E', '#12A150', '#1F5BD8', '#8A63E6', '#F0703C']; [L / 2 - 9, L / 2 + 9].forEach(x0 => { f.boite(5.2, 2.0, 0.08, COUL.blanc, x0, 1.85, -6.1, 0.03); for (let r = 0; r < 6; r++) for (let c = 0; c < 18; c++) { if ((r === 0 && c > 0 && c < 17) || (r > 0 && r < 3 && c > 1 && c < 12)) continue; f.add(new THREE.BoxGeometry(0.23, 0.22, 0.04), C[c < 2 ? 0 : c < 12 ? 1 : c < 16 ? 2 : c < 17 ? 3 : 4], x0 - 2.3 + c * 0.27, 2.6 - r * 0.28, -6.05); } });
  },
  restou(f, L, H) {
    for (let x = -5.6, k = 0; x < L + 6; x += 3.4, k++) tableRepas(f, x, -4.4, k);
    [1.6, 5.2, 8.6].forEach((z, k) => { tableRepas(f, -2.9, z, k + 1); tableRepas(f, L + 2.9, z, k + 2); });
    f.boite(70, 0.05, 0.3, '#D2502E', L / 2, 0.01, -2.55, 0.01);
    for (let i = 0; i < 9; i++) { const x = -7 + i * 3.8; f.cyl(0.03, 0.03, 0.9, COUL.encre, x, 0.45, -2.55, 0, 0, 0, 8); f.boule(0.06, COUL.jaune, x, 0.93, -2.55); if (i < 8 && (x + 3.8 < L / 2 - 3 || x > L / 2 + 2)) f.cyl(0.035, 0.035, 3.8, COUL.rouge, x + 1.9, 0.78, -2.55, 0, 0, Math.PI / 2, 8); }
  },
  biblio(f, L, H) {
    for (let x = -7.4; x < L + 8; x += 3.05) rayonMural(f, x, -4.6, 2.9, 2.5);
    [-3.2, L + 3.2].forEach((x, i) => { tableLecture(f, x, 1.4, 3.8, i); tableLecture(f, x, 4.6, 3.8, i + 3); [-1.1, 0.5].forEach((d, k) => { convive(f, x + d, 2.35, Math.PI, i * 4 + k); tabouret(f, x + d, 2.35, '#8A4F2A'); convive(f, x + d + 0.5, 3.65, 0, i * 4 + k + 7); }); });
    [2.2, L - 2.2].forEach(x => { f.cyl(0.05, 0.05, 1.7, '#8A4F2A', x - 0.35, 0.85, -3.6, 0, 0, 0.06, 8); f.cyl(0.05, 0.05, 1.7, '#8A4F2A', x + 0.35, 0.85, -3.6, 0, 0, -0.06, 8); [0.3, 0.7, 1.1, 1.5].forEach(y => f.boite(0.7, 0.05, 0.12, '#C9824A', x, y, -3.6, 0.01)); });
  },
  froid(f, L, H) {
    f.boite(70, 3.0, 0.4, '#DCEBFA', L / 2, 1.5, -5.6, 0.02); for (let x = -12; x < L + 12; x += 2.4) f.boite(0.09, 3.0, 0.1, '#8FB3D6', x, 1.5, -5.36, 0.01);
    for (let x = -9; x < L + 9; x += 0.62) { const h = 0.25 + (Math.abs(Math.round(x * 53)) % 7) * 0.09; f.add(new THREE.ConeGeometry(0.11, h, 7), '#C7EBFF', x, 2.95 - h / 2, -5.25, Math.PI); }
    [[-4.4, -3.6], [-2.4, -4.2], [0.4, -3.9], [L - 0.6, -4.0], [L + 1.8, -3.5], [L + 4.2, -4.3], [-3.6, 5.6], [L + 3.8, 5.8]].forEach((p, k) => { caisse(f, p[0], p[1], 1.15, k); if (k % 2) caisse(f, p[0] + 1.15, p[1] + 0.2, 0.95, k + 1); });
    [[-2.7, -2.6, 0.7], [-4.6, 1.2, 1.0], [-3.7, 1.9, 0.6], [L + 4.7, 1.3, 1.0], [L + 3.6, 2.0, 0.65], [L / 2 - 4.4, -3.9, 0.8], [L / 2 + 4.6, -4.0, 0.7], [-2.4, 6.4, 0.6], [L + 2.6, 6.6, 0.7]].forEach((p, k) => glacon(f, p[0], 0, p[1], p[2], k * 0.7));
    // Les deux ventilateurs de la soufflerie, de part et d'autre
    monde.helices = []; [-1, 1].forEach(s => { const x = s < 0 ? -1.9 : L + 1.9, z = H / 2 - 0.4; f.cyl(1.05, 1.05, 0.5, COUL.jaune, x, 1.15, z, 0, 0, Math.PI / 2, 28); f.cyl(0.92, 0.92, 0.54, COUL.encre, x, 1.15, z, 0, 0, Math.PI / 2, 28); f.boite(0.7, 0.24, 1.3, COUL.encre, x, 0.12, z, 0.05);
      const h = maille(geo('helice', q => { for (let i = 0; i < 4; i++) q.boite(0.06, 0.8, 0.3, COUL.blanc, 0, Math.cos(i * 1.571) * 0.42, Math.sin(i * 1.571) * 0.42, 0.02, i * 1.571, 0.5); q.boule(0.16, COUL.rouge, 0, 0, 0); })); h.position.set(x - s * 0.3, 1.15, z); monde.add(h); monde.helices.push(h); });
  },
  soussol(f, L, H) {
    f.boite(70, 3.0, 0.5, '#5A6076', L / 2, 1.5, -5.2, 0.02);
    [['#C25A2E', 0.24, 2.3, -4.6], ['#1E9E8A', 0.18, 1.7, -4.5], ['#FFC42E', 0.13, 1.25, -4.4], ['#AFC0D6', 0.3, 0.6, -4.5]].forEach((t, k) => { f.cyl(t[1], t[1], 60, t[0], L / 2, t[2], t[3], 0, 0, Math.PI / 2, 14); for (let x = -8 + k; x < L + 8; x += 3.6) f.cyl(t[1] * 1.25, t[1] * 1.25, 0.16, COUL.acierFonce, x, t[2], t[3], 0, 0, Math.PI / 2, 14); });
    [[-3.4, 0.6], [-2.6, 1.7], [-3.8, 6.2], [L + 3.0, 0.9], [L + 3.9, 2.0], [L + 2.8, 6.4], [-4.4, -2.9], [L + 4.2, -2.8]].forEach((p, k) => { const c = ['#1F5BD8', '#F0442E', '#12A150'][k % 3]; f.cyl(0.42, 0.42, 1.05, c, p[0], 0.52, p[1]); [0.2, 0.85].forEach(y => f.tore(0.42, 0.035, COUL.acier, p[0], y, p[1], Math.PI / 2)); f.cyl(0.36, 0.36, 0.03, COUL.acierFonce, p[0], 1.05, p[1]); });
    [[-3.1, 3.9], [L + 3.1, 4.2]].forEach((p, k) => { [[0, 0, 0], [0.85, 0, 0.3], [0.35, 0.62, 0.1]].forEach(q => f.boite(0.78, 0.6, 0.7, '#C98F52', p[0] + q[0] - 0.4, 0.3 + q[1], p[1] + q[2], 0.03, 0, q[0] * 0.2)); });
    [-1.6, L + 1.6].forEach(x => { f.cyl(0.04, 0.04, 2.1, COUL.encre, x, 1.05, -1.4, 0, 0, 0, 8); f.boule(0.17, '#FFE9A8', x, 2.2, -1.4); f.tore(0.19, 0.022, COUL.encre, x, 2.2, -1.4); f.cyl(0.05, 0.2, 0.12, COUL.encre, x, 2.38, -1.4); });
  },
  amphi(f, L, H) {
    // Gradins et étudiants : trois rangs animés séparément, ils se lèvent quand on sert
    monde.public = []; const larg = 34;
    for (let r = 0; r < 4; r++) { const z = -3.35 - r * 1.25, y = r * 0.55; f.boite(larg, 0.6 + y, 1.3, r % 2 ? '#8A4F2A' : '#9A5C34', L / 2, (0.6 + y) / 2 - 0.55, z, 0.02); f.boite(larg, 0.1, 0.42, '#D9A15B', L / 2, 0.62 + y, z + 0.5, 0.02); f.boite(larg, 0.62, 0.07, '#B97A44', L / 2, 0.32 + y, z + 0.66, 0.01);
      const q = new Forme(); for (let i = 0; i < larg / 1.08; i++) { const x = L / 2 - larg / 2 + 0.6 + i * 1.08 + (r % 2) * 0.5; if ((i * 7 + r * 5) % 9 === 0) continue; const n = i * 3 + r * 11; q.add(new THREE.CapsuleGeometry(0.2, 0.3, 3, 9), TENUES[n % TENUES.length], x, 0.55, 0); q.add(new THREE.SphereGeometry(0.21, 11, 8), PEAUX[n % PEAUX.length], x, 1.02, 0.02); q.add(new THREE.SphereGeometry(0.225, 11, 8), CHEVEUX[(n * 5) % CHEVEUX.length], x, 1.09, -0.045); [-1, 1].forEach(s => q.add(new THREE.SphereGeometry(0.03, 6, 5), COUL.encre, x + s * 0.075, 1.02, 0.215)); }
      const m = maille(q.fin(), matiere, false); m.position.set(0, y, z - 0.05); m.y0 = y; monde.add(m); monde.public.push(m); }
    f.boite(70, 4, 0.3, '#F6DFB0', L / 2, 2, -8.3, 0.02);
    [-2.7, L + 2.7].forEach((x, i) => { f.boite(1.5, 1.05, 0.7, '#7A1830', x, 0.52, 1.0, 0.06); f.boite(1.7, 0.1, 0.9, '#D9A15B', x, 1.1, 1.0, 0.03, 0.12); f.cyl(0.02, 0.02, 0.36, COUL.encre, x, 1.3, 0.8, 0.3, 0, 0, 8); f.boule(0.06, COUL.encre, x, 1.48, 0.86); for (let k = 0; k < 4; k++) livre(f, x + (k % 2) * 0.1, 0.05 + k * 0.08, 3.4, k + i * 3, 0, 0, true); pot(f, x, 0, 5.6, 'amphi', 1.5); });
  }
};
function pot(f, x, y, z, d, e) {
  e = e || 1;
  if (d === 'froid') { glacon(f, x, y - 0.02, z, 0.55 * e, x); glacon(f, x + 0.16 * e, y + 0.42 * e, z + 0.05, 0.3 * e, x + 1); return; }
  if (d === 'soussol') { chaudiere(f, x, y, z, Math.round(x)); return; }
  if (d === 'biblio') { for (let k = 0; k < 4; k++) livre(f, x + (k % 2) * 0.05, y + 0.03 + k * 0.08, z, k + Math.round(x + z), 0, 0, true); return; } f.cyl(0.24 * e, 0.18 * e, 0.26 * e, d === 'nuit' ? '#F0442E' : COUL.porcelaine, x, y + 0.13 * e, z); f.tore(0.23 * e, 0.03 * e, COUL.faience, x, y + 0.24 * e, z, Math.PI / 2);
  const v = d === 'neige' ? ['#2E7D5B', '#3E9A70'] : ['#2FA35C', '#56C276'];
  f.boule(0.26 * e, v[0], x, y + 0.45 * e, z, 1, 0.95, 1); f.boule(0.17 * e, v[1], x + 0.13 * e, y + 0.6 * e, z + 0.08 * e); f.boule(0.16 * e, v[1], x - 0.13 * e, y + 0.55 * e, z + 0.1 * e);
  [[0.1, 0.62, 0.2], [-0.12, 0.5, 0.24], [0.02, 0.72, 0.05]].forEach((p, i) => f.boule(0.05 * e, d === 'neige' ? COUL.blanc : ['#FF6FA5', '#FFC42E', '#FFFFFF'][i], x + p[0] * e, y + p[1] * e, z + p[2] * e));
}
function arbre(f, x, y, z, d, e) {
  e = e || 1;
  if (d === 'neige') { f.cyl(0.1 * e, 0.13 * e, 0.4 * e, '#7A4B2A', x, y + 0.2 * e, z); [[0.62, 0.75, 0.55], [0.5, 0.65, 0.95], [0.36, 0.6, 1.35]].forEach((c, i) => { f.add(new THREE.ConeGeometry(c[0] * e, c[1] * e, 14), '#2E8B62', x, y + (c[2] + 0.12) * e, z); f.add(new THREE.ConeGeometry(c[0] * 0.72 * e, c[1] * 0.6 * e, 14), COUL.blanc, x, y + (c[2] + 0.24) * e, z); }); f.boule(0.09 * e, COUL.jaune, x, y + 1.85 * e, z); for (let i = 0; i < 9; i++) f.boule(0.06 * e, [COUL.rouge, COUL.jaune, COUL.faience][i % 3], x + Math.cos(i * 2.2) * (0.52 - i * 0.04) * e, y + (0.5 + i * 0.12) * e, z + Math.sin(i * 2.2) * (0.52 - i * 0.04) * e); return; }
  if (d === 'serre') { f.cyl(0.07 * e, 0.12 * e, 1.5 * e, '#A8703A', x, y + 0.75 * e, z, 0.08); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; f.boule(0.42 * e, i % 2 ? '#2FA35C' : '#49BE6E', x + Math.cos(a) * 0.42 * e, y + 1.52 * e, z + Math.sin(a) * 0.42 * e, 1.25, 0.16, 0.42, 0, -a, -0.35); } f.boule(0.12 * e, '#A8703A', x + 0.08, y + 1.4 * e, z + 0.1); return; }
  const v = d === 'nuit' ? ['#2C6B6B', '#3A8580'] : ['#2FA35C', '#58C878'];
  f.cyl(0.11 * e, 0.15 * e, 0.8 * e, '#8A5A34', x, y + 0.4 * e, z); f.boule(0.62 * e, v[0], x, y + 1.25 * e, z, 1, 0.95, 1); f.boule(0.42 * e, v[1], x + 0.3 * e, y + 1.5 * e, z + 0.2 * e); f.boule(0.38 * e, v[1], x - 0.33 * e, y + 1.38 * e, z + 0.22 * e);
}
function reverbere(f, x, z, allume) { f.cyl(0.14, 0.18, 0.2, COUL.encre, x, 0.1, z); f.cyl(0.05, 0.06, 2.3, COUL.encre, x, 1.2, z); f.cyl(0.2, 0.12, 0.34, '#FFE9A8', x, 2.5, z, 0, 0, 0, 6); f.cyl(0.06, 0.24, 0.16, COUL.encre, x, 2.74, z, 0, 0, 0, 6); }
function banc(f, x, z) { f.boite(1.4, 0.08, 0.42, COUL.bois, x, 0.45, z, 0.03); f.boite(1.4, 0.36, 0.07, COUL.bois, x, 0.75, z - 0.2, 0.03); [-0.55, 0.55].forEach(d => f.boite(0.08, 0.45, 0.4, COUL.encre, x + d, 0.22, z, 0.02)); }
function facade(f, x, z, l, c, c2) { f.boite(l, 3.6, 1.6, c, x, 1.8, z, 0.05); f.boite(l + 0.2, 0.2, 1.8, c2, x, 3.6, z, 0.05); for (let i = 0; i < Math.floor(l / 1.1); i++) for (let k = 0; k < 2; k++) { f.boite(0.6, 0.85, 0.1, '#FFFFFF', x - l / 2 + 0.75 + i * 1.1, 1.0 + k * 1.45, z + 0.8, 0.03); f.boite(0.46, 0.7, 0.12, '#8FC6F0', x - l / 2 + 0.75 + i * 1.1, 1.0 + k * 1.45, z + 0.81, 0.02); } f.boite(l, 0.16, 0.7, c2, x, 1.62, z + 1.05, 0.03, 0.3); }
function coques(f) {
  const H = Jeu.H, L = Jeu.L; let x0 = 0;
  while (caseA(x0, 1) !== '~' && x0 < L) x0++; let x1 = x0; while (caseA(x1, 1) === '~') x1++;
  [[0, x0], [x1, L]].forEach(b => { const l = b[1] - b[0], c = (b[0] + b[1]) / 2; f.boite(l + 0.3, 0.9, H + 0.3, '#23408F', c, -0.5, H / 2, 0.15); f.boite(l + 0.36, 0.16, H + 0.36, COUL.blanc, c, -0.16, H / 2, 0.05); for (let i = 0; i < 4; i++) f.tore(0.24, 0.09, i % 2 ? COUL.rouge : COUL.blanc, b[0] + (i + 0.5) * l / 4, -0.34, H + 0.22); });
}
/* Qualité automatique : si l'image passe sous 40 par seconde pendant deux secondes, on allège */
const Qualite = {
  niveau: 0, t: 0, n: 0,
  regler(k) { this.niveau = k; rendu.setPixelRatio([Math.min(devicePixelRatio, 2), Math.min(devicePixelRatio, 1), 0.75, 0.6][k]); rendu.setSize(innerWidth, innerHeight); const o = k < 3; if (soleil.castShadow !== o) soleil.castShadow = o; },
  mesurer(dt) { if (REGLAGES.qualite !== 'auto' || document.hidden) return; this.t += dt; this.n++; if (this.t < 2) return; const ips = this.n / this.t; this.t = this.n = 0; if (ips < 40 && this.niveau < 3) this.regler(this.niveau + 1); }
};
if (REGLAGES.qualite === 'basse') Qualite.regler(2);

function dehors(D, d) {
  const L = Jeu.L, H = Jeu.H, f = new Forme();
  monde.public = null; monde.helices = null; monde.joie = 0;
  if (d === 'eau') {
    const e = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), eauMat); e.rotation.x = -Math.PI / 2; e.position.set(L / 2, -0.55, H / 2); monde.add(e);
    f.boite(90, 1.2, 40, D.dehors, L / 2, -0.62, -20.5, 0.05); f.boite(60, 0.16, 0.5, D.dehors2, L / 2, 0.02, -0.78, 0.04);
    [-3.4, 1.2, 6.8, L - 0.8, L + 3.6].forEach((x, i) => arbre(f, x, 0, -3.3 - (i % 2) * 0.5, 'rue', 1.15)); reverbere(f, -2, -1.7); reverbere(f, L + 2, -1.7); banc(f, 4, -2.9);
    [[-3.4, 4.8], [L + 3.2, 2.6], [L + 4.4, 6.4], [-4.6, 1.6]].forEach(p => { f.boule(0.3, COUL.rouge, p[0], -0.45, p[1]); f.cyl(0.12, 0.2, 0.3, COUL.blanc, p[0], -0.12, p[1]); });
  } else {
    const t = toile(256, 256, g => { g.fillStyle = D.dehors; g.fillRect(0, 0, 256, 256); g.fillStyle = D.dehors2; if (d === 'neige' || d === 'serre') for (let i = 0; i < 60; i++) { g.globalAlpha = 0.5; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 14, 3 + Math.random() * 6, 0, 0, 7); g.fill(); } else if (D.lames) for (let y = 0; y < 8; y++) { g.globalAlpha = 0.6; g.fillRect(0, y * 32, 256, 15); g.globalAlpha = 0.5; g.fillRect((y * 97) % 256, y * 32, 3, 32); } else for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) { g.globalAlpha = 0.55; rond(g, x * 32 + 2, y * 32 + 2, 28, 28, 7); g.fill(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 14);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(80, 56), new THREE.MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: 0.1 })); s.rotation.x = -Math.PI / 2; s.position.set(L / 2, -0.02, H / 2); s.receiveShadow = true; s.userData.jeter = true; monde.add(s);
    if (INTERIEURS[d]) INTERIEURS[d](f, L, H);
    else if (d === 'rue' || d === 'nuit' || d === 'carrelage') {
      const n = d === 'nuit', C = n ? [['#4B4FA8', '#343880'], ['#5A4AA8', '#403482'], ['#3F5AA8', '#2E4384']] : [['#FF9E7A', '#F0442E'], ['#FFE08A', '#F2A900'], ['#9FD8F5', '#1F5BD8']];
      [-6.5, 0, 6.5, 13, 19.5].forEach((x, i) => facade(f, x, -5.4, 6, C[i % 3][0], C[i % 3][1]));
      f.boite(60, 0.14, 0.3, COUL.blanc, L / 2, 0.02, -2.5, 0.03);
      [-1.6, L + 1.6].forEach(x => reverbere(f, x, -1.3)); arbre(f, -3, 0, 2.6, d, 1.15); arbre(f, L + 3, 0, 3.6, d, 1.2); arbre(f, -3.4, 0, 6.4, d, 1); banc(f, L + 2.7, 6.6);
    } else for (let i = 0; i < 26; i++) {
      const a = i / 26 * 6.283, x = L / 2 + Math.cos(a) * (L / 2 + 2.4 + (i * 7 % 5) * 0.75), z = H / 2 + Math.sin(a) * (H / 2 + 2.2 + (i * 5 % 4) * 0.6);
      if (z < -0.6 && z > -2.3 || z > H + 1.6) continue;
      if (i % 3 && d === 'serre') { f.boule(0.5, '#3FAE66', x, 0.25, z, 1.2, 0.8, 1); f.boule(0.3, '#6BD088', x + 0.3, 0.45, z + 0.2); f.boule(0.09, ['#FF6FA5', '#FFC42E', '#F0442E'][i % 3], x, 0.65, z + 0.25); } else arbre(f, x, 0, z, d, 0.95 + (i % 3) * 0.2);
    }
    if (d === 'neige') { f.boite(60, 3.4, 1.4, '#E9DCC4', L / 2, 1.7, -6, 0.05); for (let x = -12; x < 28; x += 1.6) { f.cyl(0.2, 0.22, 2.9, '#F8F0DF', x, 1.45, -5.1); f.boite(0.6, 0.18, 0.6, '#F8F0DF', x, 2.95, -5.1, 0.03); } f.boite(60, 0.3, 1.2, COUL.blanc, L / 2, 3.2, -5.2, 0.08); }
  }
  const m = new THREE.Mesh(f.fin(), matiere); m.castShadow = m.receiveShadow = true; monde.add(m);
}

/* ------------------------------ Joueurs et patients ------------------------------ */
const geoAnneau = new THREE.RingGeometry(0.33, 0.43, 32).rotateX(-Math.PI / 2), geoPointe = new THREE.CircleGeometry(0.12, 3).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2);
const geoCadre = (() => { const s = new THREE.Shape(), r = 0.12, a = 0.55; const tr = (q, k, r) => { q.moveTo(-k + r, -k); q.lineTo(k - r, -k); q.quadraticCurveTo(k, -k, k, -k + r); q.lineTo(k, k - r); q.quadraticCurveTo(k, k, k - r, k); q.lineTo(-k + r, k); q.quadraticCurveTo(-k, k, -k, k - r); q.lineTo(-k, -k + r); q.quadraticCurveTo(-k, -k, -k + r, -k); }; tr(s, a, r); const t = new THREE.Path(); tr(t, a - 0.075, r * 0.7); s.holes.push(t); return new THREE.ShapeGeometry(s, 6).rotateX(-Math.PI / 2); })();
function vueJoueur(j) {
  const g = j.vue3 = new THREE.Group(), c = j.couleur;
  j.perso = personnage({ peau: PEAUX[j.place % PEAUX.length], tenue: '#FFFFFF', accent: c, blouse: true, coiffe: j.place, photo: j.photo });
  const plat = (gm, o) => { const m = new THREE.Mesh(gm, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.renderOrder = 2; return m; };
  j.halo = new THREE.Group(); const a = plat(geoAnneau, 0.9), p = plat(geoPointe, 0.95); p.position.z = 0.5; j.halo.add(a, p); j.halo.position.y = 0.03;
  j.nomVue = sprite(null, 0.3, 45); const t = texNom(j.nom, c, j.bot); j.nomVue.material.map = t; j.nomVue.scale.set(0.3 * t.ratio, 0.3, 1); j.nomVue.position.y = 1.86;
  j.emote = sprite(null, 0.85, 50); j.emote.position.y = 2.4; j.emote.visible = false; j.emoteT = 0;
  g.add(j.perso, j.halo, j.nomVue, j.emote); gGens.add(g);
  j.cadre = plat(geoCadre, 0.95); j.cadre.material.depthTest = false; j.cadre.renderOrder = 26; j.cadre.visible = false; gUi.add(j.cadre);
  j.pointilles = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(geo('bille', f => f.boule(0.075, COUL.blanc, 0, 0, 0)), new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true })); m.renderOrder = 27; m.visible = false; gUi.add(m); j.pointilles.push(m); }
  j.cibleSol = plat(geoAnneau, 0.95); j.cibleSol.material.depthTest = false; j.cibleSol.renderOrder = 27; j.cibleSol.visible = false; gUi.add(j.cibleSol);
}
function texNom(nom, c, bot) {
  const m = document.createElement('canvas').getContext('2d'); m.font = '700 34px "Martian Mono", monospace'; const l = m.measureText(nom).width + 44;
  const t = toile(l, 56, g => { g.fillStyle = c; rond(g, 2, 2, l - 4, 52, 26); g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.font = '700 34px "Martian Mono", monospace'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(nom, 22, 30); }); t.ratio = l / 56; return t;
}
const TENUES = ['#F2A900', '#E0457B', '#2F6BE0', '#12A150', '#8A63E6', '#F0703C', '#1593AE', '#C94F3D'], CHEVEUX = ['#2A1C14', '#6B4226', '#D9A441', '#B9BCC6', '#A33E1E', '#101426'];
const partants = [];
function vuePatient(c) {
  const t = pioche(TENUES); let a = pioche(TENUES); if (a === t) a = '#FFFFFF';
  c.vue = new THREE.Group(); c.perso = personnage({ peau: pioche(PEAUX), tenue: t, accent: a, chaussures: COUL.encre, cheveux: pioche(CHEVEUX), style: Jeu.N.decor === 'neige' ? 3 : Math.floor(Math.random() * 4), lunettes: Math.random() < 0.3 });
  c.bulle = sprite(null, 0.72, 31); c.bulle.position.y = 1.85; c.vue.add(c.perso, c.bulle); c.phase = Math.random() * 6; c.depart = 0;
  const g = Math.random() < 0.5; c.vue.position.set(g ? -2.5 : Jeu.L + 2.5, 0, -1.7); gGens.add(c.vue);
}

/* ------------------------------ Effets appelés par la simulation ------------------------------ */
const flottants = [];
const Fx = {
  objetCree(o) { gObjets.add(vueObjet(o)); o.vx = o.vz0 = null; o.pop = 1; },
  objetDetruit(o) { if (o.vue) gObjets.remove(o.vue); },
  niveauCharge() { construireNiveau(); Hud.vider(); },
  joueurCree(j) { vueJoueur(j); },
  joueurRetire(j) { gGens.remove(j.vue3); gUi.remove(j.cadre, j.cibleSol, ...j.pointilles); },
  vibrer(j, fort) { if (typeof Reseau !== 'undefined') Reseau.vibrer(j, fort); },
  main(j) { j.sursaut = 1; if (j.objet) j.objet.pop = 1; Fx.vibrer(j); },
  salut(j) { j.salut = 0.7; },
  bac(s) { s.ui.etiq.rebond = 1; },
  pose(s) { s.rebond = 1; },
  verse(o) { o.pop = 1.4; },
  jete(s) { gerbe(8, (i, a) => ({ x: s.x, y: 1, z: s.z, vx: Math.cos(a) * 1.2, vy: 1.6, vz: Math.sin(a) * 1.2, g: 5, taille: 0.14, vie: 0.5, couleur: '#8FA3C4' })); },
  fait(s) { gerbe(12, (i, a) => ({ x: s.x, y: 1.35, z: s.z, vx: Math.cos(a) * 2.4, vy: 1.5 + (i % 3) * 0.6, vz: Math.sin(a) * 2.4, g: 6, taille: 0.15, vie: 0.55, couleur: ['#FFC42E', '#FFFFFF', '#7FE0A6'][i % 3] })); s.rebond = 1; },
  bulles(s, dt) { if (Math.random() < dt * 26) Part.jet({ x: s.x - 0.2 + hasard(-0.2, 0.2), y: HP + 0.1, z: s.z + hasard(-0.2, 0.25), vx: hasard(-0.3, 0.3), vy: hasard(0.6, 1.4), vz: hasard(-0.2, 0.3), taille: hasard(0.1, 0.24), fin: 0.05, vie: 0.8, a: 0.85, couleur: Math.random() < 0.5 ? '#FFFFFF' : '#BFE6FF' }); },
  eau(x, z) { gerbe(9, (i, a) => ({ x: x, y: 1, z: z, vx: Math.cos(a) * 1.4, vy: 2.2, vz: Math.sin(a) * 1.4, g: 8, taille: 0.13, vie: 0.5, couleur: '#8FD0FF' })); },
  elan(j) { gerbe(9, (i) => ({ x: j.x - j.dirX * 0.2 + hasard(-0.15, 0.15), y: 0.15, z: j.z - j.dirZ * 0.2 + hasard(-0.15, 0.15), vx: -j.dirX * hasard(0.5, 2.4), vy: hasard(0.2, 0.9), vz: -j.dirZ * hasard(0.5, 2.4), taille: hasard(0.22, 0.4), fin: 0.08, vie: hasard(0.3, 0.55), a: 0.8, couleur: '#FFFFFF' })); },
  pouf(x, y, z) { gerbe(10, (i, a) => ({ x: x, y: y, z: z, vx: Math.cos(a) * hasard(0.7, 1.9), vy: hasard(0.3, 1.1), vz: Math.sin(a) * hasard(0.7, 1.9), taille: hasard(0.26, 0.46), fin: 0.08, vie: hasard(0.3, 0.5), a: 0.8, couleur: '#FFFFFF' })); },
  plouf(x, z) { gerbe(22, (i, a) => ({ x: x, y: -0.2, z: z, vx: Math.cos(a) * hasard(0.8, 2.2), vy: hasard(2.5, 5), vz: Math.sin(a) * hasard(0.8, 2.2), g: 11, taille: hasard(0.12, 0.26), vie: 0.8, couleur: i % 3 ? '#8FE6F2' : '#FFFFFF' })); },
  casse(x, z) { gerbe(16, (i, a) => ({ x: x, y: 0.2, z: z, vx: Math.cos(a) * hasard(1, 2.6), vy: hasard(1.4, 3), vz: Math.sin(a) * hasard(1, 2.6), g: 9, taille: 0.11, vie: 0.9, couleur: i % 2 ? '#C97A2E' : '#F3C48C' })); Fx.texte(x, z, 'Cassé !', COUL.rouge); },
  mousse(j, dt) { for (let i = 0; i < 3; i++) Part.jet({ x: j.x + j.dirX * 0.55, y: 0.75, z: j.z + j.dirZ * 0.55, vx: j.dirX * hasard(3.5, 5.5) + hasard(-0.8, 0.8), vy: hasard(-0.1, 0.8), vz: j.dirZ * hasard(3.5, 5.5) + hasard(-0.8, 0.8), taille: 0.14, fin: 0.5, vie: hasard(0.35, 0.55), a: 0.85, frein: 2.6, couleur: i ? '#FFFFFF' : '#D6EBFF' }); },
  feu(s) { Cam.secousse = 0.5; Fx.annonce('Au feu !', 'rouge'); Jeu.joueurs.forEach(j => Fx.vibrer(j, true)); },
  eteint(s) { Fx.pouf(s.x, 1.1, s.z); Fx.texte(s.x, s.z, 'Éteint !', COUL.faience); },
  refus(s) { s.rebond = 1; Jeu.commandes.forEach(c => { c.non = 0.6; }); },
  revelee(c) { Hud.carte(c); },
  texte(x, z, txt, couleur) { const s = sprite(texTexte(txt, couleur), 0.52, 60); s.position.set(x, 1.9, z); gUi.add(s); flottants.push({ s: s, t: 0, d: 1.25 }); },
  gain(s, prix, tip, serie) {
    Fx.texte(s.x, s.z, '+' + prix, COUL.vert); if (tip) { const t = sprite(texTexte('+' + tip + (serie > 1 ? ' (série ×' + serie + ')' : ''), '#E08A00'), 0.42, 60); t.position.set(s.x, 1.45, s.z + 0.2); gUi.add(t); flottants.push({ s: t, t: -0.15, d: 1.45 }); }
    gerbe(26, (i, a) => ({ x: s.x, y: 1.2, z: s.z, vx: Math.cos(a) * hasard(1, 3.4), vy: hasard(2.5, 5), vz: Math.sin(a) * hasard(1, 3), g: 8, taille: 0.14, vie: 1.1, couleur: ['#F0442E', '#FFC42E', '#1F5BD8', '#12A150', '#FFFFFF'][i % 5] }));
    Hud.score(true); if (monde) monde.joie = 1.5;
  },
  perte(n) { Cam.secousse = Math.max(Cam.secousse, 0.25); Hud.score(false, n); },
  annonce(t, c) { Hud.annonce(t, c); },
  commandeAjoutee(c) { vuePatient(c); Hud.carte(c); },
  commandeRetiree(c, motif, s) {
    Hud.retirer(c, motif);
    if (motif === 'efface') { if (c.vue) gGens.remove(c.vue); return; }
    changerBulle(c.bulle, [[motif === 'servie' ? 'coeur' : 'colere']]); c.motif = motif; c.depart = 0.0001; partants.push(c);
    if (motif === 'servie') { c.sac = maille(geo('sac', f => { f.boite(0.26, 0.28, 0.14, COUL.blanc, 0, 0, 0, 0.02); f.boite(0.15, 0.05, 0.15, COUL.vert, 0, 0, 0, 0.004); f.boite(0.05, 0.15, 0.15, COUL.vert, 0, 0, 0, 0.004); })); c.sac.position.set(0, 0.62, 0.38); c.perso.add(c.sac); }
  },
  cartonPose(c) { c.vue = maille(GEO.carton()); c.vue.position.set(c.x, 6, c.z); c.vue.rotation.y = hasard(-0.3, 0.3); c.haut = 6; c.vit = 0; monde.add(c.vue); },
  cartonRetire(c, net) { if (c.vue && c.vue.parent) c.vue.parent.remove(c.vue); if (!net) Fx.pouf(c.x, 0.4, c.z); }
};

/* ------------------------------ Mise à jour à chaque image ------------------------------ */
const v3 = new THREE.Vector3();
function placer(o, x, y, z, rot, dt) {
  if (!o) return;
  o.vuA = imageN;
  const v = o.vue; majObjet(o);
  v.position.set(x, y, z); if (rot !== undefined) v.rotation.set(0, rot, 0);
  if (o.pop > 0) { o.pop = Math.max(0, o.pop - dt * 5); }
  const k = 1 + Math.sin(Math.min(1, o.pop || 0) * Math.PI) * 0.28; v.scale.setScalar(k);
}
let imageN = 0;
function majRendu(dt, t) {
  imageN++;
  texTapisSol.offset.x = -(t * REGLAGES.tapisSol) % 1; texTapisPlan.offset.x = -(t * (Jeu.N.rail ? Jeu.N.rail.vitesse : 1.7)) % 1; eauMat.uniforms.t.value = t;

  /* Meubles */
  let nf = 0;
  for (const s of Jeu.stations) {
    const u = s.ui; if (!u) continue;
    s.rebond = Math.max(0, (s.rebond || 0) - dt * 4.5);
    let y = HP, x = s.x, z = s.z, rot = 0;
    if (s.t === 'tapis') { x += (s.av - 0.5) * s.dir; } else if (s.t === 'tube') y = HP + 0.1; else if (s.t === 'mortier') y = HP + 0.16; else if (s.t === 'rechaud') y = HP + 0.07; else if (s.t === 'bac') y = HP + 0.32;
    if (s.objet) {
      const o = s.objet;
      if (s.t !== 'tapis') { if (o.gx === undefined || Math.hypot(o.gx - x, o.gz - z) > 1.3) { o.gx = x; o.gz = z; } else { o.gx += (x - o.gx) * Math.min(1, dt * 14); o.gz += (z - o.gz) * Math.min(1, dt * 14); } } else { o.gx = x; o.gz = z; }
      placer(o, s.t === 'tapis' ? x : o.gx, y, s.t === 'tapis' ? z : o.gz, o.k === 'cuve' ? 0.5 : 0.25, dt);
      if (s.t === 'mortier' && o.k === 'plante') o.vue.scale.multiplyScalar(1 - s.prog * 0.35);
      if (s.t === 'mortier' && o.k === 'poudre') o.vue.position.y = HP + 0.2;
      if (s.t === 'rechaud' && s.chauffe) { o.vue.position.x += Math.sin(t * 31) * 0.008; if (Math.random() < dt * (cuvePrete(o) ? 9 : 5)) Part.jet({ x: s.x + hasard(-0.06, 0.06), y: 1.65, z: s.z, vy: hasard(0.5, 0.9), vx: hasard(-0.12, 0.12), taille: 0.12, fin: 0.42, vie: 1.1, a: 0.55, couleur: o.cuisson > besoinCuisson(o) + REGLAGES.delaiAlerte ? '#5B5566' : '#FFFFFF', frein: 0.5 }); }
    }
    if (s.t === 'mortier') {
      const q = s.mains > 0 && s.objet && s.objet.k === 'plante';
      const k = t * 19; u.pilon.position.set(q ? Math.sin(k * 0.5) * 0.07 : 0.17, HP + (q ? 0.2 + Math.abs(Math.sin(k)) * 0.16 : 0.13), 0); u.pilon.rotation.z = q ? -0.12 + Math.sin(k * 0.5) * 0.2 : -0.65;
      if (q && Math.random() < dt * 16) Part.jet({ x: s.x, y: 1.3, z: s.z, vx: hasard(-1.4, 1.4), vy: hasard(1, 2.4), vz: hasard(-1.2, 1.2), g: 7, taille: 0.09, vie: 0.5, couleur: PLANTES[s.objet.p].c });
      if (s.objet && s.objet.k === 'plante' && s.prog > 0) majJauge(u.jauge, s.prog, '#3DDC84'); else u.jauge.visible = false;
      if (s.objet && s.objet.k === 'poudre') changerBulle(u.bulle, [['ok']], 'nu'); else u.bulle.visible = false;
      u.bulle.haut = 0.5;
    } else if (s.t === 'tube') {
      // L'objet file dans le tuyau : il monte d'un côté, descend de l'autre
      const e = s.arrive; if (e) { const k = 1 - e.t / REGLAGES.pneumatique, a = k < 0.5 ? e.de : s, h = k < 0.5 ? Math.pow(k * 2, 2) : Math.pow(2 - k * 2, 2); placer(e.o, a.x, HP + 0.12 + h * 1.5, a.z, t * 9, dt); e.o.vue.scale.multiplyScalar(0.8); e.o.gx = undefined; if (Math.random() < dt * 30) Part.jet({ x: a.x, y: HP + 0.3 + h, z: a.z, vy: k < 0.5 ? 2 : -1, taille: 0.16, fin: 0.04, vie: 0.3, a: 0.7, couleur: '#FFFFFF' }); }
    } else if (s.t === 'gelulier' || s.t === 'moule') {
      const q = s.mains > 0 && !s.pret;
      if (u.presse) u.presse.position.y = HP + 0.52 + (q ? -Math.abs(Math.sin(t * 8)) * 0.24 : 0);
      else { if (s.pret) u.caps.material.color.set(couleurMelange(s.contenu)); if (Math.random() < dt * (s.prog > 0 ? 9 : 2)) Part.jet({ x: s.x + hasard(-0.4, 0.4), y: HP + 0.16, z: s.z + hasard(-0.3, 0.4), vx: hasard(-0.2, 0.2), vy: 0.12, vz: hasard(0.1, 0.4), taille: 0.16, fin: 0.4, vie: 1.1, a: 0.5, couleur: '#E6F6FF', frein: 0.6 }); }
      u.caps.visible = s.pret; if (u.sig !== s.contenu.join() + s.pret) { u.sig = s.contenu.join() + s.pret; u.tas.clear(); if (!s.pret) s.contenu.forEach((p, i) => { const m = maille(geoCone(PLANTES[p].c)); m.position.set((i - (s.contenu.length - 1) / 2) * 0.26, 0, 0.05); m.scale.setScalar(1.25); u.tas.add(m); }); }
      if (s.prog > 0) majJauge(u.jauge, s.prog, s.t === 'moule' ? '#5CB8FF' : '#3DDC84'); else u.jauge.visible = false;
      if (s.pret) changerBulle(u.bulle, [[s.forme, couleurMelange(s.contenu)], ['ok']]); else if (s.contenu.length) changerBulle(u.bulle, s.contenu.map(p => [p]).concat(s.contenu.length < 2 ? [['point']] : [])); else u.bulle.visible = false;
    } else if (s.t === 'evier') {
      u.pile.forEach((k, i) => { k.visible = i < s.n; }); u.sales.forEach((k, i) => { k.visible = i < s.sales; });
      if (s.sales && s.prog > 0) majJauge(u.jauge, s.prog, '#3DDC84'); else u.jauge.visible = false;
    } else if (s.t === 'flacons' || s.t === 'retour') u.pile.forEach((k, i) => { k.visible = i < s.n; });
    else if (s.t === 'guichet') { u.pile.forEach((k, i) => { k.visible = i < s.pile.length; }); if (s.pile.length) { changerBulle(u.bulle, [['question']]); u.bulle.position.y = 1.85 + Math.sin(t * 5) * 0.08; } else u.bulle.visible = false; }
    else if (s.t === 'rechaud') {
      const c = s.objet && s.objet.k === 'cuve' ? s.objet : null;
      u.anneau.material.color.set(s.chauffe ? (Math.sin(t * 20) > 0 ? '#FF7A2A' : '#FF9A3C') : '#33405E');
      u.jauge.visible = u.icone.visible = u.bulle.visible = false;
      if (s.panne > 0) { changerBulle(u.icone, [['cle']]); u.icone.position.y = 2.0 + Math.sin(t * 6) * 0.05; if (Math.random() < dt * 8) Part.jet({ x: s.x, y: 1.1, z: s.z, vy: 0.9, vx: hasard(-0.3, 0.3), taille: 0.15, fin: 0.5, vie: 1, a: 0.6, couleur: '#4A4658', frein: 0.4 }); }
      else if (c && c.contenu.length && s.feu <= 0) {
        const b = besoinCuisson(c), pr = cuvePrete(c), ex = c.cuisson - b;
        if (c.brulee) changerBulle(u.bulle, c.forme === 'tisane' ? [['tisane', '#4A3A24'], ['alerte']] : [['feu'], ['alerte']]);
        else { const max = Math.max(2, ...Jeu.N.recettes.filter(r => RECETTES[r].forme === c.forme).map(r => RECETTES[r].ing.length)); const l = c.contenu.map(p => [p]); if (!pr) while (l.length < max) l.push(['point']); changerBulle(u.bulle, l); }
        if (!pr && !c.brulee) majJauge(u.jauge, c.cuisson / b, c.cuisson >= b ? '#9FB4D6' : '#5CB8FF');
        else if (pr) { u.icone.haut = 0.6; if (ex > REGLAGES.delaiAlerte) { changerBulle(u.icone, [['alerte']], 'nu'); u.icone.visible = Math.sin(t * (ex > REGLAGES.delaiBrule - 2.5 ? 26 : 13)) > -0.2; } else changerBulle(u.icone, [['ok']], 'nu'); }
        if (c.liquide && s.chauffe) c.liquide.rotation.y += dt * 2;
      }
    }
    // Feu et mousse
    u.feu.visible = s.feu > 0;
    if (s.feu > 0) {
      u.feu.children.forEach((a, i) => { const k = a.ech * (0.5 + 0.5 * s.feu); a.scale.set(k * 0.82 * (1 + Math.sin(t * 13 + i * 2) * 0.1) * (Math.sin(t * 7 + i * 2.4 + s.gx) > 0 ? 1 : -1), k * 1.15 * (1 + Math.sin(t * 17 + i * 3 + s.gx) * 0.17), 1); a.material.rotation = Math.sin(t * 9 + i + s.gx) * 0.09; });
      if (Math.random() < dt * 9) Part.jet({ x: s.x + hasard(-0.25, 0.25), y: 1.7, z: s.z, vy: hasard(1, 1.8), vx: hasard(-0.2, 0.2), taille: 0.2, fin: 0.7, vie: 1.3, a: 0.55, couleur: '#3C3848', frein: 0.3 });
      if (nf < 2) { lueursFeu[nf].position.set(s.x, 1.9, s.z + 0.3); lueursFeu[nf].intensity = 9 + Math.sin(t * 21) * 2.5; nf++; }
    }
  }
  for (; nf < 2; nf++) lueursFeu[nf].intensity = 0;

  /* Objets au sol, en vol */
  Jeu.sol.forEach(e => { placer(e.o, e.x, 0.02, e.z, 0.4, dt); e.o.gx = undefined; });
  Jeu.vol.forEach(v => { placer(v.o, v.x, v.y - 0.15, v.z, undefined, dt); v.o.vue.rotation.set(v.t * v.tour * 0.6, v.t * v.tour, 0); v.o.gx = undefined; if (Math.random() < 0.5) Part.jet({ x: v.x, y: v.y, z: v.z, taille: 0.2, fin: 0.04, vie: 0.3, a: 0.5, couleur: '#FFFFFF' }); });
  Jeu.cartons.forEach(c => { if (c.haut > 0) { c.vit += 26 * dt; c.haut = Math.max(0, c.haut - c.vit * dt); c.vue.position.y = c.haut; if (!c.haut) { Fx.pouf(c.x, 0.1, c.z); Son.atterrir(); Cam.secousse = 0.2; } } });

  /* Joueurs */
  let mx = 0, nj = 0;
  Jeu.joueurs.forEach(j => {
    const g = j.vue3, u = j.perso;
    const v = Math.hypot(j.vx, j.vz), al = borne(v / REGLAGES.vitesse, 0, 1);
    g.visible = !(j.chute > 0);
    if (j.chute > 0) { j.cadre.visible = j.cibleSol.visible = false; j.pointilles.forEach(p => { p.visible = false; }); return; }
    mx += j.x; nj++;
    g.position.set(j.x, 0, j.z);
    const cap = Math.atan2(j.dirX, j.dirZ); let e = cap - (j.cap || 0); e = Math.atan2(Math.sin(e), Math.cos(e)); j.cap = (j.cap || 0) + e * Math.min(1, dt * 18);
    u.rotation.y = j.cap; j.halo.rotation.y = j.cap;
    j.salut = Math.max(0, (j.salut || 0) - dt); j.joie = Math.max(0, (j.joie || 0) - dt);
    const geste = Jeu.phase === 'fin' || j.joie > 0 ? 'joie' : j.travail ? 'travail' : j.vise > 0 ? 'vise' : j.objet ? 'porte' : j.salut > 0 ? 'salut' : 'libre';
    poserMembres(u, j.marche * 5.2, al, geste, t + j.place);
    j.sursaut = Math.max(0, (j.sursaut || 0) - dt * 5);
    const el = j.elan > 0 ? 1 : 0, q = 1 + Math.sin(j.sursaut * Math.PI) * 0.09;
    u.scale.set(2 - q, q * (1 - el * 0.12), (2 - q) * (1 + el * 0.22));
    j.halo.children[0].material.opacity = j.deconnecte ? 0.25 : 0.9; j.halo.scale.setScalar(j.repos > 0 ? 0.86 : 1);
    if (al > 0.75 && Math.random() < dt * 7) Part.jet({ x: j.x - j.dirX * 0.2, y: 0.08, z: j.z - j.dirZ * 0.2, vy: 0.35, vx: hasard(-0.3, 0.3), vz: hasard(-0.3, 0.3), taille: 0.17, fin: 0.05, vie: 0.35, a: 0.6, couleur: Jeu.N.glace ? '#FFFFFF' : '#E8EEF8' });
    if (j.objet) {
      const d = j.vise > 0 ? 0.02 : 0.4, h = (j.vise > 0 ? 1.62 : 0.52) + u.userData.corps.position.y;
      placer(j.objet, j.x + Math.sin(j.cap) * d, h, j.z + Math.cos(j.cap) * d, j.cap, dt); j.objet.gx = j.x; j.objet.gz = j.z;
    }
    // Meuble visé : un cadre à la couleur du joueur
    const s = j.cible; j.cadre.visible = !!s && !j.bot && s.feu <= 0 && Jeu.phase !== 'fin';
    if (s) { j.cadre.position.set(s.x, HP + 0.03 + (s.t === 'poubelle' ? -0.02 : 0), s.z); j.cadre.material.opacity = j.action || travailPossible(s) ? 0.95 : 0.4; j.cadre.scale.setScalar(1 + Math.sin(t * 7) * 0.02); }
    // Trajectoire du lancer
    const vis = j.vise > 0.02, P = porteeLancer(j.vise);
    j.pointilles.forEach((p, i) => { p.visible = vis; if (vis) { const k = (i + 1) / 10; p.position.set(j.x + j.dirX * P * k, 1.15 + Math.sin(k * Math.PI) * (0.3 + P * 0.11) - k * 0.9, j.z + j.dirZ * P * k); p.scale.setScalar(0.6 + k * 0.5); } });
    j.cibleSol.visible = vis; if (vis) { const x = j.x + j.dirX * P, z = j.z + j.dirZ * P; j.cibleSol.position.set(x, estSolide(Math.floor(x), Math.floor(z)) ? 1.05 : 0.05, z); j.cibleSol.scale.setScalar(1 + Math.sin(t * 12) * 0.1); }
    if (j.emoteT > 0) { j.emoteT -= dt; j.emote.visible = true; j.emote.position.y = 2.35 + Math.sin(Math.min(1, (2.2 - j.emoteT) * 4) * Math.PI / 2) * 0.12; if (j.emoteT <= 0) j.emote.visible = false; }
    const l = lampes[j.place]; l.intensity = Jeu.N.nuit ? 11 : 0; l.position.set(j.x, 2.1, j.z + 0.25);
  });
  lampes.forEach((l, i) => { if (!Array.from(Jeu.joueurs.values()).some(j => j.place === i && j.chute <= 0)) l.intensity = 0; });

  majPatients(dt, t);

  /* Passerelles */
  [1, 2].forEach(g => { const p = Jeu.ponts[g], al = p.ouvert && p.reste < 2; ponts3d[g].forEach((m, i) => { m.position.y = -p.h * 1.2 + (al ? Math.sin(t * 24) * 0.02 : 0); m.visible = p.h < 0.97; m.children[0].material = al && Math.sin(t * 16) > 0 ? matiereAlerte : matiere; }); });
  /* Rayonnages : ils tremblent avant de bouger, puis coulissent */
  if (rayons3d.length) { const o = Jeu.ponts[3].ouvert ? Jeu.ponts[3] : Jeu.ponts[4], al = o.ouvert && o.reste < 1.6, k = Jeu.glisse, e = k * k * (3 - 2 * k); rayons3d.forEach(g => { g.position.z = g.z4 + (g.z3 - g.z4) * e; g.rotation.z = al ? Math.sin(t * 38) * 0.018 : 0; g.material = al && Math.sin(t * 15) > 0 ? matiereAlerte : matiere; if (k > 0 && k < 1 && Math.random() < dt * 24) Part.jet({ x: g.position.x + hasard(-0.4, 0.4), y: 0.08, z: g.position.z + hasard(-1.4, 1.4), vy: 0.5, vx: hasard(-0.6, 0.6), taille: 0.24, fin: 0.06, vie: 0.45, a: 0.6, couleur: '#FFFFFF' }); }); }
  /* Soufflerie : les hélices s'emballent, la neige file dans le sens du vent */
  if (monde && monde.helices) { const V = Jeu.vent, vit = V.f ? 26 : V.alerte ? 12 : 1.2; monde.helices.forEach(h => { h.rotation.x += dt * vit; }); if (V.f) for (let i = 0; i < 3; i++) Part.jet({ x: V.sens > 0 ? hasard(-1, Jeu.L * 0.7) : hasard(Jeu.L * 0.3, Jeu.L + 1), y: hasard(0.2, 2), z: hasard(0, Jeu.H), vx: V.sens * hasard(7, 11), taille: hasard(0.07, 0.16), fin: 0.05, vie: 0.7, a: 0.85, frein: 0.2, couleur: '#FFFFFF' }); }
  /* La souris */
  if (souris3d) { const S = Jeu.souris, h = souris3d.bulle; souris3d.visible = !!S && S.etat !== 'dort'; h.visible = false; if (souris3d.visible) { changerBulle(h, S.objet ? [['souris'], ['alerte']] : [['souris']]); h.position.set(S.x, 1.35 + Math.sin(t * 7) * 0.05, S.z); const v = S.etat === 'cherche' && S.pose > 0 ? 0 : 1; souris3d.position.set(S.x, Math.abs(Math.sin(t * 19)) * 0.06 * v, S.z); let e = Math.atan2(S.dx, S.dz) - souris3d.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); souris3d.rotation.y += e * Math.min(1, dt * 16); souris3d.userData.queue.rotation.y = Math.sin(t * 13) * 0.5; if (S.objet) { placer(S.objet, S.x - S.dx * 0.16, 0.44, S.z - S.dz * 0.16, souris3d.rotation.y, dt); S.objet.gx = undefined; } } }
  /* Le public de l'amphi salue chaque préparation servie */
  if (monde && monde.public) { monde.joie = Math.max(0, monde.joie - dt); monde.public.forEach((m, i) => { m.position.y = m.y0 + (monde.joie > 0 ? Math.abs(Math.sin(t * 8 + i * 0.9)) * 0.3 * Math.min(1, monde.joie * 2) : Math.sin(t * 1.4 + i) * 0.012); }); }
  if (neige) { const q = neige.geometry.attributes.position; for (let i = 0; i < q.count; i++) { let y = q.getY(i) - dt * (0.7 + (i % 5) * 0.14); if (y < 0) y = 9; q.setY(i, y); q.setX(i, q.getX(i) + Math.sin(t + i) * dt * 0.2); } q.needsUpdate = true; }
  if (monde && monde.croix) monde.croix.forEach(c => { c.material.color.set(Math.sin(t * 3) > -0.6 ? '#16D06A' : '#0B8A45'); });

  for (let i = flottants.length - 1; i >= 0; i--) { const f = flottants[i]; f.t += dt; const k = borne(f.t / f.d, 0, 1); f.s.visible = f.t > 0; f.s.position.y += dt * 0.75 * (1 - k); f.s.material.opacity = 1 - Math.pow(k, 4); const e = Math.min(1, f.t * 9); f.s.scale.y = f.s.haut * e; if (k >= 1) { gUi.remove(f.s); f.s.material.map.dispose(); f.s.material.dispose(); flottants.splice(i, 1); } }
  Part.maj(dt);

  /* Caméra : léger suivi, secousses */
  const cx = Cam.cx + (nj ? borne((mx / nj - Cam.cx) * 0.045, -0.4, 0.4) : 0); Cam.px += (cx - Cam.px) * Math.min(1, dt * 2);
  Cam.secousse = Math.max(0, Cam.secousse - dt * 1.4);
  const q = Cam.secousse * 0.16, d = Cam.d * Cam.zoom;
  camera.position.set(Cam.px + Math.sin(t * 61) * q, Math.sin(INCLINAISON) * d + Math.sin(t * 73) * q, Cam.cz + Math.cos(INCLINAISON) * d); camera.lookAt(Cam.px, 0, Cam.cz);
}
const matiereAlerte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#F0442E', emissiveIntensity: 0.8 });

function majPatients(dt, t) {
  const K = Jeu.stations.filter(s => s.t === 'comptoir'); if (!K.length) return;
  const x0 = K[0].x, x1 = K[K.length - 1].x, mil = (x0 + x1) / 2, n = Jeu.commandes.length, pas = Math.min(0.92, (x1 - x0 + 0.9) / Math.max(1, n));
  const marcher = (c, x, z, vit) => {
    const v = c.vue, dx = x - v.position.x, dz = z - v.position.z, d = Math.hypot(dx, dz), m = Math.min(d, vit * dt), va = d > 0.04;
    if (va) { v.position.x += dx / d * m; v.position.z += dz / d * m; c.phase += dt * vit * 4.6; }
    const cap = va ? Math.atan2(dx, dz) : 0; let e = cap - c.perso.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); c.perso.rotation.y += e * Math.min(1, dt * 9); return va;
  };
  Jeu.commandes.forEach((c, i) => {
    const r = c.reste / c.total, x = mil + (i - (n - 1) / 2) * pas;
    const va = marcher(c, x, Math.abs(c.vue.position.x - x) > 0.7 ? -1.5 : -0.62, 2.7), R = RECETTES[c.r];
    if (!c.dessine) c.dessine = 1;
    changerBulle(c.bulle, c.revelee ? [[R.forme, couleurMelange(R.ing)]] : [['question']]);
    c.non = Math.max(0, (c.non || 0) - dt);
    poserMembres(c.perso, c.phase, va ? 0.8 : 0, r < 0.25 && !va ? 'travail' : 'libre', t + i);
    if (!va) { c.perso.userData.tete.rotation.y = c.non > 0 ? Math.sin(t * 22) * 0.5 : Math.sin(t * 1.3 + c.id) * 0.25; if (r < 0.25) { c.bulle.position.x = Math.sin(t * 34) * 0.035; c.perso.position.y = Math.abs(Math.sin(t * 12)) * 0.06; } }
  });
  for (let i = partants.length - 1; i >= 0; i--) {
    const c = partants[i]; c.depart += dt;
    if (c.depart < 0.75) poserMembres(c.perso, 0, 0, c.motif === 'servie' ? 'joie' : 'travail', t);
    else { const s = c.vue.position.x < mil ? -3 : Jeu.L + 3; const va = marcher(c, s, -1.7, c.motif === 'servie' ? 3 : 4); poserMembres(c.perso, c.phase, 1, c.motif === 'servie' ? 'porte' : 'libre', t); if (!va || c.depart > 9) { gGens.remove(c.vue); partants.splice(i, 1); } }
  }
}
function emoter(j, nom) { if (!ICONES[nom] || !j.emote) return; j.emote.haut = 0.85; changerBulle(j.emote, [[nom]]); j.emoteT = 2.2; Son.menu(); }
