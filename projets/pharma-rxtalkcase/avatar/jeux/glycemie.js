/* Glycémie capillaire au lecteur, en 3D sur le patient du cas assis, main gauche posée paume vers le haut sur l'accoudoir :
   hygiène (mains du patient lavées à l'eau et au savon, séchées ; ni alcool ni gel), flacon de bandelettes non périmé, bandelette
   dans le lecteur, lancette neuve et profondeur de l'autopiqueur, site (côté de la pulpe du majeur, de l'annulaire ou de l'auriculaire),
   piqûre, goutte obtenue en massant de la base vers le bout (sans presser fort), goutte aspirée par la bandelette, lecture,
   conduite à tenir (resucrage 15 g, recontrôle), lancette au DASRI, résultat noté.
   Repères : Fédération Française des Diabétiques (« Bien mesurer sa glycémie », resucrage) ; HAS, autosurveillance glycémique
   (fiche bon usage 2011) ; notices des lecteurs de glycémie et des autopiqueurs. */
import { cadre, attendre } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { desserte, fauteuilSoins, dasri } from './instruments3d.js';

const CAS = {
  hypo: { v: 0.54, nom: 'Hypoglycémie', cat: 'resucrage' },
  normal: { v: 1.08, nom: 'Dans les objectifs', cat: 'rien' },
  haut: { v: 1.86, nom: 'Au-dessus des objectifs', cat: 'haut' },
  hyper: { v: 2.84, nom: 'Hyperglycémie', cat: 'hyper' },
};

