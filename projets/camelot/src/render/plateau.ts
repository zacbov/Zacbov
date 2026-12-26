import * as THREE from 'three'
import { valueNoise } from './relief'

/**
 * Sol de la cité et de la campagne : un seul matériau, dont la nature (herbe, sous-bois, éboulis, rive, terre battue) se lit dans une petite carte
 * des terrains, étirée en douceur et brouillée par un bruit. Les parcelles gardent leur règle carrée ; l'œil, lui, ne voit plus de losanges.
 */
export type TerrainName = 'plain' | 'forest' | 'rock' | 'water'
type Reader = (x: number, z: number) => TerrainName

/** Profondeur du lit des étangs, en unités du monde. */
export const LAKE_DEPTH = 0.34

/** Part d'un terrain au point (x, z) du monde : interpolation douce entre les centres des parcelles, bords irréguliers. Fonction pure. */
export function terrainShare(read: Reader, name: TerrainName, x: number, z: number, cell: number, size: number): number {
  const wobble = (offset: number): number => (valueNoise(x * 1.35 + offset, z * 1.35 - offset, 3) - 0.5) * 0.85
  const u = x / cell + size / 2 - 0.5 + wobble(4), v = z / cell + size / 2 - 0.5 + wobble(19)
  const ix = Math.floor(u), iz = Math.floor(v), fx = u - ix, fz = v - iz
  const at = (a: number, b: number): number => (a >= 0 && b >= 0 && a < size && b < size && read(a, b) === name ? 1 : 0)
  return (at(ix, iz) * (1 - fx) + at(ix + 1, iz) * fx) * (1 - fz) + (at(ix, iz + 1) * (1 - fx) + at(ix + 1, iz + 1) * fx) * fz
}
const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

const NOISE = `float g21( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float gn( vec2 p ) { vec2 i = floor( p ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( g21( i ), g21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( g21( i + vec2( 0.0, 1.0 ) ), g21( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float gf( vec2 p ) { float a = 0.5; float s = 0.0; for ( int i = 0; i < 4; i ++ ) { s += a * gn( p ); p = mat2( 1.6, 1.2, -1.2, 1.6 ) * p; a *= 0.5; } return s; }
float cells( vec2 p ) { vec2 i = floor( p ); vec2 f = fract( p ); float d = 1.0; for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) { vec2 o = vec2( float( x ), float( y ) ); vec2 r = o + vec2( g21( i + o ), g21( i + o + 7.7 ) ) - f; d = min( d, dot( r, r ) ); } return sqrt( d ); }`

export type GroundUniforms = { uTerrain: { value: THREE.Texture | null }; uSpan: { value: number }; uSnow: { value: number }; uAutumn: { value: number }; uDry: { value: number }; uCity: { value: number } }

