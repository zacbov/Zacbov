// VUE — dessine la salle courante. Ne modifie jamais l'état du jeu.
// glyphes gravés : n côtés ; brisé = dernier trait coupé ; pointé = point central
// plaque de métal poinçonnée. n côtés ; brisé = dernier trait coupé ; pointé = point central
function tracer(c, g, x, y) {
  c.save(); c.translate(x, y); c.clearRect(0, 0, 384, 128);
  const d = c.createLinearGradient(0, 0, 384, 128); d.addColorStop(0, "#8d877a"); d.addColorStop(0.45, "#b3ac9b"); d.addColorStop(1, "#6e685d");
  c.fillStyle = d; c.beginPath(); c.roundRect(2, 2, 380, 124, 14); c.fill();
  for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? "#ffffff18" : "#2a1a0a22"; c.fillRect((i * 97) % 376 + 4, (i * 53) % 118 + 4, (i % 23) + 2, 1 + (i % 7 === 0)); }
  c.strokeStyle = "#3c372e"; c.lineWidth = 4; c.stroke();
  for (const [vx, vy] of [[15, 15], [369, 15], [15, 113], [369, 113]]) { c.fillStyle = "#4a453b"; c.beginPath(); c.arc(vx, vy, 6, 0, 6.3); c.fill(); c.fillStyle = "#cfc8b6"; c.beginPath(); c.arc(vx - 2, vy - 2, 2.5, 0, 6.3); c.fill(); }
  c.lineCap = c.lineJoin = "round";
  g.forEach(({ n, e }, i) => {
    const P = n === 1 ? [[-36,0],[36,0]] : n === 2 ? [[-36,24],[0,-28],[36,24]]
      : Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * 6.283 + (n === 4 ? 0.785 : 0); return [Math.sin(a) * 40, -Math.cos(a) * 40]; });
    // trois passes : reflet en bas, ombre en haut, fond du sillon = effet de creux
    for (const [dx, coul, l] of [[2.5, "#f4eeda", 10], [-1.5, "#1c1710", 10], [0.5, "#463c2c", 7]]) {
      const cx = 64 + i * 128 + dx, cy = 64 + dx;
      c.strokeStyle = c.fillStyle = coul; c.lineWidth = l; c.beginPath();
      for (let k = 0; k < P.length - 1; k++) {
        const [ax, ay] = P[k], [bx, by] = P[k + 1], trait = (u, v) => { c.moveTo(cx + ax + (bx - ax) * u, cy + ay + (by - ay) * u); c.lineTo(cx + ax + (bx - ax) * v, cy + ay + (by - ay) * v); };
        if (e === 1 && k === P.length - 2) { trait(0, 0.26); trait(0.74, 1); } else trait(0, 1);
      }
      c.stroke();
      if (e === 2) { c.beginPath(); c.arc(cx, cy + (n < 3 ? 14 : 0), 9, 0, 6.3); c.fill(); }
    }
  });
  c.restore();
}
scene.background = new THREE.Color(0x000000);
scene.add(new THREE.AmbientLight(0xffffff, 0.03));
const lampe = new THREE.PointLight(0xffffff, 140, 40); lampe.position.y = DEMI; scene.add(lampe);
// textures : fichiers textures/dalle.jpg et trappe.jpg (carrés ; les remplacer puis reconstruire)
const charger = async (url) => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const [texDalle, texTrappe] = await Promise.all([charger(IMAGES.dalle), charger(IMAGES.trappe)]);
// Éclat des dalles : 0.4 = pénombre, 0.75 = conseillé, 1.2 = éblouissant
const ECLAT = 0.62;
// Part de blanc dans la couleur : 0 = teinte saturée (motif sombre), 0.2 = conseillé, 1 = tout blanc
const BLANC = 0.24;
// EMISSION : rétroéclairage des dalles. 0 = seules les lampes éclairent, 0.32 = conseillé, 0.8 = très lumineux
const EMISSION = 0.26;
// RELIEF : profondeur des joints et gravures sous la lumière rasante. 0 = plat, 3 = conseillé
const RELIEF = 3;
// BRUME : densité du brouillard. 0 = air clair, 0.022 = conseillé, 0.05 = épais
const BRUME = 0.022;
// couleurs des salles, comme dans le film : ambre, rouge, bleu, vert, blanc
const TEINTES = [0xc8892e, 0xa8322a, 0x2b5f9e, 0x3f8a55, 0xb9bcb4];
const paroi = new THREE.MeshStandardMaterial({ map: texDalle, bumpMap: texDalle, bumpScale: RELIEF, emissiveMap: texDalle, roughness: 0.72, metalness: 0.15 });
const volant = new THREE.MeshStandardMaterial({ map: texTrappe, emissiveMap: texTrappe, emissive: 0x444444, roughness: 0.55, metalness: 0.2 });
const metal = new THREE.MeshStandardMaterial({ color: 0x555a60, roughness: 0.35, metalness: 0.6 });
// chaque face : 5×5 dalles de 3 m en une seule géométrie ; le carré central est la trappe
const mur = (() => {
  const pos = [], uv = [], coins = [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (i !== 2 || j !== 2)
    for (const [u, v] of coins) { pos.push((i + u) * 3 - DEMI, (j + v) * 3 - DEMI, 0); uv.push(u, v); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
})();
const placer = (face, f) => { face.position.set(DIR[f][0] * DEMI, DEMI + DIR[f][1] * DEMI, DIR[f][2] * DEMI); face.lookAt(0, DEMI, 0); };
const battant = new THREE.BoxGeometry(3, 3, 0.15), matieres = [metal, metal, metal, metal, volant, metal];
const acier = new THREE.MeshStandardMaterial({ color: 0x8a9098, roughness: 0.35, metalness: 0.4 });
const sombre = new THREE.MeshStandardMaterial({ color: 0x3d4148, roughness: 0.5, metalness: 0.4 });
const PORTES = [], VALVES = [], VERROUS = [], FACES_V = [];
const piece = (parent, g, m, x = 0, y = 0, z = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.z = rz; parent.add(o); return o; };
const boite = (l, h, p) => new THREE.BoxGeometry(l, h, p), cyl = (r, h, n) => new THREE.CylinderGeometry(r, r, h, n).rotateX(Math.PI / 2);
const G_CADRE = boite(2.96, 0.16, 0.1), G_BARRE = boite(1.3, 0.09, 0.08), G_SOCLE = cyl(0.56, 0.12, 8), G_VERROU = boite(0.24, 0.34, 0.14);
const G_ROUE = new THREE.TorusGeometry(0.4, 0.055, 10, 32), G_RAYON = boite(0.8, 0.07, 0.05), G_MOYEU = cyl(0.12, 0.14, 16), G_ECROU = cyl(0.06, 0.06, 6);
// une trappe complète : dalle texturée, cadre en relief, renforts, 4 verrous et volant
function trappe() {
  const p = new THREE.Group(); piece(p, battant, matieres);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a);
    piece(p, G_CADRE, sombre, -s * 1.4, c * 1.4, 0.11, a);
    piece(p, G_BARRE, sombre, Math.cos(a + 0.785) * 1.15, Math.sin(a + 0.785) * 1.15, 0.11, a + 0.785);
  }
  piece(p, G_SOCLE, sombre, 0, 0, 0.13, Math.PI / 8);
  const verrous = [0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2; return piece(p, G_VERROU, acier, -Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0.17, a); });
  const v = new THREE.Group(); v.position.z = 0.3; p.add(v);
  piece(v, G_ROUE, acier); piece(v, G_RAYON, acier); piece(v, G_RAYON, acier, 0, 0, 0, Math.PI / 2);
  piece(v, G_MOYEU, sombre, 0, 0, -0.04); piece(v, G_ECROU, acier, 0, 0, 0.05);
  return { p, v, verrous };
}
for (let f = 0; f < 6; f++) {
  const face = new THREE.Group(); placer(face, f);
  piece(face, mur, paroi);
  const { p: porte, v, verrous } = trappe();
  face.add(porte); scene.add(face);
  if (f !== 2 && f !== 3) {                                  // échelle sous chaque trappe murale
    for (let i = 0; i < 10; i++) piece(face, boite(1.2, 0.1, 0.12), acier, 0, -DEMI + 0.4 + i * 0.6, 0.2);
    for (const x of [-0.65, 0.65]) piece(face, boite(0.1, 6, 0.1), sombre, x, 3 - DEMI, 0.2);
  } PORTES.push(porte); VALVES.push(v); VERROUS.push(verrous);
}
// SALLE VOISINE, visible par la trappe ouverte : mêmes dalles, un peu plus sombres
const paroi2 = paroi.clone(), VOISINE = new THREE.Group(); VOISINE.visible = false; scene.add(VOISINE);
for (let f = 0; f < 6; f++) {
  const face = new THREE.Group(); placer(face, f);
  piece(face, mur, paroi2);
  const t = trappe(); face.add(t.p); VOISINE.add(face); FACES_V.push(t);
}
// SAS : cube fermé sur 4 côtés, à la taille de la trappe, avec une trappe à chaque bout
const SAS = new THREE.Group(); scene.add(SAS);
const LONG = REGLAGES.paroi, tole = new THREE.MeshStandardMaterial({ color: 0x5c626a, roughness: 0.6, metalness: 0.35, emissive: 0x15181c });
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2, s = -Math.sin(a), c = Math.cos(a);
  piece(SAS, boite(3.2, 0.1, LONG), tole, s * 1.55, c * 1.55, -LONG / 2, a);
  for (const z of [0.04, LONG / 2, LONG - 0.04]) piece(SAS, boite(3, 0.12, 0.14), sombre, s * 1.45, c * 1.45, -z, a);   // cerclages
}
// CADAVRE : modèle « Universal Base Characters » de Quaternius (CC0), posé par outils/cadavre.py
const corps = new THREE.Group();
{ const lire = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer), g = new THREE.BufferGeometry();
  for (const [nom, cle, k] of [["position", "p", 3], ["normal", "n", 3], ["uv", "u", 2]]) g.setAttribute(nom, new THREE.BufferAttribute(lire(MODELE[cle], Float32Array), k));
  g.setIndex(new THREE.BufferAttribute(lire(MODELE.i, Uint16Array), 1));
  let debut = 0; MODELE.g.forEach((n, i) => { g.addGroup(debut, n, i); debut += n; });
  const peau = await charger(MODELE.peau); peau.flipY = false;
  const mat = (color, roughness, map) => new THREE.MeshStandardMaterial({ color, roughness, map, side: THREE.DoubleSide });
  // teintes : peau (livide), combinaison, bottes, cheveux
  corps.add(new THREE.Mesh(g, [mat(0xc9bfb8, 0.6, peau), mat(0x6b6450, 0.85), mat(0x17120e, 0.45), mat(0x1d130c, 0.8)]));
  corps.position.set(3.5, 0, 3.5); corps.rotation.y = 0.7; scene.add(corps); }
