// Matières : textures Poly Haven (CC0) + lumière indirecte cuite (volume de sondes) + double carte d'ombres.
import * as THREE from 'three';
import { SOLEIL, DEMI, TEXEL, ATLASOL } from './monde.js';

/* ------- réglages de lumière, faciles à ajuster ------- */
export const LUMIERE = {
  soleil: [1, .74, .48],      // teinte du soleil (linéaire). Plus de bleu = heure plus froide
  force: 10.5,                // intensité du soleil (6 à 14)
  indirect: 1.12,             // multiplicateur de la lumière cuite (0,7 à 1,6) : plus haut = ombres plus claires
  reflets: 1                  // intensité des reflets du ciel
};

Object.assign(LUMIERE, globalThis.REGLAGES?.lumiere);

// --- ombres : la carte 0 est fixe (décor, calculée une fois), la carte 1 suit les soldats
const C = THREE.ShaderChunk;
{ const a = C.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = C.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); if (a < 0 || b < 0) throw new Error('shader three inattendu');
  C.lights_fragment_begin = C.lights_fragment_begin.slice(0, a) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  float gOmbre = 1.;
  #ifdef CUIT
  bool cuite = CUITE; if ( cuite ) gOmbre = smoothstep( .02, .98, texture2D( uCarteS, vCu ).r );
  #else
  const bool cuite = false;
  #endif
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
  if ( receiveShadow ) { DirectionalLightShadow s0 = directionalLightShadows[ 0 ]; if ( ! cuite ) gOmbre = getShadow( directionalShadowMap[ 0 ], s0.shadowMapSize, 1., s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[ 0 ] );
    if ( gOmbre > .01 ) { DirectionalLightShadow s1 = directionalLightShadows[ 1 ]; gOmbre *= getShadow( directionalShadowMap[ 1 ], s1.shadowMapSize, 1., s1.shadowBias, s1.shadowRadius, vDirectionalShadowCoord[ 1 ] ); } }
  #endif
  directLight.color *= gOmbre;
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #ifdef FEUILLAGE
  reflectedLight.directDiffuse += directLight.color * material.diffuseColor * vec3( .9, 1.05, .35 ) * .22 * pow( saturate( dot( geometryViewDir, -directLight.direction ) ), 2. ) + directLight.color * material.diffuseColor * .07;
  #endif
