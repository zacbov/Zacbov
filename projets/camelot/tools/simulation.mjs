// Simulateur d'équilibrage : fait jouer des joueurs automatiques (règles pures, sans 3D) et mesure ce qui se passe.
// Usage : node tools/construire.mjs && node tools/simulation.mjs [graines=24] [cycles=420]
// Les joueurs : « prudent » investit dans la défense avant les crises, « laxiste » les ignore, « moyen » s'en occupe tard.
import fs from 'node:fs'

const R = await import(new URL('../jeu/js/game/camelot-rules.js', import.meta.url).href)
const S = await import(new URL('../jeu/js/game/camelot-story.js', import.meta.url).href)
const events = JSON.parse(fs.readFileSync(new URL('../jeu/assets/data/evenements.json', import.meta.url), 'utf8'))
const { CENTER, GRID_WIDTH, GRID_HEIGHT } = R

const mulberry = seed => { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296 } }
const cells = []
for (let z = 0; z < GRID_HEIGHT; z += 1) for (let x = 0; x < GRID_WIDTH; x += 1) if (R.ringOf(x, z) > 0) cells.push([x, z, Math.hypot(x - CENTER, z - CENTER)])
cells.sort((a, b) => a[2] - b[2])

/** Première parcelle valide pour `kind`, sinon la plus proche refusée uniquement faute de route. */
function findSpot(city, kind) {
  let needsRoad = null
  for (const [x, z] of cells) {
    const check = R.checkPlacement(city, kind, x, z)
    if (check.ok) return { x, z }
    if (check.reason === 'road' && !needsRoad) needsRoad = { x, z }
  }
  return needsRoad ? { road: needsRoad } : null
}
/** Trace des routes depuis le réseau jusqu'à la parcelle visée (parcours en largeur sur les cases libres). */
function connect(city, kind, target) {
  const size = R.definition(kind).footprint
  const goal = new Set(R.footprintCells(target.x, target.z, size).flatMap(([x, z]) => [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]].map(([a, b]) => `${a},${b}`)))
  const probe = { ...city, resources: { wood: 999, stone: 999, food: 999, gold: 999 } }
  const sources = [...city.buildings.filter(b => b.kind === 'road').map(b => [b.x, b.z]), ...[-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dz => [CENTER + dx, CENTER + dz]))]
  const previous = new Map(sources.map(([x, z]) => [`${x},${z}`, null])), queue = [...sources]
  for (let i = 0; i < queue.length; i += 1) {
    const [x, z] = queue[i]
    if (goal.has(`${x},${z}`) && previous.get(`${x},${z}`) !== null) {
      const path = []
      for (let key = `${x},${z}`; previous.get(key) !== null && previous.get(key) !== undefined; key = previous.get(key)) path.unshift(key.split(',').map(Number))
      return path
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${x + dx},${z + dz}`
      if (previous.has(key) || R.ringOf(x + dx, z + dz) < 1) continue
      const step = R.checkPlacement(probe, 'road', x + dx, z + dz)
      // Une case est franchissable si seule la jonction au réseau manque (sinon la recherche s'arrêtait à une case des routes existantes).
      if (step.ok || step.reason === 'road') { previous.set(key, `${x},${z}`); queue.push([x + dx, z + dz]) }
    }
  }
  return null
}
const failures = new WeakMap()
function build(city, kind) {
  if (!R.isUnlocked(city, kind) || !R.canAfford(city, kind)) return false
  // Un emplacement introuvable ne se cherche pas à chaque cycle (la recherche de routes est coûteuse).
  const failed = failures.get(city) ?? {}
  if (failed[kind] !== undefined && (city.tick ?? 0) - failed[kind] < 6) return false
  const done = tryBuild(city, kind)
  if (!done) { failed[kind] = city.tick ?? 0; failures.set(city, failed) }
  return done
}
function tryBuild(city, kind) {
  // Plusieurs parcelles candidates : la plus proche peut être enclavée par d'autres bâtiments, on essaie les suivantes.
  let tried = 0
  for (const [x, z] of cells) {
    const check = R.checkPlacement(city, kind, x, z)
    if (check.ok) {
      const step = R.placeBuilding(city, kind, x, z)
      if (!step.result.ok) continue
      Object.assign(city, step.state)
      return true
    }
    if (check.reason !== 'road' || tried >= 25) continue
    tried += 1
    const path = connect(city, kind, { x, z })
    if (!path) continue
    const trial = JSON.parse(JSON.stringify(city))
    let linked = true
    for (const [rx, rz] of path) { const step = R.placeBuilding(trial, 'road', rx, rz); if (!step.result.ok) { linked = false; break } Object.assign(trial, step.state) }
    if (!linked) continue
    const step = R.placeBuilding(trial, kind, x, z)
    if (!step.result.ok) continue
    Object.assign(city, step.state)
    return true
  }
  return false
}
const count = (city, kind) => city.buildings.filter(b => b.kind === kind).length
const strengthOf = city => 20 + 12 * city.crises

function turn(city, story, policy, random) {
  const net = R.forecast(city), work = R.workforceInfo(city), cap = R.storageCap(city)
  const wants = []
  // Le marché (quand la caravane passe) : de l'or qui dort s'échange contre le bois ou les vivres qui manquent avant l'hiver.
  for (const [resource, floor] of [['wood', count(city, 'cottage') * 7 + 20], ['food', Math.ceil(R.population(city) / 4) * 4], ['stone', 130]]) {
    for (let lot = 0; lot < 3 && city.resources[resource] < floor && city.resources.gold > 120; lot += 1) {
      const deal = R.trade(city, 'buy', resource)
      if (!deal.ok) break
      Object.assign(city, deal.state)
    }
  }
  // Préparer l'hiver (fermes à ×0,25, un bois par chaumière et par cycle) : réserves visées, entrepôts pour les contenir.
  const people = R.population(city), homes = count(city, 'cottage'), season = R.seasonOf(city)
  const foodGoal = Math.ceil(people / 4) * 9, woodGoal = homes * 10 + 30
  if (count(city, 'warehouse') < 5 && cap < Math.max(foodGoal, woodGoal) + 30) wants.push('warehouse')
  // Les fermes rendent le quart en hiver : en été la production doit couvrir largement la faim du moment.
  if (city.resources.stone < 40 && count(city, 'quarry') < Math.min(4, 2 + Math.floor(homes / 12))) wants.push('quarry')
  if (season !== 3 && (city.resources.food < foodGoal || net.food < Math.ceil(people / 4) * 0.6)) wants.push('farm')
  // En hiver chaque chaumière brûle un bois par cycle : la production doit suivre le nombre de maisons, pas rester à trois scieries.
  if (season !== 3 && (city.resources.wood < woodGoal || net.wood < homes * 0.8) && count(city, 'sawmill') < Math.min(6, 3 + Math.floor(homes / 8))) wants.push('sawmill')
  if (net.food < 3 || city.resources.food < 40) wants.push('farm')
  if (count(city, 'sawmill') < 1 || (net.wood < 6 && city.resources.wood < 80)) wants.push('sawmill')
  if (count(city, 'quarry') < 1 || (net.stone < 5 && city.resources.stone < 70)) wants.push('quarry')
  if (work.jobs > work.workers + 1) wants.push('cottage')
  if (count(city, 'warehouse') < 5 && ['wood', 'stone', 'food'].some(k => city.resources[k] >= cap * 0.9)) wants.push('warehouse')
  if (net.gold < 0 && count(city, 'market') > 0) wants.push('market')
  // Le donjon et la cathédrale coûtent 3 deniers d'entretien par cycle : on ne les précipite pas avant d'avoir de quoi les payer.
  if (story.era === 2 && count(city, 'keep') === 0 && people >= 24 && city.resources.gold >= 40 && (net.gold >= 2 || city.resources.gold >= 300)) wants.unshift('keep')
  if (story.era === 3 && count(city, 'cathedral') === 0 && people >= 32 && city.resources.gold >= 40 && (net.gold >= 4 || city.resources.gold >= 300)) wants.unshift('cathedral')
  if (net.gold < 1 && count(city, 'market') === 0) wants.unshift('market')
  // Objectifs de chapitre qui ne dépendent que des bâtiments : un joueur attentif les remplit à mesure.
  if (story.era >= 2 && count(city, 'market') === 0) wants.unshift('market')
  // Le donjon, la salle de la Table et la taverne ne se posent que dans le secteur de leur chevalier : on les bâtit avant que les chaumières ne remplissent la cité.
  if (story.era >= 2 && people >= 20) for (const kind of ['hall', 'tavern']) if (count(city, kind) === 0 && R.isUnlocked(city, kind)) wants.unshift(kind)
  wants.push('cottage', 'keep', 'market', 'hall', 'cathedral', 'tavern', 'farm', 'ramparts', 'bakery', 'pasture', 'warehouse', 'carpentry', 'sawmill', 'quarry', 'fishery')
  // Une cité trop pleine n'a plus de place pour la cathédrale : on garde de la place pour les bâtiments du chapitre.
  if (homes >= 30 && story.era >= 2 && !(count(city, 'cathedral') && count(city, 'tavern') && count(city, 'hall'))) for (let i = wants.length - 1; i >= 0; i -= 1) if (wants[i] === 'cottage') wants.splice(i, 1)
  let built = 0
  for (const kind of wants) {
    if (built >= 2) break
    if (kind === 'ramparts' && policy === 'laxiste') continue
    // En automne, le bois du chauffage de l'hiver n'est pas à dépenser en chantiers (sauf pour produire plus de bois).
    if (season === 2 && kind !== 'sawmill' && city.resources.wood - (R.definition(kind).cost.wood ?? 0) < homes * 9) continue
    if (build(city, kind)) { built += 1; continue }
    // Épargner : si un projet prioritaire est débloqué mais hors de prix, on n'engloutit pas la ressource rare dans des projets moins urgents.
    if (R.isUnlocked(city, kind) && !R.canAfford(city, kind) && ['warehouse', 'sawmill', 'farm', 'keep', 'cathedral', 'hall', 'tavern', 'market'].includes(kind)) break
  }
  // lois
  if (R.countBuildings(city, 'hall') > 0) for (const id of ['repos', 'festin', 'serment']) if (!city.laws.includes(id)) { const next = R.adoptLaw(city, id); if (next.ok) Object.assign(city, next.state) }
  // défense
  if (policy !== 'laxiste') {
    const soon = city.next.at - city.tick <= (policy === 'prudent' ? 14 : 4)
    if (soon) {
      for (let i = 0; i < 4 && R.defense(city) < strengthOf(city) + 6; i += 1) {
        const tries = [R.recruitSoldier, R.mendWalls, R.fortifyWalls]
        for (const attempt of tries) { const next = attempt(city); if (next.ok) { Object.assign(city, next.state); break } }
      }
      Object.assign(city, R.setStance(city, R.defense(city) < strengthOf(city) ? 'barricade' : 'hold'))
    }
    if (city.walls.hp < 70) { const next = R.mendWalls(city); if (next.ok) Object.assign(city, next.state) }
  }
  // entretien et améliorations
  for (const b of city.buildings) if (R.wearOf(b) >= 60) { const next = R.repairBuilding(city, b.id); if (next.ok) { Object.assign(city, next.state); break } }
  const farm = city.buildings.find(b => b.kind === 'farm' && R.isComplete(b) && R.levelOf(b) < 2)
  if (farm && city.resources.wood > 120 && city.resources.stone > 60) { const next = R.upgradeBuilding(city, farm.id); if (next.ok) Object.assign(city, next.state) }
}
function pickChoice(event, city, random) {
  const options = event.choices.map((choice, index) => ({ choice, index })).filter(({ choice }) => S.canChoose(choice, city.resources))
  const score = ({ choice }) => Object.entries(choice.effects).reduce((sum, [k, v]) => sum + (['hope', 'concorde', 'honneur', 'piete'].includes(k) ? v : k === 'discontent' ? -v : ['food', 'gold'].includes(k) ? v * 0.3 : 0), 0) + random() * 3
  return options.sort((a, b) => score(b) - score(a))[0].index
}

function play(seed, policy, cycles) {
  const random = mulberry(seed * 7919 + ['prudent', 'moyen', 'laxiste'].indexOf(policy) * 104729)
  const city = R.initialCityState(); let story = S.initialStory()
  const result = { policy, seed, lost: null, ending: null, tick: 0, chapters: {}, raids: { repelled: 0, breached: 0 }, wasted: 0, minHope: 100, maxAnger: 0, pop: 0, built: 0 }
  let eventClock = 0
  for (let tick = 0; tick < cycles && !city.lost && !story.ending; tick += 1) {
    turn(city, story, policy, random)
    R.advanceConstruction(city)
    R.produceResources(city)
    const report = city.report
    if (report?.crisis?.kind === 'raid') result.raids[report.crisis.repelled ? 'repelled' : 'breached'] += 1
    eventClock += 1
    if (eventClock >= 2.4) {
      eventClock -= 2.4
      const event = S.pickEvent(events, story, city, random)
      if (event) {
        const choice = event.choices[pickChoice(event, city, random)]
        const next = S.applyChoice(event, choice, city.resources, story)
        city.resources = next.resources; story = next.story
        R.applyCityEffects(city, choice.effects)
      }
    }
    for (let i = 0; i < 4; i += 1) { const next = S.advanceChapter(story, city); if (next.era === story.era) break; story = next; result.chapters[story.era] ??= tick }
    const cap = R.storageCap(city)
    if (['wood', 'stone', 'food', 'gold'].some(k => city.resources[k] >= cap * 0.95)) result.wasted += 1
    result.minHope = Math.min(result.minHope, city.mood.hope); result.maxAnger = Math.max(result.maxAnger, city.mood.discontent)
    result.tick = tick + 1
  }
  result.lost = city.lost ?? null; result.ending = story.ending ?? null; result.pop = R.population(city); result.built = city.buildings.filter(b => b.kind !== 'road').length; result.era = story.era
  return result
}

const seeds = Number(process.argv[2] ?? 24), cycles = Number(process.argv[3] ?? 420)
const median = list => { const sorted = list.filter(v => v !== undefined).sort((a, b) => a - b); return sorted.length ? sorted[Math.floor(sorted.length / 2)] : '—' }
for (const policy of ['prudent', 'moyen', 'laxiste']) {
  const games = Array.from({ length: seeds }, (_, i) => play(i + 1, policy, cycles))
  const lost = {}
  for (const g of games) { const key = g.lost ?? g.ending ?? 'en cours'; lost[key] = (lost[key] ?? 0) + 1 }
  const raids = games.reduce((sum, g) => [sum[0] + g.raids.repelled, sum[1] + g.raids.breached], [0, 0])
  console.log(`\n== ${policy} (${seeds} parties, ${cycles} cycles max)`)
  console.log('issues :', JSON.stringify(lost))
  console.log('fin de partie (cycle médian) :', median(games.map(g => g.tick)), '| chapitre atteint (médiane) :', median(games.map(g => g.era)))
  console.log('cycle médian des chapitres 2/3/4/5 :', [2, 3, 4, 5].map(e => median(games.map(g => g.chapters[e]))).join(' / '))
  console.log('assauts repoussés/percés :', raids.join(' / '), '| stocks pleins (part des cycles) :', (games.reduce((s, g) => s + g.wasted / Math.max(1, g.tick), 0) / seeds * 100).toFixed(0) + ' %')
  console.log('espoir minimal médian :', median(games.map(g => g.minHope)), '| colère maximale médiane :', median(games.map(g => g.maxAnger)), '| habitants (médiane) :', median(games.map(g => g.pop)), '| bâtiments :', median(games.map(g => g.built)))
}
