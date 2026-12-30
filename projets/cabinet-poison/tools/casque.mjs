// Partie solo COMPLÈTE au casque, par les manettes seules (casque Quest 3 émulé par iwer).
// Rien n'est appelé de l'intérieur : la manette vise, la gâchette agit, les boutons A et B font le reste.
// `node tools/casque.mjs` — IWER=chemin/vers/iwer.js si le paquet n'est pas installé ici ; DUO=ws://… pour jouer avec un archiviste.
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { solveur } from './solveur.mjs'
const req = createRequire(import.meta.url)
let pw; try { pw = req('playwright') } catch { pw = createRequire('/opt/npm-tools/node_modules/')('playwright') }
const iwer = fs.readFileSync(process.env.IWER || new URL('../node_modules/iwer/build/iwer.js', import.meta.url), 'utf8')
const base = new URL('../public/', import.meta.url).href
const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] })
const er = [], p = await b.newPage({ viewport: { width: process.env.IMAGES ? 640 : 200, height: process.env.IMAGES ? 400 : 125 } })
p.on('pageerror', e => er.push(e.message.slice(0, 200))); p.on('console', m => m.type() === 'error' && er.push(m.text().slice(0, 200)))
let echecs = 0; const dit = (ok, ...x) => { if (!ok) echecs++; console.log(ok ? 'OK   ' : 'ÉCHEC', ...x) }
await p.addInitScript({ content: iwer + ';{const d=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:false});d.installRuntime({forceInstall:true});window.__xr=d}' })
await p.addInitScript(() => {
  const att = n => new Promise(r => { const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f() })
  const img = n => new Promise(r => { const d = __jeu.renderer.info.render.frame, f = () => __jeu.renderer.info.render.frame - d >= n ? r() : setTimeout(f, 4); f() })
  const M = window.__main = {
    img,
    vise(pt) {
      const T = __jeu.THREE, s = __jeu.socle; s.updateMatrixWorld(true)
      const d = window.__xr, main = new T.Vector3(d.position.x + .12, d.position.y - .12, d.position.z), c = s.worldToLocal(pt.clone())
      const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(main, c, new T.Vector3(0, 1, 0))), r = d.controllers.right
      r.position.set(main.x, main.y, main.z); r.quaternion.set(q.x, q.y, q.z, q.w)
    },
    regarde(pt) { // tourner la vraie tête vers un point
      const T = __jeu.THREE, s = __jeu.socle, d = window.__xr, c = s.worldToLocal(pt.clone()), h = new T.Vector3(d.position.x, d.position.y, d.position.z)
      const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(h, c, new T.Vector3(0, 1, 0))); d.quaternion.set(q.x, q.y, q.z, q.w)
    },
    pt(pan, u, v) { const o = pan.o, g = o.geometry.parameters; o.updateMatrixWorld(true); return o.localToWorld(new __jeu.THREE.Vector3((u - .5) * g.width, (v - .5) * g.height, 0)) },
    async gachette(k) { window.__xr.controllers.right.updateButtonValue('trigger', k); await img(3) },
    async bouton(n) { const c = window.__xr.controllers.right; c.updateButtonValue(n, 1); await img(3); c.updateButtonValue(n, 0); await img(3) },
    async clicPan(pan, u, v) { M.vise(M.pt(pan, u, v)); await img(3); await M.gachette(1); await M.gachette(0) },
    zone(pan, f) { const z = pan.zones.find(z => f(z[4])); if (!z) return null; const [l, h] = pan.taille; return [(z[0] + z[2] / 2) / l, 1 - (z[1] + z[3] / 2) / h] },
    async cliquer(pan, f) { const z = M.zone(pan, f); if (!z) return false; await M.clicPan(pan, ...z); return true },
    // --- crochets du joueur automatique ---
async ev(t, x, y) { M.vise(M.pt(__jeu.casque.panneaux.pExamen, x / innerWidth, 1 - y / innerHeight)); await img(t === 'pointermove' ? 1 : 2); if (t !== 'pointermove') await M.gachette(t === 'pointerdown' ? 1 : 0) },
    // le décor de la pièce ne sert à rien pendant l'examen : le masquer accélère l'épreuve sans carte graphique
    decor(v) { const J = __jeu, g = J.casque.panneaux.pCarnet.o.parent; for (const o of J.scene.children) if (o !== g && o !== J.socle) { if (!v) { o.userData.av = o.visible; o.visible = false } else if ('av' in o.userData) { o.visible = o.userData.av; delete o.userData.av } } },
    async lieu(l) { M.regarde(l.p); await img(2); M.vise(l.p); await img(3); await M.gachette(1); await M.gachette(0) },
    async choisir(k) { await M.cliquer(__jeu.casque.panneaux.pOutils, a => a.choix === k) },
  }
})
const DUO = process.env.DUO; let A = null
if (DUO) {
  A = await b.newPage({ viewport: { width: 390, height: 760 } }); A.on('pageerror', e => er.push('archiviste ' + e.message.slice(0, 200)))
  await A.goto(base + 'archives.html?test=1&relais=' + encodeURIComponent(DUO)); await A.waitForFunction(() => /^\d{4}$/.test(document.getElementById('code-salle').textContent.trim()))
}
const code = A && await A.evaluate(() => document.getElementById('code-salle').textContent.trim())
const AFF = process.env.AFFAIRE || 'girard'
await p.goto(base + 'inspecteur.html?test=1&chauffe=0&q=basse&dyn=0&a=' + AFF + (A ? `&relais=${encodeURIComponent(DUO)}&code=${code}` : ''), { timeout: 180000 })
await p.waitForFunction(() => window.__jeu && !document.getElementById('accueil').hidden, null, { timeout: 300000 })
await p.waitForFunction(() => !document.getElementById('casque').hidden, null, { timeout: 20000 })
await p.click('#casque'); await p.waitForFunction(() => __jeu.renderer.xr.isPresenting, null, { timeout: 60000 }); await p.evaluate(() => __main.img(5))
// Sans carte graphique, le rendu est le goulot : hors captures, on réduit l'image de l'examen, pas la logique.
if (!process.env.IMAGES) await p.evaluate(() => { __jeu.casque.rt.setSize(200, 125) })
console.log('images par seconde', await p.evaluate(async () => { const t = performance.now(); await __main.img(20); return +(20000 / (performance.now() - t)).toFixed(1) }))
const photo = n => process.env.IMAGES ? p.screenshot({ path: `${process.env.IMAGES}/casque-${n}.png` }) : 0
if (A) {
  dit(await p.evaluate(() => __jeu.mode === 'accueil' && !__jeu.partie), 'le casque attend l’archiviste sans lancer de partie solo'); await photo('attente')
  // en duo, c'est l'archiviste qui choisit l'affaire et la difficulté
  await A.evaluate(a => { const b = [...document.querySelectorAll('#affaires button')].find(x => x.dataset.id === a || x.textContent.includes(a)); b?.click() }, AFF)
  await A.evaluate(() => document.querySelectorAll('#diff button')[1].click())
}
await p.waitForFunction(() => __jeu.mode === 'lecture', null, { timeout: 30000 }); await p.evaluate(() => __main.img(5)); await photo('dossier')
let pages = 0
while (await p.evaluate(() => __jeu.mode === 'lecture') && pages < 15) { pages++; await p.evaluate(() => { const c = __jeu.casque.panneaux.pCarnet; return __main.cliquer(c, a => a.faire) }); if (pages === 2) await photo('dossier2') }
// Les pages tournent aussi toutes seules au bout de leur durée : sur une machine lente, peu de clics suffisent.
dit(pages >= 1 && await p.evaluate(() => __jeu.mode === 'jeu'), 'dossier d’ouverture feuilleté à la manette,', pages, 'clics')
// les sticks
const marche = await p.evaluate(async () => {
  const J = __jeu, d = window.__xr, T = J.THREE, r = []; d.quaternion.set(0, 0, 0, 1)
  for (const [x, y] of [[0, -1], [1, 0]]) {
    J.vue(__jeu.app.depart.x, __jeu.app.depart.z, 0, 0); await __main.img(3); const a = J.socle.position.clone(), f = J.camera.getWorldDirection(new T.Vector3()), dr = new T.Vector3(-f.z, 0, f.x)
    d.controllers.left.updateAxes('thumbstick', x, y); await __main.img(6); d.controllers.left.updateAxes('thumbstick', 0, 0); await __main.img(2)
    const m = J.socle.position.clone().sub(a); r.push([+m.dot(f).toFixed(2), +m.dot(dr).toFixed(2)])
  } return r })
