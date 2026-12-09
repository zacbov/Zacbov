// Test de fumée : exécute la couche 3D du jeu sans navigateur, avec un faux Three.js (voir ghost.mjs).
// Usage : node --import ./tools/fumee/register.mjs tools/fumee/smoke.mjs (après node tools/construire.mjs)
import fs from 'node:fs'
import path from 'node:path'
import { ghost } from './ghost.mjs'
const root = new URL('../../jeu', import.meta.url).pathname
const storage = new Map()
globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: key => storage.delete(key) }
globalThis.window = { addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1 }
globalThis.document = { createElement: () => ({ getContext: () => ghost(), width: 0, height: 0 }), getElementById: () => null }
globalThis.fetch = async url => ({ json: async () => JSON.parse(fs.readFileSync(path.join(root, url), 'utf8')) })
const rules = await import(new URL('../../jeu/js/game/camelot-rules.js', import.meta.url).href)
await rules.loadGameData()
const { CamelotCity } = await import(new URL('../../jeu/js/game/camelot-world.js', import.meta.url).href)
const toasts = []
const city = new CamelotCity(ghost(), { render() {}, shadowMapSize: 1024 }, { move: { x: 0, y: 0 }, dispose() {} })
globalThis.HTMLElement = class {}
globalThis.HTMLButtonElement = class {}
window.setTimeout = () => 0
window.clearTimeout = () => {}
const { CamelotUI } = await import(new URL('../../jeu/js/ui/camelot-ui.js', import.meta.url).href)
const ui = new CamelotUI(ghost(), city)
// L'interface prend les rappels du monde ; on les enveloppe pour garder une trace et résoudre les événements.
city.bus.on('toast', (text, kind) => toasts.push(`[${kind}] ${text}`))
city.bus.on('event', () => {
  const affordable = choice => Object.entries(choice.effects).every(([key, value]) => !(['wood', 'stone', 'food', 'gold'].includes(key) && value < 0 && city.state.resources[key] + value < 0))
  city.resolveEvent(Math.max(0, city.pendingEvent.choices.findIndex(affordable)))
})
city.bus.on('ending', id => toasts.push(`FIN : ${id}`))
city.bus.on('defeat', reason => toasts.push(`DÉFAITE : ${reason}`))
await city.load(() => {})
const { CENTER } = rules
const click = (kind, dx, dz) => {
  city.selectBuilding(kind)
  city.setTool('build')
  city.selectBuilding(kind)
  city.hoverCell = { x: CENTER + dx, z: CENTER + dz }
  city.handleCanvasClick({ button: 0 })
}
let frames = 0, spent = 0, worst = 0
const wait = seconds => { for (let i = 0; i < seconds; i += 1) { const start = performance.now(); city.step(1); city.render(1, 0.016); const took = performance.now() - start; spent += took; worst = Math.max(worst, took); frames += 1 } }
click('farm', 2, -1); click('sawmill', 3, 1); click('road', -3, -1); click('road', -3, -2); click('quarry', -4, -2)
wait(60)
city.setOverlay('logistics'); city.setOverlay('sectors'); city.setOverlay('resources'); city.setOverlay('wear'); city.setOverlay('none')
click('keep', 1, 2); click('market', -1, -3); click('warehouse', 3, -2)
wait(120)
for (const tool of ['upgrade', 'repair', 'demolish', 'move']) {
  city.setTool(tool); city.hoverCell = { x: CENTER + 2, z: CENTER - 1 }; city.handleCanvasClick({ button: 0 }); city.updateHover?.()
}
city.setTool('move'); city.hoverCell = { x: CENTER + 3, z: CENTER - 1 }; city.handleCanvasClick({ button: 0 })
city.setTool('view'); city.setSpeed(0); city.setSpeed(3); city.setBuilderShare(0.75); city.cyclePriority('food')
for (const action of ['recruit', 'fortify', 'mend', 'sortie', 'barricade', 'hold']) city.defend(action)
for (const spell of ['moisson', 'muraille', 'serenite']) city.castSpell(spell)
city.trade('sell', 'stone'); city.trade('buy', 'wood')
city.sendExpedition('gauvain', 'forest'); city.sendExpedition('tristan', 'ruins')
city.adoptLaw('corvee')
wait(600)
console.log('SMOKE OK — cycle', city.state.tick, '| chapitre', city.story.era, '| bâtiments', city.state.buildings.length, '| ressources', JSON.stringify(city.state.resources))
console.log(toasts.slice(-14).join('\n'))
console.log('--- diagnostic')
console.log('bâtiments :', city.state.buildings.filter(b => b.kind !== 'road').map(b => `${b.kind}${rules.isComplete(b) ? '' : '(chantier)'}`).join(', '))
console.log('événements vus :', city.story.seen.length, city.story.seen.join(','))
console.log('toasts d’échec :', toasts.filter(t => t.startsWith('[warn]')).slice(0, 12).join(' | '))
console.log('lost :', city.state.lost, '| humeur', JSON.stringify(city.state.mood), '| murs', JSON.stringify(city.state.walls), '| garnison', city.state.garrison)

