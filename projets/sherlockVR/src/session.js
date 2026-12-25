// Durable Object — un exemplaire par session de jeu (couple AR + VR).
// Reproduit exactement la logique de Server/relay-server.js (version Node),
// mais hébergé sans serveur à gérer, avec HTTPS/WSS automatique via Cloudflare.

export class SessionRelay {
  constructor(state, env) {
    this.state = state;
    this.ar = null;
    this.vr = null;
    this.seed = null;
    this.difficulty = null;
    this.started = false;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const role = url.searchParams.get("role"); // "ar" ou "vr"

    if (role !== "ar" && role !== "vr") {
      return new Response("role invalide (attendu: ar | vr)", { status: 400 });
    }

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Cette route attend une connexion WebSocket", { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    server.accept();
    this.attachSocket(role, server);

    return new Response(null, { status: 101, webSocket: client });
  }

  attachSocket(role, ws) {
    this[role] = ws;
    console.log(`[relay] ${role} connecté`);

    // Si la partie a déjà démarré (l'autre joueur a déjà choisi une difficulté),
    // on renvoie immédiatement le même seed/difficulté à ce nouveau venu.
    if (this.started) {
      this.sendSeedTo(ws);
    }

    ws.addEventListener("message", (event) => {
      let parsed;
      try {
        parsed = JSON.parse(event.data);
      } catch (e) {
        console.warn(`[relay] Message JSON invalide ignoré (${role})`);
        return;
      }

      if (parsed.type === "start_game") {
        if (!this.started) {
          this.started = true;
          this.seed = Math.floor(Math.random() * 1_000_000);
          this.difficulty = parsed.difficulty || "normal";
          console.log(`[relay] Partie démarrée — seed=${this.seed}, difficulté=${this.difficulty}`);
        }
        this.sendSeedTo(this.ar);
        this.sendSeedTo(this.vr);
        return;
      }

      const peerRole = role === "ar" ? "vr" : "ar";
      const peer = this[peerRole];
      if (peer) {
        peer.send(JSON.stringify(parsed));
      }
    });

    ws.addEventListener("close", () => {
      console.log(`[relay] ${role} déconnecté`);
      if (this[role] === ws) this[role] = null;
    });
  }

  sendSeedTo(ws) {
    if (!ws) return;
    ws.send(JSON.stringify({
      type: "session_seed",
      payload: JSON.stringify({ seed: this.seed, difficulty: this.difficulty }),
    }));
  }
}
