/* Boucle principale : ordre fixe, pas de temps plafonné, un try/catch par
   système qui ne journalise qu'une fois. Une erreur dans les particules ne doit
   pas figer le match. */

export function createLoop(ctx) {
  const systems = [];      // { name, update }
  const failed = new Set();
  let raf = 0, last = 0, running = false;

  const loop = {
    add(name, update) { systems.push({ name, update }); return loop; },
    start() {
      if (running) return;
      running = true; last = performance.now();
      const tick = (t) => {
        raf = requestAnimationFrame(tick);
        const raw = Math.max(0, t - last);   // la première image peut porter une date antérieure au départ
        const dtMs = Math.min(50, raw);
        last = t;
        if (ctx.perf) { ctx.perf[ctx.frame % ctx.perf.length] = raw; }
        const dt = (ctx.params.shot ? 1 / 60 : dtMs / 1000);
        ctx.time += dt;
        ctx.quality.sample(Math.min(500, raw));
        for (let i = 0; i < systems.length; i++) {
          const s = systems[i];
          try { s.update(dt); }
          catch (e) {
            if (!failed.has(s.name)) {
              failed.add(s.name);
              console.error('[' + s.name + ']', e);
              ctx.bus.emit('system:error', { name: s.name, error: e });
            }
          }
        }
        ctx.frame++;
      };
      raf = requestAnimationFrame(tick);
    },
    stop() { running = false; cancelAnimationFrame(raf); }
  };
  return loop;
}

/* Panneau d'erreur fatale : sur téléphone il n'y a pas de console. */
export function installErrorPanel() {
  const show = (msg) => {
    let el = document.getElementById('fatal');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fatal';
      document.body.appendChild(el);
    }
    el.style.display = 'block';
    el.textContent = String(msg).slice(0, 600);
  };
  addEventListener('error', (e) => show('Erreur : ' + (e.message || e.error)));
  addEventListener('unhandledrejection', (e) => show('Promesse rejetée : ' + (e.reason && e.reason.message ? e.reason.message : e.reason)));
  return show;
}
