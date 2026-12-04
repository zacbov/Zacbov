/* commandant.js : moniteur du Commandant Declèves dans la console.
   La photo du Commandant en stase et, par-dessus, son cœur et son cerveau en hologramme, À LEUR VRAIE PLACE :
   la caméra de la photo a été retrouvée (focale, position, angle) en recalant un corps 3D sur 19 points du corps du
   Commandant (tête, épaules, coudes, poignets, hanches, genoux, chevilles : écart moyen ≈ 5 px sur 1600).
   Ce corps 3D (celui du patient de l'outil patient, avec ses organes CorpoAtlas / Visible Human) a été posé comme lui
   (tête basculée sur l'oreiller, bras, jambes) ; cœur, cerveau et cage thoracique sont rendus avec la caméra
   de la photo, donc avec la même perspective. commandant_pose.glb contient ces maillages déjà posés.
   La toile 3D est noire et posée sur la photo en mode « écran » (CSS mix-blend-mode: screen) : seule la lumière s'ajoute.
   Le cœur bat, un tracé ECG défile, un balayage de scanner suit la silhouette du Commandant, et tout suit la partie :
     - stase : cœur lent (≈ 40 / min), cerveau envahi par le Xéno-Opioïde (violet) ;
     - chaque étape réussie nettoie un quart du cerveau (onde de lumière) ;
     - le cœur s'accélère avec le temps qui passe, et s'emballe dans les 10 dernières minutes (ambre puis rouge) ;
     - victoire : cerveau limpide, rythme normal ; défaite : le tracé devient plat.
   Un clic agrandit le moniteur au centre de l'écran (re-clic pour le réduire). ?commandant=0 dans l'adresse = sans moniteur. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const DOSSIER = 'commandant/';
/* photo d'origine 1600 × 1600 ; commandant.jpg en est le cadrage x 240→1320, y 332→1132 (1080 × 800) */
const PHOTO = { plein: [1600, 1600], cadre: [240, 332, 1080, 800] };
/* caméra retrouvée (convention OpenCV : x_cam = R·X + t, R donné en vecteur de rotation), focale en pixels de la photo d'origine */
const CAMERA = { rvec: [2.573663568408287, 0.3243861301595297, -0.017677876560114287], t: [-0.2546113834569126, 0.8375942451773186, 3.5300358787085977], f: 2583.7426411468055 };
const COULEURS = { calme: new THREE.Color('#7fe3ff'), alerte: new THREE.Color('#ffb347'), critique: new THREE.Color('#ff5a5f'), gueri: new THREE.Color('#8affd2'), toxine: new THREE.Color('#b65cff'), eteint: new THREE.Color('#5a6270') };
const ECLAT = { Coeur: 0.75, Cerveau: 0.9, Thorax: 0.13 };   // cerveau : surface seule ; côtes en transparence, à peine visibles
const REMPLIR = { Cerveau: 0.3 }, BORD = { Cerveau: 1.3 };          // cerveau : surtout les contours des circonvolutions, le visage reste visible