export async function jouer(hote, o = {}) {
  const typeDe = (v) => v < 0.7 ? 'hypo' : v <= 1.2 ? 'normal' : v <= 2.5 ? 'haut' : 'hyper';
  const TYPE = isFinite(o.valeur) ? typeDe(+o.valeur) : CAS[o.glyc] ? o.glyc : ['hypo', 'normal', 'haut', 'hyper'][Math.floor(Math.random() * 4)];
  const C = { ...CAS[TYPE], ...(isFinite(o.valeur) ? { v: +o.valeur } : {}) };
  const G = (x) => x.toFixed(2).replace('.', ',');
  const J = await cadre(hote, { titre: 'Glycémie capillaire', sous: 'lecteur de glycémie et autopiqueur', troisD: true,
    etapes: ['Hygiène', 'Bandelette et lecteur', 'Autopiqueur', 'Choisir le site', 'Piquer, former la goutte', 'Déposer la goutte', 'Lire et agir', 'Éliminer et noter'],
    sources: ['Fédération Française des Diabétiques : bien mesurer sa glycémie ; l\'hypoglycémie (resucrage)', 'HAS : autosurveillance glycémique, fiche bon usage (2011)', 'Notices des lecteurs de glycémie et des autopiqueurs'] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb });
  const F = P.femme, Il = F ? 'Elle' : 'Il', il = F ? 'elle' : 'il';
  const M = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...x });
  const mk = (geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = true; return m; };
  /* ---------- patient assis, main gauche paume vers le haut sur l'accoudoir ---------- */
  const fauteuil = fauteuilSoins(K);
  P.pose('assis'); P.tenue('habille');
  const S = P.os('LeftArm'), T = V3(S.x + 0.07, S.y - 0.36, S.z + 0.34);
  P.ik('Left', T, V3(0.4, -1, -0.6), V3(0.05, -0.05, 1));
  /* supination répartie : 65 % sur l'avant-bras (autour de son axe), le reste sur la main — sinon le poignet se tord */
  const tourner = (nom, axe, ang) => { const bo = P.bones[nom]; if (!bo) return; const qw = bo.getWorldQuaternion(new THREE.Quaternion()), qp = bo.parent.getWorldQuaternion(new THREE.Quaternion());
    bo.quaternion.copy(qp.invert().multiply(new THREE.Quaternion().setFromAxisAngle(axe, ang).multiply(qw))); bo.updateMatrixWorld(true); };
  const angle = () => { const k = P.paume('Left'), want = V3(0, 1, 0).addScaledVector(k.f, -k.f.y).normalize(); let a = Math.acos(Math.max(-1, Math.min(1, k.n.dot(want)))); if (V3(0, 0, 0).crossVectors(k.n, want).dot(k.f) < 0) a = -a; return a; };
  { const ax = P.os('LeftHand').sub(P.os('LeftForeArm')).normalize(); tourner('LeftForeArm', ax, angle() * 0.65); const k = P.paume('Left'); tourner('LeftHand', k.f, angle()); }
  P.serrer('Left', 0, 0.1); P.mainNaturelle('Left', 0.3, 0.85);   /* doigts rapprochés et un peu fléchis, sur leur vrai axe */
  { const el = P.os('LeftForeArm'), w = P.os('LeftHand'); fauteuil.userData.setH(Math.min(el.y, w.y) - 0.03); const bras = fauteuil.userData.coussin.parent; bras.position.x = (el.x + w.x) / 2; bras.position.z = (el.z + w.z) / 2 - 0.08 - 0.05; }
  /* bouts des doigts : centre de la pulpe et deux côtés */
  const pm = P.paume('Left'), DOIGTS = { Thumb: 'pouce', Index: 'index', Middle: 'majeur', Ring: 'annulaire', Pinky: 'auriculaire' };
  const bout = (d) => { const a = P.os(`LeftHand${d}2`), b = P.os(`LeftHand${d}3`); return b.clone().add(b.clone().sub(a).multiplyScalar(0.55)); };
  const SITES = {};
  for (const d of Object.keys(DOIGTS)) { const t = bout(d), r = d === 'Thumb' ? 0.008 : 0.0065, n = pm.n.clone(), ax = pm.a.clone();
    SITES[d + ':centre'] = { p: t.clone().addScaledVector(n, r), n, d };
    SITES[d + ':cote1'] = { p: t.clone().addScaledVector(ax, r).addScaledVector(n, r * 0.35), n: ax.clone().add(n.clone().multiplyScalar(0.35)).normalize(), d };
    SITES[d + ':cote2'] = { p: t.clone().addScaledVector(ax, -r).addScaledVector(n, r * 0.35), n: ax.clone().negate().add(n.clone().multiplyScalar(0.35)).normalize(), d }; }
  window.__gly = { SITES, pm };
  /* ---------- desserte : lecteur, flacons de bandelettes, autopiqueur, lancettes, DASRI, coton ---------- */
  const des = desserte(K, { x: 0.68, z: 0.3, y: 0.8, l: 0.46, p: 0.34, rot: -0.35 }), yD = des.userData.y;
  /* lecteur : boîtier, écran (texte), fente de la bandelette en haut */
  const lect = new THREE.Group(); lect.add(mk(new THREE.BoxGeometry(0.055, 0.085, 0.018), M(0x2f3a4a), [0, 0, 0]));
  const ecran = K.texte(0.04, 0.03, (g, w, h, t = '', s = '') => { g.fillStyle = '#c8d6c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b2418'; g.textAlign = 'center'; g.font = `bold ${h * 0.42}px monospace`; g.fillText(t, w / 2, h * 0.55); g.font = `${h * 0.2}px monospace`; g.fillText(s, w / 2, h * 0.88); }, 200);
  ecran.position.set(0, 0.012, 0.0095); lect.add(ecran);
  lect.add(mk(new THREE.BoxGeometry(0.012, 0.004, 0.006), M(0x111111), [0, 0.0425, 0]));
  const bandL = mk(new THREE.BoxGeometry(0.006, 0.032, 0.001), M(0xf4f1e6), [0, 0.056, 0]); bandL.visible = false; lect.add(bandL);
  const boutL = mk(new THREE.BoxGeometry(0.004, 0.003, 0.0012), M(0xc89b3c), [0, 0.0715, 0]); boutL.visible = false; lect.add(boutL);
  lect.position.set(0.08, yD + 0.045, 0.04); lect.rotation.set(-0.25, 0, 0); des.add(lect);
  const flacon = (exp, x) => { const g = new THREE.Group(); g.add(mk(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 20), M(0x3a6fb0), [0, 0.03, 0])); g.add(mk(new THREE.CylinderGeometry(0.0155, 0.0155, 0.012, 20), M(0xe8e8e8), [0, 0.066, 0]));
    const e = K.texte(0.026, 0.024, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#123'; c.font = `bold ${h * 0.22}px sans-serif`; c.textAlign = 'center'; c.fillText('Bandelettes', w / 2, h * 0.3); c.font = `bold ${h * 0.26}px monospace`; c.fillText('EXP', w / 2, h * 0.6); c.fillText(exp, w / 2, h * 0.9); }, 160);
    e.position.set(0, 0.03, 0.0145); g.add(e); g.position.set(x, yD, -0.07); des.add(g); return g; };
  const flVieux = flacon('03/2026', -0.06), flBon = flacon('09/2027', -0.02);
  /* autopiqueur : corps, molette de profondeur, bouton d'armement, embout */
  const pique = new THREE.Group(); pique.add(mk(new THREE.CylinderGeometry(0.008, 0.009, 0.09, 20), M(0x8e5aa8), [0, 0.045, 0]));
  const molette = mk(new THREE.CylinderGeometry(0.0095, 0.0095, 0.008, 20), M(0x5a3770), [0, 0.012, 0]); pique.add(molette);
  const arme = mk(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 14), M(0x3b3b3b), [0, 0.095, 0]); pique.add(arme);
  const prof = K.texte(0.012, 0.008, (c, w, h, n = 1) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; c.font = `bold ${h * 0.8}px monospace`; c.textAlign = 'center'; c.fillText(String(n), w / 2, h * 0.8); }, 64);
  prof.position.set(0, 0.012, 0.0097); pique.add(prof);
  pique.rotation.z = Math.PI / 2; pique.position.set(-0.13, yD + 0.01, 0.06); des.add(pique);
  const boiteL = mk(new THREE.BoxGeometry(0.05, 0.02, 0.035), M(0xf3f3f3), [-0.15, yD + 0.01, -0.06]); des.add(boiteL);
  const poub = dasri([0, 0, 0]); poub.position.set(0.11, yD, -0.11); des.add(poub);
  const coton = mk(new THREE.SphereGeometry(0.012, 12, 10), M(0xffffff, { roughness: 1 }), [0.16, yD + 0.01, 0.08]); des.add(coton);
  ecran.userData.set('', '');
  const main = P.os('LeftHand'), bouts = bout('Middle').lerp(bout('Ring'), 0.5), voirMain = (k = 0.8) => K.vers(bouts.clone().add(V3(0.2, 0.26, 0.2)), bouts.clone().add(pm.f.clone().multiplyScalar(-0.03)), k);
  const voirDes = (k = 0.8) => K.vers(V3(0.95, yD + 0.45, 0.95), V3(0.64, yD + 0.02, 0.26), k);
  await K.vers(V3(0.85, 1.3, 1.4), V3(0.1, 0.85, 0.1), 0.01);
  /* ---------- 1. hygiène ---------- */
  J.etape(0); J.vider('Hygiène', `<p class="fiche">${F ? 'Une patiente' : 'Un patient'} diabétique traité${F ? 'e' : ''} demande un contrôle de sa glycémie : ${il} se sent « un peu bizarre ». ${Il} vient de manger une clémentine.</p><p>Quelle préparation des mains ?</p>`);
  await J.choix([{ k: 'ok', t: 'Pour moi : friction hydroalcoolique et gants. Pour le patient : lavage à l\'eau tiède et au savon, puis bien sécher' },
    { k: 'alcool', t: 'Désinfecter le doigt du patient à l\'alcool ou au gel hydroalcoolique', pourquoi: "Ni alcool ni gel sur le doigt : ils peuvent fausser la mesure et durcissent la peau. Lavage à l'eau et au savon, séchage soigneux." },
    { k: 'rien', t: 'Inutile : la goutte de sang est stérile', pourquoi: "Du sucre sur les doigts (fruit, sucre) donne une glycémie faussement élevée : on lave et on sèche toujours les mains avant." }], { bon: 'ok' });
  J.ok(0); J.fait("fait laver et sécher les mains du patient (ni alcool ni gel), friction et gants pour soi");
  /* ---------- 2. bandelette ---------- */
  J.etape(1); await voirDes();
  J.vider('Bandelette', "<p>Prenez une bandelette dans le bon flacon (cliquez sur le flacon), puis insérez-la dans le lecteur (cliquez sur le lecteur).</p>");
  for (;;) { const r = await K.clic({ flVieux, flBon }); if (r.cle === 'flBon') break;
    J.faute("Flacon périmé (EXP 03/2026) : bandelettes à ne pas utiliser, le résultat ne serait pas fiable. Vérifiez toujours la date (et la date d'ouverture du flacon).", 'perime'); }
  J.dire('Flacon refermé aussitôt (les bandelettes craignent l\'humidité).', 'ok');
  await K.clic({ lect }); bandL.visible = true; boutL.visible = true; ecran.userData.set('🩸', 'appliquez le sang');
  J.ok(1); J.fait('vérifie la péremption du flacon, insère la bandelette dans le lecteur');
  /* ---------- 3. autopiqueur ---------- */
  J.etape(2); await K.vers(pique.getWorldPosition(V3(0, 0, 0)).add(V3(0.1, 0.16, 0.16)), pique.getWorldPosition(V3(0, 0, 0)), 0.8);
  J.vider('Autopiqueur', "<p>Mettez une <b>lancette neuve</b> (cliquez sur la boîte de lancettes), réglez la profondeur avec la molette (cliquez dessus pour changer : 1 à 5), armez (bouton du haut), puis validez.</p>");
  await K.clic({ boiteL }); J.dire('Lancette neuve en place, capuchon de protection retiré.', 'ok');
  let pr = 1, arm = false; prof.userData.set(pr);
  const offM = K.cible(molette, () => ({ up: () => { pr = pr % 5 + 1; prof.userData.set(pr); molette.rotation.y += 0.6; J.hud(`profondeur : ${pr}`); } }), 3);
  const offA = K.cible(arme, () => ({ up: () => { arm = true; arme.position.y = 0.088; J.dire('Autopiqueur armé (clic).', 'ok'); } }), 3);
  J.hud(`profondeur : ${pr}`);
  const BA = J.boutons([['v', 'Valider', true]]);
  for (;;) { await J.clic(BA.v);
    if (!arm) { J.dire("Armez d'abord l'autopiqueur.", 'ko'); continue; }
    if (pr >= 4) { J.faute(`Profondeur ${pr} : trop profond pour une peau d'adulte habituelle (plus de douleur). On commence vers 2–3 et on ajuste si la goutte est insuffisante.`, 'profond'); pr = 2; prof.userData.set(pr); J.hud(`profondeur : ${pr}`); }
    break; }
  offM(); offA(); BA.v.disabled = true; J.hud(''); J.ok(2); J.fait(`lancette neuve, profondeur ${pr}, autopiqueur armé`);
  /* ---------- 4. site ---------- */
  J.etape(3); await voirMain();
  J.vider('Site', "<p>Où piquer ? Cliquez sur un des points au bout des doigts (centre de la pulpe ou côté).</p>");
  const pt = new THREE.MeshBasicMaterial({ color: 0x2b8cd6, transparent: true, opacity: 0.55, depthTest: false });
  const marques = {}; for (const [k, s] of Object.entries(SITES)) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 10, 8), pt); m.renderOrder = 9; m.position.copy(s.p); K.scene.add(m); marques[k] = m; }
  window.__gly.marques = marques;
  let site;
  for (;;) { const r = await K.clic(marques); const [d, z] = r.cle.split(':');
    if (z === 'centre') { J.faute('Le centre de la pulpe est la zone la plus sensible (et sert au toucher). On pique sur le côté du bout du doigt.', 'pulpe'); continue; }
    if (d === 'Thumb' || d === 'Index') { J.faute(`${d === 'Index' ? "L'index" : 'Le pouce'} sert à la pince : on l'épargne. On préfère le majeur, l'annulaire ou l'auriculaire, en alternant.`, 'pince'); continue; }
    site = SITES[r.cle]; break; }
  Object.values(marques).forEach((m) => K.scene.remove(m)); J.ok(3); J.fait(`pique sur le côté du bout ${{ Middle: 'du majeur', Ring: "de l'annulaire", Pinky: "de l'auriculaire" }[site.d]}`);
  /* ---------- 5. piquer, goutte ---------- */
  J.etape(4);
  const up = V3(0, 1, 0), q = new THREE.Quaternion().setFromUnitVectors(up, site.n.clone());
  des.remove(pique); K.add(pique); pique.quaternion.copy(q); pique.position.copy(site.p).addScaledVector(site.n, 0.0015);
  J.vider('Piquer', "<p>L'autopiqueur est appliqué sur le côté du doigt. Déclenchez.</p>");
  const BP = J.boutons([['p', 'Déclencher', true]]); await J.clic(BP.p); BP.p.disabled = true; P.morph('Blink', 0.6); setTimeout(() => P.morph('Blink', 0), 250);
  await attendre(300); K.scene.remove(pique);
  const goutte = mk(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0x8a0d12, roughness: 0.15, clearcoat: 1 }), null); goutte.scale.setScalar(0.0008); goutte.position.copy(site.p).addScaledVector(site.n, 0.0008); K.add(goutte);
  window.__gly.goutte = goutte;
  const taille = (r) => { goutte.scale.setScalar(r); goutte.position.copy(site.p).addScaledVector(site.n, r * 0.85); };
  J.vider('Former la goutte', "<p>La goutte est trop petite. Comment l'obtenir ? (maintenez le bon bouton)</p>");
  let r = 0.0008;
  const BG = J.boutons([['m', 'Masser doucement de la base du doigt vers le bout', true], ['f', 'Presser fort le bout du doigt']]);
  BG.f.onpointerdown = () => J.faute("Presser fort au bout du doigt dilue le sang avec le liquide des tissus : résultat faussement bas. On masse doucement de la base vers l'extrémité, main vers le bas.", 'presse');
  await new Promise((res) => { let on = false, t0 = 0; const go = () => { if (!on) return; const t = performance.now(); r = Math.min(0.0028, r + (t - t0) * 0.0000008); t0 = t; taille(r); if (r >= 0.0028) { on = false; res(); return; } requestAnimationFrame(go); };
    BG.m.onpointerdown = () => { on = true; t0 = performance.now(); go(); }; BG.m.onpointerup = BG.m.onpointerleave = () => { on = false; }; });
  Object.values(BG).forEach((b) => (b.disabled = true)); J.dire('Belle goutte ronde, bien formée.', 'ok');
  J.ok(4); J.fait('déclenche, forme la goutte en massant doucement de la base vers le bout');
  /* ---------- 6. déposer ---------- */
  J.etape(5); await K.vers(goutte.position.clone().add(V3(0.1, 0.08, 0.14)), goutte.position.clone(), 0.8);
  des.remove(lect); K.add(lect); lect.rotation.set(0, 0, Math.PI); const camR = V3(1, 0, 0).applyQuaternion(K.cam.quaternion), camU = V3(0, 1, 0).applyQuaternion(K.cam.quaternion), dep = goutte.position.clone().addScaledVector(camR, 0.035).addScaledVector(camU, 0.025); lect.position.copy(dep).add(V3(0, 0.072, 0)); lect.lookAt(K.cam.position.clone().setY(lect.position.y)); lect.rotateZ(Math.PI); ecran.rotation.z = Math.PI;
  lect.updateMatrixWorld(true); const offset = lect.position.clone().sub(boutL.getWorldPosition(V3(0, 0, 0)));
  lect.position.copy(dep).add(offset);
  window.__gly.boutL = boutL; window.__gly.lect = lect;
  J.vider('Déposer', "<p>Amenez le <b>bout de la bandelette</b> au contact de la goutte (glissez le lecteur) : elle aspire le sang par capillarité. Sans écraser la goutte ni toucher la peau.</p>");
  const plan = new THREE.Plane().setFromNormalAndCoplanarPoint(K.cam.getWorldDirection(V3(0, 0, 0)).negate(), goutte.position.clone());
  const pres = () => { lect.updateMatrixWorld(true); const a = K.ecran(boutL.getWorldPosition(V3(0, 0, 0))), b = K.ecran(goutte.position); return Math.hypot(a.x - b.x, a.y - b.y); };
  await K.glisserSur(lect, plan, { ok: () => pres() < 24 });
  lect.position.add(goutte.position.clone().addScaledVector(site.n, 0.001).sub(boutL.getWorldPosition(V3(0, 0, 0))));   /* la bandelette vient toucher la goutte */
  taille(0.0012); J.ok(5); J.fait('dépose la goutte au bout de la bandelette (aspiration capillaire)');
  /* ---------- 7. lire et agir ---------- */
  J.etape(6);
  for (let s = 5; s > 0; s--) { ecran.userData.set(String(s), 'mesure…'); await attendre(450); }
  ecran.userData.set(G(C.v), 'g/L'); J.hud(`lecteur : ${G(C.v)} g/L`);
  await K.vers(lect.getWorldPosition(V3(0, 0, 0)).add(V3(0.1, 0.06, 0.2)), lect.getWorldPosition(V3(0, 0, 0)), 0.7);
  J.vider('Lire', `<p>Le lecteur affiche <b>${G(C.v)} g/L</b>. Comment l'interprétez-vous ?</p>`);
  await J.choix([{ k: 'hypo', t: 'Hypoglycémie (moins de 0,70 g/L)' }, { k: 'normal', t: 'Dans les objectifs habituels' }, { k: 'haut', t: 'Un peu au-dessus des objectifs, sans gravité immédiate' }, { k: 'hyper', t: 'Hyperglycémie (au-dessus de 2,50 g/L)' }].map((x) => ({ ...x, pourquoi: `${G(C.v)} g/L : ${C.nom.toLowerCase()}. Repères : hypoglycémie sous 0,70 g/L ; objectifs habituels avant repas 0,70–1,20 g/L (fixés par le médecin) ; au-dessus de 2,50 g/L, hyperglycémie marquée.` })), { bon: TYPE });
  J.ajout('<p>Que faites-vous ?</p>');
  const CAT = {
    resucrage: [{ k: 'ok', t: '15 g de sucre rapide (3 morceaux de sucre ou 150 mL de jus de fruits ou de soda non light), repos, nouvelle glycémie à 15 min ; puis collation si le repas est loin' },
      { k: 'choc', t: 'Un carré de chocolat ou une barre de céréales', pourquoi: "Les graisses ralentissent l'absorption du sucre : on resucre avec du sucre rapide (morceaux, jus, soda non light)." },
      { k: 'insuline', t: 'Rien, et faire son insuline habituelle', pourquoi: "Sous 0,70 g/L, on resucre tout de suite, sans faire d'insuline, et on recontrôle à 15 min." }],
    rien: [{ k: 'ok', t: 'Rien de particulier : noter le résultat, rassurer ; si les symptômes persistent, en parler au médecin' },
      { k: 'sucre', t: 'Lui donner du sucre par précaution', pourquoi: 'Glycémie dans les objectifs : pas de resucrage. On note et on surveille.' }],
    haut: [{ k: 'ok', t: "Noter (heure, repas récent : la clémentine), recontrôler à distance du repas ; si c'est fréquent, en parler au médecin" },
      { k: 'dose', t: 'Prendre un comprimé de plus de son traitement', pourquoi: 'Le pharmacien ne modifie pas le traitement. Une valeur isolée après un repas se note et se recontrôle ; le médecin ajuste si besoin.' },
      { k: 'resucre', t: 'Le resucrer : il se sent bizarre', pourquoi: "Au-dessus de 1,20 g/L, ce n'est pas une hypoglycémie : pas de sucre." }],
    hyper: [{ k: 'ok', t: "Boire de l'eau, recontrôler ; rechercher l'acétone si diabète de type 1 (ou sous insuline) ; médecin si elle persiste, ou en urgence s'il y a acétone, vomissements, soif intense" },
      { k: 'dose', t: "Doubler sa prochaine dose d'insuline ou de comprimés", pourquoi: "Le pharmacien ne modifie pas le traitement : on recontrôle, on recherche l'acétone si besoin et on oriente vers le médecin." },
      { k: 'sport', t: 'Aller marcher une heure pour faire baisser la glycémie', pourquoi: "Au-dessus de 2,50 g/L, surtout avec de l'acétone, l'effort peut aggraver la situation : on recontrôle et on oriente." }] };
  await J.choix(CAT[C.cat], { bon: 'ok' });
  J.ok(6); J.fait(`lit ${G(C.v)} g/L (${C.nom.toLowerCase()}) et donne la conduite à tenir`);
  /* ---------- 8. éliminer, noter ---------- */
  J.etape(7); await voirDes(); goutte.visible = false;
  lect.removeFromParent(); bandL.visible = false; boutL.visible = false; lect.rotation.set(-0.25, 0, 0); lect.position.set(0.08, yD + 0.045, 0.04); des.add(lect); ecran.rotation.z = 0; ecran.userData.set('', '');
  J.vider('Éliminer', "<p>Où jetez-vous la lancette usagée ? Cliquez sur le bon contenant. Un coton sec sur le point de piqûre.</p>");
  for (;;) { const r2 = await K.clic({ poub, coton }); if (r2.cle === 'poub') break; J.dire('Le coton sec va sur le doigt ; la lancette, elle, part au DASRI.', 'ko'); }
  J.ajout('<p>Et ensuite ?</p>');
  await J.choix([{ k: 'ok', t: "Noter la valeur, l'heure, le contexte (repas, symptômes) dans le carnet ou l'application" },
    { k: 'reutil', t: 'Garder la lancette pour la prochaine fois', pourquoi: 'Une lancette par piqûre : réutilisée, elle s\'émousse (douleur) et n\'est plus stérile.' }], { bon: 'ok' });
  J.ok(7); J.fait('lancette au DASRI, résultat noté avec le contexte');
  return J.bilan(`glycémie capillaire : ${G(C.v)} g/L (${C.nom.toLowerCase()}).`, { geste: `mesure la glycémie capillaire : ${J.faits.join(' ; ')}`,
    extra: '<p class="src">Hypoglycémie : 15 g de sucre, contrôle 15 min plus tard, à renouveler si la glycémie reste sous 0,70 g/L. Les objectifs glycémiques sont fixés par le médecin.</p>' });
}
