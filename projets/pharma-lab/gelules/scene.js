/* TP 4 — gélules : la paillasse du préparatoire (balance, mortier, tamis) avec un gélulier manuel de 100 trous
   construit sur le modèle courant (type LGA / Feton) : socle métallique, plaque des corps à 10 × 10 trous,
   levier à came à l'avant qui fait descendre les corps à ras de la plaque, vis papillon, couvercle à charnière
   (plaque des têtes + capot en plexiglas, deux poignées), règle (raclette) et tasseur à 10 picots.
   Toutes les interactions (pinceau de chargement, règle, tasseur, pilon en 8) sont ici ; la logique est dans app.js. */
import { THREE } from '../chimio/scene3d.js';
import { creerPaillasse } from '../magistrales/paillasse.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function etiquette(nom, sous, bord) {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 160; const g = cv.getContext('2d');
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 320, 160); g.fillStyle = bord; g.fillRect(0, 0, 320, 22); g.fillRect(0, 138, 320, 22);
  g.fillStyle = '#1d1b18'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let f = 38; do { g.font = `bold ${f}px "IBM Plex Sans", Arial, sans-serif`; f -= 2; } while (g.measureText(nom).width > 296 && f > 14);
  if (g.measureText(nom).width > 296) { const m = nom.split(' '); const a = m.slice(0, Math.ceil(m.length / 2)).join(' '), b = m.slice(Math.ceil(m.length / 2)).join(' '); g.fillText(a, 160, 56); g.fillText(b, 160, 88); }
  else g.fillText(nom, 160, 68);
  g.font = '20px "IBM Plex Sans", Arial, sans-serif'; g.fillStyle = '#5b5449'; g.fillText(sous, 160, 118);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function graduations(cap, h) {      // texture d'éprouvette : traits tous les 0,2 mL (10 mL) ou 0,5 mL (25 mL)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; const g = cv.getContext('2d'); g.clearRect(0, 0, 256, 1024);
  const pas = cap <= 10 ? 0.2 : 0.5, n = Math.round(cap / pas), y0 = 1000, y1 = 40;
  g.strokeStyle = '#1b2a33'; g.fillStyle = '#1b2a33'; g.font = 'bold 34px Arial'; g.textBaseline = 'middle';
  for (let i = 0; i <= n; i++) { const y = y0 - (y1 - y0) * -i / n; const v = i * pas; const grand = Math.abs(v - Math.round(v)) < 1e-6; const moyen = !grand && Math.abs(v * 2 - Math.round(v * 2)) < 1e-6;
    g.lineWidth = grand ? 5 : 3; g.beginPath(); g.moveTo(20, y); g.lineTo(grand ? 120 : moyen ? 90 : 64, y); g.stroke();
    if (grand && (cap <= 10 || Math.round(v) % 5 === 0)) g.fillText(String(Math.round(v)), 132, y); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function creerGelules(R) {
  const P = await creerPaillasse(R); const { scene, camera, controls } = P.vue; const H = P.H, O = P.objets;
  for (const k of ['gelulier', 'flacon', 'support', 'burette', 'becherB', 'tubeG', 'entonnoir', 'agit', 'barreau', 'solution', 'phm', 'centri', 'bandelette', 'pate', 'pipette']) if (O[k]) O[k].visible = false;
  const el = R.renderer.domElement;
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const viser = (e) => { const r = el.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); return ray; };
  const surPlan = (e, y) => { const p = V3(0, 0, 0); return viser(e).ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), -y), p) ? p : null; };
  /* glissé générique : down(e) → true pour prendre la main (désactive l'orbite) */
  function glisser({ down, move, up }) {
    let actif = false;
    const d = (e) => { if (down(e) === false) return; actif = true; controls.enabled = false; try { el.setPointerCapture(e.pointerId); } catch (_) {} };
    const m = (e) => { if (actif) move && move(e); };
    const u = (e) => { if (!actif) return; actif = false; controls.enabled = true; up && up(e); };
    el.addEventListener('pointerdown', d); el.addEventListener('pointermove', m); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);
    return () => { el.removeEventListener('pointerdown', d); el.removeEventListener('pointermove', m); el.removeEventListener('pointerup', u); el.removeEventListener('pointercancel', u); controls.enabled = true; };
  }
  const touche = (e, objets) => { const h = viser(e).intersectObjects(objets, true)[0]; if (!h) return null; let o = h.object; while (o && !objets.includes(o)) o = o.parent; return o; };

  /* ---------- matériaux ---------- */
  const alu = new THREE.MeshStandardMaterial({ color: 0xbfc4c8, metalness: 0.75, roughness: 0.32 });
  const inox = new THREE.MeshStandardMaterial({ color: 0xd9dde0, metalness: 0.9, roughness: 0.2 });
  const blancP = new THREE.MeshStandardMaterial({ color: 0xc3ccd4, roughness: 0.5 });
  const plexi = new THREE.MeshPhysicalMaterial({ color: 0xeef6fa, roughness: 0.04, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: 0.5 });
  const verre = new THREE.MeshPhysicalMaterial({ color: 0xeaf4f8, roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 });
  const poudreM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });

  /* ---------- gélules n° 4 (corps et tête), en mètres ---------- */
  const RB = 0.00252, LB = 0.0122, RC = 0.00266, LC = 0.0072, RECOUV = 0.0051;
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const profilCorps = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; profilCorps.push([Math.max(0.0001, RB * Math.cos(a)), RB + RB * Math.sin(a)]); } profilCorps.push([RB, LB]);
  const profilTete = [[RC, 0], [RC, LC - RC]]; for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; profilTete.push([Math.max(0.0001, RC * Math.cos(a)), LC - RC + RC * Math.sin(a)]); }
  const geoCorps = lathe(profilCorps), geoTete = lathe(profilTete);
  const matCorps = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, side: THREE.DoubleSide });
  const matTete = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, side: THREE.DoubleSide });

  /* ---------- gélulier ---------- */
  const GX = 0.42, GZ = 0.04, PAS = 0.0125, PZ = -0.012, PT = 0.030, TP = 0.014, HZ = PZ - 0.078;
  const G = new THREE.Group(); G.position.set(GX, H, GZ); scene.add(G);
  const socle = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.016, 0.23), alu); socle.position.y = 0.008; G.add(socle);
  const trou = (i) => (i - 4.5) * PAS;
  const plaqueTrouee = (ep, r) => {
    const s = new THREE.Shape(); s.moveTo(-0.075, -0.075); s.lineTo(0.075, -0.075); s.lineTo(0.075, 0.075); s.lineTo(-0.075, 0.075); s.lineTo(-0.075, -0.075);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const h = new THREE.Path(); h.absarc(trou(i), -trou(j), r, 0, Math.PI * 2, true); s.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(s, { depth: ep, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g;
  };
  const plaque = new THREE.Mesh(plaqueTrouee(TP, 0.0028), blancP); plaque.position.set(0, PT - TP, PZ); G.add(plaque);
  const fond = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.002, 0.15), new THREE.MeshStandardMaterial({ color: 0x8b9298, roughness: 0.6 })); fond.position.set(0, PT - TP - 0.001 + 0.0005, PZ); G.add(fond);
  // levier à came (avant) et vis papillon
  const levier = new THREE.Group(); levier.position.set(0, 0.012, 0.117); G.add(levier);
  { const axe = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 12), inox); axe.rotation.z = Math.PI / 2; levier.add(axe);
    const bras = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.005, 0.045), inox); bras.position.set(0, 0, 0.022); levier.add(bras);
    const bout = new THREE.Mesh(new THREE.SphereGeometry(0.007, 16, 10), noir); bout.position.set(0, 0, 0.046); levier.add(bout); }
  for (const sx of [-1, 1]) { const v = new THREE.Group(); v.position.set(sx * 0.078, 0.016, 0.092); G.add(v);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), inox); t.position.y = 0.006; v.add(t);
    const ail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, 0.0025), inox); ail.position.y = 0.013; v.add(ail); }
  // charnière arrière et couvercle (plaque des têtes + plexiglas + poignées)
  for (const sx of [-0.05, 0.05]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 12), inox); c.rotation.z = Math.PI / 2; c.position.set(sx, PT, HZ); G.add(c); }
  const couv = new THREE.Group(); couv.position.set(0, PT, HZ); G.add(couv);
  const couvIn = new THREE.Group(); couv.add(couvIn);               // translation verticale quand on presse
  const YT = 0.0065, ZL = PZ - HZ;                                    // bas des têtes ; centre de la plaque dans le repère du couvercle
  const plaqueT = new THREE.Mesh(plaqueTrouee(0.0068, 0.00295), blancP); plaqueT.position.set(0, YT, ZL); couvIn.add(plaqueT);
  const capot = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.006, 0.152), plexi); capot.position.set(0, YT + 0.0068 + 0.003, ZL); couvIn.add(capot);
  for (const sx of [-0.062, 0.062]) { const y0 = YT + 0.0068 + 0.006;
    for (const dz of [-0.045, 0.045]) { const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.014, 8), inox); pied.position.set(sx, y0 + 0.007, ZL + dz); couvIn.add(pied); }
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.098, 10), inox); tige.rotation.x = Math.PI / 2; tige.position.set(sx, y0 + 0.014, ZL); couvIn.add(tige); }
  const OUVERT = -1.95; couv.rotation.x = OUVERT;

  /* corps, têtes, remplissage : instanciés, un par trou (index = j*10 + i ; j = rangée d'arrière en avant) */
  const corps = new THREE.InstancedMesh(geoCorps, matCorps, 100), tetes = new THREE.InstancedMesh(geoTete, matTete, 100);
  const rempl = new THREE.InstancedMesh(new THREE.CylinderGeometry(RB * 0.9, RB * 0.9, 1, 10).translate(0, 0.5, 0), poudreM, 100);
  const tetesF = new THREE.InstancedMesh(geoTete, matTete, 100);    // têtes posées sur les corps une fois fermées
  G.add(corps); G.add(rempl); G.add(tetesF); couvIn.add(tetes); for (const m of [corps, tetes, rempl, tetesF]) { m.count = 100; m.frustumCulled = false; }
  const etat = { charge: new Array(100).fill(false), f: new Array(100).fill(0), haut: 0.006, fermees: false, tetes: new Array(100).fill(false) };
  const m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), qBas = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), Math.PI);
  function majGelules() {
    for (let k = 0; k < 100; k++) {
      const i = k % 10, j = Math.floor(k / 10), x = trou(i), z = PZ + trou(j), yb = PT + etat.haut - LB;
      if (etat.charge[k]) { corps.setMatrixAt(k, m4.makeTranslation(x, yb, z)); const f = Math.min(1, etat.f[k]);
        rempl.setMatrixAt(k, f > 0.01 ? m4.compose(V3(x, yb + 0.0008, z), new THREE.Quaternion(), V3(1, (LB - 0.0012) * f, 1)) : zero); }
      else { corps.setMatrixAt(k, zero); rempl.setMatrixAt(k, zero); }
      // tête dans le couvercle : ouverture vers le bas quand il est fermé
      tetes.setMatrixAt(k, etat.tetes[k] && !etat.fermees ? m4.compose(V3(x, YT + LC, ZL + trou(j)), qBas, V3(1, 1, 1)) : zero);
      tetesF.setMatrixAt(k, etat.tetes[k] && etat.fermees ? m4.compose(V3(x, PT + etat.haut - RECOUV + LC, z), qBas, V3(1, 1, 1)) : zero);
    }
    for (const m of [corps, tetes, rempl, tetesF]) m.instanceMatrix.needsUpdate = true;
  }
  majGelules();

  /* poudre sur la plaque : tas au centre de la zone chargée + nappe étalée */
  const tasG = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), poudreM); tasG.visible = false; G.add(tasG);
  const nappe = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), poudreM); nappe.visible = false; G.add(nappe);
  function zoneChargee() { let i0 = 9, i1 = 0, j0 = 9, j1 = 0, n = 0; etat.charge.forEach((c, k) => { if (c) { n++; i0 = Math.min(i0, k % 10); i1 = Math.max(i1, k % 10); j0 = Math.min(j0, Math.floor(k / 10)); j1 = Math.max(j1, Math.floor(k / 10)); } }); return n ? { i0, i1, j0, j1 } : null; }
  function poudrePlaque(tas, etale) {     // tas, etale : volumes (mL)
    const zc = zoneChargee() || { i0: 0, i1: 9, j0: 0, j1: 9 }; const cx = (trou(zc.i0) + trou(zc.i1)) / 2, cz = PZ + (trou(zc.j0) + trou(zc.j1)) / 2;
    tasG.visible = tas > 0.02; if (tasG.visible) { const s = Math.cbrt(tas / 6); tasG.scale.set(s * 1.1, s * 0.7, s * 1.1); tasG.position.set(cx, PT, cz); }
    nappe.visible = etale > 0.02; if (nappe.visible) { const w = (zc.i1 - zc.i0 + 1) * PAS + 0.006, d = (zc.j1 - zc.j0 + 1) * PAS + 0.006; const h = Math.min(0.004, etale * 1e-6 / (w * d) + 0.0003); nappe.scale.set(w, h, d); nappe.position.set(cx, PT + h / 2, cz); }
  }

  /* règle (raclette) et tasseur à 10 picots */
  const regle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.036, 0.0025), new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.25, transparent: true, opacity: 0.85 }));
  const regleRepos = () => { regle.position.set(GX + 0.145, H + 0.0013, GZ - 0.02); regle.rotation.set(-Math.PI / 2, 0, Math.PI / 2); }; regleRepos(); scene.add(regle);
  const tasseur = new THREE.Group(); { const barre = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.012, 0.014), new THREE.MeshStandardMaterial({ color: 0x2f6f5e, roughness: 0.4 })); barre.position.y = 0.02; tasseur.add(barre);
    const poig = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.03, 10), noir); poig.position.y = 0.04; tasseur.add(poig);
    for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0019, 0.0019, 0.014, 8), inox); p.position.set(trou(i), 0.007, 0); tasseur.add(p); } }
  const tasseurRepos = () => { tasseur.position.set(GX + 0.145, H, GZ + 0.07); tasseur.rotation.set(0, Math.PI / 2, 0); }; tasseurRepos(); scene.add(tasseur);
  // boîte de gélules vides et feuille de papier (récupération, dépoussiérage)
  const boite = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.06), new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.6 })); b.position.y = 0.025; boite.add(b);
    const et = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.042), new THREE.MeshStandardMaterial({ map: etiquette('Gélules vides n° 4', 'gélatine · 1000 unités', '#3d6fb6') })); et.position.set(0, 0.025, 0.0305); boite.add(et); }
  boite.position.set(GX - 0.16, H, GZ - 0.06); scene.add(boite);
  const papier = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.0008, 0.11), new THREE.MeshStandardMaterial({ color: 0xfbfaf4, roughness: 0.9 })); papier.position.set(GX + 0.2, H + 0.0004, GZ + 0.13); scene.add(papier);
  const pileC = new THREE.InstancedMesh(geoCorps, matCorps, 100), pileT = new THREE.InstancedMesh(geoTete, matTete, 100); for (const m of [pileC, pileT]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
  const pile = []; for (let k = 0; k < 100; k++) pile.push([(Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.08, Math.random() * Math.PI * 2]);
  function tas(n, t = 0) {     // gélules fermées couchées sur le papier
    for (const m of [pileC, pileT]) m.count = n;
    for (let k = 0; k < n; k++) { const [x, z, a] = pile[k]; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, a + t * (k % 2 ? 1 : -1), 0, 'YXZ'));
      const c = V3(papier.position.x + x, H + 0.0008 + RB, papier.position.z + z), ax = V3(0, 1, 0).applyQuaternion(q);
      pileC.setMatrixAt(k, m4.compose(c.clone().addScaledVector(ax, -LB / 2), q, V3(1, 1, 1)));
      pileT.setMatrixAt(k, m4.compose(c.clone().addScaledVector(ax, -LB / 2 + LB - RECOUV + LC), q.clone().multiply(qBas), V3(1, 1, 1))); }
    pileC.instanceMatrix.needsUpdate = true; pileT.instanceMatrix.needsUpdate = true;
  }

  /* ---------- pots de matières premières ---------- */
  const pots = {}; const potsRang = [];
  function produits(liste) {
    for (const id in pots) { scene.remove(pots[id]); delete pots[id]; } potsRang.length = 0;
    liste.forEach(([id, p], n) => {
      const g = new THREE.Group(); g.userData.id = id;
      const corpsP = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.07, 28), new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.45 })); corpsP.position.y = 0.035; g.add(corpsP);
      const bouchon = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.016, 28), new THREE.MeshStandardMaterial({ color: 0x2e3a44, roughness: 0.5 })); bouchon.position.y = 0.078; g.add(bouchon);
      const et = new THREE.Mesh(new THREE.CylinderGeometry(0.0275, 0.0275, 0.04, 28, 1, true, -1.1, 2.2), new THREE.MeshStandardMaterial({ map: etiquette(p.nom, p.sous, p.bord), roughness: 0.6 })); et.position.y = 0.034; g.add(et);
      g.position.set(-0.36 + n * 0.075, H, -0.2); g.userData.repos = g.position.clone(); scene.add(g); pots[id] = g; potsRang.push(g);
    });
  }
  const placesBalance = [V3(-0.33, H, 0.13), V3(-0.26, H, 0.17)];
  async function potVers(id, k) { const g = pots[id]; if (!g) return; if (k === -1) { await R.tween(0.6, (e) => { g.position.y = H + Math.sin(e * Math.PI) * 0.03; g.rotation.z = Math.sin(e * Math.PI * 3) * 0.12; }); return; } const a = g.position.clone(), b = k == null ? g.userData.repos : placesBalance[k];
    await R.tween(0.7, (e) => { g.position.lerpVectors(a, b, e); g.position.y = H + Math.sin(e * Math.PI) * 0.06; }); }

  /* ---------- spatule (prise de poudre) ---------- */
  const spatule = new THREE.Group(); { const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0018, 0.1), inox); m.position.z = -0.05; spatule.add(m); const l = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0012, 0.026), inox); l.position.z = -0.11; spatule.add(l); }
  spatule.visible = false; scene.add(spatule); let spatuleT = -1, spatuleDe = null;
  const platB = (() => { const b = new THREE.Box3().setFromObject(O.balance); return V3((b.min.x + b.max.x) / 2, b.max.y + 0.02, (b.min.z + b.max.z) / 2 - 0.03); })();

  /* ---------- éprouvette graduée ---------- */
  const EX = 0.12, EZ = 0.15; let epr = null;
  function eprouvette(cap) {
    if (epr) scene.remove(epr.g); if (!cap) { epr = null; return; }
    const hG = cap <= 10 ? 0.075 : 0.1, r = Math.sqrt(cap * 1e-6 / (Math.PI * hG)), y0 = 0.012, g = new THREE.Group();
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.6, r * 2.8, 0.006, 6), verre); pied.position.y = 0.003; g.add(pied);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, hG + 0.02, 24, 1, true), verre); tube.position.y = y0 + (hG + 0.02) / 2; g.add(tube);
    const fondT = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, y0 - 0.006, 24), verre); fondT.position.y = 0.006 + (y0 - 0.006) / 2; g.add(fondT);
    const grad = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.13, r * 1.13, hG * 1000 / 960, 32, 1, true, -0.9, 1.8), new THREE.MeshBasicMaterial({ map: graduations(cap, hG), transparent: true, alphaTest: 0.3, depthWrite: false }));
    grad.position.y = y0 + hG / 2 + hG * (1000 / 960 - 1) / 2 - hG * 0.0; g.add(grad);
    const colPA = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 20).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xefe2a8, roughness: 0.95 }));
    const colE = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 20).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }));
    for (const c of [colPA, colE]) { c.position.y = y0; c.visible = false; g.add(c); }
    g.position.set(EX, H, EZ); scene.add(g); epr = { g, cap, hG, r, y0, colPA, colE };
  }
  function niveau(vPA, vE, couleurPA = '#efe2a8') {
    if (!epr) return; const k = epr.hG / epr.cap; // m par mL
    epr.colPA.visible = vPA > 0.005; epr.colPA.scale.y = Math.max(1e-4, vPA * k); epr.colPA.material.color.setStyle(couleurPA);
    epr.colE.visible = vE > 0.005; epr.colE.scale.y = Math.max(1e-4, vE * k); epr.colE.position.y = epr.y0 + vPA * k;
  }
  async function eprouvetteVersMortier() {
    if (!epr) return; const g = epr.g, a = g.position.clone(), MC = P.centreMortier(), b = V3(MC.x + 0.07, H + 0.1, MC.z);
    await R.tween(0.8, (e) => { g.position.lerpVectors(a, b, e); g.rotation.z = e * 1.9; });
    await R.attendre(0.4); niveau(0, 0); await R.tween(0.8, (e) => { g.position.lerpVectors(b, a, e); g.rotation.z = (1 - e) * 1.9; });
  }
  async function tapoter() { if (!epr) return; const y = epr.g.position.y; for (let i = 0; i < 3; i++) await R.tween(0.16, (e) => { epr.g.position.y = y + Math.sin(e * Math.PI) * 0.012; }); }

  /* ---------- pilon guidé (mouvement en 8) ---------- */
  const MC = P.centreMortier(); const RM = 0.03;
  const pilonXY = (dx, dz) => { const l = Math.hypot(dx, dz); if (l > RM) { dx *= RM / l; dz *= RM / l; } O.pilon.position.set(MC.x + dx, H + 0.085, MC.z + dz); O.pilon.rotation.set(dz / RM * 0.42, 0, -dx / RM * 0.42); };
  /* détecte des 8 couchés : chaque lobe doit tourner (≈ un tour) et on doit repasser par le centre ;
     un 8 = un lobe à gauche et un lobe à droite tournés en sens contraires. cb({ type: 'infini'|'boucle'|'rond' }) */
  function huit(cb) {
    let side = 0, acc = 0, angPrec = null, entree = true, bande = false, dernier = null;
    const lobe = (s, viaCentre) => { if (Math.abs(acc) >= 1.25 * Math.PI && viaCentre) { const sens = Math.sign(acc);
        if (dernier && dernier.side !== s && dernier.sens !== sens) { dernier = null; cb({ type: 'infini' }); } else { dernier = { side: s, sens }; cb({ type: 'boucle' }); } }
      else if (Math.abs(acc) >= 0.9 * Math.PI && !viaCentre) { dernier = null; cb({ type: 'rond' }); } };
    const pos = (e) => { const p = surPlan(e, MC.y); return p ? [p.x - MC.x, p.z - MC.z] : null; };
    let lisse = [0, 0];
    const off = glisser({
      down: (e) => { const p = pos(e); if (!p || Math.hypot(p[0], p[1]) > RM * 2.2) return false; lisse = p; side = 0; acc = 0; angPrec = null; entree = true; bande = false; },
      move: (e) => { const p = pos(e); if (!p) return; lisse = [lisse[0] * 0.5 + p[0] * 0.5, lisse[1] * 0.5 + p[1] * 0.5]; pilonXY(lisse[0], lisse[1]);
        const u = p[0] / RM, w = p[1] / RM, s = u < -0.12 ? -1 : u > 0.12 ? 1 : 0;
        if (s === 0) { if (Math.abs(w) < 0.6) bande = true; return; }
        if (s !== side) { const sortie = bande || Math.abs(w) < 0.6; if (side !== 0) lobe(side, entree && sortie); entree = side === 0 ? true : sortie; side = s; acc = 0; angPrec = null; bande = false; }
        else if (bande) { bande = false; }    // retour du centre dans le même lobe : on continue ce lobe
        const a = Math.atan2(w, u - s * 0.35); if (angPrec != null) { let d = a - angPrec; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; acc += d; } angPrec = a; },
      up: () => {},
    });
    return () => { off(); P.pilonRepos(); };
  }

  /* ---------- gélulier : interactions ---------- */
  const local = (p) => [p.x - GX, p.z - GZ - PZ];
  const trouSous = (e) => { const p = surPlan(e, H + PT); if (!p) return -1; const [x, z] = local(p); const i = Math.round(x / PAS + 4.5), j = Math.round(z / PAS + 4.5);
    if (i < 0 || i > 9 || j < 0 || j > 9 || Math.hypot(x - trou(i), z - trou(j)) > PAS * 0.48) return -1; return j * 10 + i; };
  function pinceau(cb) {      // glisser sur la plaque : cb(k) pour chaque trou survolé
    let vus = new Set();
    return glisser({ down: (e) => { const k = trouSous(e); if (k < 0) { const p = surPlan(e, H + PT); if (!p) return false; const [x, z] = local(p); if (Math.abs(x) > 0.08 || Math.abs(z) > 0.08) return false; } vus = new Set(); if (k >= 0) { vus.add(k); cb(k); } },
      move: (e) => { const k = trouSous(e); if (k >= 0 && !vus.has(k)) { vus.add(k); cb(k); } } });
  }
  function rangee(cb) {       // clic sur une rangée de la plaque : cb(j)
    return glisser({ down: (e) => { const p = surPlan(e, H + PT); if (!p) return false; const [x, z] = local(p); if (Math.abs(x) > 0.075 || Math.abs(z) > 0.075) return false; cb(Math.max(0, Math.min(9, Math.round(z / PAS + 4.5)))); } });
  }
  /* règle : on la passe à plat sur la plaque ; une « passe » = balayer toute la zone chargée dans un sens. cb('x'|'z') */
  function raclette(cb) {
    let d0 = null, axe = null, mn = 0, mx = 0;
    const zc = () => zoneChargee() || { i0: 0, i1: 9, j0: 0, j1: 9 };
    const placer = (x, z) => { if (axe === 'x') { regle.rotation.set(0, Math.PI / 2, -0.25); regle.position.set(GX + x, H + PT + 0.018, GZ + PZ + (trou(zc().j0) + trou(zc().j1)) / 2); }
      else { regle.rotation.set(-0.25, 0, 0); regle.position.set(GX + (trou(zc().i0) + trou(zc().i1)) / 2, H + PT + 0.018, GZ + PZ + z); } };
    return glisser({
      down: (e) => { const p = surPlan(e, H + PT); if (!p) return false; const [x, z] = local(p); if (Math.abs(x) > 0.1 || Math.abs(z) > 0.1) return false; d0 = [x, z]; axe = null; },
      move: (e) => { const p = surPlan(e, H + PT); if (!p) return; const [x, z] = local(p);
        if (!axe) { if (Math.hypot(x - d0[0], z - d0[1]) < 0.008) return; axe = Math.abs(x - d0[0]) > Math.abs(z - d0[1]) ? 'x' : 'z'; mn = mx = axe === 'x' ? d0[0] : d0[1]; }
        const v = axe === 'x' ? x : z; mn = Math.min(mn, v); mx = Math.max(mx, v); placer(Math.max(-0.085, Math.min(0.085, x)), Math.max(-0.085, Math.min(0.085, z)));
        const c = zc(), a0 = axe === 'x' ? trou(c.i0) : trou(c.j0), a1 = axe === 'x' ? trou(c.i1) : trou(c.j1);
        if (mn <= a0 - PAS * 0.3 && mx >= a1 + PAS * 0.3) { cb(axe); mn = mx = v; } },
      up: () => { regleRepos(); },
    });
  }
  async function tasser(j) {
    const z = GZ + PZ + trou(j), a = tasseur.position.clone(), r0 = tasseur.rotation.y, haut = V3(GX, H + PT + 0.03, z);
    await R.tween(0.35, (e) => { tasseur.position.lerpVectors(a, haut, e); tasseur.rotation.y = r0 * (1 - e); });
    await R.tween(0.18, (e) => { tasseur.position.y = H + PT + 0.03 - e * (0.03 + etat.haut - 0.004); });
    await R.tween(0.18, (e) => { tasseur.position.y = H + PT + 0.004 - etat.haut + e * (0.03 + etat.haut - 0.004); });
  }
  const tasseurRanger = async () => { const a = tasseur.position.clone(); await R.tween(0.3, (e) => { tasseur.position.lerpVectors(a, V3(GX + 0.145, H, GZ + 0.07), e); tasseur.rotation.y = e * Math.PI / 2; }); };
  async function couvercle(ferme) { const a = couv.rotation.x, b = ferme ? 0 : OUVERT; await R.tween(0.9, (e) => { couv.rotation.x = a + (b - a) * (1 - (1 - e) * (1 - e)); }); }
  async function presser(profondeur) {   // pré-fermeture (≈ 3 mm) puis verrouillage (recouvrement complet)
    const y0 = couvIn.position.y; await R.tween(0.4, (e) => { couvIn.position.y = y0 + (-profondeur - y0) * e; });
    if (profondeur >= 0.0054) { etat.fermees = true; majGelules(); }
  }
  async function levierPos(ras) { const a = levier.rotation.x, b = ras ? 0.85 : 0, h0 = etat.haut, h1 = ras ? 0 : 0.006;
    await R.tween(0.5, (e) => { levier.rotation.x = a + (b - a) * e; etat.haut = h0 + (h1 - h0) * e; majGelules(); }); }
  async function sortir(n) {             // relever le couvercle, retourner les gélules fermées sur le papier
    couvIn.position.y = 0; await couvercle(false);
    const y = G.position.y; await R.tween(0.5, (e) => { G.position.y = y + Math.sin(e * Math.PI) * 0.02; });
    etat.charge.fill(false); etat.tetes.fill(false); etat.f.fill(0); etat.fermees = false; majGelules();
    for (let k = 1; k <= n; k += Math.max(1, Math.round(n / 12))) { tas(k); await R.attendre(0.03); } tas(n);
  }
  async function depoussierer(n) { await R.tween(1.4, (e) => { tas(n, Math.sin(e * Math.PI * 4) * 0.4); papier.material.color.setStyle(e < 0.9 ? '#f3efe2' : '#fbfaf4'); }); tas(n); }
  async function versPilulier(n) { const pot = O.pot.position; for (let k = n; k >= 0; k -= Math.max(1, Math.round(n / 10))) { tas(k); await R.attendre(0.04); } tas(0);
    const y = O.pot.position.y; await R.tween(0.5, (e) => { O.pot.position.y = y + Math.sin(e * Math.PI) * 0.03; }); }

  /* boucle d'animation : spatule qui va du pot à la nacelle */
  { const t0 = P.vue.tick; P.vue.tick = (dt, t) => { t0 && t0(dt, t);
      if (spatuleT >= 0 && spatuleDe) { spatuleT += dt * 1.6; const e = (Math.sin(spatuleT * Math.PI) + 1) / 2; const a = spatuleDe.position.clone().add(V3(0, 0.1, 0.02)), b = platB.clone().add(V3(0, 0.04, 0.03));
        spatule.position.lerpVectors(a, b, e); spatule.position.y += Math.sin(e * Math.PI) * 0.04; spatule.rotation.set(0.25, 0.4, e > 0.85 ? (e - 0.85) * 3 : 0); } }; }

  Object.assign(P.VUES, {
    ensemble: [V3(0.08, H + 0.62, 1.12), V3(0.08, H + 0.05, -0.06)],
    produits: [V3(-0.21, H + 0.42, 0.6), V3(-0.21, H + 0.03, -0.18)],
    eprouvette: [V3(0.16, H + 0.2, 0.46), V3(0.1, H + 0.06, 0.13)],
    gelulier: [V3(GX + 0.03, H + 0.36, GZ + 0.5), V3(GX, H, GZ + 0.1)],
    plaque: [V3(GX, H + 0.27, GZ + 0.13), V3(GX, H + 0.02, GZ + PZ)],
    papier: [V3(GX + 0.2, H + 0.26, GZ + 0.42), V3(GX + 0.2, H + 0.01, GZ + 0.13)],
    pilulier: [V3(0.86, H + 0.3, 0.55), V3(0.86, H + 0.04, 0.12)],
  });
  O.pot.position.set(0.86, H, 0.12);

  return {
    vue: P.vue, H, P,
    regarder: (k) => P.regarder(k),
    ecran: P.ecran, plateau: P.plateau, grains: P.grains, tamis: P.tamis, secouer: P.secouer, cliquer: P.cliquer, pilonRepos: P.pilonRepos,
    produits, pots, potVers, touchePot: (cb) => glisser({ down: (e) => { const o = touche(e, potsRang); if (!o) return false; cb(o.userData.id); } }),
    spatule: (on, id) => { spatule.visible = !!on; spatuleT = on ? 0 : -1; spatuleDe = on ? pots[id] : null; },
    eprouvette, niveau, eprouvetteVersMortier, tapoter, huit,
    gelules: { matCorps, matTete, etat, majGelules, poudrePlaque, pinceau, rangee, raclette, tasser, tasseurRanger, couvercle, presser, levier: levierPos, sortir, depoussierer, versPilulier, tas, couv, plaque, levierObj: levier, G, RECOUV,
      couleurs: (cap, cor) => { matTete.color.setStyle(cap); matCorps.color.setStyle(cor); }, poudre: (c) => poudreM.color.setStyle(c),
      reinit: () => { etat.charge.fill(false); etat.tetes.fill(false); etat.f.fill(0); etat.fermees = false; etat.haut = 0.006; levier.rotation.x = 0; couv.rotation.x = OUVERT; couvIn.position.y = 0; tasG.visible = nappe.visible = false; tas(0); regleRepos(); tasseurRepos(); majGelules(); } },
  };
}
