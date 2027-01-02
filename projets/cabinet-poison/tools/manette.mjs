// Épreuve de la manette et de la loupe : une manette simulée ouvre, tient et tire ; la molette et le pincement grossissent sans déplacer l'objet.
//   node tools/manette.mjs
import { ouvrir, err } from './essai.mjs'
const { b, p } = await ouvrir('inspecteur.html', '&q=basse&dyn=0&chauffe=0&a=girard', { w: 720, h: 480 })
await p.evaluate(() => { const bt = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: bt }; navigator.getGamepads = () => [window.__pad] })
p.on('console', m => m.type() === 'info' && process.env.V && console.log(m.text()))
await p.waitForFunction(() => window.__jeu && !document.getElementById('accueil').hidden, null, { timeout: 280000 })
const R = await p.evaluate(async () => {
  const P = window.__pad, im = () => new Promise(r => requestAnimationFrame(r)), J = __jeu, cur = document.getElementById('curseur'), ou = () => { const m = /translate\(([-\d.]+)px, ?([-\d.]+)px\)/.exec(cur.style.transform); return m ? [+m[1], +m[2]] : [innerWidth / 2, innerHeight / 2] }, out = { l: [], push(x) { this.l.push(x); console.info("étape", JSON.stringify(x)) } }
  const aller = async (x, y) => { for (let i = 0; i < 900; i++) { const [a, b] = ou(), dx = x - a, dy = y - b; if (Math.hypot(dx, dy) < 9) break; const f = v => Math.abs(v) < 5 ? 0 : Math.sign(v) * Math.min(1, Math.max(.4, Math.abs(v) / 50)); P.axes[0] = f(dx); P.axes[1] = f(dy); await im() } P.axes[0] = P.axes[1] = 0; await im() }
  const A = async v => { P.buttons[0].pressed = v; await im(); await im() }, B = async () => { P.buttons[1].pressed = true; await im(); await im(); P.buttons[1].pressed = false; await im() }
  const surBouton = async q => { q.scrollIntoView({ block: 'center' }); const r = q.getBoundingClientRect(); await aller(r.x + r.width / 2, r.y + r.height / 2); await A(true); await A(false) }
  { const t = performance.now(); for (let i = 0; i < 10; i++) await im(); console.info("ms par image", (performance.now() - t) / 10 | 0) }
  await im(); await surBouton(document.getElementById('seul')); for (let i = 0; i < 600 && J.mode !== 'lecture'; i++) await im(); console.info("images", performance.now() | 0); out.push(['« Jouer seul » à la manette', J.mode === 'lecture'])
  for (let k = 0; k < 9 && J.mode === 'lecture'; k++) { await surBouton([...document.querySelectorAll('#lecture .btn')].at(-1)); for (let i = 0; i < 20; i++) await im() } out.push(['dossiers feuilletés à la manette', J.mode === 'jeu'])
  const l = J.LIEUX.find(x => x.id === 'secretaire'), dx = l.p.x - l.pied.x, dz = l.p.z - l.pied.z; J.vue(l.pied.x, l.pied.z, Math.atan2(-dx, -dz), Math.atan2(l.p.y - 1.64, Math.hypot(dx, dz))); await im(); await A(true); await A(false); for (let i = 0; i < 300 && J.mode === 'jeu'; i++) await im(); out.push(['objet ouvert à la manette', J.mode === 'examen'])
  for (let i = 0; i < 12; i++) await im(); const E = J.examen; let g = E.guide; await aller(...g.pts[0]); await A(true); await aller(...g.pts[1]); await A(false); for (let i = 0; i < 400 && E.etape === 0; i++) await im(); out.push(['tiroir tiré à la manette', E.etape === 1])
  const c = document.querySelector('canvas#jeu'), px = () => { const o = E.scene.children.find(o => o.name === 'bureau' || o.isGroup) || E.scene.children.at(-1), v = o.getWorldPosition(new E.camera.position.constructor()).project(E.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] }
  c.dispatchEvent(new WheelEvent('wheel', { deltaY: -400, clientX: 360, clientY: 240, bubbles: true, cancelable: true })); await im(); out.push(['molette : loupe ×' + E.loupe.toFixed(2), E.loupe > 1.5]); c.dispatchEvent(new WheelEvent('wheel', { deltaY: 4000, clientX: 360, clientY: 240, bubbles: true, cancelable: true })); await im(); out.push(['molette : retour', E.loupe === 1])
  const d = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, buttons: 1 })), e0 = E.etape; d('pointerdown', 11, 400, 270); d('pointerdown', 12, 560, 270); for (let i = 1; i <= 10; i++) { d('pointermove', 11, 400 - i * 14, 270); d('pointermove', 12, 560 + i * 14, 270); await im() } const z = E.loupe; d('pointerup', 11, 260, 270); d('pointerup', 12, 700, 270); await im(); out.push(['pincement : loupe ×' + z.toFixed(2), z > 1.8 && E.etape === e0])
  P.buttons[6].value = 1; for (let i = 0; i < 120 && E.loupe > 1; i++) await im(); P.buttons[6].value = 0; out.push(['gâchette : retour', E.loupe === 1])
  window.__guide = E.guide; return out.l
})
await p.waitForTimeout(9000); await p.screenshot({ path: process.env.PH || '/tmp/manette.png' })
R.push(['B repose l’objet', await p.evaluate(async () => { const im = () => new Promise(r => requestAnimationFrame(r)); __pad.buttons[1].pressed = true; await im(); await im(); await im(); __pad.buttons[1].pressed = false; await im(); return __jeu.mode === 'jeu' })])
for (const [t, ok] of R) console.log(ok ? '✓' : '✗', t); const e = err(p); if (e.length) console.log('erreurs', e.slice(0, 3)); await b.close(); process.exitCode = R.every(r => r[1]) && !e.length ? 0 : 1
