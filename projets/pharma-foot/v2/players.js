/* Vues des joueurs : géométrie assemblée, animation procédurale.
   Le module lit l'état du jeu et ne le modifie jamais. */

import * as THREE from 'three';
import { jerseyTexture, backTexture, faceTexture, softCircle, labelSprite } from './materials.js';

const UP = new THREE.Vector3(0, 1, 0);

function limb(w, h, d, mat) {
  const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  g.castShadow = true;
  g.position.y = -h / 2;
  return g;
}

export function createPlayers(ctx) {
  const { scene, quality } = ctx;
  const contactTex = softCircle();
  const views = new Map();

  function build(p) {
    const texSize = quality.t.tex >= 1024 ? 256 : 128;
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: p.custom.skin, roughness: 0.74, metalness: 0 });
    const sock = new THREE.MeshStandardMaterial({ color: p.custom.accent, roughness: 0.9 });
    const shortsM = new THREE.MeshStandardMaterial({ color: p.custom.shorts, roughness: 0.86 });
    const shoeM = new THREE.MeshStandardMaterial({ color: p.custom.shoes, roughness: 0.26, metalness: 0.18, envMapIntensity: 1.3 });
    const jTex = jerseyTexture(p.teamColor, p.custom.accent, p.custom.pattern, texSize);
    const jm = new THREE.MeshStandardMaterial({ map: jTex, roughness: 0.88, envMapIntensity: 0.5 });
    const bm = new THREE.MeshStandardMaterial({ map: backTexture(p.teamColor, p.custom.accent, p.num, p.name, texSize), roughness: 0.88, envMapIntensity: 0.5 });

    // jambes : hanche → genou → pied
    const legs = [];
    for (const s of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(s * 0.2, 0.88, 0);
      const thigh = limb(0.27, 0.46, 0.27, skin);
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -0.46;
      const shin = limb(0.25, 0.42, 0.25, sock);
      knee.add(shin);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.44), shoeM);
      foot.position.set(0, -0.49, 0.09); foot.castShadow = true;
      knee.add(foot);
      hip.add(knee);
      g.add(hip);
      legs.push({ hip, knee });
    }

    const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.52), shortsM);
    shorts.position.y = 1.06; shorts.castShadow = true; g.add(shorts);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.92, 0.5), [jm, jm, jm, jm, jm, bm]);
    torso.position.y = 1.72; torso.castShadow = true; g.add(torso);
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.2, 0.54), jm);
    shoulders.position.y = 2.1; shoulders.castShadow = true; g.add(shoulders);

    const arms = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(s * 0.6, 2.02, 0);
      const up = limb(0.21, 0.42, 0.23, jm);
      sh.add(up);
      const el = new THREE.Group();
      el.position.y = -0.42;
      const lo = limb(0.19, 0.42, 0.21, skin);
      el.add(lo);
      sh.add(el);
      g.add(sh);
      arms.push({ sh, el });
    }

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 8), skin);
    neck.position.y = 2.22; g.add(neck);

    const headPivot = new THREE.Group();
    headPivot.position.y = 2.3;
    const headMats = [];
    for (let i = 0; i < 6; i++) headMats.push(new THREE.MeshStandardMaterial({ color: p.custom.skin, roughness: 0.74 }));
    headMats[4] = new THREE.MeshStandardMaterial({ map: faceTexture(p.custom.skin, p.custom.hair, texSize >= 256 ? 256 : 128), roughness: 0.72 });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.54), headMats);
    head.position.y = 0.16; head.castShadow = true;
    headPivot.add(head);
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.17, 0.58),
      new THREE.MeshStandardMaterial({ color: p.custom.hair, roughness: 0.68 }));
    hair.position.y = 0.5; hair.castShadow = true; headPivot.add(hair);
    g.add(headPivot);

    // décalque d'ancrage au sol + anneau de sélection
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.8, toneMapped: false }));
    contact.rotation.x = -Math.PI / 2; contact.position.y = 0.012; contact.renderOrder = 1;
    g.add(contact);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.94, 28),
      new THREE.MeshBasicMaterial({
        color: p.isHuman ? p.custom.accent : p.teamColor, transparent: true,
        opacity: p.isHuman ? 0.9 : 0.06, side: THREE.DoubleSide, depthWrite: false, toneMapped: false
      }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.renderOrder = 2;
    g.add(ring);

    let label = null;
    if (p.isHuman) {
      label = labelSprite(p.name, p.custom.accent);
      label.position.y = 3.3;
      g.add(label);
    }

    g.userData = { legs, arms, torso, shoulders, shorts, headPivot, headMats, head, contact, ring, label, lean: 0, cycle: 0 };
    scene.add(g);
    return g;
  }

  function setPhoto(p, dataUrl) {
    const v = views.get(p.id);
    if (!v) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const x = c.getContext('2d');
      const side = Math.min(img.width, img.height);
      x.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      v.userData.headMats[4] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
      v.userData.head.material = v.userData.headMats;
    };
    img.src = dataUrl;
  }

  function sync(m) {
    // création / destruction des vues selon l'effectif
    const seen = new Set();
    for (const p of m.players) {
      seen.add(p.id);
      if (!views.has(p.id)) views.set(p.id, build(p));
    }
    for (const [id, v] of views) {
      if (!seen.has(id)) { scene.remove(v); views.delete(id); }
    }
  }

  function rebuild(p) {
    const old = views.get(p.id);
    if (old) scene.remove(old);
    views.set(p.id, build(p));
  }

  function update(m, dt) {
    const ball = m.ball;
    for (const p of m.players) {
      const v = views.get(p.id);
      if (!v) continue;
      const u = v.userData;
      const sp = Math.hypot(p.vel.x, p.vel.z);
      const run = Math.min(1, sp / 8.2);

      // cycle de course : la cadence suit la vitesse, la foulée s'allonge
      u.cycle += dt * (2.2 + sp * 1.5);
      const ph = u.cycle;
      const sw = Math.sin(ph) * run;
      const lift = Math.max(0, Math.cos(ph));

      u.legs[0].hip.rotation.x = sw * 1.05;
      u.legs[1].hip.rotation.x = -sw * 1.05;
      u.legs[0].knee.rotation.x = Math.max(0, -sw) * 1.3 * run;
      u.legs[1].knee.rotation.x = Math.max(0, sw) * 1.3 * run;
      u.arms[0].sh.rotation.x = -sw * 0.8;
      u.arms[1].sh.rotation.x = sw * 0.8;
      u.arms[0].sh.rotation.z = 0.2 + run * 0.12;
      u.arms[1].sh.rotation.z = -0.2 - run * 0.12;
      u.arms[0].el.rotation.x = -0.5 - run * 0.5;
      u.arms[1].el.rotation.x = -0.5 - run * 0.5;

      const bob = Math.abs(Math.sin(ph)) * 0.05 * run;
      u.torso.position.y = 1.72 + bob;
      u.shoulders.position.y = 2.1 + bob;
      u.headPivot.position.y = 2.3 + bob;
      u.shorts.position.y = 1.06 + bob * 0.6;

      v.position.set(p.pos.x, 0, p.pos.z);
      v.rotation.y = p.face;

      // inclinaison : vers l'avant en course, en arrière au tacle ou à terre
      let tilt = -run * 0.16;
      let roll = 0;
      if (p.tackleT > 0) tilt = -1.12;
      else if (p.stun > 0) tilt = -1.32;
      else if (p.charging) tilt = 0.12;
      if (p.isGK && p.dive > 0) roll = (ball.p.z > p.pos.z ? 1 : -1) * Math.min(1.25, p.dive * 2.6);
      u.lean += (tilt - u.lean) * (1 - Math.exp(-16 * dt));
      v.rotation.x = u.lean;
      v.rotation.z = roll;

      // la tête suit le ballon : le regard, c'est ce qui rend une foule vivante
      const dz = ball.p.z - p.pos.z, dx = ball.p.x - p.pos.x;
      let yaw = Math.atan2(dx, dz) - p.face;
      while (yaw > Math.PI) yaw -= Math.PI * 2;
      while (yaw < -Math.PI) yaw += Math.PI * 2;
      u.headPivot.rotation.y += (Math.max(-1.1, Math.min(1.1, yaw)) - u.headPivot.rotation.y) * (1 - Math.exp(-9 * dt));
      const pitch = Math.atan2(ball.p.y - 2.4, Math.hypot(dx, dz) + 0.01);
      u.headPivot.rotation.x += (Math.max(-0.5, Math.min(0.45, pitch)) - u.headPivot.rotation.x) * (1 - Math.exp(-7 * dt));

      // décalque et anneau restent plaqués au sol
      const flat = -Math.PI / 2 - u.lean;
      u.contact.rotation.x = flat;
      u.contact.rotation.z = -roll;
      u.contact.material.opacity = 0.8 - Math.min(0.45, Math.abs(u.lean) * 0.3);
      u.ring.rotation.x = flat;
      u.ring.rotation.z = -roll;
      const carrying = ball.owner === p;
      u.ring.material.opacity = p.isHuman ? (carrying ? 1 : 0.7) : (carrying ? 0.34 : 0.06);
      const rs = carrying ? 1.16 : 1;
      u.ring.scale.setScalar(rs);
      if (p.isHuman) u.ring.material.color.set(p.stam < 0.22 ? '#ff6161' : (p.custom.accent || '#ffffff'));
    }
  }

  return { views, sync, update, setPhoto, rebuild };
}