// --- ambiance : pluie, neige, nuit (lucioles, herse close), cathédrale (moines)
city.forcedWeather = 'pluie'
for (let i = 0; i < 20; i += 1) city.render(1, 1)
city.forcedWeather = 'neige'
for (let i = 0; i < 20; i += 1) city.render(1, 1)
city.forcedWeather = null
city.fixedTime = 0.8
for (let i = 0; i < 10; i += 1) city.render(1, 1)
city.fixedTime = 0.3
city.state.buildings.push({ id: 900, kind: 'cathedral', x: CENTER + 5, z: CENTER - 5 })
city.syncMeshes()
for (let i = 0; i < 30; i += 1) { city.step(1); city.render(1, 1) }
console.log('AMBIANCE OK')
if (city.state.buildings.length < 10) { console.error('Le test de fumée n’a presque rien construit : quelque chose cloche.'); process.exit(1) }

// --- interface : cartes et clics simulés (le faux DOM accepte tout ; on vérifie qu'aucune erreur ne se produit)
const uiClick = dataset => ui.handleClick({ target: { closest: () => ({ dataset }) } })
for (const method of ['showCodex', 'showTable', 'showDefense', 'showExpeditions', 'showTrade', 'update']) ui[method]()
ui.showEnding('avalon'); ui.showEnding('salesbieres'); ui.showDefeat('walls'); ui.showDefeat('hope')
for (const dataset of [
  { build: 'farm' }, { build: 'keep' }, { tool: 'view' }, { tool: 'build' }, { tool: 'upgrade' }, { tool: 'repair' }, { tool: 'move' }, { tool: 'demolish' }, { tool: 'view' },
  { overlay: 'logistics' }, { overlay: 'sectors' }, { overlay: 'resources' }, { overlay: 'wear' }, { overlay: 'none' },
  { speed: '0' }, { speed: '2' }, { share: '0.25' }, { priority: 'materials' },
  { defense: 'recruit' }, { defense: 'fortify' }, { defense: 'mend' }, { defense: 'sortie' },
  { trade: 'sell:stone' }, { trade: 'buy:food' }, { expedition: 'perceval:village' }, { law: 'dime' }, { spell: 'serenite' },
  { action: 'codex' }, { action: 'table' }, { action: 'trade' }, { action: 'expeditions' }, { action: 'defense' }, { action: 'close-card' },
]) uiClick(dataset)
ui.hint('test', 10, 10); ui.hint(null, 0, 0); ui.setLoading(0.5, 'test'); ui.ready()
console.log('INTERFACE OK')
console.log(`MESURE (logique seule, sans GPU) : ${(spent / frames).toFixed(2)} ms par image en moyenne, pire image ${worst.toFixed(2)} ms, sur ${frames} images`)

