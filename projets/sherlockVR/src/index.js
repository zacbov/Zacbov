// Worker Cloudflare : relie les WebSocket à la salle demandée ; toute autre visite de "/" mène à l'accueil.
export { SessionRelay } from './session.js'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (request.headers.get('Upgrade') !== 'websocket') return Response.redirect(`${url.origin}/accueil.html`, 302)
    const code = url.searchParams.get('session') || ''
    if (!/^[A-Z0-9_]{4,20}$/i.test(code)) return new Response('code de salle invalide', { status: 400 })
    return env.SESSION_RELAY.get(env.SESSION_RELAY.idFromName(code)).fetch(request)
  },
}
