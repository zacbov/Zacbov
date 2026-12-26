/* Le stade : pelouse, buts, panneaux, gradins, public.
   Géométrie statique fusionnée par matériau, public en InstancedMesh animé
   dans le shader — aucune matrice recalculée côté processeur. */

import * as THREE from 'three';
import { FIELD as F, KITS } from '../game/config.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeGrassMaterial, netTexture, adBoardTexture, tex, cv } from './materials.js';

export function createPitch(ctx) {
  const { scene, quality } = ctx;
  const kit = KITS[ctx.settings.kit] || KITS[0];
  const group = new THREE.Group();
  scene.add(group);

  // ---- pelouse (le marquage est dans le shader)
  const grassMat = makeGrassMaterial({ wet: 0.12 });
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(F.W + 52, F.H + 50, 1, 1), grassMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  group.add(pitch);

  // ---- buts
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f7f5, roughness: 0.3, metalness: 0.1, envMapIntensity: 1.2 });
  const netMat = new THREE.MeshStandardMaterial({
    map: netTexture(), transparent: true, opacity: 0.5, side: THREE.DoubleSide,
    depthWrite: false, roughness: 0.9, metalness: 0, alphaTest: 0.02
  });
  const postGeo = new THREE.CylinderGeometry(0.12, 0.12, F.GH, 10);
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    const px = s * F.W / 2;
    for (const z of [-F.GW / 2, F.GW / 2]) {
      const p = new THREE.Mesh(postGeo, white);
      p.position.set(px, F.GH / 2, z); p.castShadow = true; g.add(p);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, F.GW + 0.24, 10), white);
    bar.rotation.x = Math.PI / 2; bar.position.set(px, F.GH, 0); bar.castShadow = true; g.add(bar);
    // supports arrière
    for (const z of [-F.GW / 2, F.GW / 2]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, F.GH * 1.25, 6), white);
      st.position.set(px + s * F.GD * 0.5, F.GH * 0.5, z);
      st.rotation.z = s * 0.38; g.add(st);
    }
    const back = new THREE.Mesh(new THREE.PlaneGeometry(F.GW, F.GH), netMat);
    back.position.set(px + s * F.GD, F.GH / 2, 0);
    back.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(back);
    for (const z of [-F.GW / 2, F.GW / 2]) {
      const sd = new THREE.Mesh(new THREE.PlaneGeometry(F.GD, F.GH), netMat);
      sd.position.set(px + s * F.GD / 2, F.GH / 2, z); g.add(sd);
    }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(F.GW, F.GD), netMat);
    top.rotation.x = Math.PI / 2; top.position.set(px + s * F.GD / 2, F.GH, 0); g.add(top);
    group.add(g);
  }

  // ---- panneaux publicitaires (bandes de rebond)
  const adTex = adBoardTexture(kit);
  const adMat = new THREE.MeshStandardMaterial({ map: adTex, roughness: 0.42, metalness: 0.05, envMapIntensity: 0.7 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x0e161d, roughness: 0.7, metalness: 0.1 });
  const hz = F.H / 2 + F.WALL, hx = F.W / 2 + F.GD + 0.6, hgt = 1.05;
  for (const z of [-hz, hz]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(F.W + 2 * F.GD + 1.6, hgt, 0.4), [sideMat, sideMat, sideMat, sideMat, adMat, adMat]);
    m.position.set(0, hgt / 2, z); m.receiveShadow = true; m.castShadow = true; group.add(m);
  }
  for (const x of [-hx, hx]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, hgt, F.H + 3.2), [adMat, adMat, sideMat, sideMat, sideMat, sideMat]);
    m.position.set(x, hgt / 2, 0); m.receiveShadow = true; m.castShadow = true; group.add(m);
  }

  // ---- gradins : géométrie fusionnée, un seul appel de dessin
  const tiers = 7;
  const standMat = new THREE.MeshStandardMaterial({ color: 0x131c25, roughness: 0.9, metalness: 0.04 });
  const stepGeos = [];
  const seats = [];                      // emplacements de public, remplis plus bas
  const LONG = F.W + 26, SHORT = F.H + 26;
  for (let i = 0; i < tiers; i++) {
    const y = 0.5 + i * 1.3, off = 12.0 + i * 1.7;
    for (const sgn of [-1, 1]) {
      let g = new THREE.BoxGeometry(LONG, 1.3, 1.7);
      g.translate(0, y, sgn * (F.H / 2 + off));
      stepGeos.push(g);
      g = new THREE.BoxGeometry(1.7, 1.3, SHORT);
      g.translate(sgn * (F.W / 2 + off + 2), y, 0);
      stepGeos.push(g);
      // emplacements : une rangée de sièges par gradin
      const n1 = Math.floor(LONG / 0.78);
      for (let k = 0; k < n1; k++) {
        seats.push([-LONG / 2 + (k + 0.5) * 0.78, y + 1.0, sgn * (F.H / 2 + off - 0.2), 0]);
      }
      const n2 = Math.floor(SHORT / 0.78);
      for (let k = 0; k < n2; k++) {
        seats.push([sgn * (F.W / 2 + off + 1.5), y + 1.0, -SHORT / 2 + (k + 0.5) * 0.78, 1]);
      }
    }
  }
  // mur de fond + casquette : le public ne flotte plus dans le noir
  const backY = 0.5 + tiers * 1.3, backOff = 12.0 + tiers * 1.7;
  for (const sgn of [-1, 1]) {
    let g = new THREE.BoxGeometry(LONG + 4, backY + 3, 1.2);
    g.translate(0, (backY + 3) / 2, sgn * (F.H / 2 + backOff + 1));
    stepGeos.push(g);
    g = new THREE.BoxGeometry(1.2, backY + 3, SHORT + 4);
    g.translate(sgn * (F.W / 2 + backOff + 3), (backY + 3) / 2, 0);
    stepGeos.push(g);
    g = new THREE.BoxGeometry(LONG + 4, 0.5, backOff * 0.55);
    g.translate(0, backY + 3, sgn * (F.H / 2 + backOff * 0.8));
    stepGeos.push(g);
  }
  const standGeo = mergeGeometries(stepGeos, false);
  for (const g of stepGeos) g.dispose();
  const stands = new THREE.Mesh(standGeo, standMat);
  stands.receiveShadow = true;
  group.add(stands);

  // ---- public : places assises échantillonnées, animé dans le shader
  let crowd = null;
  if (ctx.params.crowd) {
    const N = Math.min(quality.t.crowd, seats.length);
    const stride = Math.max(1, Math.floor(seats.length / N));
    const geo = new THREE.BoxGeometry(0.44, 0.78, 0.4);
    const seeds = new Float32Array(N);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0 });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = ctx.uniforms.time;
      sh.uniforms.uHype = ctx.uniforms.hype;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aSeed;\nuniform float uTime;\nuniform float uHype;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = aSeed * 6.2831853;
          float calm = sin(uTime * 1.15 + ph) * 0.03;
          float jump = max(0.0, sin(uTime * 7.5 + ph)) * 0.5 * uHype;
          transformed.y += calm + jump;
          transformed.x += sin(uTime * 2.1 + ph) * 0.015 * (0.3 + uHype);`);
    };
    mat.customProgramCacheKey = () => 'pf-crowd';
    crowd = new THREE.InstancedMesh(geo, mat, N);
    const dummy = new THREE.Object3D(), col = new THREE.Color();
    const pal = [kit.a, kit.b, '#f0f0f0', '#1b232c', '#f2c94c', '#6d7a86', '#2b3a2f'];
    let w = 0;
    for (let i = 0; i < seats.length && w < N; i += stride) {
      const [x, y, z, axis] = seats[i];
      dummy.position.set(x + (Math.random() - 0.5) * 0.2, y + (Math.random() - 0.5) * 0.08, z + (Math.random() - 0.5) * 0.2);
      dummy.rotation.y = axis ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : (z > 0 ? Math.PI : 0);
      dummy.rotation.y += (Math.random() - 0.5) * 0.3;
      dummy.scale.set(1, 0.85 + Math.random() * 0.3, 1);
      dummy.updateMatrix();
      crowd.setMatrixAt(w, dummy.matrix);
      col.set(pal[(Math.random() * pal.length) | 0]).multiplyScalar(0.22 + Math.random() * 0.4);
      crowd.setColorAt(w, col);
      seeds[w] = Math.random();
      w++;
    }
    crowd.count = w;
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    crowd.instanceMatrix.needsUpdate = true;
    if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
    crowd.frustumCulled = false;
    group.add(crowd);
  }

  // ---- brume de stade très légère (donne la profondeur sans coût)
  scene.fog = new THREE.FogExp2(0x08121a, 0.0019);

  return {
    group, grassMat, crowd,
    cheer(v) { ctx.uniforms.hypeTarget = Math.min(1, v); },
    update(dt) {
      const u = ctx.uniforms;
      u.hype.value += (u.hypeTarget - u.hype.value) * (1 - Math.exp(-2.4 * dt));
      u.hypeTarget *= Math.exp(-0.55 * dt);
    }
  };
}
