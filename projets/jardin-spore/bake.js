import * as THREE from 'three/webgpu';
import { texture, positionWorld, vec2, float, mix } from 'three/tsl';

// « Bake » de l'environnement, à la manière de Blender : l'occlusion ambiante est calculée UNE fois au chargement, puis seulement lue au rendu.
//  1. plantes : AO cuite dans les couleurs de sommets (le cœur et le pied des touffes sont plus sombres que leur sommet) ;
//  2. sol : texture d'ombres de contact sous les plantes, les bacs et les rochers.
// Les ombres directionnelles ne sont pas cuites : l'heure est réglable, elles seraient fausses dès qu'on la change. Désactivation : ?bake=0 dans l'adresse.

// ---- PARAMÈTRES MODIFIABLES -------------------------------------------------------------------------------------------
export const BAKE = {
  texelsPerUnit: 4,      // finesse de la texture du sol (2 = flou et rapide, 6 = net et plus lourd)
  maxTextureSize: 2048,  // côté maximal de la texture du sol
  contactRadius: 0.35,   // flou des ombres de contact, en unités de scène (petit = ombre nette au pied)
  softRadius: 1.6,       // flou de l'ombrage large sous les feuillages
  contactStrength: 0.55, // 0 à 1 : force des ombres de contact
  softStrength: 0.4,     // 0 à 1 : force de l'ombrage large
  heightFalloff: 2.5,    // hauteur (unités) au-delà de laquelle une feuille n'assombrit presque plus le sol
  colorStrength: 0.6,    // part de l'ombre appliquée aussi à la couleur du sol (scène de nuit : l'AO seule se voit peu)
  plantStrength: 0.6,    // 0 à 1 : force de l'AO dans les plantes (0 = désactivée)
  plantCells: 24,        // résolution de la grille d'AO de chaque plante
};
// -----------------------------------------------------------------------------------------------------------------------

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const skip = (o) => !o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry?.attributes.position || o.geometry.type === 'CircleGeometry';

// Appelle fn(ax,ay,az,bx,by,bz,cx,cy,cz) pour un triangle sur `step`
function triangles(geo, step, fn) {
  const p = geo.attributes.position, ix = geo.index, n = (ix ? ix.count : p.count) / 3;
  for (let t = 0; t < n; t += step) {
    const a = ix ? ix.getX(t * 3) : t * 3, b = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, c = ix ? ix.getX(t * 3 + 2) : t * 3 + 2;
    fn(p.getX(a), p.getY(a), p.getZ(a), p.getX(b), p.getY(b), p.getZ(b), p.getX(c), p.getY(c), p.getZ(c));
  }
}
const area = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
  const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
  return 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
};

// AO par sommet : profondeur optique des triangles situés au-dessus, sur une grille locale à la géométrie
export function bakeGeometryAO(geo, { strength = BAKE.plantStrength, cells = BAKE.plantCells } = {}) {
  const col = geo.attributes.color, pos = geo.attributes.position;
  if (!col || !strength || geo.userData.aoBaked) return false;
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox, N = cells;
  const sx = (max.x - min.x) / N || 1e-4, sy = (max.y - min.y) / N || 1e-4, sz = (max.z - min.z) / N || 1e-4;
  const grid = new Float32Array(N * N * N), cell = (v, lo, s) => Math.max(0, Math.min(N - 1, ((v - lo) / s) | 0));
  triangles(geo, 1, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const i = cell((ax + bx + cx) / 3, min.x, sx), j = cell((ay + by + cy) / 3, min.y, sy), k = cell((az + bz + cz) / 3, min.z, sz);
    grid[(j * N + k) * N + i] += area(ax, ay, az, bx, by, bz, cx, cy, cz);
  });
  // cumul vers le bas : above[j] = surface située strictement au-dessus de la couche j, rapportée à la surface d'une cellule
  const above = new Float32Array(grid.length), inv = 1 / (sx * sz);
  for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) {
    let sum = 0;
    for (let j = N - 1; j >= 0; j--) { const id = (j * N + k) * N + i; above[id] = sum * inv; sum += grid[id] }
  }
  for (let v = 0; v < pos.count; v++) {
    const i = cell(pos.getX(v), min.x, sx), j = cell(pos.getY(v), min.y, sy), k = cell(pos.getZ(v), min.z, sz);
    let od = 0, n = 0;
    for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
      const a = i + di, c = k + dk;
      if (a >= 0 && a < N && c >= 0 && c < N) { od += above[(j * N + c) * N + a]; n++ }
    }
    const f = 1 - strength * (1 - Math.exp(-0.35 * od / n));
    col.setXYZ(v, col.getX(v) * f, col.getY(v) * f, col.getZ(v) * f);
  }
  col.needsUpdate = true; geo.userData.aoBaked = true;
  return true;
}

