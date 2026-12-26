/* Ballon, traînée, particules, traces de tacle et aperçu de trajectoire.
   Tous les objets sont préalloués : aucune création pendant le match. */

import * as THREE from 'three';
import { BALL as B, FIELD as F, KITS } from '../game/config.js';
import { shotParams } from '../game/physics.js';
import { ballTextures, softCircle, glowTexture } from './materials.js';

export function createFX(ctx) {
  const { scene, quality } = ctx;
  const T = quality.t;

  // ---------------------------------------------------------------- ballon
  const btex = ballTextures(T.tex >= 1024 ? 256 : 128);
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(B.R, 24, 16),
    new THREE.MeshStandardMaterial({ map: btex.map, roughnessMap: btex.rough, roughness: 0.55, metalness: 0.02, envMapIntensity: 0.9 })
  );
  ball.castShadow = true;
  scene.add(ball);

  const shadowTex = softCircle('rgba(0,0,0,.66)', 'rgba(0,0,0,.24)');
  const ballShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.025;
  scene.add(ballShadow);

  // ---------------------------------------------------------------- traînée
  const glow = glowTexture('rgba(255,255,255,1)', 'rgba(255,246,214,.45)');
  const trail = [];
  const hist = new Float32Array(64 * 3);
  let histN = 0;
  for (let i = 0; i < T.trail; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glow, transparent: true, depthWrite: false, opacity: 0,
      blending: THREE.AdditiveBlending, toneMapped: false
    }));
    s.visible = false; s.renderOrder = 6;
    scene.add(s);
    trail.push(s);
  }

  // ---------------------------------------------------------------- particules
  const parts = [];
  for (let i = 0; i < T.fx; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glow, transparent: true, depthWrite: false, opacity: 0, toneMapped: false
    }));
    s.visible = false; s.renderOrder = 7;
    scene.add(s);
    parts.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 0.4, spin: 0 });
  }
  let partI = 0;
  const TURF = ['#6ba85a', '#4e7d3f', '#8d7048', '#c9d8bd'];
  const SPARK = ['#ffffff', '#dff3d8', '#ffeec0'];

  function emit(x, y, z, n, dx, dz, spread, up, size, colors) {
    for (let k = 0; k < n; k++) {
      const it = parts[partI++ % parts.length];
      it.max = it.life = 0.3 + Math.random() * 0.45;
      it.vx = dx * (0.4 + Math.random() * 0.9) + (Math.random() * 2 - 1) * spread;
      it.vz = dz * (0.4 + Math.random() * 0.9) + (Math.random() * 2 - 1) * spread;
      it.vy = up * (0.4 + Math.random() * 0.6);
      it.size = size * (0.6 + Math.random() * 0.7);
      it.s.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5);
      it.s.material.color.set(colors[(Math.random() * colors.length) | 0]);
      it.s.visible = true;
    }
  }

  // ---------------------------------------------------------------- traces au sol
  const DECALS = 14;
  const decalTex = softCircle('rgba(40,30,16,.55)', 'rgba(40,30,16,.22)');
  const decals = [];
  for (let i = 0; i < DECALS; i++) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: decalTex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
    d.rotation.x = -Math.PI / 2;
    d.position.y = 0.018;
    d.renderOrder = 3;
    d.visible = false;
    scene.add(d);
    decals.push({ m: d, life: 0 });
  }
  let decalI = 0;
  function addDecal(x, z, ang, len) {
    const it = decals[decalI++ % decals.length];
    it.life = 6;
    it.m.visible = true;
    it.m.position.set(x, 0.018, z);
    it.m.scale.set(1.1, len, 1);
    it.m.rotation.z = -ang;
    it.m.material.opacity = 0.75;
  }

  // ---------------------------------------------------------------- aperçu de tir
  const previews = new Map();
  function getPreview(p) {
    let pv = previews.get(p.id);
    if (!pv) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36 * 3), 3));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
        color: p.custom.accent || '#ffffff', transparent: true, opacity: 0.9, depthTest: false, toneMapped: false
      }));
      line.renderOrder = 12; line.frustumCulled = false;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.78, 24),
        new THREE.MeshBasicMaterial({
          color: p.custom.accent || '#ffffff', transparent: true, opacity: 0.85,
          side: THREE.DoubleSide, depthTest: false, toneMapped: false
        }));
      ring.rotation.x = -Math.PI / 2; ring.renderOrder = 12;
      scene.add(line); scene.add(ring);
      pv = { line, ring, geo };
      previews.set(p.id, pv);
    }
    return pv;
  }
  /* Même calcul que le tir réel (physics.shotParams) : l'aperçu ne ment pas. */
  const SP = {};
  function drawPreview(m, p) {
    const pv = getPreview(p), arr = pv.geo.attributes.position.array;
    const power = Math.max(0.18, p.charge), s = shotParams(m, p, power, null, null, SP);
    let x = s.x0, y = s.y0, z = s.z0, vx = s.vx, vy = s.vy, vz = s.vz, spin = s.spin, done = false;
    const st = s.aimed ? s.T / 35 : 0.045;
    for (let i = 0; i < 36; i++) {
      arr[i * 3] = x; arr[i * 3 + 1] = y + 0.06; arr[i * 3 + 2] = z;
      if (done) continue;
      const sp = Math.hypot(vx, vz) || 1, a = y > B.R + 0.02 ? spin * st * B.MAGNUS / sp : 0;
      const ax = -vz * a, az = vx * a; vx += ax; vz += az;
      y += vy * st + B.G * st * st / 2; vy += B.G * st;
      x += vx * st; z += vz * st;
      if (y < B.R) { y = B.R; vy = -vy * B.BOUNCE; }
      if (Math.abs(z) > F.H / 2 || Math.abs(x) > F.W / 2) done = true;
    }
    pv.geo.attributes.position.needsUpdate = true;
    pv.line.visible = true; pv.ring.visible = true;
    // tir cadré : la cible se dresse dans le but ; sinon elle reste au sol
    pv.ring.position.set(x, s.aimed ? Math.max(0.5, y) : 0.06, z);
    pv.ring.rotation.set(s.aimed ? 0 : -Math.PI / 2, s.aimed ? Math.PI / 2 : 0, 0);
    pv.ring.scale.setScalar(0.6 + power * 0.7);
    pv.line.material.opacity = 0.35 + power * 0.6;
  }

  // ---------------------------------------------------------------- receveur
  const marks = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.22, 4, 1), new THREE.MeshBasicMaterial({
      color: '#ffffff', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    g.rotation.x = -Math.PI / 2; g.position.y = 0.03; g.renderOrder = 3; g.visible = false; scene.add(g); marks.push(g);
  }
  function updateMarks(m) {
    let n = 0;
    const show = (q, col) => { if (!q || n >= marks.length) return; const g = marks[n++]; g.visible = true;
      g.position.x = q.pos.x; g.position.z = q.pos.z; g.rotation.z = ctx.time * 2.4; g.material.color.set(col || '#ffffff');
      g.scale.setScalar(1.1 + Math.sin(ctx.time * 9) * 0.08); };
    if (m.phase === 'PLAY') {
      for (const p of m.players) if (p.isHuman && p.passTo) show(p.passTo, p.custom.accent);   // à qui je vais passer
      const t = m.ball.target; if (t && t.isHuman && !m.ball.owner) show(t, t.custom.accent);  // le ballon vient à moi
    }
    for (; n < marks.length; n++) marks[n].visible = false;
  }

  function hidePreview(p) {
    const pv = previews.get(p.id);
    if (pv) { pv.line.visible = false; pv.ring.visible = false; }
  }
  function clearPreviews() {
    for (const pv of previews.values()) { scene.remove(pv.line); scene.remove(pv.ring); }
    previews.clear();
  }

  // ---------------------------------------------------------------- événements
  function onKick(e) {
    if (e.power > 0.45) emit(e.x, 0.2, e.z, 6, -e.dx * 1.6, -e.dz * 1.6, 1.8, 2.6, 0.4, SPARK);
  }
  function onTackle(e) {
    emit(e.x - e.dx * 0.5, 0.25, e.z - e.dz * 0.5, 10, -e.dx * 3.6, -e.dz * 3.6, 2.2, 3.4, 0.5, TURF);
    addDecal(e.x + e.dx * 1.2, e.z + e.dz * 1.2, Math.atan2(e.dx, e.dz), 3.4);
  }
  function onTouch(e) {
    if (e.strength > 0.45) emit(e.x, 0.18, e.z, 3, 0, 0, 1.2, 1.6, 0.3, TURF);
  }

  ctx.bus.on('ball:kick', onKick);
  ctx.bus.on('tackle', onTackle);
  ctx.bus.on('ball:touch', onTouch);
  ctx.bus.on('gk:save', (e) => { const p = e.player.pos; if (e.kind !== 'smother') emit(p.x, 1.2, p.z, 8, 0, 0, 3, 3, 0.4, SPARK); });
  ctx.bus.on('dribble', (e) => { if (e.strength > 0.38) emit(e.x, 0.1, e.z, 1, 0, 0, 0.8, 1.2, 0.22, TURF); });
  ctx.bus.on('goal', (e) => {
    const k = KITS[ctx.settings.kit] || KITS[0], c = e.team ? k.b : k.a, x = Math.sign(ball.position.x) * (F.W / 2 + 1);
    for (const z of [-F.GW / 2 - 1, F.GW / 2 + 1]) emit(x, 0.6, z, Math.floor(parts.length / 2), 0, 0, 5, 15, 0.55, [c, '#ffffff', '#ffc24a']);
  });

  // ---------------------------------------------------------------- mise à jour
  function update(m, dt) {
    const b = m.ball;
    ball.position.set(b.p.x, b.p.y, b.p.z);
    ball.rotation.x += b.v.z * dt * 1.7;
    ball.rotation.z -= b.v.x * dt * 1.7;
    ballShadow.position.set(b.p.x, 0.025, b.p.z);
    const sc = Math.max(0.5, Math.min(1.5, 1.5 - b.p.y * 0.12));
    ballShadow.scale.set(sc, sc, 1);
    ballShadow.material.opacity = Math.max(0.12, Math.min(1, 1 - b.p.y * 0.08));

    // traînée
    for (let i = Math.min(histN, 62); i > 0; i--) {
      hist[i * 3] = hist[(i - 1) * 3];
      hist[i * 3 + 1] = hist[(i - 1) * 3 + 1];
      hist[i * 3 + 2] = hist[(i - 1) * 3 + 2];
    }
    hist[0] = b.p.x; hist[1] = b.p.y; hist[2] = b.p.z;
    histN = Math.min(63, histN + 1);
    const sp = Math.hypot(b.v.x, b.v.y, b.v.z);
    const on = !b.owner && sp > 11 && m.phase !== 'LOBBY' && !(m.phase === 'REPLAY' && m.rec.cut);
    const k = Math.max(0, Math.min(1, (sp - 10) / 20));
    for (let i = 0; i < trail.length; i++) {
      const s = trail[i], h = (i + 1) * 3;
      if (!on || i + 1 > histN) { if (s.visible) s.visible = false; continue; }
      const f = 1 - i / trail.length;
      s.visible = true;
      s.position.set(hist[h], hist[h + 1], hist[h + 2]);
      s.material.opacity = f * f * 0.5 * k;
      const ss = B.R * 2.2 * f;
      s.scale.set(ss, ss, 1);
    }

    // particules
    for (const it of parts) {
      if (it.life <= 0) { if (it.s.visible) it.s.visible = false; continue; }
      it.life -= dt;
      it.vy -= 16 * dt;
      it.s.position.x += it.vx * dt;
      it.s.position.y += it.vy * dt;
      it.s.position.z += it.vz * dt;
      if (it.s.position.y < 0.05) { it.s.position.y = 0.05; it.vy *= -0.25; it.vx *= 0.6; it.vz *= 0.6; }
      const f = Math.max(0, Math.min(1, it.life / it.max));
      it.s.material.opacity = f * 0.85;
      const ss = it.size * (1.4 - f * 0.5);
      it.s.scale.set(ss, ss, 1);
      if (it.life <= 0) it.s.visible = false;
    }

    // traces
    for (const d of decals) {
      if (d.life <= 0) continue;
      d.life -= dt;
      d.m.material.opacity = Math.max(0, d.life / 6) * 0.75;
      if (d.life <= 0) d.m.visible = false;
    }

    updateMarks(m);
    // aperçus de tir
    for (const p of m.players) {
      if (p.isHuman && p.charging && b.owner === p && m.phase === 'PLAY') drawPreview(m, p);
      else hidePreview(p);
    }
  }

  return { ball, update, emit, clearPreviews, TURF, SPARK, addDecal };
}
