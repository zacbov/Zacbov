/* Mini-jeux des gestes du pharmacien : cadre commun (panneau, étapes, messages, erreurs, bilan) et outils SVG / souris.
   Chaque jeu : export async function jouer(hote, options) → { ok, erreurs, geste, msg, ... } ou null (fermé).
   Aucune dépendance : utilisable dans le patient 3D (chat) comme dans le labo (page « Gestes »). */

export const NS = 'http://www.w3.org/2000/svg';
export const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const fr = (x, d = 1) => Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

const CSS = `
.jg{position:absolute;inset:0;z-index:9;background:#f6f1e6;display:flex;flex-direction:column;font:14px/1.42 system-ui,sans-serif;color:#1d1b18;pointer-events:auto}
.jg header{background:#1d1b18;color:#f6f1e6;padding:.45rem .75rem;display:flex;align-items:baseline;gap:.6rem}
.jg header b{font-family:Georgia,'Fraunces',serif;font-size:1.08rem;font-weight:600}.jg header span{font:11px ui-monospace,Menlo,monospace;opacity:.75}
.jg header button{margin-left:auto;background:none;border:1px solid #f6f1e666;color:#f6f1e6;border-radius:3px;padding:.15rem .55rem;cursor:pointer}
.jg .cr{flex:1;display:flex;min-height:0}
.jg .sc{flex:1.25;position:relative;min-width:0;background:linear-gradient(#fbf8f1,#efe7d6)}
.jg .sc svg,.jg .sc canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none;display:block}
.jg .cote{flex:1;max-width:420px;border-left:2px solid #1d1b18;display:flex;flex-direction:column;min-height:0;background:#fffdf8}
.jg .et{list-style:none;margin:0;padding:.5rem .7rem;border-bottom:1px solid #1d1b1822;font-size:12.5px;counter-reset:e}
.jg .et li{counter-increment:e;padding:.08rem 0;color:#8a7f70}.jg .et li::before{content:counter(e) '. ';font:11px ui-monospace,monospace}
.jg .et li.cur{color:#1d1b18;font-weight:600}.jg .et li.fait{color:#2f6f5e}.jg .et li.fait::before{content:'✓ '}
.jg .co{flex:1;overflow:auto;padding:.55rem .7rem;display:flex;flex-direction:column;gap:.45rem}
.jg h3{margin:0;font-family:Georgia,'Fraunces',serif;font-size:1.02rem;font-weight:600}
.jg p{margin:0}.jg .msg{font-size:13px;padding:.35rem .5rem;border-radius:3px;border-left:3px solid #2f5f9e;background:#f1f5fb}
.jg .msg.ok{border-color:#2f6f5e;background:#e3f1ea;color:#23574a}.jg .msg.ko{border-color:#b03a2e;background:#fbe5df;color:#7d241a}.jg .msg.info{border-color:#d98e2b;background:#fff3dc;color:#6b4a12}
.jg .ch{display:flex;flex-direction:column;gap:.28rem}.jg .ch button,.jg .bt button{text-align:left;border:1.5px solid #1d1b18;background:#fffdf8;border-radius:4px;padding:.36rem .55rem;cursor:pointer;font:inherit;font-size:13px}
.jg .ch button:hover{background:#fbefd9}.jg .ch button.ok{background:#e3f1ea;border-color:#2f6f5e}.jg .ch button.ko{background:#fbe5df;border-color:#b03a2e}.jg .ch button:disabled{opacity:.5;cursor:default}
.jg .bt{display:flex;flex-wrap:wrap;gap:.3rem}.jg .bt button.pr{background:#2f6f5e;color:#fff;border-color:#2f6f5e}.jg .bt button:disabled{opacity:.4}
.jg .mono{font:12px/1.5 ui-monospace,Menlo,monospace}.jg .fiche{font:12px/1.5 ui-monospace,Menlo,monospace;background:#1d1b18;color:#e7f1ea;padding:.4rem .55rem;border-radius:4px;white-space:pre-wrap}
.jg .bil{border:1.5px solid #1d1b18;border-radius:4px;padding:.45rem .55rem;font-size:13px}.jg .bil.ok{border-color:#2f6f5e;background:#e3f1ea}.jg .bil ul{margin:.3rem 0 0;padding-left:1.1rem}
.jg .src{font:11px/1.45 ui-monospace,monospace;color:#7a6f60}
.jg input[type=text]{font:500 14px ui-monospace,monospace;width:6.5rem;padding:.25rem .35rem;border:1.5px solid #1d1b18;border-radius:3px}
.jg .hud{position:absolute;left:.5rem;top:.5rem;background:#1d1b18e0;color:#e8f3ec;font:12px/1.45 ui-monospace,Menlo,monospace;padding:.3rem .5rem;border-radius:4px;pointer-events:none;white-space:pre}
.jg .cap{position:absolute;left:50%;bottom:.6rem;transform:translateX(-50%);background:#1d1b18e6;color:#fff;padding:.3rem .65rem;border-radius:4px;font-size:13px;max-width:92%;text-align:center;pointer-events:none}
.jg .cap:empty{display:none}
@media (max-width:760px){.jg .cr{flex-direction:column}.jg .cote{max-width:none;border-left:0;border-top:2px solid #1d1b18;flex:1.1}.jg .sc{flex:1}}
`;

