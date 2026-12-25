import * as THREE from 'three/webgpu';
import { rules } from './vendor/treegen/rules.js';
import { grow } from './vendor/treegen/grow.js';
import { generateMaps } from './vendor/treegen/maps.js';
import { TG, TG_LOTS } from './treegen-map.js';

// Pont vers TreeGen (vendor/treegen, MIT, SamG-Coder) : arbres, arbustes, fougères, fleurs… générés à pleine qualité (aucun mode basse définition),
// puis habillés avec les matériaux du jardin (écorce standard, feuillage translucide balancé par le vent). On n'importe ni tree.js ni bark-shader.js
// de TreeGen : ils dépendent de ShaderChunk (WebGL) et ne fonctionnent pas avec le moteur WebGPU de la page.

// ---- PARAMÈTRES MODIFIABLES ----------------------------------------------------------------------------------------------
// Lots intégrés : 1 arbres, 2 arbustes, 3 grimpantes/fougères/mousses/algues, 4 fleurs, cultures, graminées. Ajouter un numéro pour activer un lot ;
// les plantes d'un lot absent gardent leur modèle d'origine (archétype ou modèle détaillé).
export const TG_ACTIVE_LOTS = [1, 2, 3, 4];
// Résolution des textures de feuillage et d'écorce (128, 256, 512, 1024) : 256 ≈ 3 Mo de mémoire graphique par espèce, 512 ≈ 12 Mo, plus net de près.
export const TG_RESOLUTION = 256;
// Détail de la géométrie des arbres et arbustes : 'balanced' (≈ 100 000 à 200 000 triangles par arbre) ou 'closeup' (≈ 2 fois plus, plus fin de près).
// Les fougères, cultures et fleurs sont toujours en 'closeup' : en 'balanced' TreeGen n'en fait que de simples cartes texturées.
export const TG_DETAIL_TREES = 'balanced';
const CARD_KINDS = new Set(['flower', 'crop', 'fern']);
// Hauteur maximale affichée, en mètres : les arbres sont montrés en jeunes sujets (cette hauteur), les autres plantes à leur taille réelle.
export const TG_MAX_HEIGHT = 3.4;
// ----------------------------------------------------------------------------------------------------------------------------
export const detailFor = (kind) => (CARD_KINDS.has(kind) ? 'closeup' : TG_DETAIL_TREES);

// Graine déterministe d'après l'identifiant de la plante (même plante = même forme à chaque chargement)
const seedOf = (id) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 1 + (h % 9000) };

// Géométrie et textures d'une espèce (pur : utilisable sous Node pour les tests)
export function growPlant(species, { seed = 1, resolution = TG_RESOLUTION, detail = TG_DETAIL_TREES } = {}) {
  const recipe = rules({ species, seed, resolution, barkResolution: resolution, detail });
  const { wood, foliage, leaves } = grow(recipe);
  const box = new THREE.Box3();
  for (const g of [wood, foliage]) { if (g.index.count) { g.computeBoundingBox(); box.union(g.boundingBox) } }
  const hasWood = wood.index.count > 0;
  return { recipe, wood, foliage, leaves, hasWood, maps: { bark: hasWood ? generateMaps(recipe, 'bark') : null, leaf: generateMaps(recipe, 'leaf') }, box,
    height: box.max.y - box.min.y, triangles: (wood.index.count + foliage.index.count) / 3 };
}

// Groupe prêt à placer : écorce + feuillage, mis à l'échelle pour que la plante mesure targetH mètres, pied à y = 0
export function buildGroup(g, targetH, { leafSSS, own }) {
  const group = new THREE.Group(), { bark, leaf } = g.maps;
  const barkMat = bark && new THREE.MeshStandardNodeMaterial({ map: bark.albedo, normalMap: bark.normal, roughnessMap: bark.orm, aoMap: bark.orm, roughness: 1, vertexColors: true, side: THREE.DoubleSide });
  const leafMat = leafSSS({ map: leaf.albedo, color: new THREE.Color(1, 1, 1), alphaTest: 0.43 });
  Object.assign(leafMat, { normalMap: leaf.normal, roughnessMap: leaf.orm, aoMap: leaf.orm, vertexColors: true });
  for (const [geo, mat, name] of [[g.wood, barkMat, 'bark'], [g.foliage, leafMat, 'leaf']]) {
    if (!geo.index.count || !mat) continue;
    const m = new THREE.Mesh(geo, mat); m.name = name; m.frustumCulled = true; m.castShadow = m.receiveShadow = false; group.add(m);
  }
  group.position.y = -g.box.min.y * (targetH / g.height);
  group.scale.setScalar(targetH / g.height);
  const holder = new THREE.Group(); holder.add(group); holder.userData.treegen = true;
  own.push(...[barkMat, leafMat].filter(Boolean));
  holder.userData.targetH = targetH;
  return holder;
}

// Construit les plantes des lots actifs ; renvoie { id: [groupe] }. Une espèce qui échoue est simplement absente (la plante garde son modèle d'origine).
export async function loadTreeGen({ leafSSS, own, onStep, lots = TG_ACTIVE_LOTS }) {
  const ids = lots.flatMap((l) => TG_LOTS[l] || []), out = {}, cache = new Map();
  let i = 0;
  for (const id of ids) {
    const r = TG[id];
    try {
      const key = r.s + '/' + seedOf(id);
      let g = cache.get(key);
      if (!g) { g = growPlant(r.s, { seed: seedOf(id), detail: detailFor(r.k) }); cache.set(key, g) }
      // arbres : jeunes sujets de la hauteur de plantes-json.js ; autres plantes : taille réelle de l'espèce (plafonnée)
      const targetH = r.k === 'tree' ? r.h : Math.min(g.height, TG_MAX_HEIGHT);
      out[id] = [buildGroup(g, targetH, { leafSSS, own })];
    } catch (e) { console.warn('TreeGen', id, r && r.s, e) }
    if (onStep) await onStep(id, ++i, ids.length);
  }
  return out;
}
