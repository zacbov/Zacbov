// Liaison inspecteur ↔ archiviste par le relais Cloudflare, avec reprise automatique.
/* RÉGLAGE : adresse du relais. Servies par le Worker, les pages utilisent leur propre domaine ; sinon cette adresse. */
export const RELAIS = 'wss://cabinet-poisons-relais.zacharybov.workers.dev'
export function relier(role, code, { surEvenement, surEtat }) {
  const forcee = new URLSearchParams(location.search).get('relais')
  const base = forcee || (location.hostname.endsWith('.workers.dev') ? `wss://${location.host}` : RELAIS)
  let ws = null, essais = 0, ferme = false, minuterie = 0
  const file = []
  const ouvrir = () => {
    if (ferme) return
    try { ws = new WebSocket(`${base}?session=${code}&role=${role}`) } catch { return reprendre() }
    ws.onopen = () => { essais = 0; surEtat('lie'); while (file.length) ws.send(file.shift()) }
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data) } catch { return } if (m && m.type !== 'pong') surEvenement(m) }
    ws.onclose = e => { if (e.code === 4001) { ferme = true; surEtat('remplace') } else reprendre() }
  }
  const reprendre = () => { if (ferme || minuterie) return; surEtat('perdu'); minuterie = setTimeout(() => { minuterie = 0; ouvrir() }, Math.min(1000 * 1.6 ** essais++, 10000)) }
  const vie = setInterval(() => { if (ws?.readyState === 1) ws.send('{"type":"ping"}') }, 25000)
  ouvrir()
  return {
    // Hors ligne, le message attend la reconnexion au lieu d'être perdu.
    envoyer(m) { const t = JSON.stringify(m); if (ws?.readyState === 1) ws.send(t); else file.push(t) },
    fermer() { ferme = true; clearInterval(vie); clearTimeout(minuterie); ws?.close() },
  }
}
