/* Tenue, peau, cheveux et visage : une seule matière par joueur, donc un seul
   appel de rendu. Les motifs sont calculés dans le repère du corps au repos
   (taille = 1) : ils collent au tissu et restent nets de près. */

import * as THREE from 'three';
import { cv, tex } from './materials.js';

const PATTERN = { plain: 0, stripes: 1, hoops: 2, sash: 3, demi: 4, half: 4 };
const col = (c) => new THREE.Color(c);

/* Numéro et nom, en blanc sur transparent : teintés dans le shader. */
export function printTexture(num, name, size = 256) {
  const c = cv(size, size), x = c.getContext('2d'), S = size / 256;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  x.font = '900 ' + 150 * S + 'px Arial Narrow, Arial'; x.fillText(String(num), size / 2, 158 * S, 200 * S);
  x.font = '800 ' + 40 * S + 'px Arial Narrow, Arial'; x.fillText(String(name || '').toUpperCase().slice(0, 11), size / 2, 42 * S, 232 * S);
  return tex(c, { srgb: false, aniso: 8 });
}
const blank = (() => { let t = null; return () => t || (t = tex(cv(4, 4), { srgb: false })); })();

// distance à la lisière des cheveux (même formule que tools/modele/corps.py)
const EDGE = /* glsl */`
  float hairEdge(vec3 p){ float z = p.z - (0.0275); return p.y - (.957 - clamp((.045 - z) / .05, 0., 1.) * .028 - clamp((-.012 - z) / .04, 0., 1.) * .036); }`;
