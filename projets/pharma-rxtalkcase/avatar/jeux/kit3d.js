/* Scène 3D des gestes : rendu three dans le cadre d'un mini-jeu, patient (clone de l'avatar du cas, sinon modèle glb) posé
   par orientation des os, tenues, lancer de rayon sur la peau, et gestes à la souris sur les objets 3D :
   clic, glisser (sur un plan), maintenir, secouer (va-et-vient à l'écran), tourner (cercles autour d'un point).
   Les instruments sont dessinés en code (instruments3d.js). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clone as cloneSquelette } from 'three/addons/utils/SkeletonUtils.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { debardeur, comblerNuque } from './debardeur.js';
import { retailler } from '../vetements.js';

export { THREE };
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const cacheGlb = new Map();

let styleOk = false;
function styleKit() { if (styleOk) return; styleOk = true; const st = document.createElement('style'); st.textContent = `
.k3-vue{position:absolute;left:10px;bottom:10px;display:flex;gap:6px;align-items:center;z-index:3;pointer-events:none;flex-wrap:wrap;max-width:calc(100% - 20px)}
.k3-vue button{pointer-events:auto;font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;padding:7px 10px;border:2px solid #1d1b18;background:#fffdf8;color:#1d1b18;border-radius:999px;cursor:pointer;box-shadow:2px 2px 0 #1d1b18}
.k3-vue button:hover{background:#ffe7a8}.k3-vue button:active{transform:translate(1px,1px);box-shadow:1px 1px 0 #1d1b18}
.k3-vue span{font:11px/1.3 'IBM Plex Mono',ui-monospace,monospace;color:#3b362f;background:rgba(255,253,248,.82);padding:4px 8px;border-radius:6px}
@media (max-width:760px){.k3-vue span{display:none}}`; document.head.appendChild(st); }

export async function kit3d(J, o = {}) {
  const hote = J.sc, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.localClippingEnabled = true;
  hote.prepend(R.domElement); styleKit();
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xfffbf2, 0x8a8174, 0.55));
  /* lumière principale avec ombres portées (ombres de contact sur le comptoir, le sol, la peau) */
  const cle = new THREE.DirectionalLight(0xfff1de, 2.1); cle.position.set(-1.2, 3.2, 2.4); cle.castShadow = true;
  cle.shadow.mapSize.set(2048, 2048); Object.assign(cle.shadow.camera, { left: -1.3, right: 1.3, top: 1.3, bottom: -1.3, near: 0.5, far: 8 }); cle.shadow.bias = -0.0004; cle.shadow.normalBias = 0.015; cle.shadow.radius = 4;
  cle.target.position.set(0, 0.9, 0.2); scene.add(cle, cle.target);
  const rim = new THREE.DirectionalLight(0xdfe8ff, 0.8); rim.position.set(1.5, 2.2, -2); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe9d6, 0.35); fill.position.set(2, 1.2, 2.5); scene.add(fill);
  const cam = new THREE.PerspectiveCamera(o.fov || 32, 1, 0.005, 30); cam.position.set(0, 1.4, 2); const regard = V3(0, 1.1, 0);
  /* décor : sol carrelé, fond photo de l'officine (comptoir) ou dégradé (préparation) */
  const fondCv = document.createElement('canvas'); fondCv.width = 4; fondCv.height = 256; { const g = fondCv.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 256), c = new THREE.Color(o.fond || 0xe8e2d6);
    d.addColorStop(0, '#' + c.clone().offsetHSL(0, -0.05, 0.06).getHexString()); d.addColorStop(1, '#' + c.clone().offsetHSL(0, 0, -0.1).getHexString()); g.fillStyle = d; g.fillRect(0, 0, 4, 256); }
  const fondTex = new THREE.CanvasTexture(fondCv); fondTex.colorSpace = THREE.SRGBColorSpace; scene.background = fondTex;
  const solCv = document.createElement('canvas'); solCv.width = solCv.height = 256; { const g = solCv.getContext('2d'); g.fillStyle = o.fond ? '#d9dde0' : '#d8d0c2'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(80,70,60,.16)'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 254);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '90,80,70'},${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 2 + Math.random() * 5); } }
  const solTex = new THREE.CanvasTexture(solCv); solTex.colorSpace = THREE.SRGBColorSpace; solTex.wrapS = solTex.wrapT = THREE.RepeatWrapping; solTex.repeat.set(16, 16); solTex.anisotropy = 8;
  const sol = new THREE.Mesh(new THREE.CircleGeometry(8, 64), new THREE.MeshStandardMaterial({ map: solTex, roughness: 0.55, metalness: 0 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; sol.userData.decor = true; scene.add(sol);
  if (!o.fond) { const tex = new THREE.TextureLoader().load(new URL('../decor_pharmacie.webp', import.meta.url).href); tex.colorSpace = THREE.SRGBColorSpace;
    const mur = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 4.6, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, color: 0xd9d4cc, toneMapped: true }));
    mur.position.set(0, 1.85, 0.6); mur.userData.decor = true; scene.add(mur); }
  else { const mur = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({ color: o.fond, roughness: 0.95 })); mur.position.set(0, 3, -1.8); mur.receiveShadow = true; mur.userData.decor = true; scene.add(mur); }
  /* ombres : tout objet ajouté porte et reçoit des ombres (sauf décor, repères, cavités marquées ombre:false) */
  const ombrer = () => scene.traverse((x) => { if (!x.isMesh || x.userData.decor) return; let non = false; for (let y = x; y; y = y.parent) if (y.userData && y.userData.ombre === false) { non = true; break; }
    const m = Array.isArray(x.material) ? x.material[0] : x.material; const ok = !non && m && !m.isMeshBasicMaterial && m.visible !== false && m.depthTest !== false && !(m.transparent && m.opacity < 0.5);
    x.castShadow = ok; x.receiveShadow = !non; });
  const taille = () => { const w = hote.clientWidth || 600, h = hote.clientHeight || 400; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(taille); ro.observe(hote); taille();
  const ticks = new Set(); let tw = [], last = performance.now(), vivant = true, tOmbre = 0, nCam = 0;
  /* caméra pilotable comme dans les TP : glisser dans le vide ou clic droit = tourner, molette = zoom, Maj + glisser = déplacer */
  const el = R.domElement;
  const ctl = new OrbitControls(cam, el); ctl.target = regard; ctl.enableDamping = true; ctl.dampingFactor = 0.12; ctl.minDistance = 0.025; ctl.maxDistance = 4.5; ctl.zoomSpeed = 0.9; ctl.rotateSpeed = 0.7; ctl.screenSpacePanning = true;
  ctl.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }; ctl.maxPolarAngle = Math.PI * 0.92;
  R.setAnimationLoop((t) => { if (!vivant) return; const dt = Math.min(0.05, (t - last) / 1000); last = t;
    for (let i = tw.length - 1; i >= 0; i--) { const w = tw[i]; w.t += dt; const k = Math.min(1, w.t / w.d), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; w.f(e); if (k >= 1) { tw.splice(i, 1); w.ok(); } }
    ticks.forEach((f) => f(dt, t / 1000)); if ((tOmbre -= dt) <= 0) { tOmbre = 0.5; ombrer(); }
    if (nCam > 0) cam.lookAt(regard); else ctl.update(); R.render(scene, cam); });
  const K = { THREE, scene, cam, R, regard, ticks, ctl, cle, o: {} }; window.__K = K;   /* essais */
  K.tween = (d, f) => new Promise((ok) => tw.push({ t: 0, d, f, ok }));
  K.attendre = (s) => K.tween(s, () => {});
  /* déplacement de caméra guidé ; la vue d'arrivée devient la vue « Recentrer » */
  K.vue = { pos: cam.position.clone(), look: regard.clone() };
  K.vers = (pos, look, d = 0.8) => { K.vue = { pos: pos.clone(), look: look.clone() }; const p0 = cam.position.clone(), l0 = regard.clone(); nCam++; ctl.enabled = false;
    return K.tween(d, (e) => { cam.position.lerpVectors(p0, pos, e); regard.lerpVectors(l0, look, e); }).then(() => { nCam--; if (!nCam && !prise) ctl.enabled = true; }); };
  K.add = (obj) => { scene.add(obj); return obj; };
  K.recentrer = () => K.vers(K.vue.pos, K.vue.look, 0.5);
  /* commandes de vue en surimpression */
  const barre = document.createElement('div'); barre.className = 'k3-vue';
  barre.innerHTML = '<button type="button" data-a="c" title="Revenir à la vue du geste">⟲ Recentrer</button><button type="button" data-a="p" title="Zoom avant">+</button><button type="button" data-a="m" title="Zoom arrière">−</button><span>glisser dans le vide ou clic droit : tourner · molette : zoom · Maj + glisser : déplacer</span>';
  hote.appendChild(barre);
  const zoom = (k) => { const d = cam.position.clone().sub(regard), n = Math.min(ctl.maxDistance, Math.max(ctl.minDistance, d.length() * k)); const p = regard.clone().add(d.setLength(n)); K.tween(0.25, ((p0) => (e) => cam.position.lerpVectors(p0, p, e))(cam.position.clone())); };
  barre.addEventListener('click', (e) => { const a = e.target.closest('button'); if (!a) return; if (a.dataset.a === 'c') K.recentrer(); if (a.dataset.a === 'p') zoom(0.8); if (a.dataset.a === 'm') zoom(1.25); });
  K.fermer = () => { vivant = false; ro.disconnect(); ctl.dispose(); R.setAnimationLoop(null); R.dispose(); pm.dispose(); barre.remove(); };
  const f0 = J.fermer; J.fermer = (r) => { K.fermer(); f0(r); };

  /* ---------- souris : objets cibles, plans, écran ---------- */
  const rc = new THREE.Raycaster(), ndc = new THREE.Vector2();
  K.rayon = (e) => { const r = el.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rc.setFromCamera(ndc, cam); return rc; };
  K.touche = (e, objs) => K.rayon(e).intersectObjects(Array.isArray(objs) ? objs : [objs], true)[0] || null;
  K.surPlan = (e, plan) => { const p = V3(0, 0, 0); return K.rayon(e).ray.intersectPlane(plan, p) ? p : null; };
  K.planVue = (point) => new THREE.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(V3(0, 0, 0)).negate(), point);
  K.ecran = (v) => { const r = el.getBoundingClientRect(), s = v.clone().project(cam); return { x: (s.x + 1) / 2 * r.width, y: (1 - s.y) / 2 * r.height }; };
  const cibles = []; let prise = null; window.__cibles = cibles;   /* essais automatiques */
  /* cible(obj, f) : f(e, hit) → { move(e), up(e) } pour glisser, ou rien (simple clic) ; retirée par la fonction renvoyée.
     Les objets manipulables ont priorité sur la caméra : un clic gauche sur une cible ne fait pas tourner la vue. */
  K.cible = (obj, f, prio = 0) => { const c = { obj, f, prio }; cibles.push(c); return () => { const i = cibles.indexOf(c); if (i >= 0) cibles.splice(i, 1); if (survol && survol.c === c) surligner(null); }; };
  const meilleure = (e) => { let best = null; for (const c of cibles) { if (!visibleRec(c.obj)) continue; const h = K.touche(e, c.obj); if (h && (!best || c.prio > best.c.prio || (c.prio === best.c.prio && h.distance < best.h.distance))) best = { c, h }; } return best; };
  el.addEventListener('pointerdown', (e) => { if (e.button !== 0 || e.shiftKey) return; const best = meilleure(e); if (!best) return; ctl.enabled = false; surligner(null);
    const g = best.c.f(e, best.h); if (g) { prise = g; el.setPointerCapture(e.pointerId); e.preventDefault(); el.style.cursor = 'grabbing'; } else if (!nCam) setTimeout(() => { if (!prise && !nCam) ctl.enabled = true; }, 0); }, { capture: true });   /* capture : passe avant OrbitControls, qui écoute le même élément */
  /* survol : curseur et léger éclairage de l'objet manipulable */
  let survol = null, tSurvol = 0;
  const surligner = (b) => { if (survol && survol.mats) survol.mats.forEach(([m, h]) => m.emissive.setHex(h)); survol = b;
    if (!b) { el.style.cursor = ''; return; } el.style.cursor = b.c.prio < 0 ? 'crosshair' : 'grab'; if (b.c.prio < 0) return;
    b.mats = []; b.c.obj.traverse((x) => { if (!x.isMesh || x.isSkinnedMesh) return; const m = x.material; if (m && m.emissive && m.visible !== false && !b.mats.some(([y]) => y === m)) { b.mats.push([m, m.emissive.getHex()]); m.emissive.setHex(0x3b2a12); } }); };
  el.addEventListener('pointermove', (e) => { if (prise) { prise.move && prise.move(e); return; } if (e.buttons) return; const t = performance.now(); if (t - tSurvol < 60) return; tSurvol = t;
    const b = meilleure(e); if ((b && b.c) !== (survol && survol.c)) surligner(b); });
  el.addEventListener('pointerleave', () => { if (!prise) surligner(null); });
  const fin = (e) => { if (prise) { const p = prise; prise = null; el.style.cursor = ''; p.up && p.up(e); } if (!nCam) ctl.enabled = true; }; el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
  const visibleRec = (o2) => { for (let x = o2; x; x = x.parent) if (!x.visible) return false; return true; };
  K.clic = (map) => new Promise((r) => { const off = []; for (const [k, obj] of Object.entries(map)) off.push(K.cible(obj, (e, h) => { const res = map.__filtre ? map.__filtre(k, h) : true; if (res === false) return; off.forEach((f) => f()); r({ cle: k, hit: h }); })); });
  K.maintenir = (obj, tick) => new Promise((r) => { const off = K.cible(obj, () => { const t0 = performance.now(); let on = true; const f = () => { if (!on) return; tick && tick(performance.now() - t0); requestAnimationFrame(f); }; f();
    return { up: () => { on = false; off(); r(performance.now() - t0); } }; }, 5); });
  K.secouer = (obj, { axe = 'x', amp = 22, n = 8, onPas } = {}) => new Promise((r) => { let c = 0, dir = 0, ext = null, fini = false; const off = K.cible(obj, (e) => { ext = axe === 'x' ? e.clientX : e.clientY;
    return { move: (ev) => { if (fini) return; const v = axe === 'x' ? ev.clientX : ev.clientY, d = Math.sign(v - ext); onPas && onPas(c, (v - ext) / 60, false);
      if (dir === 0 && Math.abs(v - ext) > amp) { dir = d; ext = v; return; } if (d === dir) ext = v; else if (Math.abs(v - ext) > amp) { dir = -dir; ext = v; c++; onPas && onPas(c, 0, true); if (c >= n) { fini = true; off(); r(c); } } } }; }); });
  K.tourner = (obj, centre, { n = 1, onAngle } = {}) => new Promise((r) => { const off = K.cible(obj, (e) => { const c = K.ecran(centre); const r0 = el.getBoundingClientRect(); let a0 = Math.atan2(e.clientY - r0.top - c.y, e.clientX - r0.left - c.x), cum = 0;
    return { move: (ev) => { const a = Math.atan2(ev.clientY - r0.top - c.y, ev.clientX - r0.left - c.x); let d = a - a0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; a0 = a; cum += d; onAngle && onAngle(cum); if (Math.abs(cum) >= n * 2 * Math.PI) { off(); prise = null; if (!nCam) ctl.enabled = true; el.style.cursor = ''; r(cum); } } }; }); });
  /* glisser un objet sur un plan ; contraintes par la fonction lim(p) → p ; fini quand ok(p) au relâchement */
  K.glisserSur = (obj, plan, { lim = (p) => p, ok = () => true, decal = null, move } = {}) => new Promise((r) => { const off = K.cible(obj, (e) => { const p0 = K.surPlan(e, plan); if (!p0) return null; const d = obj.position.clone().sub(obj.parent.worldToLocal(p0.clone()));
    return { move: (ev) => { const p = K.surPlan(ev, plan); if (!p) return; obj.position.copy(lim(obj.parent.worldToLocal(p).add(decal || d))); move && move(obj.position); }, up: () => { if (ok(obj.position)) { off(); r(obj.position.clone()); } } }; }); });
  /* ---- mode d'essai automatique (window.__AUTO, pages d'essai seulement) : chaque attente se résout seule, en essayant les réponses tour à tour ;
     sert à passer les jeux jusqu'au bout en images pour vérifier la pose des dispositifs ---- */
  if (window.__AUTO) {
    const essais = new Map(), tour = (cle, n) => { const i = essais.get(cle) || 0; essais.set(cle, i + 1); return i % Math.max(1, n); }, pause = () => new Promise((f) => setTimeout(f, window.__AUTO_PAUSE ?? 900));
    const clic0 = K.clic; K.clic = async (map) => { const ks = Object.keys(map).filter((k) => k !== '__filtre'); await pause(); const k = ks[tour('clic:' + ks.join(','), ks.length)]; const obj = map[k]; const h = { point: new THREE.Box3().setFromObject(obj).getCenter(V3(0, 0, 0)), object: obj }; if (map.__filtre && map.__filtre(k, h) === false) return K.clic(map); return { cle: k, hit: h }; };
    K.maintenir = async (obj, tick) => { const D = [3500, 1500, 6000, 800][tour('maint', 4)]; const t0 = performance.now(); while (performance.now() - t0 < D) { tick && tick(performance.now() - t0); await new Promise((f) => requestAnimationFrame(f)); } return D; };
    K.secouer = async (obj, { n = 8, onPas } = {}) => { for (let c = 1; c <= n; c++) { onPas && onPas(c, 0, true); await new Promise((f) => setTimeout(f, 120)); } return n; };
    K.tourner = async (obj, centre, { n = 1, onAngle } = {}) => { for (let a = 0; a <= n * 2 * Math.PI; a += 0.4) { onAngle && onAngle(a); await new Promise((f) => setTimeout(f, 30)); } return n * 2 * Math.PI; };
    /* cibles « brutes » des jeux (K.cible direct) : cliquées tour à tour, une par seconde ; les glissers propres à un jeu ont leur crochet dans le jeu */
    let ic = 0; const tic = setInterval(() => { if (!vivant) { clearInterval(tic); return; } if (!cibles.length) return; const c = cibles[ic++ % cibles.length]; if (c.auto === false) return;
      const r = el.getBoundingClientRect(), b = new THREE.Box3().setFromObject(c.obj), w = b.isEmpty() ? c.obj.getWorldPosition(V3(0, 0, 0)) : b.getCenter(V3(0, 0, 0)), s2 = K.ecran(w), ev = { clientX: r.left + s2.x, clientY: r.top + s2.y, preventDefault() {}, stopPropagation() {} };
      try { const res = c.f(ev, { point: w, object: c.obj }); if (res && res.up) res.up(ev); } catch (e) { console.warn('auto', e); } }, 1100);
    K.glisserSur = async (obj, plan, { lim = (p) => p, ok = () => true, move } = {}) => { await pause();   // cherche sur le plan une position acceptée par le jeu, autour de l'objet
      const o = obj.getWorldPosition(V3(0, 0, 0)), n = plan.normal, a = Math.abs(n.y) < 0.9 ? V3(0, 1, 0).cross(n).normalize() : V3(1, 0, 0).cross(n).normalize(), b = n.clone().cross(a).normalize(); plan.projectPoint(o, o);
      for (let r = 0; r <= 0.8; r += 0.01) for (let k = 0; k < Math.max(1, Math.round(r * 300)); k++) { const t = (k / Math.max(1, Math.round(r * 300))) * 2 * Math.PI, w = o.clone().addScaledVector(a, r * Math.cos(t)).addScaledVector(b, r * Math.sin(t));
        const p = lim(obj.parent.worldToLocal(w.clone())); obj.position.copy(p); if (ok(obj.position)) { move && move(obj.position); return obj.position.clone(); } }
      move && move(obj.position); return obj.position.clone(); };
  }
  /* halo pulsant sur un point (indication) */
  K.halo = (pos, r = 0.02, couleur = 0xff7a45) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 8, 32), new THREE.MeshBasicMaterial({ color: couleur, depthTest: false, transparent: true })); m.renderOrder = 9; m.position.copy(pos); scene.add(m);
    const f = (dt, t) => { m.quaternion.copy(cam.quaternion); m.scale.setScalar(1 + 0.15 * Math.sin(t * 6)); }; ticks.add(f); m.userData.off = () => { ticks.delete(f); scene.remove(m); }; return m; };
  /* texte sur un plan (canvas) */
  K.texte = (w, h, dessin, px = 256) => { const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.userData.set = (...a) => { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); dessin(g, cv.width, cv.height, ...a); t.needsUpdate = true; }; m.userData.set(); return m; };

  /* ---------- patient ---------- */
  const FACE = 'if (dot(normal, normalize(vViewPosition)) < 0.0) normal = -normal;';   /* normales du scan retournées par endroits (plis, ourlets) : on éclaire toujours la face tournée vers la caméra */
  /* plancher de teinte du tissu (couleur moyenne de sa texture, en sRGB, appliquée après la conversion de couleur) : les replis dans l'ombre portée
     du vêtement lui-même (ourlet, intérieur de manche, coutures ouvertes par le gonflement) ne sortent plus noirs ; l'envers est un peu plus sombre */
  function teinteTissu(m) { let c = [m.color.r, m.color.g, m.color.b].map((x) => Math.pow(Math.max(0, x), 1 / 2.2));
    try { const im = m.map && m.map.image; if (im && im.width) { const cv = document.createElement('canvas'); cv.width = cv.height = 8; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; const s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k] / 255; c = c.map((x, k) => x * s[k] / 64); } } catch (e) { /* texture illisible : couleur du matériau */ }
    return c; }
  const ENVERS = (c) => { const v = (f) => `vec3(${c.map((x) => (x * f).toFixed(3)).join(', ')})`; return `if (!gl_FrontFacing) gl_FragColor.rgb = ${v(0.8)}; gl_FragColor.rgb = max(gl_FragColor.rgb, ${v(0.52)});`; };
  K.patient = async ({ A = null, glb = null, draco = null } = {}) => {
    let racine;
    if (A && A._skin && A._skin.gltf) { racine = cloneSquelette(A._skin.gltf.scene); }
    else {
      let g = cacheGlb.get(glb); if (!g) { const L = new GLTFLoader(); const D = new DRACOLoader().setDecoderPath(draco || window.AVATAR_DRACO || window.LABO_DRACO || 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/'); L.setDRACOLoader(D); g = await L.loadAsync(glb); try { g.scene.updateMatrixWorld(true); retailler(THREE, g.scene); } catch (e) { console.warn('Vêtements d\'origine conservés :', e); } cacheGlb.set(glb, g); }
      racine = cloneSquelette(g.scene);
    }
    { const parasites = []; racine.traverse((x) => { if (x.isMesh && ((!x.isSkinnedMesh && !x.name) || x.userData.groupe !== undefined || /^Int_/.test(x.name))) parasites.push(x); }); parasites.forEach((x) => x.parent && x.parent.remove(x)); }   /* objets de la scène du chat accrochés à l'avatar (matériel posé, tapis…), sans nom, et organes de « Voir l'intérieur » (muscles, vaisseaux : ils sortaient à travers les vêtements) : pas dans le jeu */
    racine.traverse((x) => { if (x.isMesh && x.userData.matOpaque) { delete x.userData.matOpaque; x.material = [].concat(x.material).map((m) => { const c = m.clone(); c.opacity = 1; c.depthWrite = true; c.transparent = /Hair|Cils/i.test(x.name + c.name); return c; }); if (x.material.length === 1) x.material = x.material[0]; x.renderOrder = 0; } });   /* peau restée en voile translucide (intérieur affiché dans le chat) : redevient opaque (le clone a perdu le matériau d'origine) */   /* objets de la scène du chat accrochés à l'avatar (matériel posé, tapis…), sans nom : pas dans le jeu */
    racine.position.set(0, 0, 0); racine.rotation.set(0, 0, 0); racine.scale.setScalar(1); scene.add(racine);
    racine.updateMatrixWorld(true);
    function gonfler(mesh, m, metres) { const k = metres / Math.max(1e-6, mesh.matrixWorld.getMaxScaleOnAxis()); m.side = THREE.DoubleSide; const tt = ENVERS(teinteTissu(m)); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>\n transformed += normalize(objectNormal) * ${k.toFixed(6)};`); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FACE).replace('#include <dithering_fragment>', tt + '\n#include <dithering_fragment>'); }; m.customProgramCacheKey = () => 'gonfle' + k.toFixed(6) + tt; m.needsUpdate = true; }   /* la teinte fait partie de la clé : sinon chemise et pantalon partagent le même programme */
    /* envers du tissu (vu par une couture ouverte, un ourlet, l'intérieur d'une manche) : dans l'ombre du vêtement il sortait presque noir → teinte du tissu un peu assombrie */
    const os = {}, meshes = []; racine.traverse((x) => { if (x.isBone) os[x.name.replace(/^mixamorig[_:]?/, '')] = x; if (x.isMesh) { meshes.push(x); x.frustumCulled = false; x.material = Array.isArray(x.material) ? x.material.map((m) => m.clone()) : x.material.clone();
      for (const m of [].concat(x.material)) { m.clippingPlanes = null; m.clipIntersection = false; }   /* plans de coupe hérités de l'avatar du chat (manches relevées, bas qui se déroule) : ils suivent l'avatar du chat, pas ce clone, et coupaient des bouts de bras */
      if (/^(Shirt|Sweatshirt|Debardeur|Pants)/.test(x.name)) for (const m of [].concat(x.material)) { { const pa = /^Pants/.test(x.name); Object.assign(m, { polygonOffset: true, polygonOffsetFactor: pa ? 0 : -1.5, polygonOffsetUnits: pa ? 0 : -6 }); } gonfler(x, m, 0.0035);   /* le pantalon ne passe pas devant le t-shirt */ }
      if (/^Maillot/.test(x.name)) for (const m of [].concat(x.material)) Object.assign(m, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); } });   /* maillot : la peau dessous est déjà retirée (CorpsBras) ; gonflé, il laissait des fentes au bord */   /* vêtements tirés vers l'avant : évite que la peau perce le tissu quand le bras ou le dos bougent */   /* matériaux propres au jeu (découpe de la bouche, etc.) */
    /* repos : la pose de liaison (T) */
    racine.traverse((x) => { if (x.isSkinnedMesh) { x.skeleton.pose(); } });
    racine.updateMatrixWorld(true);
    const P = { racine, bones: os, meshes, femme: meshes.some((m) => /SoutienGorge|Culotte|Tete/.test(m.name)) };
    if (!P.femme) { const src = ['CorpsHaut', 'CorpsTaille'].map((n) => meshes.find((m) => m.name === n && m.isSkinnedMesh)).filter(Boolean);   /* bras nus : débardeur tiré de la peau (remplace le Maillot) */
      if (src.length === 2) { const d = debardeur(THREE, src, { masques: meshes.filter((m) => m.name === 'Body' && m.isSkinnedMesh) }); d.forEach((x) => meshes.push(x)); if (d.length) P.debardeur = d; } }
    if (!P.femme) { const nq = comblerNuque(THREE, meshes.find((m) => m.name === 'Body' && m.isSkinnedMesh)); if (nq) meshes.push(nq); }   /* fente de la nuque du scan */
    window.__P = P;   /* essais */
    const wp = (b) => b.getWorldPosition(V3(0, 0, 0));
    /* oriente l'os b pour que le segment b → enfant pointe vers dir (monde) */
    P.orienter = (nom, enfant, dir) => { const b = os[nom], c = os[enfant]; if (!b || !c) return; racine.updateMatrixWorld(true);
      const d0 = wp(c).sub(wp(b)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(d0, dir.clone().normalize());
      const qw = b.getWorldQuaternion(new THREE.Quaternion()), qp = b.parent.getWorldQuaternion(new THREE.Quaternion());
      b.quaternion.copy(qp.invert().multiply(q.multiply(qw))); b.updateMatrixWorld(true); };
    /* IK à deux os : amène le poignet (os Hand) de `cote` ('Left' | 'Right') sur `cible`, coude vers `pole` ; `doigts` = direction main → majeur */
    P.ik = (cote, cible, pole = V3(0, -1, 0), doigts = null, paume = null) => { racine.updateMatrixWorld(true);
      const S = wp(os[cote + 'Arm']), L1 = P._L1 || (P._L1 = {}), L2 = P._L2 || (P._L2 = {});
      if (!L1[cote]) { L1[cote] = wp(os[cote + 'ForeArm']).distanceTo(S); L2[cote] = wp(os[cote + 'Hand']).distanceTo(wp(os[cote + 'ForeArm'])); }
      const a1 = L1[cote], a2 = L2[cote], v = cible.clone().sub(S), d = Math.min(a1 + a2 - 1e-4, Math.max(Math.abs(a1 - a2) + 1e-4, v.length())), u = v.normalize();
      const w = pole.clone().addScaledVector(u, -pole.dot(u)); if (w.lengthSq() < 1e-8) w.set(0, -1, 0); w.normalize();
      const a = (a1 * a1 - a2 * a2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a1 * a1 - a * a)), E = S.clone().addScaledVector(u, a).addScaledVector(w, h), T = S.clone().addScaledVector(u, d);
      P.orienter(cote + 'Arm', cote + 'ForeArm', E.clone().sub(S)); P.orienter(cote + 'ForeArm', cote + 'Hand', T.clone().sub(E));
      if (doigts && os[cote + 'HandMiddle1']) P.orienter(cote + 'Hand', cote + 'HandMiddle1', doigts);
      if (paume && os[cote + 'HandIndex1'] && os[cote + 'HandPinky1']) {   /* roulis de la main : la paume regarde `paume` */
        racine.updateMatrixWorld(true); const W = wp(os[cote + 'Hand']), f = wp(os[cote + 'HandMiddle1']).sub(W).normalize(), ac = wp(os[cote + 'HandIndex1']).sub(wp(os[cote + 'HandPinky1'])).normalize();
        const n = V3(0, 0, 0).crossVectors(f, ac).multiplyScalar(cote === 'Right' ? -1 : 1).normalize(), want = paume.clone().addScaledVector(f, -paume.dot(f)).normalize();
        let ang = Math.acos(Math.max(-1, Math.min(1, n.dot(want)))); if (V3(0, 0, 0).crossVectors(n, want).dot(f) < 0) ang = -ang;
        const b = os[cote + 'Hand'], qw = b.getWorldQuaternion(new THREE.Quaternion()), qp = b.parent.getWorldQuaternion(new THREE.Quaternion());
        b.quaternion.copy(qp.invert().multiply(new THREE.Quaternion().setFromAxisAngle(f, ang).multiply(qw))); b.updateMatrixWorld(true); } };
    /* repère de la paume : poignet W, doigts f, paume n (normale côté paume), travers a (de l'auriculaire vers l'index) */
    P.paume = (cote) => { racine.updateMatrixWorld(true); const W = wp(os[cote + 'Hand']), f = wp(os[cote + 'HandMiddle1']).sub(W).normalize(), a = wp(os[cote + 'HandIndex1']).sub(wp(os[cote + 'HandPinky1'])).normalize();
      return { W, f, a, n: V3(0, 0, 0).crossVectors(f, a).multiplyScalar(cote === 'Right' ? -1 : 1).normalize() }; };
    /* doigts fléchis (prise d'un objet) : 0 = ouverts, 1 = poing */
    P.serrer = (cote, k = 0.6, pouce = 0.4) => { for (const d of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) for (const i of [1, 2, 3]) { const b = os[cote + 'Hand' + d + i]; if (!b) continue; const kk = d === 'Thumb' ? pouce * (i === 1 ? 0.3 : 0.6) : k * (i === 1 ? 0.9 : 0.7);
      b.quaternion.copy(b.userData.q0 || (b.userData.q0 = b.quaternion.clone())).multiply(new THREE.Quaternion().setFromAxisAngle(d === 'Thumb' ? V3(0, 0, cote === 'Left' ? -1 : 1) : V3(1, 0, 0), kk)); }   /* flexion des doigts : axe x local (Mixamo) */ racine.updateMatrixWorld(true); };
    /* main au repos, naturelle : doigts rapprochés (le scan les écarte en éventail) et légèrement fléchis vers la paume, chaque phalange autour
       de son vrai axe de flexion (calculé dans le monde : perpendiculaire au doigt et à la normale de la paume) — avec l'axe x local seul,
       certaines phalanges partaient de travers (doigts « tordus »). */
    P.mainNaturelle = (cote, flex = 0.22, rapproche = 0.55) => {
      const q = new THREE.Quaternion(), qp = new THREE.Quaternion();
      const tourne = (b, axeMonde, ang) => { b.parent.getWorldQuaternion(qp); const ax = axeMonde.clone().applyQuaternion(qp.clone().invert()).normalize(); b.quaternion.premultiply(q.setFromAxisAngle(ax, ang)); racine.updateMatrixWorld(true); };
      for (const d of ['Index', 'Middle', 'Ring', 'Pinky']) for (const i of [1, 2, 3]) { const b = os[cote + 'Hand' + d + i]; if (b) b.quaternion.copy(b.userData.q0 || (b.userData.q0 = b.quaternion.clone())); }
      racine.updateMatrixWorld(true); const pm = P.paume(cote), n = pm.n;
      for (const d of ['Index', 'Middle', 'Ring', 'Pinky']) {
        const b1 = os[cote + 'Hand' + d + '1'], b2 = os[cote + 'Hand' + d + '2']; if (!b1 || !b2) continue;
        if (d !== 'Middle') { const u = wp(b2).sub(wp(b1)), f = pm.f.clone(); u.addScaledVector(n, -u.dot(n)).normalize(); f.addScaledVector(n, -f.dot(n)).normalize();
          let ang = Math.acos(Math.max(-1, Math.min(1, u.dot(f)))); if (V3(0, 0, 0).crossVectors(u, f).dot(n) < 0) ang = -ang; tourne(b1, n, ang * rapproche); }
        [0.45, 0.85, 0.55].forEach((k, j) => { const b = os[cote + 'Hand' + d + (j + 1)], c = os[cote + 'Hand' + d + (j + 2)]; if (!b) return; const u = c ? wp(c).sub(wp(b)) : wp(b).sub(wp(b.parent)); const ax = V3(0, 0, 0).crossVectors(u, n); if (ax.lengthSq() < 1e-10) return; tourne(b, ax.normalize(), flex * k * (d === 'Pinky' ? 1.25 : d === 'Ring' ? 1.12 : 1)); });
      }
    };
    P.pose = (nom) => {
      racine.traverse((x) => { if (x.isSkinnedMesh) x.skeleton.pose(); }); racine.position.set(0, 0, 0); racine.rotation.set(0, 0, 0); racine.updateMatrixWorld(true);
      const bras = (s, x) => { P.orienter(s + 'Arm', s + 'ForeArm', V3(x * 0.24, -1, 0.02)); P.orienter(s + 'ForeArm', s + 'Hand', V3(x * 0.08, -1, 0.12)); };
      if (nom === 'debout') { bras('Left', 1); bras('Right', -1); }
      if (nom === 'ventre') { P.orienter('LeftArm', 'LeftForeArm', V3(0.45, -0.85, -0.2)); P.orienter('LeftForeArm', 'LeftHand', V3(0.3, -0.9, -0.1)); P.orienter('RightArm', 'RightForeArm', V3(-0.45, -0.85, -0.2)); P.orienter('RightForeArm', 'RightHand', V3(-0.3, -0.9, -0.1)); }
      if (nom === 'assis' || nom === 'assis_croise' || nom === 'assis_tension' || nom === 'assis_tension_croise') {
        const hy = wp(os.Hips).y, gen = wp(os.LeftLeg).y, cuisse = wp(os.LeftUpLeg).distanceTo(wp(os.LeftLeg));
        racine.position.y = -(hy - 0.5 - 0.06); racine.updateMatrixWorld(true);
        for (const [s, x] of [['Left', 1], ['Right', -1]]) { P.orienter(s + 'UpLeg', s + 'Leg', V3(x * 0.08, -0.06, 1)); P.orienter(s + 'Leg', s + 'Foot', V3(0, -1, 0.05)); P.orienter(s + 'Foot', s + 'ToeBase', V3(0, -0.4, 1)); }
        if (/croise/.test(nom)) { P.orienter('RightUpLeg', 'RightLeg', V3(0.25, 0.18, 1)); P.orienter('RightLeg', 'RightFoot', V3(0.45, -0.85, 0.2)); }
        bras('Right', -1);
        if (/tension/.test(nom)) { P.orienter('LeftArm', 'LeftForeArm', V3(0.42, -0.75, 0.52)); P.orienter('LeftForeArm', 'LeftHand', V3(0.02, -0.04, 1)); } else bras('Left', 1);
        void gen; void cuisse;
      }
      if (nom === 'couche') {   /* au sol sur le dos (réanimation) : tête vers −z, visage vers le haut ; dos posé sur le sol (rayon depuis le dessous) */
        P.orienter('LeftArm', 'LeftForeArm', V3(1, -0.95, 0.02)); P.orienter('LeftForeArm', 'LeftHand', V3(0.85, -1, 0.05)); P.orienter('RightArm', 'RightForeArm', V3(-1, -0.95, 0.02)); P.orienter('RightForeArm', 'RightHand', V3(-0.85, -1, 0.05));   /* bras écartés (~45°) : le côté du thorax reste accessible pour l'électrode */
        for (const [s, x] of [['Left', 1], ['Right', -1]]) { P.orienter(s + 'UpLeg', s + 'Leg', V3(x * 0.07, -1, 0)); P.orienter(s + 'Foot', s + 'ToeBase', V3(x * 0.25, -0.25, 1)); }
        racine.rotation.x = -Math.PI / 2; racine.updateMatrixWorld(true);
        let bas = 0; for (const os2 of ['Spine2', 'Hips', 'Head']) { const o = P.os(os2), h = P.surface(V3(o.x, -1, o.z), V3(0, 1, 0)); if (h) bas = Math.min(bas, h.point.y); }
        racine.position.y = -bas + 0.003; }
      racine.updateMatrixWorld(true);
    };
    /* tenues : habillé, ventre (abdomen découvert), bras (bras nus), cuisse */
    P.tenue = (mode) => { for (const m of meshes) { const n = m.name.replace(/\.\d+$/, ''); let v = true;
        if (/^(BasContention|CeintureLombaire|Corset|SoutienGorgeMastectomie|ProtheseMammaire_[GD]|Poignet|Debardeur|Bracelet|ShirtSansManches)/.test(n) && !/^SoutienGorge$/.test(n)) v = false;
        if (/^(CorpsHaut|CorpsTaille|CorpsBas|CorpsBras|Maillot)$/.test(n)) v = false;
        if (/^(Boxer_|CulotteNette)/.test(n) || (/^Ceinture_/.test(n) && /^(ventre|thorax|bras)$/.test(mode || ''))) v = false; if (/^Taille_/.test(n)) v = /^(ventre|thorax|bras)$/.test(mode || '');   /* sous-vêtements fabriqués par l'avatar du chat (pantalon toujours porté dans les jeux) */
        if (mode === 'ventre' || mode === 'thorax') { if (/^(Shirt|Sweatshirt|Maillot)$/.test(n)) v = false; if (/^(CorpsHaut|CorpsTaille)$/.test(n)) v = true; }
        if (mode === 'thorax' && /^SoutienGorge/.test(n)) v = false;   /* DAE : thorax nu, soutien-gorge retiré */
        if (mode === 'bras') { if (/^(Sweatshirt|Shirt)$/.test(n) && !P.femme) v = false; if (/^(Sweatshirt)$/.test(n)) v = false; if (!P.femme) { if (P.debardeur) { if (/^(CorpsHaut|CorpsTaille|Debardeur_)/.test(n)) v = true; } else if (/^(Maillot|CorpsBras)$/.test(n)) v = true; } }
        if (n === 'Culotte' && meshes.some((x) => /^Pants/.test(x.name))) v = false;
        if (n === 'SoutienGorge' && mode !== 'ventre' && meshes.some((x) => /^Shirt/.test(x.name))) v = false;
        m.visible = v; }
      manches(mode === 'bras' && P.femme); if (P.debardeur) P.debardeur.porter(mode === 'bras'); };
    /* patiente bras nus : les manches du t-shirt sont coupées par deux plans liés au tronc (comme les manches relevées du chat) ;
       avant, la manche restait et cachait le brassard posé sur la peau du bras */
    const plansManches = [new THREE.Plane(), new THREE.Plane()], tickManches = () => { const L = P.os('LeftArm'), Rr = P.os('RightArm'), S2 = P.os('Spine2'), N = P.os('Neck');
      const X = L.clone().sub(Rr).normalize(), U = N.clone().sub(S2).normalize(), ec = L.distanceTo(Rr) * 0.06;
      [[L, X], [Rr, X.clone().negate()]].forEach(([A, x], k) => { const n = x.clone().addScaledVector(U, 0.3).normalize(), P0 = A.clone().addScaledVector(x, -ec); plansManches[k].set(n.clone().negate(), n.dot(P0)); }); };
    /* triangles de la manche (portés par les os du bras au-delà de 4 % du bras, en pose de liaison) retirés, comme dans le chat :
       les plans seuls laissaient des lambeaux sous l'aisselle quand le bras est en avant */
    const sansManche = (src) => { if (src.userData.geoSans !== undefined) return src.userData.geoSans; src.userData.geoSans = null; src.userData.geo0 = src.geometry;
      const sk = src.skeleton, g = src.geometry; if (!sk || !g.index || !g.attributes.skinIndex) return null;
      const iOs = (n) => sk.bones.findIndex((b) => b.name.replace(/^mixamorig[_:]?/, '') === n);
      const bm = (n) => { const i = iOs(n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(src.bindMatrixInverse.clone().multiply(sk.boneInverses[i].clone().invert())); };
      const ax = ['Left', 'Right'].map((c) => [bm(c + 'Arm'), bm(c + 'ForeArm')]).filter((x) => x[0] && x[1]);
      const osBras = new Set(['Left', 'Right'].flatMap((c) => ['Arm', 'ForeArm', 'Hand'].map((n) => iOs(c + n))).filter((i) => i >= 0));
      const Pp = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, v = new THREE.Vector3(), idx = g.index.array, keep = [];
      const surBras = (i) => { let w = 0; for (let k = 0; k < 4; k++) if (osBras.has(SI.getComponent(i, k))) w += SW.getComponent(i, k); if (w < 0.5) return false;
        v.fromBufferAttribute(Pp, i); return ax.some(([S, E]) => { const d = E.clone().sub(S), L = d.length(); d.normalize(); return v.clone().sub(S).dot(d) / L > 0.04; }); };
      for (let t = 0; t < idx.length; t += 3) if (!(surBras(idx[t]) || surBras(idx[t + 1]) || surBras(idx[t + 2]))) keep.push(idx[t], idx[t + 1], idx[t + 2]);
      const ng = g.clone(); ng.setIndex(keep); return (src.userData.geoSans = ng); };   /* géométrie copiée : celle de l'avatar du chat reste intacte */
    const manches = (couper) => { for (const m of meshes) if (/^Shirt$/.test(m.name.replace(/\.\d+$/, ''))) { if (m.isSkinnedMesh) { const ng = couper ? sansManche(m) : null; m.geometry = ng || m.userData.geo0 || m.geometry; }
        for (const mt of [].concat(m.material)) { mt.clippingPlanes = couper ? plansManches : null; mt.clipShadows = couper; mt.needsUpdate = true; } }
      if (couper) { tickManches(); ticks.add(tickManches); } else ticks.delete(tickManches); };
    /* ventre découvert (homme) : on remonte les vêtements au lieu de les faire disparaître — peau coupée sous la ceinture, ceinture du pantalon
       et t-shirt + sweat roulés sous la poitrine (anneaux ajustés au corps par lancer de rayons) */
    const anneaux = [];
    const anneau = (y, marge, r, couleur, rugo = 0.85) => { racine.updateMatrixWorld(true); const c = P.os('Hips'), pts = [];
      const peau = (m) => /^(CorpsHaut|CorpsTaille|CorpsBas|Body|Tete|Peau)/.test(m.name);
      const vis = meshes.filter((m) => m.visible && peau(m)); vis.forEach((m) => { if (m.isSkinnedMesh) m.computeBoundingSphere(); }); const rc2 = new THREE.Raycaster();
      for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, d = V3(Math.cos(a), 0, Math.sin(a)); rc2.set(V3(c.x, y, c.z).addScaledVector(d, 0.45), d.clone().negate());
        const hs = rc2.intersectObjects(vis, false); let rr = 0.15; if (hs.length) rr = Math.min(...hs.map((h) => Math.hypot(h.point.x - c.x, h.point.z - c.z)));   /* le tronc = le point le plus proche de l'axe (pas le bras) */
        pts.push(V3(c.x, y, c.z).addScaledVector(d, rr + marge)); }
      const lis = pts.map((p, i) => p.clone().add(pts[(i + 1) % 40]).add(pts[(i + 39) % 40]).multiplyScalar(1 / 3));
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lis, true), 96, r, 10, true), new THREE.MeshStandardMaterial({ color: couleur, roughness: rugo })); scene.add(m); anneaux.push(m); return m; };
    P.relever = (on) => { anneaux.splice(0).forEach((m) => { scene.remove(m); m.geometry.dispose(); });
      const peaux2 = meshes.filter((m) => /^(CorpsHaut|CorpsTaille)/.test(m.name));
      if (!on) { for (const m of peaux2) for (const mt of [].concat(m.material)) { mt.clippingPlanes = null; mt.needsUpdate = true; } return; }
      racine.updateMatrixWorld(true); const pants = meshes.find((m) => /^Pants/.test(m.name)); let top = P.os('Hips').y + 0.08;
      if (pants) { const v = V3(0, 0, 0), pos = pants.geometry.attributes.position, ys = []; for (let i = 0; i < pos.count; i += 7) { pants.getVertexPosition(i, v); v.applyMatrix4(pants.matrixWorld); ys.push(v.y); } ys.sort((a, b) => a - b); top = ys[Math.floor(ys.length * 0.985)]; }
      const ceinture = top + 0.018, pl = [new THREE.Plane(V3(0, 1, 0), -(ceinture - 0.004))];   /* jean remonté à la taille : ceinture épaisse qui couvre le bord du pantalon */
      for (const m of peaux2) for (const mt of [].concat(m.material)) { mt.clippingPlanes = pl; mt.needsUpdate = true; }
      anneau(ceinture, 0.006, 0.021, 0x2c2e33, 0.9).scale.y = 1;                                   /* ceinture du jean */
      const ch = P.os('Spine2').y - 0.05; for (const [dy, mg, r, c] of [[0, 0.012, 0.024, 0xa9c2dc], [0.038, 0.024, 0.03, 0x4a4d52]]) { const a = anneau(ch + dy, mg, r, c); a.geometry.translate(0, -(ch + dy), 0); a.scale.y = 0.7; a.position.y = ch + dy; }   /* t-shirt et sweat roulés */
    };
    P.morph = (nom, v) => { for (const m of meshes) if (m.morphTargetDictionary && nom in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary[nom]] = v; };
    P.os = (nom) => wp(os[nom]);
    /* point de la peau (ou du vêtement) touché par un rayon */
    P.surface = (origine, dir, filtre = () => true) => { racine.updateMatrixWorld(true); const r = new THREE.Raycaster(origine, dir.clone().normalize(), 0, 3);
      const vis = meshes.filter((m) => m.visible && filtre(m)); vis.forEach((m) => { if (m.isSkinnedMesh) m.computeBoundingSphere(); });
      const h = r.intersectObjects(vis, false)[0]; if (!h) return null; const n = h.face ? h.face.normal.clone() : dir.clone().negate();
      return { point: h.point, normal: n.transformDirection(h.object.matrixWorld).normalize(), mesh: h.object }; };
    P.cliquerPeau = (filtre = () => true) => new Promise((r) => { const vis = () => meshes.filter((m) => m.visible && filtre(m)); const off = K.cible(racine, (e) => { vis().forEach((m) => { if (m.isSkinnedMesh) m.computeBoundingSphere(); });
      const h = K.rayon(e).intersectObjects(vis(), false)[0]; if (!h) return null; return { up: () => { const res = { point: h.point, normal: (h.face ? h.face.normal.clone() : V3(0, 0, 1)).transformDirection(h.object.matrixWorld).normalize(), mesh: h.object, fin: () => off() }; r(res); } }; }, -1); });
    /* bouche ouverte : repère l'ouverture réelle du modèle (lancer de rayons sur une copie figée de la tête, morphs et squelette appliqués)
       → { centre, largeur, hauteur, zLevres, zFond } en coordonnées monde (patient face à +z) */
    /* ouverture réelle de la bouche : grille de rayons de face, bouche ouverte puis fermée (formes de bouche remises à 0 le temps du calcul) ;
       l'ouverture = les cases où l'on voit nettement plus profond bouche ouverte. Avant : comparaison avec les points à ±2,4 cm, eux-mêmes
       dans la bouche quand elle est grande ouverte (ouverture sous-estimée, ou introuvable sur la patiente v5 → trou carré dans le menton). */
    P.bouche = () => { racine.updateMatrixWorld(true); const hd = P.os('Head');
      const visibles = meshes.filter((m) => { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
      const r = new THREE.Raycaster(), pas = 0.003, DX = 0.045, Y0 = 0.06, Y1 = -0.13;
      /* copie figée des triangles de la tête (pose et formes appliquées) : bien plus rapide que des rayons sur les maillages animés.
         Le côté du matériau est respecté (la cavité de la bouche de la v5 a ses normales vers l'intérieur : sa paroi avant, invisible,
         bouchait la bouche dans une copie double face) */
      const v = V3(0, 0, 0);
      const figer = () => { const tri = { [THREE.FrontSide]: [], [THREE.BackSide]: [], [THREE.DoubleSide]: [] };
        for (const m of visibles) { if (!m.geometry.attributes.position) continue; const pos = m.geometry.attributes.position, n = pos.count, w = new Float32Array(n * 3), dedans = new Uint8Array(n);
          for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); w[i * 3] = v.x; w[i * 3 + 1] = v.y; w[i * 3 + 2] = v.z; dedans[i] = Math.abs(v.x - hd.x) < 0.08 && v.y > hd.y + Y1 - 0.02 && v.y < hd.y + Y0 + 0.02 && v.z > hd.z - 0.04 ? 1 : 0; }
          const idx = m.geometry.index, nt = idx ? idx.count / 3 : n / 3, groupes = m.geometry.groups && m.geometry.groups.length ? m.geometry.groups : [{ start: 0, count: nt * 3, materialIndex: 0 }];
          for (const gr of groupes) { const mt = [].concat(m.material)[gr.materialIndex || 0] || [].concat(m.material)[0]; if (!mt || mt.visible === false) continue; const cible = tri[mt.side ?? THREE.FrontSide];
            for (let t = gr.start / 3; t < Math.min(nt, (gr.start + gr.count) / 3); t++) { const a = idx ? idx.getX(t * 3) : t * 3, b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
              if (dedans[a] && dedans[b] && dedans[c]) for (const k of [a, b, c]) cible.push(w[k * 3], w[k * 3 + 1], w[k * 3 + 2]); } } }
        return Object.entries(tri).filter(([, t]) => t.length).map(([side, t]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: +side })); }); };
      const grille = () => { const F = figer(), G = [];
        for (let dy = Y0; dy >= Y1; dy -= pas) { const row = []; for (let dx = -DX; dx <= DX + 1e-6; dx += pas) { r.set(V3(hd.x + dx, hd.y + dy, hd.z + 0.5), V3(0, 0, -1)); const h = r.intersectObjects(F, false)[0]; row.push(h ? h.point.z : -1); } G.push(row); }
        for (const f of F) f.geometry.dispose(); return G; };
      const ouvert = grille(), sauve = [], NOMS = ['MouthOpen', 'Jaw_Down', 'BoucheOuverte'];
      for (const m of meshes) if (m.morphTargetDictionary) for (const n of NOMS) if (n in m.morphTargetDictionary) { const k = m.morphTargetDictionary[n]; sauve.push([m, k, m.morphTargetInfluences[k]]); m.morphTargetInfluences[k] = 0; }
      const ferme = grille(); for (const [m, k, v] of sauve) m.morphTargetInfluences[k] = v;
      P._grille = { ouvert, ferme };
      const nx = ouvert[0].length, ic = Math.round(DX / pas), cases = [];
      ouvert.forEach((row, j) => row.forEach((z, i) => { const zf = ferme[j][i]; if (zf > 0 && (z < 0 || z < zf - 0.012) && Math.abs(i - ic) * pas < 0.035) cases.push([i, j]); }));
      if (!cases.length) return null;
      /* composante connexe la plus proche du milieu (évite le creux d'une narine ou du cou) */
      const cle = (i, j) => j * nx + i, dans = new Set(cases.map(([i, j]) => cle(i, j))); let meil = null;
      const vu = new Set(); for (const [i0, j0] of cases) { if (vu.has(cle(i0, j0))) continue; const comp = [], pile = [[i0, j0]]; vu.add(cle(i0, j0));
        while (pile.length) { const [i, j] = pile.pop(); comp.push([i, j]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = cle(i + a, j + b); if (dans.has(k) && !vu.has(k)) { vu.add(k); pile.push([i + a, j + b]); } } }
        const sc = comp.length - comp.reduce((s, [i]) => s + Math.abs(i - ic), 0) / comp.length * 2; if (!meil || sc > meil.sc) meil = { comp, sc }; }
      const C = meil.comp; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, zf = 1e9; const zl = [];
      for (const [i, j] of C) { const x = hd.x - DX + i * pas, y = hd.y + Y0 - j * pas; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); const zo = ouvert[j][i]; if (zo > 0) zf = Math.min(zf, zo); zl.push(ferme[j][i]); }
      zl.sort((a, b) => a - b); const zL = zl[Math.floor(zl.length / 2)];
      /* bord de l'ouverture bouche ouverte (lèvres, dents) : la découpe doit rester derrière, sinon elle mord la lèvre inférieure descendue avec la mâchoire */
      const dansC = new Set(C.map(([i, j]) => cle(i, j))), bords = [];
      for (const [i, j] of C) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (!dansC.has(cle(ii, jj)) && ouvert[jj] && ouvert[jj][ii] > 0) bords.push(ouvert[jj][ii]); }
      bords.sort((a, b) => a - b); const zBord = bords.length ? bords[Math.floor(bords.length * 0.1)] : zL - 0.01;
      if (C.length < 6) return null;
      return { centre: V3((x0 + x1) / 2, (y0 + y1) / 2, zL), largeur: x1 - x0 + pas, hauteur: y1 - y0 + pas, zLevres: zL, zBord, zFond: zf < 1e8 ? zf : zL - 0.05 }; };
    /* découpe une boîte dans le patient (intérieur de la bouche remplacé par un modèle détaillé) ; null pour annuler */
    P.decouper = (boite) => { const pl = boite ? [new THREE.Plane(V3(-1, 0, 0), boite.min.x), new THREE.Plane(V3(1, 0, 0), -boite.max.x), new THREE.Plane(V3(0, -1, 0), boite.min.y), new THREE.Plane(V3(0, 1, 0), -boite.max.y), new THREE.Plane(V3(0, 0, -1), boite.min.z), new THREE.Plane(V3(0, 0, 1), -boite.max.z)] : null;
      for (const m of meshes) for (const mt of [].concat(m.material)) { mt.clippingPlanes = pl; mt.clipIntersection = !!pl; mt.clipShadows = !!pl; mt.needsUpdate = true; } };
    /* ---------- anaphylaxie : urticaire géante (plaques en carte de géographie, confluentes, en relief) et angio-œdème ---------- */
    /* urticaire(k) : papules œdémateuses en carte de géographie, confluentes, en relief, sur fond de rougeur ; dessinées dans le shader de la peau
       par un bruit 3D sur la position de repos (même taille partout, sans couture d'UV) ; k (0–1) réglable en direct pour la voir apparaître */
    const peaux = () => meshes.filter((m) => !/Shirt|Sweat|Pants|Shoes|Maillot|Debardeur|Soutien|Culotte|Bas|Cheveux|Hair|Cils|Eye|Yeux|Bouche|Dents|Teeth|Tongue|Langue|Ceinture|Corset|Prothese|Bracelet|Tissu|Scalp/i.test(m.name));
    let urt = null;
    P.urticaire = (k = 1, { taille = 1 } = {}) => {
      if (!urt) { urt = { u: { value: 0 } };
        for (const m of peaux()) { const sc = 1 / Math.max(1e-6, m.matrixWorld.getMaxScaleOnAxis());
          for (const mt of [].concat(m.material)) { const prev = mt.onBeforeCompile; mt.onBeforeCompile = (sh, r) => { prev && prev(sh, r); sh.uniforms.uUrt = urt.u;
              sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vUrt;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvUrt = position / ${sc.toFixed(5)} * ${(1 / taille).toFixed(3)};`);
              sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vUrt; uniform float uUrt;
