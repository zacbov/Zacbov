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
scene.add(new THREE.AmbientLight(0xffffff, 0.25));
const lampe = new THREE.PointLight(0xffffff, 140, 40); lampe.position.y = DEMI; scene.add(lampe);
// textures : fichiers textures/dalle.jpg et trappe.jpg (carrés ; les remplacer puis reconstruire)
const charger = async (url) => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const [texDalle, texTrappe] = await Promise.all([charger(IMAGES.dalle), charger(IMAGES.trappe)]);
// Éclat des dalles : 0.4 = pénombre, 0.75 = conseillé, 1.2 = éblouissant
const ECLAT = 0.75;
// Part de blanc dans la couleur : 0 = teinte saturée (motif sombre), 0.2 = conseillé, 1 = tout blanc
const BLANC = 0.2;
const paroi = new THREE.MeshBasicMaterial({ map: texDalle });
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
  face.add(porte); scene.add(face); PORTES.push(porte); VALVES.push(v); VERROUS.push(verrous);
}
// SALLE VOISINE, visible par la trappe ouverte : mêmes dalles, un peu plus sombres
const paroi2 = paroi.clone(), VOISINE = new THREE.Group(); VOISINE.visible = false; scene.add(VOISINE);
for (let f = 0; f < 6; f++) {
  const face = new THREE.Group(); placer(face, f);
  piece(face, mur, paroi2);
  const t = trappe().p; face.add(t); VOISINE.add(face); FACES_V.push(t);
}
// sas entre les deux salles (0,4 m d'épaisseur)
const SAS = new THREE.Group(); scene.add(SAS);
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; piece(SAS, boite(3.1, 0.06, 0.4), sombre, -Math.sin(a) * 1.53, Math.cos(a) * 1.53, -0.2, a); }
// cadavre d'un prisonnier : trois volumes sombres au sol
const corps = new THREE.Group();
{ const m = new THREE.MeshStandardMaterial({ color: 0x2a1c18, roughness: 0.9 });
  for (const [g, x, z] of [[new THREE.BoxGeometry(0.5, 0.25, 1), 0, 0], [new THREE.SphereGeometry(0.17, 10, 8), 0.05, -0.7], [new THREE.BoxGeometry(0.4, 0.15, 0.9), 0.15, 0.9]]) {
    const o = new THREE.Mesh(g, m); o.position.set(x, 0.15, z); corps.add(o); }
  corps.position.set(3.5, 0, 3.5); corps.rotation.y = 0.7; scene.add(corps); }
const corps2 = corps.clone(); VOISINE.add(corps2);
const ECLATS = new Nuee(300, true);
const CAM = { cap: -1.57, tang: 0, secousse: 0, arret: 0 };
// couleur des particules par piège
const JETS = { Pics: [3, 3, 3.4], Flammes: [6, 2, 0.4], Acide: [1, 5, 0.6], Lames: [2, 3, 6], Gaz: [1.6, 2.2, 0.9] };
const jet = (f, nom, n) => { const d = DIR[f], [r, v, b] = JETS[nom]; for (let i = 0; i < n; i++) ECLATS.ajoute(d[0] * DEMI, DEMI + d[1] * DEMI, d[2] * DEMI,
  (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, 0.3 + Math.random() * 0.8, 0.15, r, v, b, 1, 2, 2); };
const REACTIONS = {
  porte() { SON.touche(); }, passe() { SON.tir(); FX.fondu = 0; }, bloque() { SON.degat(); annonce("Trappe condamnée : bord du complexe."); },
  calme() { SON.tir(); annonce("La botte tombe… silence."); },
  piege() { jet(G.porte, "Pics", 120); CAM.secousse = 0.8; SON.mort(); annonce("Des pics jaillissent : PIÈGE."); },
  mutation() { CAM.secousse = 1; SON.fin(); annonce("Les vérins sifflent. La loi a changé."); },
  attente() { SON.touche(); },
  mort() { const p = G.journal.at(-1); jet(p.f ^ 1, G.cause, 200); FX.choc = 1; SON.degat(); SON.fin(); }, sortie() { SON.mort(); },
};
function reagir() { while (EVT.length) REACTIONS[EVT.shift()](); }
function regard() {
  const s = 0.0022 * REGLAGES.souris;
  CAM.cap -= ENT.dx * s; CAM.tang = borne(CAM.tang - ENT.dy * s, -1.5, 1.5); ENT.dx = ENT.dy = 0;
  if (G.mode === "jeu") viser(CAM.cap, CAM.tang);
}
function dessiner(a, dt, t) {
  const s = ici(), loi = loiApres(G.tic), c = LOIS[loi].teinte;
  paroi.color.setHex(c).lerp(_blanc, BLANC).multiplyScalar(ECLAT); lampe.color.setHex(c).lerp(_blanc, 0.6);
  corps.visible = !!(s && s.cadavre);
  const o = G.porte, ouv = o >= 0 ? G.ouv : 0, glisse = THREE.MathUtils.smoothstep(ouv, 0.65, 1);
  for (let f = 0; f < 6; f++) {
    const ouverte = o === f, tour = ouverte ? THREE.MathUtils.smoothstep(ouv, 0, 0.65) : 0;
    VALVES[f].rotation.z = -tour * 12.566;                    // deux tours complets
    VALVES[f].scale.setScalar(G.vise === f && !ouverte ? 1.07 : 1);
    VERROUS[f].forEach((b, i) => { const a = i * Math.PI / 2, r = 0.62 + tour * 0.25; b.position.x = -Math.sin(a) * r; b.position.y = Math.cos(a) * r; });
    PORTES[f].position.set(ouverte ? glisse * 3 : 0, 0, ouverte && glisse > 0 ? 0.36 : 0);
  }
  VOISINE.visible = SAS.visible = o >= 0 && glisse > 0;
  if (VOISINE.visible) {
    const d = DIR[o], v = voisine(o);
    const e = 2 * DEMI + 0.4; VOISINE.position.set(d[0] * e, d[1] * e, d[2] * e);
    placer(SAS, o);
    FACES_V.forEach((t, f) => (t.visible = f !== (o ^ 1)));
    paroi2.color.copy(paroi.color).multiplyScalar(0.72); corps2.visible = v.cadavre;
  }
  ECLATS.tick(dt); FX.choc *= Math.exp(-dt * 2); FX.fondu = Math.min(1, FX.fondu + dt * 2); CAM.secousse *= Math.exp(-dt * 4);
  const q = CAM.secousse * 0.08 * REGLAGES.secousses;
  camera.position.set(lerp(G.J.px, G.J.x, a) + Math.sin(t * 71) * q, REGLAGES.yeux + Math.sin(t * 83) * q, lerp(G.J.pz, G.J.z, a));
  camera.rotation.set(CAM.tang, CAM.cap, 0, "YXZ");
}
const _blanc = new THREE.Color(0xffffff);
