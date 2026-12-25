/* Matières procédurales. Rien n'est téléchargé : tout est calculé.
   Principe directeur (méthode §6) : l'usure se calcule en COORDONNÉES MONDE,
   jamais en coordonnées de texture. La caméra peut donc descendre au ras de la
   pelouse sans jamais révéler un pixel de texture, et le marquage reste net. */

import * as THREE from 'three';
import { FIELD as F } from '../game/config.js';

export function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

export function tex(canvas, { srgb = true, repeat = 0, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}

/* ------------------------------------------------------------------ PELOUSE
   Couleur, marquage et rugosité calculés dans le shader à partir de la
   position monde. Le marquage est un champ de distance : il reste net au ras
   du sol, là où une texture de 2048 px montrerait des escaliers. */

const GRASS_GLSL = /* glsl */`
  float sdBox2(vec2 p, vec2 b){ vec2 d = abs(p) - b; return min(max(d.x,d.y),0.0) + length(max(d,0.0)); }
  float hash21(vec2 p){ p = fract(p*vec2(123.34,345.45)); p += dot(p,p+34.345); return fract(p.x*p.y); }
  float vnoise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    float a = hash21(i), b = hash21(i+vec2(1.0,0.0));
    float c = hash21(i+vec2(0.0,1.0)), d = hash21(i+vec2(1.0,1.0));
    return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
  }
  float fbm(vec2 p){
    float s = 0.0, a = 0.5;
    for(int i=0;i<4;i++){ s += a*vnoise(p); p *= 2.03; a *= 0.5; }
    return s;
  }
  // largeur de trait constante à l'écran : on dérive de fwidth
  float stroke(float d, float w, float aa){ return 1.0 - smoothstep(w - aa, w + aa, abs(d)); }
`;

export function makeGrassMaterial(opts) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  mat.userData.wet = { value: opts && opts.wet ? opts.wet : 0.0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWet = mat.userData.wet;
    sh.uniforms.uField = { value: new THREE.Vector2(F.W, F.H) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWPos = (modelMatrix * vec4(position,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nuniform float uWet;\nuniform vec2 uField;\n' + GRASS_GLSL)
      .replace('#include <map_fragment>', /* glsl */`
        vec2 wp = vWPos.xz;
        float aa = max(fwidth(wp.x), fwidth(wp.y)) * 0.75 + 0.002;

        // --- herbe : bandes de tonte + irrégularités en coordonnées monde
        float stripe = sin(wp.x * 0.8976) ;               // ~7 m de période
        float band = smoothstep(-0.15, 0.15, stripe);
        float tache = fbm(wp * 0.34) * 0.5 + fbm(wp * 1.7) * 0.28;
        vec3 g1 = vec3(0.118, 0.300, 0.128);
        vec3 g2 = vec3(0.160, 0.372, 0.160);
        vec3 grass = mix(g1, g2, band);
        grass *= 0.86 + tache * 0.34;

        // --- usure : devant les buts, rond central, couloirs
        float goalWear = 0.0;
        goalWear += 1.0 - smoothstep(3.0, 11.0, length(vec2(abs(wp.x) - uField.x*0.5 + 6.0, wp.y*0.75)));
        float midWear = 1.0 - smoothstep(2.0, 9.0, length(wp * vec2(1.0, 0.8)));
        float wear = clamp(goalWear * 0.85 + midWear * 0.5, 0.0, 1.0) * (0.55 + 0.45 * tache);
        grass = mix(grass, vec3(0.233, 0.222, 0.150), wear * 0.34);

        // nappes des projecteurs : quatre pôles chauds, centre plus neutre
        vec2 mast = vec2(uField.x*0.5 + 14.0, uField.y*0.5 + 12.0);
        float pool = 0.0;
        pool += exp(-dot(wp - mast, wp - mast) / 2600.0);
        pool += exp(-dot(wp - vec2(-mast.x, mast.y), wp - vec2(-mast.x, mast.y)) / 2600.0);
        pool += exp(-dot(wp - vec2(mast.x, -mast.y), wp - vec2(mast.x, -mast.y)) / 2600.0);
        pool += exp(-dot(wp + mast, wp + mast) / 2600.0);
        grass *= 0.90 + clamp(pool, 0.0, 1.6) * 0.13;
        grass += vec3(0.030, 0.026, 0.016) * clamp(pool, 0.0, 1.4);

        // --- marquage : champ de distance, net à toute distance
        vec2 demi = uField * 0.5 - vec2(0.7);
        float L = abs(sdBox2(wp, demi));                       // ligne de touche + de but
        L = min(L, abs(wp.x));                                 // ligne médiane
        L = min(L, abs(length(wp) - 8.0));                     // rond central
        vec2 bx = vec2(uField.x*0.5 - ${(F.BOXX / 2).toFixed(2)}, 0.0);
        float boxL = abs(sdBox2(wp - bx, vec2(${(F.BOXX / 2).toFixed(2)}, ${(F.BOXZ / 2).toFixed(2)})));
        float boxR = abs(sdBox2(wp + bx, vec2(${(F.BOXX / 2).toFixed(2)}, ${(F.BOXZ / 2).toFixed(2)})));
        vec2 sx = vec2(uField.x*0.5 - ${(F.SIXX / 2).toFixed(2)}, 0.0);
        float sixL = abs(sdBox2(wp - sx, vec2(${(F.SIXX / 2).toFixed(2)}, ${(F.SIXZ / 2).toFixed(2)})));
        float sixR = abs(sdBox2(wp + sx, vec2(${(F.SIXX / 2).toFixed(2)}, ${(F.SIXZ / 2).toFixed(2)})));
        L = min(L, min(min(boxL, boxR), min(sixL, sixR)));
        // arcs de surface, masqués hors de la surface
        float px = uField.x*0.5 - ${F.PEN.toFixed(1)};
        float arcL = abs(length(wp - vec2( px, 0.0)) - 6.6);
        float arcR = abs(length(wp - vec2(-px, 0.0)) - 6.6);
        if (abs(wp.x) < uField.x*0.5 - ${F.BOXX.toFixed(1)}) L = min(L, min(arcL, arcR));
        // corners
        vec2 cq = abs(wp) - demi;
        L = min(L, abs(length(cq) - 1.1));
        float lines = stroke(L, 0.06, aa);
        // points de penalty et rond central
        lines = max(lines, 1.0 - smoothstep(0.10, 0.10 + aa, length(wp - vec2( px, 0.0))));
        lines = max(lines, 1.0 - smoothstep(0.10, 0.10 + aa, length(wp - vec2(-px, 0.0))));
        lines = max(lines, 1.0 - smoothstep(0.10, 0.10 + aa, length(wp)));
        lines *= 1.0 - wear * 0.35;                            // marquage effacé là où ça piétine
        lines *= step(abs(wp.x), uField.x*0.5) * step(abs(wp.y), uField.y*0.5);

        vec3 paint = vec3(0.86, 0.88, 0.85);
        diffuseColor.rgb = mix(grass, paint, lines);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.72, uWet);

        // pourtour : piste sombre entre les panneaux et les tribunes
        float outX = smoothstep(uField.x*0.5 + 1.2, uField.x*0.5 + 3.4, abs(wp.x));
        float outZ = smoothstep(uField.y*0.5 + 1.2, uField.y*0.5 + 3.4, abs(wp.y));
        float surround = clamp(outX + outZ, 0.0, 1.0);
        vec3 track = vec3(0.055, 0.060, 0.068) * (0.75 + tache * 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, track, surround);
      `)
      .replace('#include <roughnessmap_fragment>', /* glsl */`
        float roughnessFactor = roughness;
        // la rugosité raconte la surface : les brins couchés brillent plus
        float rStripe = 0.80 + 0.14 * sin(vWPos.x * 0.8976 + 1.57);
        roughnessFactor = rStripe - lines * 0.22 - wear * 0.10;
        roughnessFactor = mix(roughnessFactor, 0.30, uWet);
        roughnessFactor = mix(roughnessFactor, 0.55, surround);
        roughnessFactor = clamp(roughnessFactor, 0.06, 1.0);
      `);
  };
  mat.customProgramCacheKey = () => 'pf-grass';
  return mat;
}

/* ------------------------------------------------------------------ MAILLOT */

export function jerseyTexture(base, accent, pattern, size = 256) {
  const c = cv(size, size), x = c.getContext('2d');
  const S = size / 128;
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  x.fillStyle = accent;
  if (pattern === 'stripes') { for (let i = 8 * S; i < size; i += 34 * S) x.fillRect(i, 0, 16 * S, size); }
  else if (pattern === 'hoops') { for (let i = 14 * S; i < size; i += 34 * S) x.fillRect(0, i, size, 15 * S); }
  else if (pattern === 'sash') { x.save(); x.translate(size / 2, size / 2); x.rotate(-0.72); x.fillRect(-size, -13 * S, size * 2, 26 * S); x.restore(); }
  else if (pattern === 'demi') { x.fillRect(size / 2, 0, size / 2, size); }
  else { x.fillRect(0, size - 20 * S, size, 8 * S); }
  // tissu : trame fine + plis
  const img = x.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const px = (i / 4) % size, py = ((i / 4) / size) | 0;
    const n = ((px * 7 + py * 13) % 11) / 11 - 0.5;
    const w = Math.sin(py * 0.09) * 6;
    d[i] = Math.max(0, Math.min(255, d[i] + n * 14 + w));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * 14 + w));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 14 + w));
  }
  x.putImageData(img, 0, 0);
  return tex(c);
}

