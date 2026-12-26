/* Bloom conservant l'énergie (mélange, pas addition) et exposition
   automatique. Moyenne de Karis au premier sous-échantillonnage, sinon un
   pixel très brillant isolé produit une étoile scintillante. */

import * as THREE from 'three';
import { createPass, makeTarget } from './pass.js';

const DOWN = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uKaris;

float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 kw(vec3 c){ return c / (1.0 + luma(c)); }

void main(){
  vec2 t = uTexel;
  vec3 a = texture2D(tSrc, vUv + vec2(-2.0, 2.0)*t).rgb;
  vec3 b = texture2D(tSrc, vUv + vec2( 0.0, 2.0)*t).rgb;
  vec3 c = texture2D(tSrc, vUv + vec2( 2.0, 2.0)*t).rgb;
  vec3 d = texture2D(tSrc, vUv + vec2(-2.0, 0.0)*t).rgb;
  vec3 e = texture2D(tSrc, vUv).rgb;
  vec3 f = texture2D(tSrc, vUv + vec2( 2.0, 0.0)*t).rgb;
  vec3 g = texture2D(tSrc, vUv + vec2(-2.0,-2.0)*t).rgb;
  vec3 h = texture2D(tSrc, vUv + vec2( 0.0,-2.0)*t).rgb;
  vec3 i = texture2D(tSrc, vUv + vec2( 2.0,-2.0)*t).rgb;
  vec3 j = texture2D(tSrc, vUv + vec2(-1.0, 1.0)*t).rgb;
  vec3 k = texture2D(tSrc, vUv + vec2( 1.0, 1.0)*t).rgb;
  vec3 l = texture2D(tSrc, vUv + vec2(-1.0,-1.0)*t).rgb;
  vec3 m = texture2D(tSrc, vUv + vec2( 1.0,-1.0)*t).rgb;
  vec3 r;
  if (uKaris > 0.5) {
    vec3 g0 = (j+k+l+m) * 0.25;
    vec3 g1 = (a+b+d+e) * 0.25;
    vec3 g2 = (b+c+e+f) * 0.25;
    vec3 g3 = (d+e+g+h) * 0.25;
    vec3 g4 = (e+f+h+i) * 0.25;
    r = kw(g0)*0.5 + kw(g1)*0.125 + kw(g2)*0.125 + kw(g3)*0.125 + kw(g4)*0.125;
  } else {
    r = e*0.125 + (a+c+g+i)*0.03125 + (b+d+f+h)*0.0625 + (j+k+l+m)*0.125;
  }
  gl_FragColor = vec4(r, 1.0);
}`;

const UP = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uRadius;
void main(){
  vec2 t = uTexel * uRadius;
  vec3 s = texture2D(tSrc, vUv + vec2(-1.0, 1.0)*t).rgb * 1.0
         + texture2D(tSrc, vUv + vec2( 0.0, 1.0)*t).rgb * 2.0
         + texture2D(tSrc, vUv + vec2( 1.0, 1.0)*t).rgb * 1.0
         + texture2D(tSrc, vUv + vec2(-1.0, 0.0)*t).rgb * 2.0
         + texture2D(tSrc, vUv).rgb * 4.0
         + texture2D(tSrc, vUv + vec2( 1.0, 0.0)*t).rgb * 2.0
         + texture2D(tSrc, vUv + vec2(-1.0,-1.0)*t).rgb * 1.0
         + texture2D(tSrc, vUv + vec2( 0.0,-1.0)*t).rgb * 2.0
         + texture2D(tSrc, vUv + vec2( 1.0,-1.0)*t).rgb * 1.0;
  gl_FragColor = vec4(s / 16.0, 1.0);
}`;

