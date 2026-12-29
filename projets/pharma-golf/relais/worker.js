// PHARMA-GOLF — relais entre l'écran du jeu et les téléphones.
// Une salle = un écran + jusqu'à 4 téléphones. Le relais ne garde ni nom ni score : il fait passer les messages.
//   GET  /nouvelle                                  → {"salle":"KXPM","cle":"…"}
//   WS   /ws/KXPM?role=ecran&cle=…                  l'écran qui a créé la salle
//   WS   /ws/KXPM?role=tel&id=…                     un téléphone ; id = clé du téléphone, pour retrouver sa place après une coupure
import { DurableObject } from "cloudflare:workers";

// ---- réglages
const PLACES = 4;                                   // joueurs par salle
const LETTRES = "ABCDEFGHJKLMNPQRSTUVWXYZ";         // sans I ni O, faciles à confondre avec 1 et 0
const TAILLE_MAX = 4096;                            // taille maximale d'un message (caractères)
const ORIGINES = [];                                // adresses de page autorisées, ex. ["https://pharma-golf.pages.dev"]. Vide = toutes

const CORS = { "access-control-allow-origin": "*", "cache-control": "no-store" };
const hasard = (n, L) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (v) => L[v % L.length]).join("");

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === "/nouvelle") {
      const salle = hasard(4, LETTRES), cle = hasard(20, LETTRES + "23456789");
      await env.SALLES.getByName(salle).reserver(cle);
      return Response.json({ salle, cle }, { headers: CORS });
    }
    const m = u.pathname.match(/^\/ws\/([A-Z]{4})$/);
    if (m) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("WebSocket attendu", { status: 426, headers: CORS });
      if (ORIGINES.length && !ORIGINES.includes(req.headers.get("Origin"))) return new Response("Origine refusée", { status: 403 });
      return env.SALLES.getByName(m[1]).fetch(req);
    }
    return new Response("Relais Pharma-Golf : en marche.", { headers: { ...CORS, "content-type": "text/plain; charset=utf-8" } });
  },
};

export class Salle extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));     // entretien de la connexion, sans réveiller la salle
  }
  // la dernière page qui a tiré ce code devient l'écran de la salle ; une salle encore ouverte n'est jamais reprise
  async reserver(cle) {
    if (this.ecran()) return;
    await this.ctx.storage.deleteAll();
    await this.ctx.storage.put("cle", cle);
    await this.ctx.storage.setAlarm(Date.now() + 12 * 3600 * 1000);
  }
  async alarm() {                                   // ménage : une salle vide est oubliée au bout de 12 h
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(Date.now() + 3600 * 1000);
    else await this.ctx.storage.deleteAll();
  }
  ecran() { return this.ctx.getWebSockets("ecran").find((w) => w.readyState === 1); }
  tel(place) { return this.ctx.getWebSockets("tel").find((w) => w.readyState === 1 && w.deserializeAttachment()?.place === place); }
  envoyer(ws, o) { try { ws && ws.send(typeof o === "string" ? o : JSON.stringify(o)); } catch {} }
  tous(o) { const s = JSON.stringify(o); for (const w of this.ctx.getWebSockets("tel")) this.envoyer(w, s); }

  async fetch(req) {
    const q = new URL(req.url).searchParams, role = q.get("role") === "ecran" ? "ecran" : "tel";
    const [client, ws] = Object.values(new WebSocketPair());
    const refuser = (raison) => { ws.accept(); ws.send(JSON.stringify({ t: "refus", raison })); ws.close(4000, raison); return new Response(null, { status: 101, webSocket: client }); };
    const cle = await this.ctx.storage.get("cle");
    if (role === "ecran") {
      if (!cle || cle !== q.get("cle")) return refuser("inconnue");
      for (const w of this.ctx.getWebSockets("ecran")) { try { w.close(4001, "remplacé"); } catch {} }
      this.ctx.acceptWebSocket(ws, ["ecran"]);
      ws.serializeAttachment({ role });
      this.tous({ t: "ecran", v: 1 });
      const la = this.ctx.getWebSockets("tel").filter((w) => w.readyState === 1).map((w) => w.deserializeAttachment()?.place);
      this.envoyer(ws, { t: "salle", places: la });
    } else {
      if (!cle) return refuser("inconnue");
      const id = (q.get("id") || "").slice(0, 32) || hasard(12, LETTRES);
      // place déjà donnée à ce téléphone, sinon une place jamais donnée, sinon une place dont le téléphone est parti
      const ids = (await this.ctx.storage.get("ids")) || Array(PLACES).fill(null);
      let place = ids.indexOf(id);
      if (place < 0) place = ids.indexOf(null);
      if (place < 0) place = ids.findIndex((_, i) => !this.tel(i));
      if (place < 0) return refuser("pleine");
      const nouveau = ids[place] !== id;
      ids[place] = id;
      await this.ctx.storage.put("ids", ids);
      const ancien = this.tel(place);
      if (ancien) { ancien.serializeAttachment({ role, place: -1 }); try { ancien.close(4001, "remplacé"); } catch {} }
      this.ctx.acceptWebSocket(ws, ["tel"]);
      ws.serializeAttachment({ role, place });
      this.envoyer(ws, { t: "place", place, ecran: this.ecran() ? 1 : 0 });
      this.envoyer(this.ecran(), { t: "arrive", de: place, nouveau: nouveau ? 1 : 0 });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > TAILLE_MAX) return;
    const a = ws.deserializeAttachment() || {};
    let d; try { d = JSON.parse(msg); } catch { return; }
    if (!d || typeof d !== "object" || Array.isArray(d)) return;
    if (a.role === "ecran") {                       // écran → un téléphone ({"a":2,…}) ou tous
      if (Number.isInteger(d.a)) this.envoyer(this.tel(d.a), msg); else this.tous(d);
    } else if (a.place >= 0) {                      // téléphone → écran, avec sa place (qu'il ne peut pas choisir)
      d.de = a.place;
      if (d.t === "quitte") { ws.close(1000, "au revoir"); return; }
      this.envoyer(this.ecran(), d);
    }
  }
  webSocketClose(ws, code) {
    const a = ws.deserializeAttachment() || {};
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, "fin"); } catch {}
    if (a.role === "ecran") { if (!this.ecran()) this.tous({ t: "ecran", v: 0 }); }
    else if (a.place >= 0) this.envoyer(this.ecran(), { t: "parti", de: a.place });
  }
  webSocketError(ws) { this.webSocketClose(ws, 1011); }
}