export function cadre(hote, { titre, sous = '', etapes = [], vb = '0 0 400 300', sources = [], troisD = false }) {
  return new Promise((pret) => {
    const box = document.createElement('div'); box.className = 'jg';
    box.innerHTML = `<style>${CSS}</style><header><b>${titre}</b><span>${sous}</span><button type="button">Fermer</button></header>
      <div class="cr"><div class="sc">${troisD ? '' : `<svg viewBox="${vb}" xmlns="${NS}"></svg>`}<div class="hud" hidden></div><div class="cap"></div></div>
      <div class="cote"><ol class="et">${etapes.map((t) => `<li>${t}</li>`).join('')}</ol><div class="co"></div></div></div>`;
    hote.appendChild(box);
    const svg = box.querySelector('.sc svg'), sc = box.querySelector('.sc'), co = box.querySelector('.co'), lis = [...box.querySelectorAll('.et li')], hud = box.querySelector('.hud'), cap = box.querySelector('.cap');
    let fin = null; const res = new Promise((r) => (fin = r));
    const J = { box, svg, sc, co, erreurs: [], faits: [], fini: false, res };
    J.etape = (i) => { lis.forEach((l, k) => l.classList.toggle('cur', k === i)); J.cur = i; };
    J.ok = (i) => { if (lis[i]) { lis[i].classList.add('fait'); lis[i].classList.remove('cur'); } };
    J.vider = (titre2, html = '') => { co.innerHTML = (titre2 ? `<h3>${titre2}</h3>` : '') + html; co.scrollTop = 0; };
    J.ajout = (html) => { co.insertAdjacentHTML('beforeend', html); co.scrollTop = co.scrollHeight; return co.lastElementChild; };
    J.dire = (t, cls = '') => { let m = co.querySelector('.msg.dern'); if (!m) { m = document.createElement('p'); co.appendChild(m); } m.className = 'msg dern ' + cls; m.innerHTML = t; co.scrollTop = co.scrollHeight; };
    J.faute = (t, cle) => { if (cle && J.erreurs.some((e) => e.cle === cle)) return false; J.erreurs.push({ t, cle }); J.dire('⚠ ' + t, 'ko'); return true; };
    J.fait = (t) => J.faits.push(t);
    J.hud = (t) => { hud.hidden = !t; hud.textContent = t || ''; };
    J.cap = (t) => { cap.textContent = t || ''; };
    /* choix : boutons ; renvoie l'option choisie ; `bon` = clé correcte, les autres affichent leur explication et restent cliquables */
    J.choix = (opts, { bon = null, unique = false } = {}) => new Promise((r) => {
      const d = document.createElement('div'); d.className = 'ch'; co.appendChild(d); co.scrollTop = co.scrollHeight;
      for (const op of opts) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = op.t; d.appendChild(b);
        b.onclick = () => { if (bon == null || unique) { [...d.children].forEach((x) => (x.disabled = true)); b.classList.add(bon == null || op.k === bon ? 'ok' : 'ko'); if (bon != null && op.k !== bon && op.pourquoi) J.faute(op.pourquoi, op.cle || op.k); r(op); return; }
          if (op.k === bon) { b.classList.add('ok'); [...d.children].forEach((x) => (x.disabled = true)); r(op); } else { b.classList.add('ko'); b.disabled = true; if (op.pourquoi) J.faute(op.pourquoi, op.cle || op.k); } }; }
    });
    J.boutons = (liste) => { const d = document.createElement('div'); d.className = 'bt'; co.appendChild(d); const B = {}; for (const [k, t, pr] of liste) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (pr) b.className = 'pr'; d.appendChild(b); B[k] = b; } co.scrollTop = co.scrollHeight; return B; };
    J.clic = (b) => new Promise((r) => { b.onclick = () => r(); });
    J.saisie = (label, unite = '') => new Promise((r) => { const p = J.ajout(`<label class="mono">${label} <input type="text" inputmode="decimal"> ${unite} <button type="button">Valider</button></label>`); const i = p.querySelector('input'); i.focus();
      const go = () => { const x = parseFloat(i.value.replace(',', '.')); if (isFinite(x)) { p.querySelector('button').disabled = true; i.disabled = true; r(x); } }; p.querySelector('button').onclick = go; i.onkeydown = (e) => { if (e.key === 'Enter') go(); }; });
    if (window.__AUTO) {   /* mode d'essai : la bonne réponse (ou la première) est choisie seule */
      const choix0 = J.choix; J.choix = (opts, o = {}) => { const pr = choix0(opts, o); const d = co.lastElementChild; setTimeout(() => { const i = o.bon != null ? opts.findIndex((x) => x.k === o.bon) : 0; d && d.children[Math.max(0, i)] && d.children[Math.max(0, i)].click(); }, window.__AUTO_PAUSE ?? 900); return pr; };
      const clic0 = J.clic; J.clic = (b) => { const pr = clic0(b); setTimeout(() => b.onclick && b.onclick(), window.__AUTO_PAUSE ?? 900); return pr; };
    }
    J.bilan = async (resume, { extra = '', geste = '' } = {}) => {
      J.fini = true; lis.forEach((l) => l.classList.remove('cur'));
      const ok = J.erreurs.length === 0;
      J.vider('Bilan', `<div class="bil ${ok ? 'ok' : ''}"><b>${ok ? 'Sans erreur' : J.erreurs.length + ' erreur' + (J.erreurs.length > 1 ? 's' : '')}</b> — ${resume}${ok ? '' : '<ul>' + J.erreurs.map((e) => `<li>${e.t}</li>`).join('') + '</ul>'}</div>${extra}
        ${sources.length ? `<p class="src">Sources : ${sources.join(' ; ')}.</p>` : ''}`);
      const B = J.boutons([['re', 'Recommencer'], ['fin', 'Terminer', true]]);
      B.fin.onclick = () => J.fermer({ ok, erreurs: J.erreurs.map((e) => e.t), geste: geste + (J.erreurs.length ? ' — erreurs : ' + J.erreurs.map((e) => e.t).join(' ') : ''), msg: ok ? 'Geste réalisé sans erreur.' : J.erreurs.length + ' erreur(s) : voir le bilan.' });
      B.re.onclick = () => J.fermer({ recommencer: true });
      return J.res;
    };
    J.fermer = (r) => { if (J.ferme) return; J.ferme = true; box.remove(); fin(r); if (QUITTER) QUITTER(r); };   /* prévient lancer() : un jeu fermé en cours de route rend la main au menu */
    box.querySelector('header button').onclick = () => J.fermer(null);
    pret(J);
  });
}