const NOISE = /* glsl */`
  float h31(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

export function createKit(o) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
  const U = m.userData.u = {
    uSkin: { value: col(o.skin) }, uShirt: { value: col(o.shirt) }, uAccent: { value: col(o.accent) }, uShorts: { value: col(o.shorts) },
    uShoes: { value: col(o.shoes) }, uHair: { value: col(o.hair) }, uPrint: { value: printTexture(o.num, o.name, o.size) }, uFace: { value: blank() },
    // x : motif · y : photo présente · z : gants · w : coupe (0 rasé, 1 court, 2 volume, 3 crête)
    uOpt: { value: new THREE.Vector4(PATTERN[o.pattern] || 0, 0, o.gloves ? 1 : 0, o.cut) }
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float region;\nvarying vec3 vRp;\nvarying vec3 vRn;\nvarying float vReg;\nuniform vec4 uOpt;' + EDGE)
      .replace('#include <begin_vertex>', /* glsl */`
        vec3 transformed = position;
        vRp = position; vRn = normal; vReg = region;
        if (region > 4.5 && region < 5.5) {                    // épaisseur des cheveux selon la coupe
          float top = smoothstep(.955, .985, position.y);
          float k = uOpt.w < .5 ? .0014 : uOpt.w < 1.5 ? .002 : uOpt.w < 2.5 ? .006 + .012 * top : -.001 + .034 * top * smoothstep(.022, .004, abs(position.x));
          transformed += normal * mix(-.0042, k, smoothstep(.0, .016, hairEdge(position)));
        }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRp;\nvarying vec3 vRn;\nvarying float vReg;\nuniform vec4 uOpt;\nuniform vec3 uSkin, uShirt, uAccent, uShorts, uShoes, uHair;\nuniform sampler2D uPrint, uFace;\n' + EDGE + NOISE)
      .replace('#include <map_fragment>', /* glsl */`
        vec3 P = vRp, Nr = normalize(vRn);
        float ax = abs(P.x), rgh = .8, fold = 0.;
        // les peaux claires brûlent sous les projecteurs : on les retient et on les réchauffe
        vec3 C = uSkin * mix(vec3(1.), vec3(.86,.74,.68), smoothstep(.25,.85, dot(uSkin, vec3(.3,.59,.11))));
        int R = int(vReg + .5);
        float lum = dot(uShirt, vec3(.3,.59,.11));
        vec3 ink = lum > .42 ? vec3(.02,.025,.035) : vec3(.92);
        if (R == 0) {
          C *= .93 + .14 * n3(P * 90.); rgh = .56;
          if (P.y > .84) {
            float front = smoothstep(.15, .5, Nr.z);
            if (uOpt.y < .5) {                                    // visage peint sur le relief
              C = mix(C, C * vec3(1.05,.72,.68), .35 * smoothstep(.022,.0,length(vec2(ax - .026, P.y - .915))) * front);
              float lip = smoothstep(.0055,.0025, abs(P.y - .9025)) * smoothstep(.0165,.011, ax) * step(.075, P.z);
              C = mix(C, C * vec3(.82,.42,.40), lip * .8);
              float brow = smoothstep(.0027,.0012, abs(P.y - .9508 + (ax - .017) * (ax - .017) * 9.)) * smoothstep(.006,.009, ax) * smoothstep(.032,.028, ax) * step(.05, P.z);
              C = mix(C, min(uHair, vec3(.25,.18,.12)) * .6, brow * .8);
              float shave = smoothstep(.0,.012, .9 - P.y) * smoothstep(.862,.872,P.y) * smoothstep(.0,.3,Nr.z);
              C = mix(C, C * .84, shave * .5);
            }
          }
          float palm = smoothstep(.385,.395, ax);
          if (uOpt.z > .5 && palm > 0.) { C = mix(C, vec3(.85,.87,.84), palm); C = mix(C, uAccent * .6, palm * step(ax, .40)); rgh = .62; }
        } else if (R == 1) {
          C = uShirt;
          float arm = clamp((ax - .098) / .10, 0., 1.);
          if (uOpt.x > .5 && uOpt.x < 1.5) C = mix(C, uAccent, smoothstep(.0045,.0025, abs(fract(P.x / .044 + .5) - .5) * .044 - .0065 + .0035));
          else if (uOpt.x > 1.5 && uOpt.x < 2.5) C = mix(C, uAccent, smoothstep(-.001,.001, abs(fract(P.y / .076) - .5) * .076 - .019) * (1. - arm));
          else if (uOpt.x > 2.5 && uOpt.x < 3.5) C = mix(C, uAccent, smoothstep(.024,.022, abs((P.x * .75 + (P.y - .69) * .66))) * (1. - arm));
          else if (uOpt.x > 3.5) C = mix(C, uAccent, smoothstep(-.001,.001, P.x));
          // col et poignets
          float neck = smoothstep(.047,.044, length(vec2(P.x, (P.z + .012) * .9))) * step(.80, P.y);
          C = mix(C, uAccent, neck);
          // numéro et nom au dos, petit numéro sur le cœur
          vec2 b = vec2(.5 - P.x / .19, (P.y - .598) / .205);
          float pr = Nr.z < -.05 && all(greaterThan(b, vec2(0.))) && all(lessThan(b, vec2(1.))) ? texture2D(uPrint, b).a : 0.;
          vec2 f = vec2(.5 + (P.x - .038) / .058, (P.y - .715) / .058 - .02);
          if ((uOpt.x < .5 || (uOpt.x > 2.5 && uOpt.x < 3.5)) && Nr.z > .2 && all(greaterThan(f, vec2(0.))) && f.x < 1. && f.y < .76) pr = max(pr, texture2D(uPrint, f).a);
          if (uOpt.x > .5 && uOpt.x < 1.5 && Nr.z < 0.) { vec2 q = abs(b - vec2(.5,.45)); C = mix(C, uShirt, step(max(q.x * .9, q.y * .75), .42)); }
          C = mix(C, ink, pr);
          C *= .97 + .06 * step(.5, fract(P.y * 420.)) * step(.5, fract((P.x + P.z) * 420.));
          fold = (n3(vec3(P.x * 26., P.y * 13. + P.x * 9., P.z * 24.)) - .5) * smoothstep(.80,.66,P.y) + (n3(P * 46.) - .5) * .35;
          rgh = .86;
        } else if (R == 2) {
          C = uShorts;
          C = mix(C, uAccent, smoothstep(.0068,.0058, abs(P.z + .004)) * step(.4, abs(Nr.x)) * step(P.y, .55));
          fold = (n3(vec3(P.x * 34., P.y * 12., P.z * 34.)) - .5) * .9; rgh = .82;
        } else if (R == 3) {
          C = uAccent * .94;
          float y = P.y; C = mix(C, uShirt, step(.226, y) * step(y, .234) + step(.241, y) * step(y, .249));
          C *= .92 + .10 * step(.5, fract(y * 260.)); rgh = .92;
        } else if (R == 4) {
          C = uShoes; rgh = .30;
          float side = smoothstep(.004,.0025, abs(fract((P.z - P.y * .8) / .018) - .5) * .018 - .0015) * step(.4, abs(Nr.x)) * step(.012, P.y) * step(P.y, .034) * step(-.02, P.z) * step(P.z, .035);
          C = mix(C, mix(vec3(.9), uAccent, .4), side);
          C = mix(C, dot(uShoes, vec3(.33)) > .5 ? vec3(.05) : vec3(.82), smoothstep(.0068,.0055, P.y));
        } else if (R == 5) {
          float s = n3(vec3(P.x * 420., P.y * 60., P.z * 90.));
          C = uHair * (.62 + .6 * s); rgh = .52;
          float g = hairEdge(P) + (n3(vec3(P.x * 500., P.y * 40., P.z * 160.)) - .5) * .010;
          vec3 sk = uSkin * .97;
          if (uOpt.w < .5) C = mix(sk, uHair, .5) * (.85 + .3 * n3(P * 600.));
          C = mix(sk, C, smoothstep(.0, .007, g));
        } else if (R == 6) {
          float d = length(vec2(ax - .0172, P.y - .9372));
          C = mix(vec3(.80,.79,.77), vec3(.16,.09,.05), smoothstep(.0052,.0046, d));
          C = mix(C, vec3(.008), smoothstep(.0026,.0021, d)); rgh = .22;
        }
        // photo : projetée de face sur le relief, fondue vers les tempes
        if (uOpt.y > .5 && (R == 0 || R == 6 || R == 5)) {
          vec2 fuv = vec2(.5 + P.x / .094, (P.y - .862) / .130);
          vec2 e = (fuv - .5) * 2.;
          float a = smoothstep(1., .72, length(e * vec2(1.05 + .35 * max(0., -e.y), 1.))) * (R == 6 ? 1. : smoothstep(.02,.34, Nr.z)) * step(.03, P.z);
          C = mix(C, texture2D(uFace, fuv).rgb, a); rgh = mix(rgh, .62, a);
        }
        diffuseColor.rgb = C * (1. + fold * .16);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rgh;')
      // plis du tissu : la hauteur est dérivée à l'écran, sans texture
      .replace('#include <normal_fragment_maps>', /* glsl */`
        #include <normal_fragment_maps>
        if (R == 1 || R == 2) {
          vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition);
          float hh = fold * .055, det = dot(dx, cross(dy, normal));
          vec3 g = sign(det) * (clamp(dFdx(hh), -.01, .01) * cross(dy, normal) + clamp(dFdy(hh), -.01, .01) * cross(normal, dx));
          vec3 nn = abs(det) * normal + g; float nl = dot(nn, nn);
          if (nl > 1e-20) normal = nn / sqrt(nl);
        }`);
    // un pixel invalide contaminerait tout le halo lumineux
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'if (!(dot(outgoingLight, vec3(1.)) >= 0.)) outgoingLight = vec3(0.);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'pf-tenue';
  return m;
}
export function setFace(m, canvas, skin, hair) {
  const u = m.userData.u;
  if (u.uOpt.value.y) u.uFace.value.dispose();
  u.uFace.value = tex(canvas, { aniso: 8 }); u.uOpt.value.y = 1; u.uSkin.value.set(skin); if (hair) u.uHair.value.set(hair);
}
export function disposeKit(m) { const u = m.userData.u; u.uPrint.value.dispose(); if (u.uOpt.value.y) u.uFace.value.dispose(); m.dispose(); }
