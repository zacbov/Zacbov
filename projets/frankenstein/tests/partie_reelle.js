/* Partie réelle : vrai navigateur, vrai relais local, 1 écran + 2 téléphones.
   Avant : (cd worker && npx wrangler dev --port 8787)  et  (cd public && python3 -m http.server 8080)
   Puis  : node tests/partie_reelle.js   (nécessite playwright et Chrome) */
const { chromium } = require('playwright');
const R = 'relay=ws://localhost:8787', B = 'http://localhost:8080/', dossier = process.env.CAPTURES || '.';
let echecs = 0; const ok = (n, v, d) => { console.log((v ? '  OK   ' : ' ÉCHEC ') + n + (d !== undefined ? ' — ' + d : '')); if (!v) echecs++; };
(async () => {
  const nav = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server'] });
  const erreurs = [];
  const suivre = (p, n) => { p.on('pageerror', e => erreurs.push(n + ' ' + e.stack.slice(0, 400))); p.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE|désactiv|simplifi|indispo/.test(m.text()))) erreurs.push(n + ' ' + m.text().slice(0, 300)); }); };
  const ctxE = await nav.newContext({ viewport: { width: 640, height: 360 } }), ecran = await ctxE.newPage(); suivre(ecran, 'écran');
  await ecran.goto(B + 'index.html?room=TEST&qualite=economie&adapt=0&' + R);
  const tel = async (nom, paysage) => { const c = await nav.newContext({ viewport: paysage ? { width: 844, height: 390 } : { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await c.newPage(); suivre(p, nom); await p.goto(B + 'controller.html?room=TEST&' + R); await p.waitForTimeout(500); await p.screenshot({ path: dossier + '/tel_connexion_' + nom + '.png' }); await p.fill('#nom', nom); await p.click('#rejoindre'); return p; };
  const a = await tel('Anna'), b = await tel('Ben', true);
  await ecran.waitForFunction(() => Jeu.joueurs.size === 2, null, { timeout: 20000 }); ok('deux téléphones connectés via le relais', true);
  await a.waitForSelector('#persoPret', { state: 'visible' }); await a.waitForTimeout(1500); await a.screenshot({ path: dossier + '/tel_apparence.png' });
  // Rechargement de l'écran : les manettes doivent se représenter toutes seules
  await ecran.reload(); await ecran.waitForFunction(() => Jeu.joueurs.size === 2, null, { timeout: 25000 }).then(() => ok('écran rechargé : les joueurs reviennent', true), () => ok('écran rechargé : les joueurs reviennent', false));
  await a.waitForTimeout(1200); await a.click('#persoPret'); await b.click('#persoPret');
  await ecran.waitForFunction(() => Jeu.phase === 'jeu', null, { timeout: 20000 }); ok('« Prêt » des deux téléphones lance la partie', true);
  await ecran.evaluate(() => { Jeu.intro = 0.01; Jeu.prochainEvenement = 9999; Jeu.prochainClient = 9999; });
  await ecran.waitForFunction(() => Jeu.intro === 0);
  const J = (n) => `[...Jeu.joueurs.values()].find(j=>j.nom==='${n}')`;
  const devant = (n, t, f = 'true') => ecran.evaluate(`(()=>{const p=Jeu.postes.filter(p=>p.t==='${t}').find(p=>${f});const j=${J(n)};for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){if(!estSolide(p.gx+dx,p.gz+dz)){j.x=p.gx+dx+.5;j.z=p.gz+dz+.5;j.dirX=-dx;j.dirZ=-dz;break}}})()`);
  const attendre = (f, ms = 25000) => ecran.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
  const appui = async (p, sel, ms) => { const t = await p.locator(sel).boundingBox(); await p.evaluate(([s]) => { const e = new Event('touchstart', { cancelable: true }); document.querySelector(s).dispatchEvent(e); }, [sel]); await p.waitForTimeout(ms); await p.evaluate(([s]) => document.querySelector(s).dispatchEvent(new Event('touchend', { cancelable: true })), [sel]); await p.waitForTimeout(500); };
  const A = () => appui(a, '#btA', 260);
  await ecran.evaluate(() => { creerClient(); Jeu.clients[0].reste = Jeu.clients[0].total = 9999; Jeu.clients[0].r = 0; majCommandes(); });
  await devant('Anna', 'comptoir', 'p.client'); await a.waitForTimeout(700); await a.screenshot({ path: dossier + '/tel_jeu.png' }); await b.screenshot({ path: dossier + '/tel_jeu_paysage.png' });
  await A(); ok('contrat pris au portail', await attendre(`${J('Anna')}.objet?.k==='ticket'`));
  await devant('Anna', 'tableau'); await a.waitForTimeout(500); await A(); ok('contrat signé au tableau', await attendre('Jeu.clients[0].revelee'));
  for (const i of [0, 1]) {
    await devant('Anna', 'etagere', 'p.p===' + i); await a.waitForTimeout(500); await A();
    await devant('Anna', 'mortier'); await a.waitForTimeout(500); await A();
    const lib = await a.locator('#btB .role').textContent(); if (!i) ok('le bouton B annonce son action', lib === 'Découper', lib);
    await a.evaluate(() => { boutonB = true; }); ok('membre découpé ' + (i + 1), await attendre("Jeu.postes.some(p=>p.t==='mortier'&&p.objet?.k==='poudre')")); await a.evaluate(() => { boutonB = false; });
    await A(); await devant('Anna', 'alambic'); await a.waitForTimeout(500); await A();
  }
  await a.evaluate(() => { boutonB = true; }); ok('créature assemblée', await attendre("Jeu.postes.some(p=>p.t==='alambic'&&p.sortie?.r===0)")); await a.evaluate(() => { boutonB = false; });
  await A(); await devant('Anna', 'etuve'); await a.waitForTimeout(500); await A(); ok('chargée à la tour Tesla', await attendre("Jeu.postes.some(p=>p.etat==='pret')", 60000)); await A();
  await devant('Anna', 'passe'); await a.waitForTimeout(500); await A(); ok('caisse sur le tapis', await attendre('Jeu.tapis.length===1'));
  ok('caisse arrivée à la réception', await attendre("Jeu.postes.find(p=>p.t==='table').pile.length===1", 90000));
  await devant('Anna', 'table'); await a.waitForTimeout(500); await A(); await devant('Anna', 'comptoir', 'p.client'); await a.waitForTimeout(500); await A();
  ok('livraison payée', await attendre('Jeu.servis===1 && Jeu.score>0'), await ecran.evaluate(() => Jeu.score + ' points'));
  await ecran.evaluate(() => { Jeu.temps = 0.05; }); await a.waitForSelector('#finPartie', { state: 'visible' }); await a.waitForTimeout(400); await a.screenshot({ path: dossier + '/tel_fin.png' }); ok('fin de nuit affichée sur le téléphone', true);
  await ecran.setViewportSize({ width: 1600, height: 900 }); await ecran.waitForTimeout(2500); await ecran.screenshot({ path: dossier + '/ecran_fin.png' }); await ecran.setViewportSize({ width: 640, height: 360 });
  // --- Correctifs, un par un
  const r = await ecran.evaluate(() => { const o = {}, pas = (n) => { for (let i = 0; i < n; i++) { majJoueurs(.033); majMode(.033); } };
    Jeu.phase = 'lobby'; choisirNiveau('banquise'); demarrer(); Jeu.intro = 0; const j = [...Jeu.joueurs.values()][0];
    o.abri = !estSolide(Math.floor(niveauCourant.abri[0]), Math.floor(niveauCourant.abri[1])) && caseA(Math.floor(niveauCourant.abri[0]), Math.floor(niveauCourant.abri[1])) !== '~';
    let n = 0, sec = 0; for (let i = 0; i < 600; i++) { majMode(.033); n++; if (Mode.radeaux.some(r => Math.abs(r.z - 5.5) < 1.25)) sec++; } o.pont = Math.round(sec / n * 100);
    Mode.radeaux.forEach(r => r.z = -50); j.x = 10.5; j.z = 4.5; j.graceGlace = 0; majMode(.001); const x0 = j.x; o.noye = Math.abs(j.x - niveauCourant.abri[0]) < .1; j.ax = 1; j.az = 0; pas(20); o.repart = Math.abs(j.x - x0) > .3; j.ax = 0;
    Jeu.phase = 'lobby'; choisirNiveau('geneve'); demarrer(); Jeu.intro = 0; const f = Mode.fenetres[0]; j.x = f.x; j.z = 1.6; o.lib = libelleAction(j, posteVise(j)); for (let i = 0; i < 4; i++) { const p = posteVise(j); if (libelleAction(j, p) === 'Clouer une planche') actionA(j, p); } o.planches = Mode.barricades;
    Mode.menace = 100; majMode(.01); o.apresAttaque = Mode.barricades;
    Jeu.phase = 'lobby'; choisirNiveau('village'); demarrer(); Jeu.intro = 0; Jeu.prochainEvenement = 1e9; const m = Jeu.postes.find(p => p.t === 'mortier'); m.panne = 11; for (let i = 0; i < 400; i++) majEvenements(.033); o.panne = m.panne;
    o.torse = !!j.mesh.userData.torse && !!j.mesh.userData.tete;
    Jeu.phase = 'lobby'; const k = groupeActeurs.children.length; retirerJoueur([...Jeu.joueurs.values()][1].id); o.parti = groupeActeurs.children.length === k - 1; return o; });
  ok('Banquise : le ponton est sur la carte', r.abri); ok('Banquise : noyade puis on repart', r.noye && r.repart); ok('Banquise : le chenal est vraiment dangereux par moments', r.pont > 40 && r.pont < 80, r.pont + ' % du temps franchissable');
  ok('Genève : on cloue des planches', r.lib === 'Clouer une planche' && r.planches === 3, r.planches + ' planches'); ok('Genève : la créature en arrache deux', r.apresAttaque === 1);
  ok('Village : la table cassée se répare', r.panne === 0); ok('respiration et regard au repos actifs', r.torse); ok('le personnage disparaît quand son joueur part', r.parti);
  // --- Nuit entière sur chaque chapitre, en accéléré, joueurs au hasard
  for (const id of ['labo', 'geneve', 'village', 'orcades', 'banquise']) {
    const x = await ecran.evaluate((id) => { try { Jeu.phase = 'lobby'; choisirNiveau(id); demarrer(); Jeu.intro = 0; const g0 = renderer.info.memory.geometries; let n = 0; const js = [...Jeu.joueurs.values()];
      while (Jeu.phase === 'jeu' && n < 9000) { n++; if (n % 20 === 0) js.forEach(j => { j.ax = Math.random() * 2 - 1; j.az = Math.random() * 2 - 1; j.a = Math.random() < .5 ? 1 : 0; j.b = Math.random() < .5 ? 1 : 0; });
        const dt = .033; majJoueurs(dt); majAmbiance(dt); majPostes(dt); majTapis(dt); majProjectiles(dt); majClients(dt); majEvenements(dt); majMonstre(dt); majMode(dt); majBandeauMode(); majAides(); effetsFrame(dt); Jeu.temps -= dt; if (js.some(j => !isFinite(j.x) || estSolide(Math.floor(j.x), Math.floor(j.z)))) return 'joueur dans un mur à ' + n; if (Jeu.temps <= 0) terminer(); majHud(); }
      return Fx.ok ? 'ok ' + Jeu.score + ' pts, ' + Jeu.rates + ' ratés' : 'effets coupés'; } catch (e) { return 'ERR ' + e.stack.slice(0, 300); } }, id);
    ok('nuit complète : ' + id, x.startsWith('ok'), x);
  }
  ok('aucune erreur console', erreurs.length === 0, [...new Set(erreurs)].slice(0, 4).join(' | ') || undefined);
  await nav.close(); console.log(echecs ? '\n' + echecs + ' échec(s)' : '\nTout passe.'); process.exit(echecs ? 1 : 0);
})().catch(e => { console.log('ARRÊT', e.stack.slice(0, 900)); process.exit(2); });