const corps2 = corps.clone(); VOISINE.add(corps2);
const ECLATS = new Nuee(300, true);
const CAM = { cap: -1.57, tang: 0, secousse: 0, arret: 0 };
// couleur des particules par piège
const JETS = { Pics: [3, 3, 3.4], Flammes: [6, 2, 0.4], Acide: [1, 5, 0.6], Lames: [2, 3, 6], Gaz: [0.1, 0.18, 0.05] };
const jet = (f, nom, n) => { const d = DIR[f], [r, v, b] = JETS[nom]; for (let i = 0; i < n; i++) ECLATS.ajoute(d[0] * DEMI, DEMI + d[1] * DEMI, d[2] * DEMI,
  (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, 0.3 + Math.random() * 0.8, 0.15, r, v, b, 1, 2, 2); };
const REACTIONS = {
  porte() { SON.f("valve") || SON.touche(); }, passe() { SON.f("pas"); FX.fondu = 0; const m = { apesanteur: "Apesanteur.", inversee: "La gravité s’inverse.", lourde: "Votre corps pèse une tonne.", miroir: "Quelque chose est à l’envers…" }[ici().anomalie]; if (m) annonce(m); }, bloque() { SON.degat(); annonce("Trappe condamnée : bord du complexe."); },
  grimpe() { SON.f("echelle"); }, vide() { annonce("Plus d’air : impossible d’attendre."); }, attente() { SON.touche(); },
  calme() { SON.f("botte") || SON.tir(); annonce("La botte tombe… silence."); },
  piege() { jet(G.porte, "Pics", 120); CAM.secousse = 0.8; SON.f("pics") || SON.mort(); annonce("Des pics jaillissent : PIÈGE."); },
  mutation() { CAM.secousse = 0.8; SON.f("glissement") || SON.fin(); annonce("Les salles glissent. La loi a changé."); },
  mort() { if (G.cause === "Gaz") return; SON.f(G.cause.toLowerCase()) || SON.degat(); FX.choc = 0.6; CAM.secousse = 0.6; }, echoAttente() { annonce("Votre écho s’est arrêté pour attendre (R)."); }, sortie() { SON.f("sortie") || SON.mort(); },
};
// PIÈGES VISIBLES : pics qui sortent du sol, lames qui balaient, jets pour les autres
const PICS = new THREE.InstancedMesh(new THREE.ConeGeometry(0.35, 7, 8), acier, 100), LAMES = new THREE.Group(), _p = new THREE.Object3D();
for (let i = 0; i < 3; i++) piece(LAMES, boite(14, 0.08, 0.5), acier, 0, i * 1.1 - 1.1, 0, i * 0.5 - 0.5);
PICS.frustumCulled = false; PICS.visible = false; scene.add(PICS, LAMES);
function pieger() {
  let p = G.piege;
  if (p && p.nom === "Gaz") { if (p.t < REGLAGES.gazNuage) p = null; else if (!p.siffle) { p.siffle = true; SON.f("gaz") || SON.degat(); FX.choc = 0.4; } } PICS.visible = !!p && p.nom === "Pics"; LAMES.visible = !!p && p.nom === "Lames";
  if (!p) return;
  if (PICS.visible) { for (let i = 0; i < 100; i++) { _p.position.set((i % 10) * 1.45 - 6.5, -3.6 + (p.t < 0.3 ? p.t / 0.22 : 1 + Math.exp(-(p.t - 0.3) * 9) * 0.3) * (6 + (i % 3) * 0.6), ((i / 10) | 0) * 1.45 - 6.5); _p.updateMatrix(); PICS.setMatrixAt(i, _p.matrix); } PICS.instanceMatrix.needsUpdate = true; }
  else if (LAMES.visible) { LAMES.position.set(G.J.x, REGLAGES.yeux, G.J.z + Math.cos(p.t * 4) * 6); LAMES.rotation.y = Math.sin(p.t * 9) * 0.5; LAMES.rotation.z = p.t * 7; }
  else { const [r, v, b] = JETS[p.nom]; for (let i = 0; i < 6; i++) { const x = Math.random() < 0.5 ? -7 : 7, z = G.J.z + Math.random() * 8 - 4;
    ECLATS.ajoute(x, REGLAGES.yeux - 1 + Math.random() * 2, z, -x * 0.9, 0, (G.J.z - z) * 0.6, 1.2, p.nom === "Gaz" ? 1.1 : 0.45, r, v, b, 0.8, p.nom === "Acide" ? 5 : 0, 0.2); } }
}
// ===== CUISSON : calculée une fois au chargement, gratuite pendant le jeu =====
// OMBRES : force des ombres cuites. 0 = aucune, 1 = conseillé, 1.4 = très contrasté
const OMBRES = 1;
// REFLETS : reflets de la salle sur le métal. 0 = mat, 0.7 = conseillé, 1.5 = chromé
const REFLETS = 0.7;
const toileDe = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
// 1. occlusion des parois : angles de la pièce, pourtour de la trappe, joints des dalles, ombre de l'échelle
function cuireParoi(echelle) {
  const T = 512, [c, x] = toileDe(T, T), im = x.createImageData(T, T), exp = Math.exp, abs = Math.abs;
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const X = ((i + 0.5) / T) * 15 - 7.5, Y = 7.5 - ((j + 0.5) / T) * 15;
    const bord = 7.5 - Math.max(abs(X), abs(Y)), trappe = Math.max(0, Math.max(abs(X), abs(Y)) - 1.5);
    const tx = (X + 7.5) % 3, ty = (Y + 7.5) % 3, joint = Math.min(tx, 3 - tx, ty, 3 - ty);
    let o = (1 - 0.82 * exp(-bord / 2.4)) * (1 - 0.5 * exp(-trappe / 0.3)) * (1 - 0.45 * exp(-joint / 0.07)) * (1 - 0.42 * Math.min(1, Math.hypot(tx - 1.5, ty - 1.5) / 1.8));
    if (echelle && Y < -1.5 && abs(X) < 1.3) o *= 1 - 0.4 * exp(-(((abs(X) - 0.8) / 0.14) ** 2)) - (abs(X) < 0.75 ? 0.25 * exp(-(((((Y + 7.3) % 0.6) - 0.3) / 0.09) ** 2)) : 0);
    const v = 255 * Math.max(0, 1 - (1 - o) * OMBRES), k = (j * T + i) * 4;
    im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.channel = 1; t.anisotropy = 8; return t;
}
{ const p = mur.attributes.position, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) / 15 + 0.5; u[i * 2 + 1] = p.getY(i) / 15 + 0.5; }
  mur.setAttribute("uv1", new THREE.BufferAttribute(u, 2)); }
