/* Manipuler soi-même : exercices pas à pas, à la souris, sur l'appareil 3D (pied à coulisse numérique, micropipette).
   Chaque exercice suit le geste réel, détecte les erreurs classiques et termine par un bilan.
   Pied à coulisse : boutons ON/OFF, ZERO et in/mm (ceux des pieds à coulisse numériques courants) ; on allume, on ferme
   les becs, on remet à zéro becs fermés, on ouvre, on place le comprimé à plat, on referme au contact sans serrer, on lit.
   Micropipette (P200, 20 à 200 µL) : réglage du volume à la molette, cône neuf, 1er cran hors du liquide, immersion
   de 2 à 3 mm, relâchement lent, attente, distribution contre la paroi (1er cran, pause, 2e cran), sortie, relâchement,
   éjection du cône dans la poubelle. Repères : modes d'emploi des fabricants (Gilson, Eppendorf, Mitutoyo). */

export function creerExercice(id, ctx) { return id === 'pied' ? pied(ctx) : id === 'micropipette' ? micropipette(ctx) : IND[id] ? industriel(ctx, IND[id]) : null; }
export const EXERCICES = { pied: 1, micropipette: 1 };

/* ---------- outils communs : panneau, rayon de la souris, glisser ---------- */
function base(ctx, titre, etapes) {
  const { THREE, v, R, hote } = ctx, el = R.renderer.domElement, rc = new THREE.Raycaster(), ndc = new THREE.Vector2();
  hote.innerHTML = `<div class="exo"><ol class="exo-et">${etapes.map((t) => `<li>${t}</li>`).join('')}</ol><p class="exo-msg"></p><div class="exo-plus"></div>
    <div class="boutons-app"><button class="second exo-rec">Recommencer</button><button class="second exo-fin">Quitter l'exercice</button></div></div>`;
  const lis = [...hote.querySelectorAll('.exo-et li')], m = hote.querySelector('.exo-msg'), plus = hote.querySelector('.exo-plus');
  const E = { erreurs: [], fait: new Set(), fini: false };
  E.etape = (i) => { lis.forEach((l, k) => { l.classList.toggle('courant', k === i); }); E.cur = i; const ol = hote.querySelector('.exo-et'); if (ol) ol.dataset.prog = `Étape ${i + 1} / ${lis.length}`; };
  E.ok = (i) => { E.fait.add(i); lis[i] && lis[i].classList.add('fait'); };
  E.dire = (t, cls = '') => { m.className = 'exo-msg ' + cls; m.innerHTML = t; };
  E.faute = (t, cle) => { if (cle && E.erreurs.some((e) => e.cle === cle)) return; E.erreurs.push({ t, cle }); E.dire('⚠ ' + t, 'ko'); };
  E.plus = plus;
  const rayon = (e) => { const r = el.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rc.setFromCamera(ndc, v.camera); return rc; };
  E.touche = (e, objs) => { const h = rayon(e).intersectObjects(objs, true)[0]; return h || null; };
  E.surPlan = (e, plan) => { const p = new THREE.Vector3(); return rayon(e).ray.intersectPlane(plan, p) ? p : null; };
  const H = []; E.cible = (obj, f) => H.push({ obj, f });   // f(e, hit) → true : la souris est prise (glisser)
  let prise = null;
  const down = (e) => { if (E.fini) return; let best = null; for (const h of H) { if (!h.obj.visible && !h.obj.userData.hit) continue; const t = E.touche(e, [h.obj]); if (t && (!best || t.distance < best.t.distance)) best = { h, t }; }
    if (!best) return; const g = best.h.f(e, best.t); if (g) { prise = g; v.controls.enabled = false; el.setPointerCapture(e.pointerId); e.preventDefault(); } };
  const move = (e) => { if (prise && prise.move) prise.move(e); };
  const up = (e) => { if (prise) { prise.up && prise.up(e); prise = null; v.controls.enabled = true; } };
  const roue = (e) => { for (const h of H) if (h.obj.userData.roue && E.touche(e, [h.obj])) { e.preventDefault(); e.stopImmediatePropagation(); h.obj.userData.roue(e); return; } };
  el.addEventListener('pointerdown', down, true); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('wheel', roue, { capture: true, passive: false });
  E.stop = () => { el.removeEventListener('pointerdown', down, true); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('wheel', roue, { capture: true }); v.controls.enabled = true; };
  E.bilan = (bon, extra = '') => { E.fini = true; lis.forEach((l) => l.classList.remove('courant'));
    plus.innerHTML = `<div class="exo-bilan ${E.erreurs.length ? 'ko' : 'ok'}"><b>${E.erreurs.length ? E.erreurs.length + ' erreur' + (E.erreurs.length > 1 ? 's' : '') : 'Sans erreur'}</b> — ${bon}${extra}${E.erreurs.length ? '<ul>' + E.erreurs.map((x) => `<li>${x.t}</li>`).join('') + '</ul>' : ''}</div>`;
    E.dire(''); };
  hote.querySelector('.exo-fin').onclick = () => ctx.quitter();
  hote.querySelector('.exo-rec').onclick = () => ctx.relancer();
  E.etape(0); return E;
}
const pastille = (THREE, r, l, couleur) => { const g = new THREE.CapsuleGeometry(r, l, 6, 14); g.rotateZ(Math.PI / 2); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: couleur, metalness: 0.7, roughness: 0.3 })); };
const halo = (THREE, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff7a45, transparent: true, opacity: 0.0, depthTest: false })); m.renderOrder = 8; m.userData.hit = true; return m; };