#endif
` + C.lights_fragment_begin.slice(b); }

export const SOL = {
  flaques: .22,               // flaques d'eau : 0 = sol sec, .22 = quelques-unes, 1 = terrain détrempé
  humidite: .35               // pavés et boue assombris par la pluie : 0 à 1
};
Object.assign(SOL, globalThis.REGLAGES?.sol);

export const U = { uT: { value: 0 }, uGiA: { value: null }, uGiB: { value: null }, uGiO: { value: new THREE.Vector3() }, uGiD: { value: new THREE.Vector3() }, uGiK: { value: new THREE.Vector3().setScalar(LUMIERE.indirect) }, uEclair: { value: 0 }, uBruit: { value: null }, uCarteS: { value: null }, uCarteI: { value: null }, uCuit: { value: 0 }, uProjArme: { value: new THREE.Matrix4() }, uTrous: { value: Array.from({ length: 20 }, () => new THREE.Vector4()) }, uNT: { value: 0 }, uPluie: { value: 0 }, uVent: { value: .035 } };
export const GLSL_GI = `precision highp sampler3D; uniform sampler3D uGiA, uGiB; uniform vec3 uGiO, uGiD; uniform vec3 uGiK;
vec4 giA( vec3 p ){ vec4 a = texture( uGiA, ( p - uGiO ) * uGiD ); a.rgb = ( a.rgb * a.rgb * 4. + vec3( .125, .117, .108 ) * ( 1. - a.a ) ) * uGiK; return a; }
vec3 giE( vec3 p, vec3 n, out float ciel ){ vec3 q = p + n * .55; vec4 a = giA( q ); vec3 d = texture( uGiB, ( q - uGiO ) * uGiD ).xyz * 2. - 1.; ciel = a.a; return a.rgb * max( .12, 1. + 1.9 * dot( d, n ) ); }`;

/* greffe commune à toutes les matières. o: {arme, sol, mur, mousse, feuille, herbe, perso} */
export function habiller(m, o = {}) {
  m.customProgramCacheKey = () => 'v44' + JSON.stringify({ ...o, u: 0 }); m.defines = { ...(m.defines || {}) }; if (o.feuille) m.defines.FEUILLAGE = 1; if (o.cuit) { m.defines.CUIT = 1; m.defines.CUITE = '( vCu.x > .0002' + (o.cuit === 2 ? ` && abs( vGP.x ) < ${(DEMI.x + 3.8).toFixed(1)} && abs( vGP.z ) < ${(DEMI.z + 3.8).toFixed(1)}` : '') + ' )'; }
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, o.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vGP; varying vec3 vGN; uniform float uT, uVent; uniform mat4 uProjArme;\n${o.cuit ? 'varying vec2 vCu; uniform float uCuit;' + (o.cuit === 1 ? ' attribute vec2 aCuit;' : '') : ''}\n` + (o.vsPars || ''))
      .replace('#include <worldpos_vertex>', `vec4 gw = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\ngw = instanceMatrix * gw;\n#endif\ngw = modelMatrix * gw; vGP = gw.xyz; vGN = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );\n#include <worldpos_vertex>` + (o.cuit ? '\n' + (o.cuit === 1 ? 'vCu = aCuit;' : `vCu = vec2( vGP.x + ${(DEMI.x + 4).toFixed(1)}, vGP.z + ${(DEMI.z + 4).toFixed(1)} ) / vec2( ${(TEXEL * ATLASOL.w).toFixed(4)}, ${(TEXEL * ATLASOL.h).toFixed(4)} );`) + ' vCu = vec2( vCu.x, 1. - vCu.y ) * uCuit;' : '') + (o.arme ? `\ngl_Position = uProjArme * mvPosition; gl_Position.z = ( gl_Position.z / gl_Position.w * .5 + .5 ) * .06 * gl_Position.w * 2. - gl_Position.w;` : ''));
    if (o.vsN) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vsN);
    if (o.vsP) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vsP);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGP; varying vec3 vGN; uniform sampler2D uBruit; uniform float uT;\n${o.cuit ? 'varying vec2 vCu; uniform sampler2D uCarteS, uCarteI;' : ''}\n${GLSL_GI}\nvec4 br( vec2 p ){ return texture2D( uBruit, p ); }\nfloat gSale = 0., gHum = 0.; uniform float uPluie;\n${o.mur || o.perce ? 'uniform vec4 uTrous[ 20 ]; uniform int uNT;' : ''}\n` + (o.fsPars || ''));
    const maps = `
  iblIrradiance_( );`;
    f = f.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  { vec3 wN = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix ); float ciel; vec3 E = giE( vGP, ${o.feuille ? 'normalize( wN + vec3( 0., .5, 0. ) )' : 'wN'}, ciel );${o.cuit ? `\n    if ( CUITE ) { vec3 c = texture2D( uCarteI, vCu ).rgb, gN = normalize( vGN ); gN *= sign( dot( gN, wN ) + 1e-4 ); vec3 d = texture( uGiB, ( vGP + wN * .55 - uGiO ) * uGiD ).xyz * 2. - 1.; E = ( c * c * 4. + vec3( .125, .117, .108 ) * ( 1. - ciel ) ) * uGiK * max( .4, 1. + 1.1 * dot( d, wN - gN ) + .35 * ( dot( wN, gN ) - 1. ) ); }` : ''}
    irradiance = PI * E; vec3 R = reflect( -geometryViewDir, geometryNormal ); R = transformDirectionByInverseViewMatrix( R, viewMatrix );
    vec4 loin = giA( vGP + wN * .5 + R * 1.6 ); float oc = smoothstep( .1, .8, min( loin.a, ciel * 1.6 ) ); if ( uPluie > 0. ) radiance = mix( radiance, vec3( dot( radiance, vec3( .3, .59, .11 ) ) ) * vec3( .86, .96, 1.1 ), uPluie * .85 ); radiance = mix( loin.rgb * .8, radiance, oc );${o.perso ? ' radiance = mix( vec3( dot( radiance, vec3( .3, .59, .11 ) ) ) * vec3( 1.06, 1., .92 ), radiance, .3 );' : ''} }`);
    if (o.mur) f = f.replace('#include <color_fragment>', `#include <color_fragment>
  { if ( uNT > 0 && vColor.a > .75 ) { float n = ( br( vec2( vGP.x + vGP.z, vGP.y ) * .21 ).r - .5 ) * .9 + ( br( vec2( vGP.x - vGP.z, vGP.y ) * 1.1 ).g - .5 ) * .35; for ( int i = 0; i < uNT; i ++ ) { float d = distance( vGP, uTrous[ i ].xyz ) / uTrous[ i ].w + n * .5; if ( d < 1. ) discard; diffuseColor.rgb *= mix( .35, 1., smoothstep( 1., 1.5, d ) ); } } }
  { vec2 q = abs( vGN.y ) > .6 ? vGP.xz : vec2( vGP.x + vGP.z, vGP.y ); vec4 a = br( q * .043 ), b = br( q * .31 + .3 ); float g = a.r * .65 + b.g * .35;
    diffuseColor.rgb *= .8 + .42 * g; float bas = ( 1. - smoothstep( .0, 1.5, vGP.y - .5 * b.r ) ) * step( abs( vGN.y ), .6 ); float coul = smoothstep( .5, .85, br( vec2( q.x * .55, q.y * .035 ) ).b ) * step( abs( vGN.y ), .6 );
    if ( uPluie > 0. ) { gHum = uPluie * smoothstep( .35, .8, giA( vGP + vGN * .7 ).a ) * ( .45 + .55 * smoothstep( -.1, .5, vGN.y ) ); diffuseColor.rgb *= 1. - .38 * gHum; }
    gSale = clamp( bas * .55 + coul * .28, 0., 1. ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .42, .38, .31 ), gSale );
    ${o.mousse ? `float mo = smoothstep( .35, .8, vGN.y * .8 + b.r * .7 - .45 ) * smoothstep( .35, .65, a.g ) + bas * smoothstep( .45, .7, b.b ) * .35; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .062, .083, .022 ) * ( .6 + b.g ), clamp( mo, 0., .85 ) * ${o.mousse.toFixed(2)} );` : ''} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, .95, gSale * .5 ); roughnessFactor = mix( roughnessFactor, .3, gHum * .7 );');
    if (o.perce) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n for ( int i = 0; i < uNT; i ++ ) if ( distance( vGP, uTrous[ i ].xyz ) < uTrous[ i ].w * 1.15 ) discard;');
    for (const [a, b] of o.rep || []) { if (!f.includes(a)) throw new Error('greffe absente ' + a); f = f.replace(a, b); }
    s.fragmentShader = f; };
  return m;
}

const img = async (b64, type, l, rap = 1) => { const b = new Blob([octets(b64)], { type }); try { return await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', ...(l ? { resizeWidth: l, resizeHeight: Math.round(l * rap), resizeQuality: 'medium' } : {}) }); } catch (e) { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } };
export const octets = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };

export async function charger(renderer, RES, Q, avance) {
  const T = {}, an = Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy()), noms = Object.keys(RES).filter(k => k.endsWith('.webp')); let n = 0;
  await Promise.all(noms.map(async k => { const ct = /^(carte|lsol)_/.test(k), i = await img(RES[k], 'image/webp', ct && Q.carte < 4096 ? Q.carte / (/_i\.webp$/.test(k) ? 2 : 1) : 0, k.startsWith('lsol') ? ATLASOL.h / ATLASOL.w : 1), t = new THREE.Texture(i); if (/^(carte|lsol)_s/.test(k)) t.format = THREE.RedFormat; t.flipY = !(i instanceof ImageBitmap); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ct ? 2 : an; t.colorSpace = /_c\.webp$/.test(k) ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; T[k.slice(0, -5)] = t; RES[k] = null; avance(++n / noms.length); }));
  // sol : quatre matières empilées dans deux textures en couches (une carte graphique n'accepte que 16 textures par matière)
  { const L = ['pave', 'boue', 'herbe', 'gravats'], S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), pile = (x, srgb) => { const a = new Uint8Array(S * S * 4 * L.length); L.forEach((k, i) => { const t = T[k + x]; g.setTransform(1, 0, 0, t.flipY ? -1 : 1, 0, t.flipY ? S : 0); g.drawImage(t.image, 0, 0, S, S); a.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); }); const t = new THREE.DataArrayTexture(a, S, S, L.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; }; T.solC = pile('_c', true); T.solN = pile('_n', false); }
  // sondes de lumière
  const c = JSON.parse(RES['cuisson.json']), g = c.gi, N = g.nx * g.ny * g.nz, B = RES['gi.bin']; RES['gi.bin'] = null;
  const vol = (o) => { const a = new Uint8Array(N * 4); for (let k = 0; k < g.nz; k++) for (let j = 0; j < g.ny; j++) a.set(B.subarray(o + (k * g.ny + j) * g.nx * 4, o + (k * g.ny + j) * g.nx * 4 + g.nx * 4), (k * g.ny + j) * g.nx * 4); const t = new THREE.Data3DTexture(a, g.nx, g.ny, g.nz); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  U.uGiA.value = vol(0); U.uGiB.value = vol(N * 4); U.uGiO.value.set(g.x0 - g.px / 2, g.y0 - g.py / 2, g.z0 - g.pz / 2); U.uGiD.value.set(1 / (g.nx * g.px), 1 / (g.ny * g.py), 1 / (g.nz * g.pz));
  U.uCarteS.value = T.carte_s || null; U.uCarteI.value = T.carte_i || null; T.cuisson = c;
  // bruit répétable, 4 canaux
  const S = 256, d = new Uint8Array(S * S * 4), al = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); }; for (let c2 = 0; c2 < 4; c2++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0, a = .5; for (let o = 0, f = 4 << (c2 === 3 ? 2 : 0); o < 5; o++, f *= 2) { const u = x / S * f, w = y / S * f, i = Math.floor(u), j = Math.floor(w), p = u - i, q = w - j, P = p * p * (3 - 2 * p), W = q * q * (3 - 2 * q), k = (a2, b2) => al((i + a2) % f, (j + b2) % f, c2 * 13 + o); v += a * ((k(0, 0) * (1 - P) + k(1, 0) * P) * (1 - W) + (k(0, 1) * (1 - P) + k(1, 1) * P) * W); a *= .5; } d[(y * S + x) * 4 + c2] = Math.min(255, v * 262); }
  const br = new THREE.DataTexture(d, S, S); br.wrapS = br.wrapT = THREE.RepeatWrapping; br.minFilter = THREE.LinearMipmapLinearFilter; br.magFilter = THREE.LinearFilter; br.generateMipmaps = true; br.anisotropy = 4; br.needsUpdate = true; U.uBruit.value = br; T.bruit = br;
  T.feuilles = feuillage(an); T.enseigne = enseignes(an); return T;
}

/* ------------------------------------------------ textures dessinées */
function feuillage(an) { const S = 512, c = document.createElement('canvas'); c.width = S * 2; c.height = S; const g = c.getContext('2d'); let s = 7; const r = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
  const feuille = (x, y, L, a, l, ty) => { g.save(); g.translate(x, y); g.rotate(a); const h = r(70, 96), W = L * (ty ? .48 : .3); const col = (k) => `hsl(${h + k * 3} ${r(34, 52)}% ${l * k}%)`; g.fillStyle = col(1); g.beginPath(); if (ty) { g.moveTo(0, 0); for (const [u, v] of [[.15, .9], [.35, .55], [.55, 1], [.72, .5], [1, 0], [.72, -.5], [.55, -1], [.35, -.55], [.15, -.9]]) g.lineTo(u * L, v * W); } else { g.moveTo(0, 0); g.quadraticCurveTo(L * .4, W * 1.25, L, 0); g.quadraticCurveTo(L * .4, -W * 1.25, 0, 0); } g.fill(); g.fillStyle = col(1.25); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .4, W * 1.1, L, 0); g.fill(); g.strokeStyle = `hsla(${h - 10} 40% ${l * 1.6}% / .6)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * .95, 0); g.stroke(); g.restore(); };
  for (let t = 0; t < 2; t++) { g.save(); g.beginPath(); g.rect(t * S, 0, S, S); g.clip(); g.translate(t * S + S / 2, S / 2); g.strokeStyle = '#2b2416'; for (let i = 0; i < 9; i++) { const a = r(0, 6.28); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * 90, Math.sin(a) * 90 - 20, Math.cos(a + .3) * 190, Math.sin(a + .3) * 190); g.stroke(); } for (let i = 0; i < 210; i++) { const q = i / 210, a = r(0, 6.28), d = Math.sqrt(r()) * 212 * (1 - q * .25); feuille(Math.cos(a) * d, Math.sin(a) * d, r(34, 58) * (t ? 1.15 : 1), a + r(-1.1, 1.1), 11 + q * 17 + r(-3, 3), t); } g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, an); // couleur de fond verte sous l'alpha nul, pour éviter les liserés noirs
  const d = g.getImageData(0, 0, S * 2, S); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = 44; d.data[i + 1] = 58; d.data[i + 2] = 22; d.data[i + 3] = 0; } const D = new THREE.DataTexture(new Uint8Array(d.data.buffer), S * 2, S); D.colorSpace = THREE.SRGBColorSpace; D.generateMipmaps = true; D.minFilter = THREE.LinearMipmapLinearFilter; D.magFilter = THREE.LinearFilter; D.anisotropy = Math.min(4, an); D.needsUpdate = true; return D; }