export function backTexture(base, accent, num, name, size = 256) {
  const c = cv(size, size), x = c.getContext('2d');
  const S = size / 128;
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  x.fillStyle = accent;
  x.fillRect(0, size - 20 * S, size, 8 * S);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(255,255,255,.94)';
  x.font = 'bold ' + (62 * S) + 'px Arial';
  x.fillText(String(num), size / 2, 74 * S);
  x.font = 'bold ' + (15 * S) + 'px Arial';
  x.fillText(String(name || '').toUpperCase().slice(0, 10), size / 2, 26 * S);
  return tex(c);
}

export function faceTexture(skin, hair, size = 128) {
  const c = cv(size, size), x = c.getContext('2d');
  const S = size / 64;
  x.fillStyle = skin; x.fillRect(0, 0, size, size);
  // front légèrement ombré, joues plus chaudes : le visage se lit de loin
  x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, 0, size, 12 * S);
  x.fillStyle = 'rgba(190,90,70,.10)';
  x.fillRect(6 * S, 32 * S, 12 * S, 10 * S);
  x.fillRect(46 * S, 32 * S, 12 * S, 10 * S);
  // sourcils
  x.fillStyle = hair || '#2a1b12';
  x.fillRect(13 * S, 22 * S, 13 * S, 3.5 * S);
  x.fillRect(38 * S, 22 * S, 13 * S, 3.5 * S);
  // yeux : blanc puis pupille
  x.fillStyle = '#f4f1ec';
  x.fillRect(14 * S, 27 * S, 12 * S, 8 * S);
  x.fillRect(38 * S, 27 * S, 12 * S, 8 * S);
  x.fillStyle = '#14100e';
  x.fillRect(18 * S, 29 * S, 5 * S, 5 * S);
  x.fillRect(42 * S, 29 * S, 5 * S, 5 * S);
  // nez et bouche
  x.fillStyle = 'rgba(0,0,0,.10)';
  x.fillRect(30 * S, 33 * S, 4 * S, 8 * S);
  x.fillStyle = 'rgba(110,50,42,.75)';
  x.fillRect(24 * S, 46 * S, 16 * S, 3.5 * S);
  return tex(c);
}

