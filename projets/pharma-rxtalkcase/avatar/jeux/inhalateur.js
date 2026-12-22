/* Aérosol doseur, en 3D, devant le visage du patient : agiter, retirer le capuchon, expirer hors de l'embout, embout entre les
   lèvres (glisser l'aérosol jusqu'à la bouche), déclencher au DÉBUT d'une inspiration lente et profonde (jauge de débit
   maintenue dans le panneau + barre d'espace ou bouton « Déclencher »), apnée 10 s, pause avant la 2e bouffée, rinçage si
   corticoïde. Le nuage de l'aérosol part dans la bouche ou s'écrase dans la gorge selon le geste.
   Repères : HUG « Aérosol doseur » ; OMEDIT Grand Est ; CHUV, méthode de soins. */
import { cadre, attendre, clamp } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { aerosol } from './instruments3d.js';

export async function jouer(hote, o = {}) {
  const CORT = o.corticoide ?? Math.random() < 0.5, NOM = CORT ? 'Flixotide (fluticasone, corticoïde inhalé)' : 'Ventoline (salbutamol)';
  const J = await cadre(hote, { titre: 'Aérosol doseur', sous: `${NOM} · 2 bouffées`, troisD: true,
    etapes: ['Agiter', 'Retirer le capuchon', "Expirer à fond, hors de l'embout", 'Embout entre les lèvres', "Déclencher en début d'inspiration lente", 'Apnée 10 s', 'Deuxième bouffée', 'Après'],
    sources: ['HUG, « Aérosol doseur »', "OMEDIT Grand Est, bon usage des dispositifs d'inhalation", 'CHUV, aérosolthérapie (méthode de soins)'] });
  const K = await kit3d(J); J.vider('Chargement…', '<p>Installation du patient…</p>');
  const P = await K.patient({ A: o.A, glb: o.glb }); P.pose('debout'); P.tenue('bras');   /* bras nus : le geste de la main se voit, la manche ne se froisse pas */
  const hd = P.os('Head'); let bouche = null; for (let dy = 0.0; dy > -0.08 && !bouche; dy -= 0.004) { const s = P.surface(V3(0, hd.y + dy, 1), V3(0, 0, -1)); if (s && s.point.z > hd.z + 0.08) bouche = s.point; }
  bouche = bouche || V3(0, hd.y - 0.02, hd.z + 0.1);
  const aer = aerosol(CORT ? 0xe08a3c : 0x5a8fc9, { nom: CORT ? 'Flixotide' : 'Ventoline' }); const repos = bouche.clone().add(V3(-0.03, -0.15, 0.2)); aer.position.copy(repos); aer.rotation.y = Math.PI - 0.35; K.add(aer); Object.assign(K.o, { aer, bouche });
  /* le patient tient l'aérosol dans la main droite (pouce sous l'embout, index sur la cartouche) : le bras suit l'aérosol à chaque image */
  const tenir = () => { aer.updateMatrixWorld(); const up = aer.localToWorld(V3(0, 1, 0)).sub(aer.position).normalize(), av = aer.localToWorld(V3(0, 0, 1)).sub(aer.position).normalize();
    /* prise : main droite sur le côté du boîtier, paume contre lui, doigts enroulés par l'avant, index et pouce en haut près de la cartouche
       (paume n = embout × haut, doigts f = −embout) : l'embout reste dégagé entre les lèvres */
    const n = V3(0, 0, 0).crossVectors(av, up).normalize(), f = av.clone().negate(), C = aer.position.clone().addScaledVector(up, -0.012);
    const W = C.clone().addScaledVector(n, -0.03).addScaledVector(f, -0.035).addScaledVector(up, -0.012); P.ik('Right', W, V3(-1, -0.9, 0.2), f, n); };
  P.serrer('Right', 1.3, 0.8); K.ticks.add(tenir); tenir();
  /* respiration visible : la tête se relève un peu à l'inspiration, la bouche s'ouvre à l'expiration */
  const cou = P.bones.Neck, q0c = cou ? cou.quaternion.clone() : null; let resp = 0; K.ticks.add(() => { if (cou) { cou.quaternion.copy(q0c).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -0.12 * resp)); } });
  await K.vers(bouche.clone().add(V3(0.3, 0.0, 0.66)), bouche.clone().add(V3(-0.02, -0.07, 0.12)), 0.01);
  /* nuage de particules */
  const nuage = new THREE.Group(); K.add(nuage); const parts = [];
  const tache = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  /* nuage : particules douces (sprites) qui s'élargissent et s'estompent ; buée de l'expiration plus légère */
  const nuee = (depart, vers, n = 40, couleur = 0xdcecf8) => { for (let i = 0; i < n; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tache, color: couleur, transparent: true, opacity: 0.55, depthWrite: false })); m.scale.setScalar(0.004); m.position.copy(depart); nuage.add(m);
      parts.push({ m, v: vers.clone().add(V3((Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05)).multiplyScalar(0.8 + Math.random() * 0.6), t: -Math.random() * 0.15, o: couleur === 0xf4f4f4 ? 0.25 : 0.6 }); } };
  K.ticks.add((dt) => { for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t += dt; if (q.t < 0) continue; q.m.position.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - dt * 1.5); q.m.scale.setScalar(0.004 + q.t * 0.035); q.m.material.opacity = Math.max(0, q.o * (1 - q.t / 1.1)); if (q.t > 1.1) { nuage.remove(q.m); q.m.material.dispose(); parts.splice(i, 1); } } });
  /* ---------- 1. agiter ---------- */
  J.etape(0); J.vider('Agiter', "<p>Agitez énergiquement l'aérosol : faites-le glisser de haut en bas plusieurs fois.</p>");
  await K.secouer(aer, { axe: 'y', n: 6, onPas: (c, d) => { aer.position.y = repos.y + clamp(-d * 0.02, -0.025, 0.025); J.hud(`agité ${Math.min(c, 6)}/6`); } });
  aer.position.copy(repos); J.hud(''); J.ok(0); J.fait("agite l'aérosol");
  /* ---------- 2. capuchon ---------- */
  J.etape(1); J.vider('Capuchon', "<p>Retirez le capuchon de l'embout (cliquez-le) et vérifiez qu'il n'y a rien dedans.</p>");
  await K.clic({ cap: aer.userData.cap }); const cp = aer.userData.cap, cap0 = cp.position.clone(); await K.tween(0.4, (e) => { cp.position.z = cap0.z + e * 0.05; cp.position.y = cap0.y - e * 0.04; }); cp.visible = false; J.ok(1);
  /* ---------- 3. expirer ---------- */
  J.etape(2); J.vider('Expirer', "<p>Avant de mettre l'embout en bouche : faites expirer à fond (maintenez « Souffler » jusqu'à vider les poumons).</p><div class=\"mono\" id=\"pou\">poumons 55 %</div>");
  let vol = 55; const pou = J.co.querySelector('#pou'), setVol = (v) => { vol = clamp(v, 0, 100); const q = J.co.querySelector('#pou'); if (q) q.textContent = `poumons ${Math.round(vol)} %`; };
  const Bx = J.boutons([['souffle', 'Souffler (maintenir)', true], ['bouche', "Mettre l'embout en bouche d'abord"]]); void pou;
  Bx.bouche.onclick = () => J.faute("On expire AVANT de mettre l'embout en bouche : souffler dans l'aérosol humidifie la valve.", 'souffleDans');
  P.morph('MouthOpen', 0.25);
  await new Promise((r) => { let on = false; Bx.souffle.onpointerdown = (e) => { e.preventDefault(); on = true; let l = performance.now(); const f = () => { if (!on) return; const n = performance.now(); setVol(vol - (n - l) / 1000 * 28); l = n; if (Math.random() < 0.3) nuee(bouche, V3(0.05, -0.02, 0.12), 2, 0xf4f4f4); if (vol <= 5) { on = false; r(); return; } requestAnimationFrame(f); }; f(); };
    Bx.souffle.onpointerup = Bx.souffle.onpointerleave = () => { on = false; if (vol > 25) J.dire(`Encore ${Math.round(vol)} % d'air : videz à fond.`); }; });
  Bx.souffle.disabled = Bx.bouche.disabled = true; P.morph('MouthOpen', 0); resp = 0; J.ok(2); J.fait("expire à fond hors de l'embout");
  /* ---------- 4. embout ---------- */
  J.etape(3); J.vider('En bouche', "<p>Glissez l'aérosol jusqu'à la bouche (le cercle vert), cartouche vers le haut, lèvres serrées autour de l'embout.</p>");
  const h = K.halo(bouche.clone().add(V3(0, 0, 0.01)), 0.014, 0x2f6f5e), plan = K.planVue(repos);
  const decal = aer.userData.bouche().sub(aer.position);   // l'embout suit la souris
  await K.glisserSur(aer, plan, { decal: decal.clone().negate(), ok: () => { const a = K.ecran(aer.userData.bouche()), b = K.ecran(bouche); return Math.hypot(a.x - b.x, a.y - b.y) < 30; } });
  h.userData.off(); aer.rotation.set(0, Math.PI, 0); aer.updateMatrixWorld(); { const d = aer.userData.bouche().sub(aer.position); aer.position.copy(bouche.clone().add(V3(0, 0, 0.004)).sub(d)); } P.morph('MouthOpen', 0.12); J.ok(3);   /* embout entre les lèvres, aérosol droit, cartouche en haut */
  await K.vers(bouche.clone().add(V3(0.34, 0.04, 0.2)), bouche.clone().add(V3(0, 0.0, 0.03)), 0.7);   /* de profil : l'embout entre les lèvres se voit */
  /* ---------- 5. inspiration + déclenchement ---------- */
  J.etape(4); setVol(3);
  J.vider('Inspirer et déclencher', `<p>Maintenez le bouton de la souris dans la jauge de <b>débit</b> (plus haut = plus rapide). <b>Juste après</b> le début de l'inspiration, appuyez sur la cartouche : barre d'<b>espace</b>, ou « Déclencher » (2e doigt sur écran tactile). Visez une inspiration <b>lente et profonde</b> (zone verte), au moins 3 secondes.</p>
    <div style="display:flex;gap:4.4rem;align-items:flex-start"><div id="jd" style="position:relative;width:46px;height:190px;border:1.5px solid #1d1b18;border-radius:6px;background:linear-gradient(#fbe5df 0 40%,#bfe3cd 40% 80%,#fff 80%);touch-action:none;cursor:ns-resize"><i id="jc" style="position:absolute;left:0;right:0;height:4px;background:#1d1b18;bottom:0"></i><span style="position:absolute;left:52px;top:4px;font:11px monospace;color:#b03a2e">rapide</span><span style="position:absolute;left:52px;top:110px;font:11px monospace;color:#2f6f5e">lent</span></div>
    <div class="mono" id="pou">poumons 3 %</div></div>`);
  const jd = J.co.querySelector('#jd'), jc = J.co.querySelector('#jc'); const Bd = J.boutons([['dec', 'Déclencher', true]]);
  const essai = await new Promise((r) => {
    let insp = null, debit = 0, tDec = null, somme = 0, n = 0;
    const dec = () => { if (tDec !== null) return; tDec = performance.now(); aer.userData.cart.position.y = 0.04; setTimeout(() => (aer.userData.cart.position.y = 0.045), 250);
      const vers = insp === null ? V3(0, -0.06, -0.12) : V3(0, 0, -0.25 + debit * 0.002); nuee(aer.userData.bouche(), vers, 50); if (insp === null) { cleanup(); r({ avant: true }); } };
    const kd = (e) => { if (e.code === 'Space') { e.preventDefault(); dec(); } }; window.addEventListener('keydown', kd); Bd.dec.onpointerdown = (e) => { e.preventDefault(); dec(); };
    const cleanup = () => window.removeEventListener('keydown', kd);
    const regle = (e) => { const b = jd.getBoundingClientRect(); debit = clamp((b.bottom - e.clientY) / b.height * 100, 0, 100); jc.style.bottom = `calc(${debit}% - 2px)`; };
    jd.onpointerdown = (e) => { e.preventDefault(); jd.setPointerCapture(e.pointerId); insp = performance.now(); let last = insp; regle(e);
      const tick = () => { if (insp === null) return; const now = performance.now(), dt = (now - last) / 1000; last = now; setVol(vol + debit * dt * 0.75); resp = vol / 100; if (now - insp < 3000) { somme += debit; n++; } J.hud(`inspiration ${((now - insp) / 1000).toFixed(1).replace('.', ',')} s\ndébit ${Math.round(debit)}`); requestAnimationFrame(tick); }; tick(); };
    jd.onpointermove = (e) => { if (insp !== null) regle(e); };
    jd.onpointerup = () => { if (insp === null) return; const d = (performance.now() - insp) / 1000; const res = { avant: false, duree: d, retard: tDec === null ? null : (tDec - insp) / 1000, moyen: n ? somme / n : 0, plein: vol }; insp = null; cleanup(); J.hud(''); r(res); };
  });
  Bd.dec.disabled = true; jd.onpointerdown = null;
  if (essai.avant) J.faute("Bouffée déclenchée avant d'inspirer : le produit se dépose dans la bouche et la gorge, il n'atteint pas les bronches.", 'avant');
  else {
    if (essai.retard === null) J.faute("Aérosol jamais déclenché pendant l'inspiration.", 'jamais');
    else if (essai.retard > 1.2) J.faute(`Déclenché ${essai.retard.toFixed(1).replace('.', ',')} s après le début de l'inspiration : trop tard, les poumons sont presque pleins. On appuie juste après avoir commencé à inspirer.`, 'tard');
    if (essai.moyen > 66) J.faute("Inspiration trop rapide : avec un aérosol doseur, le produit s'écrase au fond de la gorge. Inspiration lente et profonde.", 'vite');
    if (essai.duree < 2.8 || essai.plein < 75) J.faute(`Inspiration trop courte (${essai.duree.toFixed(1).replace('.', ',')} s, poumons à ${Math.round(essai.plein)} %) : remplir lentement et complètement les poumons.`, 'court');
  }
  J.ok(4); J.fait(`déclenche ${essai.avant ? 'avant' : 'à ' + (essai.retard ?? 0).toFixed(1) + ' s'} du début d'une inspiration de ${(essai.duree || 0).toFixed(1)} s`);
  /* ---------- 6. apnée ---------- */
  J.etape(5); J.vider('Apnée', "<p>Embout retiré, bouche fermée : il retient sa respiration. Cliquez « Respirer » au bon moment.</p>");
  aer.position.copy(repos); aer.rotation.y = Math.PI - 0.35; P.morph('MouthOpen', 0);
  const t1 = performance.now(), iv = setInterval(() => J.hud(`apnée ${((performance.now() - t1) / 1000).toFixed(0)} s`), 200);
  const Ba = J.boutons([['resp', 'Respirer', true]]); await J.clic(Ba.resp); clearInterval(iv); J.hud('');
  const ap = (performance.now() - t1) / 1000; if (ap < 9) J.faute(`Apnée de ${ap.toFixed(0)} s seulement : on retient sa respiration environ 10 secondes.`, 'apnee'); else J.dire("Bien : 10 secondes d'apnée.", 'ok');
  J.ok(5); J.fait(`apnée ${ap.toFixed(0)} s`);
  /* ---------- 7. deuxième bouffée ---------- */
  J.etape(6); J.vider('Deuxième bouffée', '<p>Il en faut deux. Comment enchaîner ?</p>');
  await J.choix([{ k: 'pause', t: "Attendre environ 30 secondes, ré-agiter, puis recommencer toute la technique" }, { k: 'suite', t: 'Enchaîner tout de suite la deuxième pression dans la même inspiration', pourquoi: 'Une bouffée par inspiration, avec une pause et en ré-agitant.' }], { bon: 'pause' });
  J.ok(6);
  /* ---------- 8. après ---------- */
  J.etape(7); J.vider('Après', `<p>${NOM}. Et après les bouffées ?</p>`);
  if (CORT) await J.choix([{ k: 'rinc', t: 'Se rincer la bouche et recracher (corticoïde : prévient la candidose et la voix enrouée)' }, { k: 'rien', t: 'Rien de particulier', pourquoi: 'Avec un corticoïde inhalé, on se rince la bouche et on recrache après chaque prise.' }], { bon: 'rinc' });
  else await J.choix([{ k: 'cap', t: "Remettre le capuchon ; noter si la gêne revient souvent (asthme mal contrôlé)" }, { k: 'rinc', t: 'Toujours se rincer la bouche, comme pour tout inhalateur', pourquoi: "Le rinçage est surtout indispensable après un corticoïde inhalé ; pour le salbutamol ce n'est pas le message clé." }], { bon: 'cap' });
  cp.visible = true; cp.position.copy(cap0); J.ok(7);
  return J.bilan(NOM + '.', { geste: `montre l'aérosol doseur (${NOM}) : ${J.faits.join(' ; ')}`, extra: "<p class=\"src\">Si la coordination main-bouche reste difficile : chambre d'inhalation, ou dispositif déclenché par l'inspiration / poudre.</p>" });
}
