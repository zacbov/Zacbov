/* Examen otoscopique (oreille droite), en 3D sur le patient du cas assis : préparer l'otoscope (mains, spéculum neuf adapté, lumière),
   installer le patient (tête inclinée vers l'épaule opposée), pression du tragus, traction du pavillon vers le haut et l'arrière
   (adulte), main en appui sur la joue, introduction douce et peu profonde (tiers externe du conduit), lecture de l'image,
   identification (tympan normal, otite moyenne aiguë, otite externe, bouchon de cérumen) et conduite à tenir au comptoir.
   Repères : Collège français d'ORL et de chirurgie cervico-faciale (examen otologique) ; SPILF / SFP / GPIP 2021,
   antibiothérapie des infections ORL (OMA) ; ANSM / HAS, otite externe et bouchon de cérumen (conseils officinaux). */
import { cadre } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { otoscopeModele, dessinTympan, desserte, conduitOreille } from './instruments3d.js';

const DIAG = {
  normal: { nom: 'Tympan normal', vu: 'tympan gris nacré, translucide, manche du marteau visible, triangle lumineux en bas et en avant',
    cat: "Pas d'otite : la douleur peut venir d'ailleurs (dent, articulation de la mâchoire, gorge). Antalgique simple, réorienter si elle persiste ou s'aggrave." },
  otite: { nom: 'Otite moyenne aiguë', vu: 'tympan rouge, bombé, sans triangle lumineux, manche du marteau effacé',
    cat: "Orienter vers le médecin (antibiotique selon l'âge et la gravité) ; paracétamol en attendant ; pas de gouttes auriculaires sans avis médical (tympan peut-être perforé)." },
  externe: { nom: 'Otite externe', vu: 'conduit rouge et gonflé, rétréci, débris blanchâtres ; tympan mal visible ; douleur à la pression du tragus',
    cat: "Orienter vers le médecin (gouttes antibiotiques ± corticoïde) ; antalgique ; oreille au sec (pas de baignade), pas de coton-tige." },
  bouchon: { nom: 'Bouchon de cérumen', vu: 'masse brun-jaune qui obstrue le conduit, tympan invisible',
    cat: "Pas de coton-tige (il tasse le bouchon) ; cérumenolytique seulement si le tympan est connu intact ; retrait par lavage chez le médecin ; consulter en cas de douleur, fièvre ou écoulement." },
};

