/* Lumière : un seul soleil (le ciel fait le reste), ombres douces à pénombre
   variable greffées dans le morceau de shader de three, et quatre mâts de
   projecteurs — en halos additifs, pas en lumières ponctuelles. */

import * as THREE from 'three';
import { FIELD as F } from '../game/config.js';
import { SUN_DIR } from './sky.js';
import { glowTexture } from './materials.js';

let pcssInstalled = false;

/* PCSS : recherche d'occulteurs puis filtrage à rayon variable.
   Greffé une seule fois, avant toute compilation de matériau. */
export function installPCSS(search, filter) {
  if (pcssInstalled) return;
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  if (!chunk || chunk.indexOf('#if defined( SHADOWMAP_TYPE_PCF )') < 0) {
    console.warn('[ombres] morceau de shader inattendu : PCSS non greffé');
    return;
  }
  const helpers = /* glsl */`
  const vec2 PF_DISK[16] = vec2[16](
    vec2(-0.9420,-0.3990), vec2( 0.9456,-0.7689), vec2(-0.0942,-0.9294), vec2( 0.3450, 0.2939),
    vec2(-0.9159, 0.4577), vec2(-0.8154,-0.8791), vec2(-0.3828, 0.2768), vec2( 0.9748, 0.7565),
    vec2( 0.4432,-0.9751), vec2( 0.5374,-0.4737), vec2(-0.2650,-0.4189), vec2( 0.7919, 0.1909),
    vec2(-0.2411, 0.9970), vec2(-0.8141,-0.0747), vec2( 0.1998, 0.7864), vec2( 0.1438,-0.1410)
  );
  float pfIGN(vec2 p){ return fract(52.9829189 * fract(0.06711056*p.x + 0.00583715*p.y)); }
  float pfBlocker(sampler2D sm, vec2 uv, float z, float r, out float found){
    float sum = 0.0; found = 0.0;
    for (int i = 0; i < 8; i++) {
      float d = unpackRGBAToDepth( texture2D( sm, uv + PF_DISK[i] * r ) );
      #ifdef USE_REVERSED_DEPTH_BUFFER
        bool blocked = d > z;
      #else
        bool blocked = d < z;
      #endif
      if (blocked) { sum += d; found += 1.0; }
    }
    return found > 0.0 ? sum / found : 0.0;
  }
  float pfPCSS(sampler2D sm, vec2 size, float z, vec2 uv, float lightSize){
    vec2 texel = vec2(1.0) / size;
    float found;
    float search = lightSize * 2.2 * texel.x;
    float avg = pfBlocker(sm, uv, z, search, found);
    if (found < 0.5) return 1.0;
    float penumbra = clamp(abs(z - avg) / max(abs(avg), 1e-4) * lightSize, 0.6, 14.0);
    float rot = pfIGN(gl_FragCoord.xy) * 6.2831853;
    float cr = cos(rot), sr = sin(rot);
    float sh = 0.0;
    for (int i = 0; i < PF_FILTER; i++) {
      vec2 o = PF_DISK[i];
      o = vec2(o.x * cr - o.y * sr, o.x * sr + o.y * cr) * penumbra * texel;
      sh += texture2DCompare( sm, uv + o, z );
    }
    return sh / float(PF_FILTER);
  }
  `.replace(/PF_FILTER/g, String(filter));

  THREE.ShaderChunk.shadowmap_pars_fragment = chunk
    .replace('float getShadow(', helpers + '\n\tfloat getShadow(')
    .replace('#if defined( SHADOWMAP_TYPE_PCF )',
      '#if 1\n\n\t\t\tshadow = pfPCSS( shadowMap, shadowMapSize, shadowCoord.z, shadowCoord.xy, shadowRadius );\n\n\t\t#elif defined( SHADOWMAP_TYPE_PCF )');
  pcssInstalled = true;
}

export function createLighting(ctx) {
  const { scene, quality, params } = ctx;
  const t = quality.t;

  const hemi = new THREE.HemisphereLight(0x8fb6d8, 0x27351f, 0.38);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff0d2, 3.6);
  sun.position.copy(SUN_DIR).multiplyScalar(60);
  sun.castShadow = params.shadows;
  sun.shadow.mapSize.set(t.shadow, t.shadow);
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2.2;              // taille de source pour le PCSS
  const d = 34;                          // tronc ajusté au terrain, suit le ballon
  const c = sun.shadow.camera;
  c.left = -d; c.right = d; c.top = d; c.bottom = -d; c.near = 10; c.far = 170;
  c.updateProjectionMatrix();
  scene.add(sun); scene.add(sun.target);

  // --- mâts de projecteurs
  const group = new THREE.Group();
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x1b2836, roughness: 0.72, metalness: 0.45 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6e0, toneMapped: false });
  const halo = glowTexture();
  const mastGeo = new THREE.CylinderGeometry(0.4, 0.66, 24, 10);
  const headGeo = new THREE.BoxGeometry(7.2, 2.4, 1.0);
  const lampGeo = new THREE.BoxGeometry(0.92, 0.92, 0.22);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = sx * (F.W / 2 + 14), pz = sz * (F.H / 2 + 12);
    const mast = new THREE.Mesh(mastGeo, mastMat);
    mast.position.set(px, 12, pz); mast.castShadow = false; group.add(mast);
    const head = new THREE.Mesh(headGeo, mastMat);
    head.position.set(px, 24.4, pz);
    head.rotation.y = Math.atan2(-px, -pz);
    group.add(head);
    for (let i = 0; i < 8; i++) {
      const l = new THREE.Mesh(lampGeo, lampMat);
      l.position.set(((i % 4) - 1.5) * 1.75, (i < 4 ? 0.55 : -0.55), -0.6);
      head.add(l);
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: halo, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.8
    }));
    sp.scale.set(26, 26, 1);
    sp.position.set(px, 24.4, pz);
    group.add(sp);
  }
  scene.add(group);

  const tmp = new THREE.Vector3();
  return {
    sun, hemi, group,
    /* Le tronc d'ombre suit le ballon : 4096 texels sur 68 unités au lieu
       d'étaler la résolution sur tout le stade. */
    follow(x, z) {
      const cx = Math.max(-F.W / 2 + 8, Math.min(F.W / 2 - 8, x));
      const cz = Math.max(-F.H / 2, Math.min(F.H / 2, z));
      sun.target.position.set(cx, 0, cz);
      tmp.copy(SUN_DIR).multiplyScalar(62);
      sun.position.set(cx + tmp.x, tmp.y, cz + tmp.z);
    },
    setQuality(q) {
      sun.shadow.mapSize.set(q.t.shadow, q.t.shadow);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
  };
}