export function groundMaterial(read: Reader, cell: number, size: number, cityRadius: number): { material: THREE.MeshStandardMaterial; uniforms: GroundUniforms } {
  const data = new Uint8Array(size * size * 4)
  for (let z = 0; z < size; z += 1) for (let x = 0; x < size; x += 1) {
    const kind = read(x, z)
    data.set([kind === 'forest' ? 255 : 0, kind === 'rock' ? 255 : 0, kind === 'water' ? 255 : 0, 255], (z * size + x) * 4)
  }
  const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  const uniforms: GroundUniforms = { uTerrain: { value: map }, uSpan: { value: cell * size }, uSnow: { value: 0 }, uAutumn: { value: 0 }, uDry: { value: 0 }, uCity: { value: cityRadius } }
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 })
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGround;\nvarying vec3 vGroundN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\nvGroundN = normalize( mat3( modelMatrix ) * objectNormal );')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGround;\nvarying vec3 vGroundN;\nuniform sampler2D uTerrain;\nuniform float uSpan, uSnow, uAutumn, uDry, uCity;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 gp = vGround.xz;
vec2 gw = vec2( gn( gp * 1.9 ), gn( gp * 1.9 + 31.0 ) ) - 0.5;
vec4 gt = texture2D( uTerrain, ( gp + gw * 1.1 ) / uSpan + 0.5 );
float gs = gf( gp * 0.42 ), gm = gf( gp * 2.4 + 9.0 ), gb = gn( gp * 21.0 ) * 0.6 + gn( gp * 47.0 ) * 0.4;
float gr = length( gp );
vec3 herbe = mix( vec3( 0.058, 0.098, 0.032 ), vec3( 0.142, 0.172, 0.062 ), smoothstep( 0.25, 0.75, gs * 0.65 + gm * 0.4 ) );
herbe = mix( herbe, vec3( 0.205, 0.178, 0.085 ), smoothstep( 0.56, 0.76, gf( gp * 0.23 + 40.0 ) ) * 0.55 );
herbe *= 0.72 + 0.5 * gb;
herbe = mix( herbe, vec3( 0.235, 0.135, 0.035 ) * ( 0.7 + 0.5 * gb ), uAutumn * smoothstep( 0.3, 0.7, gm ) * 0.62 );
herbe = mix( herbe, vec3( 0.2, 0.155, 0.085 ) * ( 0.65 + 0.6 * gm ), uDry );
vec3 bois = mix( vec3( 0.036, 0.052, 0.016 ), vec3( 0.098, 0.066, 0.028 ), smoothstep( 0.35, 0.7, gm ) ) * ( 0.65 + 0.7 * gb );
float gc = cells( gp * 5.2 );
vec3 roc = mix( vec3( 0.205, 0.19, 0.165 ), vec3( 0.095, 0.088, 0.078 ), smoothstep( 0.12, 0.62, gc ) ) * ( 0.75 + 0.45 * gm );
vec3 terre = mix( vec3( 0.185, 0.125, 0.07 ), vec3( 0.275, 0.2, 0.12 ), gm ) * ( 0.75 + 0.45 * gb );
vec3 col = herbe;
col = mix( col, bois, smoothstep( 0.22, 0.7, gt.r + ( gm - 0.5 ) * 0.5 ) );
col = mix( col, roc, smoothstep( 0.3, 0.62, gt.g + ( gm - 0.5 ) * 0.7 ) );
float place = 1.0 - smoothstep( 1.9, 2.9, gr + ( gm - 0.5 ) * 1.5 );
float chemin = ( 1.0 - smoothstep( 0.14, 0.42, abs( gr - uCity + 0.75 ) + ( gm - 0.5 ) * 0.5 ) ) * 0.75;
col = mix( col, terre, max( place * 0.85, chemin ) );
float rive = smoothstep( -0.012, -0.06, vGround.y ) * step( gr, uCity );
col = mix( col, vec3( 0.29, 0.235, 0.145 ) * ( 0.8 + 0.3 * gb ), rive );
col = mix( col, vec3( 0.035, 0.05, 0.035 ), smoothstep( -0.09, -0.26, vGround.y ) * step( gr, uCity ) );
float pente = 1.0 - clamp( vGroundN.y, 0.0, 1.0 );
col = mix( col, roc * 0.9, smoothstep( 0.16, 0.36, pente + ( gm - 0.5 ) * 0.12 ) * step( uCity, gr ) );
float neige = uSnow * smoothstep( 0.32, 0.6, gs * 0.7 + gm * 0.45 + 0.12 - gt.r * 0.12 ) * ( 1.0 - rive );
col = mix( col, vec3( 0.66, 0.7, 0.76 ) * ( 0.88 + 0.12 * gb ), neige * 0.92 );
diffuseColor.rgb *= col;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( 1.0, 0.45, rive );')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float d1 = dFdx( gm + gb * 0.35 ), d2 = dFdy( gm + gb * 0.35 ); vec3 sx = dFdx( vViewPosition ), sy = dFdy( vViewPosition ); vec3 r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 ); normal = normalize( abs( det ) * normal - sign( det ) * ( d1 * r1 + d2 * r2 ) * 0.045 ); }`)
  }
  material.customProgramCacheKey = () => 'camelot-sol'
  return { material, uniforms }
}

