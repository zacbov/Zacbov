/* Oxygénothérapie par lunettes nasales, en 3D sur le patient du cas assis : sécurité (corps gras, flamme, tabac),
   branchement de la tubulure sur le concentrateur, réglage du débit prescrit sur le débitmètre à bille (lecture au milieu de la bille),
   vérification du flux, embouts courbés vers le bas dans les narines, tubulure par-dessus les oreilles, coulisseau sous le menton
   sans serrer, points d'appui, conseils.
   Repères : notice ANSM « Oxygène médicinal » (Air Liquide Santé France) ; HAS, oxygénothérapie à domicile (2012, fiche bon usage) ;
   fiches patient des prestataires (lunettes nasales, concentrateur). */
import { cadre } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { desserte } from './instruments3d.js';

export async function jouer(hote, o = {}) {
  const DEB = o.debit || [1, 1.5, 2, 2.5, 3][Math.floor(Math.random() * 5)];
  const J = await cadre(hote, { titre: 'Oxygène : lunettes nasales', sous: `prescription : ${String(DEB).replace('.', ',')} L/min au repos`, troisD: true,
    etapes: ['Sécurité', 'Brancher la tubulure', 'Régler le débit', 'Vérifier le flux', 'Embouts dans les narines', 'Tubulure sur les oreilles', 'Coulisseau sous le menton', 'Conseils'],
    sources: ['Notice ANSM : Oxygène médicinal (Air Liquide Santé France)', 'HAS : oxygénothérapie à domicile, fiche bon usage', 'Fiches patient des prestataires : lunettes nasales, concentrateur'] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb }); P.pose('assis'); P.tenue('habille');
  const F = P.femme, il = F ? 'elle' : 'il', Il = F ? 'Elle' : 'Il';
  const M = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...x });
  const mk = (geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = true; return m; };
  /* repères du visage, par rayons */
  const h = P.os('Head');
  const peau = (m) => !/hair|cheve|lash|brow|cils|sourc|beard|barbe|fuzz|peach/i.test(m.name + ' ' + ((m.material && m.material.name) || ''));
  const ray = (o2, d) => { const s = P.surface(o2, d, peau); return s ? s.point.clone() : null; };
  const nez = (() => { let best = null; for (let dy = 0.02; dy <= 0.09; dy += 0.004) { const p = ray(V3(h.x, h.y + dy, h.z + 0.6), V3(0, 0, -1)); if (p && (!best || p.z > best.z)) best = p; } return best || h.clone().add(V3(0, 0.05, 0.12)); })();
  const sn = ray(V3(h.x, nez.y - 0.024, h.z + 0.6), V3(0, 0, -1)) || nez.clone().add(V3(0, -0.024, -0.016));   // sous-nasal (lèvre supérieure)
  const narine = (s) => V3(nez.x + s * 0.008, nez.y - 0.013, (nez.z + sn.z) / 2 - 0.003);
  const cote = (s, y, z, m = 0.004) => { const p = ray(V3(h.x + s * 0.6, y, z), V3(-s, 0, 0)); return p ? p.add(V3(s * m, 0, 0)) : null; };
  const face = (x, y, m = 0.004) => { const r = P.surface(V3(h.x + x, y, h.z + 0.6), V3(0, 0, -1), peau); return r ? r.point.clone().add((r.normal ? r.normal.clone() : V3(0, 0, 1)).multiplyScalar(m)) : null; };
  const oreille = (s) => { let best = null; for (let dy = 0.02; dy <= 0.07; dy += 0.005) for (let dz = -0.03; dz <= 0.03; dz += 0.006) { const p = ray(V3(h.x + s * 0.6, h.y + dy, h.z + dz), V3(-s, 0, 0)); if (p && (!best || s * p.x > s * best.x)) best = p; } return best || h.clone().add(V3(s * 0.075, 0.045, 0)); };
  const OG = oreille(1), OD = oreille(-1);
  window.__oxy = { nez, OG, OD };
  const menton = ray(V3(h.x, h.y - 0.035, h.z + 0.6), V3(0, 0, -1)) || h.clone().add(V3(0, -0.03, 0.1));
  /* concentrateur sur le sol, à la droite du patient (−x) : débitmètre à bille, bouton, sortie d'oxygène */
  const C = new THREE.Group(); C.position.set(-0.55, 0, 0.35); C.rotation.y = 0.5; K.add(C);
  C.add(mk(new THREE.BoxGeometry(0.34, 0.62, 0.3), M(0xe9e6df), [0, 0.31, 0]));
  C.add(mk(new THREE.BoxGeometry(0.3, 0.2, 0.01), M(0x2c3e50), [0, 0.47, 0.151]));
  const tubeD = mk(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 16, 1, true), M(0xddeeff, { transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide }), [0.06, 0.48, 0.166]); C.add(tubeD);
  const bille = mk(new THREE.SphereGeometry(0.0075, 16, 12), M(0x1a1a1a), [0.06, 0.42, 0.166]); C.add(bille);
  const grad = K.texte(0.03, 0.14, (g, w, hh) => { g.fillStyle = '#fff'; g.font = `${w * 0.32}px monospace`; g.textAlign = 'right'; for (let i = 0; i <= 5; i++) { const y = hh * (0.93 - i * 0.17); g.fillRect(w * 0.7, y - 1, w * 0.3, 2); g.fillText(String(i), w * 0.65, y + w * 0.1); } }, 128);
  grad.position.set(0.025, 0.48, 0.158); C.add(grad);
  const bouton = mk(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 24), M(0x2e7d4f), [-0.06, 0.48, 0.165], [Math.PI / 2, 0, 0]); C.add(bouton);
  bouton.add(mk(new THREE.BoxGeometry(0.006, 0.0225, 0.03), M(0xffffff), [0, 0.006, 0.01]));
  const sortie = mk(new THREE.CylinderGeometry(0.007, 0.009, 0.025, 16), M(0x8aa0a8, { metalness: 0.5 }), [-0.06, 0.4, 0.165], [Math.PI / 2, 0, 0]); C.add(sortie);
  const yBille = (d) => 0.42 + Math.min(5, d) / 5 * 0.12; let debit = 0;
  const majDebit = () => { bille.position.y = yBille(debit); bouton.rotation.z = debit / 5 * Math.PI * 1.6; J.hud(`débit lu : ${debit.toFixed(1).replace('.', ',')} L/min`); };
  /* desserte : lunettes dans leur sachet, pot de vaseline (piège), brumisateur d'eau */
  const des = desserte(K, { x: 0.62, z: 0.32, y: 0.8, l: 0.44, p: 0.32, rot: -0.35 }), yD = des.userData.y;
  const sachet = mk(new THREE.BoxGeometry(0.16, 0.012, 0.12), M(0xcfe8f5, { transparent: true, opacity: 0.85 }), [0.02, yD + 0.006, 0.0]); des.add(sachet);
  const vas = mk(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 20), M(0xf2e6c9), [-0.13, yD + 0.02, -0.06]); des.add(vas);
  const brume = mk(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 16), M(0x7fb8d8), [-0.13, yD + 0.05, 0.07]); des.add(brume);
  await K.vers(V3(0.9, 1.3, 1.45), V3(0.05, 0.9, 0.1), 0.01);
  /* ---------- 1. sécurité ---------- */
  J.etape(0); await K.vers(V3(0.95, yD + 0.42, 0.95), V3(0.6, yD, 0.3), 0.7);
  J.vider('Sécurité', `<p class="fiche">${F ? 'Une patiente' : 'Un patient'} BPCO repart avec un concentrateur et des lunettes à ${String(DEB).replace('.', ',')} L/min. ${Il} a les lèvres et le nez secs.</p><p>Que lui proposez-vous pour le nez et les lèvres ? Cliquez sur le bon produit.</p>`);
  for (;;) { const r = await K.clic({ vas, brume }); if (r.cle === 'brume') break;
    J.faute("Jamais de corps gras (vaseline, pommade grasse, crème) sur le visage sous oxygène : l'oxygène et les graisses peuvent s'enflammer. Produits à base d'eau.", 'gras'); }
  J.ajout('<p>Et autour de l\'appareil ?</p>');
  await J.choix([{ k: 'ok', t: 'Ni flamme ni cigarette (même électronique), loin des sources de chaleur (plaques, cheminée), pièce aérée, pas de graisse sur les raccords' },
    { k: 'tabac', t: "Il peut fumer s'il retire ses lunettes avant", pourquoi: "L'oxygène imprègne les cheveux, les vêtements et la tubulure : fumer à proximité provoque des brûlures graves du visage. On ne fume pas sous oxygène." }], { bon: 'ok' });
  J.ok(0); J.fait('rappelle la sécurité : pas de corps gras (brumisateur d\'eau), pas de flamme ni de tabac');
  /* ---------- 2. brancher ---------- */
  J.etape(1);
  const bout = mk(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 12), M(0x9fe3c0, { transparent: true, opacity: 0.8 }), [0.06, yD + 0.02, 0.09], [0, 0, Math.PI / 2]); des.add(bout);
  J.vider('Brancher', "<p>Sortez les lunettes du sachet (cliquez dessus), puis cliquez sur la sortie d'oxygène du concentrateur pour y raccorder la tubulure.</p>");
  await K.clic({ sachet }); sachet.visible = false; await K.vers(V3(-0.15, 0.85, 1.05), V3(-0.52, 0.42, 0.42), 0.8);
  for (;;) { const r = await K.clic({ sortie, bouton, tubeD }); if (r.cle === 'sortie') break; J.dire("La tubulure se raccorde sur l'embout de sortie, sous le débitmètre.", 'ko'); }
  const raccord = mk(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 12), M(0x9fe3c0, { transparent: true, opacity: 0.85 }), [-0.06, 0.4, 0.19], [Math.PI / 2, 0, 0]); C.add(raccord);
  J.ok(1); J.fait('raccorde la tubulure à la sortie du concentrateur');
  /* ---------- 3. débit ---------- */
  J.etape(2); await K.vers(V3(-0.25, 0.62, 0.78), V3(-0.53, 0.47, 0.43), 0.8);
  J.vider('Régler le débit', `<p>Tournez le bouton (glissez en tournant autour de lui) jusqu'au débit prescrit : <b>${String(DEB).replace('.', ',')} L/min</b>. On lit au <b>milieu de la bille</b>. Puis validez.</p>`);
  majDebit();
  const offB = K.cible(bouton, (e) => { const c = K.ecran(bouton.getWorldPosition(V3(0, 0, 0))), r0 = K.R.domElement.getBoundingClientRect(); let a0 = Math.atan2(e.clientY - r0.top - c.y, e.clientX - r0.left - c.x);
    return { move: (ev) => { const a = Math.atan2(ev.clientY - r0.top - c.y, ev.clientX - r0.left - c.x); let d = a - a0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; a0 = a; debit = Math.max(0, Math.min(5, debit + d / (Math.PI * 1.6) * 5)); majDebit(); } }; }, 4);
  const BD = J.boutons([['m', '− 0,5'], ['p', '+ 0,5'], ['v', 'Valider le débit', true]]);
  BD.m.onclick = () => { debit = Math.max(0, Math.round((debit - 0.5) * 2) / 2); majDebit(); }; BD.p.onclick = () => { debit = Math.min(5, Math.round((debit + 0.5) * 2) / 2); majDebit(); };
  if (window.__AUTO) { debit = DEB; majDebit(); }
  for (;;) { await J.clic(BD.v); if (Math.abs(debit - DEB) <= 0.2) break;
    J.faute(`Débit lu ${debit.toFixed(1).replace('.', ',')} L/min : ce n'est pas la prescription (${String(DEB).replace('.', ',')} L/min). On ne modifie jamais le débit sans avis médical : trop d'oxygène peut être dangereux chez un insuffisant respiratoire.`, 'debit'); }
  offB(); Object.values(BD).forEach((b) => (b.disabled = true)); J.hud(''); J.ok(2); J.fait(`règle le débit à ${String(DEB).replace('.', ',')} L/min (lecture au milieu de la bille)`);
  /* ---------- 4. flux ---------- */
  J.etape(3); J.vider('Vérifier le flux', "<p>Avant de poser les lunettes, comment vérifiez-vous que l'oxygène arrive ?</p>");
  await J.choix([{ k: 'ok', t: "Embouts vers le dos de la main (on sent un léger souffle), ou dans un verre d'eau (petites bulles)" },
    { k: 'sentir', t: "Je respire moi-même dans les lunettes", pourquoi: "Inutile et non hygiénique : le souffle sur le dos de la main (ou les bulles dans l'eau) suffit." }], { bon: 'ok' });
  J.ok(3); J.fait("vérifie le flux d'oxygène sur le dos de la main");
  /* ---------- 5. embouts ---------- */
  J.etape(4); await K.vers(nez.clone().add(V3(0.22, 0.02, 0.32)), nez.clone().add(V3(0, -0.03, 0)), 0.8);
  J.vider('Embouts', "<p>Dans quel sens placer les embouts ?</p>");
  await J.choix([{ k: 'bas', t: 'Courbure vers le bas, en suivant le plancher des narines, sans enfoncer (1 cm)' },
    { k: 'haut', t: 'Courbure vers le haut, enfoncés profondément pour ne pas glisser', pourquoi: "Courbure vers le bas, suivant le plancher de la narine, à peine introduits : enfoncés ou tournés vers le haut, ils irritent et font saigner." }], { bon: 'bas' });
  J.ajout('<p>Cliquez sous le nez pour placer les embouts.</p>');
  for (;;) { const s = await P.cliquerPeau(); if (s.point.distanceTo(nez) < 0.04) { s.fin(); break; } J.dire('Visez les narines.', 'ko'); }
  const tub = M(0x9fe3c0, { transparent: true, opacity: 0.85, roughness: 0.2 }), lun = new THREE.Group(); K.add(lun);
  const tuyau = (pts, r = 0.0022) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 8), tub); m.castShadow = true; lun.add(m); return m; };
  const barre = sn.clone().add(V3(0, 0.003, 0.007));
  for (const s of [-1, 1]) tuyau([narine(s).add(V3(0, 0.004, -0.004)), narine(s).add(V3(0, -0.004, 0.002)), barre.clone().add(V3(s * 0.009, 0.001, 0))], 0.0016);
  lun.add(mk(new THREE.CapsuleGeometry(0.0035, 0.026, 4, 10), tub, [barre.x, barre.y, barre.z], [0, 0, Math.PI / 2]));
  J.ok(4); J.fait('place les embouts courbés vers le bas dans les narines');
  /* ---------- 6. oreilles ---------- */
  J.etape(5); await K.vers(h.clone().add(V3(0.5, 0.1, 0.35)), h.clone().add(V3(0, 0.03, 0)), 0.8);
  J.vider('Tubulure', "<p>Faites passer la tubulure par-dessus les oreilles : cliquez sur l'oreille gauche puis sur la droite (faites tourner la vue).</p>");
  const zone = (p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.position.copy(p); K.scene.add(m); return m; };
  const mentonBas = menton.clone().add(V3(0, -0.045, -0.02));
  const zG = zone(OG), zD = zone(OD), fait = new Set(); Object.assign(window.__oxy, { zG, zD, mentonBas });
  while (fait.size < 2) { const r = await K.clic({ G: zG, D: zD }); if (fait.has(r.cle)) continue; fait.add(r.cle); const s = r.cle === 'G' ? 1 : -1, O = s > 0 ? OG : OD;
    const joue = face(s * 0.034, barre.y + 0.004) || barre.clone().add(V3(s * 0.04, 0.006, -0.04));
    const tempe = cote(s, O.y + 0.03, O.z + 0.022, 0.004) || O.clone().add(V3(-s * 0.005, 0.03, 0.022));
    const pommette = face(s * 0.052, joue.y * 0.6 + tempe.y * 0.4) || joue.clone().lerp(tempe, 0.5);
    const dessus = O.clone().add(V3(-s * 0.011, 0.034, -0.004)), derriere = O.clone().add(V3(-s * 0.012, 0.0, -0.028));
    const machoire = face(s * 0.05, menton.y + 0.005, 0.005) || O.clone().add(V3(-s * 0.02, -0.06, 0.03));
    tuyau([barre.clone().add(V3(s * 0.016, 0, 0)), barre.clone().add(V3(s * 0.026, -0.002, -0.012)), joue, pommette, tempe, dessus, derriere, machoire, mentonBas.clone().add(V3(s * 0.025, 0.004, 0.01)), mentonBas.clone()]);
    J.dire(`Tubulure passée sur l'oreille ${s > 0 ? 'gauche' : 'droite'}.`, 'ok'); }
  J.ok(5); J.fait('passe la tubulure par-dessus les deux oreilles');
  /* ---------- 7. coulisseau ---------- */
  J.etape(6); await K.vers(mentonBas.clone().add(V3(0.25, 0.05, 0.35)), mentonBas.clone(), 0.8);
  const coul = mk(new THREE.CylinderGeometry(0.007, 0.007, 0.014, 14), M(0x9fe3c0, { transparent: true, opacity: 0.95 }), null); coul.position.copy(mentonBas).add(V3(0, -0.09, 0.03)); lun.add(coul);
  const bas = tuyau([mentonBas.clone(), coul.position.clone(), coul.position.clone().add(V3(-0.1, -0.35, 0.05)), V3(-0.5, 0.38, 0.5)]);
  window.__oxy.coul = coul; J.vider('Coulisseau', "<p>Remontez le coulisseau sous le menton (glissez-le vers le haut) : la tubulure doit tenir sans serrer. Puis validez.</p>");
  const plan = new THREE.Plane().setFromNormalAndCoplanarPoint(V3(0, 0, 1), coul.position.clone());
  const yMin = coul.position.y, yMax = mentonBas.y - 0.002;
  const gl = K.glisserSur(coul, plan, { lim: (p) => V3(coul.position.x, Math.max(yMin, Math.min(yMax, p.y)), coul.position.z), ok: () => false });
  const BC = J.boutons([['v', 'Valider', true]]); void gl;
  for (;;) { await J.clic(BC.v); const ecart = (mentonBas.y - coul.position.y) * 100;
    if (ecart > 4) { J.faute('Le coulisseau trop bas : les lunettes glissent et sortent des narines, surtout la nuit. On le remonte sous le menton.', 'lache'); continue; }
    if (ecart < 0.6) { J.faute("Trop serré : la tubulure blesse les oreilles et le dessous du nez. On doit pouvoir passer un doigt.", 'serre'); coul.position.y = mentonBas.y - 0.02; continue; }
    break; }
  BC.v.disabled = true; J.ok(6); J.fait('remonte le coulisseau sous le menton, sans serrer');
  /* ---------- 8. conseils ---------- */
  J.etape(7); await K.vers(V3(0.35, 1.45, 1.0), h.clone().add(V3(0, -0.05, 0)), 0.8);
  J.vider('Conseils', '<p>Quels conseils donnez-vous ?</p>');
  await J.choix([{ k: 'ok', t: "Surveiller les points d'appui (oreilles, narines : protections au besoin), garder le débit prescrit, changer les lunettes selon le prestataire, appeler si essoufflement, maux de tête, somnolence" },
    { k: 'plus', t: "Monter le débit dès qu'il se sent essoufflé", pourquoi: "Le débit est prescrit : chez l'insuffisant respiratoire chronique, trop d'oxygène peut provoquer somnolence et hypercapnie. On appelle le médecin." },
    { k: 'nuit', t: "Retirer l'oxygène la nuit pour laisser le nez se reposer", pourquoi: "La prescription précise les heures d'utilisation (souvent au moins 15 h par jour, nuit comprise) : on la respecte." }], { bon: 'ok' });
  J.ok(7); J.fait("conseille : points d'appui, débit prescrit, signes d'alerte");
  void il;
  return J.bilan(`lunettes nasales à ${String(DEB).replace('.', ',')} L/min.`, { geste: `installe l'oxygène par lunettes nasales : ${J.faits.join(' ; ')}`,
    extra: "<p class=\"src\">Au-delà de 3 à 4 L/min, un humidificateur peut être prescrit. Les lunettes nasales conviennent jusqu'à environ 5–6 L/min ; au-delà, masque.</p>" });
}