/* ======================= pied à coulisse ======================= */
function pied(ctx) {
  const { THREE, G, R } = ctx, U = G.userData, c = U.coul, gel = U.gel, ec = U.ecran, BEC = -0.104, L = 0.0100;
  const g0 = new THREE.Vector3(-0.02, 0.002, 0.07), jaw = new THREE.Vector3(BEC + L / 2, 0.0036, 0.029);
  const E = base(ctx, 'Pied à coulisse', ['Allumer (ON/OFF)', 'Fermer complètement les becs', 'Remettre à zéro, becs fermés (ZERO)', 'Ouvrir les becs plus large que le comprimé', 'Placer le comprimé à plat entre les becs', 'Refermer jusqu\'au contact, sans serrer', 'Lire le diamètre et le noter (mm)']);
  const S = { on: false, mm: true, origine: -(0.0021 + Math.random() * 0.003), pos: 0.024, tab: 'banc', force: 0, zeroOuvert: false, zeroFait: false };
  c.position.x = S.pos; gel.position.copy(g0);
  /* boutons : in/mm et ON/OFF sont sur la face avant du boîtier ; ZERO sous l'inscription « zero », sur le dessus */
  const B = {};
  for (const [k, p, vis] of [['inmm', [-0.0865, 0.0074, 0.0062], false], ['onoff', [-0.0737, 0.0074, 0.0062], false], ['zero', [-0.0505, 0.0151, -0.0268], true]]) {
    const g = new THREE.Group(); g.position.set(...p); c.add(g);
    if (vis) { const pi = pastille(THREE, 0.0012, 0.0045, 0xc9a24a); g.add(pi); }
    const h = halo(THREE, 0.0042); g.add(h); B[k] = g; g.userData.h = h;
  }
  const lire = () => (S.pos - S.origine) * 1000;
  const affiche = () => { if (!S.on) { ec.userData.set('', '#9aa595'); return; } const mm = lire(); ec.userData.set(S.mm ? mm.toFixed(2) : (mm / 25.4).toFixed(4) + '"', '#b9c7b0'); };
  const pulse = (k) => { const h = B[k].userData.h; h.material.opacity = 0.45; ctx.R.tween(0.4, (e) => { h.material.opacity = 0.45 * (1 - e); }); };
  affiche();
  const suivant = () => { for (let i = 0; i < 7; i++) if (!E.fait.has(i)) { E.etape(i); return i; } return 7; };
  const presse = (k) => () => {
    pulse(k);
    if (k === 'onoff') { S.on = !S.on; affiche(); if (S.on && !E.fait.has(0)) { E.ok(0); E.dire(`Allumé : l'écran affiche ${lire().toFixed(2)} mm alors que les becs sont ouverts de ${(S.pos * 1000).toFixed(1)} mm environ — le zéro n'est pas fait. Fermez les becs.`); } suivant(); return; }
    if (!S.on) { E.dire("L'écran est éteint : allumez d'abord (ON/OFF)."); return; }
    if (k === 'inmm') { S.mm = !S.mm; affiche(); E.dire(S.mm ? 'Affichage en millimètres.' : 'Affichage en pouces (in). En pharmacie, on note les dimensions en millimètres.'); return; }
    if (k === 'zero') {
      if (S.tab === 'becs') { E.faute("Remise à zéro avec le comprimé entre les becs : l'écran affiche 0 sur la pièce elle-même, la mesure est perdue.", 'zeroTab'); S.origine = S.pos; affiche(); return; }
      S.origine = S.pos; affiche();
      if (S.pos > 0.0003) { S.zeroOuvert = true; E.faute(`Zéro fait becs ouverts (${(S.pos * 1000).toFixed(2)} mm) : toutes les mesures seront fausses de cette valeur. Fermez les becs et refaites le zéro.`, 'zeroOuvert'); return; }
      S.zeroOuvert = false; S.zeroFait = true; E.ok(1); E.ok(2); E.dire('Zéro fait, becs fermés : 0.00. Ouvrez maintenant les becs (faites glisser le coulisseau ou la molette).', 'ok'); suivant();
    }
  };
  for (const k of Object.keys(B)) E.cible(B[k].userData.h, presse(k));
  /* glisser le coulisseau (boîtier, molette) le long de la règle */
  const mob = []; c.traverse((o) => { if (o.isMesh && o !== ec && !o.userData.hit) mob.push(o); });
  const plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.01);
  const glisser = (e) => { const p0 = E.surPlan(e, plan); if (!p0) return null; const x0 = G.worldToLocal(p0.clone()).x, pos0 = S.pos; let ecrase = 0;
    return { move: (ev) => { const p = E.surPlan(ev, plan); if (!p) return; const voulu = pos0 + G.worldToLocal(p).x - x0; const min = S.tab === 'becs' ? L : 0;
        S.pos = Math.max(min, Math.min(0.15, voulu)); c.position.x = S.pos; ecrase = Math.max(ecrase, min - voulu); affiche();
        if (S.tab === 'becs' && ecrase > 0.006 && !E.erreurs.some((x) => x.cle === 'serre')) E.faute('Serrage excessif : on referme jusqu\'au simple contact. Trop serré, le comprimé s\'effrite et la lecture est faussée.', 'serre'); },
      up: () => { verifie(); } }; };
  E.cible(c, glisser);
  const verifie = () => {
    if (!E.fait.has(1) && S.pos < 0.0003 && S.on) { E.ok(1); E.dire('Becs fermés. Appuyez sur ZERO.'); }
    if (E.fait.has(2) && S.tab === 'banc' && S.pos > L + 0.003 && !E.fait.has(3)) { E.ok(3); E.dire('Ouvert. Cliquez le comprimé pour le placer à plat entre les becs.'); }
    if (S.tab === 'becs' && Math.abs(S.pos - L) < 0.00002 && !E.fait.has(5)) { E.ok(5); E.dire('Contact sur les deux bords du comprimé : lisez l\'écran.'); lecture(); }
    suivant();
  };
  /* comprimé : cliquer pour le placer entre les becs */
  E.cible(gel, () => {
    if (S.tab === 'becs') return;
    if (S.pos < L + 0.0015) { E.dire(`Les becs ne sont ouverts que de ${(S.pos * 1000).toFixed(1)} mm : ouvrez plus large que le comprimé (≈ 10 mm).`); return; }
    if (!E.fait.has(2)) E.faute('Mesure commencée sans avoir fait le zéro becs fermés.', 'sansZero');
    S.tab = 'becs'; E.ok(4); const a = gel.position.clone(); R.tween(0.8, (e) => { gel.position.lerpVectors(a, jaw, e); gel.position.y += Math.sin(e * Math.PI) * 0.015; });
    E.dire('Comprimé à plat, sa tranche contre le bec fixe. Refermez doucement jusqu\'au contact.'); suivant();
  });
  /* lecture */
  const lecture = () => {
    if (E.plus.querySelector('input')) return;
    E.plus.innerHTML = `<label class="exo-lec">Diamètre lu : <input type="text" inputmode="decimal" size="7" placeholder="0,00"> mm <button>Valider</button></label>`;
    const inp = E.plus.querySelector('input'); inp.focus();
    E.plus.querySelector('button').onclick = () => {
      const x = parseFloat(inp.value.replace(',', '.')); if (!isFinite(x)) return; E.ok(6);
      const ecran = lire(), vrai = L * 1000;
      if (!S.mm && Math.abs(x - ecran / 25.4) < 0.002) E.faute('Valeur relevée en pouces : repassez en millimètres (in/mm) avant de lire.', 'pouce');
      else if (S.zeroOuvert || Math.abs(S.origine) > 0.00005) { if (Math.abs(x - ecran) < 0.015) E.faute(`Lecture fidèle à l'écran (${ecran.toFixed(2)}), mais l'écran est faux : le zéro n'a pas été fait becs fermés. Le comprimé mesure ${vrai.toFixed(2)} mm.`, 'faux0'); else E.faute(`Valeur notée ${x.toFixed(2)} mm : relisez l'écran (deux décimales).`, 'lec'); }
      else if (Math.abs(x - vrai) > 0.015) E.faute(`Valeur notée ${x.toFixed(2)} mm, l'écran affiche ${ecran.toFixed(2)} : relisez avec deux décimales.`, 'lec');
      E.bilan(`diamètre du comprimé : ${vrai.toFixed(2).replace('.', ',')} mm.`, ' On mesure toujours becs propres, zéro fait becs fermés, comprimé à plat et sans serrer ; on note la valeur en mm avec deux décimales.');
    };
  };
  E.dire('Commencez par allumer le pied à coulisse : bouton ON/OFF, sur la face avant du boîtier (cliquez-le). La molette et le boîtier se font glisser à la souris.');
  ctx.cadrer([-0.06, 0.015, 0.02], 0.3);
  return { stop: () => { E.stop(); for (const k in B) c.remove(B[k]); c.position.x = 0; gel.position.copy(g0); ec.userData.set('0.00'); } };
}

