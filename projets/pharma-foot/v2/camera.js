/* Caméra de retransmission. Tout mouvement passe par un amortissement
   exponentiel : le résultat est identique à 30 et à 144 images par seconde
   (méthode §4). */

import * as THREE from 'three';
import { FIELD as F } from '../game/config.js';

const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

export function createCamera(ctx) {
  const cam = new THREE.PerspectiveCamera(46, 1, 0.5, 600);
  const st = {
    x: 0, z: 0, h: 30, back: F.H / 2 + 34, fov: 46,
    lookX: 0, lookY: 1.2, lookZ: 0,
    shake: 0, shakeT: 0, kick: 0
  };
  const tmp = new THREE.Vector3();

  function resize(w, h) {
    cam.aspect = w / h;
    // en portrait ou en écran étroit, on recule pour garder le jeu lisible
    cam.updateProjectionMatrix();
  }

  function impulse(v) { st.shake = Math.min(1.2, st.shake + v); }
  function punch(v) { st.kick = Math.min(1, st.kick + v); }

  function update(m, dt) {
    const b = m.ball;
    let tx, tz, th, tback, tfov = 46;

    if (m.phase === 'REPLAY') {
      const side = m.rec.side;
      tx = b.p.x - side * 9.5;
      tz = b.p.z + 13.5;
      th = 3.4; tback = 0; tfov = 40;
      st.lookY = damp(st.lookY, b.p.y * 0.6 + 0.7, 7, dt);
      st.x = damp(st.x, tx, 3.2, dt);
      st.z = damp(st.z, tz, 3.2, dt);
      st.h = damp(st.h, th, 3.2, dt);
      st.back = damp(st.back, tback, 3.2, dt);
    } else if (m.phase === 'GOAL' && m.scorer) {
      tx = m.scorer.pos.x * 0.8;
      tz = m.scorer.pos.z * 0.6;
      th = 9.5; tback = F.H / 2 + 7; tfov = 40;
      st.lookY = damp(st.lookY, 1.6, 4, dt);
      st.x = damp(st.x, tx, 2.2, dt);
      st.z = damp(st.z, tz, 2.2, dt);
      st.h = damp(st.h, th, 2.2, dt);
      st.back = damp(st.back, tback, 2.2, dt);
    } else if (m.phase === 'END' || m.phase === 'LOBBY') {
      const a = ctx.time * 0.1;
      st.x = damp(st.x, Math.sin(a) * 20, 1.2, dt);
      st.z = damp(st.z, Math.cos(a) * 7, 1.2, dt);
      st.h = damp(st.h, 17, 1.2, dt);
      st.back = damp(st.back, F.H / 2 + 14, 1.2, dt);
      st.lookY = damp(st.lookY, 1.5, 2, dt);
    } else {
      // suivi du ballon, resserré quand le jeu se concentre
      let spread = 0;
      for (const p of m.players) spread = Math.max(spread, Math.abs(p.pos.x - b.p.x));
      tx = Math.max(-21, Math.min(21, b.p.x * 0.74));
      tz = Math.max(-8, Math.min(8, b.p.z * 0.3));
      th = 19.5 + spread * 0.14 + Math.min(5, b.p.y * 0.45);
      tback = F.H / 2 + 9 + spread * 0.17;
      st.x = damp(st.x, tx, 2.6, dt);
      st.z = damp(st.z, tz, 2.2, dt);
      st.h = damp(st.h, th, 1.8, dt);
      st.back = damp(st.back, tback, 1.4, dt);
      st.lookY = damp(st.lookY, 1.2 + Math.min(3, b.p.y * 0.35), 5, dt);
    }

    st.lookX = damp(st.lookX, m.phase === 'REPLAY' ? b.p.x : st.x, 6, dt);
    st.lookZ = damp(st.lookZ, m.phase === 'REPLAY' ? b.p.z : st.z, 6, dt);

    // secousses et coup de zoom
    st.shake *= Math.exp(-3.4 * dt);
    st.kick *= Math.exp(-2.6 * dt);
    st.shakeT += dt * 34;
    const sh = st.shake * 0.5;
    const ox = Math.sin(st.shakeT) * sh, oy = Math.sin(st.shakeT * 1.7 + 1.3) * sh * 0.7;

    // jamais au-delà de la première rangée : sinon le gradin masque le terrain
    const camZ = Math.min(st.z + st.back, F.H / 2 + 10.5);
    cam.position.set(st.x + ox, st.h + oy, camZ + oy * 0.0);
    tmp.set(st.lookX, st.lookY, st.lookZ);
    cam.lookAt(tmp);
    const f = (ctx.params.fixedCam ? 46 : tfov) - st.kick * 2.2;
    if (Math.abs(cam.fov - f) > 0.01) { cam.fov = damp(cam.fov, f, 6, dt); cam.updateProjectionMatrix(); }

    if (ctx.params.showcase) {
      cam.position.set(0, 3.4, 13.5);
      cam.lookAt(0, 1.5, 0);
      if (cam.fov !== 42) { cam.fov = 42; cam.updateProjectionMatrix(); }
      return;
    }
    if (ctx.params.fixedCam) {
      cam.position.set(0, 34, F.H / 2 + 40);
      cam.lookAt(0, 1.2, 0);
    }
  }

  return { cam, update, resize, impulse, punch, state: st };
}