// Assaut forcé : la scène de bataille (chevaliers et pillards) doit naître, s'animer, puis disparaître sans erreur.
{
  const before = toasts.length
  for (const repelled of [true, false]) {
    city.state.walls = { level: repelled ? 5 : 1, hp: repelled ? 100 : 5 }
    city.state.next = { kind: 'raid', at: (city.state.tick ?? 0) + 1 }
    for (let i = 0; i < 60 && !city.battle?.active; i += 1) { city.step(1); city.render(1, 0.016) }
    if (!city.battle?.active) throw new Error('BATAILLE : aucune scène lancée pour un assaut')
    for (let i = 0; i < 40; i += 1) city.render(1, 0.5)
    if (city.battle.active) throw new Error('BATAILLE : la scène ne se termine pas')
    city.state.lost = undefined
  }
  console.log('BATAILLE OK : scène lancée, animée et terminée (assaut repoussé et assaut qui perce)')
}

// Contempler : aucun repère de construction (grille carrée, curseur, fantôme, voiles d'anneaux) même avec un calque actif.
{
  city.setOverlay('logistics')
  city.setTool('build')
  if (!city.tiles.visible) throw new Error('GRILLE : absente en mode Bâtir avec un calque')
  city.setTool('view')
  if (city.tiles.visible || city.hoverMarker.visible || city.lockRings.some(veil => veil.visible)) throw new Error('GRILLE : des repères de construction restent visibles en mode Contempler')
  city.setOverlay('none')
  console.log('CONTEMPLER OK : aucun repère de construction visible')
}

// Sauvegardes : écrire dans un emplacement, modifier la partie, charger, retrouver l'état sauvegardé ; l'ancienne partie est mise de côté.
{
  const wood = city.state.resources.wood, buildings = city.state.buildings.length, era = city.story.era
  if (!city.saveToSlot('slot1', 'Test fumée')) throw new Error('SAUVEGARDE : écriture refusée')
  city.state.resources.wood = 7; city.state.tick = (city.state.tick ?? 0) + 25
  const envelope = city.readSave('slot1')
  if (!envelope || envelope.city.resources.wood !== wood) throw new Error('SAUVEGARDE : relecture différente')
  city.loadEnvelope(envelope)
  if (city.state.resources.wood !== wood || city.state.buildings.length !== buildings || city.story.era !== era) throw new Error('SAUVEGARDE : le chargement n’a pas restitué la partie')
  if (!city.listSaves().some(slot => slot.id === 'auto' && !slot.empty)) throw new Error('SAUVEGARDE : la partie en cours n’a pas été mise de côté avant le chargement')
  for (let i = 0; i < 20; i += 1) { city.step(1); city.render(1, 0.016) }
  uiClick({ action: 'saves' })
  uiClick({ action: 'save-slot', slot: 'slot2' })
  const load = { action: 'load-slot', slot: 'slot2' }; uiClick(load); uiClick(load)
  const erase = { action: 'delete-slot', slot: 'slot2' }; uiClick(erase); uiClick(erase)
  if (city.listSaves().find(slot => slot.id === 'slot2')?.empty !== true) throw new Error('SAUVEGARDE : emplacement non supprimé')
  console.log('SAUVEGARDE OK : emplacement, chargement, mise de côté et suppression')
}