/* ---------- SVG ---------- */
export function el(tag, at = {}, parent = null) { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; }
export function g(parent, at = {}) { return el('g', at, parent); }
export function txt(parent, x, y, t, at = {}) { const e = el('text', { x, y, 'font-family': 'ui-monospace,Menlo,monospace', 'font-size': 11, fill: '#1d1b18', ...at }, parent); e.textContent = t; return e; }
/* point de la souris en coordonnées SVG */
export function pt(svg, e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
/* glisser sur un élément : f(début) → { move(p, e), up(p, e) } ; p en coordonnées SVG */
export function glisser(svg, cible, f) {
  cible.style.cursor = 'grab';
  cible.addEventListener('pointerdown', (e) => {
    const h = f(pt(svg, e), e); if (!h) return; e.preventDefault(); cible.setPointerCapture(e.pointerId); cible.style.cursor = 'grabbing';
    const mv = (ev) => { if (h.move && !h.stop) h.move(pt(svg, ev), ev); };
    const up = (ev) => { cible.removeEventListener('pointermove', mv); cible.removeEventListener('pointerup', up); cible.removeEventListener('pointercancel', up); cible.style.cursor = 'grab'; h.up && h.up(pt(svg, ev), ev); };
    cible.addEventListener('pointermove', mv); cible.addEventListener('pointerup', up); cible.addEventListener('pointercancel', up);
  });
}
/* maintenir appuyé : renvoie la durée (ms) au relâchement ; tick(ms) pendant l'appui */
export function maintenir(cible, tick) {
  return new Promise((r) => {
    const down = (e) => { e.preventDefault(); const t0 = performance.now(); let on = true; cible.setPointerCapture && cible.setPointerCapture(e.pointerId);
      const f = () => { if (!on) return; tick && tick(performance.now() - t0); requestAnimationFrame(f); }; f();
      const up = () => { on = false; cible.removeEventListener('pointerup', up); cible.removeEventListener('pointercancel', up); cible.removeEventListener('pointerdown', down); r(performance.now() - t0); };
      cible.addEventListener('pointerup', up); cible.addEventListener('pointercancel', up); };
    cible.addEventListener('pointerdown', down);
  });
}
/* mouvement de va-et-vient : compte les inversions de sens le long d'un axe ('x' ou 'y'), amplitude mini */
export function secouer(svg, cible, { axe = 'x', amp = 18, n = 10, onPas } = {}) {
  return new Promise((r) => {
    let c = 0, dir = 0, ext = null, fini = false;
    glisser(svg, cible, (p0) => { if (fini) return null; ext = p0[axe]; return { move: (p) => { if (fini) return; const v = p[axe]; const d = Math.sign(v - ext);
      if (dir === 0 && Math.abs(v - ext) > amp) { dir = d; ext = v; return; }
      if (d === dir) ext = v; else if (Math.abs(v - ext) > amp) { dir = -dir; ext = v; c++; onPas && onPas(c, p); if (c >= n) { fini = true; r(c); } } } }; });
  });
}
/* tours : compte les tours autour d'un centre (angle cumulé) */
export function tourner(svg, cible, centre, { n = 1, onTour, onAngle } = {}) {
  return new Promise((r) => {
    let cum = 0, a0 = null, fait = 0, fini = false;
    glisser(svg, cible, (p) => { if (fini) return null; a0 = Math.atan2(p.y - centre.y, p.x - centre.x); return { move: (q) => { if (fini) return; const a = Math.atan2(q.y - centre.y, q.x - centre.x); let d = a - a0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; a0 = a; cum += d; onAngle && onAngle(cum, q);
      const t = Math.floor(Math.abs(cum) / (2 * Math.PI)); if (t > fait) { fait = t; onTour && onTour(t); if (t >= n) { fini = true; r(t); } } } }; });
  });
}

/* lancer un jeu (module chargé à la demande), en boucle tant qu'on demande « Recommencer » */
let QUITTER = null;
export const JEUX = {
  insuline: { titre: "Stylo d'insuline", fichier: 'insuline.js' }, adrenaline: { titre: "Stylo d'adrénaline", fichier: 'adrenaline.js' },
  inhalateur: { titre: 'Aérosol doseur', fichier: 'inhalateur.js' }, tension: { titre: 'Mesure de la tension', fichier: 'tension.js' },
  trod: { titre: 'TROD angine', fichier: 'trod.js' }, reconstitution: { titre: 'Antibiotique buvable à reconstituer', fichier: 'reconstitution.js' },
  seringue: { titre: "Double contrôle d'une seringue", fichier: 'seringue.js' },
  dae: { titre: 'Arrêt cardiaque : défibrillateur (DAE)', fichier: 'dae.js' },
  otoscope: { titre: 'Examen otoscopique', fichier: 'otoscope.js' },
  oxygene: { titre: 'Oxygène : lunettes nasales', fichier: 'oxygene.js' },
  glycemie: { titre: 'Glycémie capillaire', fichier: 'glycemie.js' },
  oxymetre: { titre: 'Oxymétrie de pouls', fichier: 'oxymetre.js' },
  chambre: { titre: "Chambre d'inhalation", fichier: 'chambre.js' },
  efr_cvf: { titre: 'Spirométrie — CVF', fichier: 'efr.js', o: { mode: 'cvf' } },
  efr_dep: { titre: 'Débit de pointe — 3 appareils', fichier: 'efr.js', o: { mode: 'dep' } },
  efr_cv: { titre: 'Spirométrie — CV lente', fichier: 'efr.js', o: { mode: 'cv' } },
};
export async function lancer(cle, hote, o = {}) {
  const M = await import('./' + JEUX[cle].fichier);
  for (;;) {
    const ferme = new Promise((ok) => { QUITTER = ok; });
    const r = await Promise.race([M.jouer(hote, { ...(JEUX[cle].o || {}), ...o }).catch((e) => { console.error(e); return null; }), ferme]); QUITTER = null;
    hote.querySelectorAll('.jg').forEach((x) => x.remove());   /* rien ne reste à l'écran (page blanche) */
    if (!r || !r.recommencer) return r;
  }
}
