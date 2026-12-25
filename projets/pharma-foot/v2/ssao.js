/* Occlusion ambiante en demi-résolution, remontée bilatérale guidée par la
   profondeur. L'occlusion appartient à la lumière ambiante : le composite
   l'atténue sur les pixels fortement éclairés (méthode §5.4). */

import * as THREE from 'three';
import { createPass, makeTarget } from './pass.js';

const AO_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tDepth;
uniform vec2 uRes;            // résolution de la passe
uniform float uNear, uFar;
uniform mat4 uProjInv;
uniform float uRadius, uIntensity, uBias;

const vec2 DISK[12] = vec2[12](
  vec2( 0.8090, 0.5878), vec2(-0.3090, 0.9511), vec2(-1.0000, 0.0000),
  vec2(-0.3090,-0.9511), vec2( 0.8090,-0.5878), vec2( 0.4045, 0.2939),
  vec2(-0.1545, 0.4755), vec2(-0.5000, 0.0000), vec2(-0.1545,-0.4755),
  vec2( 0.4045,-0.2939), vec2( 0.2500, 0.6000), vec2(-0.6000,-0.2500)
);

float ign(vec2 p){ return fract(52.9829189 * fract(0.06711056*p.x + 0.00583715*p.y)); }

vec3 viewPos(vec2 uv, float d){
  vec4 c = vec4(uv*2.0-1.0, d*2.0-1.0, 1.0);
  vec4 v = uProjInv * c;
  return v.xyz / v.w;
}

void main(){
  float d = texture2D(tDepth, vUv).x;
  if (d >= 0.9999) { gl_FragColor = vec4(1.0); return; }
  vec3 p = viewPos(vUv, d);

  // normale reconstruite à partir de voisins explicites : les dérivées
  // dFdx/dFdy sautent d'un bloc 2x2 à l'autre et ajoutent leur propre trame
  vec2 tx = 1.0 / uRes;
  vec3 px = viewPos(vUv + vec2(tx.x, 0.0), texture2D(tDepth, vUv + vec2(tx.x, 0.0)).x);
  vec3 py = viewPos(vUv + vec2(0.0, tx.y), texture2D(tDepth, vUv + vec2(0.0, tx.y)).x);
  vec3 n = normalize(cross(px - p, py - p));
  if (n.z < 0.0) n = -n;

  float rot = ign(gl_FragCoord.xy) * 6.2831853;
  float cr = cos(rot), sr = sin(rot);
  float radiusPx = uRadius / max(0.2, -p.z);

  float occ = 0.0;
  for (int i = 0; i < 12; i++) {
    vec2 o = DISK[i];
    o = vec2(o.x*cr - o.y*sr, o.x*sr + o.y*cr) * radiusPx;
    vec2 suv = vUv + o;
    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
    float sd = texture2D(tDepth, suv).x;
    vec3 sp = viewPos(suv, sd);
    vec3 dv = sp - p;
    float len = length(dv);
    if (len < 1e-4) continue;
    float ndl = max(0.0, dot(n, dv / len) - uBias);
    float range = smoothstep(0.0, 1.0, uRadius / max(len, 1e-4));
    occ += ndl * range;
  }
  occ = 1.0 - clamp(occ / 12.0 * uIntensity, 0.0, 1.0);
  gl_FragColor = vec4(occ, d, 0.0, 1.0);
}`;

const BLUR_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tAO;
uniform vec2 uDir;            // (1/w, 0) puis (0, 1/h)
void main(){
  vec4 c = texture2D(tAO, vUv);
  float centreD = c.y;
  float sum = c.x, w = 1.0;
  for (int i = 1; i <= 3; i++) {
    float fi = float(i);
    for (int s = -1; s <= 1; s += 2) {
      vec2 uv = vUv + uDir * fi * float(s);
      vec4 t = texture2D(tAO, uv);
      // pondération bilatérale : on ne mélange pas par-dessus une arête
      float dw = exp(-abs(t.y - centreD) * 900.0);
      float gw = exp(-fi * fi / 6.0) * dw;
      sum += t.x * gw; w += gw;
    }
  }
  gl_FragColor = vec4(sum / w, centreD, 0.0, 1.0);
}`;

export function createSSAO(ctx, depthTexture) {
  let w = 1, h = 1;
  let rtA = makeTarget(1, 1), rtB = makeTarget(1, 1);
  const ao = createPass(AO_FRAG, {
    tDepth: { value: depthTexture },
    uRes: { value: new THREE.Vector2(1, 1) },
    uNear: { value: 0.5 }, uFar: { value: 600 },
    uProjInv: { value: new THREE.Matrix4() },
    uRadius: { value: 1.35 }, uIntensity: { value: 1.05 }, uBias: { value: 0.03 }
  });
  const blur = createPass(BLUR_FRAG, {
    tAO: { value: null }, uDir: { value: new THREE.Vector2() }
  });

  return {
    get texture() { return rtA.texture; },
    setSize(fw, fh) {
      w = Math.max(1, Math.floor(fw / 2)); h = Math.max(1, Math.floor(fh / 2));
      rtA.setSize(w, h); rtB.setSize(w, h);
      ao.uniforms.uRes.value.set(w, h);
    },
    setDepth(t) { ao.uniforms.tDepth.value = t; },
    render(renderer, camera) {
      ao.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
      ao.uniforms.uNear.value = camera.near;
      ao.uniforms.uFar.value = camera.far;
      ao.render(renderer, rtA);
      blur.uniforms.tAO.value = rtA.texture;
      blur.uniforms.uDir.value.set(1 / w, 0);
      blur.render(renderer, rtB);
      blur.uniforms.tAO.value = rtB.texture;
      blur.uniforms.uDir.value.set(0, 1 / h);
      blur.render(renderer, rtA);
    },
    dispose() { rtA.dispose(); rtB.dispose(); }
  };
}
