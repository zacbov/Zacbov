var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/session.js
var TAILLE_MAX = 4e3;
var DUREE_SALLE = 6 * 36e5;
var HISTORIQUE = /* @__PURE__ */ new Set(["constat", "deduction", "reponse", "fin"]);
var SessionRelay = class {
  static {
    __name(this, "SessionRelay");
  }
  constructor(state) {
    this.state = state;
    this.archiviste = null;
    this.inspecteur = null;
    this.partie = null;
    this.pret = state?.storage ? state.blockConcurrencyWhile(async () => {
      const p = await state.storage.get("partie");
      this.partie = p && Date.now() - p.date < DUREE_SALLE ? p : null;
    }) : Promise.resolve();
  }
  async fetch(request) {
    await this.pret;
    const role = new URL(request.url).searchParams.get("role");
    if (role !== "archiviste" && role !== "inspecteur") return new Response("role invalide (attendu : archiviste | inspecteur)", { status: 400 });
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Cette route attend une connexion WebSocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    this.attacher(role, server);
    return new Response(null, { status: 101, webSocket: client });
  }
  envoyer(role, message) {
    try {
      this[role]?.send(JSON.stringify(message));
    } catch {
      this[role] = null;
    }
  }
  sauver() {
    this.state?.storage?.put("partie", this.partie);
  }
  graine() {
    return { type: "session_seed", payload: JSON.stringify({ affaire: this.partie.affaire, difficulty: this.partie.difficulty }) };
  }
  attacher(role, ws) {
    const autre = role === "archiviste" ? "inspecteur" : "archiviste", ancien = this[role];
    this[role] = ws;
    if (ancien && ancien !== ws) try {
      ancien.close(4001, "remplac\xE9");
    } catch {
    }
    this.envoyer(autre, { type: "peer", present: true });
    this.envoyer(role, { type: "peer", present: !!this[autre] });
    if (this.partie) {
      this.envoyer(role, this.graine());
      for (const e of this.partie.journal) this.envoyer(role, { ...e.message, rejoue: true, de: e.de });
    }
    ws.addEventListener("message", ({ data }) => {
      if (typeof data !== "string" || data.length > TAILLE_MAX) return;
      let m;
      try {
        m = JSON.parse(data);
      } catch {
        return;
      }
      if (!m || typeof m.type !== "string") return;
      if (m.type === "ping") return this.envoyer(role, { type: "pong" });
      if (m.type === "start_game") {
        if (!this.partie || m.nouvelle === true) {
          this.partie = { affaire: String(m.affaire || "girard").slice(0, 32), difficulty: String(m.difficulty || "normal").slice(0, 20), date: Date.now(), journal: [] };
          this.sauver();
        }
        this.envoyer("archiviste", this.graine());
        this.envoyer("inspecteur", this.graine());
        return;
      }
      if (HISTORIQUE.has(m.type) && this.partie && this.partie.journal.length < 40) {
        this.partie.journal.push({ de: role, message: m });
        this.sauver();
      }
      this.envoyer(autre, m);
    });
    const partir = /* @__PURE__ */ __name(() => {
      if (this[role] === ws) {
        this[role] = null;
        this.envoyer(autre, { type: "peer", present: false });
      }
    }, "partir");
    ws.addEventListener("close", partir);
    ws.addEventListener("error", partir);
  }
};

// src/index.js
var src_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.headers.get("Upgrade") !== "websocket") return Response.redirect(`${url.origin}/accueil.html`, 302);
    const code = url.searchParams.get("session") || "";
    if (!/^[A-Z0-9_]{4,20}$/i.test(code)) return new Response("code de salle invalide", { status: 400 });
    return env.SESSION_RELAY.get(env.SESSION_RELAY.idFromName(code)).fetch(request);
  }
};

// ../.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-EVNO3G/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-EVNO3G/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  SessionRelay,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
