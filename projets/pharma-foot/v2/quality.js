/* Budget d'images tenu automatiquement (méthode §4).
   Écrit AVANT tout effet : chaque effet ajouté ensuite doit passer sous ce budget. */

export const TIERS = {
  low:    { scale: 0.70, msaa: 0, shadow: 1024, tex: 512,  ao: false, bloom: true,  pcss: 0,  crowd: 600,  trail: 10, fx: 40, aniso: 2 },
  medium: { scale: 0.85, msaa: 2, shadow: 2048, tex: 1024, ao: true,  bloom: true,  pcss: 10, crowd: 1100, trail: 14, fx: 64, aniso: 4 },
  high:   { scale: 1.00, msaa: 4, shadow: 4096, tex: 1024, ao: true,  bloom: true,  pcss: 16, crowd: 1600, trail: 18, fx: 96, aniso: 8 },
  ultra:  { scale: 1.00, msaa: 4, shadow: 4096, tex: 2048, ao: true,  bloom: true,  pcss: 16, crowd: 2200, trail: 22, fx: 128, aniso: 16 }
};
const ORDER = ['low', 'medium', 'high', 'ultra'];

/* Détection du processeur graphique : on lit UNMASKED_RENDERER_WEBGL. */
export function detectTier() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const mobile = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(ua);
  if (mobile) return 'low';
  let r = '';
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (gl) {
      const d = gl.getExtension('WEBGL_debug_renderer_info');
      r = d ? String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
      const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    }
  } catch (e) { /* pas de contexte : on reste prudent */ }
  const low = /SwiftShader|llvmpipe|Software|Mali|Adreno|PowerVR|Apple GPU/i.test(r);
  const weakIntel = /Intel/i.test(r) && !/Arc/i.test(r);
  if (low || weakIntel) return 'medium';
  return 'high';
}

export function createQuality(params, settings) {
  const name = params.quality || settings.quality || detectTier();
  const q = {
    name: TIERS[name] ? name : 'high',
    get t() { return TIERS[this.name]; },
    scale: 0,
    // mesures
    ms: 16.7, fps: 60, drawCalls: 0, tris: 0,
    // interne
    _acc: 0, _n: 0, _boot: 0, _cooldown: 0, _wait: 6, _floorHits: 0,
    changed: true,
    auto: params.dynres && !params.shot
  };
  q.scale = q.t.scale;
  if (params.quality) q.forced = true;

  /* Résolution dynamique : fenêtre d'environ 45 images, 3,5 s de stabilisation. */
  q.sample = function (dtMs) {
    this.ms += (dtMs - this.ms) * 0.08;
    this.fps = 1000 / Math.max(1, this.ms);
    if (!this.auto) return false;
    this._boot += dtMs;
    if (this._boot < 3500) return false;
    this._acc += dtMs; this._n++;
    if (this._cooldown > 0) this._cooldown -= dtMs / 1000;
    if (this._n < 45) return false;
    const avg = this._acc / this._n;
    this._acc = 0; this._n = 0;
    let changed = false;
    if (avg > 21.5) {
      const step = avg > 30 ? 0.2 : 0.1;
      const next = Math.max(0.6, +(this.scale - step).toFixed(2));
      if (next !== this.scale) { this.scale = next; changed = true; }
      // le délai de remontée double à chaque baisse, sinon l'échelle oscille
      this._wait = Math.min(60, this._wait * 2);
      this._cooldown = this._wait;
      if (this.scale <= 0.6 && avg > 26) {
        this._floorHits++;
        if (this._floorHits >= 2) {
          const i = ORDER.indexOf(this.name);
          if (i > 0) { this.name = ORDER[i - 1]; this.scale = this.t.scale; this._floorHits = 0; changed = true; this.tierChanged = true; }
        }
      }
    } else if (avg < 17.4 && this._cooldown <= 0) {
      const next = Math.min(this.t.scale, +(this.scale + 0.1).toFixed(2));
      if (next !== this.scale) { this.scale = next; changed = true; }
    }
    if (changed) this.changed = true;
    return changed;
  };

  q.set = function (n) {
    if (!TIERS[n]) return;
    this.name = n; this.scale = this.t.scale;
    this._floorHits = 0; this._wait = 6; this._cooldown = 0;
    this.changed = true; this.tierChanged = true;
  };
  return q;
}
