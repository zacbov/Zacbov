/* Manipuler soi-même : exercices pas à pas, à la souris, sur l'appareil 3D (pied à coulisse numérique, micropipette).
   Chaque exercice suit le geste réel, détecte les erreurs classiques et termine par un bilan.
   Pied à coulisse : boutons ON/OFF, ZERO et in/mm (ceux des pieds à coulisse numériques courants) ; on allume, on ferme
   les becs, on remet à zéro becs fermés, on ouvre, on place le comprimé à plat, on referme au contact sans serrer, on lit.
   Micropipette (P200, 20 à 200 µL) : réglage du volume à la molette, cône neuf, 1er cran hors du liquide, immersion
   de 2 à 3 mm, relâchement lent, attente, distribution contre la paroi (1er cran, pause, 2e cran), sortie, relâchement,
   éjection du cône dans la poubelle. Repères : modes d'emploi des fabricants (Gilson, Eppendorf, Mitutoyo). */

export function creerExercice(id, ctx) { return id === 'pied' ? pied(ctx) : id === 'micropipette' ? micropipette(ctx) : null; }
export const EXERCICES = { pied: 1, micropipette: 1 };

/* ---------- outils communs : panneau, rayon de la souris, glisser ---------- */
function base(ctx, titre, etapes) {
  const { THREE, v, R, hote } = ctx, el = R.renderer.domElement, rc = new THREE.Raycaster(), ndc = new THREE.Vector2();
  hote.innerHTML = `<div class="exo"><ol class="exo-et">${etapes.map((t) => `<li>${t}</li>`).join('')}</ol><p class="exo-msg"></p><div class="exo-plus"></div>
    <div class="boutons-app"><button class="second exo-rec">Recommencer</button><button class="second exo-fin">Quitter l'exercice</button></div></div>`;
  const lis = [...hote.querySelectorAll('.exo-et li')], m = hote.querySelector('.exo-msg'), plus = hote.querySelector('.exo-plus');
  const E = { erreurs: [], fait: new Set(), fini: false };
  E.etape = (i) => { lis.forEach((l, k) => { l.classList.toggle('courant', k === i); }); E.cur = i; };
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
