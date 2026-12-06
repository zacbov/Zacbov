/* Scène 3D des gestes : rendu three dans le cadre d'un mini-jeu, patient (clone de l'avatar du cas, sinon modèle glb) posé
   par orientation des os, tenues, lancer de rayon sur la peau, et gestes à la souris sur les objets 3D :
   clic, glisser (sur un plan), maintenir, secouer (va-et-vient à l'écran), tourner (cercles autour d'un point).
   Les instruments sont dessinés en code (instruments3d.js). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clone as cloneSquelette } from 'three/addons/utils/SkeletonUtils.js';

export { THREE };
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const cacheGlb = new Map();

export async function kit3d(J, o = {}) {
  const hote = J.sc, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping;
  hote.prepend(R.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(o.fond || 0xe8e2d6);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xfffbf2, 0x8a8174, 0.7));
  const cle = new THREE.DirectionalLight(0xfff1de, 1.8); cle.position.set(-1.2, 3, 2.4); scene.add(cle);
  const rim = new THREE.DirectionalLight(0xdfe8ff, 0.7); rim.position.set(1.5, 2, -2); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(o.fov || 32, 1, 0.01, 30); cam.position.set(0, 1.4, 2); const regard = V3(0, 1.1, 0);
  const sol = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 0.9 })); sol.rotation.x = -Math.PI / 2; scene.add(sol);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({ color: 0xe7ddc9, roughness: 0.95 })); mur.position.set(0, 3, -1.6); scene.add(mur);
  const taille = () => { const w = hote.clientWidth || 600, h = hote.clientHeight || 400; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(taille); ro.observe(hote); taille();
  const ticks = new Set(); let tw = [], last = performance.now(), vivant = true;
  R.setAnimationLoop((t) => { if (!vivant) return; const dt = Math.min(0.05, (t - last) / 1000); last = t;
    for (let i = tw.length - 1; i >= 0; i--) { const w = tw[i]; w.t += dt; const k = Math.min(1, w.t / w.d), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; w.f(e); if (k >= 1) { tw.splice(i, 1); w.ok(); } }
    ticks.forEach((f) => f(dt, t / 1000)); cam.lookAt(regard); R.render(scene, cam); });
  const K = { THREE, scene, cam, R, regard, ticks, o: {} }; window.__K = K;   /* essais */
  K.tween = (d, f) => new Promise((ok) => tw.push({ t: 0, d, f, ok }));
  K.attendre = (s) => K.tween(s, () => {});
  K.vers = (pos, look, d = 0.8) => { const p0 = cam.position.clone(), l0 = regard.clone(); return K.tween(d, (e) => { cam.position.lerpVectors(p0, pos, e); regard.lerpVectors(l0, look, e); }); };
  K.add = (obj) => { scene.add(obj); return obj; };
  K.fermer = () => { vivant = false; ro.disconnect(); R.setAnimationLoop(null); R.dispose(); pm.dispose(); };
  const f0 = J.fermer; J.fermer = (r) => { K.fermer(); f0(r); };

  /* ---------- souris : objets cibles, plans, écran ---------- */
  const rc = new THREE.Raycaster(), ndc = new THREE.Vector2(), el = R.domElement;
  K.rayon = (e) => { const r = el.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rc.setFromCamera(ndc, cam); return rc; };
  K.touche = (e, objs) => K.rayon(e).intersectObjects(Array.isArray(objs) ? objs : [objs], true)[0] || null;
  K.surPlan = (e, plan) => { const p = V3(0, 0, 0); return K.rayon(e).ray.intersectPlane(plan, p) ? p : null; };
  K.planVue = (point) => new THREE.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(V3(0, 0, 0)).negate(), point);
  K.ecran = (v) => { const r = el.getBoundingClientRect(), s = v.clone().project(cam); return { x: (s.x + 1) / 2 * r.width, y: (1 - s.y) / 2 * r.height }; };
  const cibles = []; let prise = null;
  /* cible(obj, f) : f(e, hit) → { move(e), up(e) } pour glisser, ou rien (simple clic) ; retirée par la fonction renvoyée */
  K.cible = (obj, f, prio = 0) => { const c = { obj, f, prio }; cibles.push(c); return () => { const i = cibles.indexOf(c); if (i >= 0) cibles.splice(i, 1); }; };
  el.addEventListener('pointerdown', (e) => { let best = null; for (const c of cibles) { if (!visibleRec(c.obj)) continue; const h = K.touche(e, c.obj); if (h && (!best || c.prio > best.c.prio || (c.prio === best.c.prio && h.distance < best.h.distance))) best = { c, h }; }
    if (!best) return; const g = best.c.f(e, best.h); if (g) { prise = g; el.setPointerCapture(e.pointerId); e.preventDefault(); } });
  el.addEventListener('pointermove', (e) => { if (prise && prise.move) prise.move(e); });
  const fin = (e) => { if (prise) { const p = prise; prise = null; p.up && p.up(e); } }; el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
  const visibleRec = (o2) => { for (let x = o2; x; x = x.parent) if (!x.visible) return false; return true; };
  K.clic = (map) => new Promise((r) => { const off = []; for (const [k, obj] of Object.entries(map)) off.push(K.cible(obj, (e, h) => { const res = map.__filtre ? map.__filtre(k, h) : true; if (res === false) return; off.forEach((f) => f()); r({ cle: k, hit: h }); })); });
  K.maintenir = (obj, tick) => new Promise((r) => { const off = K.cible(obj, () => { const t0 = performance.now(); let on = true; const f = () => { if (!on) return; tick && tick(performance.now() - t0); requestAnimationFrame(f); }; f();
    return { up: () => { on = false; off(); r(performance.now() - t0); } }; }, 5); });
  K.secouer = (obj, { axe = 'x', amp = 22, n = 8, onPas } = {}) => new Promise((r) => { let c = 0, dir = 0, ext = null, fini = false; const off = K.cible(obj, (e) => { ext = axe === 'x' ? e.clientX : e.clientY;
    return { move: (ev) => { if (fini) return; const v = axe === 'x' ? ev.clientX : ev.clientY, d = Math.sign(v - ext); onPas && onPas(c, (v - ext) / 60, false);
      if (dir === 0 && Math.abs(v - ext) > amp) { dir = d; ext = v; return; } if (d === dir) ext = v; else if (Math.abs(v - ext) > amp) { dir = -dir; ext = v; c++; onPas && onPas(c, 0, true); if (c >= n) { fini = true; off(); r(c); } } } }; }); });
  K.tourner = (obj, centre, { n = 1, onAngle } = {}) => new Promise((r) => { const off = K.cible(obj, (e) => { const c = K.ecran(centre); const r0 = el.getBoundingClientRect(); let a0 = Math.atan2(e.clientY - r0.top - c.y, e.clientX - r0.left - c.x), cum = 0;
    return { move: (ev) => { const a = Math.atan2(ev.clientY - r0.top - c.y, ev.clientX - r0.left - c.x); let d = a - a0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; a0 = a; cum += d; onAngle && onAngle(cum); if (Math.abs(cum) >= n * 2 * Math.PI) { off(); prise = null; r(cum); } } }; }); });
  /* glisser un objet sur un plan ; contraintes par la fonction lim(p) → p ; fini quand ok(p) au relâchement */
  K.glisserSur = (obj, plan, { lim = (p) => p, ok = () => true, decal = null, move } = {}) => new Promise((r) => { const off = K.cible(obj, (e) => { const p0 = K.surPlan(e, plan); if (!p0) return null; const d = obj.position.clone().sub(obj.parent.worldToLocal(p0.clone()));
    return { move: (ev) => { const p = K.surPlan(ev, plan); if (!p) return; obj.position.copy(lim(obj.parent.worldToLocal(p).add(decal || d))); move && move(obj.position); }, up: () => { if (ok(obj.position)) { off(); r(obj.position.clone()); } } }; }); });
  /* halo pulsant sur un point (indication) */
  K.halo = (pos, r = 0.02, couleur = 0xff7a45) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 8, 32), new THREE.MeshBasicMaterial({ color: couleur, depthTest: false, transparent: true })); m.renderOrder = 9; m.position.copy(pos); scene.add(m);
    const f = (dt, t) => { m.quaternion.copy(cam.quaternion); m.scale.setScalar(1 + 0.15 * Math.sin(t * 6)); }; ticks.add(f); m.userData.off = () => { ticks.delete(f); scene.remove(m); }; return m; };
  /* texte sur un plan (canvas) */
  K.texte = (w, h, dessin, px = 256) => { const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.userData.set = (...a) => { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); dessin(g, cv.width, cv.height, ...a); t.needsUpdate = true; }; m.userData.set(); return m; };

  /* ---------- patient ---------- */
  K.patient = async ({ A = null, glb = null, draco = null } = {}) => {
    let racine;
    if (A && A._skin && A._skin.gltf) { racine = cloneSquelette(A._skin.gltf.scene); }
    else {
      let g = cacheGlb.get(glb); if (!g) { const L = new GLTFLoader(); const D = new DRACOLoader().setDecoderPath(draco || window.AVATAR_DRACO || window.LABO_DRACO || 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/'); L.setDRACOLoader(D); g = await L.loadAsync(glb); cacheGlb.set(glb, g); }
      racine = cloneSquelette(g.scene);
    }
    racine.position.set(0, 0, 0); racine.rotation.set(0, 0, 0); racine.scale.setScalar(1); scene.add(racine);
    const os = {}, meshes = []; racine.traverse((x) => { if (x.isBone) os[x.name.replace(/^mixamorig[_:]?/, '')] = x; if (x.isMesh) { meshes.push(x); x.frustumCulled = false; } });
    /* repos : la pose de liaison (T) */
    racine.traverse((x) => { if (x.isSkinnedMesh) { x.skeleton.pose(); } });
    racine.updateMatrixWorld(true);
    const P = { racine, bones: os, meshes, femme: meshes.some((m) => /SoutienGorge|Culotte|Tete/.test(m.name)) };
    const wp = (b) => b.getWorldPosition(V3(0, 0, 0));
    /* oriente l'os b pour que le segment b → enfant pointe vers dir (monde) */
    P.orienter = (nom, enfant, dir) => { const b = os[nom], c = os[enfant]; if (!b || !c) return; racine.updateMatrixWorld(true);
      const d0 = wp(c).sub(wp(b)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(d0, dir.clone().normalize());
      const qw = b.getWorldQuaternion(new THREE.Quaternion()), qp = b.parent.getWorldQuaternion(new THREE.Quaternion());
      b.quaternion.copy(qp.invert().multiply(q.multiply(qw))); b.updateMatrixWorld(true); };
    P.pose = (nom) => {
      racine.traverse((x) => { if (x.isSkinnedMesh) x.skeleton.pose(); }); racine.position.set(0, 0, 0); racine.updateMatrixWorld(true);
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
      racine.updateMatrixWorld(true);
    };
    /* tenues : habillé, ventre (abdomen découvert), bras (bras nus), cuisse */
    P.tenue = (mode) => { for (const m of meshes) { const n = m.name.replace(/\.\d+$/, ''); let v = true;
        if (/^(BasContention|CeintureLombaire|Corset|SoutienGorgeMastectomie|ProtheseMammaire_[GD]|Poignet|Debardeur|Bracelet)$/.test(n)) v = false;
        if (/^(CorpsHaut|CorpsTaille|CorpsBas|CorpsBras|Maillot)$/.test(n)) v = false;
        if (mode === 'ventre') { if (/^(Shirt|Sweatshirt|Maillot)$/.test(n)) v = false; if (/^(CorpsHaut|CorpsTaille)$/.test(n)) v = true; }
        if (mode === 'bras') { if (/^(Sweatshirt|Shirt)$/.test(n) && !P.femme) v = false; if (/^(Sweatshirt)$/.test(n)) v = false; if (!P.femme && /^(Maillot|CorpsBras)$/.test(n)) v = true; }
        if (n === 'Culotte' && meshes.some((x) => /^Pants/.test(x.name))) v = false;
        if (n === 'SoutienGorge' && mode !== 'ventre' && meshes.some((x) => /^Shirt/.test(x.name))) v = false;
        m.visible = v; } };
    P.morph = (nom, v) => { for (const m of meshes) if (m.morphTargetDictionary && nom in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary[nom]] = v; };
    P.os = (nom) => wp(os[nom]);
    /* point de la peau (ou du vêtement) touché par un rayon */
    P.surface = (origine, dir, filtre = () => true) => { racine.updateMatrixWorld(true); const r = new THREE.Raycaster(origine, dir.clone().normalize(), 0, 3);
      const vis = meshes.filter((m) => m.visible && filtre(m)); vis.forEach((m) => { if (m.isSkinnedMesh) m.computeBoundingSphere(); });
      const h = r.intersectObjects(vis, false)[0]; if (!h) return null; const n = h.face ? h.face.normal.clone() : dir.clone().negate();
      return { point: h.point, normal: n.transformDirection(h.object.matrixWorld).normalize(), mesh: h.object }; };
    P.cliquerPeau = (filtre = () => true) => new Promise((r) => { const vis = () => meshes.filter((m) => m.visible && filtre(m)); const off = K.cible(racine, (e) => { vis().forEach((m) => { if (m.isSkinnedMesh) m.computeBoundingSphere(); });
      const h = K.rayon(e).intersectObjects(vis(), false)[0]; if (!h) return null; return { up: () => { const res = { point: h.point, normal: (h.face ? h.face.normal.clone() : V3(0, 0, 1)).transformDirection(h.object.matrixWorld).normalize(), mesh: h.object, fin: () => off() }; r(res); } }; }, -1); });
    P.pose('debout'); P.tenue('habille');
    K.P = P; return P;
  };
  taille(); return K;
}
