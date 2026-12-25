/* Outil minimal de passe plein écran : un triangle, une caméra orthographique
   partagée, aucune allocation après la construction. */

import * as THREE from 'three';

const CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
let GEO = null;
function geom() {
  if (GEO) return GEO;
  GEO = new THREE.BufferGeometry();
  GEO.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  GEO.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  return GEO;
}

export const VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export function createPass(fragmentShader, uniforms, defines) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader, uniforms: uniforms || {}, defines: defines || {},
    depthTest: false, depthWrite: false
  });
  const mesh = new THREE.Mesh(geom(), mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  return {
    material: mat,
    uniforms: mat.uniforms,
    render(renderer, target) {
      renderer.setRenderTarget(target || null);
      renderer.render(scene, CAM);
    }
  };
}

export function makeTarget(w, h, opts) {
  const o = Object.assign({
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false
  }, opts || {});
  const rt = new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), o);
  rt.texture.colorSpace = THREE.NoColorSpace;
  return rt;
}