/** Pavés des chemins : pierres jointives calculées en coordonnées du monde, donc continues d'une parcelle à l'autre. */
let cobble: THREE.MeshStandardMaterial | null = null
export function cobbleMaterial(): THREE.MeshStandardMaterial {
  if (cobble) return cobble
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGround;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 rp = vGround.xz * 7.5;
float joint = cells( rp ), ton = gn( floor( rp ) * 1.7 ), usure = gf( vGround.xz * 1.6 );
vec3 pave = mix( vec3( 0.3, 0.262, 0.205 ), vec3( 0.42, 0.375, 0.3 ), ton * 0.6 + usure * 0.5 );
diffuseColor.rgb *= mix( pave, vec3( 0.105, 0.082, 0.052 ), smoothstep( 0.42, 0.68, joint ) ) * ( 0.8 + 0.3 * gn( vGround.xz * 40.0 ) );`)
  }
  material.customProgramCacheKey = () => 'camelot-paves'
  return (cobble = material)
}

/** Plateau de la cité : un disque finement maillé, creusé sous les étangs. */
export function buildPlateau(read: Reader, material: THREE.Material, cell: number, size: number, radius: number): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(radius * 2, radius * 2, 150, 150)
  geometry.rotateX(-Math.PI / 2)
  const position = geometry.attributes?.position
  if (position) {
    for (let i = 0; i < position.count; i += 1) {
      let x = position.getX(i), z = position.getZ(i)
      const r = Math.hypot(x, z)
      if (r > radius) { x *= radius / r; z *= radius / r }
      const lake = smooth(0.3, 0.85, terrainShare(read, 'water', x, z, cell, size))
      position.setXYZ(i, x, -lake * LAKE_DEPTH, z)
    }
    geometry.computeVertexNormals()
  }
  const mesh = new THREE.Mesh(geometry, material)
  mesh.receiveShadow = true
  return mesh
}

/** Rectangle qui couvre toutes les parcelles d'eau, avec une parcelle de marge (null s'il n'y en a pas). */
export function waterBounds(read: Reader, cell: number, size: number): { x: number; z: number; width: number; depth: number } | null {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (let z = 0; z < size; z += 1) for (let x = 0; x < size; x += 1) if (read(x, z) === 'water') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
  if (x0 > x1) return null
  return { x: ((x0 + x1 + 1) / 2 - size / 2) * cell, z: ((z0 + z1 + 1) / 2 - size / 2) * cell, width: (x1 - x0 + 3) * cell, depth: (z1 - z0 + 3) * cell }
}

/** Quadrillage des parcelles, montré seulement avec un calque. */
export function buildGrid(inside: (x: number, z: number) => boolean, cell: number, size: number): THREE.LineSegments {
  const points: number[] = [], h = size / 2
  for (let z = 0; z < size; z += 1) for (let x = 0; x < size; x += 1) {
    if (!inside(x, z)) continue
    const a = (x - h) * cell, b = (z - h) * cell
    points.push(a, 0.03, b, a + cell, 0.03, b, a, 0.03, b, a, 0.03, b + cell)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#fff3cf', transparent: true, opacity: 0.3, depthWrite: false }))
}

/** Montagnes de l'horizon : une couronne de crêtes, que la brume adoucit. */
export function buildHorizon(seed: number, inner = 52, outer = 128): THREE.Mesh {
  const rings = 22, sides = 180, positions: number[] = [], colors: number[] = [], index: number[] = []
  const tint = new THREE.Color(), grass = new THREE.Color('#5d7a45'), rock = new THREE.Color('#77736c'), snow = new THREE.Color('#e4e8ee')
  for (let i = 0; i <= rings; i += 1) for (let j = 0; j <= sides; j += 1) {
    const t = i / rings, a = (j / sides) * Math.PI * 2, r = inner + (outer - inner) * t, cx = Math.cos(a), cz = Math.sin(a)
    const px = cx * 9 + 40, pz = cz * 9 + 40
    const crest = 1 - Math.abs(valueNoise(px * 0.75 + t * 2.4, pz * 0.75 - t * 1.7, seed) * 2 - 1), fine = valueNoise(px * 3.1 + t * 9, pz * 3.1 - t * 7, seed + 5), detail = valueNoise(px * 7.7 - t * 21, pz * 7.7 + t * 17, seed + 8)
    const rise = Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) ** 1.5
    const y = -1.2 + rise * (3 + 22 * crest * crest * (0.55 + 0.45 * fine) + 3.4 * detail)
    positions.push(cx * r, y, cz * r)
    tint.copy(grass).lerp(rock, smooth(4, 11, y + fine * 4)).lerp(snow, smooth(13, 19, y + detail * 5))
    colors.push(tint.r, tint.g, tint.b)
  }
  for (let i = 0; i < rings; i += 1) for (let j = 0; j < sides; j += 1) { const a = i * (sides + 1) + j, b = a + sides + 1; index.push(a, a + 1, b, a + 1, b + 1, b) }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }))
  mesh.frustumCulled = false
  return mesh
}

/** Arbre simple (sapin étagé ou feuillu à trois houppes), tronc compris, en un seul volume coloré par sommet : hauteur 1,6. */
export function simpleTree(pine: boolean): THREE.BufferGeometry {
  const positions: number[] = [], normals: number[] = [], colors: number[] = []
  const add = (source: THREE.BufferGeometry, x: number, y: number, z: number, tone: number, trunk = false): void => {
    const flat = source.index ? source.toNonIndexed() : source
    const p = flat.attributes?.position, n = flat.attributes?.normal
    if (!p || !n) return
    for (let i = 0; i < p.count; i += 1) {
      positions.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z)
      normals.push(n.getX(i), n.getY(i), n.getZ(i))
      const shade = tone * (0.72 + 0.28 * Math.max(0, n.getY(i)))
      if (trunk) colors.push(0.32, 0.2, 0.12); else colors.push(shade, shade, shade)
    }
  }
  add(new THREE.CylinderGeometry(0.045, 0.08, 0.6, 5), 0, 0.3, 0, 1, true)
  if (pine) for (let tier = 0; tier < 4; tier += 1) add(new THREE.ConeGeometry(0.44 - tier * 0.085, 0.56, 8), 0, 0.56 + tier * 0.29, 0, 0.72 + tier * 0.1)
  else for (const [x, y, z, r, tone] of [[0, 0.98, 0, 0.42, 0.95], [0.26, 0.82, 0.1, 0.3, 0.8], [-0.22, 0.84, -0.14, 0.31, 0.85], [0.04, 1.28, -0.04, 0.27, 1.08]]) add(new THREE.IcosahedronGeometry(r, 1), x, y, z, tone)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geometry
}
