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

  /* Les trois plans du ralenti (voir game/replay.js). Réglages : position de la
     caméra par rapport au but, au buteur ou au filet ; fov = zoom. */
  let inReplay = false;
  const want = new THREE.Vector3(), look = new THREE.Vector3(), eye = new THREE.Vector3(), at = new THREE.Vector3();
  function replayCam(m, dt) {
    const r = m.rec, b = m.ball.p, s = r.side, gx = s * F.W / 2;
    let fov = 40, k = 5;
    if (r.pass === 1 && r.scorer) {
      // par-dessus l'épaule du buteur, dans l'axe du but
      const p = r.scorer.pos, dx = gx - p.x, dz = -p.z, l = Math.hypot(dx, dz) || 1;
      want.set(p.x - dx / l * 4.2 - dz / l * 1.5, 3.3, p.z - dz / l * 4.2 + dx / l * 1.5);
      look.set(b.x * 0.55 + gx * 0.45, 1.5, b.z * 0.6); fov = 52; k = 7;
    } else if (r.pass === 2) {
      // caméra accrochée au fond du filet
      const sz = r.netSide = r.cut ? (b.z > 0 ? -1 : 1) : r.netSide;
      want.set(gx + s * (F.GD - 0.35), F.GH - 0.5, sz * (F.GW / 2 - 0.7));
      look.set(b.x, b.y * 0.8 + 0.4, b.z); fov = 64; k = 10;
    } else {
      want.set(gx - s * 15, 5.2, F.H / 2 - 2.5);
      look.set(b.x * 0.7 + gx * 0.3, 1.4 + b.y * 0.3, b.z * 0.7); fov = 38; k = 4;
    }
    const q = r.cut || !inReplay ? 1 : 1 - Math.exp(-k * dt);
    eye.lerp(want, q); at.lerp(look, q);
    cam.position.copy(eye); cam.lookAt(at);
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    r.cut = false; inReplay = true;
  }

  /* ZOOM.min : cadrage le plus serré · margin : air autour des joueurs · near :
     rayon (m) autour du ballon où l'IA compte aussi. Aucun humain ne sort du cadre. */
  const ZOOM = { min: 31, max: 46, margin: 1.22, near: 13 };
  function tightFov(m) {
    const b = m.ball.p; let t = 0;
    const fit = (x, y, z) => { tmp.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const d = Math.max(1, -tmp.z); t = Math.max(t, Math.abs(tmp.x) / d / cam.aspect, Math.abs(tmp.y) / d); };
    fit(b.x, b.y, b.z);
    for (const p of m.players) if (p.isHuman || (!p.isGK && Math.hypot(p.pos.x - b.x, p.pos.z - b.z) < ZOOM.near)) { fit(p.pos.x, 0, p.pos.z); fit(p.pos.x, 3.6, p.pos.z); }
    return Math.max(ZOOM.min, Math.min(ZOOM.max, 2 * Math.atan(t * ZOOM.margin) * 57.2958));
  }

  function update(m, dt) {
    const b = m.ball;
    let tx, tz, th, tback, tfov = 46;

    if (m.phase === 'REPLAY') { replayCam(m, dt); return; }
    if (inReplay) {                       // retour au direct : coupe franche
      inReplay = false; st.x = 0; st.z = 0; st.h = 24; st.back = F.H / 2 + 9; st.lookX = 0; st.lookZ = 0; st.lookY = 1.2;
      cam.fov = 46; cam.updateProjectionMatrix();
    }
    if (m.phase === 'GOAL' && m.scorer) {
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
      tz = Math.max(-10, Math.min(9, b.p.z * 0.4));
      th = 19.5 + spread * 0.14 + Math.min(5, b.p.y * 0.45);
      tback = F.H / 2 + 9 + spread * 0.17;
      st.x = damp(st.x, tx, 2.6, dt);
      st.z = damp(st.z, tz, 2.2, dt);
      st.h = damp(st.h, th, 1.8, dt);
      st.back = damp(st.back, tback, 1.4, dt);
      st.lookY = damp(st.lookY, 1.2 + Math.min(3, b.p.y * 0.35), 5, dt);
      tfov = tightFov(m);
    }

    st.lookX = damp(st.lookX, st.x, 6, dt);
    st.lookZ = damp(st.lookZ, st.z, 6, dt);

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
    if (Math.abs(cam.fov - f) > 0.01) { cam.fov = damp(cam.fov, f, f > cam.fov ? 5 : 1.6, dt); cam.updateProjectionMatrix(); }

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
