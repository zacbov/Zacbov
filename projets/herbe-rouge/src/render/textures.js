/* Textures facultatives : dossier « textures/ » à côté de la page.
   Matières : terre mur tuile metal eau beton chair. Fichiers : <matière>_couleur.jpg, _normales.jpg, _rugosite.jpg.
   Fichier absent = matière calculée. Rien n'est demandé si la page est ouverte en local (file://). */
import * as THREE from 'three';
export const MATIERES = ['terre', 'mur', 'tuile', 'metal', 'eau', 'beton', 'chair'];
export function creerExternes(renderer) {
  const blanc = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blanc.needsUpdate = true;
  const E = {}, X = { trouvees: [] };
  for (const m of MATIERES) E[m] = { ['ext_' + m]: { value: 0 }, ['ext_' + m + '_n']: { value: 0 }, ['ext_' + m + '_r']: { value: 0 }, ['x_' + m + '_c']: { value: blanc }, ['x_' + m + '_n']: { value: blanc }, ['x_' + m + '_r']: { value: blanc } };
  X.uniforms = l => Object.assign({}, ...l.map(m => E[m]));
  X.glsl = l => l.map(m => `uniform float ext_${m},ext_${m}_n,ext_${m}_r; uniform sampler2D x_${m}_c,x_${m}_n,x_${m}_r; vec3 ext_${m}_c(vec2 u){ return texture2D(x_${m}_c,u).rgb; }
    vec4 ext_${m}_d(vec2 u){ vec2 n=(texture2D(x_${m}_n,u).xy*2.-1.)*ext_${m}_n; return vec4(n,mix(1.,texture2D(x_${m}_r,u).g*1.6,ext_${m}_r),0.); }`).join('\n');
  X.charger = async () => {
    if (!/^http/.test(location.protocol)) return X.trouvees;
    const ch = new THREE.TextureLoader(), an = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    await Promise.all(MATIERES.flatMap(m => [['couleur', 'c'], ['normales', 'n'], ['rugosite', 'r']].map(([f, s]) => new Promise(ok => ch.load(`textures/${m}_${f}.jpg`, t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; if (s === 'c') t.colorSpace = THREE.SRGBColorSpace;
      E[m]['x_' + m + '_' + s].value = t; E[m][s === 'c' ? 'ext_' + m : 'ext_' + m + '_' + s].value = 1; X.trouvees.push(m + '_' + f); ok();
    }, undefined, () => ok())))));
    return X.trouvees;
  };
  return X;
}