/* ======================= micropipette ======================= */
function micropipette(ctx) {
  const { THREE, G, R } = ctx, U = G.userData, m = U.modele;
  let piston = null; m.traverse((o) => { if (!piston && o.name && o.name.startsWith('piston')) piston = o; });
  const cone = []; m.traverse((o) => { if (o.name === 'model_0' || o.name === 'model_4') cone.push(o); });
  const yP = piston.position.y, liqE = U.liqEmbout;
  const E = base(ctx, 'Micropipette', ['Régler le volume sur 150 µL (molette sur le bouton-poussoir)', 'Fixer un cône neuf (cliquer la boîte de cônes)', 'Appuyer jusqu\'au 1er cran, hors du liquide', 'Plonger l\'embout de 2 à 3 mm (bécher bleu)', 'Relâcher lentement le bouton-poussoir', 'Attendre 1 s, puis sortir l\'embout', 'Dans le tube : 1er cran, pause, puis 2e cran (purge)', 'Sortir l\'embout du tube, puis relâcher', 'Éjecter le cône dans la poubelle']);
  const CIBLE = 150, S = { vol: 100, cone: false, p: 0, ou: 'rack', prof: 0, charge: 0, air: false, tAsp: 0, pDepart: 0, distrib: 0, purge: false, verse: 0, gaspi: 0, sale: false, vit: [] };
  /* décor : boîte de cônes (devant la pipette), compteur de volume sur le corps */
  const rack = new THREE.Group(); { const bo = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.034), new THREE.MeshStandardMaterial({ color: 0x2f6fb0, roughness: 0.5 })); bo.position.y = 0.011; rack.add(bo);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.003, 0.036), new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.6 })); pl.position.y = 0.0235; rack.add(pl);
    const tg = new THREE.CylinderGeometry(0.0028, 0.0009, 0.05, 10).translate(0, 0.025, 0), tm = new THREE.MeshStandardMaterial({ color: 0xf2f2ec, transparent: true, opacity: 0.85, roughness: 0.3 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const t = new THREE.Mesh(tg, tm); t.position.set(-0.0195 + i * 0.0078, 0.002, -0.012 + j * 0.008); rack.add(t); } }
  rack.position.set(0, 0, 0.11); G.add(rack);
  const cpt = (() => { const cv = document.createElement('canvas'); cv.width = 96; cv.height = 192; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(0.009, 0.018), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); me.position.set(0, 0.168, 0.0215); m.add(me);
    me.userData.set = (v) => { const g = cv.getContext('2d'); g.fillStyle = '#1d1b18'; g.fillRect(0, 0, 96, 192); g.fillStyle = '#fffdf2'; g.fillRect(8, 8, 80, 176); g.fillStyle = '#1d1b18'; g.font = '600 50px "IBM Plex Mono", monospace'; g.textAlign = 'center';
      const s = String(Math.round(v)).padStart(3, '0'); [...s].forEach((d, i) => { g.fillStyle = i === 2 ? '#c2410c' : '#1d1b18'; g.fillText(d, 48, 56 + i * 54); }); t.needsUpdate = true; }; return me; })();
  const affV = () => { cpt.userData.set(S.vol); };
  /* positions des postes (tête de la pipette au-dessus de chacun) */
  const POSTES = { rack: new THREE.Vector3(0, 0.035, 0.11), bech: new THREE.Vector3(0.09, 0.039, 0.03), tube: new THREE.Vector3(-0.08 + 0.004, 0.085, 0.03), poub: new THREE.Vector3(-0.17, 0.08, 0.03) };
  const NIV = { bech: 0.0325, tube: 0.003 };   // surface du liquide (bas de l'embout = m.position.y)
  const p0 = m.position.clone(); cone.forEach((o) => { o.visible = false; }); liqE.visible = false; U.tube.userData.liq.scale.y = 0.001; U.bech.userData.liq.scale.y = 1;
  m.position.copy(POSTES.rack).add(new THREE.Vector3(0, 0.03, 0)); affV();
  const aller = (k) => { if (S.anim) return; const a = m.position.clone(), b = POSTES[k].clone(); S.anim = true; S.ou = k; S.prof = 0;
    return R.tween(0.9, (e) => { m.position.lerpVectors(a, b, e); m.position.y += Math.sin(e * Math.PI) * 0.06; }).then(() => { S.anim = false; }); };
  const pistonY = () => { piston.position.y = yP - S.p / 1000; };
  const suivant = () => { for (let i = 0; i < 9; i++) if (!E.fait.has(i)) { E.etape(i); return; } };
  const jauge = () => { if (E.fini) return; E.plus.innerHTML = `<div class="exo-jauge"><div class="j"><i style="height:${(S.p / 6.5) * 100}%"></i><b style="top:${4 / 6.5 * 100}%">1er cran</b><b style="top:100%">2e cran</b></div><div class="jt"><span>bouton-poussoir</span><span>volume réglé ${S.vol} µL</span><span>dans le cône ${Math.round(S.charge)} µL</span>${S.ou === 'bech' || S.ou === 'tube' ? '<span>immersion ' + (S.prof * 1000).toFixed(1).replace('.', ',') + ' mm</span>' : ''}</div></div>`; };
  /* molette : régler le volume */
  piston.userData.roue = (e) => { if (S.charge > 0) { E.dire('On ne change pas le volume avec du liquide dans le cône.'); return; } const d = e.deltaY > 0 ? -1 : 1, f = e.shiftKey ? 10 : 1; const nv = S.vol + d * f;
    if (nv > 200 || nv < 20) { E.faute(`Volume hors de la plage de la P200 (20 à 200 µL) : forcer au-delà dérègle la pipette.`, 'plage'); return; } S.vol = nv; affV(); piston.rotation.y += d * 0.3; jauge();
    if (S.vol === CIBLE && !E.fait.has(0)) { E.ok(0); E.dire('150 µL : réglage fait. Fixez un cône neuf (cliquez la boîte bleue).', 'ok'); suivant(); } else if (!E.fait.has(0)) E.dire(`Volume : ${S.vol} µL (molette ; Maj + molette : par 10).`); };
  /* bouton-poussoir : glisser vers le bas (crans), vers le haut pour relâcher ; il reste où on le laisse (le pouce le tient) */
  E.cible(piston, (e) => {
    if (S.anim) return null; const y0 = e.clientY, u0 = S.p < 4 ? S.p : S.p < 4.01 ? 4 : S.p + 1.2; let tPrec = performance.now(), pPrec = S.p;
    return { move: (ev) => { let u = Math.max(0, u0 + (ev.clientY - y0) * 0.035); let p = u < 4 ? u : u < 5.2 ? 4 : Math.min(6.5, 4 + (u - 5.2));   // cran : il faut forcer pour passer au 2e
        const t = performance.now(); if (p < pPrec) S.vit.push((pPrec - p) / Math.max(1, t - tPrec) * 1000); tPrec = t; pPrec = p; bouge(p); },
      up: () => { fin(); } }; });
  const bouge = (p) => {
    const avant = S.p; S.p = p; pistonY();
    if (!S.cone && p > 0.3 && !S.dejaSans) { S.dejaSans = true; E.faute('Le bouton-poussoir s\'actionne avec un cône en place : sans cône, le liquide peut contaminer le corps de la pipette.', 'sansCone'); }
    if (p < avant) {   // relâchement
      if (S.ou === 'bech' && S.prof > 0 && S.cone) { const asp = (avant - p) / 4 * S.vol * (S.pDepart > 4.5 ? 1.25 : 1); if (S.prof < 0.0008) { S.air = true; S.charge += asp * 0.4; } else S.charge += asp; S.tAsp = performance.now(); liqE.visible = true; liqE.scale.y = 0.0002 + 0.022 * Math.min(1.3, S.charge / 150); U.bech.userData.liq.scale.y = Math.max(0.6, 1 - S.charge / 3000); }
      else if (S.ou === 'tube' && S.purge && m.position.y < 0.08) { S.reasp = true; }
    } else if (p > avant) {   // appui
      if (S.ou === 'bech' && S.prof > 0 && S.charge < 1) { if (!S.bulle) { S.bulle = true; E.faute('Appui sur le bouton-poussoir alors que l\'embout est déjà dans le liquide : on chasse de l\'air, des bulles se forment. Le 1er cran se prend AVANT de plonger.', 'bulle'); } }
      if (S.ou === 'tube' && S.charge > 0) { const d = Math.min(S.charge, (p - avant) / 4 * S.vol * (p > 4 ? 0 : 1)); S.charge -= d; S.verse += d; if (p > 4.4) { const r = S.charge; S.verse += r; S.charge = 0; S.purge = true; } liqE.scale.y = 0.0002 + 0.022 * Math.min(1.3, S.charge / 150); if (S.charge <= 0.5) liqE.visible = false; U.tube.userData.liq.scale.y = 0.001 + 0.15 * S.verse / 150; if (p >= 3.9 && !S.tPause) S.tPause = performance.now(); }
    }
    jauge();
  };
  const fin = () => {
    /* fin d'un geste sur le bouton-poussoir : on vérifie l'étape */
    if (!E.fait.has(2) && S.cone && S.p >= 3.9 && S.p < 4.5 && S.ou !== 'tube' && S.prof === 0) { E.ok(2); S.pDepart = S.p; E.dire('1er cran, hors du liquide. Cliquez le bécher bleu pour y amener la pipette, puis plongez l\'embout (glissez le corps vers le bas).', 'ok'); }
    else if (!E.fait.has(2) && S.cone && S.p > 4.5 && S.prof === 0 && S.ou !== 'tube') { S.pDepart = S.p; E.faute('Appui jusqu\'au 2e cran avant d\'aspirer : le volume prélevé sera trop grand. Pour aspirer : 1er cran seulement.', 'cran2'); E.ok(2); }
    if (E.fait.has(3) && !E.fait.has(4) && S.p < 0.3 && S.charge > 0) {
      const v = S.vit.length ? Math.max(...S.vit) : 0; S.vit = []; E.ok(4);
      if (v > 9) E.faute(`Relâché trop vite (${v.toFixed(0)} mm/s) : le liquide gicle dans le cône, bulles et volume faux. Relâchez lentement et régulièrement.`, 'vite');
      else E.dire('Relâché lentement : le liquide monte dans le cône. Attendez une seconde, puis sortez l\'embout (glissez le corps vers le haut).', 'ok');
      if (S.air) E.faute('Embout pas assez immergé : de l\'air a été aspiré avec le liquide.', 'air');
    }
    if (S.ou === 'tube' && S.purge && S.p < 0.3 && !E.fait.has(7)) { E.ok(7); if (S.reasp || m.position.y < 0.08) E.faute('Bouton relâché avec l\'embout encore dans le liquide : on réaspire une partie de ce qu\'on vient de distribuer. Sortir d\'abord, relâcher ensuite.', 'reasp'); else E.dire('Bien : sorti, puis relâché. Amenez la pipette au-dessus de la poubelle (cliquez-la) et éjectez le cône.', 'ok'); }
    if (S.ou === 'tube' && S.p >= 6.3 && !E.fait.has(6)) { E.ok(6); const pause = S.tPause ? performance.now() - S.tPause : 0; if (pause < 700) E.faute('Pas de pause au 1er cran : marquez une seconde au 1er cran avant de purger (2e cran), pour laisser le liquide s\'écouler le long de la paroi.', 'pause'); else E.dire('Purge au 2e cran : le cône est vide. Gardez le bouton enfoncé et sortez l\'embout du tube (glissez vers le haut).', 'ok'); }
    suivant(); jauge();
  };
  /* corps de la pipette : glisser verticalement pour plonger/sortir l'embout */
  const corps = []; m.traverse((o) => { if (o.isMesh && o !== piston && !cone.includes(o) && o !== cpt && o !== liqE) corps.push(o); });
  corps.forEach((o) => E.cible(o, (e) => {
    if (S.anim || !(S.ou === 'bech' || S.ou === 'tube')) { E.dire('Cliquez un poste (boîte de cônes, bécher, tube, poubelle) pour y amener la pipette.'); return null; }
    const y0 = e.clientY, b0 = m.position.y, base = POSTES[S.ou].y, niv = NIV[S.ou];
    return { move: (ev) => { const y = Math.min(S.ou === 'tube' ? 0.095 : base + 0.03, Math.max(niv - (S.ou === 'tube' ? 0.0015 : 0.012), b0 - (ev.clientY - y0) * (S.ou === 'tube' ? 0.0006 : 0.0001))); m.position.y = y; S.prof = Math.max(0, niv - y);
        if (S.ou === 'bech' && S.prof > 0 && S.p < 3.9 && S.charge < 1 && !E.fait.has(2) && !S.plongeSans) { S.plongeSans = true; E.faute('Embout plongé sans avoir pris le 1er cran : il faut appuyer AVANT d\'entrer dans le liquide.', 'avant'); }
        jauge(); },
      up: () => {
        if (S.ou === 'bech' && S.prof > 0 && !E.fait.has(3) && S.cone) { const mm = S.prof * 1000; E.ok(3); if (mm > 5) E.faute(`Embout plongé trop profond (${mm.toFixed(1)} mm) : des gouttes restent sur l'extérieur du cône et faussent le volume. Visez 2 à 3 mm.`, 'prof'); else if (mm < 1) { E.dire(`Seulement ${mm.toFixed(1)} mm : risque d'aspirer de l'air. Visez 2 à 3 mm.`); } else E.dire(`Immersion ${mm.toFixed(1).replace('.', ',')} mm : bien. Relâchez lentement le bouton-poussoir (glissez-le vers le haut).`, 'ok'); }
        if (S.ou === 'bech' && S.prof === 0 && m.position.y > NIV.bech + 0.004 && S.charge > 0 && E.fait.has(4) && !E.fait.has(5)) { E.ok(5); if (performance.now() - S.tAsp < 900) E.faute('Embout sorti sans attendre : laissez une seconde au liquide pour finir de monter.', 'attente'); else E.dire('Cône chargé. Cliquez le tube pour distribuer.', 'ok'); }
        if (S.ou === 'tube' && m.position.y >= 0.08 && S.purge && S.p > 6) E.dire('Embout sorti du tube : relâchez maintenant le bouton-poussoir.', 'ok');
        suivant(); jauge(); } };
  }));
  /* postes : clic pour y amener la pipette */
  const tubeBas = () => { if (S.ou === 'tube') { m.position.y = NIV.tube + 0.004; S.prof = 0; } };
  E.cible(rack, () => {
    if (S.cone) { E.dire('Un cône est déjà en place.'); return; } aller('rack').then(() => R.tween(0.5, (e) => { m.position.y = POSTES.rack.y - 0.012 * Math.sin(e * Math.PI); })).then(() => { S.cone = true; cone.forEach((o) => { o.visible = true; }); E.ok(1); E.dire('Cône neuf fixé (enfoncé d\'un geste ferme). Appuyez sur le bouton-poussoir jusqu\'au 1er cran : glissez-le vers le bas, vous sentirez une résistance.', 'ok'); suivant(); jauge(); });
  });
  E.cible(U.bech, () => { if (!S.cone) { E.dire('Fixez d\'abord un cône neuf.'); return; } if (S.ou !== 'bech') aller('bech').then(jauge); });
  E.cible(U.tube, () => { if (S.charge <= 0) { E.dire('Le cône est vide : prélevez d\'abord dans le bécher.'); return; } if (S.ou !== 'tube') aller('tube').then(() => { tubeBas(); E.dire('Embout contre la paroi du tube. Appuyez jusqu\'au 1er cran, marquez une pause, puis allez au 2e cran.'); jauge(); }); });
  E.cible(U.poub, () => { if (S.ou !== 'poub') aller('poub').then(() => { E.dire('Au-dessus de la poubelle : appuyez sur l\'éjecteur (cliquez le haut du corps, à côté du bouton-poussoir).'); E.etape(8); }); });
  /* éjecteur : la partie haute du corps (model_3) */
  const ejecter = () => { if (!S.cone) return; if (S.ou !== 'poub') { E.faute('Cône éjecté ailleurs que dans la poubelle : on jette le cône usagé directement dans le conteneur prévu, sans le toucher.', 'ejecte'); }
    S.cone = false; R.tween(0.7, (e) => { cone.forEach((o) => { o.position.y = -0.06 * e * e; }); }).then(() => { cone.forEach((o) => { o.visible = false; o.position.y = 0; }); });
    const manque = [...document.querySelectorAll('.exo-et li')].map((l, i) => (i < 8 && !E.fait.has(i) ? l.textContent.toLowerCase() : null)).filter(Boolean);
    if (manque.length) E.faute('Étapes sautées : ' + manque.join(' ; ') + '.', 'saute');
    E.ok(8); const ecart = S.verse - S.vol;
    E.bilan(`volume distribué ≈ ${Math.round(S.verse)} µL pour ${S.vol} µL demandés (${ecart >= 0 ? '+' : ''}${Math.round(ecart)} µL).`, ' Geste juste : 1er cran hors du liquide, immersion de 2 à 3 mm, relâchement lent, distribution contre la paroi avec purge au 2e cran, sortie avant de relâcher.'); };
  /* le haut du corps éjecte quand on est au-dessus de la poubelle ou cône chargé ; sinon il sert à glisser */
  const hot = halo(THREE, 0.012); hot.position.set(-0.006, 0.205, 0.012); m.add(hot); E.cible(hot, () => { ejecter(); return null; });
  E.dire('Réglez le volume : molette de la souris sur le bouton-poussoir (en haut), jusqu\'à 150 µL. Le compteur se lit de haut en bas.');
  ctx.cadrer([-0.04, 0.14, 0.04], 0.75, [0.1, 0.25, 0.95]); jauge();
  return { stop: () => { E.stop(); G.remove(rack); m.remove(cpt); m.remove(hot); m.position.copy(p0); piston.position.y = yP; piston.rotation.y = 0; cone.forEach((o) => { o.visible = true; o.position.set(0, 0, 0); }); liqE.visible = false; U.tube.userData.liq.scale.y = 0.001; U.bech.userData.liq.scale.y = 1; } };
}

