// Le joueur automatique : il essaie les gestes d'un examen jusqu'à franchir chaque étape. Partagé par l'épreuve à l'écran et celle du casque.
// Un bouton ne compte que si un doigt posé dessus le touche vraiment (rien par-dessus, rien hors de l'écran).
export const solveur = `async (id) => {
  const J = window.__jeu, c = document.querySelector('canvas#jeu')
  const frame = () => new Promise(r => requestAnimationFrame(r))
  // window.__main : au casque, les gestes passent par la manette au lieu de la souris
  const ev = window.__main?.ev || ((t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: 'mouse', buttons: t === 'pointerup' ? 0 : 1 })))
  const W = innerWidth, H = innerHeight
  const etape = () => J.examen.etape
  const clic = async (x, y) => { await ev('pointerdown', x, y); await frame(); await ev('pointerup', x, y); await frame(); await frame() }
  const trainer = async (x0, y0, x1, y1, n = 26) => {
    await ev('pointerdown', x0, y0); await frame()
    for (let i = 1; i <= n; i++) { await ev('pointermove', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await frame() }
    await ev('pointerup', x1, y1); for (let i = 0; i < 6; i++) await frame()
  }
  const cibles = () => {
    const { scene, camera } = J.examen, out = []
    scene.updateMatrixWorld(true)
    scene.traverse(o => {
      if (!o.isMesh) return
      let x = o; while (x) { if (!x.visible) return; x = x.parent }
      const v = o.getWorldPosition(new camera.position.constructor()); v.project(camera)
      if (Math.abs(v.x) < .92 && Math.abs(v.y) < .92) out.push([(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z])
    })
    return out.sort((a, b) => a[2] - b[2]).slice(0, 22)
  }
  const choisir = window.__main?.choisir || (async k => document.querySelectorAll('#choix button')[k]?.click())
  const journal = []
  const l = J.LIEUX.find(x => x.id === id); if (!l) return ['absent']
  for (let i = 0; i < 180 && J.passage > .02 && J.passage < .98; i++) await frame()   // laisser la bibliothèque finir de pivoter
  if (J.partie.affaire.pieces.find(x => x.id === id)?.piece === 'arriere') for (let i = 0; i < 900 && J.passage < .98; i++) await frame()
  // On s'approche et on clique sur l'objet, comme un joueur : rien n'est ouvert de l'intérieur.
  const dx = l.p.x - l.pied.x, dz = l.p.z - l.pied.z
  J.vue(l.pied.x, l.pied.z, Math.atan2(-dx, -dz), Math.atan2(l.p.y - 1.64, Math.hypot(dx, dz))); await frame(); await frame()
  if (window.__main) await window.__main.lieu(l)
  else { const v = l.p.clone().project(J.camera); await clic((v.x + 1) / 2 * W, (1 - v.y) / 2 * H) }
  for (let i = 0; i < 90 && J.mode === 'jeu'; i++) await frame()
  if (J.mode !== 'examen') return ['inaccessible:' + J.mode]
  let e0 = etape(), tours = 0, garde = 0
  while (J.mode === 'examen' && !J.revue && garde++ < 40) {
    // le morse : on frappe le signe attendu, court ou long
    if (J.examen.attendu) {
      const pause = ms => new Promise(r => setTimeout(r, ms)), lent = !!window.__main; if (lent) J.examen.MORSE.seuil = 1.6
      for (let k = 0; k < 60 && J.examen.attendu; k++) { const s = J.examen.attendu; await ev('pointerdown', W * .5, H * .6); await pause(s === '.' ? 20 : lent ? 2400 : 420); await ev('pointerup', W * .5, H * .6); await pause(60) }
      const t = performance.now(); while (performance.now() - t < 5000 && etape() === e0) await frame()
    }
    // les feuillets à ranger : on touche celui qui vient
    for (let k = 0; k < 9 && J.examen.prochain; k++) { const v = J.examen.prochain.getWorldPosition(new J.examen.camera.position.constructor()).project(J.examen.camera); await clic((v.x + 1) / 2 * W, (1 - v.y) / 2 * H) }
    if (/dans l’ordre/.test(document.getElementById('consigne').textContent)) { const t = performance.now(); while (performance.now() - t < 6000 && etape() === e0) await frame() }
    const bs = [...document.querySelectorAll('#choix button')]
    if (bs.length && /Tournez chacune/.test(document.getElementById('consigne').textContent)) {
      for (let k = 0; k < bs.length && etape() === e0; k++) { await choisir(k); const t = performance.now(); while (performance.now() - t < 2600) await frame(); await trainer(W * .3, H * .6, W * .3, H * .6 - 130, 8) }
      const t = performance.now(); while (performance.now() - t < 9000 && etape() === e0) await frame()
    }
    else if (bs.length) { for (let k = 0; k < bs.length; k++) { await choisir(k); await frame(); await frame(); if (!document.querySelectorAll('#choix button').length) break }
      const t = performance.now(); while (performance.now() - t < 3200 && etape() === e0) await frame() }
    else {
      for (const [x, y] of cibles()) { await clic(x, y); if (etape() !== e0 || J.mode !== 'examen') break }
      if (etape() === e0 && J.mode === 'examen')
        for (const g of [[W/2, H*.66, W/2, H*.2], [W/2, H/2, W*.9, H/2], [W/2, H/2, W*.1, H/2], [W/2, H*.3, W/2, H*.82]]) {
          await trainer(...g); if (etape() !== e0) break
        }
      if (etape() === e0 && J.mode === 'examen') {   // remuer : des ronds
        await ev('pointerdown', W/2 + 90, H/2); for (let i = 0; i < 40; i++) { await ev('pointermove', W/2 + Math.cos(i * .5) * 90, H/2 + Math.sin(i * .5) * 60); await frame() } await ev('pointerup', W/2, H/2)
        const t = performance.now(); while (performance.now() - t < 1800 && etape() === e0) await frame()
      }
      if (etape() === e0 && J.mode === 'examen') {   // frotter : un va-et-vient serré
        for (let y = .34; y < .72 && etape() === e0; y += .045) await trainer(W*.3, H*y, W*.7, H*y, 16)
      }
    }
    // la note arrive un instant après le dernier geste
    for (let i = 0; i < 400 && etape() >= J.examen.etapes && J.mode === 'examen' && !J.revue; i++) await frame()
    if (J.mode !== 'examen' || J.revue) { journal.push('terminé'); break }
    const e1 = etape()
    if (e1 !== e0) { journal.push('étape ' + e1 + ' : ' + (document.getElementById('consigne').textContent || '').slice(0, 54)); e0 = e1; tours = 0 }
    else if (++tours > 2) { journal.push('BLOQUÉ : ' + (document.getElementById('consigne').textContent || '').slice(0, 60)); break }
  }
  return journal
}`