float hU(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float nU(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hU(i), hU(i + vec3(1, 0, 0)), f.x), mix(hU(i + vec3(0, 1, 0)), hU(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hU(i + vec3(0, 0, 1)), hU(i + vec3(1, 0, 1)), f.x), mix(hU(i + vec3(0, 1, 1)), hU(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fU(vec3 p) { return 0.55 * nU(p * 16.0) + 0.3 * nU(p * 37.0 + 7.0) + 0.15 * nU(p * 90.0 + 3.0); }`)
                .replace('#include <map_fragment>', `#include <map_fragment>
  float nUr = fU(vUrt), sUr = 0.655 - 0.1 * uUrt, plU = smoothstep(sUr, sUr + 0.03, nUr) * step(0.01, uUrt), coU = smoothstep(sUr + 0.05, sUr + 0.11, nUr) * step(0.01, uUrt), bdU = plU - coU;
  vec3 bU = diffuseColor.rgb;                                                                                         /* teintes multiplicatives : grain, poils et barbe restent visibles */
  bU = mix(bU, bU * vec3(1.1, 0.84, 0.84), 0.6 * uUrt);                                                               /* rougeur diffuse */
  bU = mix(bU, bU * vec3(1.26, 0.6, 0.7) + vec3(0.03, 0.0, 0.01), 0.85 * uUrt * plU);                                 /* papule rose-rouge */
  bU = mix(bU, bU * vec3(1.14, 0.5, 0.6), 0.5 * uUrt * bdU);                                                          /* liseré plus rouge */
  bU = mix(bU, bU * vec3(1.12, 1.02, 0.98) + vec3(0.04, 0.02, 0.02), 0.45 * uUrt * coU);                              /* centre plus pâle, œdémateux */
  diffuseColor.rgb = bU;`)
                .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float hUr = (plU * 0.6 + coU * 0.4) * uUrt * 0.0012; vec2 dH = vec2(dFdx(hUr), dFdy(hUr)); vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), R1 = cross(sY, normal), R2 = cross(normal, sX);
    float fD = dot(sX, R1) * faceDirection; vec3 gU = sign(fD) * (dH.x * R1 + dH.y * R2); normal = normalize(abs(fD) * normal - gU); }   /* relief des papules */`); };
            const k0 = mt.customProgramCacheKey ? mt.customProgramCacheKey.bind(mt) : () => ''; mt.customProgramCacheKey = () => k0() + '|urticaire'; mt.needsUpdate = true; } } }
      urt.u.value = k;
    };
    /* angio-œdème : gonflement des lèvres, des paupières, du visage et des mains (déplacement le long de la normale, amplitudes réglables en direct) */
    let oed = null;
    P.oedeme = ({ levres = 0, paupieres = 0, visage = 0, mains = 0 } = {}) => {
      if (!oed) {
        racine.updateMatrixWorld(true); const hd = P.os('Head'), v = V3(0, 0, 0), pts = [];
        for (const m of peaux()) { const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i += 3) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (Math.abs(v.x - hd.x) < 0.035 && v.y > hd.y - 0.12 && v.y < hd.y + 0.06) pts.push(v.clone()); } }
        const nez = pts.reduce((a, b) => (b.z > a.z ? b : a), pts[0] || hd.clone().add(V3(0, 0, 0.1)));
        const bande = pts.filter((p) => p.y < nez.y - 0.022 && p.y > nez.y - 0.055 && Math.abs(p.x - nez.x) < 0.012), lev = bande.reduce((a, b) => (b.z > a.z ? b : a), bande[0] || nez.clone().add(V3(0, -0.035, -0.01)));
        const yeux = []; for (const m of meshes) if (/eye|oeil|yeux/i.test(m.name) && !/brow|lash|cil/i.test(m.name)) { const bb = new THREE.Box3().setFromObject(m); if (!bb.isEmpty()) { const c = bb.getCenter(V3(0, 0, 0)); if (bb.getSize(V3(0, 0, 0)).x > 0.05) { yeux.push(c.clone().setX(c.x - 0.031), c.clone().setX(c.x + 0.031)); } else yeux.push(c); } }
        if (yeux.length < 2) yeux.splice(0, yeux.length, nez.clone().add(V3(-0.031, 0.036, -0.02)), nez.clone().add(V3(0.031, 0.036, -0.02)));
        const lu = lev.clone().add(V3(0, 0.006, -0.002)), ld = lev.clone().add(V3(0, -0.009, -0.004)), pa = yeux.slice(0, 2).map((e) => e.clone().add(V3(0, 0.004, 0.011)));
        const mainsIdx = new Set(); meshes.forEach((m) => { if (m.skeleton) m.skeleton.bones.forEach((b, i) => { if (/Hand/.test(b.name)) mainsIdx.add(m.uuid + ':' + i); }); });
        oed = { u: { value: new THREE.Vector4(0, 0, 0, 0) } };
        for (const m of peaux()) {
          m.geometry = m.geometry.clone(); const pos = m.geometry.attributes.position, nrm = m.geometry.attributes.normal, n = pos.count, at = new Float32Array(n * 4), inv = new THREE.Matrix4().copy(m.matrixWorld).invert();
          const loc = (w) => w.clone().applyMatrix4(inv), LU = loc(lu), LD = loc(ld), PA = pa.map(loc), NZ = loc(nez.clone().add(V3(0, -0.01, -0.03))), si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
          const g = (a, b, r) => Math.exp(-a.distanceToSquared(b) / (r * r));
          for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i);
            at[i * 4] = Math.max(g(v, LU, 0.011), g(v, LD, 0.012)) * (v.z > LU.z - 0.018 ? 1 : 0); at[i * 4 + 1] = Math.max(g(v, PA[0], 0.01), g(v, PA[1], 0.01)) * (v.z > PA[0].z - 0.012 ? 1 : 0);
            at[i * 4 + 2] = g(v, NZ, 0.06) * (v.z > NZ.z - 0.04 ? 1 : 0);
            if (si && sw && m.skeleton) { let t = 0; for (let c = 0; c < 4; c++) if (mainsIdx.has(m.uuid + ':' + si.getComponent(i, c))) t += sw.getComponent(i, c); at[i * 4 + 3] = t; } }
          void nrm; m.geometry.setAttribute('aOed', new THREE.BufferAttribute(at, 4));
          for (const mt of [].concat(m.material)) { const prev = mt.onBeforeCompile; mt.onBeforeCompile = (sh, r) => { prev && prev(sh, r); sh.uniforms.uOed = oed.u;
              sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aOed; uniform vec4 uOed;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(objectNormal) * dot(aOed, uOed);'); };
            const k0 = mt.customProgramCacheKey ? mt.customProgramCacheKey.bind(mt) : () => ''; mt.customProgramCacheKey = () => k0() + '|oedeme'; mt.needsUpdate = true; }
        }
        oed.points = { levre: lev, yeux };
      }
      const s = racine.matrixWorld.getMaxScaleOnAxis() || 1; oed.u.value.set(levres * 0.009 / s, paupieres * 0.0045 / s, visage * 0.004 / s, mains * 0.0035 / s); return oed.points;
    };
    P.pose('debout'); P.tenue('habille');
    K.P = P; return P;
  };
  taille(); return K;
}