/* ======================= instruments industriels utilisables en TP =======================
   Moteur commun : chaque pas est un clic sur une pièce nommée du modèle (avec pièges : mauvaise pièce, bouton lancé trop tôt),
   un choix (une erreur par mauvaise réponse, on recommence jusqu'à la bonne) ou une saisie de calcul (une seule tentative).
   Les pas « puis » rejouent les animations de la démonstration (ouvre, tourne, oscille, brille, courbe…). */
const IND = {
  centrifugeuse: { titre: 'Centrifugeuse', intro: 'Ouvrez, chargez des godets équilibrés, réglez en g, lancez et attendez l\'arrêt complet.', bilan: 'Tubes équilibrés, couvercle verrouillé, force en g, arrêt complet avant ouverture.', pas: [
    { li: 'Ouvrir le couvercle', voir: 'sample_lid_shell', d: 1, clic: 'sample_lid_shell', dit: 'Cliquez le couvercle pour l\'ouvrir.', puis: [['ouvre', 'couvercle', 1, 1.2]] },
    { li: 'Préparer des tubes équilibrés', q: 'Vous avez un tube de sang de 12,0 g à centrifuger. Que chargez-vous ?', o: [['Le tube + un tube d\'eau de 12,0 g dans le godet opposé', 1], ['Le tube seul', 0, 'Un rotor déséquilibré vibre, s\'use et peut se rompre : toujours un contrepoids de même masse en face.'], ['Le tube + un tube d\'eau de 9 g dans le godet voisin', 0, 'Le contrepoids doit avoir la même masse (± 0,1 g) et être placé symétriquement, dans le godet opposé.']] },
    { li: 'Charger les godets opposés', voir: 'rotor_spin', d: 0.6, clic: 'rotor_large_bucket_1', dit: 'Cliquez un godet pour y placer le tube (son contrepoids va dans le godet opposé).', puis: [['brille', 'rotor_large_bucket_1', '#ffcc33'], ['brille', 'rotor_large_bucket_2', '#ffcc33'], ['attendre', 0.6]] },
    { li: 'Fermer le couvercle', voir: 'sample_lid_shell', d: 1, clic: 'sample_lid_shell', dit: 'Fermez le couvercle (verrouillage).', piege: ['Démarrer tout de suite', 'Couvercle ouvert : la centrifugeuse refuse de démarrer, le verrouillage est une sécurité.'], puis: [['ouvre', 'couvercle', 0, 1.2], ['brille', 'rotor_large_bucket_1', null], ['brille', 'rotor_large_bucket_2', null]] },
    { li: 'Convertir tr/min en g', q: 'Le protocole demande 4 000 × g. Rayon du rotor r = 18 cm. Vitesse N (tr/min) ? (FCR = 1,118·10⁻⁵ × r(cm) × N²)', unite: 'tr/min', v: Math.sqrt(4000 / (1.118e-5 * 18)), tol: 0.03, expl: 'N = √(4 000 / (1,118·10⁻⁵ × 18)) ≈ 4 460 tr/min. On règle la force en g : la vitesse seule ne veut rien dire sans le rayon.' },
    { li: 'Lancer (4 °C, 10 min)', bouton: 'Démarrer la centrifugation', puis: [['transp', 'sample_lid*', 0.25], ['tourne', 'rotor', 3], ['texte', '4 000 × g · 4 °C · 10 min'], ['attendre', 2]] },
    { li: 'Attendre l\'arrêt complet', q: 'Fin du temps : le rotor ralentit encore. Que faites-vous ?', o: [['J\'attends l\'arrêt complet et le déverrouillage', 1], ['J\'ouvre pour gagner du temps', 0, 'Jamais : le couvercle reste verrouillé tant que le rotor tourne ; ouvrir (ou forcer) expose aux projections et remet le culot en suspension.']], puis: [['tourne', 'rotor', 0], ['transp', 'sample_lid*', null], ['texte', 'Fin de cycle : déverrouillage'], ['attendre', 0.8]] },
  ] },
  titrateur: { titre: 'Titrateur potentiométrique', intro: 'Électrode étalonnée, bécher sous la pointe, agitation, dosage, équivalence et calcul du titre.', bilan: 'Électrode étalonnée et immergée, agitation, équivalence au maximum de la dérivée.', pas: [
    { li: 'Électrode prête', q: 'Avant le dosage, l\'électrode de verre combinée doit être…', o: [['étalonnée avec deux tampons (pH 4 et 7) et rincée', 1], ['séchée à l\'air', 0, 'Une électrode de verre ne se sèche jamais : la membrane doit rester hydratée (stockage en KCl 3 M).'], ['utilisée directement', 0, 'Sans étalonnage, les valeurs de pH (ou de potentiel) sont fausses.']] },
    { li: 'Bécher sous la pointe', voir: 'stirrer_platform', d: 0.5, clic: 'stirrer_platform', dit: 'Cliquez la platine d\'agitation pour y poser le bécher (20,0 mL d\'acide).', puis: [['brille', 'stirrer_platform', '#ffcc33'], ['attendre', 0.5], ['brille', 'stirrer_platform', null]] },
    { li: 'Lancer l\'agitation', clic: 'stir_bar', dit: 'Cliquez le barreau aimanté pour lancer l\'agitation.', piege: ['Lancer le dosage sans agiter', 'Sans agitation, le titrant n\'est pas mélangé : potentiel instable, équivalence décalée.'], puis: [['tourne', 'barreau', 4]] },
    { li: 'Pointe et électrode immergées', q: 'Où placer la pointe de dosage et l\'électrode ?', o: [['Immergées, la pointe loin de l\'électrode, hors du vortex du barreau', 1], ['Pointe au-dessus du liquide', 0, 'Les gouttes qui tombent faussent les petits volumes près de l\'équivalence ; la pointe plonge.']] },
    { li: 'Doser', voir: 'dosing_module', d: 0.6, bouton: 'Lancer le dosage (NaOH 0,100 mol/L)', puis: [['ouvre', 'piston', 1, 2], ['voir', 'electrode_holder', 0.5], ['courbe', 'titrage', 2.5], ['texte', 'Équivalence : V = 12,35 mL']] },
    { li: 'Repérer l\'équivalence', q: 'Comment le titrateur détermine-t-il l\'équivalence ?', o: [['Au maximum de la dérivée dE/dV (point d\'inflexion du saut)', 1], ['Quand le pH vaut 7', 0, 'Le pH à l\'équivalence dépend du couple (acide faible : pH > 7) ; on prend le point d\'inflexion.']] },
    { li: 'Calculer la concentration', q: 'Veq = 12,35 mL de NaOH 0,100 mol/L pour 20,0 mL d\'acide monoprotique. C (mol/L) ?', unite: 'mol/L', v: 0.1 * 12.35 / 20, tol: 0.01, expl: 'C = 0,100 × 12,35 / 20,0 = 0,0618 mol/L.', puis: [['tourne', 'barreau', 0], ['ouvre', 'piston', 0, 1]] },
  ] },
  fusion: { titre: 'Point de fusion', intro: 'Capillaires bien remplis, rampe lente, lecture du début et de la fin de fusion.', bilan: 'Poudre sèche tassée sur 3 mm, rampe de 1 °C/min, comparaison à la monographie.', pas: [
    { li: 'Remplir les capillaires', q: 'Comment remplir le capillaire ?', o: [['Poudre sèche, finement broyée, tassée sur environ 3 mm', 1], ['Poudre non tassée sur 1 cm', 0, 'Trop de poudre, mal tassée : mauvais transfert de chaleur, fusion étalée et trop haute.']] },
    { li: 'Placer dans le bloc', voir: 'capillary_insert', d: 0.4, clic: 'capillary_insert', dit: 'Cliquez le bloc pour y glisser les capillaires.', puis: [['brille', 'capillary*', '#ffcc33'], ['attendre', 0.6], ['brille', 'capillary*', null]] },
    { li: 'Choisir la rampe', q: 'Paracétamol attendu vers 170 °C. Programme ?', o: [['Montée rapide jusqu\'à 160 °C puis 1 °C/min', 1], ['10 °C/min de bout en bout', 0, 'Une rampe rapide fait lire trop haut (retard thermique) : 1 °C/min près du point attendu.']] },
    { li: 'Chauffer et observer', bouton: 'Lancer la mesure', puis: [['transp', 'housing', 0.3], ['transp', 'top_cover', 0.3], ['brille', 'heater', '#ff6a3d'], ['brille', 'camera_sensor', '#4aa3ff'], ['courbe', 'fusion', 2.5], ['brille', 'heater', null], ['brille', 'camera_sensor', null], ['transp', 'housing', null], ['transp', 'top_cover', null], ['texte', 'Fusion : 169,4 – 170,6 °C (paracétamol : 168 – 172 °C)']] },
    { li: 'Conclure', q: 'Le mélange paracétamol + excipient fond à 158 – 165 °C. Interprétation ?', o: [['Impureté ou interaction : point de fusion abaissé et intervalle élargi', 1], ['Le mélange est plus pur', 0, 'Une impureté abaisse le point de fusion et élargit l\'intervalle (abaissement cryoscopique).']] },
  ] },
  incubateur: { titre: 'Incubateur à CO₂', intro: 'Ouvrir les deux portes, ranger les flasques, refermer et vérifier l\'atmosphère.', bilan: 'Bouchons ventilés, portes vite refermées, 37 °C, 5 % CO₂, bac d\'eau plein.', pas: [
    { li: 'Porte extérieure', voir: 'outer_door', d: 1.4, clic: 'outer_door', dit: 'Ouvrez la porte extérieure.', puis: [['ouvre', 'porte', 1, 1.2]] },
    { li: 'Porte vitrée', clic: ['inner_door', 'inner_door_glass'], dit: 'Ouvrez la porte intérieure vitrée.', puis: [['ouvre', 'vitre', 1, 1]] },
    { li: 'Flasques', q: 'Les flasques de culture ont…', o: [['un bouchon à filtre (ventilé) pour les échanges de CO₂', 1], ['un bouchon vissé à fond, étanche', 0, 'Un bouchon étanche empêche l\'équilibre avec le CO₂ de l\'enceinte : le milieu s\'alcalinise.']] },
    { li: 'Ranger sur l\'étagère', voir: 'shelf_rack', d: 1, clic: ['shelf_rack', 'shelf*'], dit: 'Cliquez une étagère pour poser les flasques.', puis: [['brille', 'shelf_1', '#ffcc33'], ['attendre', 0.6], ['brille', 'shelf_1', null]] },
    { li: 'Refermer vite', voir: 'outer_door', d: 1.4, clic: ['inner_door', 'inner_door_glass'], dit: 'Refermez la porte vitrée (chaque ouverture fait chuter le CO₂ et l\'humidité).', puis: [['ouvre', 'vitre', 0, 1], ['ouvre', 'porte', 0, 1.2]] },
    { li: 'Rôle du CO₂', voir: 'touch_screen', d: 0.5, q: 'Pourquoi 5 % de CO₂ ?', o: [['Il équilibre le tampon bicarbonate du milieu à pH 7,4', 1], ['Il nourrit les cellules', 0, 'Les cellules animales ne fixent pas le CO₂ : il sert à tamponner le milieu (bicarbonate).']], puis: [['texte', '37,0 °C · CO₂ 5,0 % · HR 95 %']] },
  ] },
  agitateur: { titre: 'Agitateur orbital incubé', intro: 'Erlenmeyers peu remplis et fixés, réglage, agitation, suivi de croissance.', bilan: 'Remplissage ≤ 20 % pour l\'aération, fixation, 37 °C et 200 tr/min, DO600.', pas: [
    { li: 'Ouvrir le capot', voir: 'hood', d: 1.1, clic: 'hood', dit: 'Ouvrez le capot.', puis: [['ouvre', 'capot', 1, 1.2]] },
    { li: 'Remplir l\'erlenmeyer', q: 'Erlenmeyer de 250 mL : volume de culture ?', o: [['50 mL (20 % du volume)', 1], ['200 mL', 0, 'Trop rempli, la surface d\'échange est faible : les bactéries manquent d\'oxygène ; au plus 20 à 25 % du volume.']] },
    { li: 'Fixer', voir: 'platform', d: 0.8, clic: ['fixture_frame', 'fixture_rollers', 'platform'], dit: 'Cliquez les fixations (ou le plateau) pour bloquer l\'erlenmeyer.', puis: [['brille', 'fixture_frame', '#ffcc33'], ['attendre', 0.5], ['brille', 'fixture_frame', null]] },
    { li: 'Fermer', voir: 'hood', d: 1.1, clic: ['hood', 'hood*'], dit: 'Refermez le capot.', piege: ['Lancer capot ouvert', 'Capot ouvert : la température n\'est pas tenue et un erlenmeyer mal fixé peut être éjecté.'], puis: [['ouvre', 'capot', 0, 1.2]] },
    { li: 'Agiter', voir: 'control_panel', d: 0.5, bouton: 'Démarrer (37 °C, 200 tr/min)', puis: [['texte', '37 °C · 200 tr/min · 16 h'], ['voir', 'platform', 1], ['oscille', 'plateau', 1, 3], ['attendre', 2], ['oscille', 'plateau', 0, 0], ['courbe', 'croissance', 2.5]] },
    { li: 'Suivi', q: 'Comment suivre la croissance ?', o: [['Densité optique à 600 nm à intervalles réguliers', 1], ['Pesée de l\'erlenmeyer', 0, 'On mesure la turbidité (DO600), proportionnelle à la biomasse en phase exponentielle.']] },
  ] },
  lecteur: { titre: 'Lecteur de microplaques', intro: 'Tiroir, plaque orientée, longueur d\'onde, lecture et calcul par la gamme.', bilan: 'A1 en haut à gauche, 450 nm pour le TMB arrêté, concentration par la gamme.', pas: [
    { li: 'Sortir le tiroir', voir: 'plate_carrier', d: 0.8, clic: 'plate_carrier', dit: 'Cliquez le tiroir pour le sortir.', puis: [['ouvre', 'tiroir', 1, 1.2]] },
    { li: 'Orienter la plaque', q: 'Sens de la microplaque ?', o: [['Puits A1 en haut à gauche (coin biseauté)', 1], ['Peu importe', 0, 'Plaque tournée : les puits sont inversés (H12 lu comme A1), la gamme et les échantillons sont confondus.']] },
    { li: 'Poser la plaque', clic: 'microplate', dit: 'Cliquez la plaque pour la poser, puis le tiroir rentre.', puis: [['brille', 'microplate', '#ffcc33'], ['attendre', 0.5], ['brille', 'microplate', null], ['ouvre', 'tiroir', 0, 1.2]] },
    { li: 'Longueur d\'onde', q: 'ELISA révélé au TMB, arrêté par H₂SO₄ (jaune). Longueur d\'onde ?', o: [['450 nm', 1], ['595 nm', 0, '595 nm est celle du Bradford (bleu de Coomassie) ; le TMB arrêté (jaune) se lit à 450 nm.'], ['280 nm', 0, '280 nm (protéines) demande des plaques UV ; ici on lit le produit coloré à 450 nm.']] },
    { li: 'Lire', bouton: 'Lancer la lecture', puis: [['transp', 'reader_housing', 0.25], ['voir', 'optical_head', 0.7], ['brille', 'optical_head', '#9b7bff'], ['oscille', 'tiroir', 0.15, 1.5], ['attendre', 1.5], ['oscille', 'tiroir', 0, 0], ['brille', 'optical_head', null], ['transp', 'reader_housing', null], ['courbe', 'plaque', 2]] },
    { li: 'Calculer', q: 'Gamme : A = 0,050 + 0,0021 × C (C en pg/mL). Échantillon : A = 0,470. C ?', unite: 'pg/mL', v: (0.47 - 0.05) / 0.0021, tol: 0.02, expl: 'C = (0,470 − 0,050) / 0,0021 = 200 pg/mL (dans la gamme : pas de dilution à refaire).' },
  ] },
  laveur: { titre: 'Laveur de microplaques', intro: 'Amorcer, poser la plaque, laver 3 à 5 fois, vérifier les puits.', bilan: 'Amorçage, plaque bien posée, 3 à 5 cycles, puits vidés sans les assécher.', pas: [
    { li: 'Amorcer', voir: 'prime_trough', d: 0.6, clic: 'prime_trough', dit: 'Lancez l\'amorçage (prime) : cliquez le bac d\'amorçage.', piege: ['Laver sans amorcer', 'Sans amorçage, les tubulures contiennent de l\'air : certains puits ne reçoivent pas de tampon.'], puis: [['brille', 'manifold', '#4aa3ff'], ['attendre', 0.6], ['brille', 'manifold', null]] },
    { li: 'Poser la plaque', voir: 'C405CarrierSeat', d: 0.6, clic: ['C405CarrierSeat', 'C405InspectionPlate'], dit: 'Cliquez la plaque puis le porte-plaque pour la poser (A1 au repère).', puis: [['brille', 'C405InspectionPlate', '#ffcc33'], ['attendre', 0.5], ['brille', 'C405InspectionPlate', null]] },
    { li: 'Nombre de lavages', q: 'Entre deux incubations d\'un ELISA, on lave…', o: [['3 à 5 fois avec le tampon PBS-Tween', 1], ['une fois à l\'eau', 0, 'Un seul lavage laisse des anticorps non fixés : bruit de fond élevé, faux positifs.']] },
    { li: 'Laver', voir: 'manifold', d: 0.6, bouton: 'Lancer 3 cycles', puis: [['ouvre', 'tete', 1, 0.6], ['brille', 'manifold', '#4aa3ff'], ['attendre', 0.5], ['brille', 'manifold', '#ff9f43'], ['ouvre', 'tete', 0, 0.4], ['ouvre', 'tete', 1, 0.4], ['ouvre', 'tete', 0, 0.4], ['ouvre', 'tete', 1, 0.4], ['ouvre', 'tete', 0, 0.4], ['brille', 'manifold', null]] },
    { li: 'Après le lavage', q: 'Après le dernier cycle…', o: [['On ajoute vite le réactif suivant, sans laisser sécher les puits', 1], ['On laisse sécher la plaque 30 min', 0, 'Des puits secs dénaturent les protéines fixées : signal faible et irrégulier.']] },
  ] },
  hplc: { titre: 'HPLC', intro: 'Pompe purgée, flacon filtré, test de conformité, injection et dosage par étalonnage externe.', bilan: 'Phase mobile dégazée, échantillon filtré, SST conforme, calcul par étalonnage externe.', pas: [
    { li: 'Purger la pompe', voir: 'pump_module', d: 0.7, clic: 'pump_module', dit: 'Cliquez la pompe pour purger (phase mobile filtrée et dégazée).', puis: [['brille', 'pump_module', '#4aa3ff'], ['attendre', 0.6], ['brille', 'pump_module', null]] },
    { li: 'Préparer le flacon', q: 'L\'échantillon est…', o: [['filtré sur 0,45 µm, dans un flacon serti à septum', 1], ['injecté trouble, non filtré', 0, 'Les particules colmatent l\'injecteur et la tête de colonne : pression qui monte, pics déformés.']] },
    { li: 'Charger le passeur', voir: 'injector_module', d: 0.7, clic: 'injector_door', dit: 'Ouvrez la porte du passeur.', puis: [['ouvre', 'porte', 1, 1], ['attendre', 0.5], ['ouvre', 'porte', 0, 0.8]] },
    { li: 'Test de conformité (SST)', q: 'Six injections de l\'étalon : quels critères vérifier avant d\'analyser ?', o: [['Résolution, facteur de symétrie (0,8 à 1,5) et répétabilité des aires', 1], ['La couleur de la phase mobile', 0, 'Le SST porte sur la séparation (résolution), la forme des pics (symétrie) et la répétabilité (écart-type relatif des aires).']] },
    { li: 'Injecter', voir: 'detector_module', d: 0.8, bouton: 'Lancer la séquence', puis: [['brille', 'column_holder', '#ffb347'], ['attendre', 0.6], ['brille', 'column_holder', null], ['brille', 'detector_module', '#9b7bff'], ['courbe', 'hplc', 2.5], ['brille', 'detector_module', null]] },
    { li: 'Calculer', q: 'Étalon 50,0 µg/mL : aire 1 520. Échantillon : aire 1 478. Concentration (µg/mL) ?', unite: 'µg/mL', v: 50 * 1478 / 1520, tol: 0.01, expl: 'C = 50,0 × 1 478 / 1 520 = 48,6 µg/mL (étalonnage externe à un point).' },
  ] },
  qpcr: { titre: 'qPCR', intro: 'Plaque scellée, couvercle chauffant, cycles, gamme d\'étalonnage et calcul du nombre de copies.', bilan: 'Plaque scellée sans bulles, contrôles négatifs, efficacité par la pente, quantification par la gamme.', pas: [
    { li: 'Préparer la plaque', q: 'Avant de charger la plaque 96 puits…', o: [['film optique bien scellé, plaque centrifugée (pas de bulles), témoins sans matrice (NTC) inclus', 1], ['on laisse la plaque ouverte pour la fluorescence', 0, 'Sans film, l\'évaporation à 95 °C fausse les Ct et contamine le bloc ; la lecture se fait à travers le film optique.']] },
    { li: 'Ouvrir le couvercle', voir: 'lid', d: 0.9, clic: 'lid', dit: 'Cliquez le couvercle chauffant pour l\'ouvrir.', puis: [['ouvre', 'couvercle', 1, 1.2]] },
    { li: 'Poser la plaque', clic: 'sample_block', dit: 'Cliquez le bloc 96 puits pour y poser la plaque (A1 au repère).', puis: [['brille', 'sample_block', '#ffcc33'], ['attendre', 0.6], ['brille', 'sample_block', null]] },
    { li: 'Fermer', clic: 'lid', dit: 'Refermez le couvercle chauffant (105 °C, évite la condensation).', piege: ['Lancer couvercle ouvert', 'Couvercle ouvert : condensation sur le film, évaporation, fluorescence mal lue.'], puis: [['ouvre', 'couvercle', 0, 1.2]] },
    { li: 'Cycler', voir: 'touch_screen', d: 0.5, bouton: 'Lancer 40 cycles (95 °C 15 s / 60 °C 60 s)', puis: [['brille', 'lid', '#ff6a3d'], ['attendre', 0.5], ['brille', 'lid', '#4aa3ff'], ['attendre', 0.5], ['brille', 'lid', '#ff6a3d'], ['attendre', 0.5], ['brille', 'lid', null], ['courbe', 'qpcr', 2.5]] },
    { li: 'Efficacité', q: 'Gamme de dilutions au 1/10 : pente Ct = f(log N) = −3,32. Efficacité ?', o: [['≈ 100 % (E = 10^(−1/pente) − 1)', 1], ['≈ 33 %', 0, 'E = 10^(1/3,32) − 1 ≈ 1,00 : chaque cycle double la quantité d\'ADN ; on accepte 90 à 110 %.']] },
    { li: 'Quantifier', q: 'Ct = −3,32 × log N + 38. L\'échantillon donne Ct = 24,72. Nombre de copies N ?', unite: 'copies', v: 10 ** ((38 - 24.72) / 3.32), tol: 0.05, expl: 'log N = (38 − 24,72) / 3,32 = 4,0 → N = 10 000 copies.' },
  ] },
  opentrons: { titre: 'Robot pipeteur', intro: 'Plan du plateau, cônes, dilutions en série au 1/10 et calcul des concentrations.', bilan: 'Plateau déclaré, un cône neuf par transfert, mélange, dilutions en série vérifiées.', pas: [
    { li: 'Déclarer le plateau', voir: 'deck', d: 1.2, clic: 'deck', dit: 'Cliquez le plateau pour placer boîte de cônes, réservoir de diluant et plaque.', puis: [['brille', 'deck', '#ffcc33'], ['attendre', 0.6], ['brille', 'deck', null]] },
    { li: 'Protocole', q: 'Dilutions au 1/10 dans 200 µL : à chaque puits on transfère…', o: [['20 µL dans 180 µL de diluant', 1], ['10 µL dans 200 µL', 0, '10 + 200 = 210 µL : c\'est un 1/21. Pour un 1/10 de 200 µL : 20 µL d\'échantillon + 180 µL de diluant.']] },
    { li: 'Cônes', q: 'Entre deux dilutions, le robot…', o: [['change de cône et mélange par aspirations-refoulements', 1], ['garde le même cône pour aller plus vite', 0, 'Le cône garde un film de la solution plus concentrée : contamination croisée, gamme fausse.']] },
    { li: 'Lancer', voir: 'deck', d: 1.2, bouton: 'Lancer le protocole', puis: [['ouvre', 'x', 0.3, 0.8], ['ouvre', 'y', 0.2, 0.8], ['ouvre', 'z', 1, 0.6], ['brille', 'pipette', '#4aa3ff'], ['ouvre', 'z', 0, 0.6], ['ouvre', 'x', 0.6, 0.8], ['ouvre', 'z', 1, 0.6], ['ouvre', 'z', 0, 0.6], ['brille', 'pipette', null], ['ouvre', 'x', 0, 1], ['ouvre', 'y', 0, 1]] },
    { li: 'Calculer', q: 'Solution mère 1 000 µg/mL, 4 dilutions successives au 1/10. Concentration du 4e puits (µg/mL) ?', unite: 'µg/mL', v: 0.1, tol: 0.01, expl: '1 000 / 10⁴ = 0,1 µg/mL (100 ng/mL).' },
  ] },
  gc: { titre: 'CPG : solvant résiduel', intro: 'Septum, injection, programme de four, FID et dosage d\'un solvant résiduel (ICH Q3C).', bilan: 'Septum intact, four fermé, FID allumé, dosage par étalon et comparaison à la limite ICH.', pas: [
    { li: 'Vérifier le septum', voir: 'inlet_body', d: 0.6, clic: 'septum', dit: 'Cliquez le septum de l\'injecteur pour le contrôler.', puis: [['brille', 'inlet_body', '#ff7043'], ['attendre', 0.6], ['brille', 'inlet_body', null]] },
    { li: 'Principe du FID', q: 'Le détecteur FID mesure…', o: [['les ions formés par la combustion des composés organiques dans une flamme H₂/air', 1], ['l\'absorbance UV', 0, 'L\'UV sert en HPLC ; le FID brûle l\'effluent et mesure le courant d\'ions : très sensible aux composés carbonés, insensible à l\'eau.']] },
    { li: 'Four fermé', voir: 'oven_door', d: 1, q: 'Porte du four ouverte pendant l\'analyse ?', o: [['Jamais : la température programmée ne serait pas tenue', 1], ['Oui, pour refroidir la colonne', 0, 'Ouvrir le four casse le programme de température : temps de rétention faux.']] },
    { li: 'Injecter et analyser', bouton: 'Injecter (headspace) et lancer', puis: [['voir', 'oven_door', 1], ['tourne', 'ventilo', 6], ['brille', 'oven_door', '#ff6a3d'], ['attendre', 1.4], ['brille', 'oven_door', null], ['tourne', 'ventilo', 0], ['voir', 'fid_body', 0.6], ['brille', 'fid_body', '#ffcc33'], ['attendre', 0.6], ['brille', 'fid_body', null], ['courbe', 'gc', 2.5]] },
    { li: 'Doser l\'éthanol', q: 'Étalon éthanol 5 000 ppm : aire 2,10·10⁵. Échantillon : aire 0,84·10⁵. Teneur (ppm) ?', unite: 'ppm', v: 2000, tol: 0.02, expl: 'C = 5 000 × 0,84 / 2,10 = 2 000 ppm : conforme (éthanol, classe 3 ICH Q3C, limite 5 000 ppm).' },
  ] },
  toc: { titre: 'COT : eau purifiée', intro: 'Prélèvement, carbone minéral, combustion, NDIR et conformité Ph. Eur.', bilan: 'Flacon propre, carbone minéral retranché, COT comparé à la limite de 0,5 mg/L.', pas: [
    { li: 'Flacon', q: 'Pour prélever l\'eau purifiée…', o: [['flacon en verre décontaminé du carbone (ou certifié COT), rempli sans bulle d\'air', 1], ['flacon en plastique quelconque', 0, 'Le plastique relargue du carbone organique : COT faussement élevé.']] },
    { li: 'Ouvrir le capot', voir: 'syringe_barrel', d: 0.6, clic: ['top_cover', 'syringe_barrel'], dit: 'Cliquez le capot ou la seringue pour accéder au prélèvement.', puis: [['ouvre', 'capot', 1, 1.2], ['ouvre', 'piston', 1, 1], ['tourne', 'vanne', 0.5], ['attendre', 0.5], ['tourne', 'vanne', 0]] },
    { li: 'Carbone minéral', q: 'Méthode NPOC : à quoi servent l\'acidification et le barbotage ?', o: [['À chasser le carbone minéral (CO₂, carbonates) avant la combustion', 1], ['À oxyder le carbone organique', 0, 'L\'acide transforme carbonates et bicarbonates en CO₂, chassé par le gaz ; seul le carbone organique reste pour la combustion.']] },
    { li: 'Brûler et mesurer', bouton: 'Lancer la mesure', puis: [['ouvre', 'piston', 0, 1], ['voir', 'combustion_furnace', 0.6], ['brille', 'combustion_tube', '#ff6a3d'], ['attendre', 1], ['brille', 'combustion_tube', null], ['voir', 'ndir_cell', 0.6], ['brille', 'ndir_cell', '#ff4d4d'], ['courbe', 'toc', 2.5], ['brille', 'ndir_cell', null], ['ouvre', 'capot', 0, 1]] },
    { li: 'Calculer', q: 'Méthode par différence : carbone total 0,62 mg/L, carbone minéral 0,48 mg/L. COT (mg/L) ?', unite: 'mg/L', v: 0.14, tol: 0.02, expl: 'COT = CT − CI = 0,62 − 0,48 = 0,14 mg/L : conforme à la limite de 0,5 mg/L de l\'eau purifiée.' },
  ] },
  drx: { titre: 'DRX sur poudre', intro: 'Porte blindée verrouillée, échantillon, balayage en 2θ et loi de Bragg.', bilan: 'Porte fermée avant émission, poudre arasée, raies indexées par Bragg, amorphe = halo.', pas: [
    { li: 'Ouvrir la porte', voir: 'door', d: 1.2, clic: 'door', dit: 'Ouvrez la porte blindée (tube à l\'arrêt).', puis: [['ouvre', 'porte', 1, 1.2]] },
    { li: 'Préparer la poudre', q: 'Dans le porte-échantillon, la poudre est…', o: [['finement broyée et arasée au ras du porte-échantillon', 1], ['tassée en dôme', 0, 'Une surface en relief décale les pics (erreur de hauteur) et favorise des orientations préférentielles.']] },
    { li: 'Placer l\'échantillon', voir: 'sample_holder', d: 0.6, clic: 'sample_holder', dit: 'Cliquez le porte-échantillon pour le mettre en place.', puis: [['brille', 'sample_holder', '#ffcc33'], ['attendre', 0.6], ['brille', 'sample_holder', null]] },
    { li: 'Fermer avant d\'émettre', voir: 'door', d: 1.2, clic: 'door', dit: 'Refermez la porte blindée.', piege: ['Lancer porte ouverte', 'Impossible et dangereux : la porte est verrouillée par une sécurité, aucun rayon X n\'est émis porte ouverte.'], puis: [['ouvre', 'porte', 0, 1.2]] },
    { li: 'Balayer', bouton: 'Lancer le balayage 5–40° 2θ', puis: [['transp', 'door', 0.25], ['transp', 'housing', 0.3], ['voir', 'goniometer', 0.7], ['rayon', 'xray_tube', 'sample_holder', '#7fd4ff'], ['tourne', 'det', 0.12], ['rayon', 'sample_holder', 'detector', '#7fd4ff'], ['attendre', 1.5], ['tourne', 'det', 0], ['rayon', null], ['transp', 'door', null], ['transp', 'housing', null], ['courbe', 'drx', 2.5]] },
    { li: 'Loi de Bragg', q: 'Cu Kα (λ = 1,5406 Å), pic à 2θ = 20,0°. Distance réticulaire d (Å) ? (λ = 2 d sin θ)', unite: 'Å', v: 1.5406 / (2 * Math.sin(10 * Math.PI / 180)), tol: 0.02, expl: 'd = 1,5406 / (2 × sin 10°) = 4,44 Å.' },
    { li: 'Interpréter', q: 'Le lot amorphe (lyophilisat) donne…', o: [['un halo large, sans raies fines', 1], ['les mêmes raies que la forme cristalline', 0, 'Sans ordre à longue distance, pas de diffraction de Bragg : un halo diffus. Deux polymorphes donnent des raies différentes.']] },
  ] },
  dsc: { titre: 'DSC', intro: 'Capsules, référence, balayage sous azote, fusion et compatibilité principe actif/excipient.', bilan: 'Capsule de référence vide, azote, fusion endothermique, enthalpie par unité de masse.', pas: [
    { li: 'Capsules', q: 'Dans le four, on place…', o: [['la capsule scellée avec 3 à 6 mg d\'échantillon et une capsule de référence vide identique', 1], ['la capsule échantillon seule', 0, 'La DSC mesure la différence de flux entre échantillon et référence : il faut une capsule vide de même type.']] },
    { li: 'Ouvrir la cellule', voir: 'lid', d: 0.6, clic: ['lid_cover', 'inner_lid', 'lid_crossbar', 'lid'], dit: 'Cliquez le couvercle de la cellule.', puis: [['ouvre', 'couvercle', 1, 1]] },
    { li: 'Charger', clic: ['sample_pan', 'reference_pan'], dit: 'Cliquez une capsule pour la placer dans le four.', puis: [['brille', 'sample_pan', '#ffcc33'], ['brille', 'reference_pan', '#9fd8ff'], ['attendre', 0.6], ['ouvre', 'couvercle', 0, 1]] },
    { li: 'Chauffer', bouton: 'Lancer : 10 °C/min sous azote', puis: [['brille', 'furnace', '#ff6a3d'], ['attendre', 1.2], ['brille', 'furnace', null], ['brille', 'sample_pan', null], ['brille', 'reference_pan', null], ['courbe', 'dsc', 2.5]] },
    { li: 'Enthalpie', q: 'Pic de fusion du paracétamol : aire 1,152 J pour 6,00 mg. ΔHf (J/g) ?', unite: 'J/g', v: 1.152 / 0.006, tol: 0.02, expl: 'ΔHf = 1,152 J / 0,00600 g = 192 J/g.' },
    { li: 'Compatibilité', q: 'En mélange avec un excipient, le pic disparaît et un nouveau pic apparaît. Conclusion ?', o: [['Interaction probable : à confirmer (stabilité, DRX, IR)', 1], ['Aucune importance', 0, 'Un pic décalé, disparu ou nouveau signale une interaction ou une dissolution dans l\'excipient fondu : signal d\'alerte de compatibilité.']] },
  ] },
  atg: { titre: 'ATG : teneur en eau', intro: 'Tare de la nacelle, chargement, chauffe et calcul de la perte d\'eau d\'un hydrate.', bilan: 'Nacelle tarée, rampe sous azote, perte de masse comparée à la valeur théorique.', pas: [
    { li: 'Tarer la nacelle', q: 'Avant de peser l\'échantillon…', o: [['on tare la nacelle vide dans la microbalance', 1], ['on pèse directement', 0, 'Sans tare, la masse de la nacelle est comptée : pourcentage de perte faux.']] },
    { li: 'Charger le carrousel', voir: 'carousel', d: 0.6, clic: 'carousel', dit: 'Cliquez le carrousel pour amener la nacelle chargée (≈ 10 mg de lactose monohydraté).', puis: [['tourne', 'carrousel', 0.3], ['attendre', 1], ['tourne', 'carrousel', 0]] },
    { li: 'Chauffer', voir: 'furnace', d: 0.7, bouton: 'Lancer : 10 °C/min jusqu\'à 200 °C sous azote', puis: [['ouvre', 'four', 1, 1], ['ouvre', 'four', 0, 1], ['brille', 'furnace', '#ff6a3d'], ['attendre', 1.2], ['brille', 'furnace', null], ['courbe', 'atg', 2.5]] },
    { li: 'Perte mesurée', q: 'Masse initiale 10,000 mg, après la marche vers 145 °C : 9,512 mg. Perte (%) ?', unite: '%', v: 4.88, tol: 0.02, expl: 'Perte = (10,000 − 9,512) / 10,000 = 4,88 %.' },
    { li: 'Interpréter', q: 'Théorie : H₂O / lactose monohydraté = 18,02 / 360,31 = 5,0 %. Conclusion ?', o: [['La perte correspond à l\'eau de cristallisation : monohydrate', 1], ['C\'est une dégradation du lactose', 0, 'Une marche nette vers 140-150 °C proche de 5 % est la déshydratation du monohydrate ; la dégradation vient plus haut (> 200 °C).']] },
  ] },
};
export const EXERCICES_IND = Object.fromEntries(Object.entries(IND).map(([k, d]) => [k, d.intro]));
Object.keys(IND).forEach((k) => (EXERCICES[k] = 1));