paroi.aoMap = paroi2.aoMap = cuireParoi(true);
const plat = cuireParoi(false), paroiH = paroi.clone(), paroiH2 = paroi2.clone(); paroiH.aoMap = paroiH2.aoMap = plat;
for (const f of [2, 3]) { PORTES[f].parent.children[0].material = paroiH; VOISINE.children[f].children[0].material = paroiH2; }
// 2. ombres des renforts, du socle et des verrous peintes dans la texture des trappes
{ const [c, x] = toileDe(1024, 1024), m = 1024 / 3;
  x.drawImage(texTrappe.image, 0, 0, 1024, 1024); x.translate(512, 512);
  x.shadowColor = `rgba(0,0,0,${0.85 * OMBRES})`; x.shadowBlur = 28; x.shadowOffsetX = 2000; x.strokeStyle = x.fillStyle = "#000";
  x.translate(-2000, 0); x.lineWidth = 0.14 * m; x.beginPath();
  for (const k of [-1, 1]) { x.moveTo(-1.35 * m, -1.35 * m * k); x.lineTo(1.35 * m, 1.35 * m * k); }
  x.stroke(); x.lineWidth = 0.22 * m; x.strokeRect(-1.4 * m, -1.4 * m, 2.8 * m, 2.8 * m);
  x.beginPath(); x.arc(0, 0, 0.58 * m, 0, 6.3); x.fill();
  texTrappe.image = c; texTrappe.needsUpdate = true; volant.bumpMap = texTrappe; volant.bumpScale = 3; volant.emissive.setHex(0x151515); }
