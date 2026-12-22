/* Mesure de la tension, en 3D : patient assis, on corrige son installation en cliquant sur lui (dos, jambes croisées,
   manche), on choisit le brassard sur la desserte selon le tour de bras, on le fait glisser sur le bras (bord inférieur 2–3 cm
   au-dessus du pli du coude), on règle la hauteur de l'accoudoir (milieu du bras au niveau du cœur), repos, silence,
   3 mesures sur le tensiomètre, moyenne des deux dernières.
   Repères : SFHTA / SFC, « Recommandations sur la mesure de la pression artérielle » (2021). Les écarts simulés (mmHg) sont des
   ordres de grandeur pédagogiques ; la recommandation donne le sens de chaque erreur (bras sous le cœur : ≈ 0,8 mmHg/cm). */
import { cadre, attendre, clamp, fr } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { tensiometre, brassard, desserte, fauteuilSoins } from './instruments3d.js';

export async function jouer(hote, o = {}) {
  const PAS = o.pas || 142, PAD = o.pad || 88, TOUR = o.tourBras || [24, 29, 34, 36][Math.floor(Math.random() * 4)];
  const J = await cadre(hote, { titre: 'Mesure de la tension', sous: `tensiomètre automatique au bras · tour de bras ${TOUR} cm`, troisD: true,
    etapes: ['Installer le patient', 'Choisir le brassard', 'Placer le brassard', 'Bras au niveau du cœur', 'Repos 3 à 5 minutes', 'Trois mesures, sans parler', 'Retenir la valeur'],
    sources: ['SFHTA / SFC, « Recommandations sur la mesure de la pression artérielle » (2021)'] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb });
  const E = { croise: true, dos: false, manche: true, taille: null, bord: null, dh: 0, repos: false, parle: false };
  const pos = (m, v) => { m.position.copy(v); return m; };
  const M = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...x });
  /* fauteuil de soins avec accoudoir gauche réglable (le bras repose dessus), desserte à côté pour le tensiomètre et les brassards */
  const fauteuil = fauteuilSoins(K); let haut = 0.66;
  const des = desserte(K, { x: 0.72, z: 0.28, y: 0.8, l: 0.46, p: 0.34, rot: -0.35 }), yD = des.userData.y;
  const tens = tensiometre(); tens.position.set(0.02, yD + 0.012, -0.06); tens.rotation.y = 0.5; des.add(tens);
  const coeurL = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.004), new THREE.MeshBasicMaterial({ color: 0xb03a2e, transparent: true, opacity: 0.7, depthTest: false })); coeurL.renderOrder = 8; K.add(coeurL);
  const poseTout = () => {
    P.pose(E.croise ? 'assis_croise' : 'assis');
    if (!E.dos) P.orienter('Spine', 'Spine1', V3(0, 1, 0.3));
    /* bras gauche posé sur l'accoudoir : avant-bras à plat sur le coussin, coude en arrière, main à plat au bout */
    const S = P.os('LeftArm'), Lu = S.distanceTo(P.os('LeftForeArm')), ty = haut + 0.04;
    const dy = clamp(ty - S.y, -Lu * 0.98, Lu * 0.2), dx = Math.min(0.09, Math.sqrt(Math.max(0, Lu * Lu - dy * dy)) * 0.6), dz = Math.sqrt(Math.max(0.0004, Lu * Lu - dx * dx - dy * dy));
    P.orienter('LeftArm', 'LeftForeArm', V3(dx, dy, dz * 0.55));
    P.orienter('LeftForeArm', 'LeftHand', V3(0.03, -0.02, 1)); P.orienter('LeftHand', 'LeftHandMiddle1', V3(0.02, -0.12, 1));
    const el = P.os('LeftForeArm'), sh = P.os('LeftArm'); fauteuil.userData.setH(el.y - 0.036); const bras = fauteuil.userData.coussin.parent; bras.position.x = el.x; bras.position.z = el.z - 0.05 - 0.08;
    const coeur = sh.y - 0.15; coeurL.position.set(0.2, coeur, el.z + 0.05);
    E.dh = ((sh.y + el.y) / 2 - coeur) * 100; J.hud(`milieu du bras : ${Math.abs(E.dh) < 0.6 ? 'au niveau du cœur' : fr(Math.abs(E.dh), 0) + ' cm ' + (E.dh < 0 ? 'sous le cœur' : 'au-dessus')}`);
    poserBrassard();
  };
  let brass = null, sa = 0.05, fixe = false;
  const axe = () => { const S = P.os('LeftArm'), C = P.os('LeftForeArm'); return { S, C, u: C.clone().sub(S).normalize(), L: S.distanceTo(C) }; };
  const majTuyau = () => { const t = K.o.tuyau; if (!t || !brass) return; const a = brass.userData.embout.getWorldPosition(V3(0, 0, 0)), b = tens.userData.prise.getWorldPosition(V3(0, 0, 0)), m = a.clone().lerp(b, 0.5); m.y = Math.min(a.y, b.y) - 0.12;   /* tuyau du brassard au tensiomètre, qui pend entre les deux */
    t.geometry.dispose(); t.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().add(V3(0, 0.03, 0.02)), m, b.clone().add(V3(-0.04, 0, 0)), b]), 48, 0.0028, 8); };
  const poserBrassard = () => { if (!brass) return; setTimeout(majTuyau, 0); const { S, u, L } = axe(), w = brass.userData.w; if (fixe) sa = L - w / 2 - E.bord / 100; sa = clamp(sa, w / 2, L - w / 2);
    brass.position.copy(S).addScaledVector(u, sa); { const zz = V3(-0.5, 0, 1); zz.addScaledVector(u, -zz.dot(u)).normalize(); const xx = V3(0, 0, 0).crossVectors(u, zz); brass.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, u, zz)); }   /* repère « artère » sur la face interne, en avant */ E.bord = (L - sa - w / 2) * 100; };
  P.tenue('habille'); poseTout();
  await K.vers(V3(0.95, 1.25, 1.35), V3(0.15, 0.85, 0.05), 0.01);
  /* ---------- 1. installer ---------- */
  J.etape(0); J.vider('Installer', '<p>Le patient vient de s\'asseoir. Corrigez son installation en cliquant sur lui : son <b>dos</b> (il se penche en avant), ses <b>jambes</b> (croisées), sa <b>manche</b> (le brassard se met sur le bras nu). Puis validez.</p>');
  const nomMesh = (h) => h.object.name.replace(/\.\d+$/, '');
  const offP = K.cible(P.racine, (e) => { const h = K.rayon(e).intersectObjects(P.meshes.filter((m) => m.visible), false)[0]; if (!h) return null; return { up: () => {
    const y = h.point.y, n = nomMesh(h), bras = h.point.x > 0.12 && y > 0.75;
    if (bras && E.manche) { E.manche = false; P.tenue('bras'); J.dire('Manche retirée : bras nu, sans manche roulée qui serre.'); }
    else if (y < 0.62 && /Pants|Shoes|CorpsBas|Body/.test(n) && E.croise) { E.croise = false; poseTout(); J.dire('Jambes décroisées, pieds à plat.'); }
    else if (y > 0.75 && !bras && !E.dos) { E.dos = true; poseTout(); J.dire('Dos appuyé contre le dossier.'); }
    poseTout(); } }; }, -1);
  const B1 = J.boutons([['v', 'Installation terminée', true]]); await J.clic(B1.v); B1.v.disabled = true; offP();
  if (!E.dos) J.faute('Dos non appuyé : la pression diastolique est surestimée. Dos contre le dossier.', 'dos');
  if (E.croise) J.faute('Jambes croisées : la pression mesurée augmente. Jambes décroisées, pieds à plat.', 'jambes');
  if (E.manche) J.faute('Brassard sur la manche (ou manche roulée qui serre) : mesure faussée. Bras nu.', 'manche');
  E.dos = true; E.croise = false; E.manche = false; P.tenue('bras'); poseTout(); J.ok(0);
  /* ---------- 2. brassard ---------- */
  J.etape(1); await K.vers(V3(0.95, yD + 0.42, 0.95), V3(0.7, yD, 0.28), 0.7);
  J.vider('Brassard', `<p>Tour de bras mesuré à mi-bras : <b>${TOUR} cm</b>. Cliquez le bon brassard sur la desserte (les plages sont imprimées dessus).</p>`);
  const TA = [['S', 17, 22, 0.1, 0.035, 0x6aa0c8], ['M', 22, 32, 0.13, 0.048, 0x28527a], ['L', 32, 42, 0.16, 0.062, 0x1d3a5a]], choix = {};
  TA.forEach(([k, a, b, w, r, c], i) => { const g = brassard(w, r, c); g.rotation.z = Math.PI / 2; g.position.set(-0.12 + i * 0.105, yD + 0.012 + r, 0.07); g.userData.w = w; g.userData.r = r; des.add(g); choix[k] = g;
    const lab = K.texte(0.07, 0.02, (x, W, H) => { x.fillStyle = '#fff'; x.font = `bold ${H * 0.6}px monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${k} ${a}–${b} cm`, W / 2, H / 2); }); lab.position.set(-0.12 + i * 0.105, yD + 0.016 + 2 * r + 0.012, 0.07); lab.rotation.x = -Math.PI / 2; lab.rotation.z = Math.PI / 2; des.add(lab); g.userData.lab = lab; });
  K.o.choix = choix; K.o.coussin = fauteuil.userData.coussin;
  const bonne = TA.find((t) => TOUR >= t[1] && TOUR < t[2])?.[0] || 'L';
  const r = await K.clic(choix); E.taille = r.cle; const ib = TA.findIndex((t) => t[0] === bonne), ic = TA.findIndex((t) => t[0] === r.cle);
  if (ic < ib) J.faute(`Brassard trop petit pour ${TOUR} cm : il surestime la pression.`, 'petit'); else if (ic > ib) J.faute(`Brassard trop grand pour ${TOUR} cm : il sous-estime la pression.`, 'grand'); else J.dire('Brassard adapté au tour de bras.', 'ok');
  for (const [k, g] of Object.entries(choix)) { if (k !== r.cle) { g.visible = false; g.userData.lab.visible = false; } else g.userData.lab.visible = false; }
  brass = choix[r.cle]; K.scene.attach(brass); K.o.brass = brass; brass.rotation.set(0, 0, 0); const rb = (() => { const { S, C, u } = axe(), M0 = S.clone().lerp(C, 0.62); let t = 0, n = 0;   /* rayon réel du bras à l'endroit du brassard (lancer de rayons sur la peau) */
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, d = V3(Math.cos(a), 0, Math.sin(a)); d.addScaledVector(u, -d.dot(u)).normalize(); const h = P.surface(M0.clone().addScaledVector(d, 0.2), d.clone().negate(), (m) => /Corps|Body/.test(m.name)); if (h) { const r0 = h.point.clone().sub(M0); r0.addScaledVector(u, -r0.dot(u)); if (r0.length() < 0.09) { t += r0.length(); n++; } } }
    return (n ? t / n : 0.045) + 0.006; })(); brass.userData.b.scale.set(rb / brass.userData.r, 1, rb / brass.userData.r); brass.children[1].position.z = rb + brass.userData.e + 0.001; brass.userData.embout.position.z = rb + brass.userData.e;
  const tuyau = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x3a4652, roughness: 0.5 })); K.add(tuyau); K.o.tuyau = tuyau; sa = brass.userData.w / 2 + 0.005; J.ok(1);
  /* ---------- 3. placer ---------- */
  J.etape(2); poserBrassard(); const { S: S0, C: C0 } = axe(); await K.vers(S0.clone().lerp(C0, 0.5).add(V3(0.7, 0.15, 0.55)), S0.clone().lerp(C0, 0.5), 0.7);
  J.vider('Placer le brassard', "<p>Faites glisser le brassard le long du bras : bord inférieur <b>2 à 3 cm au-dessus du pli du coude</b>, repère blanc (« artère ») sur la face interne.</p>");
  K.cible(brass, (e) => { if (fixe) return null; return { move: (ev) => { const { S, u } = axe(), pl = K.planVue(brass.position), p = K.surPlan(ev, pl); if (!p) return; sa = p.sub(S).dot(u); poserBrassard(); J.cap(`bord inférieur à ${fr(Math.max(0, E.bord), 1)} cm du pli du coude`); } }; }, 4);
  J.cap(`bord inférieur à ${fr(Math.max(0, E.bord), 1)} cm du pli du coude`);
  const B3 = J.boutons([['v', 'Brassard placé', true]]);
  if (window.__AUTO) { let best = sa, bd = 1e9; for (let x = -0.1; x < 0.45; x += 0.002) { sa = x; poserBrassard(); const d = Math.abs(E.bord - 2.5); if (d < bd) { bd = d; best = x; } } sa = best; poserBrassard(); setTimeout(() => B3.v.onclick(), 900); }   /* mode d'essai */
  await new Promise((res) => { B3.v.onclick = () => { if (E.bord < 1.5 || E.bord > 3.5) { J.faute(`Bord inférieur à ${fr(E.bord, 1)} cm du pli du coude : on le place à 2–3 cm au-dessus, centré sur l'artère humérale.`, 'place'); return; } res(); }; });
  fixe = true; B3.v.disabled = true; J.cap(''); J.ok(2); J.fait(`brassard ${E.taille} posé à ${fr(E.bord, 1)} cm du pli du coude`);
  /* ---------- 4. hauteur ---------- */
  J.etape(3); await K.vers(V3(1.05, 1.0, 0.6), V3(0.2, 0.92, 0.15), 0.7); poseTout();
  J.vider('Hauteur du bras', '<p>Le milieu du bras doit être au niveau du cœur (ligne rouge). Montez ou descendez l\'accoudoir : faites glisser son coussin vers le haut ou le bas (on peut aussi caler le bras avec un coussin).</p>');
  let ok4 = false; K.cible(fauteuil.userData.coussin, (e) => { if (ok4) return null; const y0 = e.clientY, h0 = haut; return { move: (ev) => { haut = clamp(h0 - (ev.clientY - y0) * 0.0012, 0.55, P.os('LeftArm').y - 0.04); poseTout(); } }; }, 4);
  const B4 = J.boutons([['v', 'Hauteur réglée', true]]); if (window.__AUTO) { let best = haut, bd = 1e9; for (let h = 0.55; h < P.os('LeftArm').y - 0.04; h += 0.005) { haut = h; poseTout(); if (Math.abs(E.dh) < bd) { bd = Math.abs(E.dh); best = h; } } haut = best; poseTout(); } await J.clic(B4.v); B4.v.disabled = true; ok4 = true;
  if (Math.abs(E.dh) > 2.5) J.faute(`Milieu du bras à ${fr(Math.abs(E.dh), 0)} cm ${E.dh < 0 ? 'sous le cœur : la pression est surestimée' : 'au-dessus du cœur : la pression est sous-estimée'} (≈ 0,8 mmHg par cm, effet de la colonne de sang).`, 'hauteur');
  else J.dire('Bras soutenu, milieu au niveau du cœur.', 'ok');
  coeurL.visible = false; J.ok(3);
  /* ---------- 5. repos ---------- */
  J.etape(4); J.vider('Repos', "<p>Il vient d'entrer en se pressant. Maintenant ?</p>");
  const rep = await J.choix([{ k: 'att', t: 'Le laisser assis au calme 3 à 5 minutes avant la première mesure' }, { k: 'go', t: 'Mesurer tout de suite pour ne pas le faire attendre' }], { unique: true });
  if (rep.k === 'go') J.faute('Mesure sans repos : la pression est surestimée. 3 à 5 minutes assis au calme (ni café, ni tabac, ni effort dans les 30 minutes).', 'repos');
  else { E.repos = true; J.cap('Repos… (accéléré)'); await attendre(1500); J.cap(''); }
  J.ok(4);
  /* ---------- 6. trois mesures ---------- */
  J.etape(5); { const tp = tens.getWorldPosition(V3(0, 0, 0)); await K.vers(tp.clone().add(V3(0.12, 0.32, 0.38)), tp.clone().add(V3(-0.08, 0.02, 0)), 0.6); }
  J.vider('Trois mesures', '<p>Lancez les mesures sur le tensiomètre. Une minute entre chacune ; ni le patient ni vous ne parlez.</p><div class="fiche" id="tm"></div>');
  const fiche = J.co.querySelector('#tm'), ec = tens.userData.ecran;
  const biais = () => { let s = 0, d = 0; if (!E.repos) { s += 8; d += 4; } if (Math.abs(E.dh) > 2.5) { s -= E.dh * 0.8; d -= E.dh * 0.8; }
    const k = ic - ib; if (k < 0) { s += 8 * -k; d += 5 * -k; } if (k > 0) { s -= 4 * k; d -= 3 * k; } if (E.parle) { s += 7; d += 5; } return [s, d]; };
  const mes = [];
  for (let i = 0; i < 3; i++) {
    const B = J.boutons([['m', `Mesure ${i + 1}`, true]]); await J.clic(B.m); B.m.disabled = true;
    if (i === 1) { J.ajout('<p class="msg info">Le patient : « Vous savez, mon médecin dit toujours que… »</p>'); const rr = await J.choix([{ k: 'chut', t: 'Lui demander gentiment de ne pas parler pendant la mesure' }, { k: 'rep', t: 'Lui répondre, pour être aimable' }], { unique: true }); if (rr.k === 'rep') { E.parle = true; J.faute('Conversation pendant la mesure : parler fait monter la pression. On mesure en silence.', 'parle'); } }
    await K.tween(1.4, (e) => { const g = 1 + 0.18 * Math.sin(Math.min(1, e * 1.4) * Math.PI); brass.userData.b.scale.x = brass.userData.b.scale.z = rb / brass.userData.r * g; ec.set(String(Math.round(160 * Math.min(1, e * 1.6))), '', ''); });
    const [bs, bd] = biais(), s = Math.round(PAS + bs + (Math.random() - 0.5) * 6 + (i === 0 ? 4 : 0)), d = Math.round(PAD + bd + (Math.random() - 0.5) * 4 + (i === 0 ? 2 : 0)), pouls = Math.round(72 + (Math.random() - 0.5) * 6);
    ec.set(String(s), String(d), String(pouls)); mes.push([s, d]); fiche.textContent += `mesure ${i + 1}   ${s}/${d} mmHg   pouls ${pouls}/min\n`; if (E.parle && i === 1) E.parle = false;
    if (i < 2) { J.cap('1 minute…'); await attendre(900); J.cap(''); }
  }
  J.ok(5);
  /* ---------- 7. valeur retenue ---------- */
  J.etape(6); J.ajout('<p>Quelle pression systolique retenez-vous ?</p>');
  const moy = Math.round((mes[1][0] + mes[2][0]) / 2), moy3 = Math.round((mes[0][0] + mes[1][0] + mes[2][0]) / 3), moyD = Math.round((mes[1][1] + mes[2][1]) / 2);
  const x = await J.saisie('Systolique retenue :', 'mmHg');
  if (Math.abs(x - moy) <= 1) J.dire(`Oui : moyenne des deux dernières mesures, ${moy}/${moyD} mmHg.`, 'ok');
  else if (Math.abs(x - moy3) <= 1) J.faute(`Moyenne des trois mesures : on écarte la première et on fait la moyenne des deux dernières, ici ${moy}/${moyD}.`, 'moy3');
  else J.faute(`On retient la moyenne des deux dernières mesures : ${moy}/${moyD} mmHg.`, 'moy');
  J.ok(6); J.hud(''); const ecart = Math.round(moy - PAS);
  return J.bilan(`pression retenue ${moy}/${moyD} mmHg (valeur « vraie » du patient : ${PAS}/${PAD}${Math.abs(ecart) > 3 ? ` ; vos conditions l'ont faussée d'environ ${ecart > 0 ? '+' : ''}${ecart} mmHg` : ''}).`,
    { geste: `mesure la tension (brassard ${E.taille}, tour de bras ${TOUR} cm, bras ${Math.abs(E.dh) <= 2.5 ? 'au niveau du cœur' : 'mal placé'}, ${E.repos ? 'après repos' : 'sans repos'}) : ${mes.map((m) => m.join('/')).join(', ')} ; retenue ${moy}/${moyD} mmHg`, extra: '<p class="src">Hypertension suspectée : confirmer hors du cabinet (automesure ou MAPA) avant de conclure.</p>' }).then((rr) => (rr && !rr.recommencer ? { ...rr, pas: moy, pad: moyD } : rr));
}
