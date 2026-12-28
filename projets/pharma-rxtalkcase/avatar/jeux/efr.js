/* EFR — explorations fonctionnelles respiratoires (TP Pharmacie 3A) : patient 3D debout, spiromètre (type MiniSpir, turbine), débitmètre
   de pointe Mini-Wright (curseur) et Mini-Wright Digital, pince-nez, ordinateur. Trois modes :
   - cvf : capacité vitale forcée, coaching, 3 essais acceptables (critères ATS/ERS : départ franc, pas de toux, expiration ≥ 6 s), VEMS, CVF,
     Tiffeneau, % théoriques, profil (normal, obstructif, restrictif) ; courbes volume-temps et débit-volume en direct ;
   - dep : débit expiratoire de pointe sur 3 appareils, meilleur des 3 essais, zones GINA (vert ≥ 80 %, orange 50-80 %, rouge < 50 %) ;
   - cv : capacité vitale lente, lecture VT, VRI, VRE sur le spirogramme, CV, FR, ventilation minute et alvéolaire.
   Valeurs théoriques : équations ECSC 1993 (Quanjer) ; valeurs mesurées simulées. */
import { cadre } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { desserte } from './instruments3d.js';

const fr = (x, d = 2) => Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const lire = (v) => parseFloat(String(v).replace(',', '.'));
export async function jouer(hote, o = {}) {
  const mode = o.mode || 'cvf', TITRES = { cvf: 'Spirométrie — capacité vitale forcée', dep: 'Débit expiratoire de pointe — 3 appareils', cv: 'Spirométrie — capacité vitale lente' };
  const ETAPES = { cvf: ['Patient et théoriques', 'Installation', 'Manœuvre forcée', '3 essais acceptables', 'Résultats et profil'], dep: ['Patient et théoriques', 'Mini-Wright à curseur', 'Mini-Wright Digital', 'Comparaison et zones'], cv: ['Installation', 'Respiration calme puis CV lente', 'Lecture du spirogramme', 'Calculs'] }[mode];
  const J = await cadre(hote, { titre: TITRES[mode], sous: 'EFR · Pharmacie 3A', troisD: true, etapes: ETAPES, sources: ['ATS/ERS 2019, standardisation de la spirométrie (critères d\'acceptabilité et de répétabilité)', 'Quanjer et al. 1993 (ECSC), équations de référence', 'GINA, zones du débit de pointe', 'Norme NF EN 13826 (débitmètres de pointe)', 'TP EFR Pharmacie 3A (fiche n° 1)'] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb }); P.pose('debout'); P.tenue('bras');
  const F = P.femme, il = F ? 'elle' : 'il', Il = F ? 'Elle' : 'Il', le = F ? 'la patiente' : 'le patient';
  const M = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...x });
  const mk = (geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = true; return m; };
  const r = Math.random;
  /* patient : âge, taille, profil */
  const age = o.age || Math.round(22 + r() * 40), T = (o.taille || (F ? 160 + r() * 14 : 170 + r() * 16)) / 100, prof = o.profil || ['normal', 'obstructif', 'restrictif'][Math.floor(r() * 3)];
  const th = F ? { vems: 3.95 * T - 0.025 * age - 2.6, cvf: 4.43 * T - 0.026 * age - 2.89, dep: (5.5 * T - 0.03 * age - 1.11) * 60 } : { vems: 4.3 * T - 0.029 * age - 2.49, cvf: 5.76 * T - 0.026 * age - 4.34, dep: (6.14 * T - 0.043 * age + 0.15) * 60 };
  const reel = { normal: { cvf: 1.0, tif: 0.82, k: 1.0, dep: 1.0 }, obstructif: { cvf: 0.9, tif: 0.56, k: 2.3, dep: 0.58 }, restrictif: { cvf: 0.64, tif: 0.86, k: 0.75, dep: 0.72 } }[prof];
  const CVF = th.cvf * reel.cvf * (0.97 + r() * 0.06), VEMS = CVF * reel.tif * (0.98 + r() * 0.04), DEP = th.dep * reel.dep * (0.95 + r() * 0.08);
  /* repères du visage */
  const hd = P.os('Head'); let bouche = null; for (let dy = 0.0; dy > -0.08 && !bouche; dy -= 0.004) { const s = P.surface(V3(hd.x, hd.y + dy, 1), V3(0, 0, -1)); if (s && s.point.z > hd.z + 0.08) bouche = s.point; }
  bouche = bouche || V3(hd.x, hd.y - 0.02, hd.z + 0.1); let nez = null; { const s = P.surface(V3(hd.x, bouche.y + 0.035, 1), V3(0, 0, -1)); nez = s ? s.point : bouche.clone().add(V3(0, 0.035, 0.01));
    /* vrai bout du nez = point le plus en avant au-dessus de la bouche (un seul rayon tombait à côté selon les visages : pince au coin de l'œil) */
    let m = null; for (let dy = 0.012; dy <= 0.06; dy += 0.003) for (let dx = -0.012; dx <= 0.0121; dx += 0.004) { const q = P.surface(V3(bouche.x + dx, bouche.y + dy, 1), V3(0, 0, -1)); if (q && (!m || q.point.z > m.z)) m = q.point.clone(); } if (m) nez = m; }
  /* matériel sur la desserte : ordinateur, spiromètre, débitmètres, pince-nez, embouts */
  const des = desserte(K, { x: 0.55, z: 0.45, y: 0.82, l: 0.5, p: 0.34, rot: -0.5 }), yD = des.userData.y;
  const pc = new THREE.Group(); pc.position.set(-0.08, yD, -0.06); des.add(pc); pc.add(mk(new THREE.BoxGeometry(0.3, 0.012, 0.2), M(0x2a2c30), [0, 0.006, 0]));
  const ecr = new THREE.Group(); ecr.position.set(0, 0.012, -0.1); ecr.rotation.x = -0.25; pc.add(ecr); ecr.add(mk(new THREE.BoxGeometry(0.3, 0.19, 0.008), M(0x1f2125), [0, 0.095, 0]));
  let courbe = { vt: [], dv: [], titre: 'Spirométrie', info: '' };
  const ecran = K.texte(0.28, 0.17, (g, W, H) => { g.fillStyle = '#0f1720'; g.fillRect(0, 0, W, H); g.fillStyle = '#8fb3d9'; g.font = `${H * 0.06}px monospace`; g.fillText(courbe.titre, 10, H * 0.08); g.fillText(courbe.info, 10, H * 0.97);
    const zone = (x0, x1, pts, xm, ym, lab) => { g.strokeStyle = '#3c5068'; g.strokeRect(x0, H * 0.12, x1 - x0, H * 0.75); g.fillText(lab, x0 + 4, H * 0.18); if (!pts.length) return; g.strokeStyle = '#ffd166'; g.lineWidth = 2; g.beginPath(); pts.forEach(([a, b], i) => { const X = x0 + (a / xm) * (x1 - x0), Y = H * 0.87 - (b / ym) * H * 0.72; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); g.lineWidth = 1; };
    if (courbe.mode === 'cv') zone(8, W - 8, courbe.vt, courbe.tm || 40, courbe.vm || 6, 'Volume (L) / temps');
    else { zone(8, W / 2 - 4, courbe.vt, 8, 7, 'V (L) / t (s)'); zone(W / 2 + 4, W - 8, courbe.dv, 7, 12, 'Débit (L/s) / V (L)'); } }, 640);
  ecran.position.set(0, 0.095, 0.0045); ecr.add(ecran); const majEcran = () => ecran.userData.set();
  const spiro = new THREE.Group(); spiro.add(mk(new THREE.CylinderGeometry(0.017, 0.017, 0.085, 24), M(0xe9edf0, { roughness: 0.35 }), [0, 0, 0], [Math.PI / 2, 0, 0]));
  spiro.add(mk(new THREE.CylinderGeometry(0.013, 0.013, 0.06, 20), M(0xf3ead2, { roughness: 0.8 }), [0, 0, 0.07], [Math.PI / 2, 0, 0]));   /* embout carton à filtre */
  spiro.add(mk(new THREE.CylinderGeometry(0.0025, 0.0025, 0.1, 8), M(0x1d1b18), [0, -0.03, -0.03], [0.4, 0, 0])); spiro.userData.bout = 0.1;
  spiro.position.set(0.12, yD + 0.018, 0.06); spiro.rotation.y = 0.6; des.add(spiro);
  const mw = new THREE.Group(); const echelle = K.texte(0.11, 0.016, (g, W, H, v) => { g.fillStyle = '#f4f4ef'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; for (let d = 60; d <= 800; d += 10) { const x = ((d - 60) / 740) * (W - 20) + 10; const big = d % 50 === 0; g.fillRect(x, 0, 1.5, big ? H * 0.5 : H * 0.28); if (d % 100 === 0) { g.font = `${H * 0.4}px sans-serif`; g.textAlign = 'center'; g.fillText(String(d), x, H * 0.92); } } }, 1600);
  mw.add(mk(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 24), M(0xdfe6ec, { roughness: 0.3, transparent: true, opacity: 0.9 }), [0, 0, 0], [Math.PI / 2, 0, 0]));
  echelle.rotation.set(0, -Math.PI / 2, Math.PI / 2); echelle.position.set(0.0165, 0, -0.01); mw.add(echelle);
  const curseur = mk(new THREE.BoxGeometry(0.006, 0.004, 0.004), M(0xc0392b), [0.017, 0.003, 0]); mw.add(curseur); const posCur = (v) => { curseur.position.z = -0.065 + ((v - 60) / 740) * 0.11; };
  mw.add(mk(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 20), M(0xf3ead2, { roughness: 0.8 }), [0, 0, 0.09], [Math.PI / 2, 0, 0])); mw.userData.bout = 0.115;
  mw.position.set(-0.05, yD + 0.017, 0.11); mw.rotation.y = -0.3; des.add(mw); posCur(200);
  const mwd = new THREE.Group(); mwd.add(mk(new THREE.BoxGeometry(0.045, 0.03, 0.09), M(0x8b949e), [0, 0, 0])); const lcd = K.texte(0.03, 0.014, (g, W, H, t = '') => { g.fillStyle = '#c7d8b9'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b2a17'; g.font = `600 ${H * 0.62}px monospace`; g.textAlign = 'right'; g.fillText(t, W - 6, H * 0.75); }, 256);
  lcd.rotation.x = -Math.PI / 2; lcd.position.set(0, 0.0151, -0.01); mwd.add(lcd); mwd.add(mk(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 20), M(0xf3ead2), [0, 0, 0.07], [Math.PI / 2, 0, 0])); mwd.userData.bout = 0.095;
  mwd.position.set(0.18, yD + 0.015, -0.06); des.add(mwd);
  const pince = new THREE.Group(); pince.add(mk(new THREE.TorusGeometry(0.012, 0.0025, 8, 20, Math.PI * 1.3).rotateZ(-Math.PI * 0.15), M(0x3a6db5)), mk(new THREE.BoxGeometry(0.008, 0.006, 0.004), M(0x3a6db5), [0.011, -0.006, 0]), mk(new THREE.BoxGeometry(0.008, 0.006, 0.004), M(0x3a6db5), [-0.011, -0.006, 0]));
  { const h = mk(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })); h.castShadow = false; pince.add(h); } pince.position.set(-0.16, yD + 0.006, 0.1); pince.rotation.x = -Math.PI / 2; des.add(pince);
  /* tenue de l'appareil à la bouche (main droite) */
  let tenu = null, tick = null; const repos = new Map();
  const porter = async (dev) => { repos.set(dev, { p: dev.position.clone(), r: dev.rotation.clone(), parent: dev.parent }); K.add(dev); dev.rotation.set(0, Math.PI, 0); const cible = bouche.clone().add(V3(0, 0, dev.userData.bout - 0.004)); const p0 = dev.getWorldPosition(V3(0, 0, 0)); dev.position.copy(p0);
    tenu = dev; P.serrer('Right', 1.2, 0.8); tick = () => { const q = dev.quaternion, up = V3(0, 1, 0).applyQuaternion(q), av = V3(0, 0, 1).applyQuaternion(q), C = dev.position.clone(); const n = V3(0, 0, 0).crossVectors(av, up).normalize(), f = av.clone().negate(); P.ik('Right', C.clone().addScaledVector(n, -0.025).addScaledVector(up, -0.02), V3(-1, -0.9, 0.2), f, n); }; K.ticks.add(tick);
    await K.tween(1, (e) => dev.position.lerpVectors(p0, cible, e)); P.morph('MouthOpen', 0.14); };
  const poser = async (dev) => { const s = repos.get(dev); if (!s) return; P.morph('MouthOpen', 0); K.ticks.delete(tick); tenu = null; s.parent.add(dev); dev.position.copy(s.p); dev.rotation.copy(s.r); P.serrer('Right', 0, 0); P.pose('debout'); };
  /* respiration : thorax et épaules */
  const tor = [P.bones.Spine1, P.bones.Spine2].filter(Boolean), q0 = tor.map((b) => b.quaternion.clone()), epa = [P.bones.LeftShoulder, P.bones.RightShoulder].filter(Boolean), e0 = epa.map((b) => b.position.clone());
  let vol = 0; K.ticks.add(() => { tor.forEach((b, i) => b.quaternion.copy(q0[i]).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -0.05 * vol))); epa.forEach((b, i) => { b.position.copy(e0[i]); b.position.y += 0.012 * vol * (b.position.y > 0 ? 1 : 1); }); });
  const respirer = (v1, d) => { const v0 = vol; return K.tween(d, (e) => { vol = v0 + (v1 - v0) * (0.5 - 0.5 * Math.cos(e * Math.PI)); }); };
  const vue = () => K.vers(bouche.clone().add(V3(0.75, 0.05, 0.95)), bouche.clone().add(V3(0.15, -0.25, 0.1)));
  const vueFace = () => K.vers(bouche.clone().add(V3(0.35, 0.05, 0.55)), bouche.clone().add(V3(0.05, -0.05, 0.05)));
  const vueDes = () => K.vers(des.localToWorld(V3(0.02, yD + 0.72, 0.92)), des.localToWorld(V3(0, yD, 0.02)));
  window.__efr = { pince, spiro, curseur, mw, mwd };
  await vue();
  const panneauCv = (W = 520, H = 230) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.style.cssText = 'width:100%;background:#0f1720;border-radius:4px;margin:.3rem 0'; J.co.appendChild(cv); return cv; };
  const tracer = (cv, pts, xm, ym, lx, ly) => { const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.fillStyle = '#0f1720'; g.fillRect(0, 0, W, H); g.strokeStyle = '#3c5068'; g.strokeRect(40, 10, W - 50, H - 40); g.fillStyle = '#8fb3d9'; g.font = '12px monospace'; g.fillText(ly, 4, 14); g.fillText(lx, W - 70, H - 8);
    for (let i = 0; i <= 4; i++) { g.fillText(fr(xm * i / 4, 1), 40 + (W - 50) * i / 4 - 8, H - 18); g.fillText(fr(ym * i / 4, 1), 4, H - 30 - (H - 40) * i / 4 + 4); }
    g.strokeStyle = '#ffd166'; g.lineWidth = 2; g.beginPath(); pts.forEach(([a, b], i) => { const X = 40 + (a / xm) * (W - 50), Y = H - 30 - (b / ym) * (H - 40); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); };
  const saisir = (label, unite = '') => new Promise((ok) => { const d = J.ajout(`<div class="ch"><label>${label} <input type="text" inputmode="decimal" style="width:6em"> ${unite}</label> <button type="button">Valider</button></div>`); const i = d.querySelector('input'), b = d.querySelector('button'); const go = () => { const x = lire(i.value); if (isFinite(x)) { i.disabled = b.disabled = true; ok(x); } }; b.onclick = go; i.onkeydown = (e) => { if (e.key === 'Enter') go(); }; });
  const pct = (x, t) => Math.round((100 * x) / t);

  /* ---------- courbe forcée : débit F(v) = DEP·montée·(1 − v/CVF)^k, VEMS ajusté par le DEP ---------- */
  const forcee = (cvf, vems, k, art = '') => { const g = (pef) => { const pts = [[0, 0, 0]]; let v = 0, t = 0; const dt = 0.01; while (t < 12 && v < cvf * 0.999) { const x = v / cvf; let f = pef * (1 - Math.exp(-t / (art === 'hesitant' ? 0.35 : 0.04))) * Math.pow(1 - x, k); if (art === 'toux' && t > 0.45 && t < 0.62) f *= 0.15; if (art === 'court' && t > 2.4) f = 0; f = Math.max(f, art === 'court' && t > 2.4 ? 0 : 0.02); v += f * dt; t += dt; pts.push([t, v, f]); if (art === 'court' && t > 2.6) break; } return pts; };
    let lo = 1, hi = 20; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; const p = g(m); const v1 = (p.find((x) => x[0] >= 1) || p[p.length - 1])[1]; if (v1 < vems) lo = m; else hi = m; } const p = g((lo + hi) / 2); return p; };
  const mesures = (p) => { const v1 = (p.find((x) => x[0] >= 1) || p[p.length - 1])[1], cvf = p[p.length - 1][1], pef = Math.max(...p.map((x) => x[2])), duree = p[p.length - 1][0]; return { vems: v1, cvf, pef, duree }; };

  /* ---------- 1. patient et théoriques ---------- */
  J.etape(0); J.vider('Patient', `<p class="fiche">${F ? 'Femme' : 'Homme'}, ${age} ans, ${fr(T * 100, 0)} cm. ${prof === 'obstructif' ? 'Asthmatique connu' + (F ? 'e' : '') + ', toux et sifflements nocturnes.' : prof === 'restrictif' ? 'Essoufflement progressif à l\'effort, fibrose pulmonaire suspectée.' : 'Bilan systématique, pas de plainte respiratoire.'}</p><p>Valeurs théoriques (ECSC 1993) : VEMS ${fr(th.vems)} L · CVF ${fr(th.cvf)} L · DEP ${fr(th.dep, 0)} L/min.</p>`);
  if (mode !== 'cv') { await J.choix([{ k: 'ok', t: 'Expliquer la manœuvre, vérifier l\'absence de contre-indication (infarctus récent, pneumothorax, chirurgie récente de l\'œil ou du thorax)' }, { k: 'vite', t: 'Commencer tout de suite, l\'explication ralentit', pourquoi: 'Une manœuvre mal comprise donne des essais inacceptables ; et l\'effort forcé a des contre-indications à vérifier.' }], { bon: 'ok' }); J.ok(0); }

  /* ---------- modes CVF et CV : installation commune ---------- */
  if (mode === 'cvf' || mode === 'cv') {
    J.etape(mode === 'cv' ? 0 : 1); J.vider('Installation', `<p>Pince-nez, embout neuf à filtre, lèvres serrées autour de l'embout. Position ?</p>`);
    await J.choix([{ k: 'ok', t: `${Il} reste debout (ou assis, dos droit), tête droite` }, { k: 'pench', t: 'Penché en avant, tête baissée', pourquoi: 'Tête baissée et thorax plié gênent l\'expiration : les volumes sont sous-estimés.' }], { bon: 'ok' });
    J.dire('Cliquez le pince-nez (bleu) sur la desserte pour le poser sur le nez.'); await vueDes();
    await K.clic({ p: pince }); K.add(pince); pince.rotation.set(0, 0, 0); pince.scale.setScalar(1.25); await vueFace(); const p0 = pince.getWorldPosition(V3(0, 0, 0)); await K.tween(0.8, (e) => pince.position.lerpVectors(p0, nez.clone().add(V3(0, 0.004, -0.007)), e)); await K.attendre?.(0.9);
    J.dire('Cliquez le spiromètre pour le donner au patient.', 'ok'); await vueDes(); await K.clic({ s: spiro }); await porter(spiro); await vueFace(); J.ok(mode === 'cv' ? 0 : 1);
  }

  if (mode === 'cvf') {
    J.etape(2); const essais = []; let n = 0;
    while (essais.filter((e) => e.ok).length < 3 && n < 8) {
      n++; J.vider(`Essai ${n}`, '<p>Coachez le patient : donnez les consignes dans le bon ordre.</p>'); courbe = { vt: [], dv: [], titre: `CVF — essai ${n}`, info: '' }; majEcran();
      const art = n === 1 ? (r() < 0.5 ? 'toux' : '') : r() < 0.25 ? 'toux' : '';
      const ordre = ['calme', 'inspi', 'souffle']; const fait = [];
      const B = J.boutons([['calme', 'Respirez calmement'], ['inspi', 'Inspirez à fond !'], ['souffle', 'SOUFFLEZ fort et vite !']]); let tInspi = 0, pInspi = null, pause = 0;
      await new Promise((ok) => { Object.entries(B).forEach(([k, b]) => { b.onclick = async () => { b.disabled = true; fait.push(k);
        if (k === 'calme') { for (let i = 0; i < 3; i++) { await respirer(0.3, 0.8); await respirer(0, 0.8); } }
        if (k === 'inspi') { pInspi = respirer(1, 1.2).then(() => { tInspi = performance.now(); }); await pInspi; }
        if (k === 'souffle') { const tc = performance.now(); if (pInspi) await pInspi; pause = tInspi ? Math.max(0, tc - tInspi) : 0; ok(); } }; }); });
      let artefact = art; if (fait.join() !== ordre.join()) { J.faute('Consignes dans le désordre : respiration calme, inspiration maximale, puis expiration forcée immédiate.', 'ordre'); }
      if (pause > 4000) { artefact = 'hesitant'; J.dire('Pause trop longue en inspiration : le départ sera hésitant.', 'ko'); }
      J.dire('Encouragez : maintenez « Continuez, continuez ! » jusqu\'à la fin de l\'expiration (au moins 6 secondes).');
      const fv = 0.965 + r() * 0.035, cvfE = CVF * fv, vemsE = VEMS * fv * (0.985 + r() * 0.03); const pts = forcee(cvfE, vemsE, reel.k, artefact); const d = J.ajout('<div class="ch"><button type="button" class="primary">Continuez, continuez !</button></div>'); const bc = d.querySelector('button');
      const tenuMs = await new Promise((ok) => { let t0 = 0; bc.onpointerdown = (e) => { try { bc.setPointerCapture(e.pointerId); } catch (_) {} t0 = performance.now(); }; bc.onpointerup = () => { if (t0) ok(performance.now() - t0); }; });
      bc.disabled = true; const coupe = tenuMs < 6000 && artefact !== 'court'; const P2 = coupe ? forcee(cvfE, vemsE, reel.k, 'court') : pts; if (coupe) artefact = 'court';
      await K.tween(Math.min(4, P2[P2.length - 1][0] / 2.5), (e) => { const i = Math.round(e * (P2.length - 1)); courbe.vt = P2.slice(0, i + 1).map((x) => [x[0], x[1]]); courbe.dv = P2.slice(0, i + 1).map((x) => [x[1], x[2]]); vol = 1 - P2[i][1] / cvfE; majEcran(); });
      const m = mesures(P2); courbe.info = `VEMS ${fr(m.vems)} L · CVF ${fr(m.cvf)} L · DEP ${fr(m.pef * 60, 0)} L/min · ${fr(m.duree, 1)} s`; majEcran(); await respirer(0, 1);
      const cv = panneauCv(); tracer(cv, P2.map((x) => [x[1], x[2]]), 7, 12, 'V (L)', 'Débit (L/s)'); J.ajout(`<p class="msg">${courbe.info}</p>`);
      const rep = await J.choix([{ k: 'ok', t: 'Essai acceptable' }, { k: 'toux', t: 'Non : toux dans la 1re seconde' }, { k: 'hesitant', t: 'Non : départ hésitant' }, { k: 'court', t: 'Non : expiration trop courte (< 6 s, pas de plateau)' }], { unique: true });
      const vrai = artefact || 'ok'; if (rep !== vrai) J.faute(`Essai ${n} : ${vrai === 'ok' ? 'il était acceptable' : vrai === 'toux' ? 'une toux casse la courbe dans la 1re seconde (VEMS faux)' : vrai === 'hesitant' ? 'départ lent : pic de débit arrondi et retardé, VEMS sous-estimé' : 'expiration arrêtée avant 6 s : la CVF est sous-estimée'}.`, 'acc' + n);
      essais.push({ ok: vrai === 'ok', ...m });
    }
    J.ok(2); J.etape(3);
    let bons = essais.filter((e) => e.ok); if (bons.length < 3) J.dire(bons.length ? `Seulement ${bons.length} essai(s) acceptable(s) sur 8 : on interprète avec prudence (idéalement 3 essais acceptables, reproductibles à 150 mL près).` : 'Aucun essai acceptable sur 8 : résultat non interprétable, on refait une séance. Pour l\'exercice, on retient les meilleurs essais.', 'ko'); if (!bons.length) bons = essais; const vemsR = Math.max(...bons.map((e) => e.vems)), cvfR = Math.max(...bons.map((e) => e.cvf)), tif = vemsR / cvfR;
    J.vider('Valeurs retenues', `<table style="width:100%;font:12px monospace"><tr><th>Essai</th><th>VEMS</th><th>CVF</th><th>DEP</th></tr>${essais.map((e, i) => `<tr style="opacity:${e.ok ? 1 : 0.45}"><td>${i + 1}${e.ok ? '' : ' ✗'}</td><td>${fr(e.vems)}</td><td>${fr(e.cvf)}</td><td>${fr(e.pef * 60, 0)}</td></tr>`).join('')}</table><p>On retient, parmi les essais acceptables, le plus grand VEMS et la plus grande CVF.</p>`);
    const v1 = await saisir('VEMS retenu', 'L'); if (Math.abs(v1 - vemsR) > 0.03) J.faute(`VEMS retenu : ${fr(vemsR)} L (le plus grand des essais acceptables).`, 'vems');
    const c1 = await saisir('CVF retenue', 'L'); if (Math.abs(c1 - cvfR) > 0.03) J.faute(`CVF retenue : ${fr(cvfR)} L.`, 'cvf');
    const t1 = await saisir('Tiffeneau VEMS/CVF', '%'); if (Math.abs(t1 - tif * 100) > 1.5) J.faute(`Tiffeneau = ${fr(vemsR)} / ${fr(cvfR)} = ${fr(tif * 100, 0)} %.`, 'tif');
    J.ok(3); J.etape(4); J.ajout(`<p>% théorique : VEMS ${pct(vemsR, th.vems)} % · CVF ${pct(cvfR, th.cvf)} %.</p>`);
    const pattern = tif < 0.7 ? 'obstructif' : cvfR / th.cvf < 0.8 ? 'restrictif' : 'normal';
    const pr = await J.choix([{ k: 'normal', t: 'Spirométrie normale' }, { k: 'obstructif', t: 'Trouble ventilatoire obstructif (Tiffeneau < 70 %)' }, { k: 'restrictif', t: 'Profil restrictif probable (CVF < 80 %, Tiffeneau conservé) : à confirmer par la CPT' }], { unique: true });
    if (pr !== pattern) J.faute(`Profil : ${pattern} (Tiffeneau ${fr(tif * 100, 0)} %, CVF ${pct(cvfR, th.cvf)} % de la théorique).`, 'prof');
    J.ok(4); await poser(spiro);
    return J.bilan(`Spirométrie : VEMS ${fr(vemsR)} L (${pct(vemsR, th.vems)} %), CVF ${fr(cvfR)} L (${pct(cvfR, th.cvf)} %), Tiffeneau ${fr(tif * 100, 0)} % → ${pattern}.`, { geste: `réalise une spirométrie forcée (${essais.length} essais) et conclut : ${pattern}` });
  }

  if (mode === 'cv') {
    J.etape(1); J.vider('CV lente', '<p>Faites respirer calmement (au moins 3 cycles), puis inspiration maximale lente, puis expiration lente et complète.</p>');
    const VT = 0.5 * (0.9 + r() * 0.2), VRE = (F ? 0.9 : 1.2) * (0.85 + r() * 0.3) * (prof === 'restrictif' ? 0.65 : 1), VRI = (F ? 2.3 : 3.0) * (0.85 + r() * 0.3) * (prof === 'restrictif' ? 0.65 : 1), Tc = 3.6 + r() * 1.2;
    const base = 2.6; const pts = []; let t = 0; const add = (v, d) => { const v0 = pts.length ? pts[pts.length - 1][1] : base; for (let i = 1; i <= 20; i++) { t += d / 20; pts.push([t, v0 + (v - v0) * (0.5 - 0.5 * Math.cos(Math.PI * i / 20))]); } };
    pts.push([0, base]); for (let i = 0; i < 4; i++) { add(base + VT, Tc / 2); add(base, Tc / 2); } add(base + VT + VRI, 4); add(base - VRE, 6); add(base, 3);
    const B = J.boutons([['go', 'Lancer l\'enregistrement', true]]); await new Promise((ok) => (B.go.onclick = ok)); B.go.disabled = true;
    courbe = { vt: [], titre: 'CV lente — spirogramme', info: '', mode: 'cv', tm: t, vm: base + VT + VRI + 0.5 };
    await K.tween(9, (e) => { const i = Math.round(e * (pts.length - 1)); courbe.vt = pts.slice(0, i + 1); vol = (pts[i][1] - (base - VRE)) / (VT + VRI + VRE); majEcran(); }); J.ok(1);
    J.etape(2); J.vider('Lecture du spirogramme', '<p>Survolez la courbe pour lire le volume et le temps.</p>'); const cv = panneauCv(560, 260); const vm = base + VT + VRI + 0.5; tracer(cv, pts, t, vm, 't (s)', 'V (L)'); const lec = J.ajout('<p class="msg"></p>');
    cv.onmousemove = (e) => { const b = cv.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * cv.width, y = ((e.clientY - b.top) / b.height) * cv.height; lec.textContent = `t = ${fr(((x - 40) / (cv.width - 50)) * t, 1)} s · V = ${fr(((cv.height - 30 - y) / (cv.height - 40)) * vm, 2)} L`; };
    const vt = await saisir('VT', 'mL'), vri = await saisir('VRI', 'mL'), vre = await saisir('VRE', 'mL'), tc = await saisir('Durée d\'un cycle calme', 's');
    [[vt, VT * 1000, 'VT'], [vri, VRI * 1000, 'VRI'], [vre, VRE * 1000, 'VRE']].forEach(([x, v, n]) => { if (Math.abs(x - v) > Math.max(80, v * 0.08)) J.faute(`${n} ≈ ${fr(v, 0)} mL sur le tracé.`, n); }); if (Math.abs(tc - Tc) > 0.4) J.faute(`Cycle calme ≈ ${fr(Tc, 1)} s.`, 'tc');
    J.ok(2); J.etape(3); J.vider('Calculs', '');
    const cvv = await saisir('CV = VRI + VT + VRE', 'mL'); if (Math.abs(cvv - (vt + vri + vre)) > 30) J.faute('CV = VRI + VT + VRE (avec vos lectures).', 'cv');
    const frq = await saisir('FR = 60 / T', 'cycles/min'); if (Math.abs(frq - 60 / tc) > 0.5) J.faute(`FR = 60 / ${fr(tc, 1)} = ${fr(60 / tc, 1)} cycles/min.`, 'fr');
    const vmn = await saisir('Ventilation minute = VT × FR', 'mL/min'); if (Math.abs(vmn - vt * 60 / tc) > 0.05 * vt * 60 / tc) J.faute(`V̇E = ${fr(vt, 0)} × ${fr(60 / tc, 1)} = ${fr(vt * 60 / tc, 0)} mL/min.`, 've');
    const va = await saisir('Ventilation alvéolaire = (VT − 150) × FR', 'mL/min'); if (Math.abs(va - (vt - 150) * 60 / tc) > 0.05 * (vt - 150) * 60 / tc) J.faute(`V̇A = (${fr(vt, 0)} − 150) × ${fr(60 / tc, 1)} = ${fr((vt - 150) * 60 / tc, 0)} mL/min (espace mort ≈ 150 mL).`, 'va');
    J.ok(3); await poser(spiro);
    return J.bilan(`CV = ${fr((VT + VRI + VRE) * 1000, 0)} mL (valeur usuelle 4 700 mL) · FR ${fr(60 / Tc, 1)} /min.`, { geste: 'réalise et lit un spirogramme de capacité vitale lente' });
  }

  /* ---------- mode DEP ---------- */
  J.etape(1); J.vider('Mini-Wright à curseur', '<p>Avant chaque souffle : remettre le curseur à zéro (cliquez le curseur rouge), débitmètre tenu horizontal, doigts loin de la fente.</p>');
  const lectures = { manuel: [], digital: [] }; const bruit = () => 0.93 + r() * 0.09;
  for (let i = 0; i < 3; i++) {
    await K.vers(des.localToWorld(V3(-0.05, yD + 0.3, 0.42)), des.localToWorld(V3(-0.05, yD, 0.1)));
    const raz = await Promise.race([K.clic({ c: curseur, m: mw }).then((x) => x.cle === 'c'), new Promise((ok) => { const B = J.boutons([['go', `Souffle ${i + 1} sans remise à zéro`]]); B.go.onclick = () => { B.go.remove(); ok(false); }; })]);
    if (!raz && i > 0) J.faute('Curseur non remis à zéro : il reste sur la valeur du souffle précédent si celui-ci était plus fort, la lecture est fausse.', 'raz');
    if (raz) posCur(60); await porter(mw); await vueFace();
    const B = J.boutons([['inspi', 'Inspirez à fond'], ['sou', 'Soufflez d\'un coup, fort et bref !']]); B.sou.disabled = true; await new Promise((ok) => (B.inspi.onclick = async () => { B.inspi.disabled = true; await respirer(1, 1); B.sou.disabled = false; B.sou.onclick = () => { B.sou.disabled = true; ok(); }; }));
    const v = Math.round((DEP * 0.88 * bruit()) / 5) * 5, aff = raz || i === 0 ? v : Math.max(v, lectures.manuel[i - 1] || 0); await Promise.all([respirer(0, 0.6), K.tween(0.4, (e) => posCur(60 + (aff - 60) * e))]);
    await poser(mw); await K.vers(mw.getWorldPosition(V3(0, 0, 0)).add(V3(0.02, 0.09, 0.1)), mw.getWorldPosition(V3(0, 0, 0)));
    const x = await saisir(`Lecture du curseur, souffle ${i + 1}`, 'L/min'); if (Math.abs(x - aff) > 10) J.faute(`Le curseur indiquait ${aff} L/min (lire le bord du curseur sur l'échelle).`, 'lec' + i); lectures.manuel.push(aff);
  }
  J.ok(1); J.etape(2); J.vider('Mini-Wright Digital', '<p>Trois souffles sur l\'appareil numérique (remise à zéro automatique).</p>');
  for (let i = 0; i < 3; i++) { await porter(mwd); await vueFace(); await respirer(1, 1); const v = Math.round(DEP * bruit()); await respirer(0, 0.6); lcd.userData.set(String(v)); lectures.digital.push(v); await poser(mwd); J.ajout(`<p class="msg">Souffle ${i + 1} : ${v} L/min</p>`); }
  J.ok(2); J.etape(3); const best = { manuel: Math.max(...lectures.manuel), digital: Math.max(...lectures.digital) };
  J.vider('Comparaison', `<p>Mini-Wright à curseur : ${lectures.manuel.join(' / ')} L/min · Digital : ${lectures.digital.join(' / ')} L/min · DEP théorique ${fr(th.dep, 0)} L/min.</p>`);
  const b1 = await saisir('DEP retenu (Digital)', 'L/min'); if (Math.abs(b1 - best.digital) > 2) J.faute(`On retient la meilleure des 3 valeurs (pas la moyenne) : ${best.digital} L/min.`, 'best');
  const p = (100 * best.digital) / th.dep, zone = p >= 80 ? 'verte' : p >= 50 ? 'orange' : 'rouge';
  const z = await J.choix([{ k: 'verte', t: 'Zone verte (≥ 80 %)' }, { k: 'orange', t: 'Zone orange (50-80 %)' }, { k: 'rouge', t: 'Zone rouge (< 50 %)' }], { unique: true }); if (z !== zone) J.faute(`DEP = ${fr(p, 0)} % de la théorique : zone ${zone}.`, 'zone');
  await J.choix([{ k: 'ok', t: 'Toujours utiliser le même appareil pour suivre un patient : le débitmètre à curseur lit 10 à 15 % plus bas' }, { k: 'mix', t: 'On peut comparer les valeurs de deux appareils différents', pourquoi: 'Les appareils ne donnent pas les mêmes valeurs (ici le débitmètre mécanique lit plus bas) : on compare un patient à lui-même, sur le même appareil.' }], { bon: 'ok' });
  J.ok(3);
  return J.bilan(`DEP ${best.digital} L/min (${fr(p, 0)} % de la théorique) : zone ${zone}. Débitmètre à curseur : ${best.manuel} L/min.`, { geste: `mesure le débit de pointe sur deux appareils : zone ${zone}` });
}