export function createBloom(ctx, levels = 5) {
  const mips = [];
  for (let i = 0; i < levels; i++) mips.push(makeTarget(1, 1));
  const down = createPass(DOWN, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uKaris: { value: 0 } });
  const up = createPass(UP, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uRadius: { value: 1.0 } });
  up.material.blending = THREE.AdditiveBlending;
  let W = 1, H = 1;

  return {
    get texture() { return mips[0].texture; },
    setSize(w, h) {
      W = w; H = h;
      for (let i = 0; i < levels; i++) {
        mips[i].setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1)));
      }
    },
    render(renderer, srcTexture) {
      let src = srcTexture, sw = W, sh = H;
      for (let i = 0; i < levels; i++) {
        down.uniforms.tSrc.value = src;
        down.uniforms.uTexel.value.set(1 / sw, 1 / sh);
        down.uniforms.uKaris.value = i === 0 ? 1 : 0;
        down.render(renderer, mips[i]);
        src = mips[i].texture;
        sw = Math.max(1, W >> (i + 1)); sh = Math.max(1, H >> (i + 1));
      }
      for (let i = levels - 1; i > 0; i--) {
        const w = Math.max(1, W >> (i + 1)), h = Math.max(1, H >> (i + 1));
        up.uniforms.tSrc.value = mips[i].texture;
        up.uniforms.uTexel.value.set(1 / w, 1 / h);
        up.render(renderer, mips[i - 1]);
      }
    },
    dispose() { for (const m of mips) m.dispose(); }
  };
}

/* ------------------------------------------------- exposition automatique */

const LUM = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc;
void main(){
  vec3 c = texture2D(tSrc, vUv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // mesure pondérée au centre
  vec2 d = vUv - 0.5;
  float w = exp(-dot(d, d) * 4.0);
  gl_FragColor = vec4(log(max(l, 1e-4)) * w, w, 0.0, 1.0);
}`;

const REDUCE = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uTexel;
void main(){
  vec2 acc = vec2(0.0);
  for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) {
    vec2 uv = (vec2(float(x), float(y)) + 0.5) / 8.0;
    acc += texture2D(tSrc, uv).xy;
  }
  gl_FragColor = vec4(acc / 64.0, 0.0, 1.0);
}`;

const ADAPT = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tLum;
uniform sampler2D tPrev;
uniform float uDt;
void main(){
  vec2 s = texture2D(tLum, vec2(0.5)).xy;
  float avgLog = s.x / max(s.y, 1e-4);
  float avg = exp(avgLog);
  float target = clamp(0.16 / max(avg, 1e-4), 0.55, 1.35);
  float prev = texture2D(tPrev, vec2(0.5)).x;
  if (prev <= 0.0) prev = target;
  float k = 1.0 - exp(-uDt / 1.5);      // adaptation sur ~1,5 s
  gl_FragColor = vec4(mix(prev, target, k), 0.0, 0.0, 1.0);
}`;

export function createExposure(ctx) {
  const lum = makeTarget(64, 64);
  const red = makeTarget(1, 1);
  const a = makeTarget(1, 1), b = makeTarget(1, 1);
  let flip = 0, last = a;
  const pLum = createPass(LUM, { tSrc: { value: null } });
  const pRed = createPass(REDUCE, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2(1 / 64, 1 / 64) } });
  const pAdapt = createPass(ADAPT, { tLum: { value: null }, tPrev: { value: null }, uDt: { value: 0.016 } });
  return {
    get texture() { return last.texture; },
    render(renderer, srcTexture, dt) {
      pLum.uniforms.tSrc.value = srcTexture;
      pLum.render(renderer, lum);
      pRed.uniforms.tSrc.value = lum.texture;
      pRed.render(renderer, red);
      // ping-pong : on lit l'exposition de l'image précédente, on écrit l'autre
      const dst = flip ? b : a, src = flip ? a : b;
      pAdapt.uniforms.tLum.value = red.texture;
      pAdapt.uniforms.tPrev.value = src.texture;
      pAdapt.uniforms.uDt.value = Math.min(0.1, dt);
      pAdapt.render(renderer, dst);
      last = dst; flip ^= 1;
    },
    dispose() { lum.dispose(); red.dispose(); a.dispose(); b.dispose(); }
  };
}