// Flou en boîte séparable, deux passes (approche d'un flou gaussien)
function blur(src, w, h, r) {
  if (r < 1) return src;
  let a = Float32Array.from(src), b = new Float32Array(src.length);
  const pass = (from, to, len, lines, stride, lineStride) => {
    for (let l = 0; l < lines; l++) {
      const base = l * lineStride; let sum = 0;
      for (let i = -r; i <= r; i++) sum += from[base + Math.max(0, Math.min(len - 1, i)) * stride];
      for (let i = 0; i < len; i++) {
        to[base + i * stride] = sum / (2 * r + 1);
        sum += from[base + Math.min(len - 1, i + r + 1) * stride] - from[base + Math.max(0, i - r) * stride];
      }
    }
  };
  for (let n = 0; n < 2; n++) { pass(a, b, w, h, 1, w); pass(b, a, h, w, w, 1) }
  return a;
}

// Carte d'AO du sol : renvoie { data (octets, 255 = pas d'ombre), width, height }
export function bakeGroundMap(group, { GROUND, groundHeight, opts = BAKE }) {
  const tpu = Math.min(opts.texelsPerUnit, opts.maxTextureSize / Math.max(GROUND.w, GROUND.d));
  const width = Math.ceil(GROUND.w * tpu), height = Math.ceil(GROUND.d * tpu), dens = new Float32Array(width * height);
  group.updateMatrixWorld(true);
  // on écarte les très grandes surfaces (sol, eau, fond) : elles couvriraient toute la carte
  const meshes = [], size = new THREE.Vector3(); group.traverse((o) => {
    if (skip(o) || o.material === opts.ignoreMaterial) return;
    o.geometry.computeBoundingBox(); o.geometry.boundingBox.getSize(size).multiply(o.getWorldScale(new THREE.Vector3()));
    if (Math.max(Math.abs(size.x), Math.abs(size.z)) < 40) meshes.push(o) });
  let total = 0; for (const m of meshes) total += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const step = Math.max(1, Math.ceil(total / 2.5e6));   // au plus ~2,5 millions de triangles échantillonnés, poids compensé
  const v = new THREE.Vector3(), inv = tpu * tpu;
  for (const m of meshes) {
    triangles(m.geometry, step, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      v.set(ax, ay, az).applyMatrix4(m.matrixWorld); const X0 = v.x, Y0 = v.y, Z0 = v.z;
      v.set(bx, by, bz).applyMatrix4(m.matrixWorld); const X1 = v.x, Y1 = v.y, Z1 = v.z;
      v.set(cx, cy, cz).applyMatrix4(m.matrixWorld); const X2 = v.x, Y2 = v.y, Z2 = v.z;
      const x = (X0 + X1 + X2) / 3, y = (Y0 + Y1 + Y2) / 3, z = (Z0 + Z1 + Z2) / 3;
      const u = (x - GROUND.x0) * tpu, w = (z - GROUND.z0) * tpu;
      if (u < 0 || w < 0 || u >= width - 1 || w >= height - 1) return;
      const dy = Math.max(0, y - groundHeight(x, z));
      // surface projetée au sol (les tiges verticales gardent un petit poids pour l'ombre à leur pied)
      const flat = Math.abs((X1 - X0) * (Z2 - Z0) - (Z1 - Z0) * (X2 - X0)) * 0.5;
      const weight = (flat + 0.15 * area(X0, Y0, Z0, X1, Y1, Z1, X2, Y2, Z2)) * Math.exp(-dy / opts.heightFalloff) * step * inv;
      const i = u | 0, j = w | 0, fu = u - i, fw = w - j, id = j * width + i;
      dens[id] += weight * (1 - fu) * (1 - fw); dens[id + 1] += weight * fu * (1 - fw);
      dens[id + width] += weight * (1 - fu) * fw; dens[id + width + 1] += weight * fu * fw;
    });
  }
  const cover = new Float32Array(dens.length); for (let i = 0; i < dens.length; i++) cover[i] = 1 - Math.exp(-dens[i] * 0.8);
  const near = blur(cover, width, height, Math.round(opts.contactRadius * tpu)), far = blur(cover, width, height, Math.round(opts.softRadius * tpu));
  const data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) data[i] = Math.round(255 * (1 - clamp01(opts.contactStrength * near[i] + opts.softStrength * far[i])));
  return { data, width, height };
}

// Point d'entrée : cuit les plantes puis le sol, et branche la texture sur le matériau du sol
export function bakeEnvironment(group, groundMaterial, { GROUND, groundHeight, opts = BAKE }) {
  const map = bakeGroundMap(group, { GROUND, groundHeight, opts: { ...opts, ignoreMaterial: groundMaterial } });   // avant l'AO des plantes (indépendant des couleurs)
  let plants = 0; group.traverse((o) => { if (!skip(o) && bakeGeometryAO(o.geometry, { strength: opts.plantStrength, cells: opts.plantCells })) plants++ });
  const tex = new THREE.DataTexture(map.data, map.width, map.height, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  const uv = vec2(positionWorld.x.sub(GROUND.x0).div(GROUND.w), positionWorld.z.sub(GROUND.z0).div(GROUND.d));
  const ao = texture(tex, uv).r;
  groundMaterial.aoNode = ao;
  if (!groundMaterial.userData.bakedColor) { groundMaterial.userData.bakedColor = true; groundMaterial.colorNode = groundMaterial.colorNode.mul(mix(float(1), ao, opts.colorStrength)) }
  groundMaterial.needsUpdate = true;
  return { texture: tex, geometries: plants, width: map.width, height: map.height };
}