/* hologramme : bords lumineux (Fresnel), toxine qui ondule, onde de nettoyage, fines lignes de balayage */
function materiau(nom) {
  return new THREE.ShaderMaterial({
    uniforms: { uCouleur: { value: COULEURS.calme.clone() }, uToxine: { value: COULEURS.toxine.clone() }, uPoison: { value: 0 }, uFlash: { value: 0 }, uFront: { value: -1 },
      uIntensite: { value: 1 }, uTemps: { value: 0 }, uScan: { value: -10 }, uBas: { value: 0 }, uHaut: { value: 1 }, uCouleurs: { value: nom === 'Coeur' || nom === 'Cerveau' ? 1 : 0 },
      uRemplir: { value: REMPLIR[nom] ?? 1 }, uBord: { value: BORD[nom] ?? 1 }, uProf: { value: new THREE.Vector2(0, 1) }, uFondu: { value: 0.6 }, uBalayage: { value: nom === 'Cerveau' ? 0.35 : 0.9 } },
    vertexShader: `
      attribute vec3 color; varying vec3 vN; varying vec3 vC; varying vec3 vP; varying vec3 vV; varying float vProf;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vC = color; vP = (modelMatrix * vec4(position, 1.0)).xyz; vProf = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `
      uniform vec3 uCouleur; uniform vec3 uToxine; uniform float uPoison; uniform float uFlash; uniform float uFront; uniform float uIntensite; uniform float uTemps;
      uniform float uScan; uniform float uBas; uniform float uHaut; uniform float uCouleurs; uniform float uRemplir; uniform float uBord; uniform vec2 uProf; uniform float uFondu; uniform float uBalayage;
      varying vec3 vN; varying vec3 vC; varying vec3 vP; varying vec3 vV; varying float vProf;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), vV)), 1.7 * uBord);
        float lum = mix(0.6, dot(vC, vec3(0.33)), uCouleurs);
        vec3 base = uCouleur * (0.12 + 0.3 * lum) * uRemplir + uCouleur * rim * 1.15 * uBord;
        float h = clamp((vP.y - uBas) / max(1e-3, uHaut - uBas), 0.0, 1.0);          // 0 en bas de l'organe, 1 en haut
        float pulse = 0.5 + 0.5 * sin(uTemps * 2.3 + vP.y * 140.0 + vP.x * 90.0);
        float poison = uPoison * (0.55 + 0.45 * pulse);
        vec3 col = mix(base, uToxine * (0.3 + rim * 1.1), poison);
        float onde = uFront > -0.5 ? exp(-pow((h - uFront) * 7.0, 2.0)) : 0.0;           // onde de nettoyage, de bas en haut
        float scan = exp(-pow((vP.y - uScan) * 28.0, 2.0));                               // passage du scanner
        col += vec3(0.85, 1.0, 1.0) * (onde * 1.3 + uFlash * 0.5 + scan * uBalayage);
        float lignes = 0.8 + 0.2 * sin(gl_FragCoord.y * 1.7);
        float fondu = 1.0 - uFondu * clamp((vProf - uProf.x) / max(1e-3, uProf.y - uProf.x), 0.0, 1.0);   // le fond de l'organe s'estompe : relief
        gl_FragColor = vec4(col * uIntensite * lignes * fondu, 1.0);
      }`,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}
/* silhouette du Commandant : seulement la bande lumineuse du scanner, et un très léger liseré */
function materiauCorps() {
  return new THREE.ShaderMaterial({
    uniforms: { uCouleur: { value: COULEURS.calme.clone() }, uScan: { value: -10 }, uIntensite: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uCouleur; uniform float uScan; uniform float uIntensite; varying vec3 vN; varying vec3 vP; varying vec3 vV;
      void main() {
        float d = vP.y - uScan;
        float bande = exp(-pow(d * 34.0, 2.0)) + 0.25 * exp(-pow(d * 10.0, 2.0)) * step(0.0, d);   // trait net + courte traîne derrière lui
        float rim = pow(1.0 - abs(dot(normalize(vN), vV)), 3.0) * 0.06;
        float a = (bande * 0.55 + rim) * uIntensite;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uCouleur * a * (0.8 + 0.2 * sin(gl_FragCoord.y * 1.7)), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

export async function creerMoniteur(boite, { etat = () => ({}), draco = 'lib/three/addons/libs/draco/' } = {}) {
  boite.innerHTML = `<img src="${DOSSIER}commandant.jpg" alt="Le Commandant Xavier Declèves en stase cryogénique"><canvas class="organes"></canvas>
    <div class="bas"><canvas class="ecg"></canvas><div class="legende"><b>Cdt X. Declèves</b><span class="fc">FC --</span><span class="etat">Stase cryogénique</span></div></div>`;
  const toile = boite.querySelector('canvas.organes'), ecg = boite.querySelector('canvas.ecg'), gE = ecg.getContext('2d');
  /* toile noire posée sur la photo en « mode écran » (CSS mix-blend-mode: screen) : le noir ne change rien, la lumière s'ajoute */
  const R = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'low-power' });
  R.setClearColor(0x000000, 1); R.autoClear = false;
  /* une couche par organe, rendues l'une après l'autre (on efface la profondeur entre deux) : chaque hologramme reste visible à travers les autres */
  const couches = ['Corps', 'Thorax', 'Coeur', 'Cerveau'], scenes = Object.fromEntries(couches.map((n) => [n, new THREE.Scene()]));
  /* surface la plus proche seulement (pré-passe de profondeur) : évite que les replis du cerveau s'additionnent en une tache blanche */
  const SURFACE = { Corps: true, Cerveau: true, Coeur: false, Thorax: false };
  const prePasse = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });

  /* caméra de la photo */
  const [PW, PH] = PHOTO.plein, [cx, cy, cw, ch] = PHOTO.cadre;
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(PH / 2 / CAMERA.f) * 180 / Math.PI, PW / PH, 0.05, 30);
  cam.setViewOffset(PW, PH, cx, cy, cw, ch);
  const rv = new THREE.Vector3(...CAMERA.rvec), Rm = new THREE.Matrix4().makeRotationAxis(rv.clone().normalize(), rv.length());   // monde → caméra
  const Rt = Rm.clone().transpose(), centre = new THREE.Vector3(...CAMERA.t).applyMatrix4(Rt).multiplyScalar(-1);
  const M = Rt.clone().multiply(new THREE.Matrix4().makeScale(1, -1, -1)); M.setPosition(centre);
  cam.matrixAutoUpdate = false; cam.matrix.copy(M); cam.matrixWorld.copy(M); cam.matrixWorldInverse.copy(M).invert();

  /* maillages posés comme le Commandant */
  const gltf = await new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(draco)).loadAsync(DOSSIER + 'commandant_pose.glb');
  const O = {}, corps = [];
  gltf.scene.updateMatrixWorld(true);
  const habiller = (grp, g, mat, surface) => {         // pré-passe (profondeur seule) puis hologramme sur la surface retenue
    if (surface) { const p = new THREE.Mesh(g, prePasse); p.renderOrder = 0; grp.add(p); mat.depthTest = true; mat.depthFunc = THREE.LessEqualDepth; }
    const m = new THREE.Mesh(g, mat); m.renderOrder = 1; grp.add(m); return m;
  };
  gltf.scene.traverse((n) => {
    if (!n.isMesh) return;
    const g = n.geometry.clone().applyMatrix4(n.matrixWorld); if (!g.attributes.normal) g.computeVertexNormals();
    if (/^Corps_/.test(n.name)) { corps.push(habiller(scenes.Corps, g, materiauCorps(), SURFACE.Corps)); return; }
    const nom = n.name.replace(/[_.]\d+$/, ''); if (!scenes[nom]) return;
    g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z);                     // centré sur lui-même : le cœur bat autour de son centre
    const mat = materiau(nom); mat.uniforms.uBas.value = b.min.y; mat.uniforms.uHaut.value = b.max.y;
    const rayon = b.getSize(new THREE.Vector3()).length() / 2, dist = c.distanceTo(centre); mat.uniforms.uProf.value.set(dist - rayon * 0.8, dist + rayon * 0.8);
    const grp = new THREE.Group(); grp.position.copy(c); scenes[nom].add(grp); habiller(grp, g, mat, SURFACE[nom]);
    O[nom] = { grp, u: mat.uniforms, c };
  });
  const yScan = { haut: 1.86, bas: -0.05 };   // le scanner parcourt le corps de la tête aux pieds (repère du corps 3D, en mètres)

  /* taille : la toile couvre la photo (même rapport) */
  const ajuster = () => { const w = toile.clientWidth, h = toile.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(w, h, false); ecg.width = ecg.clientWidth * Math.min(2, devicePixelRatio); ecg.height = ecg.clientHeight * Math.min(2, devicePixelRatio); };
  new ResizeObserver(ajuster).observe(boite); ajuster();
  boite.addEventListener('click', () => { boite.classList.toggle('grand'); setTimeout(ajuster, 50); });

  /* état de la partie → rythme, couleurs, toxine */
  let poison = 1, flash = 0, front = -1, couleur = COULEURS.calme.clone(), bpm = 40, phase = 0, plat = 0;
  let scanT = 2.5, scanFige = null;                   // secondes avant le prochain passage du scanner ; hauteur figée (essais)
  const ondeNettoyage = () => { front = 0; flash = 1; scanT = Math.min(scanT, 0.2); };
  addEventListener('obs-evenement', (e) => { const t = e.detail.type; if (t === 'code_valide' || t === 'extraction' || t === 'victoire') ondeNettoyage(); });
  function cible() {
    const e = etat() || {}, v = (e.valides || []).length, s = e.temps_restant ?? 3600, total = e.duree || 3600;
    if (e.resultat === 'victoire') return { poison: 0, bpm: 68, couleur: COULEURS.gueri, texte: 'Constantes normales', plat: 0 };
    if (e.resultat === 'defaite') return { poison: 1, bpm: 0, couleur: COULEURS.eteint, texte: 'Arrêt du caisson', plat: 1 };
    if (!e.en_cours) return { poison: 1, bpm: 40, couleur: COULEURS.calme, texte: 'Stase cryogénique', plat: 0 };
    const usure = 1 - s / total, poisonV = 1 - v / 4;
    let b = 40 + usure * 45, c = COULEURS.calme;
    if (s < 600) { b = 95 + (1 - s / 600) * 45; c = s < 180 ? COULEURS.critique : COULEURS.alerte; }
    return { poison: poisonV, bpm: b, couleur: c, texte: `Neurotoxine ${Math.round(poisonV * 100)} %`, plat: 0 };
  }
  /* battement « lub-dub » : 0 → 1 → 0 */
  const battement = (ph) => { const a = Math.exp(-Math.pow((ph - 0.04) * 22, 2)), b = Math.exp(-Math.pow((ph - 0.22) * 26, 2)) * 0.6; return a + b; };
  const qrs = (ph, b) => { // tracé ECG simplifié (P, Q, R, S, T), durées en secondes quel que soit le rythme
    const T = 60 / Math.max(30, b), t = (ph > 0.75 ? ph - 1 : ph) * T;          // temps depuis le pic R
    const g = (c, l, h) => h * Math.exp(-Math.pow((t - c) / l, 2));
    return g(-0.16, 0.035, 0.12) - g(-0.03, 0.01, 0.12) + g(0, 0.012, 1.0) - g(0.03, 0.012, 0.25) + g(0.26, 0.06, 0.28);
  };
  const trace = []; let tPrec = performance.now() / 1000, accu = 0, scanY = -10;
  const legende = { fc: boite.querySelector('.fc'), etat: boite.querySelector('.etat') };
  let texte = '';
  (function boucle() {
    requestAnimationFrame(boucle);
    const now = performance.now() / 1000, dt = Math.min(0.1, now - tPrec); tPrec = now;
    const c = cible();
    poison += (c.poison - poison) * (1 - Math.exp(-dt * 0.8));
    bpm += (c.bpm - bpm) * (1 - Math.exp(-dt * 0.6));
    plat += (c.plat - plat) * (1 - Math.exp(-dt * 1.5));
    couleur.lerp(c.couleur, 1 - Math.exp(-dt * 2));
    if (c.texte !== texte) { texte = c.texte; legende.etat.textContent = texte; }
    legende.fc.textContent = c.plat ? 'FC 0' : 'FC ' + Math.round(bpm);
    phase = (phase + dt * Math.max(0.01, bpm) / 60) % 1;
    const bat = battement(phase) * (1 - plat);
    flash = Math.max(0, flash - dt * 0.7); if (front >= 0) { front += dt * 0.6; if (front > 1.4) front = -1; }
    /* scanner : un passage de la tête aux pieds toutes les 7 s environ (en 2,6 s) */
    scanT -= dt; if (scanT <= 0) { const p = -scanT / 2.6; scanY = yScan.haut + (yScan.bas - yScan.haut) * p; if (p >= 1) { scanT = 7; scanY = -10; } }
    if (scanFige !== null) scanY = scanFige;
    for (const m of corps) { m.material.uniforms.uScan.value = scanY; m.material.uniforms.uCouleur.value.copy(couleur); m.material.uniforms.uIntensite.value = 1 - plat * 0.7; }
    for (const [nom, o] of Object.entries(O)) {
      const u = o.u; u.uCouleur.value.copy(couleur); u.uTemps.value = now; u.uScan.value = scanY; u.uFlash.value = flash * (nom === 'Cerveau' ? 0.5 : 1);
      u.uPoison.value = nom === 'Cerveau' ? poison : nom === 'Coeur' ? poison * 0.2 : 0;
      u.uFront.value = nom === 'Cerveau' ? front : -1;
      u.uIntensite.value = ECLAT[nom] ?? 0.2;
    }
    if (O.Coeur) { O.Coeur.grp.scale.setScalar(1 + 0.08 * bat); O.Coeur.u.uIntensite.value = ECLAT.Coeur * (0.7 + 0.55 * bat) * (1 - plat * 0.5); }
    if (O.Cerveau) O.Cerveau.u.uIntensite.value = ECLAT.Cerveau * (0.85 + 0.15 * Math.sin(now * 1.3)) * (1 - plat * 0.6);
    R.clear(); for (const n of couches) { R.clearDepth(); R.render(scenes[n], cam); }
    /* ECG qui défile */
    const W = ecg.width, H = ecg.height; if (!W || !H) return;
    accu += dt; let k = Math.floor(accu * 240); accu -= k / 240; for (; k > 0; k--) { trace.push(qrs((phase - k * Math.max(0.01, bpm) / 60 / 240 + 1) % 1, bpm) * (1 - plat)); if (trace.length > 960) trace.shift(); }
    gE.clearRect(0, 0, W, H); gE.lineWidth = Math.max(1.5, H / 30); gE.strokeStyle = '#' + couleur.getHexString(); gE.shadowColor = gE.strokeStyle; gE.shadowBlur = H / 6;
    gE.lineJoin = 'round'; gE.beginPath(); trace.forEach((y, i) => { const x = (i / 960) * W, yy = H * 0.62 - y * H * 0.5; i ? gE.lineTo(x, yy) : gE.moveTo(x, yy); }); gE.stroke();
  })();
  return { onde: ondeNettoyage, figerScan: (y = null) => { scanFige = y; }, organes: O, scenes, renderer: R, camera: cam };
}
