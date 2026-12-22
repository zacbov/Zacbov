/* Arrêt cardiaque devant le comptoir : réanimation de base avec défibrillateur (DAE), en 3D, sur le patient du cas couché au sol.
   Sécurité et conscience (stimuler les épaules), libérer les voies aériennes (bascule de la tête), respiration (≤ 10 s, gasps = arrêt),
   alerte (15 ou 112, faire apporter le DAE), compressions au milieu du thorax (moitié inférieure du sternum, 100 à 120 par minute, 5 à 6 cm),
   mise en marche du DAE, thorax découvert (patch retiré, peau essuyée), électrodes (sous la clavicule droite ; côté gauche sous l'aisselle),
   personne ne touche pendant l'analyse, choc annoncé, reprise immédiate des compressions.
   Repères : ERC Guidelines 2021, réanimation de base de l'adulte (Olasveengen et al., Resuscitation 2021) ; « Gestes qui sauvent »
   (ministère de l'Intérieur, sécurité civile) ; notices des DAE (position antéro-latérale des électrodes). */
import { cadre } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { defibrillateur, electrodeDAE, patchCutane, mainsMassage } from './instruments3d.js';

export async function jouer(hote, o = {}) {
  const J = await cadre(hote, { titre: 'Arrêt cardiaque : DAE', sous: 'réanimation de base au comptoir', troisD: true,
    etapes: ['Sécurité et conscience', 'Respiration', 'Alerter', 'Compressions thoraciques', 'Mettre le DAE en marche', 'Préparer le thorax', 'Coller les électrodes', 'Analyse', 'Choc', 'Après le choc'],
    sources: ['ERC Guidelines 2021 : Basic Life Support (Resuscitation 2021;161:98-114)', "Gestes qui sauvent — ministère de l'Intérieur, sécurité civile", 'Notices des DAE : position antéro-latérale des électrodes'] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb }); P.pose('couche'); P.tenue('habille');
  P.racine.position.z += 0.85; P.racine.updateMatrixWorld(true);
  const F = P.femme, il = F ? 'elle' : 'il', Il = F ? 'Elle' : 'Il', le = F ? 'la' : 'le', e_ = F ? 'e' : '';
  const tete = P.os('Head'), cou = P.os('Neck'), torse = P.os('Spine2'), bassin = P.os('Hips');
  const t0 = performance.now();
  await K.vers(V3(1.05, 1.35, torse.z + 0.35), V3(0, 0.12, torse.z), 0.01);
  /* ---------- 1. sécurité et conscience ---------- */
  J.etape(0); J.vider('Devant le comptoir', `<p class="fiche">${F ? 'Une cliente' : 'Un client'} d'une soixantaine d'années s'effondre d'un coup devant le comptoir.
${Il} ne bouge plus. Votre collègue est en réserve, un autre client est présent.</p><p>Que faites-vous d'abord ?</p>`);
  await J.choix([{ k: 'stim', t: "Vérifier qu'il n'y a pas de danger, puis lui parler fort et lui secouer doucement les épaules" },
    { k: 'relever', t: `${F ? "L'aider" : "L'aider"} à se relever et ${le} faire asseoir`, pourquoi: "On ne relève pas une personne effondrée : on évalue d'abord sa conscience et sa respiration, au sol." },
    { k: 'eau', t: "Lui donner un verre d'eau sucrée", pourquoi: 'Rien par la bouche chez une personne qui ne répond pas (fausse route).' }], { bon: 'stim' });
  J.vider('Conscience', `<p>Cliquez sur ses épaules pour ${le} stimuler (« Vous m'entendez ? Ouvrez les yeux ! »).</p>`);
  for (;;) { const s = await P.cliquerPeau(); const d = Math.min(s.point.distanceTo(P.os('LeftArm')), s.point.distanceTo(P.os('RightArm')));
    if (d < 0.16) { s.fin(); break; } J.dire('Visez les épaules : on secoue doucement les deux épaules en parlant fort.', 'ko'); }
  const ep = [P.bones.Spine2]; const q0 = ep.map((b) => b.quaternion.clone());
  await K.tween(0.6, (e) => ep.forEach((b, i) => b.quaternion.copy(q0[i]).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), Math.sin(e * Math.PI * 4) * 0.03))));
  ep.forEach((b, i) => b.quaternion.copy(q0[i]));
  J.dire(`${Il} ne réagit pas : ni réponse, ni ouverture des yeux.`, 'info'); J.ok(0); J.fait('vérifie la sécurité, stimule : aucune réaction');
  /* ---------- 2. respiration ---------- */
  J.etape(1); await K.vers(V3(0.55, 0.7, tete.z + 0.25), V3(0, 0.15, tete.z + 0.12), 0.8);
  J.vider('Libérer les voies aériennes', "<p>Une main sur le front, deux doigts sous le menton : basculez la tête en arrière. Cliquez sur son front ou son menton.</p>");
  for (;;) { const s = await P.cliquerPeau(); if (s.point.distanceTo(P.os('Head')) < 0.16) { s.fin(); break; } J.dire('Cliquez sur le front ou le menton.', 'ko'); }
  { const h = P.bones.Head, n = P.bones.Neck, qh = h.quaternion.clone(), qn = n.quaternion.clone();
    await K.tween(0.7, (e) => { h.quaternion.copy(qh).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -0.35 * e)); n.quaternion.copy(qn).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -0.15 * e)); }); }
  J.ok(1); J.fait('bascule prudemment la tête en arrière, menton relevé');
  J.vider('Respiration', `<p>Regardez le ventre et la poitrine, écoutez, sentez le souffle sur votre joue : <b>10 secondes au plus</b>.</p><p class="fiche">${Il} ouvre parfois la bouche, lentement, avec un bruit rauque, très irrégulier.</p>`);
  let gasp = true; (async () => { while (gasp) { await K.attendre(2.6 + Math.random() * 2); if (!gasp) break; await K.tween(0.5, (e) => { P.morph('Jaw_Down', Math.sin(e * Math.PI) * 0.5); P.morph('MouthOpen', Math.sin(e * Math.PI) * 0.4); P.morph('BoucheOuverte', Math.sin(e * Math.PI) * 0.4); }); } })();
  const tR = performance.now();
  await J.choix([{ k: 'non', t: `${Il} ne respire pas normalement : ces mouvements sont des gasps (arrêt cardiaque)` },
    { k: 'oui', t: `${Il} respire : je ${le} mets en position latérale de sécurité`, pourquoi: "Des inspirations rares, lentes et bruyantes (gasps) ne sont pas une respiration normale : c'est un arrêt cardiaque. La PLS, c'est seulement si la respiration est normale." },
    { k: 'pouls', t: 'Je cherche le pouls carotidien pendant 1 minute pour être sûr', pourquoi: "On ne perd pas de temps à chercher le pouls : pas de réaction + pas de respiration normale = arrêt cardiaque. On regarde la respiration 10 secondes au plus." }], { bon: 'non' });
  gasp = false; const dR = (performance.now() - tR) / 1000;
  J.fait(`reconnaît l'arrêt cardiaque (gasps) en ${Math.round(dR)} s`);
  /* ---------- 3. alerter ---------- */
  J.etape(2); J.vider('Alerter', '<p>Et maintenant ?</p>');
  await J.choix([{ k: '15', t: "Crier à l'aide : « Appelez le 15 (ou 112), dites arrêt cardiaque, et apportez le défibrillateur ! » — et rester auprès de lui" },
    { k: 'seul', t: "Aller soi-même chercher le défibrillateur dans la réserve, puis appeler", pourquoi: "Des témoins sont là : on fait appeler et apporter le DAE, et on commence le massage sans attendre. Seul, on appelle d'abord (haut-parleur) puis on masse." },
    { k: 'med', t: 'Appeler son médecin traitant', pourquoi: 'Arrêt cardiaque : SAMU (15) ou 112, qui guide la réanimation au téléphone.' }], { bon: '15' });
  J.ok(2); J.fait('fait appeler le 15 et apporter le DAE, reste auprès de la victime');
  /* ---------- 4. compressions ---------- */
  J.etape(3); await K.vers(V3(0.75, 1.15, torse.z + 0.25), V3(0, 0.12, torse.z - 0.02), 0.8);
  J.vider('Où appuyer ?', '<p>À genoux à côté de la victime. Cliquez l\'endroit où vous posez le talon de la main.</p>');
  let site;
  for (;;) { const s = await P.cliquerPeau(); const p = s.point, dz = p.z - cou.z;   /* tête vers −z : on descend vers les pieds quand z augmente */
    if (Math.abs(p.x) > 0.045) { J.faute('Au milieu du thorax, sur le sternum : pas sur les côtes (fractures, compressions inefficaces).', 'cote'); continue; }
    if (dz < 0.09) { J.faute('Trop haut : on appuie sur la moitié inférieure du sternum, au centre de la poitrine.', 'haut'); continue; }
    if (dz > 0.27) { J.faute("Trop bas : sur l'appendice xiphoïde ou le ventre (foie). Centre de la poitrine, moitié inférieure du sternum.", 'bas'); continue; }
    site = s; s.fin(); break; }
  const mains = mainsMassage(); mains.position.copy(site.point); K.add(mains); K.o.mains = mains;
  J.vider('Profondeur', '<p>Quelle profondeur pour chaque compression (adulte) ?</p>');
  await J.choix([{ k: '5', t: '5 à 6 cm, en relâchant complètement entre deux compressions' }, { k: '2', t: '2 à 3 cm', pourquoi: 'Trop superficiel : 5 à 6 cm chez l\'adulte.' }, { k: '8', t: '8 à 10 cm', pourquoi: 'Trop profond : 5 cm au moins, 6 cm au plus.' }], { bon: '5' });
  J.vider('30 compressions', `<p>Bras tendus, épaules à la verticale des mains. Faites <b>30 compressions</b> : cliquez sur les mains, sur le bouton ou appuyez sur la barre Espace, au rythme de <b>100 à 120 par minute</b> (2 par seconde environ).</p>`);
  const BT = J.boutons([['c', 'Comprimer']]); const temps = [];
  const sp = P.bones.Spine2, qs = sp.quaternion.clone(), m0 = mains.position.clone();
  const comprime = () => { if (temps.length >= 30) return; temps.push(performance.now()); const n = temps.length;
    K.tween(0.22, (e) => { const k = Math.sin(e * Math.PI); mains.position.y = m0.y - 0.05 * k; sp.quaternion.copy(qs).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), 0.05 * k)); });
    const f = n > 3 ? 60000 * (n - 1) / (temps[n - 1] - temps[0]) : 0; J.hud(`${n} / 30${f ? ` · ${Math.round(f)} /min` : ''}`);
    if (n === 30) finC(); };
  let finC; const fini = new Promise((r) => { finC = r; });
  BT.c.onclick = comprime; const offM = K.cible(mains, () => { comprime(); }, 3);
  const touche = (e) => { if (e.code === 'Space') { e.preventDefault(); comprime(); } }; window.addEventListener('keydown', touche);
  await fini; offM(); window.removeEventListener('keydown', touche); BT.c.disabled = true; J.hud('');
  const intervalles = temps.slice(1).map((t, i) => t - temps[i]).sort((a, b) => a - b), med = intervalles[Math.floor(intervalles.length / 2)], freq = 60000 / med;
  if (freq < 100) J.faute(`Rythme trop lent (${Math.round(freq)} /min) : 100 à 120 compressions par minute.`, 'lent');
  else if (freq > 120) J.faute(`Rythme trop rapide (${Math.round(freq)} /min) : au-delà de 120, le cœur n'a pas le temps de se remplir. 100 à 120 par minute.`, 'vite');
  else J.dire(`Rythme : ${Math.round(freq)} compressions par minute. C'est bien.`, 'ok');
  J.ajout('<p>Faut-il faire des insufflations ?</p>');
  await J.choix([{ k: 'oui30', t: "Si l'on est formé et qu'on accepte : 2 insufflations toutes les 30 compressions ; sinon massage seul, sans interruption" },
    { k: 'arret', t: 'Arrêter les compressions pour faire 10 insufflations', pourquoi: "On interrompt le moins possible les compressions : 30 compressions / 2 insufflations, ou massage seul en continu." }], { bon: 'oui30' });
  J.ok(3); J.fait(`commence les compressions au centre du thorax (${Math.round(freq)} /min)`);
  /* ---------- 5. DAE ---------- */
  J.etape(4); const D = defibrillateur(); D.position.set(0.62, 0, cou.z - 0.12); D.rotation.y = -Math.PI / 2; K.add(D); K.o.D = D;
  D.userData.ecran.set('', '#0c1a14');
  J.vider('Le défibrillateur arrive', "<p>L'autre client revient avec le DAE ; votre collègue prend le relais du massage. Mettez l'appareil en marche.</p>");
  await K.vers(V3(1.0, 0.55, cou.z + 0.14), V3(0.62, 0.05, cou.z - 0.12), 0.8);
  for (;;) { const r = await K.clic({ marche: D.userData.marche, choc: D.userData.choc, sachet: D.userData.sachet });
    if (r.cle === 'marche') break;
    if (r.cle === 'choc') J.faute("Le bouton de choc (éclair) ne sert qu'à la fin, quand l'appareil le demande. On allume d'abord le DAE (ou on ouvre le couvercle) : il guide à la voix.", 'choc0');
    else J.dire("D'abord la mise en marche : l'appareil vous guidera ensuite.", 'info'); }
  D.userData.ecran.set('Dénudez la poitrine\nCollez les électrodes'); J.dire('« Dénudez la poitrine du patient. Collez les électrodes comme indiqué sur le schéma. »', 'info');
  J.ok(4); J.fait('met le DAE en marche dès son arrivée');
  /* ---------- 6. thorax ---------- */
  J.etape(5); mains.visible = false; await K.vers(V3(0.6, 0.95, torse.z + 0.05), V3(0, 0.12, torse.z - 0.05), 0.8);
  J.vider('Dénuder la poitrine', `<p>Cliquez sur ${F ? 'son t-shirt' : 'ses vêtements'} pour ${F ? 'le couper (ciseaux du DAE) et retirer le soutien-gorge' : 'les couper ou les ouvrir'}.</p>`);
  for (;;) { const s = await P.cliquerPeau(); if (/Shirt|Sweat|Maillot|Debardeur/i.test(s.mesh.name) && s.point.distanceTo(torse) < 0.3) { s.fin(); break; } J.dire('Cliquez sur le vêtement, au niveau de la poitrine.', 'ko'); }
  P.tenue('thorax');
  /* patch de trinitrine sous la clavicule droite, là où ira l'électrode */
  const pp = P.surface(V3(-0.075, 1, cou.z + (F ? 0.045 : 0.07)), V3(0, -1, 0)); const patch = patchCutane();
  if (pp) { const nn = pp.normal.clone().add(V3(0, 1, 0)).normalize(); patch.position.copy(pp.point).addScaledVector(nn, 0.003); patch.quaternion.setFromUnitVectors(V3(0, 0, 1), nn); K.add(patch); }
  J.vider('Le thorax', `<p class="fiche">Peau moite de sueur. Un patch est collé sous la clavicule droite.</p><p>Préparez la peau, puis validez.</p>`);
  const BP = J.boutons([['pret', 'Thorax prêt : coller les électrodes'], ['essuyer', 'Essuyer la sueur (compresse ou vêtement)']]); let essuye = false, patchOte = !pp;
  BP.essuyer.onclick = () => { essuye = true; BP.essuyer.disabled = true; J.dire('Peau essuyée : les électrodes adhéreront.', 'ok'); };
  const offP = pp ? K.cible(patch, () => { patchOte = true; patch.visible = false; offP(); J.dire("Patch retiré (gants si possible) et peau essuyée à l'endroit du patch.", 'ok'); }, 4) : () => {};
  for (;;) { await J.clic(BP.pret); if (!patchOte) { J.faute("Un patch médicamenteux sous l'électrode gêne le passage du courant et peut brûler : on le retire et on essuie la peau. Cliquez sur le patch.", 'patch'); continue; }
    if (!essuye) J.faute("Peau mouillée : on l'essuie, sinon les électrodes adhèrent mal et le courant passe à la surface.", 'sec'); break; }
  offP(); BP.pret.disabled = true; BP.essuyer.disabled = true; J.ok(5); J.fait("dénude la poitrine, retire le patch et essuie la peau");
  /* ---------- 7. électrodes ---------- */
  J.etape(6); await K.vers(V3(0.25, 1.05, torse.z + 0.22), V3(0.02, 0.12, torse.z - 0.04), 0.8);
  const poser = (couleur, s, k = 1) => { const n = s.normal.clone().addScaledVector(V3(0, 1, 0), k).normalize(), e = electrodeDAE(couleur); e.position.copy(s.point).addScaledVector(n, 0.007); e.quaternion.setFromUnitVectors(V3(0, 0, 1), n);   /* k : la plaque souple suit la forme générale du thorax plutôt que la normale locale (clavicule) */
    const ax = V3(0, 0, -1).addScaledVector(n, -V3(0, 0, -1).dot(n)).normalize(), cur = V3(0, 1, 0).applyQuaternion(e.quaternion); e.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(cur, ax)); K.add(e); return e; };
  /* patiente : sommet de chaque sein (point le plus haut du thorax de chaque côté) — on ne colle pas une électrode sur le sein */
  const sommet = (sg) => { let best = null; for (let x = 0.03; x <= 0.17; x += 0.01) for (let dz = 0.06; dz <= 0.32; dz += 0.01) { const h = P.surface(V3(sg * x, 2, cou.z + dz), V3(0, -1, 0)); if (h && (!best || h.point.y > best.y)) best = h.point.clone(); } return best; };
  const seins = F ? { D: sommet(-1), G: sommet(1) } : null, surSein = (p, c) => seins && seins[c] && p.distanceTo(seins[c]) < 0.05;
  J.vider('Première électrode', "<p>Regardez le schéma sur les électrodes. Cliquez où coller la <b>première</b> (liseré rouge).</p>");
  for (;;) { const s = await P.cliquerPeau(); const p = s.point, dz = p.z - cou.z;
    if (p.x > -0.015) { J.faute("La première se colle à droite du sternum (à gauche de l'écran quand on est face à la tête), sous la clavicule droite.", 'cotered'); continue; }
    if (dz < 0.0 || dz > 0.16 || p.x < -0.19) { J.faute('Sous la clavicule droite, à droite du sternum : ni sur l\'épaule, ni sur le sein.', 'placered'); continue; }
    if (surSein(p, 'D')) { J.faute("Pas sur le sein : l'électrode se colle au-dessus, sous la clavicule droite (sur la peau du thorax, pas sur le tissu mammaire).", 'seinD'); continue; }
    s.fin(); poser(0xd23b2e, s); break; }
  J.vider('Deuxième électrode', "<p>Cliquez où coller la <b>seconde</b> (liseré vert). Faites tourner la vue si besoin.</p>");
  await K.vers(V3(0.95, 0.75, torse.z + 0.35), V3(0.1, 0.1, torse.z + 0.02), 0.8);
  for (;;) { const s = await P.cliquerPeau(); const p = s.point, dz = p.z - cou.z;
    if (p.x < 0.02) { J.faute('La seconde se colle sur le côté gauche du thorax (côté cœur), sous l\'aisselle.', 'cotegreen'); continue; }
    if (p.x > 0.24 || s.point.distanceTo(P.os('LeftArm')) < 0.09) { J.faute("Sur le bras, non : sur le thorax, côté gauche, sous l'aisselle (écartez le bras si besoin).", 'bras'); continue; }
    if (p.x < 0.075 || dz < 0.1) { J.faute("Trop près du sternum ou trop haut : sur le côté gauche, sous l'aisselle, environ 10 cm sous l'aisselle (ligne axillaire moyenne). Le courant doit traverser le cœur.", 'placegreen'); continue; }
    if (dz > 0.34) { J.faute("Trop bas : à hauteur de la pointe du cœur, sous l'aisselle gauche, pas sur le ventre.", 'basgreen'); continue; }
    if (surSein(p, 'G')) { J.faute("Pas sur le sein : sur le côté du thorax, sous l'aisselle, en dehors ou sous le sein gauche.", 'seinG'); continue; }
    s.fin(); poser(0x2e9e4f, s, 0.3); break; }
  J.ok(6); J.fait("colle les électrodes : sous la clavicule droite, côté gauche sous l'aisselle");
  /* ---------- 8. analyse ---------- */
  J.etape(7); await K.vers(V3(1.1, 1.25, torse.z + 0.5), V3(0.15, 0.1, torse.z), 0.8);
  D.userData.ecran.set('Analyse en cours\nNe touchez pas le patient', '#3a2a08'); mains.visible = true;
  J.vider('Analyse', '<p class="fiche">« Analyse du rythme cardiaque en cours. Ne touchez pas le patient. »</p><p>Votre collègue masse encore. Que faites-vous ?</p>');
  await J.choix([{ k: 'ecart', t: '« Stop, on ne le touche plus ! » : tout le monde s\'écarte pendant l\'analyse' },
    { k: 'continue', t: 'On continue le massage pendant l\'analyse pour ne pas perdre de temps', pourquoi: "Les mouvements du massage faussent l'analyse du rythme : personne ne touche la victime pendant l'analyse (quelques secondes)." }], { bon: 'ecart' });
  mains.visible = false; await K.attendre(1.2);
  J.ok(7); J.fait("fait cesser tout contact pendant l'analyse");
  /* ---------- 9. choc ---------- */
  J.etape(8); D.userData.ecran.set('Choc recommandé\nÉcartez-vous !', '#4a0f08'); let cl = true; (async () => { while (cl) { D.userData.clignote(true); await K.attendre(0.35); D.userData.clignote(false); await K.attendre(0.35); } })();
  await K.vers(V3(1.0, 0.6, cou.z + 0.16), V3(0.55, 0.05, cou.z - 0.1), 0.6);
  J.vider('Choc', '<p class="fiche">« Choc recommandé. Écartez-vous du patient. Appuyez sur le bouton orange clignotant. »</p><p>Faites le nécessaire, puis délivrez le choc.</p>');
  const BC = J.boutons([['annonce', '« Écartez-vous ! » : je vérifie que personne ne touche la victime']]); let annonce = false;
  BC.annonce.onclick = () => { annonce = true; BC.annonce.disabled = true; J.dire('Personne ne touche : vous pouvez appuyer.', 'ok'); };
  for (;;) { const r = await K.clic({ choc: D.userData.choc, marche: D.userData.marche });
    if (r.cle === 'marche') { J.faute("Le bouton vert éteint l'appareil ! Le choc se délivre par le bouton orange (éclair).", 'eteint'); continue; }
    if (!annonce) J.faute("Avant d'appuyer : « Écartez-vous ! » et on vérifie que personne ne touche la victime (le courant passerait aussi par elle).", 'annonce');
    break; }
  cl = false; D.userData.clignote(false); BC.annonce.disabled = true;
  { const y0 = P.racine.position.y; await K.tween(0.25, (e) => { P.racine.position.y = y0 + Math.sin(e * Math.PI) * 0.025; }); P.racine.position.y = y0; }
  D.userData.ecran.set('Choc délivré\nCommencez la RCP'); const tc = Math.round((performance.now() - t0) / 1000);
  J.ok(8); J.fait(`délivre un choc ${annonce ? 'après avoir fait écarter tout le monde' : 'sans avoir annoncé « écartez-vous »'} (${tc} s après le début)`);
  /* ---------- 10. après ---------- */
  J.etape(9); await K.vers(V3(1.1, 1.3, torse.z + 0.45), V3(0.1, 0.1, torse.z), 0.8);
  J.vider('Après le choc', '<p>Le choc est délivré. Et maintenant ?</p>');
  await J.choix([{ k: 'rcp', t: "Reprendre immédiatement les compressions (30:2), jusqu'à la prochaine analyse du DAE (2 minutes) ou l'arrivée des secours" },
    { k: 'pouls', t: "Vérifier s'il respire et chercher le pouls avant de reprendre", pourquoi: "On reprend tout de suite le massage : le cœur repart rarement efficace juste après le choc. Le DAE refera l'analyse dans 2 minutes." },
    { k: 'ote', t: 'Retirer les électrodes pour masser plus facilement', pourquoi: 'Les électrodes restent collées et le DAE allumé jusqu\'à l\'arrivée des secours.' }], { bon: 'rcp' });
  mains.visible = true; J.ok(9); J.fait('reprend aussitôt les compressions, électrodes en place, jusqu\'aux secours');
  return J.bilan('arrêt cardiaque devant le comptoir.', { geste: `prend en charge un arrêt cardiaque avec le DAE : ${J.faits.join(' ; ')}`,
    extra: "<p class=\"src\">Ensuite : on alterne 2 minutes de compressions et les analyses du DAE, en changeant de masseur toutes les 2 minutes, jusqu'à l'arrivée des secours ou la reprise d'une respiration normale. Chaque minute sans massage ni défibrillation fait perdre environ 10 % de chances de survie.</p>" });
}