function industriel(ctx, D) {
  const E = base(ctx, D.titre, D.pas.map((p) => p.li)), el = ctx.R.renderer.domElement; let arret = false; const stop0 = E.stop; E.stop = () => { arret = true; nettoie(); stop0(); };
  let nettoie = () => {}; const garde = () => { if (arret) throw 0; };
  const zone = document.createElement('div'); zone.className = 'exo-q'; E.plus.before(zone);
  const lireNb = (s) => parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
  const clic = (p) => new Promise((ok) => { const objs = [].concat(p.clic).flatMap((z) => ctx.zone(z)); if (!objs.length) { ok(); return; }
    const f = (e) => { if (e.button !== 0) return; const h = E.touche(e, objs); if (h) { e.stopPropagation(); nettoie(); ok(); } };
    el.addEventListener('pointerdown', f, true); nettoie = () => el.removeEventListener('pointerdown', f, true);
    if (p.piege) { const b = document.createElement('button'); b.className = 'second'; b.textContent = p.piege[0]; b.onclick = () => { E.faute(p.piege[1], 'piege' + p.li); b.disabled = true; }; zone.appendChild(b); } });
  const choix = (p) => new Promise((ok) => { zone.insertAdjacentHTML('beforeend', `<p>${p.q}</p>`); const d = document.createElement('div'); d.className = 'boutons-app'; zone.appendChild(d);
    p.o.slice().sort(() => Math.random() - 0.5).forEach(([t, bon, pq]) => { const b = document.createElement('button'); b.className = 'second'; b.textContent = t; d.appendChild(b); b.onclick = () => { if (bon) { [...d.children].forEach((x) => (x.disabled = true)); b.className = ''; ok(); } else { E.faute(pq, 'c' + p.li); b.disabled = true; } }; }); });
  const saisie = (p) => new Promise((ok) => { zone.insertAdjacentHTML('beforeend', `<p>${p.q}</p><div class="boutons-app"><input type="text" inputmode="decimal" style="width:7em"> ${p.unite} <button>Valider</button></div>`);
    const i = zone.querySelector('input:last-of-type'), b = zone.querySelector('.boutons-app:last-child button'); const go = () => { const x = lireNb(i.value); if (!Number.isFinite(x)) return; i.disabled = b.disabled = true;
      if (Math.abs(x - p.v) > Math.abs(p.v) * p.tol) E.faute(p.expl, 's' + p.li); else E.dire('✓ ' + p.expl, 'ok'); ok(); }; b.onclick = go; i.onkeydown = (e) => { if (e.key === 'Enter') go(); }; });
  const bouton = (p) => new Promise((ok) => { const b = document.createElement('button'); b.textContent = p.bouton; b.onclick = () => { b.disabled = true; ok(); }; zone.appendChild(b); });
  ctx.reset && ctx.reset();
  (async () => { try {
    for (let i = 0; i < D.pas.length; i++) { const p = D.pas[i]; garde(); E.etape(i); window.__exoPas = p; zone.innerHTML = ''; if (p.dit) E.dire(p.dit); else if (!E.erreurs.length || i) E.dire('');
      if (p.voir) await ctx.action(['voir', p.voir, p.d || 0.6]); garde();
      if (p.clic) await clic(p); else if (p.o) await choix(p); else if (p.unite) await saisie(p); else if (p.bouton) await bouton(p); garde();
      for (const a of p.puis || []) { garde(); await ctx.action(a); } E.ok(i); }
    garde(); zone.innerHTML = ''; E.bilan(D.bilan);
  } catch (e) { if (e !== 0) console.error(e); } })();
  return E;
}