dit(marche[0][0] > .03 && Math.abs(marche[0][1]) < .05 && marche[1][1] > .03 && Math.abs(marche[1][0]) < .05, 'sticks [devant, droite] :', JSON.stringify(marche)); await photo('salon')
const LIEUX = await p.evaluate(() => __jeu.partie.affaire.pieces.map(x => x.id))
for (const id of LIEUX) {
  const t0 = Date.now()
  if (process.env.IMAGES) setTimeout(() => photo(id).catch(() => {}), 6000)
  const leger = !process.env.IMAGES; if (leger) await p.evaluate(async () => { for (let i = 0; i < 400 && __jeu.passage > 0 && __jeu.passage < 1; i++) await __main.img(1); __main.decor(false) })
  const j = await p.evaluate(`(${solveur})(${JSON.stringify(id)})`)
  dit(j.includes('terminé'), id, ((Date.now() - t0) / 1000).toFixed(0) + ' s', j.includes('terminé') ? '' : JSON.stringify(j)); await p.evaluate(() => __jeu.revue && __main.bouton('b-button')); await p.waitForTimeout(400)
  if (leger) await p.evaluate(() => __main.decor(true))
}
const pan = f => p.evaluate(f)
if (A) {
  for (let i = 0, nd = await pan(() => __jeu.partie.affaire.documents.length); i < nd; i++) { await A.evaluate(i => document.querySelectorAll('#rayon .dossier')[i]?.click(), i); await A.waitForTimeout(250); await A.evaluate(() => document.getElementById('l-noter').click()); await A.waitForTimeout(250) }
  await p.waitForTimeout(800); await p.evaluate(() => __main.bouton('a-button'))
} else {
  await p.evaluate(() => __main.bouton('a-button'))
  dit(await pan(() => __jeu.casque.panneaux.pCarnet.o.visible), 'bouton A : le carnet s’ouvre')
  for (let i = 0; i < 12; i++) if (!await p.evaluate(async () => { const c = __jeu.casque.panneaux.pCarnet, lus = d => (d.donne || []).every(x => __jeu.partie.constats.includes(x))
    await __main.cliquer(c, a => a.onglet === 'archives'); if (!await __main.cliquer(c, a => a.dossier && !lus(a.dossier))) return false; return __main.cliquer(c, a => a.noter) })) break
}
const total = await pan(() => [__jeu.partie.constats.length, __jeu.partie.affaire.constats.length]); dit(total[0] === total[1], 'constats', total.join(' / '))
if (A) dit(await A.evaluate(() => __arch.partie.constats.length) === total[1], 'le téléphone a reçu tous les constats du casque')
for (const d of await pan(() => __jeu.partie.affaire.deductions.map(d => ({ id: d.id, ex: d.exige })))) {
  await p.evaluate(async ex => { const c = __jeu.casque.panneaux.pCarnet; await __main.cliquer(c, a => a.onglet === 'constats'); for (const e of ex) await __main.cliquer(c, a => a.cocher === e); if (ex.length === 2) window.__coche = 1; await __main.cliquer(c, a => a.presenter) }, d.ex)
  dit(await p.evaluate(i => __jeu.partie.deductions.includes(i), d.id), 'déduction', d.id)
}
await p.evaluate(() => __main.cliquer(__jeu.casque.panneaux.pCarnet, a => a.onglet === 'constats')); await photo('constats')
await p.evaluate(() => __main.cliquer(__jeu.casque.panneaux.pCarnet, a => a.onglet === 'deductions')); await photo('deductions')
if (A) { await A.waitForTimeout(500); dit(await A.evaluate(() => __arch.partie.deductions.length) === await pan(() => __jeu.partie.deductions.length), 'le téléphone a reçu les déductions') }
await p.evaluate(() => __main.cliquer(__jeu.casque.panneaux.pCarnet, a => a.onglet === 'requisitoire')); await photo('requisitoire')
for (let i = 0; i < 9; i++) await p.evaluate(() => { const P = __jeu.partie, q = P.affaire.requisitoire.find(q => !P.reponses[q.id]); return q && !P.fini && __main.cliquer(__jeu.casque.panneaux.pCarnet, a => a.repondre?.[1] === q.options.find(o => o.juste).id) })
await p.evaluate(() => __main.img(4))
dit(await pan(() => __jeu.partie.gagne && __jeu.mode === 'fin'), 'partie gagnée au casque')
// le verdict, quand l'affaire en demande un : trois boutons sur la page, aucun n'est faux
if (await pan(() => !!__jeu.partie.affaire.verdict)) {
  await photo('verdict')
  dit(await p.evaluate(() => __main.cliquer(__jeu.casque.panneaux.pCarnet, a => a.faire)), 'verdict donné à la manette')
  await p.evaluate(() => __main.img(4))
}
await photo('fin')
if (A) { await A.waitForTimeout(800); dit(await A.evaluate(() => !document.getElementById('fin').hidden), 'le téléphone affiche la fin'); if (process.env.IMAGES) await A.screenshot({ path: `${process.env.IMAGES}/casque-telephone.png` }) }
console.log('erreurs', JSON.stringify([...new Set(er)].slice(0, 6))); if (er.length || echecs) process.exitCode = 1
await b.close()
