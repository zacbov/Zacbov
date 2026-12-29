// Durable Object : une salle de jeu (archiviste = "archiviste", inspecteur = "inspecteur").
// Il garde la graine de l'affaire et l'historique des indices, pour qu'un appareil qui se reconnecte retrouve tout.
const TAILLE_MAX = 4000        // octets par message : au-delà, ignoré
const DUREE_SALLE = 6 * 3600e3  // une partie oubliée depuis 6 h ne ressort pas quand le même code est tiré à nouveau
const HISTORIQUE = new Set(['constat', 'deduction', 'reponse', 'fin'])

export class SessionRelay {
  constructor(state) {
    this.state = state
    this.archiviste = null
    this.inspecteur = null
    this.partie = null         // { affaire, difficulty, journal: [{ de, message }] }
    this.pret = state?.storage ? state.blockConcurrencyWhile(async () => { const p = await state.storage.get('partie'); this.partie = p && Date.now() - p.date < DUREE_SALLE ? p : null }) : Promise.resolve()
  }

  async fetch(request) {
    await this.pret
    const role = new URL(request.url).searchParams.get('role')
    if (role !== 'archiviste' && role !== 'inspecteur') return new Response('role invalide (attendu : archiviste | inspecteur)', { status: 400 })
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Cette route attend une connexion WebSocket', { status: 426 })
    const [client, server] = Object.values(new WebSocketPair())
    server.accept()
    this.attacher(role, server)
    return new Response(null, { status: 101, webSocket: client })
  }

  envoyer(role, message) {
    try { this[role]?.send(JSON.stringify(message)) } catch { this[role] = null }
  }

  sauver() { this.state?.storage?.put('partie', this.partie) }

  graine() { return { type: 'session_seed', payload: JSON.stringify({ affaire: this.partie.affaire, difficulty: this.partie.difficulty }) } }

  attacher(role, ws) {
    const autre = role === 'archiviste' ? 'inspecteur' : 'archiviste', ancien = this[role]
    this[role] = ws
    // Le nouveau venu remplace l'ancien : on le prévient, sinon les deux se reconnectent en boucle.
    if (ancien && ancien !== ws) try { ancien.close(4001, 'remplacé') } catch { /* déjà fermé */ }
    this.envoyer(autre, { type: 'peer', present: true })
    this.envoyer(role, { type: 'peer', present: !!this[autre] })
    if (this.partie) {
      this.envoyer(role, this.graine())
      for (const e of this.partie.journal) this.envoyer(role, { ...e.message, rejoue: true, de: e.de })
    }
    ws.addEventListener('message', ({ data }) => {
      if (typeof data !== 'string' || data.length > TAILLE_MAX) return
      let m
      try { m = JSON.parse(data) } catch { return }
      if (!m || typeof m.type !== 'string') return
      if (m.type === 'ping') return this.envoyer(role, { type: 'pong' })
      if (m.type === 'start_game') {
        if (!this.partie || m.nouvelle === true) {
          this.partie = { affaire: String(m.affaire || 'girard').slice(0, 32), difficulty: String(m.difficulty || 'normal').slice(0, 20), date: Date.now(), journal: [] }
          this.sauver()
        }
        this.envoyer('archiviste', this.graine()); this.envoyer('inspecteur', this.graine())
        return
      }
      if (HISTORIQUE.has(m.type) && this.partie && this.partie.journal.length < 40) { this.partie.journal.push({ de: role, message: m }); this.sauver() }
      this.envoyer(autre, m)
    })
    const partir = () => { if (this[role] === ws) { this[role] = null; this.envoyer(autre, { type: 'peer', present: false }) } }
    ws.addEventListener('close', partir)
    ws.addEventListener('error', partir)
  }
}