// Caméra : tourner, incliner, zoomer très près, revenir ; la caméra reste à la bonne distance du point visé et ne passe jamais sous le sol.
{
  const { cameraOffset } = await import('../../jeu/js/game/camelot-camera.js')
  const where = () => { const o = cameraOffset(city.view); return { ...o, d: Math.hypot(o.x, o.y, o.z) } }
  const before = where()
  for (const command of ['rotate-left', 'rotate-right', 'tilt-up', 'tilt-down', 'zoom-in', 'zoom-out', 'reset']) uiClick({ camera: command })
  const back = where()
  if (Math.hypot(back.x - before.x, back.y - before.y, back.z - before.z) > 1e-6) throw new Error('CAMÉRA : « vue d’origine » ne ramène pas la vue de départ')
  for (let i = 0; i < 40; i += 1) uiClick({ camera: 'zoom-in' })
  const close = where()
  if (!(close.d > 2 && close.d < 5)) throw new Error('CAMÉRA : le zoom maximal doit donner environ 3 unités, obtenu ' + close.d.toFixed(2))
  for (let i = 0; i < 12; i += 1) uiClick({ camera: 'rotate-right' })
  for (let i = 0; i < 20; i += 1) uiClick({ camera: 'tilt-down' })
  if (where().y < 0.3) throw new Error('CAMÉRA : passée sous le sol')
  uiClick({ camera: 'reset' })
  console.log('CAMÉRA OK : rotation, inclinaison, zoom à ' + close.d.toFixed(1) + ' unités et retour à la vue d’origine')
}

// Fiche de bâtiment : en Contempler, un clic sur un bâtiment l'ouvre ; améliorer et démolir agissent ; le sol nu ou une route referment la fiche.
{
  city.state.resources = { wood: 900, stone: 900, food: 900, gold: 900 }
  const target = city.state.buildings.find(b => b.kind !== 'road' && (b.progress ?? 99) >= 1)
  if (!target) throw new Error('FICHE : aucun bâtiment pour tester')
  city.setTool('view')
  city.inspectCell({ x: target.x, z: target.z })
  if (city.inspectedId !== target.id) throw new Error('FICHE : le clic n’a pas sélectionné le bâtiment')
  city.step(1); city.render(1, 0.016)
  const before = city.state.buildings.find(b => b.id === target.id).level ?? 1
  city.state.buildings.find(b => b.id === target.id).progress = 99
  city.actOnInspected('upgrade')
  const after = city.state.buildings.find(b => b.id === target.id)?.level ?? 1
  if (after < before) throw new Error('FICHE : amélioration invalide')
  city.inspectCell({ x: 0, z: 0 })
  if (city.inspectedId !== null) throw new Error('FICHE : le sol nu doit refermer la fiche')
  city.inspectCell({ x: target.x, z: target.z })
  const count = city.state.buildings.length
  city.actOnInspected('demolish')
  if (city.state.buildings.length >= count || city.inspectedId !== null) throw new Error('FICHE : la démolition n’a rien démoli')
  console.log('FICHE OK : sélection, amélioration, démolition et fermeture')
}

// Courbes : l'historique se remplit au fil des cycles et l'écran s'ouvre sans erreur.
{
  for (let i = 0; i < 40; i += 1) { city.step(11); city.render(1, 0.016) }
  if (!(city.history.length >= 2)) throw new Error('COURBES : aucun relevé enregistré, ' + city.history.length)
  uiClick({ action: 'stats' })
  console.log('COURBES OK : ' + city.history.length + ' relevés')
}

// Conseils : un conseil s'affiche, se ferme avec « Compris » et n'est pas rejoué.
{
  const card = () => ui.root.querySelector('.tip-card')
  uiClick({ action: 'close-card' })
  city.state.lost = undefined
  ui.lastTipAt = 0; ui.currentTip = null; ui.tipMemory = { seen: [], off: false }
  ui.maybeShowTip()
  if (!ui.currentTip) throw new Error('CONSEILS : aucun conseil proposé à une partie neuve')
  const shown = ui.currentTip.id
  uiClick({ tip: 'ok' })
  if (ui.currentTip !== null || !ui.tipMemory.seen.includes(shown)) throw new Error('CONSEILS : « Compris » n’a pas fermé le conseil')
  uiClick({ tip: 'off' })
  if (ui.tipMemory.off !== true) throw new Error('CONSEILS : « Plus de conseils » ignoré')
  ui.lastTipAt = 0; ui.maybeShowTip()
  if (ui.currentTip !== null) throw new Error('CONSEILS : un conseil est apparu alors qu’ils sont désactivés')
  console.log('CONSEILS OK : ' + shown + ', fermeture et désactivation')
}
