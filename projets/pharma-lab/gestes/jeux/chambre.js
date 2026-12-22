/* Chambre d'inhalation avec aérosol doseur, en 3D, patient debout : embout ou masque selon l'âge, capuchon, agiter, fixer l'aérosol
   au fond de la chambre (cartouche en haut), embout entre les lèvres, chambre horizontale, UNE bouffée dans la chambre, puis respirer
   tout de suite 5 à 6 fois calmement (la valve bouge à chaque inspiration ; le nuage se vide), deuxième bouffée après une pause en
   ré-agitant, rinçage de bouche si corticoïde, entretien (eau tiède savonneuse, séchage à l'air libre sans essuyer).
   Repères : VIDAL, « Utiliser une chambre d'inhalation chez l'enfant » ; HUG, pharmacie, « Chambres d'inhalation » ; notices des chambres. */
import { cadre, clamp } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { aerosol, desserte } from './instruments3d.js';

export async function jouer(hote, o = {}) {
  const CORT = o.corticoide ?? Math.random() < 0.5, NOM = CORT ? 'Flixotide (fluticasone, corticoïde inhalé)' : 'Ventoline (salbutamol)';
  const J = await cadre(hote, { titre: "Chambre d'inhalation", sous: `${NOM} · 2 bouffées`, troisD: true,
    etapes: ['Embout ou masque', 'Capuchon, agiter', "Fixer l'aérosol", 'Embout en bouche', 'Une bouffée', 'Respirer 5 à 6 fois', 'Deuxième bouffée', 'Après, entretien'],
    sources: ["VIDAL, « Utiliser une chambre d'inhalation chez l'enfant »", "HUG, pharmacie : chambres d'inhalation (utilisation, entretien)", "Notices des chambres d'inhalation (AeroChamber, Vortex, Tips-Haler…)"] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb }); P.pose('debout'); P.tenue('bras');
  const F = P.femme, Il = F ? 'Elle' : 'Il', il = F ? 'elle' : 'il';
  const M = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...x });
  const mk = (geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = true; return m; };
  /* bouche (rayon frontal sur la peau) */
  const hd = P.os('Head'); let bouche = null; for (let dy = 0.0; dy > -0.08 && !bouche; dy -= 0.004) { const s = P.surface(V3(hd.x, hd.y + dy, 1), V3(0, 0, -1)); if (s && s.point.z > hd.z + 0.08) bouche = s.point; }
  bouche = bouche || V3(hd.x, hd.y - 0.02, hd.z + 0.1);
  /* ---------- chambre : axe local z, embout buccal en +z, fond (adaptateur souple) en -z ---------- */
  const ch = new THREE.Group(), clair = M(0xd6ecff, { transparent: true, opacity: 0.32, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  ch.add(mk(new THREE.CylinderGeometry(0.032, 0.032, 0.15, 32, 1, true), clair, [0, 0, 0], [Math.PI / 2, 0, 0]));
  ch.add(mk(new THREE.CylinderGeometry(0.014, 0.032, 0.03, 32, 1, true), clair, [0, 0, 0.09], [Math.PI / 2, 0, 0]));
  ch.add(mk(new THREE.CylinderGeometry(0.032, 0.026, 0.018, 32, 1, true), clair, [0, 0, -0.084], [-Math.PI / 2, 0, 0]));
  const embout = mk(new THREE.CylinderGeometry(0.012, 0.013, 0.03, 28, 1, true), M(0x2a7de1, { side: THREE.DoubleSide }), [0, 0, 0.118], [Math.PI / 2, 0, 0]); embout.scale.set(1.3, 1, 0.7); ch.add(embout);
  /* valve inspiratoire (clapet orange au col de l'embout : s'ouvre vers la bouche à l'inspiration) */
  const charn = new THREE.Group(); charn.position.set(0, 0.0125, 0.104); ch.add(charn);
  const clapet = mk(new THREE.CircleGeometry(0.0125, 24), M(0xf28c28, { side: THREE.DoubleSide }), [0, -0.0125, 0]); charn.add(clapet);
  /* adaptateur souple au fond, ouverture ovale pour l'embout de l'aérosol */
  const adapt = mk(new THREE.TorusGeometry(0.02, 0.008, 12, 32), M(0x1e3f6e, { roughness: 0.8 }), [0, 0, -0.094]); adapt.scale.set(1.1, 0.8, 1); ch.add(adapt);
  const port = new THREE.Object3D(); port.position.set(0, 0, -0.098); ch.add(port);
  const capCh = mk(new THREE.CylinderGeometry(0.017, 0.017, 0.022, 24), M(0x2a7de1), [0, 0, 0.122], [Math.PI / 2, 0, 0]); capCh.scale.set(1.3, 1, 0.75); ch.add(capCh);
  const tipLoc = V3(0, 0, 0.134), tip = () => ch.localToWorld(tipLoc.clone()), portW = () => port.getWorldPosition(V3(0, 0, 0));
  /* nuage dans la chambre */
  const tache = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const parts = []; let dose = 0, aspire = 0;
  const bouffee = () => { for (let i = 0; i < 36; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tache, color: 0x9fb8cf, transparent: true, opacity: 0, depthWrite: false })); m.scale.setScalar(0.006); m.position.set(0, -0.004, -0.09); ch.add(m);
    parts.push({ m, v: V3((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.1, 0.25 + Math.random() * 0.2), t: 0 }); } dose = Math.min(1.6, dose + 1); };
  K.ticks.add((dt) => { dose *= Math.exp(-dt / 9);   /* sans inspiration, le produit se dépose peu à peu sur les parois */
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i], p = q.m.position; q.t += dt;
      if (aspire > 0 && q.sort) { q.v.lerp(V3(-p.x * 6, -p.y * 6, 0.5), Math.min(1, dt * 6)); } else q.v.multiplyScalar(1 - dt * 2.2);
      p.addScaledVector(q.v, dt); p.z = clamp(p.z, -0.085, 0.13); const r = Math.hypot(p.x, p.y), R = p.z > 0.075 ? 0.032 - (p.z - 0.075) * 0.6 : 0.03; if (r > R) { p.x *= R / r; p.y *= R / r; }
      q.m.scale.setScalar(Math.min(0.03, 0.006 + q.t * 0.05)); q.m.material.opacity = 0.75 * Math.min(1, dose / Math.max(0.15, parts.length / 36)) * Math.min(1, q.t * 4);
      if (p.z >= 0.13 || q.m.material.opacity < 0.02 && q.t > 0.5) { ch.remove(q.m); q.m.material.dispose(); parts.splice(i, 1); } } });
  /* ---------- desserte : chambre couchée, aérosol, masque pédiatrique ---------- */
  const des = desserte(K, { x: 0.56, z: 0.52, y: 0.82, l: 0.44, p: 0.32, rot: -0.5 }), yD = des.userData.y;
  ch.position.set(-0.04, yD + 0.034, 0.02); ch.rotation.set(0, -Math.PI / 2, 0); des.add(ch);
  const aer = aerosol(CORT ? 0xe08a3c : 0x5a8fc9, { nom: CORT ? 'Flixotide' : 'Ventoline' }); aer.position.set(0.12, yD + 0.036, 0.09); aer.rotation.y = -Math.PI / 2 + 0.4; des.add(aer);
  const masque = new THREE.Group(); { const m = mk(new THREE.SphereGeometry(0.03, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2.2), M(0xf6a04d, { transparent: true, opacity: 0.75, side: THREE.DoubleSide }), [0, 0, 0], [Math.PI / 2, 0, 0]); m.scale.set(1, 1.2, 0.8); masque.add(m);
    masque.add(mk(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 20), M(0xf6a04d), [0, 0, -0.012], [Math.PI / 2, 0, 0])); }
  masque.position.set(-0.13, yD + 0.035, -0.09); masque.rotation.y = -0.6; des.add(masque);
  window.__chb = { ch, aer, port, portW, tip, bouche, masque, capCh };
  const voirDes = (k = 0.8) => { const c = des.localToWorld(V3(0, yD, 0)); return K.vers(c.clone().add(V3(0.5, 0.5, 0.62)), c.clone().add(V3(0, 0.02, 0)), k); };
  const voirFace = (k = 0.8) => K.vers(bouche.clone().add(V3(0.62, 0.02, 0.78)), bouche.clone().add(V3(0.04, -0.1, 0.18)), k);
  await K.vers(V3(0.9, 1.45, 1.6), V3(0.2, 1.1, 0.2), 0.01);
  /* ---------- 1. embout ou masque ---------- */
  J.etape(0); J.vider('Embout ou masque', `<p class="fiche">${F ? 'Une patiente' : 'Un patient'} asthmatique : avec l'aérosol seul, ${il} n'arrive pas à appuyer en même temps qu'${il} inspire. Le médecin a ajouté une chambre d'inhalation. ${Il} respire bien par la bouche.</p><p>Que fixer au bout de la chambre ?</p>`);
  await voirDes();
  await J.choix([{ k: 'emb', t: "L'embout buccal : chez l'adulte et le grand enfant qui respire par la bouche, lèvres serrées autour" },
    { k: 'masq', t: 'Le masque, toujours plus efficace', pourquoi: "Le masque (nez et bouche) est pour le petit enfant ou celui qui ne sait pas respirer par la bouche : par le nez, une partie du produit est filtrée. Ici, l'embout." }], { bon: 'emb' });
  masque.visible = false; J.ok(0); J.fait("choisit l'embout buccal");
  /* ---------- 2. capuchon, agiter ---------- */
  J.etape(1); J.vider('Capuchon, agiter', "<p>Retirez le capuchon de l'aérosol (cliquez-le), puis agitez l'aérosol (glissez-le de haut en bas plusieurs fois).</p>");
  { const cp = aer.userData.cap, c0 = cp.position.clone(); await K.clic({ cap: cp }); await K.tween(0.35, (e) => { cp.position.z = c0.z + e * 0.04; cp.position.y = c0.y - e * 0.03; }); cp.visible = false; cp.position.copy(c0); }
  { const y0 = aer.position.y; await K.secouer(aer, { axe: 'y', n: 6, onPas: (c, d) => { aer.position.y = y0 + clamp(-d * 0.02, -0.02, 0.02); J.hud(`agité ${Math.min(c, 6)}/6`); } }); aer.position.y = y0; }
  J.hud(''); J.ok(1); J.fait("retire le capuchon et agite l'aérosol");
  /* ---------- 3. fixer l'aérosol ---------- */
  J.etape(2); J.vider("Fixer l'aérosol", "<p>Glissez l'aérosol jusqu'au fond de la chambre (l'adaptateur souple, cercle vert) : son embout entre dans l'adaptateur, la cartouche reste en haut.</p>");
  const h1 = K.halo(portW(), 0.024, 0x2f6f5e), plan1 = K.planVue(aer.getWorldPosition(V3(0, 0, 0)));
  await K.glisserSur(aer, plan1, { ok: () => { const a = K.ecran(aer.userData.bouche()), b = K.ecran(portW()); return Math.hypot(a.x - b.x, a.y - b.y) < 28; } });
  h1.userData.off(); des.remove(aer); ch.add(aer); aer.rotation.set(0, 0, 0); aer.position.set(0, 0.017, -0.098 - 0.0396 + 0.014);
  capCh.visible = false; J.dire("Aérosol fixé, cartouche en haut ; bouchon de l'embout de la chambre retiré.", 'ok'); J.ok(2); J.fait("fixe l'aérosol au fond de la chambre, cartouche en haut");
  /* ---------- 4. embout en bouche ---------- */
  J.etape(3); des.remove(ch); K.add(ch); ch.rotation.set(0, Math.PI, 0);
  const repos = bouche.clone().add(V3(0.06, -0.17, 0.26)); ch.position.copy(repos);
  /* le patient tient l'aérosol de la main droite (pouce sous le fond de la chambre, index sur la cartouche) */
  const tenir = () => { ch.updateMatrixWorld(true); const q = aer.getWorldQuaternion(new THREE.Quaternion()), up = V3(0, 1, 0).applyQuaternion(q), av = V3(0, 0, 1).applyQuaternion(q), C = aer.getWorldPosition(V3(0, 0, 0)).addScaledVector(up, -0.012);
    /* main prise par le côté droit du patient, poignet sous l'aérosol, doigts qui montent autour du boîtier, paume vers lui : l'avant-bras reste dehors
       (avant : poignet décalé vers le patient, l'avant-bras traversait la chambre transparente) */
    /* main au bout de la chambre, au-delà du fond : poignet sous l'aérosol, doigts qui montent vers la cartouche, paume tournée vers le patient ;
       l'avant-bras descend vers le coude sans repasser le long de la chambre transparente */
    const loin = C.clone().sub(bouche); loin.y = 0; loin.normalize();
    const d = V3(-1, 0, 0).addScaledVector(loin, -V3(-1, 0, 0).dot(loin)).normalize();   /* vers la droite du patient */
    const f = up.clone().multiplyScalar(0.9).addScaledVector(loin, -0.3).normalize(), n = loin.clone().negate();
    P.ik('Right', C.clone().addScaledVector(up, -0.1).addScaledVector(loin, 0.045).addScaledVector(d, 0.015), V3(0, -1, 0).addScaledVector(loin, -0.6).addScaledVector(d, 0.7), f, n); };
  P.serrer('Right', 1.3, 0.8); K.ticks.add(tenir);
  const cou = P.bones.Neck, q0c = cou ? cou.quaternion.clone() : null; let resp = 0; K.ticks.add(() => { if (cou) cou.quaternion.copy(q0c).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -0.08 * resp)); });
  await voirFace();
  J.vider('En bouche', "<p>Glissez la chambre jusqu'à la bouche (cercle vert) : embout entre les dents, lèvres bien serrées autour, chambre horizontale.</p>");
  const h2 = K.halo(bouche.clone().add(V3(0, 0, 0.01)), 0.014, 0x2f6f5e), plan2 = K.planVue(repos);
  await K.glisserSur(ch, plan2, { ok: () => { const a = K.ecran(tip()), b = K.ecran(bouche); return Math.hypot(a.x - b.x, a.y - b.y) < 30; } });
  h2.userData.off(); ch.rotation.set(0, Math.PI, 0); ch.position.copy(bouche).add(V3(0, 0, tipLoc.z - 0.006)); P.morph('MouthOpen', 0.12);
  await K.vers(bouche.clone().add(V3(0.3, 0.17, 0.36)), bouche.clone().add(V3(0, -0.03, 0.13)), 0.7);
  J.ok(3); J.fait('embout entre les lèvres serrées, chambre horizontale');
  /* ---------- 5 et 6. une bouffée, puis respirer ---------- */
  J.etape(4);
  J.vider('Une bouffée', `<p>Appuyez sur la cartouche pour libérer <b>une</b> bouffée dans la chambre, puis faites respirer ${il === 'il' ? 'le patient' : 'la patiente'} (« Inspirer » : une respiration calme, bouche sur l'embout).</p><p>Quand c'est fini, « Retirer la chambre ».</p>`);
  const B = J.boutons([['pch', 'Appuyer une fois sur la cartouche', true], ['insp', 'Inspirer (respiration calme)'], ['fin', 'Retirer la chambre']]); B.insp.disabled = B.fin.disabled = true;
  let nB = 0, nR = 0, tP = 0, occupe = false, attente = false;
  const cart = aer.userData.cart, cy = cart.position.y; window.__chb.etat = () => ({ nB, nR, occupe, dose });
  const res = await new Promise((r) => {
    B.pch.onclick = () => { if (occupe) return; cart.position.y = cy - 0.005; setTimeout(() => (cart.position.y = cy), 250); bouffee(); nB++;
      if (nB === 1) { tP = performance.now(); J.etape(5); J.ok(4); J.fait('une bouffée dans la chambre'); B.insp.disabled = B.fin.disabled = false; J.hud('respirations 0'); }
      else J.faute('Une seule bouffée à la fois dans la chambre : deux bouffées ensemble se collent l\'une à l\'autre et aux parois, la dose reçue n\'est pas doublée.', 'deux'); };
    B.insp.onclick = async () => { if (occupe || !nB) return; occupe = true;
      if (nR === 0 && !attente && performance.now() - tP > 5000) { attente = true; J.faute(`Respiration commencée ${((performance.now() - tP) / 1000).toFixed(0)} s après la bouffée : on inspire tout de suite, le produit se dépose vite sur les parois.`, 'attente'); }
      parts.forEach((q) => (q.sort = Math.random() < 0.5)); aspire = 1; P.morph('MouthOpen', 0.12); await K.tween(1.2, (e) => { charn.rotation.x = -Math.sin(e * Math.PI) * 1.1; resp = Math.sin(e * Math.PI / 2); }); dose *= 0.5; aspire = 0;
      await K.tween(1.0, (e) => { resp = 1 - e; }); nR++; J.hud(`respirations ${nR}`); occupe = false; };
    B.fin.onclick = () => { if (occupe) return; if (nR < 5) { J.faute(`${nR} respiration${nR > 1 ? 's' : ''} seulement : on respire 5 à 6 fois dans la chambre (ou une inspiration lente et profonde suivie de 10 s d'apnée) pour vider le nuage.`, 'peu'); return; }
      r({ nR }); }; });
  B.pch.disabled = B.insp.disabled = B.fin.disabled = true; J.hud('');
  J.dire('La valve orange bouge à chaque inspiration : c\'est le signe que le produit passe. Un sifflement veut dire une inspiration trop forte.', 'ok');
  J.ok(5); J.fait(`${res.nR} respirations calmes juste après la bouffée`);
  K.ticks.delete(tenir); ch.position.copy(repos); P.morph('MouthOpen', 0); resp = 0; tenir(); K.ticks.add(tenir);
  /* ---------- 7. deuxième bouffée ---------- */
  J.etape(6); J.vider('Deuxième bouffée', '<p>La prescription est de 2 bouffées. Comment enchaîner ?</p>');
  await J.choix([{ k: 'ok', t: "Attendre environ 30 secondes, ré-agiter l'aérosol, puis une bouffée et 5 à 6 respirations à nouveau" },
    { k: 'vite', t: 'Appuyer tout de suite sans retirer ni agiter', pourquoi: "On ré-agite l'aérosol entre deux bouffées et on laisse une pause (environ 30 s) ; puis même technique, une bouffée à la fois." },
    { k: 'deux', t: 'Mettre directement les deux bouffées restantes la prochaine fois', pourquoi: 'Toujours une bouffée à la fois dans la chambre.' }], { bon: 'ok' });
  J.ok(6); J.fait('deuxième bouffée après 30 s, aérosol ré-agité');
  /* ---------- 8. après, entretien ---------- */
  J.etape(7); J.vider('Après', `<p>${NOM}. Après les bouffées ?</p>`);
  if (CORT) await J.choix([{ k: 'ok', t: 'Se rincer la bouche et recracher (corticoïde : prévient le muguet et la voix enrouée)' }, { k: 'rien', t: 'Rien : la chambre suffit à protéger la bouche', pourquoi: "La chambre réduit le dépôt dans la bouche mais ne le supprime pas : après un corticoïde inhalé, on se rince la bouche et on recrache." }], { bon: 'ok' });
  else await J.choix([{ k: 'ok', t: "Ranger l'aérosol avec son capuchon ; consulter si le besoin de Ventoline augmente (asthme mal contrôlé)" }, { k: 'plus', t: "En reprendre dès que la gêne revient, sans limite", pourquoi: "Un besoin croissant de bronchodilatateur de secours est un signe d'asthme mal contrôlé : il faut consulter." }], { bon: 'ok' });
  J.ajout('<p>Et pour entretenir la chambre ?</p>');
  await J.choix([{ k: 'ok', t: "Une fois par semaine : démonter, laver à l'eau tiède savonneuse, rincer, laisser sécher à l'air libre sans essuyer ; suivre la notice, remplacer si abîmée (environ chaque année)" },
    { k: 'essuie', t: "Après chaque usage, la sécher à l'intérieur avec un torchon", pourquoi: "Frotter ou essuyer l'intérieur charge la chambre d'électricité statique : le produit colle aux parois. On laisse sécher à l'air libre." },
    { k: 'jamais', t: "Pas besoin de la laver : il n'y a que du médicament dedans", pourquoi: 'Lavage environ une fois par semaine (et avant la première utilisation), une chambre par personne.' }], { bon: 'ok' });
  aer.userData.cap.visible = true; J.ok(7); J.fait('rinçage de bouche si corticoïde ; lavage hebdomadaire, séchage à l\'air sans essuyer');
  return J.bilan(NOM + '.', { geste: `montre la chambre d'inhalation (${NOM}) : ${J.faits.join(' ; ')}`,
    extra: "<p class=\"src\">Variante chez le grand enfant et l'adulte : après la bouffée, une inspiration lente et profonde puis 10 secondes d'apnée. Deux médicaments : le bronchodilatateur d'abord, le corticoïde ensuite, jamais mélangés dans la chambre.</p>" });
}
