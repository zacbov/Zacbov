// VUE — caméra, dés, pièces, et mise en scène de chaque événement du jeu.
const PREF = { vitesse: REGLAGES.vitesse, musique: REGLAGES.musique, effets: REGLAGES.effets, secousses: REGLAGES.secousses };
try { Object.assign(PREF, JSON.parse(localStorage.getItem("pharmaville.pref") || "{}")); } catch (e) {}
if (matchMedia("(prefers-reduced-motion: reduce)").matches) PREF.secousses = 0;
const garderPref = () => { try { localStorage.setItem("pharmaville.pref", JSON.stringify(PREF)); } catch (e) {} };
// ── tâches animées, cadencées par la boucle (jamais par setTimeout : elles suivent la pause et la vitesse)
const TACHES = new Set();
const anime = (duree, f) => new Promise((ok) => TACHES.add({ t: 0, d: Math.max(0.001, duree), f, ok }));
const attendre = (s) => anime(s, null);
function majTaches(dt) { dt *= PREF.vitesse; for (const a of TACHES) { a.t += dt; const k = Math.min(1, a.t / a.d); if (a.f) a.f(k); if (k >= 1) { TACHES.delete(a); a.ok(); } } }
// ── caméra
const CAM = { x: 0, z: 0, d: 30, e: 0.86, a: 0, but: { x: 0, z: 0, d: 30, e: 0.86, a: 0 }, vit: 2.6, bas: 0, basBut: 0, main: 0, choc: 0, mode: "menu", glx: 0, glz: 0, zoom: 1 };
const portrait = () => innerWidth / innerHeight < 0.95;
const distPour = (larg) => larg / 2 / Math.tan((camera.fov * Math.PI) / 360) / camera.aspect;
function cadrer(nom, o = {}) { // nom : plateau, moi, lui, des, lieu, menu, fin
  const B = CAM.but, P = portrait(), haut = 15.6 / 2 / Math.tan((camera.fov * Math.PI) / 360); CAM.mode = nom; CAM.vit = o.vit || 2.6; if (!o.garde) CAM.main = 0;
  // la vue s'élargit avec la ville : plus serrée au début, tout le plateau à la fin
  const ext = VILLE.b.reduce((m, q) => Math.max(m, Math.abs(q.x) * 2 + 5.4), 11), W = VILLE.m.length ? 18.8 : Math.min(18.8, ext);
  const large = P ? distPour(Math.min(11, Math.max(8.2, W * 0.7))) : Math.max(distPour(W), (haut * 0.86 * Math.max(W, 14.5)) / 18.8);
  if (nom === "plateau") Object.assign(B, { x: 0, z: 0.35, d: large, e: 0.88, a: 0 });
  if (nom === "moi") Object.assign(B, { x: 0, z: P ? 2.3 : 0.9, d: large * (P ? 1 : 0.97), e: P ? 0.74 : 0.86, a: 0.05 });
  if (nom === "lui") Object.assign(B, { x: 0, z: P ? -2.3 : -0.7, d: large * (P ? 1 : 0.97), e: P ? 0.74 : 0.8, a: -0.05 });
  if (nom === "des") Object.assign(B, { x: 0, z: 0, d: P ? 24 : Math.max(17, large * 0.62), e: 1.02, a: 0 });
  if (nom === "lieu") Object.assign(B, { x: o.x, z: o.z, d: o.d || (P ? 21 : large * 0.6), e: o.e || 0.66, a: o.a ?? borne(-o.x * 0.03, -0.3, 0.3) });
  if (nom === "menu") Object.assign(B, { x: P ? 0 : -3.6, z: P ? 1.5 : 0.4, d: P ? 34 : 25, e: 0.42, a: 0.5 });
  if (nom === "fin") Object.assign(B, { x: 0, z: 0, d: P ? 40 : 27, e: 0.5, a: 0 });
}
function majCamera(dt, t) {
  const B = CAM.but, k = amorti(CAM.vit * (CAM.mode === "menu" ? 0.6 : 1), dt);
  if (CAM.mode === "menu") B.a += dt * 0.035; if (CAM.mode === "fin") B.a += dt * 0.12;
  for (const q of ["x", "z", "d", "e", "a"]) CAM[q] += (B[q] - CAM[q]) * k;
  CAM.bas += (CAM.basBut - CAM.bas) * amorti(5, dt);
  CAM.choc = Math.max(CAM.choc, VILLE.cam.choc) * Math.exp(-dt * 5); VILLE.cam.choc = 0;
  const s = CAM.choc * CAM.choc * 0.22 * PREF.secousses, d = CAM.d * CAM.zoom * (1 + (CAM.bas / innerHeight) * (portrait() ? 0.25 : 0.7)), x = CAM.x + CAM.glx, z = CAM.z + CAM.glz, a = CAM.a + Math.sin(t * 0.13) * 0.018 * PREF.secousses;
  camera.position.set(x + Math.sin(a) * Math.cos(CAM.e) * d + Math.sin(t * 71) * s, Math.sin(CAM.e) * d + Math.sin(t * 83) * s, z + Math.cos(a) * Math.cos(CAM.e) * d + Math.sin(t * 67) * s);
  camera.lookAt(x + Math.sin(t * 59) * s * 0.4, 0.3, z);
  // l'image remonte quand la boutique couvre le bas de l'écran
  if (Math.abs(CAM.bas) > 0.5) camera.setViewOffset(innerWidth, innerHeight, 0, CAM.bas / 2, innerWidth, innerHeight); else if (camera.view) camera.clearViewOffset();
  camera.updateMatrixWorld(); FX.net = d; scene.fog.near = d + 16; scene.fog.far = d + 85; U.loin.value = d; FX.plage = d * (portrait() ? 0.3 : 0.2);
}
const _v = new THREE.Vector3();
const projeter = (x, y, z) => { _v.set(x, y, z).project(camera); return [((_v.x + 1) / 2) * innerWidth, ((1 - _v.y) / 2) * innerHeight]; };
const versMonde = (px, py, prof) => _v.set((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(prof).add(camera.position).clone();
// glisser, pincer, molette
{
  const c = $("c"), D = new Map(); let ecart = 0;
  const bornes = () => { CAM.glx = borne(CAM.glx, -8, 8); CAM.glz = borne(CAM.glz, -6, 6); CAM.zoom = borne(CAM.zoom, 0.4, 1.35); };
  c.addEventListener("pointerdown", (e) => { D.set(e.pointerId, [e.clientX, e.clientY]); ecart = 0; c.setPointerCapture(e.pointerId); });
  c.addEventListener("pointermove", (e) => {
    const p = D.get(e.pointerId); if (!p || CAM.mode === "menu") return;
    const f = (2 * Math.tan((camera.fov * Math.PI) / 360) * CAM.d * CAM.zoom) / innerHeight;
    if (D.size === 1) { CAM.glx -= (e.clientX - p[0]) * f; CAM.glz -= ((e.clientY - p[1]) * f) / Math.sin(CAM.e); }
    p[0] = e.clientX; p[1] = e.clientY;
    if (D.size === 2) { const [a, b] = [...D.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) CAM.zoom *= ecart / g; ecart = g; }
    bornes();
  });
  const fin = (e) => { D.delete(e.pointerId); ecart = 0; }; c.addEventListener("pointerup", fin); c.addEventListener("pointercancel", fin);
  c.addEventListener("wheel", (e) => { if (CAM.mode === "menu") return; e.preventDefault(); CAM.zoom *= Math.exp(e.deltaY * 0.0011); bornes(); }, { passive: false });
  c.addEventListener("dblclick", () => { CAM.glx = CAM.glz = 0; CAM.zoom = 1; });
}
// ── dés : le résultat vient des règles, l'animation finit sur la bonne face
const DES = [];
{
  const g = new THREE.BoxGeometry(1, 1, 1, 7, 7, 7), p = g.attributes.position, n = g.attributes.normal, r = 0.17, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.copy(v).clampScalar(-0.5 + r, 0.5 - r); v.sub(q).normalize(); n.setXYZ(i, v.x, v.y, v.z); q.addScaledVector(v, r); p.setXYZ(i, q.x, q.y, q.z); }
  const FACE = { 1: [0, 1, 0], 2: [0, 0, 1], 3: [1, 0, 0], 4: [-1, 0, 0], 5: [0, 0, -1], 6: [0, -1, 0] };
  const PTS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
  const ivoire = new THREE.MeshStandardMaterial({ color: 0xfff6e2, roughness: 0.28, envMapIntensity: 0.9 }), encre = new THREE.MeshStandardMaterial({ color: 0x0c6b4c, roughness: 0.5 }), rouge = new THREE.MeshStandardMaterial({ color: 0xd8432f, roughness: 0.5 });
  const pt = new THREE.CylinderGeometry(0.088, 0.088, 0.012, 18), haut = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 2; k++) {
    const o = new THREE.Group(), c = new THREE.Mesh(g, ivoire); c.castShadow = c.receiveShadow = true; o.add(c);
    for (const f in FACE) { const N = new THREE.Vector3(...FACE[f]), Q = new THREE.Quaternion().setFromUnitVectors(haut, N); for (const [a, b] of PTS[f]) { const m = new THREE.Mesh(pt, f === "1" ? rouge : encre); if (f === "1") m.scale.set(1.5, 1, 1.5); m.position.set(a * 0.23, 0.498, b * 0.23).applyQuaternion(Q); m.quaternion.copy(Q); o.add(m); } }
    o.visible = false; o.scale.setScalar(0.78); scene.add(o); DES.push({ o, FACE });
  }
}
async function jeterDes(d1, d2, cote) {
  const V = d2 ? [d1, d2] : [d1], up = new THREE.Vector3(0, 1, 0);
  ROUTE.rouge = 4.2; SON.secoue();
  await Promise.all(V.map(async (v, i) => {
    const D = DES[i], o = D.o, but = new THREE.Vector3(V.length > 1 ? (i ? 0.75 : -0.75) : 0, 0.39, (Math.random() - 0.5) * 0.3), dep = new THREE.Vector3(but.x + (i ? 2.4 : -2.4), 5.2, cote * 7);
    const F = new THREE.Quaternion().setFromAxisAngle(up, (Math.random() - 0.5) * 0.9).multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...D.FACE[v]), up));
    const axe = new THREE.Vector3(-cote, 0.25 * (i ? 1 : -1), Math.random() - 0.5).normalize(), q = new THREE.Quaternion(), tours = 13 + Math.random() * 4;
    const R = [[0.42, 5.2, 0], [0.7, 1.35, 1], [0.87, 0.5, 2], [1, 0.12, 3]]; let vu = -1; // rebonds : fin du bond, hauteur
    await attendre(i * 0.09); o.visible = true;
    await anime(1.25, (k) => {
      const e = 1 - Math.pow(1 - k, 2.1); let y = 0, deb = 0;
      for (const [f, h, n] of R) { if (k <= f) { const u = (k - deb) / (f - deb); y = n ? 4 * h * u * (1 - u) : h * (1 - u * u); if (n > vu) { if (n > 0) { SON.de(1 / n); CAM.choc = Math.max(CAM.choc, 0.75 / n); VILLE.poussiere({ x: o.position.x, z: o.position.z }, 7, 0.3); } vu = n; } break; } deb = f; }
      o.position.lerpVectors(dep, but, e); o.position.y = but.y + y; o.quaternion.copy(q.setFromAxisAngle(axe, tours * Math.pow(1 - k, 1.7))).multiply(F);
    });
    o.position.copy(but); o.quaternion.copy(F);
  }));
}
const rangerDes = () => DES.forEach((D) => { if (D.o.visible) anime(0.25, (k) => { D.o.scale.setScalar(0.78 * (1 - k)); if (k >= 1) { D.o.visible = false; D.o.scale.setScalar(0.78); } }); });
// ── pièces : du bâtiment jusqu'à la caisse affichée à l'écran (ou l'inverse)
const sPiece = new Serie(GEO.piece, 90, { ombre: false }), PIECES = [];
function volPieces(de, vers, n, arrive) { // de, vers : fonctions qui renvoient un point du monde
  n = borne(n, 1, 14);
  return Promise.all(Array.from({ length: n }, async (_, i) => {
    await attendre(i * 0.055);
    if (PIECES.length >= 90) return arrive && arrive(i, n);
    const P = { x: 0, y: -9, z: 0, r: Math.random() * 6, s: 1 }, A = de().clone(), dx = (Math.random() - 0.5) * 1.1, dz = (Math.random() - 0.5) * 1.1, h = 1.3 + Math.random() * 1.2; PIECES.push(P);
    await anime(0.72, (k) => { const B = vers(), e = k * k * (3 - 2 * k), f = Math.sin(k * Math.PI); P.x = lerp(A.x, B.x, e) + dx * f; P.z = lerp(A.z, B.z, e) + dz * f; P.y = lerp(A.y, B.y, e) + h * f; P.s = lerp(1.15, 0.5, k * k); P.r += 0.24; });
    PIECES.splice(PIECES.indexOf(P), 1); if (arrive) arrive(i, n);
  }));
}
function majPieces() {
  if (DES[0].o.visible) ROUTE.rouge = Math.max(ROUTE.rouge, 0.3); // tant que les dés sont là, personne ne passe
  PIECES.forEach((p, i) => { sPiece.pose(i, p.x, p.y, p.z, p.r, p.s); sPiece.allume(i, 0.35); }); sPiece.compte(PIECES.length); }
