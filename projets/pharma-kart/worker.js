// Cloudflare Worker + Durable Object : relais WebSocket pour le jeu de kart.
// Deploie avec wrangler. Voir wrangler.toml plus bas.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Route /ws/<room> -> Durable Object de la salle
    if (url.pathname.startsWith("/ws/")) {
      const room = url.pathname.split("/")[2] || "default";
      const id = env.ROOM.idFromName(room);
      const stub = env.ROOM.get(id);
      return stub.fetch(request);
    }

    // Genere un id de salle aleatoire (appele par l'ecran PC)
    if (url.pathname === "/new") {
      const room = Math.random().toString(36).slice(2, 8).toUpperCase();
      return new Response(JSON.stringify({ room }), {
        headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
      });
    }

    return new Response("Kart relay OK", { status: 200 });
  },
};

export class Room {
  constructor(state) {
    this.state = state;
    this.screen = null;              // WebSocket de l'ecran PC
    this.players = new Map();        // slot(0-3) -> WebSocket telephone
    this.cles = new Map();           // slot(0-3) -> cle du telephone, pour lui rendre sa place apres une coupure
  }

  async fetch(request) {
    const url = new URL(request.url);
    const role = url.searchParams.get("role"); // "screen" | "phone"
    const slot = parseInt(url.searchParams.get("slot") || "-1", 10);

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    if (role === "screen") {
      this.screen = server;
      server.addEventListener("message", (e) => {
        // messages ciblés {to:slot,...} -> un seul téléphone ; sinon broadcast
        try {
          const d = JSON.parse(e.data);
          if (typeof d.to === "number") {
            const ph = this.players.get(d.to);
            if (ph && ph.readyState === 1) ph.send(e.data);
            return;
          }
        } catch { /* ignore */ }
        this.broadcastToPhones(e.data);
      });
      server.addEventListener("close", () => { if (this.screen === server) this.screen = null; try { server.close(); } catch { /* deja ferme */ } });
    } else {
      // telephone : trouve un slot libre si non fourni
      let s = slot;
      const cle = url.searchParams.get("cle") || "";
      if (cle) for (const [i, c] of this.cles) if (c === cle && this.players.has(i)) {   // meme telephone, ancienne connexion morte
        const vieux = this.players.get(i); this.players.delete(i); s = i;
        try { vieux.close(); } catch { /* deja ferme */ }
      }
      if (s < 0 || s > 3 || this.players.has(s)) {
        s = -1;
        for (let i = 0; i < 4; i++) if (!this.players.has(i)) { s = i; break; }
      }
      if (s < 0) { server.send(JSON.stringify({ t: "full" })); server.close(); return new Response(null,{status:101,webSocket:client}); }

      this.players.set(s, server); this.cles.set(s, cle);
      server.send(JSON.stringify({ t: "slot", slot: s }));
      if (this.screen) this.screen.send(JSON.stringify({ t: "join", slot: s }));

      server.addEventListener("message", (e) => {
        // relaye les donnees de controle vers l'ecran, en taguant le slot
        if (this.screen && this.screen.readyState === 1) {
          try {
            if (this.players.get(s) !== server) return;
            const d = JSON.parse(e.data);
            d.slot = s;
            this.screen.send(JSON.stringify(d));
          } catch { /* ignore */ }
        }
      });
      server.addEventListener("close", () => {
        try { server.close(); } catch { /* deja ferme */ }
        if (this.players.get(s) !== server) return;      // place deja reprise
        this.players.delete(s);
        if (this.screen && this.screen.readyState === 1)
          this.screen.send(JSON.stringify({ t: "leave", slot: s }));
      });
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  broadcastToPhones(data) {
    for (const ws of this.players.values())
      if (ws.readyState === 1) ws.send(data);
  }
}
