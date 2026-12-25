/* Réglages : tout ce qui se modifie sans toucher au code du moteur. */
const Q = new URLSearchParams(location.search);
export const url = (n, d) => (Q.has(n) ? Q.get(n) : d);
export const actif = n => Q.get(n) !== '0';      // ?ao=0, ?bloom=0… coupe un effet

/* NIVEAUX DE QUALITÉ
   echelle  : finesse de l'image (1 = native)       msaa    : lissage des arêtes (0, 2, 4)
   ombres   : taille d'une cascade d'ombre en pixels herbes  : brins autour de la caméra
   rouges   : frondes d'herbe rouge                 arbres  : part des arbres plantés (0 à 1)
   ao       : échantillons d'occlusion (0 = coupé)  dpr     : densité d'écran maximale */
export const NIVEAUX = {
  low:    { nom: 'Bas',    echelle: .7,  msaa: 0, ombres: 1024, herbes: 3600,  rouges: 2500,  arbres: .5,  ao: 0,  dpr: 1,   particules: 900,  porteeOmbres: 2.6 },
  medium: { nom: 'Moyen',  echelle: .85, msaa: 2, ombres: 2048, herbes: 10000, rouges: 6400,  arbres: .8,  ao: 6,  dpr: 1.5, particules: 1600, porteeOmbres: 3.2 },
  high:   { nom: 'Élevé',  echelle: 1,   msaa: 4, ombres: 2048, herbes: 22500, rouges: 12100, arbres: 1,   ao: 10, dpr: 1.75, particules: 2400, porteeOmbres: 3.8 },
  ultra:  { nom: 'Ultra',  echelle: 1,   msaa: 4, ombres: 4096, herbes: 40000, rouges: 22500, arbres: 1,   ao: 16, dpr: 2,   particules: 3200, porteeOmbres: 4.4 }
};
export const ORDRE = ['low', 'medium', 'high', 'ultra'];

const DEFAUT = { qualite: 'auto', effets: .8, musique: .5, tremblement: 1, vitesseCamera: 1, difficulte: 'normal', aide: true };
const CLE = 'herbe-rouge-reglages';
export const reglages = Object.assign({}, DEFAUT);
try {
  const lu = JSON.parse(localStorage.getItem(CLE) || '{}');
  for (const k in DEFAUT) if (typeof lu[k] === typeof DEFAUT[k]) reglages[k] = lu[k];
  if (reglages.qualite !== 'auto' && !NIVEAUX[reglages.qualite]) reglages.qualite = 'auto';
  for (const k of ['effets', 'musique', 'tremblement']) reglages[k] = Math.min(1, Math.max(0, reglages[k]));
} catch (e) { /* stockage indisponible : valeurs d'origine */ }
export function garder() { try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch (e) { /* idem */ } }

export function choisirNiveau(gl) {
  const force = url('q', null);
  if (force && NIVEAUX[force]) return force;
  if (reglages.qualite !== 'auto') return reglages.qualite;
  const mobile = matchMedia('(pointer:coarse)').matches;
  let gpu = '';
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).toLowerCase(); } catch (e) { /* inconnu */ }
  if (/swiftshader|llvmpipe|software|basic render/.test(gpu)) return 'low';
  if (mobile) return /adreno \(tm\) (7[3-9]|8)|apple gpu/.test(gpu) ? 'medium' : 'low';
  if (/rtx|radeon rx|arc\(tm\) a|apple m\d/.test(gpu)) return 'high';
  return 'medium';
}