// ── mise en scène
const V = { moi: 0, argent: [0, 0], heure: 0.02 }; // ce qui est affiché, un peu en retard sur les règles
const cote = (j) => (j === V.moi ? 1 : -1);
const bourse = (j) => () => { const [x, y] = UI.bourse(j); return versMonde(x, y, CAM.d * CAM.zoom * 0.42); };
const toitDe = (q) => () => new THREE.Vector3(q.x, q.h + 0.1, q.z);
const compter = (j, m) => { const a = V.argent[j]; let fait = 0; return (i, n) => { const v = i === n - 1 ? m : Math.round((m * (i + 1)) / n); V.argent[j] += v - fait; fait = v; UI.argent(j, m > 0); SON.piece(i); }; };
const SCENE = {
  async des(e) {
    cadrer("des", { vit: 4 }); UI.piste(0); await jeterDes(e.d1, e.d2, cote(e.j));
    UI.resultat(e); SON.resultat(e.total); await attendre(0.55);
    cadrer(portrait() ? (e.j === V.moi ? "moi" : "lui") : "plateau", { vit: 3 }); await attendre(0.25);
  },
  async gain(e) {
    const B = VILLE.trouver(cote(e.j), e.id); if (portrait()) cadrer(e.j === V.moi ? "moi" : "lui", { vit: 4 });
    B.forEach((q) => { q.act = 1; q.saut = 1; }); SON.active(); UI.active(e.j, e.id);
    const q = B[0]; if (q) UI.flotte(`+${e.m} €`, q.x, q.h + 0.5, q.z, "gain");
    let i = 0; const c = compter(e.j, e.m);
    await volPieces(() => (B.length ? toitDe(B[i++ % B.length])() : bourse(e.j)()), bourse(e.j), e.m, c);
  },
  async vol(e) {
    const B = VILLE.trouver(cote(e.vers), e.id); if (portrait()) cadrer(e.vers === V.moi ? "moi" : "lui", { vit: 4 });
    B.forEach((q) => { q.act = 1.3; q.saut = 1; }); SON.vol(); UI.active(e.vers, e.id); UI.secoue(e.de);
    const q = B[0]; if (q) UI.flotte(`${e.vers === V.moi ? "+" : "−"}${e.m} €`, q.x, q.h + 0.5, q.z, e.vers === V.moi ? "gain" : "perte");
    V.argent[e.de] -= e.m; UI.argent(e.de, false);
    await volPieces(bourse(e.de), q ? toitDe(q) : bourse(e.vers), Math.min(e.m, 7)); await volPieces(q ? toitDe(q) : bourse(e.vers), bourse(e.vers), Math.min(e.m, 7), compter(e.vers, e.m));
  },
  async achat(e) {
    V.argent[e.j] -= e.m; UI.argent(e.j, false); SON.achat(); rangerDes();
    const q = VILLE.construire(cote(e.j), e.id, true); if (!q) return;
    cadrer("lieu", { x: q.x * 0.6, z: q.z * 0.75, vit: 3.4 }); UI.etiquette(CARTES[e.id].nom, COULEURS[CARTES[e.id].col].hex, q);
    anime(0.34, null).then(() => SON.pose()); await attendre(1.15); q.act = 0.8;
    VILLE.gerbe(q.x, q.h, q.z, 26, 1.7, COULEURS[CARTES[e.id].col].hex); await attendre(0.5);
  },
  async monument(e) {
    V.argent[e.j] -= e.m; UI.argent(e.j, false); rangerDes(); const M = MONUMENTS.find((x) => x.id === e.id);
    const q = VILLE.monument(cote(e.j), e.id, true), a = q.x > 0 ? 0.75 : -0.75;
    cadrer("lieu", { x: q.x * 0.93, z: q.z, d: portrait() ? 19 : 14, e: 0.46, a: -a, vit: 2.4 }); UI.grand(M.nom, M.effet, e.j); SON.monument();
    anime(0.7, null).then(() => SON.pose(1)); anime(3.2, (k) => { CAM.but.a = lerp(-a, a * 0.2, k); });
    for (let i = 0; i < 5; i++) { await attendre(i ? 0.42 : 1.1); VILLE.gerbe(q.x + Math.random() - 0.5, 1.8 + Math.random() * 1.6, q.z + Math.random() - 0.5, 34, 2.6, [0xffc14d, MCOL[e.id], 0xffffff][i % 3], 1.1, 0.05, 1.6); if (i) SON.feu(); }
    await attendre(0.7);
  },
  async rayon(e) { UI.rayon(e); SON.carte(); await attendre(0.35); },
  async epuise() { UI.avis("Les autres cartes de cette couleur sont déjà en rayon."); },
  async relance(e) { if (e.j === V.moi) UI.avis("Tour de pharmacovigilance : vous pouvez relancer les dés."); },
  async tour(e) {
    rangerDes(); UI.resultat(null); UI.piste(0); const dep = V.heure, b = 1 / REGLAGES.toursParJour; anime(1.6, (k) => { V.heure = dep + b * k * k * (3 - 2 * k); });
    cadrer(e.j === V.moi ? "moi" : "lui", { vit: 2 }); UI.tour(e); SON.tour(e.j === V.moi); await attendre(e.double ? 1.2 : 0.7);
  },
  async fin(e) { cadrer("fin", { vit: 1 }); (e.j === V.moi ? SON.victoire : SON.defaite)(); UI.fin(e.j); },
};
async function jouerScene(liste) { for (const e of liste) await SCENE[e.k](e); }
// remet la ville exactement dans l'état des règles (chargement, reprise, rattrapage réseau)
function poserVille(E) {
  VILLE.vider(); DES.forEach((D) => (D.o.visible = false));
  E.j.forEach((p, j) => { p.ordre.forEach((id) => VILLE.construire(cote(j), id, false)); p.monuments.forEach((id) => VILLE.monument(cote(j), id, false)); V.argent[j] = p.argent; });
}
// vignettes des cartes : chaque bâtiment photographié une fois au chargement
const VIGNETTES = {};
function photographier(ids) {
  const L = 300, H = 236, rt = new THREE.WebGLRenderTarget(L, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, L / H, 0.1, 30), l = new THREE.DirectionalLight(0xfff0d8, 2.7), buf = new Uint8Array(L * H * 4), cv = document.createElement("canvas"), g = cv.getContext("2d");
  l.position.set(2.5, 4, 3); sc.add(l, new THREE.HemisphereLight(0xe8f4ff, 0xb59a78, 1.6)); cv.width = L; cv.height = H; const nu = U.nuit.value, ne = U.neige.value; U.nuit.value = 0.12; U.neige.value = 0;
  renderer.setClearColor(0, 0);
  for (const id of ids) {
    const S = SERIES[id] || MSER[id], gr = new THREE.Group(), pose = (geo, x, y, z, e, c, rz = 0) => { const gg = geo.clone(); gg.setAttribute("iAct", new THREE.InstancedBufferAttribute(new Float32Array(1), 1)); const m = new THREE.InstancedMesh(gg, matVille, 1); m.frustumCulled = false; _o.position.set(x, y, z); _o.rotation.set(0, 0, rz); _o.scale.setScalar(e); _o.updateMatrix(); m.setMatrixAt(0, _o.matrix); m.setColorAt(0, _c1.set(c)); gr.add(m); };
    const col = CARTES[id] ? COULEURS[CARTES[id].col].hex : MCOL[id]; pose(GEO[id], 0, 0, 0, 1, col);
    if (id === "parc") { pose(GEO.roue, 0, 1.25, 0, 1, col); for (let i = 0; i < 12; i++) pose(GEO.nacelle, Math.cos(i * 0.5236) * 0.98, 1.25 + Math.sin(i * 0.5236) * 0.98, 0, 1, [0xe5492f, 0x3f82f0, 0xf0b83a, 0x1fb573][i % 4]); }
    if (id === "radio") pose(GEO.parabole, 0.42, 0.34, 0.22, 1, col); if (id === "gare") pose(GEO.train, 0.1, 0.03, -0.2, 1, 0x3f82f0);
    sc.add(gr); const h = id === "parc" ? 2.3 : S.m.geometry.boundingBox.max.y, w = SERIES[id] ? 1 : 2.1, d = Math.max(w * 1.28, h * 1.3) / 0.425 / 1.0;
    cam.position.set(d * 0.5, h * 0.42 + d * 0.42, d * 0.78); cam.lookAt(0, h * 0.44, 0);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, L, H, buf);
    const im = g.createImageData(L, H); for (let y = 0; y < H; y++) im.data.set(buf.subarray((H - 1 - y) * L * 4, (H - y) * L * 4), y * L * 4);
    for (let i = 0; i < im.data.length; i += 4) { const a = im.data[i + 3]; if (a && a < 255) for (let k = 0; k < 3; k++) im.data[i + k] = Math.min(255, (im.data[i + k] * 255) / a); }
    g.putImageData(im, 0, 0); VIGNETTES[id] = cv.toDataURL("image/webp", 0.86); sc.remove(gr); gr.children.forEach((m) => m.geometry.dispose());
  }
  renderer.setClearColor(0, 1); renderer.setRenderTarget(null); rt.dispose(); U.nuit.value = nu; U.neige.value = ne;
}