export async function jouer(hote, o = {}) {
  const TYPE = DIAG[o.tympan] ? o.tympan : ['normal', 'otite', 'externe', 'bouchon'][Math.floor(Math.random() * 4)];
  const J = await cadre(hote, { titre: 'Examen otoscopique', sous: 'oreille droite · patient assis', troisD: true,
    etapes: ["Préparer l'otoscope", 'Installer le patient', 'Pression du tragus', 'Tirer le pavillon', "Tenir l'otoscope", 'Introduire le spéculum', "Lire l'image", 'Conduite à tenir', 'Terminer'],
    sources: ["Collège français d'ORL et de chirurgie cervico-faciale : examen otologique", 'SPILF / SFP / GPIP 2021 : antibiothérapie des infections ORL', 'ANSM / HAS : otite externe, bouchon de cérumen (conseils)'] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb }); P.pose('assis'); P.tenue('habille');
  const F = P.femme, le = F ? 'la' : 'le', Il = F ? 'Elle' : 'Il';
  const des = desserte(K, { x: -0.62, z: 0.32, y: 0.8, l: 0.44, p: 0.32, rot: 0.35 }), yD = des.userData.y;
  const oto = otoscopeModele(); oto.position.set(0, yD + 0.013, 0); oto.rotation.set(-Math.PI / 2, 0, 0); des.add(oto);
  /* oreille droite (côté −x) : point le plus latéral de la tête à hauteur du conduit, trouvé par rayons depuis le côté */
  /* entrée du conduit : conque juste derrière le tragus (instruments3d.js conduitOreille) ; avant, le point le plus latéral de la tête = le bord de l'hélix,
     au-dessus et en arrière du conduit : le spéculum se posait sur le haut du pavillon */
  let C = null;
  const oreille = () => { C = conduitOreille(P, 'droite'); window.__otoE = C && C.p; if (C) return C.p; const h = P.os('Head'); let best = null;
    for (let dy = 0.02; dy <= 0.07; dy += 0.005) for (let dz = -0.03; dz <= 0.03; dz += 0.005) { const s = P.surface(V3(h.x - 0.6, h.y + dy, h.z + dz), V3(1, 0, 0)); if (s && (!best || s.point.x < best.x)) best = s.point.clone(); }
    return best || h.clone().add(V3(-0.075, 0.045, 0)); };
  let E = oreille();
  const voirOreille = (k = 0.8) => K.vers(E.clone().add(V3(-0.34, 0.06, 0.16)), E.clone(), k);
  await K.vers(V3(-0.95, 1.45, 1.25), V3(-0.15, 1.2, 0.1), 0.01);
  /* ---------- 1. préparer ---------- */
  J.etape(0); J.vider('Préparer', `<p class="fiche">${F ? 'Une patiente' : 'Un patient'} se plaint d'une douleur de l'oreille droite depuis deux jours.</p><p>Avant de commencer, qu'est-ce qui est indispensable ?</p>`);
  await J.choix([{ k: 'ok', t: "Friction hydro-alcoolique, spéculum neuf à usage unique, le plus large qui entre sans forcer (adulte : 4 à 5 mm), lumière allumée" },
    { k: 'reuse', t: "Garder le spéculum du patient précédent, il a l'air propre", pourquoi: "Un spéculum neuf (ou désinfecté) pour chaque patient : risque de transmission d'une otite ou d'une mycose." },
    { k: 'petit', t: 'Le plus petit spéculum, pour aller plus loin', pourquoi: "Trop petit, il s'enfonce et fait mal sans montrer davantage : le plus large qui entre sans forcer." }], { bon: 'ok' });
  oto.userData.lampe.intensity = 0.6; J.ok(0); J.fait('mains désinfectées, spéculum neuf adapté, lumière vérifiée');
  /* ---------- 2. installer ---------- */
  J.etape(1); J.vider('Installer', '<p>Comment installez-vous le patient pour examiner son oreille droite ?</p>');
  await J.choix([{ k: 'ok', t: "Assis, tête légèrement inclinée vers l'épaule gauche (opposée), et je me place à sa hauteur" },
    { k: 'debout', t: 'Debout, tête bien droite, je me penche', pourquoi: "Assis et tête inclinée vers l'épaule opposée : le conduit devient plus vertical et l'on voit mieux, sans se contorsionner." },
    { k: 'vers', t: "Tête inclinée vers l'épaule droite", pourquoi: "C'est l'inverse : on incline vers l'épaule opposée à l'oreille examinée." }], { bon: 'ok' });
  { const n = P.bones.Neck, h = P.bones.Head, qn = n.quaternion.clone(), qh = h.quaternion.clone();
    await K.tween(0.8, (e) => { n.quaternion.copy(qn).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), -0.12 * e)); h.quaternion.copy(qh).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), -0.12 * e)); }); }
  P.racine.updateMatrixWorld(true); E = oreille(); await voirOreille(); J.ok(1); J.fait("installe le patient assis, tête inclinée vers l'épaule opposée");
  /* cible invisible sur l'oreille (pavillon et tragus) */
  const zone = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); zone.position.copy(E); zone.userData.ombre = false; K.scene.add(zone);
  /* ---------- 3. tragus ---------- */
  J.etape(2); J.vider('Pression du tragus', "<p>Avant d'introduire quoi que ce soit, appuyez doucement sur le tragus (le petit relief devant le conduit) : cliquez sur l'oreille.</p>");
  await K.clic({ o: zone });
  if (TYPE === 'externe') { J.dire(`« Aïe ! » ${Il} retire la tête : la pression du tragus est très douloureuse.`, 'info'); await K.tween(0.5, (e) => { P.morph('Frown', Math.sin(e * Math.PI) * 0.8); P.morph('Squint', Math.sin(e * Math.PI) * 0.6); }); }
  else J.dire('Pas de douleur à la pression du tragus.', 'info');
  J.ok(2); J.fait(`presse le tragus : ${TYPE === 'externe' ? 'douleur vive' : 'indolore'}`);
  /* ---------- 4. pavillon ---------- */
  J.etape(3); J.vider('Tirer le pavillon', "<p>Pour redresser le conduit, tirez le pavillon : <b>glissez depuis l'oreille</b> dans la bonne direction (patient adulte).</p>");
  const dirDrag = () => new Promise((r) => { const off = K.cible(zone, (e) => { const x0 = e.clientX, y0 = e.clientY; return { up: (ev) => { const dx = ev.clientX - x0, dy = ev.clientY - y0; if (Math.hypot(dx, dy) < 12) return;
    off(); const m = K.cam.matrixWorld.elements, droite = V3(m[0], m[1], m[2]), haut = V3(m[4], m[5], m[6]); r(droite.multiplyScalar(dx).add(haut.multiplyScalar(-dy)).normalize()); } }; }, 4); });
  for (;;) { const d = await dirDrag();
    if (d.y > 0.35 && d.z < 0.15) break;
    if (d.y < -0.2 && d.z < 0) J.faute("Vers le bas et l'arrière, c'est chez le nourrisson et le petit enfant. Chez l'adulte : vers le haut et l'arrière.", 'enfant');
    else J.faute("Chez l'adulte, on tire le pavillon vers le haut et l'arrière (vers l'arrière du crâne) : le conduit, coudé, se redresse.", 'pavillon'); }
  J.dire('Pavillon tiré vers le haut et l\'arrière : le conduit se redresse.', 'ok'); J.ok(3); J.fait("tire le pavillon vers le haut et l'arrière");
  /* ---------- 5. tenue ---------- */
  J.etape(4); J.vider("Tenir l'otoscope", '<p>Comment tenez-vous l\'otoscope ?</p>');
  await J.choix([{ k: 'ok', t: 'Comme un stylo, le tranchant de la main en appui sur la joue du patient : si la tête bouge, l\'otoscope suit' },
    { k: 'libre', t: 'Par le manche, bras tendu, sans toucher le patient', pourquoi: "Sans appui, le moindre mouvement de tête enfonce le spéculum et blesse le conduit : la main s'appuie sur la joue." }], { bon: 'ok' });
  J.ok(4); J.fait("tient l'otoscope comme un stylo, main en appui sur la joue");
  /* ---------- 6. introduire ---------- */
  J.etape(5); const h0 = P.os('Head'), axe = C ? C.axe.clone() : h0.clone().add(V3(0, 0.05, 0.02)).sub(E).normalize().add(V3(0, 0.05, 0.25)).normalize();   /* conduit : vers l'intérieur, en avant et un peu vers le haut (pavillon tiré) */
  oto.removeFromParent(); K.add(oto); { const z = axe.clone().negate(), y = V3(0, 1, 0).addScaledVector(z, -z.y).normalize(), x = y.clone().cross(z); oto.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }   /* spéculum dans l'axe du conduit, manche vers le bas */
  const placer = (cm) => oto.position.copy(E).addScaledVector(axe, cm / 100 - (C ? 0.005 : 0.012));   /* E est au fond de la conque : 1 cm d'introduction ≈ 5 mm dans le conduit */
  window.__oto = { E, oto, axe, placer };
  placer(-2); await K.vers(E.clone().add(V3(-0.2, 0.08, 0.14)), E.clone(), 0.8);
  J.vider('Introduire le spéculum', "<p>Maintenez « Avancer » pour introduire doucement le spéculum, et relâchez dès que vous voyez le fond. On reste dans le tiers externe du conduit (1 cm environ).</p>");
  const BI = J.boutons([['av', 'Avancer (maintenir)'], ['re', 'Reculer'], ['obs', 'Observer', true]]); let prof = -0.6, anim = 0, douleur = false;
  const montre = () => { placer(prof); J.hud(`profondeur : ${Math.max(0, prof).toFixed(1).replace('.', ',')} cm`); };
  BI.av.onpointerdown = () => { const t0 = performance.now(), p0 = prof; anim = 1; const f = () => { if (!anim) return; prof = Math.min(2.4, p0 + (performance.now() - t0) / 1000 * 0.9); montre();
    if (prof > 1.6 && !douleur) { douleur = true; anim = 0; J.faute("Trop profond : le spéculum touche la partie osseuse du conduit, très douloureuse (et le tympan n'est pas loin). On reste dans le tiers externe.", 'profond');
      K.tween(0.5, (e) => { P.morph('Frown', Math.sin(e * Math.PI)); P.morph('Squint', Math.sin(e * Math.PI) * 0.8); }); prof = 1.1; montre(); return; } requestAnimationFrame(f); }; f(); };
  const stop = () => { anim = 0; }; BI.av.onpointerup = stop; BI.av.onpointerleave = stop;
  BI.re.onclick = () => { prof = Math.max(-0.6, prof - 0.4); montre(); }; montre();
  for (;;) { await J.clic(BI.obs); if (prof < 0.5) { J.dire("Vous ne voyez que l'entrée du conduit : avancez encore un peu.", 'info'); continue; } break; }
  Object.values(BI).forEach((b) => (b.disabled = true)); J.hud(''); J.ok(5); J.fait(`introduit le spéculum à ${prof.toFixed(1).replace('.', ',')} cm${douleur ? ' (trop loin au premier essai)' : ''}`);
  /* ---------- 7. lire ---------- */
  J.etape(6); J.vider("Ce que vous voyez", '');
  const cv = J.ajout('<canvas width="300" height="300" style="width:100%;max-width:300px;display:block;margin:.4rem auto;border-radius:50%"></canvas>'); dessinTympan(cv, 300, TYPE, Math.min(1, prof / 1.0));
  J.ajout('<p>Quel est votre diagnostic ?</p>');
  const autres = Object.keys(DIAG).filter((k) => k !== TYPE);
  await J.choix([TYPE, ...autres].sort(() => Math.random() - 0.5).map((k) => ({ k, t: DIAG[k].nom, pourquoi: k === TYPE ? '' : `Ce n'est pas ${DIAG[k].nom.toLowerCase()} : ${DIAG[k].vu}. Ici : ${DIAG[TYPE].vu}.` })), { bon: TYPE });
  J.dire(`${DIAG[TYPE].nom} : ${DIAG[TYPE].vu}.`, 'ok'); J.ok(6); J.fait(`lit l'otoscopie : ${DIAG[TYPE].nom.toLowerCase()}`);
  /* ---------- 8. conduite ---------- */
  J.etape(7); J.ajout('<p>Que conseillez-vous ?</p>');
  const FAUX = { normal: "Gouttes auriculaires antibiotiques en vente libre et revenir dans une semaine", otite: "Gouttes auriculaires antalgiques sans avis médical, et attendre que ça passe", externe: "Nettoyer le conduit au coton-tige et continuer la piscine", bouchon: "Retirer le bouchon au coton-tige ou à la pince, au comptoir" };
  const opts = [{ k: 'ok', t: DIAG[TYPE].cat }, { k: 'f1', t: FAUX[TYPE], pourquoi: 'Non : ' + DIAG[TYPE].cat }, { k: 'f2', t: "Rien à faire, c'est normal d'avoir mal à l'oreille", pourquoi: "Une douleur d'oreille se prend en charge : " + DIAG[TYPE].cat }].sort(() => Math.random() - 0.5);
  await J.choix(opts, { bon: 'ok' }); J.ok(7); J.fait('conseil : ' + DIAG[TYPE].cat);
  /* ---------- 9. terminer ---------- */
  J.etape(8); J.ajout('<p>Pour finir ?</p>');
  await J.choix([{ k: 'ok', t: 'Retirer doucement, jeter le spéculum, désinfecter l\'otoscope et se frictionner les mains ; noter ce que l\'on a vu' },
    { k: 'gauche', t: "Examiner aussitôt l'oreille gauche avec le même spéculum", pourquoi: "On change de spéculum entre les deux oreilles (et l'on commence par l'oreille saine), pour ne pas transporter une infection." }], { bon: 'ok' });
  placer(-3); J.ok(8); J.fait('retire, jette le spéculum, se désinfecte les mains');
  return J.bilan(`otoscopie de l'oreille droite : ${DIAG[TYPE].nom.toLowerCase()}.`, { geste: `examine l'oreille droite à l'otoscope : ${J.faits.join(' ; ')}`, extra: `<p class="src">Chez l'enfant de moins de 3 ans, on tire le pavillon vers le bas et l'arrière. Une otoscopie au comptoir oriente le conseil ; le diagnostic d'otite et la décision d'antibiotique reviennent au médecin.</p>` });
}