function enseignes(an) { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), H = 128; const L = [['BOULANGERIE', '#274a3c', '#e9d9a8'], ['CAFÉ DE LA PLACE', '#7a2420', '#f0dfb4'], ['MAIRIE', '#d8ccae', '#2a2a30'], ['ÉPICERIE · TABAC', '#22385c', '#ecd9a0'], ['VAUCOURT-SUR-VIRE', '#e6dfca', '#1d2b4a'], ['ST-LÔ  14 km', '#e6dfca', '#1d2b4a'], ['GARE DE VAUCOURT', '#1e3554', '#efe6cf']];
  L.forEach(([t, f, e], i) => { const y = i * H; g.fillStyle = f; g.fillRect(0, y, 1024, H); g.strokeStyle = e; g.globalAlpha = .8; g.lineWidth = 4; g.strokeRect(12, y + 10, 1000, H - 20); g.globalAlpha = 1; g.fillStyle = e; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${i < 4 || i > 5 ? 72 : 62}px "Times New Roman", Georgia, serif`; g.fillText(t, 512, y + H / 2 + 4, 940); for (let k = 0; k < 500; k++) { g.fillStyle = Math.random() < .5 ? f : 'rgba(60,50,40,.5)'; g.globalAlpha = Math.random() * .6; g.fillRect(Math.random() * 1024, y + Math.random() * H, 1 + Math.random() * 7, 1 + Math.random() * 3); } g.globalAlpha = 1; });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; return t; }

/* ------------------------------------------------ matières du décor */
export function matieres(T, Q) {
  const M = {}, std = (k, o, h) => { const m = new THREE.MeshStandardMaterial({ map: T[k + '_c'], normalMap: T[k + '_n'], roughnessMap: T[k + '_r'], vertexColors: true, ...o }); m.color.multiplyScalar(4); return (M[k] = habiller(m, { ...h, cuit: 1 })); };   // ×4 : les teintes sont rangées sur 0..1/4
  for (const [k, ns, mo] of [['moellon', 1.3, .9], ['pierre', 1.1, .7], ['crepi', .9, .35], ['taille', .7, .3], ['ardoise', 1, .9], ['tuile', 1, .8], ['brique', 1, .4], ['platre', .8, 0], ['pave', 1, .5]]) std(k, { color: k === 'ardoise' ? 0xb4b6bd : 0xffffff, normalScale: new THREE.Vector2(ns, ns), side: k === 'ardoise' ? THREE.DoubleSide : THREE.FrontSide }, { mur: 1, mousse: mo });
  for (const k of ['bois', 'boisclair', 'plancher', 'jute', 'ecorce']) std(k, { normalScale: new THREE.Vector2(1, 1) }, { mur: 1, mousse: k === 'ecorce' ? .7 : 0 });
  std('tole', { metalness: .25, roughness: .9 }, { mur: 1, mousse: 0 }); std('rouille', { metalness: .35, roughness: 1 }, { mur: 1, mousse: 0 });
  M.noir = habiller(new THREE.MeshStandardMaterial({ color: 0x050506, roughness: .9 }), { perce: 1 }); M.enseigne = habiller(new THREE.MeshStandardMaterial({ map: T.enseigne, roughness: .55 }), {});
  M.vitre = habiller(new THREE.MeshStandardMaterial({ color: 0x0a0d0e, roughness: .06, metalness: 0, transparent: true, opacity: .55, depthWrite: false }), { perce: 1 });
  return M;
}

export function matiereSol(T) {
  const u = { uCarteS: { value: T.lsol_s || null }, uCarteI: { value: T.lsol_i || null }, sC: { value: T.solC }, sN2: { value: T.solN }, uSol: { value: new THREE.Vector2(SOL.flaques, SOL.humidite) } };
  const m = new THREE.MeshStandardMaterial({ roughness: 1, color: 0xffffff });
  return habiller(m, { u, sol: 1, cuit: 2, vsPars: 'attribute vec3 poids; varying vec3 vPo;', vsP: 'vPo = poids;', fsPars: `varying vec3 vPo; precision highp sampler2DArray; uniform sampler2DArray sC, sN2; uniform vec2 uSol; vec3 sN; float sR, sFl;`,
    rep: [['#include <map_fragment>', `
  { vec2 p = vec2( vGP.x, -vGP.z ); float dist = length( vViewPosition ); vec4 A = br( p * .021 ), B = br( p * .17 );
    vec3 cP = texture( sC, vec3( p / 1.6, 0. ) ).rgb, cB = texture( sC, vec3( p / 2.6, 1. ) ).rgb, cG = texture( sC, vec3( p / 2., 3. ) ).rgb, cH = mix( texture( sC, vec3( p / 2.4, 2. ) ).rgb, texture( sC, vec3( p.yx / 5.3, 2. ) ).rgb, .45 );
    vec3 k = vec3( .2126, .7152, .0722 ); vec4 w = vec4( vPo, max( 0., 1. - vPo.x - vPo.y - vPo.z ) ); vec4 h = vec4( dot( cP, k ) * 1.5, dot( cB, k ) * 2.6, dot( cG, k ) * 2.4, dot( cH, k ) * 1.2 ); h = clamp( h, 0., 1. ) * .55 + w * 1.6; h *= step( .02, w ); float mx = max( max( h.x, h.y ), max( h.z, h.w ) ) - .22; h = max( h - mx, 0. ); h /= h.x + h.y + h.z + h.w;
    vec2 q = p; vec3 nP = texture( sN2, vec3( q / 1.6, 0. ) ).xyz * 2. - 1., nB = texture( sN2, vec3( q / 2.6, 1. ) ).xyz * 2. - 1., nG = texture( sN2, vec3( q / 2., 3. ) ).xyz * 2. - 1., nH = texture( sN2, vec3( q / 2.4, 2. ) ).xyz * 2. - 1.;
    cP *= mix( vec3( .84, .79, .72 ), vec3( .98, .91, .81 ), A.r ); cB = cB * vec3( 1.5, 1.35, 1.15 ); cG = cG * vec3( 2.1, 2.05, 2. ); cH *= mix( vec3( .36, .47, .2 ), vec3( .68, .66, .34 ), smoothstep( .35, .7, A.g ) );
    vec3 c = cP * h.x + cB * h.y + cG * h.z + cH * h.w; c *= .72 + .56 * ( A.b * .5 + B.r * .5 ); c = mix( c, c * vec3( .55, .5, .42 ), smoothstep( .5, .72, B.g ) * .5 * ( h.x + h.w ) );
    sN = normalize( vec3( ( nP * h.x * 1.25 + nB * h.y * 1.2 + nG * h.z * 1.3 + nH * h.w ).xy, 1. ) ); sR = .82 * h.x + .8 * h.y + .95 * h.z + .97 * h.w - dot( cP, k ) * .1;
    float fq = uSol.x + uPluie * .38, hq = max( uSol.y, uPluie * .95 ); float creux = 1. - clamp( h.x * dot( cP, k ) * 2.4 + h.y * dot( cB, k ) * 2., 0., 1. ); float mouil = A.a * .55 + br( p * .075 + .4 ).r * .45; sFl = smoothstep( .8 - .165 * fq, .85 - .15 * fq, mouil + creux * .07 ) * step( .001, fq ) * ( h.x + h.y ) * ( 1. - smoothstep( .1, .35, vGP.y ) ) * step( .9, vGN.y );
    float hum = clamp( sFl * 1.2 + smoothstep( .46, .7, mouil ) * hq * ( h.x + h.y ) + uPluie * .55, 0., 1. ); c *= mix( 1., .6, hum ); sR = mix( sR, .62, hum * .7 ); sR = mix( sR, .12, sFl ); sN = normalize( mix( sN, vec3( 0., 0., 1. ), sFl * .97 ) ); if ( uPluie > 0. && sFl > .01 && dist < 14. ) { vec2 gc = floor( p * 5. ), gf = fract( p * 5. ) - .5; float a0 = fract( sin( dot( gc, vec2( 12.9, 78.2 ) ) ) * 43758.5 ), t0 = fract( uT * 1.3 + a0 * 7. ); gf -= ( vec2( a0, fract( a0 * 17. ) ) - .5 ) * .5; float r0 = length( gf ); sN = normalize( sN + vec3( gf / max( r0, .02 ), 0. ) * sin( ( r0 - t0 * .4 ) * 60. ) * smoothstep( .07, 0., abs( r0 - t0 * .4 ) ) * ( 1. - t0 ) * .35 * uPluie * sFl ); }
    float hd = max( abs( vGP.x ) - ${(DEMI.x - 1).toFixed(1)}, abs( vGP.z ) - ${(DEMI.z - 1).toFixed(1)} ); if ( hd > 0. ) { vec2 ch = floor( vec2( p.x * .021 + .3 * sin( p.y * .013 ), p.y * .027 ) ); float v = fract( sin( dot( ch, vec2( 12.9, 78.2 ) ) ) * 43758.5 ); c = mix( c, mix( vec3( .1, .125, .035 ), vec3( .27, .22, .085 ), v ) * ( .7 + .6 * B.r ), smoothstep( 0., 24., hd ) ); sN = normalize( mix( sN, vec3( 0., 0., 1. ), smoothstep( 0., 24., hd ) ) ); }
    diffuseColor.rgb *= c; }`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = sR;'],
      ['#include <normal_fragment_maps>', `{ vec3 wn = normalize( vGN ); vec3 t = normalize( vec3( 1., 0., 0. ) - wn * wn.x ), b = cross( wn, t ); normal = normalize( ( viewMatrix * vec4( t * sN.x + b * sN.y + wn * sN.z, 0. ) ).xyz ); }`]] });
}

export function matiereFeuilles(T) {
  const vsPars = `attribute vec4 iA; attribute vec3 iN; attribute vec3 iB; varying vec2 vFu; varying float vFt;
vec3 fPos( vec3 p ){ float c = cos( iB.x ), s = sin( iB.x ); vec3 n = normalize( iN + vec3( .001 ) ), a = normalize( vec3( c, sin( iB.x * 3. ) * .5, s ) ), u = normalize( cross( n, a ) ), v = cross( u, n ); vec3 q = u * p.x + v * p.y + n * ( p.z + .18 * ( 1. - 2. * ( p.x * p.x + p.y * p.y ) ) ); float w = sin( uT * 1.7 + iA.x * .7 + iA.z * .5 ) + .5 * sin( uT * 4.3 + iA.x * 2.1 + p.x * 3. ); return iA.xyz + q * iA.w + vec3( w, .3 * w, w * .6 ) * uVent * iA.w; }`;
  const m = new THREE.MeshStandardMaterial({ map: T.feuilles, roughness: .78, side: THREE.DoubleSide, alphaTest: .42, alphaToCoverage: true });
  const uv = 'vFu = vec2( ( uv.x + step( .5, iB.y ) ) * .5, uv.y ); vFt = iB.z;';
  habiller(m, { feuille: 1, vsPars, vsN: 'objectNormal = normalize( iN );', vsP: 'transformed = fPos( position ); ' + uv, fsPars: 'varying vec2 vFu; varying float vFt;',
    rep: [['#include <map_fragment>', `{ vec4 t = texture2D( map, vFu ); float ml = max( 0., log2( length( fwidth( vFu * vec2( 1024., 512. ) ) ) ) ); t.a = clamp( t.a * ( 1. + ml * .28 ), 0., 1. ); diffuseColor *= t; diffuseColor.rgb *= vFt * mix( vec3( .78, .95, .7 ), vec3( 1.25, 1.1, .6 ), br( vGP.xz * .03 ).r ); }`],
      ['#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( transformNormalToView_( vGN ) );\n nonPerturbedNormal = normal;']] });
  const ob = m.onBeforeCompile; m.onBeforeCompile = s => { ob(s); s.fragmentShader = s.fragmentShader.replace('transformNormalToView_( vGN )', '( viewMatrix * vec4( vGN, 0. ) ).xyz'); };
  const d = new THREE.MeshDepthMaterial({ map: T.feuilles, alphaTest: .42, side: THREE.DoubleSide }); d.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uVent;\n' + vsPars).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = fPos( position ); ' + uv); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFu;').replace('#include <map_fragment>', 'diffuseColor *= texture2D( map, vFu );'); }; d.customProgramCacheKey = () => 'feuprof';
  return { m, d };
}
export function matiereHerbe() { const vsPars = `attribute vec4 iA; attribute vec3 iB; varying float vH; varying float vT;`;
  return habiller(new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide }), { feuille: 1, vsPars, vsN: 'objectNormal = normalize( vec3( position.x * .5, 1., position.z * .5 ) );', vsP: `{ float c = cos( iB.x ), s = sin( iB.x ); vec3 p = position; vH = p.y; vT = iB.y; p.xz = mat2( c, s, -s, c ) * p.xz; p *= vec3( iA.w, iA.w * iB.z, iA.w ); float w = sin( uT * 1.6 + iA.x * .5 + iA.z * .35 ) + .4 * sin( uT * 3.7 + iA.x * 1.9 ); p.x += ( w * .07 + .05 ) * vH * vH; p.z += w * .04 * vH * vH; transformed = iA.xyz + p; }`, fsPars: 'varying float vH; varying float vT;',
    rep: [['#include <map_fragment>', 'diffuseColor.rgb = mix( vec3( .035, .05, .014 ), mix( vec3( .17, .21, .05 ), vec3( .42, .34, .13 ), vT ), vH * .9 + .1 );'], ['#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( ( viewMatrix * vec4( vGN, 0. ) ).xyz ); nonPerturbedNormal = normal;']] }); }

/* ------------------------------------------------ ciel : photo HDR CC0 (Poly Haven « evening_road_01_puresky »), tournée vers notre soleil */
export function ciel(renderer, T) {
  const rot = (Math.atan2(SOLEIL.z, SOLEIL.x) - (.6074 - .5) * 2 * Math.PI) / (2 * Math.PI), t = T.ciel; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  const fs = (env) => `varying vec3 vD; uniform sampler2D uC, uBruit; uniform float uR, uT, uPluie, uEclair; uniform vec3 uS; ${env ? '' : ''}
void main(){ vec3 d = normalize( vD ); float y = max( d.y, -.002 ); float e = asin( min( y, 1. ) ) / PI_; vec2 uv = vec2( fract( atan( d.z, d.x ) / ( 2. * PI_ ) + .5 - uR ), 1. - ( .5 - e ) / ( 264. / 512. ) );
  vec2 dt = ( texture2D( uBruit, uv * vec2( 9., 3.2 ) ).rg - .5 ) * vec2( .006, .014 ) * smoothstep( .02, .2, d.y ); ${env ? 'dt *= 0.;' : ''} vec3 c = texture2D( uC, uv + dt ).rgb; c *= c * 8.; ${env ? 'c = min( c, vec3( 6. ) );' : 'float l = dot( c, vec3( .333 ) ); c *= 1. + ( texture2D( uBruit, uv * vec2( 22., 8. ) + dt * 3. ).b - .5 ) * .22 * smoothstep( .5, 1.5, l );'}
  ${env ? '' : 'if ( uPluie > 0. ) { vec2 w = d.xz / ( .25 + max( d.y, 0. ) ); float nu = texture2D( uBruit, w * .05 + uT * .004 ).r * .6 + texture2D( uBruit, w * .17 - uT * .006 ).g * .4; c = mix( c, mix( vec3( .17, .2, .245 ), vec3( .46, .5, .55 ), nu ) * ( .72 + .4 * smoothstep( .35, 0., d.y ) ) * ( 1. + uEclair * 5. * nu ), min( 1., uPluie * 1.3 ) ); }'} vec3 sol = vec3( .2, .19, .11 ); c = mix( c, sol, smoothstep( 0., -.06, d.y ) ); float s = max( dot( d, uS ), 0. ); ${env ? '' : 'c += vec3( 1., .72, .42 ) * ( pow( s, 900. ) * 5. + pow( s, 40. ) * .5 + pow( s, 7. ) * .22 ) * max( 0., 1. - uPluie * 1.4 );'} gl_FragColor = vec4( c, 1. ); }`.replace(/PI_/g, '3.14159265');
  const mk = env => new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uC: { value: t }, uBruit: U.uBruit, uT: U.uT, uPluie: U.uPluie, uEclair: U.uEclair, uR: { value: rot }, uS: { value: SOLEIL } }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ); gl_Position.z = gl_Position.w * .99999; }', fragmentShader: fs(env) }));
  const s2 = new THREE.Scene(); s2.add(mk(true)); const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(s2, 0, 1, 1000).texture; pm.dispose(); const dome = mk(false); dome.frustumCulled = false; dome.renderOrder = -10; return { dome, env };
}
