/* Composite final : occlusion, bloom, exposition, courbe de tons, étalonnage,
   vignette, aberration chromatique, grain, netteté, tramage — puis FXAA.
   Une seule direction de couleur pour tout le jeu : ombres froides, hautes
   lumières chaudes, noirs légèrement relevés (méthode §5.8). */

import * as THREE from 'three';
import { createPass, makeTarget } from './pass.js';

const COMPOSITE = /* glsl */`
precision highp float;
#include <tonemapping_pars_fragment>
varying vec2 vUv;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler2D tAO;
uniform sampler2D tExp;
uniform vec2 uTexel;
uniform float uBloom;
uniform float uAO;
uniform float uCA;
uniform float uVignette;
uniform float uGrain;
uniform float uSharpen;
uniform float uTime;
uniform float uManualExp;
uniform float uAgx;
uniform float uFade;

float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main(){
  vec2 uv = vUv;
  vec2 d = uv - 0.5;
  float r2 = dot(d, d);

  // aberration chromatique : séparation radiale, nulle au centre
  vec3 col;
  if (uCA > 0.0) {
    vec2 off = d * uCA * r2 * 4.0;
    col.r = texture2D(tScene, uv + off).r;
    col.g = texture2D(tScene, uv).g;
    col.b = texture2D(tScene, uv - off).b;
  } else {
    col = texture2D(tScene, uv).rgb;
  }

  // netteté légère (masque flou soustrait), avant la courbe de tons
  if (uSharpen > 0.0) {
    vec3 blur = (
      texture2D(tScene, uv + vec2( uTexel.x, 0.0)).rgb +
      texture2D(tScene, uv + vec2(-uTexel.x, 0.0)).rgb +
      texture2D(tScene, uv + vec2(0.0,  uTexel.y)).rgb +
      texture2D(tScene, uv + vec2(0.0, -uTexel.y)).rgb) * 0.25;
    col += (col - blur) * uSharpen;
  }

  // occlusion : elle appartient à l'ambiante, on la relâche sur les pixels très éclairés
  if (uAO > 0.0) {
    float ao = texture2D(tAO, uv).x;
    float lit = smoothstep(0.55, 2.2, luma(col));
    ao = mix(ao, 1.0, lit * 0.85);
    col *= mix(1.0, ao, uAO);
  }

  // bloom : mélange, pas addition — l'énergie totale est conservée
  if (uBloom > 0.0) {
    vec3 b = texture2D(tBloom, uv).rgb;
    col = mix(col, b, uBloom);
  }

  float autoExp = texture2D(tExp, vec2(0.5)).x;
  col *= max(0.05, autoExp) * uManualExp;

  // courbe de tons : ACES tirée vers AgX pour que les hautes lumières
  // partent vers le blanc au lieu de saturer
  vec3 aces = ACESFilmicToneMapping(col);
  vec3 agx  = AgXToneMapping(col);
  col = mix(aces, agx, uAgx);

  // étalonnage : ombres froides, hautes lumières chaudes, courbe en S douce
  float l = luma(col);
  col = mix(col, col * vec3(0.90, 0.98, 1.12), (1.0 - smoothstep(0.0, 0.45, l)) * 0.55);
  col = mix(col, col * vec3(1.07, 1.01, 0.92), smoothstep(0.55, 1.0, l) * 0.5);
  col = clamp(col, 0.0, 1.0);
  col = col * col * (3.0 - 2.0 * col) * 0.35 + col * 0.65;   // S douce
  col = col * 0.985 + 0.012;                                  // noirs relevés

  // vignette
  col *= 1.0 - uVignette * smoothstep(0.18, 0.95, r2 * 2.1);

  // grain pondéré par la luminance (invisible dans les hautes lumières)
  if (uGrain > 0.0) {
    float g = hash(gl_FragCoord.xy + uTime * 37.0) - 0.5;
    col += g * uGrain * (1.0 - smoothstep(0.2, 0.9, luma(col)));
  }

  col *= uFade;

  // sRGB + tramage ordonné contre les bandes dans les dégradés
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  float dith = (hash(gl_FragCoord.xy * 0.37) - 0.5) / 255.0;
  gl_FragColor = vec4(col + dith, 1.0);
}`;

const FXAA = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uTexel;
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec2 t = uTexel;
  vec3 rgbNW = texture2D(tSrc, vUv + vec2(-1.0,-1.0)*t).rgb;
  vec3 rgbNE = texture2D(tSrc, vUv + vec2( 1.0,-1.0)*t).rgb;
  vec3 rgbSW = texture2D(tSrc, vUv + vec2(-1.0, 1.0)*t).rgb;
  vec3 rgbSE = texture2D(tSrc, vUv + vec2( 1.0, 1.0)*t).rgb;
  vec3 rgbM  = texture2D(tSrc, vUv).rgb;
  float lNW = luma(rgbNW), lNE = luma(rgbNE), lSW = luma(rgbSW), lSE = luma(rgbSE), lM = luma(rgbM);
  float lMin = min(lM, min(min(lNW,lNE), min(lSW,lSE)));
  float lMax = max(lM, max(max(lNW,lNE), max(lSW,lSE)));
  if (lMax - lMin < max(0.0312, lMax * 0.125)) { gl_FragColor = vec4(rgbM, 1.0); return; }
  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
  float red = max((lNW + lNE + lSW + lSE) * 0.25 * 0.5, 1.0/128.0);
  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
  dir = clamp(dir * rcp, -8.0, 8.0) * t;
  vec3 a = 0.5 * (texture2D(tSrc, vUv + dir * (1.0/3.0 - 0.5)).rgb +
                  texture2D(tSrc, vUv + dir * (2.0/3.0 - 0.5)).rgb);
  vec3 b = a * 0.5 + 0.25 * (texture2D(tSrc, vUv - dir * 0.5).rgb +
                             texture2D(tSrc, vUv + dir * 0.5).rgb);
  float lB = luma(b);
  gl_FragColor = vec4((lB < lMin || lB > lMax) ? a : b, 1.0);
}`;

export function createComposite(ctx) {
  const comp = createPass(COMPOSITE, {
    tScene: { value: null }, tBloom: { value: null }, tAO: { value: null }, tExp: { value: null },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uBloom: { value: 0.065 }, uAO: { value: 1.0 }, uCA: { value: 0.0013 },
    uVignette: { value: 0.26 }, uGrain: { value: 0.02 }, uSharpen: { value: 0.3 },
    uTime: { value: 0 }, uManualExp: { value: 1.0 }, uAgx: { value: 0.25 }, uFade: { value: 1 },
    toneMappingExposure: { value: 1.0 }
  });
  const fxaa = createPass(FXAA, {
    tSrc: { value: null }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }
  });
  let ldr = makeTarget(1, 1, { type: THREE.UnsignedByteType });
  return {
    comp, fxaa,
    setSize(w, h) {
      comp.uniforms.uTexel.value.set(1 / w, 1 / h);
      fxaa.uniforms.uTexel.value.set(1 / w, 1 / h);
      ldr.setSize(w, h);
    },
    render(renderer, useFxaa) {
      if (useFxaa) {
        comp.render(renderer, ldr);
        fxaa.uniforms.tSrc.value = ldr.texture;
        fxaa.render(renderer, null);
      } else {
        comp.render(renderer, null);
      }
    },
    dispose() { ldr.dispose(); }
  };
}
