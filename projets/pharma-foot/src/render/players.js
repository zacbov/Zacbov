/* Vues des joueurs : corps, animation, photo. Lit l'état du jeu et ne le
   modifie jamais. */

import * as THREE from 'three';
import { softCircle, labelSprite } from './materials.js';
import { B, makePose, createBody, solve, apply, turnWorld, reach, mix } from './modele.js';
import { createKit, setFace, disposeKit } from './tenue.js';
import { runPose, actPose, windPose, carriage } from './poses.js';
import { stylizeFace } from './face.js';
import { BALL } from '../game/config.js';
import { ACT, ACT_DUR } from '../game/acts.js';

/* ---- Réglages ---- */
const SIZE = 2.9;              // taille d'un joueur (unités de terrain)
const HEAD = { cpu: 1.16, human: 1.34 };   // tête grossie : on doit reconnaître les amis de loin
const FOOT_ON_BALL = 0.8;       // force du pied qui vient chercher le ballon en conduite (0 à 1)

const BR = BALL.R / SIZE;         // rayon du ballon, en taille de joueur
const ANKLE = 0.041;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const s01 = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createPlayers(ctx) {
  const { scene, quality } = ctx;
  const contactTex = softCircle();
  const views = new Map();

  function build(p) {
    const c = p.custom, r = ((p.id * 7919) % 97) / 97;
    const root = new THREE.Group();
    // le gardien porte une tenue à part, on le repère d'un coup d'œil
    const shirt = p.isGK ? (p.team === 0 ? '#f0a02c' : '#8fd14a') : p.teamColor;
    const mat = createKit({ skin: c.skin, shirt, accent: c.accent, shorts: c.shorts, shoes: c.shoes, hair: c.hair, pattern: c.pattern,
      num: p.num, name: p.name, gloves: p.isGK, size: quality.t.tex >= 1024 ? 512 : 256,
      cut: p.isHuman ? 2 : [1, 2, 1, 0, 3, 1][(p.id * 5) % 6] });
    const body = createBody(mat, SIZE * (p.isHuman ? 1 : 0.96 + r * 0.08));
    root.add(body.group);

    // décalque, anneau et étiquette restent hors du corps : ils ne basculent pas
    const flat = (geo, m, y, o) => { const e = new THREE.Mesh(geo, m); e.rotation.x = -Math.PI / 2; e.position.y = y; e.renderOrder = o; root.add(e); return e; };
    const contact = flat(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.7, toneMapped: false }), 0.012, 1);
    const ring = flat(new THREE.RingGeometry(0.78, 0.98, 32), new THREE.MeshBasicMaterial({
      color: p.isHuman ? c.accent : p.teamColor, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), 0.02, 2);
    let label = null;
    if (p.isHuman) { label = labelSprite(p.name, c.accent); label.position.y = 3.7; root.add(label); }

    root.userData = { mat, bones: body.bones, contact, ring, label, head: p.isHuman ? HEAD.human : HEAD.cpu,
      cur: makePose(), want: makePose(), seed: (p.id * 0.37) % 1, face: p.face, turn: 0, vx: 0, vz: 0, lean: 0, yaw: 0, look: 0, tilt: 0, hold: 0, on: 0, fresh: true };
    scene.add(root);
    return root;
  }

  function dispose(v) {
    scene.remove(v);
    const u = v.userData;
    disposeKit(u.mat); u.bones[0].parent.skeleton.dispose();
    for (const m of [u.contact, u.ring]) { m.geometry.dispose(); m.material.dispose(); }
    if (u.label) { u.label.material.map.dispose(); u.label.material.dispose(); }
  }

  /* Photo : projetée sur le visage, et la peau du corps en prend la teinte. */
  function setPhoto(p, dataUrl) {
    const img = new Image();
    img.onload = () => {
      const v = views.get(p.id);
      if (!v) return;
      const f = stylizeFace(img);
      setFace(v.userData.mat, f.canvas, f.skin, f.hair);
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

  /* Le pied (ou les mains) vient où est le ballon. bx, by, bz : ballon dans le
     repère du joueur, taille = 1. */
  function onBall(P, p, act, bx, by, bz, own, u) {
    const t = act ? p.actT / ACT_DUR[act] : 0, S = p.actSide, R = B.thighR, L = B.thighL;
    const foot = (s, x, y, z, k) => reach(P, s < 0 ? R : L, x, y + ANKLE, z, 0, 0, 0.35, k);
    const near = Math.hypot(bx, bz) < 0.62 && by < 0.5;
    if (p.isGK && own) {
      // ballon en mains : une paume de chaque côté
      const k = u.hold;
      reach(P, B.armL, bx + BR * 0.95, by, bz - 0.03, 0.2, -0.3, -0.1, k); reach(P, B.armR, bx - BR * 0.95, by, bz - 0.03, -0.2, -0.3, -0.1, k);
      return;
    }
    if (act === ACT.STEPOVER) {
      // deux passements : droite puis gauche, le pied contourne le ballon par l'avant
      const n = t < 0.5 ? -S : S, a = (t * 2) % 1, w = Math.sin(Math.PI * a), th = Math.PI * (0.15 + 1.1 * a);
      foot(n, bx - n * 0.21 * Math.cos(th), 0.02 + 0.075 * w, bz + 0.02 + 0.17 * Math.sin(th), w);
    } else if (act === ACT.CROQUETA || act === ACT.ELASTICO) {
      // intérieur d'un pied puis de l'autre / extérieur puis intérieur du même pied
      const cr = act === ACT.CROQUETA, one = t < 0.42, n = cr ? (one ? -S : S) : -S;
      const q = cr ? n : one ? 1 : -1, w = near ? s01(one ? t / 0.12 : cr ? (t - 0.42) / 0.2 : 1) * s01((0.92 - t) / 0.2) : 0;
      foot(n, bx + (cr ? n : -S * q) * (BR + 0.018), 0.012, bz - 0.03, w);
    } else if (act === ACT.DRAGBACK) {
      foot(-S, bx, BR * 2 - 0.012, bz - 0.035, near ? s01(t / 0.12) * s01((0.66 - t) / 0.16) : 0);
    } else if (act === ACT.ROULETTE) {
      const n = t < 0.5 ? -S : S;
      foot(n, bx, BR * 2 - 0.012, bz, near ? s01(((t * 2) % 1) / 0.2) * s01((1 - (t * 2) % 1) / 0.3) * 0.9 : 0);
    } else if (act === ACT.RAINBOW) {
      // le ballon roule le long du mollet, puis le talon le projette
      const w = s01(t / 0.12) * s01((0.62 - t) / 0.12);
      foot(-S, -S * 0.03, t < 0.3 ? 0.03 : 0.03 + 0.3 * s01((t - 0.3) / 0.25), t < 0.3 ? 0.02 : -0.26, w);
      foot(S, S * 0.02, 0, -0.06, w * 0.6);
    } else if (own && near) {
      // conduite : petite touche à chaque poussée de balle
      const d = p.drib, w = s01((0.16 - Math.min(d, 1 - d)) / 0.12), i = p.footSide > 0 ? L : R, z = P.p[(i + 2) * 3 + 2];
      const still = Math.hypot(p.vel.x, p.vel.z) < 0.8 ? 0 : 1;
      u.on += (w * still - u.on) * 0.35;
      foot(p.footSide, bx, 0.02, bz - BR * 0.9 - 0.045, u.on * FOOT_ON_BALL * s01((z + 0.1) / 0.16));
    }
  }

  function update(m, dt) {
    const b = m.ball, replay = m.phase === 'REPLAY', snap = replay && m.rec.cut;
    for (const p of m.players) {
      const v = views.get(p.id);
      if (!v) continue;
      const u = v.userData, W = u.want, C = u.cur, sp = Math.hypot(p.vel.x, p.vel.z);
      v.position.set(p.pos.x, 0, p.pos.z);
      v.rotation.y = p.face;

      // le corps penche dans l'accélération et dans les virages
      const df = wrap(p.face - u.face), fx = Math.sin(p.face), fz = Math.cos(p.face), k = 1 - Math.exp(-9 * dt), inv = 1 / Math.max(dt, 1e-3);
      const acc = ((p.vel.x - u.vx) * fx + (p.vel.z - u.vz) * fz) * inv;
      u.lean += (clamp(acc * 0.006, -0.2, 0.2) - u.lean) * k;
      u.turn += (clamp(-df * inv * sp * 0.006, -0.3, 0.3) - u.turn) * k;
      u.face = p.face; u.vx = p.vel.x; u.vz = p.vel.z;
      // déplacement de côté ou à reculons : le bassin suit la course, le buste reste de face
      let mv = sp > 0.6 ? wrap(Math.atan2(p.vel.x, p.vel.z) - p.face) : 0;
      const back = Math.abs(mv) > 1.75;
      if (back) mv = wrap(mv + Math.PI);
      u.yaw += (mv * Math.min(1, sp / 2) - u.yaw) * k;

      runPose(W, p.anim, sp, ctx.time, u.seed, back);
      if (p.charging) windPose(W, 0.4 + 0.6 * p.charge, p.footSide);
      const act = p.act, aw = act ? actPose(W, act, p.actT, p.actSide) : 0;
      carriage(W, u.lean * (1 - aw), u.yaw * (1 - aw), u.turn * (1 - aw));

      if (snap || u.fresh) { mix(C, W, 1); u.fresh = false; } else mix(C, W, 1 - Math.exp(-(act ? 38 : 26) * dt));
      solve(C);

      // ballon dans le repère du joueur
      const dx = b.p.x - p.pos.x, dz = b.p.z - p.pos.z, own = b.owner === p || (replay && Math.hypot(dx, dz) < 1.5);
      const bx = (dx * fz - dz * fx) / SIZE, bz = (dx * fx + dz * fz) / SIZE, by = b.p.y / SIZE;
      u.hold += ((p.isGK && own && b.p.y > 0.9 ? 1 : 0) - u.hold) * (1 - Math.exp(-14 * dt));
      onBall(C, p, act, bx, by, bz, own, u);

      // regard vers le ballon
      const ly = clamp(Math.atan2(bx, bz), -0.95, 0.95) * (bz < -0.3 && Math.abs(bx) < 0.4 ? 0.2 : 1);
      const lp = clamp(-Math.atan2(by - 0.93, Math.hypot(bx, bz) + 0.2), -0.35, 0.42);
      const lk = act === ACT.FALL || act === ACT.SLIDE || act === ACT.ROULETTE || act === ACT.SAD || act === ACT.HEADER ? 0 : 1;
      u.look += (ly * lk - u.look) * k; u.tilt += (lp * lk - u.tilt) * k;
      turnWorld(C, B.neck, u.tilt * 0.25, 0, 0); turnWorld(C, B.neck, 0, u.look * 0.35, 0);
      turnWorld(C, B.head, u.tilt * 0.8, 0, 0); turnWorld(C, B.head, 0, u.look * 0.9, 0);
      apply(C, u.bones, u.head);

      const mine = b.owner === p;
      u.contact.material.opacity = 0.7 - Math.min(0.4, Math.max(0, C.hy - 0.54) * 2.5);
      u.ring.visible = !replay && (p.isHuman || mine);
      u.ring.material.opacity = p.isHuman ? (mine ? 1 : 0.7) : 0.3;
      u.ring.scale.setScalar(mine ? 1.14 : 1);
      if (p.isHuman) u.ring.material.color.set(p.stam < 0.22 ? '#ff6161' : (p.custom.accent || '#ffffff'));
      if (u.label) u.label.visible = !replay;
    }
  }

  return { views, sync, update, setPhoto, rebuild };
}
