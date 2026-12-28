/* Oxymétrie de pouls au doigt, en 3D sur le patient du cas assis, main gauche posée à plat (paume vers le bas) sur l'accoudoir :
   conditions (repos, mains réchauffées, lumière), choix du doigt (vernis foncé sur l'index et le majeur : on l'enlève ou on prend
   un autre doigt), sens du doigt dans la pince (ongle côté écran, doigt au fond), main immobile au niveau du cœur, attente d'un signal
   stable (courbe régulière) avant de lire, interprétation de la SpO2 et du pouls, conduite à tenir, désinfection de la pince.
   Repères : Santé Canada, « Oxymètres de pouls : professionnels de la santé » (facteurs d'imprécision : vernis, ongles artificiels,
   froid, mouvement, faible perfusion, lumière, pigmentation) ; notices des oxymètres de pouls ; SPLF : cible 88–92 % chez le BPCO
   à risque d'hypercapnie. */
import { cadre, attendre } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { desserte, fauteuilSoins } from './instruments3d.js';

const CAS = {
  normal: { spo2: 97, pouls: 78, nom: 'Normale', cat: 'normal', fiche: "vient renouveler son inhalateur ; il a juste « un rhume »" },
  bas: { spo2: 93, pouls: 92, nom: 'Abaissée', cat: 'bas', fiche: 'tousse depuis 4 jours, un peu de fièvre, « essoufflé en montant l\'escalier »' },
  grave: { spo2: 88, pouls: 118, nom: 'Basse, avec signes de gravité', cat: 'grave', fiche: 'très essoufflé au repos, parle par phrases courtes, lèvres un peu bleutées' },
};

