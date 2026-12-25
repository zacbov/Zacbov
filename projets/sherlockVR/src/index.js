// Point d'entrée du Worker Cloudflare — route chaque connexion WebSocket
// vers le Durable Object correspondant à son code de session, pour que
// les deux joueurs (AR et VR) d'une même session parlent au même objet.

export { SessionRelay } from "./session.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const sessionCode = url.searchParams.get("session") || "DEFAULT";

    // Un Durable Object unique par code de session : c'est lui qui tient
    // l'état de la partie (seed, difficulté, connexions ar/vr).
    const id = env.SESSION_RELAY.idFromName(sessionCode);
    const stub = env.SESSION_RELAY.get(id);

    return stub.fetch(request);
  },
};