/* ------------------------------------------------------------------ BALLON */

export function ballTextures(size = 256) {
  const c = cv(size, size), x = c.getContext('2d');
  x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, size, size);
  // pentagones répartis : motif classique sans copier un ballon existant
  const S = size / 256;
  x.fillStyle = '#14181c';
  const pts = [[40, 40], [128, 25], [216, 45], [75, 120], [180, 120], [35, 205], [128, 215], [220, 200]];
  for (const [cx, cy] of pts) {
    x.save(); x.translate(cx * S, cy * S); x.rotate((cx + cy) * 0.02);
    x.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2, r = 22 * S;
      if (k === 0) x.moveTo(Math.cos(a) * r, Math.sin(a) * r); else x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    x.closePath(); x.fill(); x.restore();
  }
  // coutures
  x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 2 * S;
  for (const [cx, cy] of pts) { x.beginPath(); x.arc(cx * S, cy * S, 30 * S, 0, Math.PI * 2); x.stroke(); }

  const r = cv(128, 128), rx = r.getContext('2d');
  rx.fillStyle = '#8a8a8a'; rx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) {
    rx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.3) + ')';
    rx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  return { map: tex(c), rough: tex(r, { srgb: false }) };
}

/* ------------------------------------------------------------------ DIVERS */

export function netTexture() {
  const c = cv(128, 128), x = c.getContext('2d');
  x.clearRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2.2;
  for (let i = 0; i <= 128; i += 12) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 3.2);
  return t;
}