// 3. grain et rayures du métal
{ const [c, x] = toileDe(256, 256); x.fillStyle = "#999"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const g = 90 + ((i * 73) % 150); x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect((i * 97) % 256, (i * 57 + (i >> 3)) % 256, i % 40 ? 2 : 34, i % 40 ? 2 : 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  for (const m of [acier, sombre, tole]) { m.roughnessMap = m.bumpMap = t; m.bumpScale = 1.2; m.metalness = 0.75; m.roughness = 0.6; } }
// 4. reflets : la salle elle-même est photographiée en 360° puis renvoyée par le métal
{ const studio = new THREE.Scene(), blanc = new THREE.MeshBasicMaterial({ map: texDalle, aoMap: plat, side: THREE.DoubleSide });
  for (let f = 0; f < 6; f++) { const face = new THREE.Group(); placer(face, f); face.position.y -= DEMI; piece(face, mur, blanc); studio.add(face);
    face.lookAt(0, 0, 0); }
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studio, 0.02, 0.1, 60).texture; scene.environmentIntensity = REFLETS; pm.dispose(); }
// les ombres cuites assombrissent aussi la lumière directe et le rétroéclairage
for (const m of [paroi, paroi2, paroiH, paroiH2]) m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= texture2D(aoMap, vAoMapUv).r;\n#include <opaque_fragment>"); };
scene.fog = new THREE.FogExp2(0x000000, BRUME);
const torche = new THREE.SpotLight(0xfff2dc, 55, 30, 0.5, 0.8); scene.add(torche, torche.target);   // lampe frontale : 55 = conseillé, 0 = éteinte
// poussières : leur mouvement trahit la gravité de la salle [chute, montée initiale]
const POUSS = new Nuee(600, true), GRAV = { "": [0.03, 0], apesanteur: [0, 0.05], inversee: [-0.5, 0.3], lourde: [3, -0.6], miroir: [0.03, 0] };
let _bascule = 0;
function ambiance(dt, t, an) {
  const [g, vy] = GRAV[an], h = () => Math.random() - 0.5, P = camera.position;
  if (Math.random() < (an ? 0.8 : 0.3)) for (let i = 0; i < 1; i++) POUSS.ajoute(P.x + h() * 10, P.y + h() * 7, P.z + h() * 10,
    an === "apesanteur" ? Math.sin(t + i) * 0.4 : h() * 0.1, vy + h() * 0.08, an === "apesanteur" ? Math.cos(t + i) * 0.4 : h() * 0.1, 5, 0.018, 0.9, 0.85, 0.75, 0.35, g, 0.05);
  POUSS.tick(dt);
  _bascule += ((an === "inversee" ? 1 : 0) - _bascule) * amorti(2.5, dt);
  if (!G.grimpe) {
    P.y = lerp(P.y, 2 * DEMI - REGLAGES.yeux, _bascule); camera.rotation.z = Math.PI * _bascule;
    if (an === "apesanteur") { P.y += Math.sin(t * 0.9) * 0.6; camera.rotation.z = Math.sin(t * 0.5) * 0.08; }
    if (an === "lourde") P.y -= 1.2;
  }
  // gaz : le champ de vision s'élargit de façon exponentielle jusqu'à la mort (vertige)
  const gaz = G.piege && G.piege.nom === "Gaz", k = gaz ? (Math.exp(2.2 * Math.min(1, G.piege.t / REGLAGES.gazDuree)) - 1) / (Math.exp(2.2) - 1) : 0;
  const champ = REGLAGES.champ + k * (150 - REGLAGES.champ);
  if (camera.fov !== champ) { camera.fov = champ; camera.updateProjectionMatrix(); }
  if (gaz) camera.rotation.z = Math.sin(G.piege.t * 3) * 0.25 * k;
  scene.fog.density = BRUME + k * 0.08;
  torche.position.copy(P); torche.target.position.set(0, 0, -5).applyEuler(camera.rotation).add(P);
}
// FANTÔME : silhouette de poussières pâles qui gagne sa trappe ; brûlure là où il est mort
const SPECTRE = new Nuee(500, true);
const [tb, xb] = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; return [c, c.getContext("2d")]; })();
{ const d = xb.createRadialGradient(64, 64, 4, 64, 64, 62); d.addColorStop(0, "#000e"); d.addColorStop(0.55, "#2a0603cc"); d.addColorStop(1, "#0000"); xb.fillStyle = d; xb.fillRect(0, 0, 128, 128); }
const brulure = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tb), transparent: true, depthWrite: false }));
scene.add(brulure);
function spectre(dt) {
  const porte = G.trace >= 0 && VOISINE.visible && (G.porte === G.trace || (G.porte < 0 && G.echo && G.echo.f === G.trace));
  MOI.visible = brulure.visible = porte || G.corpsIci;
  if (porte) { const d = DIR[G.trace], r = DEMI + REGLAGES.paroi + 0.6; MOI.position.set(d[0] * r, d[1] ? DEMI + d[1] * r : DEMI - 1.45, d[2] * r); MOI.scale.setScalar(1.6); MOI.rotation.y = d[2] ? 1.57 : 0; }
  else if (G.corpsIci) { MOI.position.set(0, 0, 0); MOI.scale.setScalar(2.6); MOI.rotation.y = 0.6; }
  brulure.position.copy(MOI.position); brulure.position.y += 0.04; brulure.scale.setScalar(porte ? 0.8 : 1.6);
  const E = G.echo;
  if (E && E.t < 1.7) {
    const d = DIR[E.f], L = THREE.MathUtils.smoothstep, a = L(E.t, 0, 1.2), r = lerp(1.5, DEMI - 0.8, a), haut = L(E.t, 0.9, 1.7) * (d[1] < 0 ? -4 : d[1] > 0 ? 7 : 2.5);
    for (let i = 0; i < 14; i++) {
      const q = Math.random(), y = q * 6, l = y > 5.2 ? 0.35 : y > 3 ? 0.65 : 0.35;
      SPECTRE.ajoute(d[0] * r + (Math.random() - 0.5) * l * 2, y + haut, d[2] * r + (Math.random() - 0.5) * l * 2, 0, 0.3, 0, 0.3, 0.09, 0.35, 0.55, 0.8, 0.3, 0, 0);
    }
  }
  SPECTRE.tick(dt);
}
corps.scale.setScalar(2.5); corps2.scale.setScalar(2.5);          // les corps à l'échelle du personnage
// VOTRE corps : au seuil de la salle mortelle (vu par la trappe) ou au sol si vous y entrez
const MOI = corps.clone(true), peau = new THREE.MeshStandardMaterial({ color: 0x6d879c, emissive: 0x1c3044, roughness: 0.8 });
MOI.traverse((o) => { if (o.isMesh) o.material = o.material.map((m) => { const c = m.clone(); c.emissive.setHex(0x13233a); return c; }); }); scene.add(MOI);
// ===== SANG ET PIÈGES =====
const hz = () => Math.random() - 0.5;
// éclaboussure dessinée une fois, réutilisée pour toutes les taches
const texTache = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.fillStyle = "#fff";
  const rond = (X, Y, r) => { x.beginPath(); x.arc(X, Y, r, 0, 6.3); x.fill(); };
  for (let i = 0; i < 14; i++) rond(64 + hz() * 34, 64 + hz() * 34, 8 + Math.random() * 14);
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.3, d = 30 + Math.random() * 30; rond(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + Math.random() * 3.5); }
  return new THREE.CanvasTexture(c); })();
