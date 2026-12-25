/* Chaîne de rendu. Le rendu principal va dans une cible HDR à virgule
   flottante avec MSAA et texture de profondeur ; le post-traitement lit cette
   cible. Repli automatique en rendu direct si la chaîne ne s'initialise pas. */

import * as THREE from 'three';
import { createSSAO } from './post/ssao.js';
import { createBloom, createExposure } from './post/bloom.js';
import { createComposite } from './post/composite.js';

export function createRenderer(ctx, canvasParent) {
  const params = ctx.params;
  const quality = ctx.quality;

  const renderer = new THREE.WebGLRenderer({
    antialias: false,                 // le MSAA est porté par la cible HDR
    powerPreference: 'high-performance',
    stencil: false,
    depth: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = params.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;    // le PCSS est greffé par-dessus
  renderer.toneMapping = THREE.NoToneMapping;      // fait dans le composite
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.info.autoReset = false;      // on cumule toutes les passes d'une image
  canvasParent.appendChild(renderer.domElement);

  let post = params.post;
  let sceneRT = null, depthTex = null;
  let ssao = null, bloom = null, exposure = null, composite = null;
  let W = 2, H = 2, RW = 2, RH = 2;

  function buildChain() {
    if (!post) return;
    try {
      depthTex = new THREE.DepthTexture(2, 2);
      depthTex.format = THREE.DepthFormat;
      depthTex.type = THREE.UnsignedIntType;
      depthTex.minFilter = THREE.NearestFilter;
      depthTex.magFilter = THREE.NearestFilter;
      sceneRT = new THREE.WebGLRenderTarget(2, 2, {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
        depthTexture: depthTex,
        samples: quality.t.msaa,
        generateMipmaps: false
      });
      sceneRT.texture.colorSpace = THREE.NoColorSpace;
      ssao = createSSAO(ctx, depthTex);
      bloom = createBloom(ctx, 5);
      exposure = createExposure(ctx);
      composite = createComposite(ctx);
    } catch (e) {
      console.warn('[rendu] chaîne HDR indisponible, repli en rendu direct', e);
      post = false;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
    }
  }
  buildChain();

  function setSize(w, h) {
    W = Math.max(2, w | 0); H = Math.max(2, h | 0);
    const s = quality.scale;
    RW = Math.max(2, Math.round(W * s));
    RH = Math.max(2, Math.round(H * s));
    renderer.setSize(W, H, true);
    if (post) {
      sceneRT.setSize(RW, RH);
      ssao.setSize(RW, RH);
      bloom.setSize(RW, RH);
      composite.setSize(RW, RH);
      // le canvas affiche en pleine taille, la cible rend en RW×RH
      renderer.setViewport(0, 0, RW, RH);
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * s);
    }
  }

  const stats = { calls: 0, tris: 0, ms: 0 };
  let t0 = 0;

  function render(scene, camera, dt) {
    if (quality.changed) {
      quality.changed = false;
      if (quality.tierChanged) {
        quality.tierChanged = false;
        if (post && sceneRT.samples !== quality.t.msaa) { sceneRT.samples = quality.t.msaa; sceneRT.dispose(); }
        ctx.bus.emit('quality:tier', { name: quality.name });
      }
      setSize(W, H);
    }
    t0 = performance.now();
    renderer.info.reset();

    if (!post) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    } else {
      renderer.setRenderTarget(sceneRT);
      renderer.setViewport(0, 0, RW, RH);
      renderer.clear();
      renderer.render(scene, camera);

      const u = composite.comp.uniforms;
      if (params.ao && quality.t.ao) {
        ssao.render(renderer, camera);
        u.tAO.value = ssao.texture;
        u.uAO.value = 1.0;
      } else u.uAO.value = 0.0;

      if (params.autoexp) {
        exposure.render(renderer, sceneRT.texture, dt);
        u.tExp.value = exposure.texture;
      } else u.tExp.value = null;

      if (params.bloom && quality.t.bloom) {
        bloom.render(renderer, sceneRT.texture);
        u.tBloom.value = bloom.texture;
        u.uBloom.value = 0.065;
      } else u.uBloom.value = 0.0;

      u.tScene.value = sceneRT.texture;
      u.uTime.value = ctx.time;
      u.uGrain.value = params.grain ? 0.02 : 0.0;
      u.uManualExp.value = ctx.exposure;
      renderer.setRenderTarget(null);
      renderer.setViewport(0, 0, W, H);
      composite.render(renderer, params.fxaa);
    }

    const info = renderer.info.render;
    stats.calls = info.calls;
    stats.tris = info.triangles;
    stats.ms = performance.now() - t0;
  }

  /* Compilation des shaders pendant l'écran de chargement : aucune
     recompilation ne doit survenir au premier tir. */
  function warmup(scene, camera) {
    try { renderer.compile(scene, camera); } catch (e) { /* non bloquant */ }
    if (post) {
      renderer.setRenderTarget(sceneRT);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
    }
  }

  return {
    renderer, stats, setSize, render, warmup,
    get post() { return post; },
    get resolution() { return [RW, RH]; },
    composite,
    dispose() {
      if (sceneRT) sceneRT.dispose();
      if (ssao) ssao.dispose();
      if (bloom) bloom.dispose();
      if (exposure) exposure.dispose();
      if (composite) composite.dispose();
      renderer.dispose();
    }
  };
}