export async function jouer(hote, o = {}) {
  const TYPE = CAS[o.cas] ? o.cas : isFinite(o.spo2) ? (o.spo2 >= 95 ? 'normal' : o.spo2 >= 90 ? 'bas' : 'grave') : ['normal', 'bas', 'grave'][Math.floor(Math.random() * 3)];
  const C = { ...CAS[TYPE], ...(isFinite(o.spo2) ? { spo2: Math.round(o.spo2) } : {}), ...(isFinite(o.pouls) ? { pouls: Math.round(o.pouls) } : {}) };
  const J = await cadre(hote, { titre: 'Oxymétrie de pouls', sous: 'oxymètre de doigt', troisD: true,
    etapes: ['Conditions de mesure', 'Choisir le doigt', 'Placer la pince', 'Main immobile', 'Attendre un signal stable', 'Lire et agir', 'Retirer, désinfecter'],
    sources: ['Santé Canada : Oxymètres de pouls, professionnels de la santé (facteurs d\'imprécision)', 'Notices des oxymètres de pouls de doigt', 'SPLF : oxygénothérapie, cible 88–92 % chez le BPCO à risque d\'hypercapnie'] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb });
  const F = P.femme, Il = F ? 'Elle' : 'Il';
  const M = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...x });
  const mk = (geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = true; return m; };
  /* ---------- patient assis, main gauche à plat paume vers le bas sur l'accoudoir ---------- */
  const fauteuil = fauteuilSoins(K);
  P.pose('assis'); P.tenue('habille');
  const S = P.os('LeftArm'), T = V3(S.x + 0.07, S.y - 0.36, S.z + 0.34);
  P.ik('Left', T, V3(0.4, -1, -0.6), V3(0.05, -0.08, 1));
  const tourner = (nom, axe, ang) => { const bo = P.bones[nom]; if (!bo) return; const qw = bo.getWorldQuaternion(new THREE.Quaternion()), qp = bo.parent.getWorldQuaternion(new THREE.Quaternion());
    bo.quaternion.copy(qp.invert().multiply(new THREE.Quaternion().setFromAxisAngle(axe, ang).multiply(qw))); bo.updateMatrixWorld(true); };
  const angle = () => { const k = P.paume('Left'), want = V3(0, -1, 0).addScaledVector(k.f, -(-k.f.y)).normalize(); let a = Math.acos(Math.max(-1, Math.min(1, k.n.dot(want)))); if (V3(0, 0, 0).crossVectors(k.n, want).dot(k.f) < 0) a = -a; return a; };
  { const ax = P.os('LeftHand').sub(P.os('LeftForeArm')).normalize(); tourner('LeftForeArm', ax, angle() * 0.65); const k = P.paume('Left'); tourner('LeftHand', k.f, angle()); }
  P.serrer('Left', 0, 0.1); P.mainNaturelle('Left');   /* doigts rapprochés et un peu fléchis, sur leur vrai axe */
  { const el = P.os('LeftForeArm'), w = P.os('LeftHand'); fauteuil.userData.setH(Math.min(el.y, w.y) - 0.035); const bras = fauteuil.userData.coussin.parent; bras.position.x = (el.x + w.x) / 2; bras.position.z = Math.min((el.z + w.z) / 2 - 0.13, w.z - 0.305); }   /* le coussin s'arrête sous le talon de la main, doigts libres (bras courts : il cachait la main et la pince) */
  const pm = P.paume('Left'), DOIGTS = { Index: "l'index", Middle: 'le majeur', Ring: "l'annulaire" };
  const phal = (d) => { const a = P.os(`LeftHand${d}2`), b = P.os(`LeftHand${d}3`), u = b.clone().sub(a).normalize(); let L = a.distanceTo(b) * 0.75;   /* bout du doigt : rayon tiré le long du doigt depuis l'avant (le squelette n'a pas d'os du bout) */
    const r = P.surface(b.clone().addScaledVector(u, 0.08), u.clone().negate(), (m) => !/Shirt|Sweat|Pants/i.test(m.name)); if (r) { const d2 = r.point.clone().sub(b).dot(u); if (d2 > 0.012 && d2 < 0.045) L = d2 - 0.006; }   // 6 mm en deçà de la pulpe : le centre de l'ongle
    const t = b.clone().addScaledVector(u, L); return { b, t, u }; };
  /* vernis foncé sur l'index et le majeur (pastille posée sur l'ongle, côté dos de la main) */
  const vernis = {};
  for (const d of ['Index', 'Middle']) { const { b, t, u } = phal(d), m = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 20), new THREE.MeshPhysicalMaterial({ color: 0x5a0a1e, roughness: 0.2, clearcoat: 1 }));
    m.scale.set(0.75, 1.15, 1); const c = b.clone().lerp(t, 0.55), hit = P.surface(c.clone().addScaledVector(pm.n, -0.05), pm.n.clone()), nz = hit ? hit.normal.clone() : pm.n.clone().negate(); m.position.copy(hit ? hit.point : c.clone().addScaledVector(pm.n, -0.007)).addScaledVector(nz, 0.0006);
    const z = nz, y = u.clone().addScaledVector(z, -u.dot(z)).normalize(), x = V3(0, 0, 0).crossVectors(y, z); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); K.add(m); vernis[d] = m; }
  /* zones cliquables : bout des trois doigts */
  const zones = {}; for (const d of Object.keys(DOIGTS)) { const { b, t } = phal(d), z = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); z.position.copy(b.clone().lerp(t, 0.5)); K.add(z); zones[d] = z; }
  window.__oxm = { zones, vernis };
  /* ---------- desserte : oxymètre, flacon de dissolvant, lingettes désinfectantes ---------- */
  const des = desserte(K, { x: 0.68, z: 0.3, y: 0.8, l: 0.46, p: 0.34, rot: -0.35 }), yD = des.userData.y;
  const oxy = new THREE.Group(), coque = M(0x2f6fb3, { roughness: 0.35 });
  oxy.add(mk(new THREE.BoxGeometry(0.034, 0.016, 0.058), coque, [0, 0.016, 0])); oxy.add(mk(new THREE.BoxGeometry(0.034, 0.014, 0.05), M(0xe9edf2), [0, -0.015, 0.004]));
  oxy.add(mk(new THREE.CylinderGeometry(0.005, 0.005, 0.034, 12), M(0x9aa3ab), [0, 0.0, 0.027], [0, 0, Math.PI / 2]));
  const ecran = K.texte(0.026, 0.03, (g, w, h, sp = '', pr = '', barre = 0, courbe = []) => { g.fillStyle = '#0b0f14'; g.fillRect(0, 0, w, h);
    g.font = `bold ${h * 0.11}px monospace`; g.fillStyle = '#7fd3ff'; g.fillText('SpO2%', w * 0.06, h * 0.13); g.fillStyle = '#ffd166'; g.fillText('PR bpm', w * 0.56, h * 0.13);
    g.font = `bold ${h * 0.3}px monospace`; g.fillStyle = '#7fd3ff'; g.fillText(sp, w * 0.04, h * 0.45); g.fillStyle = '#ffd166'; g.fillText(pr, w * 0.52, h * 0.45);
    g.strokeStyle = '#7dff9a'; g.lineWidth = 3; g.beginPath(); courbe.forEach((v, i) => { const x = w * 0.06 + i / Math.max(1, courbe.length - 1) * w * 0.7, y = h * 0.92 - v * h * 0.3; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    g.fillStyle = '#7dff9a'; for (let i = 0; i < 6; i++) if (i < barre) g.fillRect(w * 0.84, h * (0.92 - i * 0.06), w * 0.1, h * 0.04); }, 220);
  ecran.rotation.set(-Math.PI / 2, 0, Math.PI / 2); ecran.position.set(0, 0.0245, -0.004); oxy.add(ecran); ecran.userData.set();
  const bouton = mk(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 14), M(0xdddddd), [0, 0.025, -0.024]); oxy.add(bouton);
  oxy.position.set(0.06, yD + 0.03, 0.04); oxy.rotation.y = 0.4; des.add(oxy);
  const dissol = new THREE.Group(); dissol.add(mk(new THREE.CylinderGeometry(0.018, 0.02, 0.08, 20), M(0xf2c6d6, { transparent: true, opacity: 0.85 }), [0, 0.04, 0])); dissol.add(mk(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 14), M(0xffffff), [0, 0.09, 0]));
  dissol.position.set(-0.1, yD, -0.06); des.add(dissol);
  const lingettes = mk(new THREE.BoxGeometry(0.09, 0.05, 0.07), M(0x9fd7c4), [-0.13, yD + 0.025, 0.08]); des.add(lingettes);
  const main = P.os('LeftHand'), bouts = phal('Middle').t, voirMain = (k = 0.8) => K.vers(bouts.clone().add(V3(0.18, 0.24, 0.2)), bouts.clone().add(pm.f.clone().multiplyScalar(-0.04)), k);
  const voirDes = (k = 0.8) => K.vers(V3(0.95, yD + 0.45, 0.95), V3(0.64, yD + 0.02, 0.26), k);
  void main;
  await K.vers(V3(0.85, 1.3, 1.4), V3(0.1, 0.85, 0.1), 0.01);
  /* ---------- 1. conditions ---------- */
  J.etape(0); J.vider('Conditions', `<p class="fiche">${F ? 'Une patiente' : 'Un patient'} de 58 ans ${C.fiche}. ${Il} arrive de dehors (il fait 3 °C) et vient de monter la rue à pied.</p><p>Avant de mesurer :</p>`);
  await J.choix([{ k: 'ok', t: "L'asseoir au repos quelques minutes, réchauffer ses mains si elles sont froides, éviter une lumière vive directe sur le capteur" },
    { k: 'vite', t: "Mesurer tout de suite pendant qu'il est essoufflé : c'est plus parlant", pourquoi: "Après l'effort, la mesure ne reflète pas l'état de repos ; on l'assoit quelques minutes (sauf détresse : on appelle d'abord)." },
    { k: 'froid', t: 'Les mains froides ne changent rien à la mesure', pourquoi: 'Mains froides = vaisseaux contractés, signal faible : la SpO2 affichée peut être fausse ou absente. On réchauffe les mains.' }], { bon: 'ok' });
  J.ok(0); J.fait('assoit le patient au repos, mains réchauffées, à l\'abri d\'une lumière vive');
  /* ---------- 2. doigt ---------- */
  J.etape(1); await voirMain();
  J.vider('Doigt', "<p>Regardez ses ongles. Sur quel doigt placer la pince ? Cliquez sur un doigt. Vous pouvez aussi enlever le vernis (bouton « dissolvant », puis clic sur le doigt).</p>");
  let doigt = null, dissolvant = false;
  const BD = J.boutons([['d', 'Prendre le dissolvant et un coton']]); BD.d.onclick = () => { dissolvant = true; J.dire('Dissolvant et coton en main : cliquez sur le doigt à démaquiller.', 'ok'); };
  for (;;) { const r = await K.clic({ ...zones });
    if (vernis[r.cle] && vernis[r.cle].visible) { if (dissolvant) { vernis[r.cle].visible = false; dissolvant = false; J.dire(`Vernis enlevé sur ${DOIGTS[r.cle]}.`, 'ok'); continue; }
      J.faute('Vernis foncé (ou faux ongle) : il absorbe la lumière du capteur et fausse la SpO2. On prend un doigt sans vernis ou on enlève le vernis.', 'vernis'); continue; }
    doigt = r.cle; break; }
  BD.d.disabled = true;
  J.ok(1); J.fait(`choisit ${DOIGTS[doigt]}${vernis[doigt] ? ' (vernis enlevé)' : ', sans vernis'}`);
  /* ---------- 3. pince ---------- */
  J.etape(2); J.vider('Placer la pince', "<p>Comment glisser le doigt dans la pince ?</p>");
  await J.choix([{ k: 'ok', t: "Ongle vers le haut, côté écran, doigt enfoncé jusqu'au fond de la pince" },
    { k: 'envers', t: 'Ongle vers le bas, pulpe contre l\'écran', pourquoi: "Le doigt se met ongle vers le haut (côté écran et émetteur), jusqu'au fond : mal placé, la lumière traverse mal le doigt." },
    { k: 'bout', t: 'Juste le bout du doigt, pour ne pas serrer', pourquoi: "Le doigt doit aller jusqu'au fond, sinon la lumière passe à côté (lumière ambiante) : mesure fausse." }], { bon: 'ok' });
  { const { b, t, u } = phal(doigt), z = pm.n.clone().negate(); des.remove(oxy); K.add(oxy); oxy.rotation.set(0, 0, 0);
    const zz = u.clone(), yy = z.clone().addScaledVector(zz, -z.dot(zz)).normalize(), xx = V3(0, 0, 0).crossVectors(yy, zz); oxy.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, yy, zz));
    oxy.position.copy(t).addScaledVector(zz, -0.018); }   /* le bout du doigt arrive au fond de la pince (avant : la pince était posée sur la phalange du milieu, ongle dehors) */
  J.ok(2); J.fait("place la pince ongle vers le haut, doigt au fond");
  /* ---------- 4. main immobile ---------- */
  J.etape(3); await K.vers(oxy.getWorldPosition(V3(0, 0, 0)).add(V3(0.14, 0.2, 0.16)), oxy.getWorldPosition(V3(0, 0, 0)), 0.8);
  J.vider('Pendant la mesure', `<p>${Il} veut vous montrer son ordonnance sur son téléphone, de la main gauche. Que lui dites-vous ?</p>`);
  await J.choix([{ k: 'ok', t: 'Garder la main immobile, posée à plat à hauteur du cœur, et ne pas parler pendant la mesure' },
    { k: 'bouge', t: 'Pas de souci, la pince reste en place', pourquoi: 'Les mouvements créent des artefacts : valeurs fausses ou instables. Main immobile, posée, à hauteur du cœur.' }], { bon: 'ok' });
  J.ok(3); J.fait('main immobile posée à hauteur du cœur');
  /* ---------- 5. attendre ---------- */
  J.etape(4); J.vider('Signal', "<p>Allumez l'oxymètre (bouton sur la pince), puis lisez la valeur <b>quand la courbe et la barre de signal sont stables</b>.</p>");
  await K.clic({ bouton });
  const t0 = performance.now(), STABLE = 7000; let fini = false, courbe = [];
  (async () => { let ph = 0; while (!fini) { const t = performance.now() - t0, k = Math.min(1, t / STABLE); ph += 0.7;
    courbe.push(Math.max(0, Math.sin(ph) * (0.4 + 0.6 * k) + (1 - k) * (Math.random() - 0.5) * 0.8)); if (courbe.length > 24) courbe.shift();
    const sp = t < 1500 ? '--' : String(Math.round(C.spo2 + (1 - k) * (Math.random() * 8 - 3))), pr = t < 1500 ? '--' : String(Math.round(C.pouls + (1 - k) * (Math.random() * 30 - 12)));
    ecran.userData.set(sp, pr, Math.round(1 + k * 5), courbe); J.hud(`écran : SpO2 ${sp} % · pouls ${pr}/min`); await attendre(250); } })();
  const BL = J.boutons([['l', 'Lire la valeur', true]]);
  for (;;) { await J.clic(BL.l); if (performance.now() - t0 >= STABLE) break;
    J.faute("Trop tôt : les chiffres bougent encore et la courbe est irrégulière. On attend un signal stable (souvent 10 à 30 secondes) avant de lire.", 'tot'); }
  fini = true; BL.l.disabled = true; ecran.userData.set(String(C.spo2), String(C.pouls), 6, courbe); J.hud(`lecture : SpO2 ${C.spo2} % · pouls ${C.pouls}/min`);
  J.ok(4); J.fait('attend un signal stable avant de lire');
  /* ---------- 6. lire et agir ---------- */
  J.etape(5); J.vider('Lire', `<p>L'oxymètre affiche <b>SpO2 ${C.spo2} %</b> et <b>pouls ${C.pouls}/min</b>. Rappel : ${C.fiche}.</p><p>Interprétation ?</p>`);
  await J.choix([{ k: 'normal', t: 'SpO2 normale (95 % ou plus)' }, { k: 'bas', t: 'SpO2 abaissée (90 à 94 %), sans signe de gravité' }, { k: 'grave', t: 'SpO2 basse avec signes de gravité' }].map((x) => ({ ...x,
    pourquoi: `SpO2 ${C.spo2} % ${C.cat === 'grave' ? 'avec essoufflement au repos, phrases courtes, lèvres bleutées, pouls rapide : gravité' : C.cat === 'bas' ? ': abaissée (une SpO2 normale est de 95 % ou plus chez l\'adulte sans maladie respiratoire)' : ': normale'}.` })), { bon: C.cat });
  J.ajout('<p>Que faites-vous ?</p>');
  const CAT = {
    normal: [{ k: 'ok', t: 'Rassurer, noter la valeur ; conseils pour le rhume, revenir ou consulter si essoufflement, fièvre qui dure' },
      { k: 'recontrole', t: 'Recontrôler toutes les heures à la pharmacie', pourquoi: 'SpO2 normale, sans signe de gravité : pas de surveillance rapprochée ; on donne les signes qui doivent faire consulter.' }],
    bas: [{ k: 'ok', t: "Orienter vers le médecin dans la journée (toux, fièvre, essoufflement, SpO2 abaissée) ; appeler le 15 si aggravation ou SpO2 qui baisse encore" },
      { k: 'o2', t: "Lui conseiller d'acheter un concentrateur d'oxygène", pourquoi: "L'oxygène est une prescription médicale ; ici on oriente vers le médecin." },
      { k: 'rien', t: "Rien : 93 %, c'est presque normal", pourquoi: "Avec de la fièvre, une toux et un essoufflement, une SpO2 abaissée justifie un avis médical rapide." }],
    grave: [{ k: 'ok', t: "Appeler le 15 tout de suite, l'installer assis, rester avec lui, surveiller ; oxygène seulement s'il en a sur prescription et selon les consignes du 15" },
      { k: 'rdv', t: "Lui conseiller de prendre rendez-vous chez son médecin", pourquoi: 'Détresse respiratoire (essoufflement au repos, lèvres bleutées, SpO2 basse, tachycardie) : urgence vitale, on appelle le 15.' },
      { k: 'remesure', t: 'Changer de doigt et remesurer dans 30 minutes', pourquoi: "On peut vérifier sur un autre doigt, mais pas attendre : avec ces signes cliniques, on appelle le 15 immédiatement." }] };
  await J.choix(CAT[C.cat], { bon: 'ok' });
  J.ok(5); J.fait(`lit SpO2 ${C.spo2} % et pouls ${C.pouls}/min (${C.nom.toLowerCase()}), conduite adaptée`);
  /* ---------- 7. retirer, désinfecter ---------- */
  J.etape(6); K.scene.remove(oxy); oxy.quaternion.identity(); oxy.rotation.set(0, 0.4, 0); oxy.position.set(0.06, yD + 0.03, 0.04); des.add(oxy); ecran.userData.set(); J.hud('');
  await voirDes(); J.vider('Après', "<p>La pince a touché la peau du patient. Que faites-vous avant de la ranger ? Cliquez sur ce qu'il faut.</p>");
  for (;;) { const r = await K.clic({ lingettes, dissol, oxy }); if (r.cle === 'lingettes') break; J.dire(r.cle === 'oxy' ? "Pas encore rangée : elle doit d'abord être désinfectée." : 'Le dissolvant ne désinfecte pas.', 'ko'); }
  J.dire('Pince désinfectée avec une lingette, séchée, rangée.', 'ok');
  J.ok(6); J.fait('désinfecte la pince et note la valeur');
  return J.bilan(`SpO2 ${C.spo2} %, pouls ${C.pouls}/min (${C.nom.toLowerCase()}).`, { geste: `mesure la saturation à l'oxymètre de pouls : ${J.faits.join(' ; ')}`,
    extra: "<p class=\"src\">L'oxymètre peut surestimer la saturation chez les personnes à peau foncée ; une valeur rassurante ne doit jamais faire négliger des signes cliniques de gravité. Chez le BPCO à risque d'hypercapnie, la cible est souvent 88–92 %.</p>" });
}