const sangMat = new THREE.MeshStandardMaterial({ color: 0x4a0203, roughness: 0.12, metalness: 0.35 });
const tacheMat = new THREE.MeshStandardMaterial({ color: 0x3a0102, alphaMap: texTache, transparent: true, depthWrite: false, roughness: 0.08, metalness: 0.4 });
const sol = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const GOUTTES = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), sangMat, 300), TACHES = new THREE.InstancedMesh(sol, tacheMat, 120);
const FLAQUE = new THREE.Mesh(sol, tacheMat), POINTES = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 1.8, 8), sangMat, 100);
const gouttes = [], _o = new THREE.Object3D(), _haut = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
for (const m of [GOUTTES, TACHES, POINTES]) { m.frustumCulled = false; m.count = 0; scene.add(m); }
FLAQUE.visible = false; scene.add(FLAQUE);
let _nt = 0;
function saigner(P, n) { for (let i = 0; i < n && gouttes.length < 300; i++) gouttes.push({ x: P.x + hz(), y: P.y - 1 + hz(), z: P.z + hz(), u: hz() * 9, v: Math.random() * 6, w: hz() * 9 }); }
function coulerSang(dt) {
  let n = 0;
  for (let i = gouttes.length - 1; i >= 0; i--) {
    const g = gouttes[i]; g.v -= 14 * dt; g.x += g.u * dt; g.y += g.v * dt; g.z += g.w * dt;
    if (g.y < 0.03) { _o.position.set(g.x, 0.02 + (_nt % 120) * 0.0001, g.z); _o.rotation.set(0, Math.random() * 6.3, 0); _o.scale.setScalar(0.2 + Math.random() * 0.8); _o.updateMatrix();
      TACHES.setMatrixAt(_nt % 120, _o.matrix); TACHES.count = Math.min(++_nt, 120); TACHES.instanceMatrix.needsUpdate = true; gouttes.splice(i, 1); }
  }
  for (const g of gouttes) { _v.set(g.u, g.v, g.w); const l = _v.length(); _o.position.set(g.x, g.y, g.z); _o.quaternion.setFromUnitVectors(_haut, _v.normalize()); _o.scale.set(1, 1 + l * 0.35, 1); _o.updateMatrix(); GOUTTES.setMatrixAt(n++, _o.matrix); }
  GOUTTES.count = n; GOUTTES.instanceMatrix.needsUpdate = true;
}
// fumée opaque, et nappe d'acide réfléchissante (Water.js de three.js)
const FUMEE = new Nuee(300, false);
const vagues = (() => { const n = 128, d = new Uint8Array(n * n * 4), k = 6.283 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.set([128 + 50 * Math.sin(k * (3 * x + 2 * y)), 128 + 50 * Math.cos(k * (2 * x - 5 * y)), 255, 255], (y * n + x) * 4);
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const ACIDE = new Water(new THREE.PlaneGeometry(15, 15), { textureWidth: 256, textureHeight: 256, waterNormals: vagues, waterColor: 0x0f2e02, sunColor: 0x2f4a12, distortionScale: 3 });
ACIDE.rotation.x = -Math.PI / 2; ACIDE.material.uniforms.size.value = 14; ACIDE.visible = false; scene.add(ACIDE);
const VOILES = { Pics: "120,0,0", Lames: "150,0,0", Flammes: "200,70,0", Acide: "60,130,0", Gaz: "70,100,20" };
function agonie(dt, t) {
  const p = G.piege, V = $("voile"), h = () => Math.random() - 0.5, P = camera.position;
  let force = 0;
  if (p) {
    const gaz = p.nom === "Gaz", depuis = gaz ? p.t - REGLAGES.gazNuage : p.t;
    const chute = THREE.MathUtils.smoothstep(depuis, gaz ? 0 : 1.1, gaz ? 0.7 : 2.3);   // on s'effondre
    P.y = lerp(P.y, 1.3, chute * chute); camera.rotation.z += 1.2 * chute; camera.rotation.x -= 0.25 * chute;
    force = Math.max(0, Math.min(1, depuis / 0.8));
    if ((p.nom === "Pics" && p.t > 0.3 && p.t < 0.65) || (p.nom === "Lames" && ((p.t > 0.75 && p.t < 0.95) || (p.t > 1.5 && p.t < 1.65)))) { CAM.secousse = 0.9; saigner(P, 12); }
    if (p.nom === "Pics") {
      if (p.t < 0.15) for (let i = 0; i < 20; i++) FUMEE.ajoute(P.x + hz() * 9, 0.2, P.z + hz() * 9, hz(), 1 + Math.random(), hz(), 1.2, 0.35, 0.12, 0.11, 0.1, 0.5, -0.2, 1);
      let n = 0; if (p.t > 0.35) for (let i = 0; i < 100; i++) { _o.position.set((i % 10) * 1.45 - 6.5, -3.6 + 6 + (i % 3) * 0.6 + 2.6, ((i / 10) | 0) * 1.45 - 6.5);
        if (Math.hypot(_o.position.x - P.x, _o.position.z - P.z) < 3.5) { _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); POINTES.setMatrixAt(n++, _o.matrix); } }
      POINTES.count = n; POINTES.instanceMatrix.needsUpdate = true; }
    if (p.nom === "Flammes") {
      for (let i = 0; i < 12; i++) { const coeur = i < 4; ECLATS.ajoute(P.x + hz() * (coeur ? 3 : 7), 0.3, P.z + hz() * (coeur ? 3 : 7), hz() * 1.5, 5 + Math.random() * 5, hz() * 1.5, 0.9, coeur ? 0.16 : 0.34, coeur ? 6 : 2.6, coeur ? 3 : 0.5, coeur ? 0.6 : 0.04, 0.6, -3, 0.5); }
      FUMEE.ajoute(P.x + hz() * 7, 5, P.z + hz() * 7, hz(), 2, hz(), 2, 0.7, 0.02, 0.015, 0.012, 0.55, -0.5, 0.4);
      lampe.color.setRGB(1, 0.3 + Math.random() * 0.35, 0.08); lampe.intensity = 160 + Math.random() * 200; CAM.secousse = 0.25; }
    if (p.nom === "Acide") {
      ACIDE.position.y = -0.1 + 0.6 * THREE.MathUtils.smoothstep(p.t, 0, 2.2); ACIDE.material.uniforms.time.value = t * 2;
      for (let i = 0; i < 3; i++) ECLATS.ajoute(P.x + hz() * 9, ACIDE.position.y, P.z + hz() * 9, 0, 1 + Math.random() * 2, 0, 0.5, 0.07, 0.8, 3, 0.2, 0.9, 3, 0);
      FUMEE.ajoute(P.x + hz() * 8, ACIDE.position.y + 0.2, P.z + hz() * 8, hz(), 1.5, hz(), 1.8, 0.4, 0.1, 0.2, 0.05, 0.35, -0.3, 0.5);
      camera.rotation.z += Math.sin(t * 7) * 0.05 * force; lampe.color.setRGB(0.4, 1, 0.2); }
    FLAQUE.visible = (p.nom === "Pics" || p.nom === "Lames") && p.t > 0.8;
    FLAQUE.position.set(P.x, 0.035, P.z); FLAQUE.scale.setScalar(1 + Math.max(0, p.t - 0.8) * 3);
  } else { gouttes.length = 0; TACHES.count = POINTES.count = _nt = 0; FLAQUE.visible = false; }
  ACIDE.visible = !!p && p.nom === "Acide"; if (!p || p.nom !== "Flammes") lampe.intensity = 140;
  coulerSang(dt); FUMEE.tick(dt);
  const fin = p ? THREE.MathUtils.smoothstep(p.t, (p.nom === "Gaz" ? REGLAGES.gazDuree : 2.8) - 0.5, p.nom === "Gaz" ? REGLAGES.gazDuree : 2.8) : 0;
  const entaille = p && p.nom === "Lames" && p.t > 0.8 ? "linear-gradient(28deg, #0000 47%, #8a0000dd 49%, #3000 52%), linear-gradient(-14deg, #0000 58%, #8a0000cc 59.5%, #0000 61%), " : "";
  const fond = force > 0 ? entaille + `radial-gradient(circle, rgba(${VOILES[p.nom]},${(force * (p.nom === "Acide" ? 0.08 : 0.25)).toFixed(2)}) 20%, rgba(${VOILES[p.nom]},${(force * (p.nom === "Acide" ? 0.5 : 0.85)).toFixed(2)}) 100%), rgba(0,0,0,${(fin * 0.8).toFixed(2)})` : "";
  if (V.dataset.f !== fond) V.style.background = V.dataset.f = fond;
}
let _marche = 0, _coeur = 0, _ouvre = 0;
function reagir() { while (EVT.length) REACTIONS[EVT.shift()](); }
function regard() {
  const s = 0.0022 * REGLAGES.souris;
  CAM.cap -= ENT.dx * s; CAM.tang = borne(CAM.tang - ENT.dy * s, -1.5, 1.5); ENT.dx = ENT.dy = 0;
  if (G.mode === "jeu" && !G.grimpe) viser(CAM.cap, CAM.tang);
}
function dessiner(a, dt, t) {
  const s = ici(), loi = loiApres(G.tic), c = TEINTES[s ? s.teinte : 0];
  paroi.color.setHex(c).lerp(_blanc, BLANC).multiplyScalar(ECLAT); lampe.color.setHex(c).lerp(_blanc, 0.6); paroiH.color.copy(paroi.color);
  for (const m of [paroi, paroiH]) m.emissive.copy(paroi.color).multiplyScalar(EMISSION);
  corps.visible = !!(s && s.cadavre);
  // la trappe prise par le fantôme est encore ouverte à votre arrivée, puis se referme
  const reste = G.porte < 0 && G.echo ? 1 - THREE.MathUtils.smoothstep(G.echo.t, 1.5, 3.2) : 0;
  const o = reste > 0 ? G.echo.f : G.porte, ouv = reste > 0 ? reste : G.porte >= 0 ? G.ouv : 0, glisse = THREE.MathUtils.smoothstep(ouv, 0.65, 1);
  for (let f = 0; f < 6; f++) {
    const ouverte = o === f, tour = ouverte ? THREE.MathUtils.smoothstep(ouv, 0, 0.65) : 0;
    VALVES[f].rotation.z = -tour * 12.566;                    // deux tours complets
    VALVES[f].scale.setScalar(G.vise === f && !ouverte ? 1.07 : 1);
    VERROUS[f].forEach((b, i) => { const a = i * Math.PI / 2, r = 0.62 + tour * 0.25; b.position.x = -Math.sin(a) * r; b.position.y = Math.cos(a) * r; });
    PORTES[f].position.set(ouverte ? glisse * 3 : 0, 0, ouverte && glisse > 0 ? 0.36 : 0);
  }
  VOISINE.visible = SAS.visible = o >= 0 && glisse > 0;
  if (VOISINE.visible) {
    const d = DIR[o], v = voisine(o), e = 2 * DEMI + LONG, tour = THREE.MathUtils.smoothstep(ouv, 0, 0.65);
    VOISINE.position.set(d[0] * e, d[1] * e, d[2] * e);
    placer(SAS, o);
    FACES_V.forEach((t, f) => {                               // la 2e trappe fait face au sas et s'ouvre en même temps
      const lie = f === (o ^ 1), g = lie ? glisse : 0;
      t.p.rotation.y = lie ? Math.PI : 0;
      const x = (q) => new THREE.Vector3(1, 0, 0).applyQuaternion(q), sens = Math.sign(x(PORTES[o].parent.quaternion).dot(x(t.p.parent.quaternion))) || 1;
      t.p.position.set(sens * g * 3, 0, g * 0.36);
      t.v.rotation.z = lie ? -tour * 12.566 : 0;
      t.verrous.forEach((b, i) => { const a = i * Math.PI / 2, r = 0.62 + (lie ? tour * 0.25 : 0); b.position.x = -Math.sin(a) * r; b.position.y = Math.cos(a) * r; });
    });
    paroi2.color.setHex(TEINTES[v.teinte]).lerp(_blanc, BLANC).multiplyScalar(ECLAT * 0.8); paroiH2.color.copy(paroi2.color);
    for (const m of [paroi2, paroiH2]) m.emissive.copy(paroi2.color).multiplyScalar(EMISSION); corps2.visible = v.cadavre;
  }
  ECLATS.tick(dt); FX.choc *= Math.exp(-dt * 2); FX.fondu = Math.min(1, FX.fondu + dt * 2); CAM.secousse *= Math.exp(-dt * 4);
  const q = CAM.secousse * 0.08 * REGLAGES.secousses;
  camera.position.set(lerp(G.J.px, G.J.x, a) + Math.sin(t * 71) * q, REGLAGES.yeux + Math.sin(t * 83) * q, lerp(G.J.pz, G.J.z, a));
  camera.rotation.set(CAM.tang, CAM.cap, 0, "YXZ");
  // PAS : balancement de tête (0.09 m) et bruit à chaque foulée de 2,6 m
  if (G.mode === "jeu" && !G.grimpe && !G.piege) {
    const v = Math.hypot(G.J.vx, G.J.vz), avant = Math.floor(_marche / 2.6); _marche += v * dt;
    camera.position.y += Math.sin((_marche / 2.6) * 6.283) * 0.09 * Math.min(1, v / 4) * REGLAGES.secousses;
    if (Math.floor(_marche / 2.6) !== avant) SON.f("pas");
    if (G.porte >= 0 && G.ouv >= 1 && (_coeur -= dt) < 0) { _coeur = 0.95; SON.f("coeur"); }      // tension devant une trappe ouverte
  }
  const ouvre = G.porte >= 0 ? G.ouv : 0; if (ouvre >= 0.65 && _ouvre < 0.65) SON.f("trappe"); _ouvre = ouvre;
  if (G.mode === "titre") CAM.cap += dt * 0.06;                                                    // écran-titre : la salle tourne lentement
  if (G.grimpe) {                                           // approche, montée avec tête qui balance, passage
    const g = G.grimpe, d = DIR[G.monte], L = THREE.MathUtils.smoothstep, P = camera.position;
    const a1 = L(g, 0, 0.25), a2 = L(g, 0.2, 0.65), a3 = L(g, 0.65, 1), mur = d[1] ? 0 : DEMI - 1;
    P.x = lerp(lerp(P.x, d[0] * mur, a1), d[0] * (DEMI + LONG + 0.5), a3); P.z = lerp(lerp(P.z, d[2] * mur, a1), d[2] * (DEMI + LONG + 0.5), a3);
    P.y = lerp(REGLAGES.yeux, DEMI + d[1] * (DEMI - 1), a2); if (d[1]) P.y = lerp(P.y, DEMI + d[1] * (DEMI + LONG + 0.5), a3);
    const h = Math.sin(a2 * Math.PI) * REGLAGES.secousses;
    P.y += Math.abs(Math.sin(g * 28)) * 0.22 * h; camera.rotation.z = Math.sin(g * 28) * 0.04 * h;
  }
  ambiance(dt, t, s ? s.anomalie : "");
  spectre(dt);
  pieger();
  agonie(dt, t);
}
const _blanc = new THREE.Color(0xffffff);
