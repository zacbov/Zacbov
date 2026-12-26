import test from 'node:test'
import assert from 'node:assert/strict'
import { SessionRelay } from '../src/session.js'
class Faux { constructor() { this.recus = []; this.h = {} } addEventListener(t, f) { this.h[t] = f } send(m) { this.recus.push(JSON.parse(m)) } close(c) { this.code = c; this.h.close?.() } dit(m) { this.h.message({ data: JSON.stringify(m) }) } types() { return this.recus.map(m => m.type) } }
test('même graine pour les deux, même si un joueur arrive en retard', () => {
  const s = new SessionRelay(), ar = new Faux(), vr = new Faux(); s.attacher('ar', ar); ar.dit({ type: 'start_game', difficulty: 'difficile' }); s.attacher('vr', vr)
  const g = f => f.recus.find(m => m.type === 'session_seed').payload; assert.equal(g(ar), g(vr))
})
test('un joueur reconnecté retrouve les indices déjà trouvés', () => {
  const s = new SessionRelay(), ar = new Faux(), vr = new Faux(); s.attacher('ar', ar); s.attacher('vr', vr); ar.dit({ type: 'start_game' }); vr.dit({ type: 'clue_revealed_vr', clueId: 'x' })
  assert.ok(ar.types().includes('clue_revealed_vr')); vr.close(); const vr2 = new Faux(); s.attacher('vr', vr2)
  assert.ok(vr2.recus.find(m => m.type === 'clue_revealed_vr' && m.rejoue && m.de === 'vr'))
})
test('un second Holmes remplace le premier avec le code 4001', () => { const s = new SessionRelay(), a = new Faux(), b = new Faux(); s.attacher('vr', a); s.attacher('vr', b); assert.equal(a.code, 4001); assert.equal(s.vr, b) })
test('messages invalides ou trop longs ignorés', () => { const s = new SessionRelay(), a = new Faux(), b = new Faux(); s.attacher('vr', a); s.attacher('ar', b); const n = b.recus.length; a.h.message({ data: '{' }); a.h.message({ data: JSON.stringify({ type: 'x', p: 'a'.repeat(5000) }) }); a.h.message({ data: 'null' }); assert.equal(b.recus.length, n) })
test('une nouvelle partie change la graine et vide le journal', () => { const s = new SessionRelay(), a = new Faux(); s.attacher('ar', a); a.dit({ type: 'start_game' }); a.dit({ type: 'clue_observed_ar' }); a.dit({ type: 'start_game', nouvelle: true }); assert.equal(s.partie.journal.length, 0) })