/* Panneaux publicitaires : marques inventées, aucune marque réelle. */
export function adBoardTexture(kit) {
  const W = 2048, H = 128;
  const c = cv(W, H), x = c.getContext('2d');
  const ads = ['PHARMA-FOOT', 'OSMOSE', 'ZACBOV SPORT', 'CLAIRIÈRE', 'VERTEX', 'APUSH', 'CENDRELAME', 'TICE LAB'];
  const cols = [kit.a, '#101418', kit.b, '#f2f2f2', '#101418', kit.a, '#f2f2f2', kit.b];
  const w = W / ads.length;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < ads.length; i++) {
    x.fillStyle = cols[i]; x.fillRect(i * w, 0, w, H);
    const lum = parseInt(cols[i].slice(1, 3), 16) + parseInt(cols[i].slice(3, 5), 16) + parseInt(cols[i].slice(5, 7), 16);
    x.fillStyle = lum > 380 ? '#10151a' : '#ffffff';
    x.font = 'bold 54px Trebuchet MS, Arial';
    x.fillText(ads[i], i * w + w / 2, H / 2 + 2);
  }
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,.25)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  return tex(c, { aniso: 8 });
}

export function softCircle(inner = 'rgba(0,0,0,.62)', mid = 'rgba(0,0,0,.26)') {
  const c = cv(64, 64), x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, inner); g.addColorStop(0.55, mid); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return tex(c);
}

export function glowTexture(c0 = 'rgba(255,246,214,.95)', c1 = 'rgba(255,238,190,.32)') {
  const c = cv(128, 128), x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, c0); g.addColorStop(0.25, c1); g.addColorStop(1, 'rgba(255,230,170,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return tex(c);
}

export function labelSprite(text, color) {
  const c = cv(256, 64), x = c.getContext('2d');
  x.fillStyle = 'rgba(6,14,10,.55)';
  if (x.roundRect) { x.beginPath(); x.roundRect(8, 10, 240, 44, 12); x.fill(); } else x.fillRect(8, 10, 240, 44);
  x.strokeStyle = color || '#fff'; x.lineWidth = 2;
  if (x.roundRect) { x.beginPath(); x.roundRect(8, 10, 240, 44, 12); x.stroke(); }
  x.fillStyle = '#ffffff';
  x.font = 'bold 27px Trebuchet MS, Arial';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(text).toUpperCase().slice(0, 12), 128, 33);
  const m = new THREE.SpriteMaterial({ map: tex(c), transparent: true, depthTest: false, toneMapped: false });
  const s = new THREE.Sprite(m);
  s.scale.set(3.1, 0.78, 1);
  s.renderOrder = 20;
  return s;
}
