/* Vues des joueurs : squelette articulé, poses calculées par poses.js.
   Le module lit l'état du jeu et ne le modifie jamais. */

import * as THREE from 'three';
import { jerseyTexture, backTexture, faceTexture, softCircle, labelSprite } from './materials.js';
import { basePose, actPose, windPose, holdPose, N } from './poses.js';
import { stylizeFace } from './face.js';

const HIP = 0.9;      // hauteur du bassin
const STD = (o) => new THREE.MeshStandardMaterial(o);

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x || 0, y || 0, z || 0); m.castShadow = true;
  return m;
}
/* Une face d'une boîte avec son propre matériau : 2 ou 3 appels au lieu de 6. */
function faceGroup(mesh, side) {
  const g = mesh.geometry, i = side * 6;
  g.clearGroups();
  if (i > 0) g.addGroup(0, i, 0);
  g.addGroup(i, 6, 1);
  if (i < 30) g.addGroup(i + 6, 30 - i, 0);
}

export function createPlayers(ctx) {
  const { scene, quality } = ctx;
  const contactTex = softCircle();
  const views = new Map();

  function build(p) {
    const S = quality.t.tex >= 1024 ? 256 : 128, c = p.custom;
    const root = new THREE.Group(), body = new THREE.Group();
    body.position.y = HIP; root.add(body);
    const skin = STD({ color: c.skin, roughness: 0.74 });
    const sock = STD({ color: c.accent, roughness: 0.9 });
    const shorts = STD({ color: c.shorts, roughness: 0.86 });
    const shoe = STD({ color: c.shoes, roughness: 0.26, metalness: 0.18, envMapIntensity: 1.3 });
    // le gardien porte une tenue à part, on le repère d'un coup d'œil
    const col = p.isGK ? (p.team === 0 ? '#f0a02c' : '#8fd14a') : p.teamColor;
    const shirt = STD({ map: jerseyTexture(col, c.accent, c.pattern, S), roughness: 0.88, envMapIntensity: 0.5 });
    const back = STD({ map: backTexture(col, c.accent, p.num, p.name, S), roughness: 0.88, envMapIntensity: 0.5 });
    const glove = p.isGK ? STD({ color: '#f4f4f0', roughness: 0.6 }) : skin;

    // jambes : hanche > genou > pied. Indice 0 = droite (-x), 1 = gauche (+x)
    const hip = [], knee = [], arm = [], elb = [];
    for (const s of [-1, 1]) {
      const h = new THREE.Group(); h.position.set(s * 0.2, 0, 0);
      h.add(box(0.29, 0.46, 0.3, skin, 0, -0.2, 0));
      const k = new THREE.Group(); k.position.y = -0.42;
      k.add(box(0.25, 0.4, 0.26, sock, 0, -0.19, 0), box(0.28, 0.14, 0.46, shoe, 0, -0.41, 0.09));
      h.add(k); body.add(h); hip.push(h); knee.push(k);
    }
    body.add(box(0.82, 0.4, 0.5, shorts, 0, 0.13, 0));

    const spine = new THREE.Group(); spine.position.y = 0.3; body.add(spine);
    const torso = box(0.9, 0.94, 0.5, [shirt, back], 0, 0.47, 0);
    faceGroup(torso, 5); spine.add(torso);
    for (const s of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(s * 0.55, 0.82, 0);
      a.add(box(0.27, 0.42, 0.3, shirt, 0, -0.14, 0));
      const e = new THREE.Group(); e.position.y = -0.34;
      e.add(box(0.19, 0.4, 0.2, skin, 0, -0.17, 0), box(p.isGK ? 0.26 : 0.2, p.isGK ? 0.24 : 0.14, p.isGK ? 0.26 : 0.2, glove, 0, -0.42, 0));
      a.add(e); spine.add(a); arm.push(a); elb.push(e);
    }
    spine.add(box(0.24, 0.16, 0.24, skin, 0, 0.99, 0));

    // tête : un peu plus grosse pour les humains, on doit reconnaître les amis
    const head = new THREE.Group(); head.position.y = 1.04; spine.add(head);
    const k = p.isHuman ? 1.18 : 1;
    const faceMat = STD({ map: faceTexture(c.skin, c.hair, S), roughness: 0.72 });
    const skull = box(0.58 * k, 0.64 * k, 0.56 * k, [skin, faceMat], 0, 0.32 * k, 0);
    faceGroup(skull, 4); head.add(skull);
    const hair = STD({ color: c.hair, roughness: 0.68 });
    head.add(box(0.62 * k, 0.16 * k, 0.6 * k, hair, 0, 0.66 * k, 0), box(0.62 * k, 0.4 * k, 0.12 * k, hair, 0, 0.46 * k, -0.26 * k));

    // décalque, anneau et étiquette restent hors du corps : ils ne basculent pas
    const flat = (geo, mat, y, o) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = o; root.add(m); return m; };
    const contact = flat(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.8, toneMapped: false }), 0.012, 1);
    const ring = flat(new THREE.RingGeometry(0.78, 0.98, 32), new THREE.MeshBasicMaterial({
      color: p.isHuman ? c.accent : p.teamColor, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), 0.02, 2);
    let label = null;
    if (p.isHuman) { label = labelSprite(p.name, c.accent); label.position.y = 3.55; root.add(label); }

    root.userData = {
      body, spine, head, hip, knee, arm, elb, contact, ring, label, skin, faceMat,
      pose: new Float32Array(N), out: new Float32Array(N), seed: (p.id * 1.7) % 6.28, face: p.face, turn: 0, vx: 0, vz: 0, lean: 0
    };
    scene.add(root);
    return root;
  }

  function dispose(v) {
    scene.remove(v);
    v.traverse((o) => {
      if (!o.material) return;
      if (o.geometry && !o.isSprite) o.geometry.dispose();
      for (const m of [].concat(o.material)) { if (m.map && m.map !== contactTex) m.map.dispose(); m.dispose(); }
    });
  }

  /* Photo : visage stylisé, et la peau du corps prend la teinte du visage. */
  function setPhoto(p, dataUrl) {
    const img = new Image();
    img.onload = () => {
      const v = views.get(p.id);
      if (!v) return;
      const u = v.userData, f = stylizeFace(img), t = new THREE.CanvasTexture(f.canvas);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      if (u.faceMat.map) u.faceMat.map.dispose();
      u.faceMat.map = t; u.faceMat.needsUpdate = true;
      u.skin.color.set(f.skin);
    };
    img.src = dataUrl;
  }

  function sync(m) {
    for (const p of m.players) if (!views.has(p.id)) views.set(p.id, build(p));
    if (views.size > m.players.length) for (const [id, v] of views) {
      if (!m.players.some((p) => p.id === id)) { dispose(v); views.delete(id); }
    }
  }
  function rebuild(p) {
    const old = views.get(p.id);
    if (old) dispose(old);
    views.set(p.id, build(p));
  }

  function update(m, dt) {
    const b = m.ball, replay = m.phase === 'REPLAY', snap = replay && m.rec.cut;
    for (const p of m.players) {
      const v = views.get(p.id);
      if (!v) continue;
      const u = v.userData, P = u.pose, O = u.out, sp = Math.hypot(p.vel.x, p.vel.z);
      v.position.set(p.pos.x, 0, p.pos.z);
      v.rotation.y = p.face;

      // le corps penche dans l'accélération et dans les virages
      let df = p.face - u.face; if (df > Math.PI) df -= Math.PI * 2; if (df < -Math.PI) df += Math.PI * 2;
      const fx = Math.sin(p.face), fz = Math.cos(p.face), k = 1 - Math.exp(-9 * dt), inv = 1 / Math.max(dt, 1e-3);
      const acc = ((p.vel.x - u.vx) * fx + (p.vel.z - u.vz) * fz) * inv;
      u.lean += (Math.max(-0.22, Math.min(0.2, acc * 0.006)) - u.lean) * k;
      u.turn += (Math.max(-0.28, Math.min(0.28, -df * inv * sp * 0.006)) - u.turn) * k;
      u.face = p.face; u.vx = p.vel.x; u.vz = p.vel.z;

      basePose(P, p.anim, sp, ctx.time, u.seed, u.lean, u.turn);
      if (p.isGK && b.owner === p && !p.act) holdPose(P);
      if (p.charging) windPose(P, 0.5 + 0.5 * p.charge, p.footSide);
      // regard vers le ballon
      const dx = b.p.x - p.pos.x, dz = b.p.z - p.pos.z;
      let yaw = Math.atan2(dx, dz) - p.face;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      P[19] = Math.max(-1.1, Math.min(1.1, yaw)) * (Math.abs(yaw) > 2.6 ? 0.2 : 1);
      P[18] = Math.max(-0.35, Math.min(0.4, -Math.atan2(b.p.y - 2.4, Math.hypot(dx, dz) + 0.5)));
      if (p.act) actPose(P, p.act, p.actT, p.actSide);

      const q = snap ? 1 : 1 - Math.exp(-(p.act ? 34 : 24) * dt);
      for (let i = 0; i < N; i++) O[i] += (P[i] - O[i]) * q;
      u.body.position.y = HIP + O[0];
      u.body.rotation.set(O[1], 0, O[2]);
      u.spine.rotation.set(O[3], O[4], O[5]);
      u.hip[0].rotation.set(O[6], 0, -O[7]); u.knee[0].rotation.x = O[8];
      u.hip[1].rotation.set(O[9], 0, O[10]); u.knee[1].rotation.x = O[11];
      u.arm[0].rotation.set(O[12], 0, -O[13]); u.elb[0].rotation.x = O[14];
      u.arm[1].rotation.set(O[15], 0, O[16]); u.elb[1].rotation.x = O[17];
      u.head.rotation.set(O[18], O[19], 0);

      const own = b.owner === p;
      u.contact.material.opacity = 0.8 - Math.min(0.4, Math.max(0, O[0]) * 0.6);
      u.ring.visible = !replay && (p.isHuman || own);
      u.ring.material.opacity = p.isHuman ? (own ? 1 : 0.7) : 0.3;
      u.ring.scale.setScalar(own ? 1.14 : 1);
      if (p.isHuman) u.ring.material.color.set(p.stam < 0.22 ? '#ff6161' : (p.custom.accent || '#ffffff'));
      if (u.label) u.label.visible = !replay;
    }
  }

  return { views, sync, update, setPhoto, rebuild };
}
