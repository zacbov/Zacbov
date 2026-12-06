/* Stylo d'adrénaline, en 3D, sur le patient : reconnaître l'anaphylaxie (urticaire, lèvres), retirer le capuchon de sécurité
   sans toucher l'embout, cliquer la face externe du tiers moyen de la cuisse (à travers le jean), poser le stylo et le maintenir
   10 s, appeler le 15, installer (assis s'il respire mal), 2e stylo à 5–15 min sans amélioration.
   Repères : ANSM, brochure Anapen (2025) ; EMA, auto-injecteurs d'adrénaline. Maintien 10 s : Anapen, Jext (voir la notice). */
import { cadre, attendre } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { comptoir, styloAdre } from './instruments3d.js';

export async function jouer(hote, o = {}) {
  const J = await cadre(hote, { titre: "Stylo d'adrénaline", sous: 'anaphylaxie au comptoir', troisD: true,
    etapes: ['Reconnaître', 'Retirer le capuchon de sécurité', "Choisir le point d'injection", 'Piquer et maintenir 10 s', 'Appeler et installer', 'Surveiller : 2e stylo ?'],
    sources: ['ANSM, brochure Anapen (avril 2025)', "EMA, auto-injecteurs d'adrénaline (article 31, annexe III)"] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb }); P.pose('debout'); P.tenue('habille');
  const hy = P.os('Hips').y, cpt = comptoir(K, hy - 0.06, 0.55), yT = cpt.userData.y;
  /* urticaire : plaques sur le cou et le visage */
  const hd = P.os('Head'), neck = P.os('Neck');
  for (let i = 0; i < 16; i++) { const y = neck.y - 0.02 + Math.random() * (hd.y - neck.y + 0.04), x = (Math.random() - 0.5) * 0.1; const s = P.surface(V3(x, y, 1), V3(0, 0, -1)); if (!s) continue;
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.004 + Math.random() * 0.006, 16), new THREE.MeshStandardMaterial({ color: 0xd9534f, transparent: true, opacity: 0.55, depthWrite: false })); m.position.copy(s.point).addScaledVector(s.normal, 0.0008); m.lookAt(s.point.clone().add(s.normal)); K.add(m); (y > hd.y - 0.04 ? P.bones.Head : P.bones.Neck).attach(m); }
  P.morph('BrowsDown_Left', 0.5); P.morph('BrowsDown_Right', 0.5); P.morph('MouthOpen', 0.25);
  const st = styloAdre(); st.position.set(0.05, yT + 0.012, 0.5); K.add(st); Object.assign(K.o, { st });
  await K.vers(V3(0.15, hd.y + 0.02, 1.05), V3(0, hd.y - 0.12, 0.05), 0.01);
  const t0 = performance.now();
  /* ---------- 1. reconnaître ---------- */
  const F = P.femme, il = F ? 'elle' : 'il', Il = F ? 'Elle' : 'Il', e_ = F ? 'e' : '';
  J.etape(0); J.vider('Au comptoir', `<p class="fiche">${F ? 'Femme' : 'Homme'}, piqué${e_} par une guêpe il y a 5 minutes.
« J'ai les lèvres qui gonflent… ça me serre la gorge… »
Plaques rouges qui démangent sur le cou, voix rauque,
sifflement ; ${il} pâlit et se tient au comptoir.
${Il} a dans sa poche un stylo d'adrénaline prescrit.</p><p>Que se passe-t-il ?</p>`);
  await J.choix([{ k: 'ana', t: '<b>Anaphylaxie</b> (peau + respiration après une piqûre) : adrénaline tout de suite' },
    { k: 'anti', t: "Réaction allergique : un antihistaminique et on attend", pourquoi: "Lèvres qui gonflent, gorge qui serre, sifflement : anaphylaxie. L'antihistaminique ne traite ni l'œdème des voies aériennes ni le choc : adrénaline IM sans attendre." },
    { k: 'vagal', t: "Malaise vagal : l'allonger, jambes surélevées, et surveiller", pourquoi: "Un malaise vagal ne donne ni urticaire, ni œdème, ni sifflement : ici, c'est une anaphylaxie." }], { bon: 'ana' });
  J.ok(0); J.fait("reconnaît une anaphylaxie après piqûre de guêpe");
  /* ---------- 2. capuchon ---------- */
  J.etape(1); const main = V3(0.05, yT + 0.12, 0.75); await K.tween(0.5, (e) => st.position.lerpVectors(V3(0.05, yT + 0.012, 0.5), main, e)); st.rotation.y = 0.25;
  await K.vers(V3(0.1, yT + 0.24, 1.22), main, 0.6);
  J.vider('Le stylo', "<p>Tenez-le dans le poing, embout orange vers le bas. Cliquez la partie qu'on retire avant l'injection.</p>");
  for (;;) { const r = await K.clic({ cap: st.userData.cap, emb: st.userData.emb }); if (r.cle === 'cap') break; J.faute("Jamais le pouce ni les doigts sur l'embout orange : c'est par là que sort l'aiguille (injection accidentelle dans le doigt). On retire le capuchon de sécurité, à l'autre bout.", 'pouce'); }
  const c0 = st.userData.cap.position.clone(); await K.tween(0.5, (e) => { st.userData.cap.position.x = c0.x + e * 0.06; st.userData.cap.position.y = -e * 0.03; }); st.userData.cap.visible = false;
  J.ok(1); J.fait("retire le capuchon de sécurité sans toucher l'embout");
  /* ---------- 3. site ---------- */
  J.etape(2); st.visible = false;
  const hanche = P.os('LeftUpLeg'), genou = P.os('LeftLeg'), mil = hanche.clone().lerp(genou, 0.5);
  await K.vers(mil.clone().add(V3(0.55, 0.12, 0.6)), mil, 0.9);
  J.vider('Où piquer ?', `<p>${Il} porte un jean. Cliquez l'endroit de l'injection sur sa cuisse gauche (à l'écran, à droite).</p>`);
  const B0 = J.boutons([['enlever', "Lui enlever d'abord son jean"]]); B0.enlever.onclick = () => J.faute("Perte de temps : l'auto-injecteur s'utilise à travers les vêtements (jean, vêtement léger). On évite seulement les poches et les coutures épaisses.", 'jean');
  let site;
  for (;;) { const s = await P.cliquerPeau(); s.fin(); const p = s.point, ax = genou.clone().sub(hanche), L = ax.length(); ax.normalize();
    const t = p.clone().sub(hanche).dot(ax) / L, rad = p.clone().sub(hanche).sub(ax.clone().multiplyScalar(t * L));
    if (p.y > hanche.y + 0.06 || t < 0.12) { J.faute("Pas dans la fesse ni la hanche : la cuisse, face externe (antérolatérale), au tiers moyen.", 'fesse'); continue; }
    if (t > 0.82 || p.y < genou.y) { J.faute("Trop bas : au genou ou à la jambe, peu de muscle. Tiers moyen de la cuisse, face externe.", 'genou'); continue; }
    if (t < 0.0 || Math.abs(p.x) < 0.02) { J.dire('Visez la cuisse.', 'ko'); continue; }
    const ext = rad.x / (Math.hypot(rad.x, rad.z) || 1), avant = rad.z / (Math.hypot(rad.x, rad.z) || 1);
    if (ext < -0.25) { J.faute("Face interne de la cuisse : vaisseaux et nerfs, risque d'injection intravasculaire. On pique la face externe (antérolatérale).", 'interne'); continue; }
    if (avant < -0.3) { J.faute('Face postérieure : on pique la face externe/antérolatérale, accessible même assis.', 'arriere'); continue; }
    site = s; break; }
  B0.enlever.disabled = true; const hs = K.halo(site.point, 0.012, 0x2f6f5e); J.ok(2); J.fait("vise la face externe du tiers moyen de la cuisse, à travers le jean");
  /* ---------- 4. piquer et maintenir ---------- */
  J.etape(3); J.vider('Injection', "<p>Le stylo se pose perpendiculaire à la cuisse. <b>Maintenez</b> le stylo appuyé (cliquez dessus et gardez enfoncé) : comptez 10 secondes.</p>");
  const n = site.normal.clone(); st.visible = true; st.rotation.set(0, 0, 0); st.quaternion.setFromUnitVectors(V3(-1, 0, 0), n.clone().negate());
  const p0 = site.point.clone().addScaledVector(n, 0.17), p1 = site.point.clone().addScaledVector(n, 0.088);
  st.position.copy(p0); await K.tween(0.6, (e) => st.position.lerpVectors(p0, p1, e));
  J.cap('Maintenez appuyé sur le stylo'); let clic = false;
  const ms = await K.maintenir(st, (t) => { if (!clic && t > 150) { clic = true; st.userData.aig.visible = true; J.dire("« Clic » : l'injection a commencé. On ne relâche pas.", 'info'); } J.hud(`maintien ${(t / 1000).toFixed(1).replace('.', ',')} s / 10`); });
  J.hud(''); J.cap(''); await K.tween(0.5, (e) => st.position.lerpVectors(p1, p0, e));
  if (ms < 9500) J.faute(`Stylo retiré après ${(ms / 1000).toFixed(1).replace('.', ',')} s : on le maintient 10 secondes (Anapen, Jext ; selon la notice) pour que toute la dose passe, puis on masse doucement.`, 'dix');
  else J.dire('10 secondes : retirez lentement et massez doucement le point d\'injection.', 'ok');
  const h = new Date(); J.ok(3); J.fait(`injecte l'adrénaline (maintien ${Math.round(ms / 1000)} s) à ${h.getHours()} h ${String(h.getMinutes()).padStart(2, '0')}, ${Math.round((performance.now() - t0) / 1000)} s après le début`);
  /* ---------- 5. ensuite ---------- */
  J.etape(4); st.visible = false; hs.userData.off(); cpt.visible = false; await K.vers(V3(1.1, 1.3, 2.5), V3(0, 0.9, 0), 0.8);
  J.vider('Ensuite', '<p>Première chose à faire maintenant ?</p>');
  await J.choix([{ k: '15', t: 'Appeler le 15 (ou 112) : « choc anaphylactique, adrénaline injectée à telle heure »' },
    { k: 'voiture', t: "L'accompagner à pied jusqu'à sa voiture pour aller aux urgences", pourquoi: "Le faire marcher ou se lever peut provoquer un arrêt circulatoire : on appelle le 15 et il reste allongé ou assis." },
    { k: 'boire', t: "Lui donner un verre d'eau sucrée", pourquoi: 'Rien par la bouche : œdème de la gorge, risque de fausse route.' }], { bon: '15' });
  J.ajout(`<p>${Il} respire mal et préfère rester assis${e_}. Comment l'installer ?</p>`);
  await J.choix([{ k: 'assis', t: "Assis, puisqu'il a du mal à respirer (sinon allongé, jambes surélevées) ; ne jamais le relever brusquement" },
    { k: 'debout', t: 'Debout, appuyé au comptoir, pour mieux respirer', pourquoi: "Debout, la tension s'effondre : allongé jambes surélevées, ou assis s'il respire mal ; PLS s'il perd connaissance." }], { bon: 'assis' });
  cpt.visible = false; const tab = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), new THREE.MeshStandardMaterial({ color: 0x4a4f57 })); tab.position.set(0, 0.475, -0.05); K.add(tab); P.pose('assis');
  J.ok(4); J.fait("appelle le 15, l'installe assis (gêne respiratoire), ne le laisse pas seul");
  /* ---------- 6. 5 minutes plus tard ---------- */
  J.etape(5); J.vider('5 minutes plus tard', `<p class="fiche">Toujours le sifflement, les lèvres restent gonflées.\nLe SAMU est en route. ${Il} a un 2e stylo.</p><p>Que faites-vous ?</p>`);
  await J.choix([{ k: '2e', t: "Deuxième stylo (dans l'autre cuisse) : pas d'amélioration 5 à 15 minutes après la première injection" },
    { k: 'att', t: 'Attendre le SAMU sans rien faire de plus', pourquoi: "Sans amélioration (ou en cas d'aggravation) 5 à 15 minutes après la 1re dose, on injecte le 2e auto-injecteur." }], { bon: '2e' });
  J.ok(5); J.fait('2e stylo à 5 min faute d\'amélioration');
  return J.bilan('anaphylaxie après piqûre de guêpe.', { geste: `prend en charge une anaphylaxie au comptoir : ${J.faits.join(' ; ')}`, extra: '<p class="src">Après : surveillance médicale de plusieurs heures (réaction biphasique), renouveler les deux stylos, consultation allergologique.</p>' });
}
