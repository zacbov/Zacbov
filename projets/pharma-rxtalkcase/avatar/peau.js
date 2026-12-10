/* Lésions de peau reprises de CorpoAtlas (famille « peau » de maladies_anim.json) :
   - lésions en relief (papules, vésicules, croûtes, sillons…) posées sur la peau et accrochées à l'os le plus proche, pour suivre les gestes ;
   - couches peintes dans la texture de la peau (plein, plaques, marbré, anneau).
   Les zones de l'atlas (sphères dans le repère de son propre corps) sont redéfinies ici sur le squelette du patient. */
import * as THREE from 'three';
const comp = (a, i, k) => (k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i));   // attributs simples ou entrelacés

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
let CAT = null, FICHES = {};
export async function chargerPeau(url = 'peau.json') { if (!CAT) { const j = await (await fetch(url)).json(); CAT = j.m; FICHES = j.fiches || {}; } return CAT; }
/* résumé CorpoAtlas d'une maladie (description, pièges, diagnostics différentiels) pour le débriefing */
export function infoStades(key) { const e = CAT && CAT[key]; return e ? { L: e.L || [], T: e.T || [], ll: e.ll || '' } : null; }
export function ficheAtlas(key) { const e = CAT && CAT[key]; if (e && e.fiche) return { nom: e.nom, ...e.fiche }; return FICHES[key] || null; }
const plain = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/* reconnaît une maladie de peau du catalogue dans un texte (nom ou synonyme) */
const DEVINE_NON = new Set(['allergie-medicamenteuse']);
export function trouverMaladie(texte) {
  if (!CAT) return null; const t = ' ' + plain(texte).replace(/[^a-z0-9]+/g, ' ') + ' ';
  let best = null;
  for (const [k, e] of Object.entries(CAT)) for (const n of [e.nom, ...(e.syn || [])]) {
    const w = ' ' + plain(n).replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    if (w.trim().length > 3 && t.includes(w) && (!best || w.length > best.len)) {
      const i = t.indexOf(w), ctx = t.slice(Math.max(0, i - 90), i + w.length + 90);
      if (/vaccin|rappel|serolog|antecedent|immunis|contage|eviction/.test(ctx)) continue;                    // maladie citée, pas présente sur la peau
      if (DEVINE_NON.has(k)) continue;                                                                           // jamais deviné d'après le texte (allergie : antécédent, pas une lésion)
      if (/\b(pas|aucun|aucune|sans|absence|ni|non|jamais|risque|prevention|prevenir|eviter|surveill|antecedents?|atcd)\b(\s+\S+){0,4}\s*$/.test(t.slice(Math.max(0, i - 45), i))) continue;   // « pas d'escarre », « aucune allergie… », « risque d'escarre »
      if (k === 'brulures' && !/(degre|soleil|eau bouillante|brule par|four|flamme|huile)/.test(ctx)) continue;   // brûlures mictionnelles, d'estomac…
      best = { k, len: w.length };
    }
  }
  return best && best.k;
}

/* morphologies : relief (g = profil), couleurs du bord (peau) -> mi-pente (mid) -> sommet (col), seuils st = [début mid, fin mid, début sommet, fin sommet]
   le long de k (0 au bord, 1 au centre), base = érythème peint dans la texture sous la lésion ; paint = lésion plane, peinte seulement */
const REPLIS = /aisselles|perinee|plantes|aines|plis_genoux|cuir|vertex/;   // replis et zones sous les cheveux
const LES = {
  papule: { g: 'dome', col: 0xb84c50, mid: 0xc8686a, st: [0.0, 0.55, 0.6, 1], h: 0.26, rough: 0.55, base: { col: 0xd05a60, r: 2.1, a: 0.55 } },
  vesicule: { g: 'vesic', col: 0xcdb9a6, mid: 0xd6a296, st: [0.02, 0.3, 0.35, 0.8], h: 0.5, rough: 0.26, glow: 0.03, env: 0.45, base: { col: 0xe07070, r: 1.9, a: 0.42 } },
  bulle: { g: 'vesic', col: 0xcdb48a, mid: 0xd4ab98, st: [0.0, 0.35, 0.45, 0.95], h: 0.34, rough: 0.22, glow: 0.02, env: 0.45, base: { col: 0xe08080, r: 1.35, a: 0.35 } },
  pustule: { g: 'dome', col: 0xe6d29a, mid: 0xc86462, st: [0.0, 0.4, 0.7, 0.92], h: 0.36, rough: 0.3, glow: 0.02, base: { col: 0xd25a5e, r: 2.3, a: 0.6 } },
  croute: { g: 'crust', col: 0xc08a30, mid: 0x8e5428, st: [0, 0.1, 0.25, 0.75], h: 0.32, rough: 0.92, base: { col: 0xb85a40, r: 1.5, a: 0.45 } },
  nodule: { g: 'dome', col: 0xa24c5e, mid: 0xb86068, st: [0, 0.6, 0.65, 1], h: 0.32, rough: 0.45, base: { col: 0xb85060, r: 1.6, a: 0.55 } },
  abces: { g: 'dome', col: 0xf0d276, mid: 0xc64c4a, st: [0, 0.35, 0.72, 0.93], h: 0.6, rough: 0.28, glow: 0.05, base: { col: 0xc04848, r: 1.8, a: 0.5 } },
  comedon: { g: 'dome', col: 0x2a2420, mid: 0xa08474, st: [0.3, 0.6, 0.66, 0.84], h: 0.14, rough: 0.5 },
  comedon_b: { g: 'dome', col: 0xeadac6, mid: 0xe2cdbb, st: [0.05, 0.5, 0.55, 0.95], h: 0.2, rough: 0.38 },
  ombilique: { g: 'umbo', col: 0xf4e8de, mid: 0xeed8ce, st: [0.02, 0.2, 0.25, 0.6], h: 0.62, rough: 0.18, glow: 0.08, dot: 0xb48c84, dotR: 0.17 },
  tache: { paint: 'tache', col: 0x9a6a44 }, kerat: { g: 'verru', col: 0x6e4a30, mid: 0x7a5438, st: [0, 0.1, 0.15, 0.45], h: 0.2, rough: 0.95, var: 0.35 },
  ulcere: { paint: 'ulcere', col: 0xf2e4b4 }, sillon: { paint: 'sillon', col: 0x6a5a50 }, telang: { paint: 'telang', col: 0xd02a2a },
  trait: { paint: 'trait', line: 1, col: 0xf0d2c6 },
  piqure: { g: 'dome', col: 0xd86262, mid: 0xe08078, st: [0, 0.4, 0.5, 0.9], h: 0.3, rough: 0.5, dot: 0x5a1010, dotR: 0.08, base: { col: 0xe06060, r: 2.4, a: 0.4 } },
  plaie: { paint: 'plaie', col: 0x8a1a1a }, eschare: { paint: 'eschare', col: 0x2a1a14 },
  cor: { g: 'plat', col: 0xe2cc96, mid: 0xdcc6a0, st: [0, 0.2, 0.3, 0.7], h: 0.24, rough: 0.8, dot: 0xb09050, dotR: 0.26 },
};
/* profils de relief : disque polaire, hauteur h(r, a) nulle et sans pente au bord pour se fondre dans la peau ; attribut aK = 1 - r */
let gseed = 3; const grnd = () => { gseed = (gseed * 16807) % 2147483647; return gseed / 2147483647; };
const PROF = {
  dome: (r) => (1 - r * r) ** 2,
  vesic: (r) => Math.max(0, 1 - r ** 4) ** 0.6,
  umbo: (r) => Math.max(0, 1 - r ** 4) ** 0.7 * (1 - 0.42 * Math.exp(-((r / 0.2) ** 2))),
  plat: (r) => Math.max(0, 1 - r ** 6) ** 0.8,
  crust: (r, a, n) => (1 - r * r) ** 0.8 * (0.55 + 0.9 * n),
  verru: (r, a, n) => Math.max(0, 1 - r ** 6) ** 0.7 * (0.7 + 0.6 * n),
};
const GEO = {};
function geo(g) {
  if (GEO[g]) return GEO[g];
  const NR = 9, NS = g === 'verru' || g === 'crust' ? 28 : 20, pos = [], kk = [], idx = [], f = PROF[g] || PROF.dome; gseed = 3 + g.length;
  const nz = []; for (let i = 0; i <= NR; i++) { nz.push([]); for (let j = 0; j < NS; j++) nz[i].push(grnd()); }
  const smooth = (i, j) => { const J = (x) => (x + NS) % NS, a = nz[i]; return (a[J(j - 1)] + 2 * a[j] + a[J(j + 1)]) / 4; };
  const irreg = g === 'crust' ? (j) => 1 + 0.22 * (Math.sin(j * 6.283 / NS * 3 + 1) * 0.6 + Math.sin(j * 6.283 / NS * 5) * 0.4) : () => 1;
  pos.push(0, 0, f(0, 0, 0.6)); kk.push(1);
  for (let i = 1; i <= NR; i++) for (let j = 0; j < NS; j++) {
    const r = i / NR, a = (j / NS) * Math.PI * 2, n = g === 'verru' ? smooth(i, j) * 0.7 + grnd() * 0.3 : smooth(i, j), rr = r * (i === NR ? irreg(j) : 1 + (irreg(j) - 1) * r);
    pos.push(Math.cos(a) * rr, Math.sin(a) * rr, i === NR ? 0 : f(r, a, n)); kk.push(1 - r);
  }
  for (let j = 0; j < NS; j++) idx.push(0, 1 + j, 1 + ((j + 1) % NS));
  for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) { const a = 1 + (i - 1) * NS + j, b = 1 + (i - 1) * NS + ((j + 1) % NS), c = a + NS, d = b + NS; idx.push(a, c, b, b, c, d); }
  const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); x.setAttribute('aK', new THREE.Float32BufferAttribute(kk, 1)); x.setIndex(idx); x.computeVertexNormals();
  return (GEO[g] = x);
}
/* matériau des lésions : bord de la couleur de la peau voisine (iSkin, lue dans la texture), dégradé vers la mi-pente puis le sommet */
function matLes(L, top) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: L.rough ?? 0.5, metalness: 0, envMapIntensity: L.env ?? 0.7 });
  const u = { uMid: { value: new THREE.Color(L.mid ?? top) }, uDot: { value: new THREE.Color(L.dot || 0) }, uSt: { value: new THREE.Vector4(...(L.st || [0, 0.4, 0.5, 0.9])) }, uDotR: { value: L.dotR || 0 }, uGlow: { value: L.glow || 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; attribute vec3 iSkin; varying float vK; varying vec3 vSkin;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vSkin = iSkin;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK; varying vec3 vSkin; uniform vec3 uMid; uniform vec3 uDot; uniform vec4 uSt; uniform float uDotR; uniform float uGlow;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float tM = smoothstep(uSt.x, uSt.y, vK), tT = smoothstep(uSt.z, uSt.w, vK);
      vec3 lc = mix(mix(vSkin, uMid, tM), diffuseColor.rgb, tT);
      if (uDotR > 0.) lc = mix(lc, uDot, smoothstep(1. - uDotR, 1. - uDotR * 0.55, vK));
      diffuseColor.rgb = lc;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.62, roughnessFactor, smoothstep(uSt.x, uSt.y, vK));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow * smoothstep(uSt.z, uSt.w, vK);');
  };
  m.customProgramCacheKey = () => 'lesion-peau-v49';
  return m;
}
const hexRGB = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const rgba = (h, a) => { const [r, g, b] = hexRGB(h); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };
/* tache floue (ellipse à dégradé radial) dans le contexte 2D de la texture */
function tache(g, x, y, rx, ry, rot, col, a, mode = 'source-over', dur = 0) {
  if (rx < 0.3 || a <= 0) return; const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, rgba(col, a)); if (dur > 0) gr.addColorStop(dur, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
  g.save(); g.globalCompositeOperation = mode; g.translate(x, y); g.rotate(rot); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 6.283); g.fill(); g.restore();
}
const teinte = (g, x, y, R, col, a, dur = 0, ry = R, rot = 0) => { tache(g, x, y, R, ry, rot, col, a, 'multiply', dur); tache(g, x, y, R, ry, rot, col, a * 0.3, 'source-over', dur); };   // rougeur : on garde le grain de la peau
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export function createPeau(A) {
  const { skins, canvasOf, restB, gltf } = A._skin, D = A.D;
  const B = (n) => restB[n] && restB[n].clone(), mid = (a, b, t = 0.5) => (restB[a] && restB[b] ? restB[a].clone().lerp(restB[b], t) : null);
  const top = restB.HeadTop_End ? restB.HeadTop_End.y : (D.forehead ? D.forehead.y + 0.08 : 1.6), U = top / 266;   // unité de l'atlas (corps de 266 unités)
  const zf = (y) => D.zf(y), zb = (y) => D.zb(y), hx = (y) => D.hx(y);
  const bust = D.bustY ?? D.chestY + 0.05, waist = D.waistY ?? D.hipsY + 0.1, ey = D.eyeY ?? (D.forehead ? D.forehead.y - 0.04 : D.headY + 0.07);
  const nose = D.nose || D.mouth || V3(0, ey - 0.03, 0.08), mouth = D.mouth || nose, chin = D.chin, fh = D.forehead, lobe = D.lobe;
  const S = (c, R, dir, md = 0.1) => (c ? { c, R, dir: dir ? dir.clone().normalize() : null, md } : null);
  const both = (f) => [f(1), f(-1)];
  const side = (o, k) => k.replace('Left', o > 0 ? 'Left' : 'Right');
  /* zones de l'atlas -> sphères sur le patient (repère du modèle au repos : x vers la gauche du patient, y en haut, z vers l'avant) */
  const Z = {
    cuir: () => [S(V3(0, top - 0.035, (B('Head') || nose).z - 0.02), 0.095, V3(0, 1, -0.25), 0.15)],
    vertex: () => [S(V3(0, top - 0.01, (B('Head') || nose).z - 0.03), 0.06, V3(0, 1, 0), 0.3)],
    golfes: () => fh ? both((o) => S(V3(o * 0.045, fh.y + 0.035, fh.z - 0.02), 0.03, V3(0, 0.5, 1), 0)) : [],
    front: () => [fh && S(fh, 0.045, V3(0, 0.2, 1), 0.3)],
    joues: () => both((o) => S(V3(o * 0.042, (ey + mouth.y) / 2, nose.z - 0.035), 0.033, V3(o * 0.4, 0, 1), 0.2)),
    nez: () => [S(nose, 0.022, V3(0, 0, 1), 0.1)], levres: () => [S(mouth, 0.022, V3(0, 0, 1), 0.1)],
    visage: () => [S(V3(0, ey - 0.025, nose.z - 0.03), 0.085, V3(0, 0, 1), 0.25)],
    barbe: () => [chin && S(V3(0, chin.y + 0.012, chin.z - 0.02), 0.055, V3(0, -0.4, 1), 0)],
    oreilles: () => lobe ? both((o) => S(V3(o * lobe.x, lobe.y + 0.02, lobe.z), 0.03, V3(o, 0, 0), -0.2)) : [],
    cou: () => [S(V3(0, (D.neckY + (chin ? chin.y : D.neckY + 0.06)) / 2, D.neckFront), 0.05, V3(0, 0, 1), -0.3)],
    nuque: () => [S(V3(0, D.neckY + 0.04, (B('Neck') || V3(0, 0, 0)).z - 0.05), 0.05, V3(0, 0, -1), 0.2)],
    thorax: () => [S(V3(0, bust, zf(bust)), 0.12, V3(0, 0, 1), 0.3)],
    poitrine_haut: () => [S(V3(0, (bust + D.shoulderY) / 2 + 0.02, zf(bust + 0.06)), 0.11, V3(0, 0, 1), 0.3)],
    sous_seins: () => both((o) => S(V3(o * 0.08, bust - 0.06, zf(bust - 0.06) - 0.01), 0.05, V3(0, -0.6, 1), -0.2)),
    abdomen: () => [S(V3(0, waist, zf(waist)), 0.11, V3(0, 0, 1), 0.3)],
    dos: () => [S(V3(0, D.chestY + 0.04, zb(D.chestY)), 0.13, V3(0, 0, -1), 0.3)],
    dos_haut: () => [S(V3(0, D.shoulderY - 0.05, zb(D.shoulderY - 0.05)), 0.11, V3(0, 0, -1), 0.3)],
    lombes: () => [S(V3(0, D.hipsY + 0.08, zb(D.hipsY + 0.08)), 0.1, V3(0, 0, -1), 0.3)],
    aisselles: () => both((o) => S(B(side(o, 'LeftArm')).add(V3(-o * 0.02, -0.06, 0)), 0.055, null, -2)),
    aines: () => both((o) => S(V3(o * 0.075, D.hipsY - 0.06, zf(D.hipsY - 0.06) - 0.02), 0.05, V3(0, 0, 1), -0.3)),
    pubis: () => [S(V3(0, D.hipsY - 0.04, zf(D.hipsY - 0.04)), 0.06, V3(0, 0, 1), 0.1)],
    perinee: () => [S(V3(0, D.hipsY - 0.12, 0), 0.06, V3(0, -1, 0), 0.2)],
    fesses: () => both((o) => S(V3(o * 0.07, D.hipsY - 0.04, zb(D.hipsY - 0.04)), 0.09, V3(0, 0, -1), 0.3)),
    bras: () => both((o) => S(mid(side(o, 'LeftArm'), side(o, 'LeftForeArm')), 0.07, null, -2)),
    plis_coudes: () => both((o) => S(B(side(o, 'LeftForeArm')), 0.045, V3(0, 0, 1), 0.2)),
    coudes: () => both((o) => S(B(side(o, 'LeftForeArm')), 0.045, V3(0, 0, -1), 0.2)),
    avant_bras: () => both((o) => [0.3, 0.55, 0.8].map((t) => S(mid(side(o, 'LeftForeArm'), side(o, 'LeftHand'), t), 0.06, null, -2))).flat(),
    avant_bras_g: () => [0.3, 0.55, 0.8].map((t) => S(mid('LeftForeArm', 'LeftHand', t), 0.06, null, -2)),
    poignets: () => both((o) => S(mid(side(o, 'LeftForeArm'), side(o, 'LeftHand'), 0.93), 0.035, V3(0, -1, 0), 0.1)),
    paumes: () => both((o) => S(mid(side(o, 'LeftHand'), side(o, 'LeftHandMiddle1')), 0.05, V3(0, -1, 0), 0.3)),
    dos_mains: () => both((o) => S(mid(side(o, 'LeftHand'), side(o, 'LeftHandMiddle1')), 0.05, V3(0, 1, 0), 0.3)),
    mains: () => both((o) => S(mid(side(o, 'LeftHand'), side(o, 'LeftHandMiddle1')), 0.08, null, -2)),
    main_g: () => [S(mid('LeftHand', 'LeftHandMiddle1'), 0.07, null, -2)],
    doigts: () => both((o) => S(mid(side(o, 'LeftHandMiddle1'), side(o, 'LeftHandMiddle3')), 0.05, null, -2)),
    cuisses: () => both((o) => S(mid(side(o, 'LeftUpLeg'), side(o, 'LeftLeg'), 0.45), 0.13, null, -2)),
    cuisse_g: () => [S(mid('LeftUpLeg', 'LeftLeg', 0.45), 0.13, null, -2)],
    cuisse_g_int: () => [S(mid('LeftUpLeg', 'LeftLeg', 0.4).add(V3(-0.04, 0, 0)), 0.08, V3(-1, 0, 0.3), 0.1)],
    genoux: () => both((o) => S(B(side(o, 'LeftLeg')), 0.055, V3(0, 0, 1), 0.3)),
    plis_genoux: () => both((o) => S(B(side(o, 'LeftLeg')), 0.055, V3(0, 0, -1), 0.3)),
    jambes: () => both((o) => S(mid(side(o, 'LeftLeg'), side(o, 'LeftFoot')), 0.12, null, -2)),
    jambe_g: () => [S(mid('LeftLeg', 'LeftFoot'), 0.13, null, -2)],
    tibias: () => both((o) => S(mid(side(o, 'LeftLeg'), side(o, 'LeftFoot')), 0.08, V3(0, 0, 1), 0.3)),
    chevilles: () => both((o) => S(B(side(o, 'LeftFoot')), 0.05, null, -2)),
    pieds: () => both((o) => S(mid(side(o, 'LeftFoot'), side(o, 'LeftToeBase')), 0.06, V3(0, 0.6, 1), 0.1)),
    plantes: () => both((o) => S(mid(side(o, 'LeftFoot'), side(o, 'LeftToeBase')), 0.07, V3(0, -1, 0), 0.4)),
    cuisse_g_av: () => [S(mid('LeftUpLeg', 'LeftLeg', 0.5), 0.13, V3(0, 0, 1), 0.35)],
    avant_bras_dos: () => both((o) => [0.35, 0.65].map((t) => S(mid(side(o, 'LeftForeArm'), side(o, 'LeftHand'), t), 0.07, V3(0, 1, 0.3), 0.3))).flat(),
    flanc_g: () => [S(V3(hx(D.chestY) * 0.8, D.chestY, (zf(D.chestY) + zb(D.chestY)) / 2), 0.09, V3(1, 0, 0.15), 0.25)],
    hemithorax_g: () => [S(V3(0.06, D.chestY + 0.01, zf(D.chestY) - 0.01), 0.08, V3(0.4, 0, 1), 0.2), S(V3(hx(D.chestY) * 0.8, D.chestY, (zf(D.chestY) + zb(D.chestY)) / 2), 0.08, V3(1, 0, 0.1), 0.25), S(V3(0.07, D.chestY, zb(D.chestY) + 0.01), 0.08, V3(0.3, 0, -1), 0.2)],
    paupiere_g: () => { const e = D.eyes && D.eyes.find((x) => x.x > 0); return [e && S(e.clone().add(V3(0.004, -0.009, 0.012)), 0.012, V3(0, -0.2, 1), 0)]; },
    epaules: () => both((o) => S(B(side(o, 'LeftArm')).add(V3(-o * 0.02, 0.04, 0)), 0.07, V3(o * 0.3, 1, 0.2), 0)),
    talons: () => both((o) => S(B(side(o, 'LeftFoot')).add(V3(0, -0.06, -0.035)), 0.04, V3(0, -0.3, -1), 0)),
    orteils: () => both((o) => S(mid(side(o, 'LeftToeBase'), side(o, 'LeftToe_End')), 0.04, V3(0, 0, 1), -0.5)),
  };
  /* sommets de peau de chaque zone (repère du modèle au repos), avec os dominant */
  const cache = {};
  const P = V3(0, 0, 0), N = V3(0, 0, 0);
  function verts(zone) {
    if (cache[zone]) return cache[zone];
    const sph = (Z[zone] ? Z[zone]() : []).filter(Boolean), out = [];
    gltf.scene.updateMatrixWorld(true);
    for (const m of skins) {
      const g = m.geometry, Pa = g.attributes.position, Na = g.attributes.normal, Ua = g.attributes.uv, Si = g.attributes.skinIndex, Sw = g.attributes.skinWeight; if (!Ua || !Si) continue;
      const Mm = gltf.scene.matrixWorld.clone().invert().multiply(m.matrixWorld), Nm = new THREE.Matrix3().getNormalMatrix(Mm);
      for (let i = 0; i < Pa.count; i++) {
        P.fromBufferAttribute(Pa, i).applyMatrix4(Mm); let ok = null;
        for (const s of sph) { const d = P.distanceTo(s.c); if (d > s.R) continue; if (s.dir) { N.fromBufferAttribute(Na, i).applyMatrix3(Nm).normalize(); if (N.dot(s.dir) < s.md) continue; } ok = { s, d: d / s.R }; break; }
        if (!ok) continue;
        N.fromBufferAttribute(Na, i).applyMatrix3(Nm).normalize();
        let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = comp(Sw, i, k); if (w > bw) { bw = w; bi = comp(Si, i, k); } }
        out.push({ m, i, p: P.clone(), n: N.clone(), u: Ua.getX(i), v: Ua.getY(i), d: ok.d, bone: bi });
      }
    }
    return (cache[zone] = out);
  }
  /* couverture par les vêtements : lésions masquées tant que la zone est couverte */
  const couvre = (p) => p.y > D.hipsY - 0.02 && p.y < D.neckY && Math.abs(p.x) < 0.29 ? 'haut' : p.y < 0.105 ? 'pieds' : p.y < D.hipsY + 0.02 ? 'bas' : 'libre';
  const groupes = [];
  let tenue = null; const vu = (cov) => !tenue || cov === 'libre' || (tenue.femme && ((cov === 'haut' && (tenue.t.buste || tenue.t.poitrine)) || ((cov === 'bas' || cov === 'pieds') && tenue.t.jambes)));
  A._lesionsTenue = (t, femme) => { tenue = { t, femme }; for (const g of groupes) g.visible = vu(g.userData.cov); };
  A._lesionsVisibles = (p) => vu(couvre(p));

  /* texture d'un matériau : position en pixels d'un sommet et échelle (pixels par mètre) estimée sur des sommets voisins */
  function carte(mat, arr) {
    const { c: cv, g, tx } = canvasOf(mat), W = cv.width, H = cv.height, fr = (t) => t - Math.floor(t);
    const px = (v) => [fr(v.u) * W, (tx.flipY ? 1 - fr(v.v) : fr(v.v)) * H];
    let k = 0, n = 0; for (let i = 0; i < Math.min(arr.length, 400); i += 7) { const a = arr[i], b = arr[(i + 13) % arr.length], dp = a.p.distanceTo(b.p); if (dp > 0.004 && dp < 0.05) { const [x1, y1] = px(a), [x2, y2] = px(b); const dd = Math.hypot(x1 - x2, y1 - y2); if (dd < W * 0.2) { k += dd / dp; n++; } } }
    const ppm = n ? k / n : W * 2.5;
    const ppmAt = (v) => {                                             // échelle locale : médiane sur les sommets voisins (la densité UV varie d'une région à l'autre)
      const [x0, y0] = px(v), r = []; for (let i = 0; i < arr.length && r.length < 40; i++) { const dp = arr[i].p.distanceTo(v.p); if (dp < 0.003 || dp > 0.02) continue; const [x, y] = px(arr[i]), dd = Math.hypot(x - x0, y - y0); if (dd < W * 0.08) r.push(dd / dp); }
      if (r.length < 4) return ppm; r.sort((a, b) => a - b); return r[r.length >> 1];
    };
    return { g, tx, W, H, px, ppm, ppmAt };
  }
  /* lésions planes, peintes dans la texture : macule, ulcération, érosion, nécrose ; sillons et télangiectasies en traits */
  function peindreLesions(samples, L, top, carteDe) {
    const lignes = new Map();
    for (const s of samples) {
      const C = carteDe(s.m), [x, y] = C.px(s), pl = C.ppmAt(s), R = Math.max(1.2, s.r * pl), g = C.g, rot = rnd() * 3.14; C.tx.needsUpdate = true;
      if (L.paint === 'sillon' || L.paint === 'telang' || L.paint === 'trait') { const k = s.m.material.uuid + ':' + (s.ln ?? -1); if (!lignes.has(k)) lignes.set(k, { C, pts: [] }); lignes.get(k).pts.push([x, y]); lignes.get(k).pl = pl; lignes.get(k).R = R; continue; }
      if (L.paint === 'tache') { for (let i = 0; i < 4; i++) tache(g, x + (rnd() - 0.5) * R * 0.6, y + (rnd() - 0.5) * R * 0.6, R * (0.6 + 0.4 * rnd()), R * (0.5 + 0.4 * rnd()), rnd() * 3, top, 0.32, 'multiply', 0.5); }
      else if (L.paint === 'ulcere') {
        teinte(g, x, y, R * 2, 0xd04848, 0.5, 0.2, R * 1.8, rot);
        tache(g, x, y, R * 1.08, R * 0.92, rot, 0x9a3a32, 0.55, 'source-over', 0.75);
        tache(g, x, y, R * 0.9, R * 0.76, rot, top, 0.95, 'source-over', 0.6);
        g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, 0.84); g.strokeStyle = rgba(0x7a3a30, 0.35); g.lineWidth = R * 0.12; g.beginPath(); g.arc(0, 0, R * 0.86, 3.6, 6.0); g.stroke(); g.restore();   // bord ombré : creux
      } else if (L.paint === 'plaie') {
        teinte(g, x, y, R * 1.7, 0xc84a4a, 0.45, 0.2, R * 1.4, rot);
        tache(g, x, y, R, R * 0.75, rot, 0xa82a2a, 0.85, 'source-over', 0.5);
        for (let i = 0; i < 12; i++) tache(g, x + (rnd() - 0.5) * R * 1.3, y + (rnd() - 0.5) * R, R * 0.12, R * 0.09, rnd() * 3, 0x6a1414, 0.7, 'source-over', 0.3);
        for (let i = 0; i < 6; i++) tache(g, x + (rnd() - 0.5) * R, y + (rnd() - 0.5) * R * 0.8, R * 0.1, R * 0.07, rnd() * 3, 0xe88080, 0.6);   // reflets humides
      } else if (L.paint === 'eschare') {
        teinte(g, x, y, R * 1.9, 0xb83a3a, 0.55, 0.25, R * 1.7, rot);
        tache(g, x, y, R * 1.2, R * 1.05, rot, 0x7a3a22, 0.75, 'source-over', 0.45);
        for (let i = 0; i < 6; i++) tache(g, x + (rnd() - 0.5) * R * 0.8, y + (rnd() - 0.5) * R * 0.7, R * (0.4 + 0.3 * rnd()), R * (0.3 + 0.3 * rnd()), rnd() * 3, top, 0.9, 'source-over', 0.55);
      }
    }
    for (const { C, pts, pl, R } of lignes.values()) {
      if (L.paint === 'trait') {                                        // dermographisme : strie pâle et surélevée, bordée d'une rougeur (réflexe d'axone)
        const g = C.g, trace = (lw, st, a, bl) => { g.save(); g.filter = `blur(${bl.toFixed(1)}px)`; g.globalCompositeOperation = 'source-over'; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = rgba(st, a); g.lineWidth = lw; g.beginPath();
          pts.forEach(([x, y], i) => { if (i && Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) > C.W * 0.05) g.moveTo(x, y); else if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); g.restore(); };
        trace(R * 6, 0xd85a5e, 0.38, R * 1.6); trace(R * 2, top, 0.55, R * 0.4); C.tx.needsUpdate = true; continue;
      }
      const g = C.g, w = Math.max(1, (L.paint === 'sillon' ? 0.0007 : 0.00045) * pl);
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = rgba(top, L.paint === 'sillon' ? 0.75 : 0.65); g.lineWidth = w; g.beginPath();
      pts.forEach(([x, y], i) => { const jx = (rnd() - 0.5) * w * 1.5, jy = (rnd() - 0.5) * w * 1.5; if (i && Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) > C.W * 0.05) g.moveTo(x, y); else if (i) g.lineTo(x + jx, y + jy); else g.moveTo(x, y); });
      g.stroke(); g.restore();
      if (L.paint === 'sillon') { const [x, y] = pts[pts.length - 1]; tache(g, x, y, w * 2.2, w * 2.2, 0, 0xf6efe4, 0.9, 'source-over', 0.5); }   // vésicule perlée au bout du sillon
    }
  }
  /* lésions en relief : une série d'instances par os et par zone de couverture, dans le repère de l'os (elles suivent les gestes).
     Sous chaque lésion, l'érythème est peint dans la texture ; le bord du relief prend la couleur de la peau à cet endroit, pour s'y fondre */
  function relief(samples0, kind, size, o = {}) {
    const L = LES[kind] || LES.papule; if (!samples0.length) return; const top = o.col ?? L.col;
    const samples = samples0.map((s) => ({ ...s, r: size * U * (0.5 + 1.1 * rnd() ** 1.6) }));
    const cartes = new Map(), carteDe = (m) => { if (!cartes.has(m.material)) cartes.set(m.material, carte(m.material, (o.vs || samples).filter((v) => v.m.material === m.material))); return cartes.get(m.material); };
    if (L.paint) return peindreLesions(samples, L, top, carteDe);
    if (L.base) for (const s of samples) { const C = carteDe(s.m), [x, y] = C.px(s), R = s.r * L.base.r * C.ppmAt(s) * (o.line ? 1.3 : 1); teinte(C.g, x, y, R, L.base.col, L.base.a * (0.75 + 0.5 * rnd()), 0.15, R * (0.75 + 0.4 * rnd()), rnd() * 3); C.tx.needsUpdate = true; }
    for (const s of samples) {                                          // teinte de la peau sous la lésion (après la rougeur peinte)
      const C = carteDe(s.m), [x, y] = C.px(s), d = C.g.getImageData(Math.max(0, Math.min(C.W - 3, (x | 0) - 1)), Math.max(0, Math.min(C.H - 3, (y | 0) - 1)), 3, 3).data; let r = 0, gg = 0, b = 0;
      for (let i = 0; i < 36; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
      s.skin = new THREE.Color().setRGB(r / 2295, gg / 2295, b / 2295, THREE.SRGBColorSpace); if (s.m.material.color) s.skin.multiply(s.m.material.color);
    }
    const parts = new Map();
    samples.forEach((s, i) => { s.nx = o.line && samples[i + 1] && samples[i + 1].ln === s.ln ? samples[i + 1] : o.line && samples[i - 1] && samples[i - 1].ln === s.ln ? { p: s.p.clone().multiplyScalar(2).sub(samples[i - 1].p) } : null; const key = s.m.uuid + ':' + s.bone + ':' + couvre(s.p); if (!parts.has(key)) parts.set(key, []); parts.get(key).push(s); });
    const h = o.flat ?? L.h ?? 0.4, M = new THREE.Matrix4(), q = new THREE.Quaternion(), qs = new THREE.Quaternion(), zA = V3(0, 0, 1), X = V3(0, 0, 0), Y = V3(0, 0, 0), c = new THREE.Color(top);
    for (const [, arr] of parts) {
      const m = arr[0].m, sk = m.skeleton, bone = sk.bones[arr[0].bone], toBone = sk.boneInverses[arr[0].bone].clone().multiply(m.bindMatrix);
      const toMesh = gltf.scene.matrixWorld.clone().invert().multiply(m.matrixWorld).invert();            // repère du modèle -> maillage
      const grp = new THREE.Group(); grp.userData.cov = couvre(arr[0].p);
      const G0 = geo(L.g), G = new THREE.BufferGeometry(); for (const k in G0.attributes) G.setAttribute(k, G0.attributes[k]); G.setIndex(G0.index);
      const skin = new THREE.InstancedBufferAttribute(new Float32Array(arr.length * 3), 3); G.setAttribute('iSkin', skin);
      const im = new THREE.InstancedMesh(G, matLes(L, top), arr.length); im.frustumCulled = false; grp.add(im);
      arr.forEach((s, i) => {
        const pm = s.p.clone().applyMatrix4(toMesh).applyMatrix4(toBone), nb = s.n.clone().transformDirection(toMesh).transformDirection(toBone), r = s.r;
        let sx = r * (0.85 + 0.3 * rnd()), sy = r * (0.85 + 0.3 * rnd());
        if (s.nx) {                                                     // trait : allongé le long de la ligne, jointif avec le suivant
          const t = s.nx.p.clone().sub(s.p), len = t.length(); t.transformDirection(toMesh).transformDirection(toBone);
          X.copy(t).addScaledVector(nb, -t.dot(nb)); const lp = X.length(); X.normalize(); Y.crossVectors(nb, X).normalize(); M.makeBasis(X, Y, nb); q.setFromRotationMatrix(M); sx = Math.min(r * 3, Math.max(r, len * 0.8 * Math.min(1, lp))); sy = r * 0.75;
          if (lp < 0.4) { q.setFromUnitVectors(zA, nb); sx = r; }
        } else { q.setFromUnitVectors(zA, nb); qs.setFromAxisAngle(zA, rnd() * 6.283); q.multiply(qs); }
        M.compose(pm.clone().addScaledVector(nb, -0.06 * r * h), q, V3(sx, sy, r * h * (0.8 + 0.4 * rnd()))); im.setMatrixAt(i, M);
        im.setColorAt(i, c.clone().set(top).multiplyScalar(1 - (L.var || 0.1) + 2 * (L.var || 0.1) * rnd())); skin.setXYZ(i, s.skin.r, s.skin.g, s.skin.b);
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      bone.add(grp); groupes.push(grp);
    }
  }
  /* couches peintes : chaque sommet touché dépose une tache dans un masque, flouté puis teinté (grain irrégulier) et fondu dans la texture ; squames en option */
  const noise = (p, f) => { const s = Math.sin(p.x * 127.1 * f + p.y * 311.7 * f + p.z * 74.7 * f) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (p, f) => (noise(p, f) + noise(p.clone().multiplyScalar(1.7), f) + noise(p.clone().multiplyScalar(0.6), f)) / 3;
  const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = h2(i, j) + (h2(i + 1, j) - h2(i, j)) * sx, b = h2(i, j + 1) + (h2(i + 1, j + 1) - h2(i, j + 1)) * sx; return a + (b - a) * sy; };
  function peindreCouche(vs, col, alpha, kind, o = {}) {
    if (!vs.length || alpha <= 0) return;
    const byMat = new Map(); for (const v of vs) { if (/cils|bouche/i.test(v.m.material.name)) continue; if (!byMat.has(v.m.material)) byMat.set(v.m.material, []); byMat.get(v.m.material).push(v); }
    const [mr, mgc, mb] = hexRGB(col).map((x) => 255 * (x / 255) ** 1.45);   // teinte un peu plus soutenue : le fondu « multiplier » l'éclaircit
    for (const [mat, arr] of byMat) {
      const { g, tx, W, H, px, ppm, ppmAt } = carte(mat, arr);
      let sp = 0, ns = 0; for (let i = 0; i < Math.min(arr.length, 60); i++) { const a = arr[Math.floor(rnd() * arr.length)]; let best = 1e9; for (let j = 0; j < arr.length; j += Math.max(1, arr.length >> 9)) { const d = a.p.distanceToSquared(arr[j].p); if (d > 1e-10 && d < best) best = d; } if (best < 1e8) { sp += Math.sqrt(best); ns++; } }
      const rad = Math.max(1.5, ppm * 0.0028, ns ? ppm * (sp / ns) * 0.9 : 0);   // la tache couvre au moins l'écart entre sommets voisins
      const mk = document.createElement('canvas'); mk.width = W; mk.height = H; const mg = mk.getContext('2d'); mg.fillStyle = '#000'; mg.fillRect(0, 0, W, H); mg.globalCompositeOperation = 'lighten';   // fond noir opaque : le flou ne laisse pas de liseré   // masque : on garde le maximum, pas la somme
      let x0 = W, y0 = H, x1 = 0, y1 = 0;
      const ana = o.centre && o.centre.m.material === mat ? (() => { const [cx, cy] = px(o.centre); return { cx, cy, R: o.Rm * ppmAt(o.centre) }; })() : null;   // tache : forme dessinée dans la texture ; les sommets ne servent qu'à délimiter l'îlot UV
      for (const v of arr) {
        if (ana) { if (v.w > 1.3) continue; const [x, y] = px(v); mg.fillStyle = '#fff'; mg.beginPath(); mg.arc(x, y, rad * 1.5, 0, 6.283); mg.fill(); x0 = Math.min(x0, x - rad * 6); y0 = Math.min(y0, y - rad * 6); x1 = Math.max(x1, x + rad * 6); y1 = Math.max(y1, y + rad * 6); continue; }
        const e = o.edge ?? 0.6, w = v.w + 0.16 * (vnoise(v.p, 22) - 0.5), t0 = Math.max(0, Math.min(1, (1 - w) / Math.max(0.08, 1 - e))), bord = Math.min(1, (1 - v.w) / 0.15) * (o.plein ? Math.min(1, (1 - v.d) / 0.15) : 1), fall = t0 * t0 * (3 - 2 * t0) * Math.max(0, bord); let a = alpha * fall;   // bord irrégulier, fondu progressif
        if (kind === 'plaques') a *= Math.max(0, Math.min(1, vnoise(v.p, (o.ns || 0.6) * 40) * 2.2 - 0.6));
        else if (kind === 'marbre') a *= 0.45 + 0.55 * Math.abs(Math.sin(vnoise(v.p, (o.ns || 0.5) * 30) * 9));
        else if (kind === 'anneau') a *= Math.exp(-(((v.w - (o.ring || 0.8)) / 0.12) ** 2));
        if (a < 0.02) continue;
        const [x, y] = px(v), l = Math.round(255 * Math.min(1, a)); mg.fillStyle = `rgb(${l},${l},${l})`; mg.beginPath(); mg.arc(x, y, rad * 1.5, 0, 6.283); mg.fill();
        x0 = Math.min(x0, x - rad * 6); y0 = Math.min(y0, y - rad * 6); x1 = Math.max(x1, x + rad * 6); y1 = Math.max(y1, y + rad * 6);
      }
      if (x1 <= x0) continue;
      const bx = Math.max(0, x0 | 0), by = Math.max(0, y0 | 0), bw = Math.min(W, x1 | 0) - bx, bh = Math.min(H, y1 | 0) - by;
      const col_ = document.createElement('canvas'); col_.width = bw; col_.height = bh; const cg = col_.getContext('2d');
      cg.filter = `blur(${Math.max(1.5, rad * 1.4, ppm * 0.0018).toFixed(1)}px)`; cg.drawImage(mk, bx, by, bw, bh, 0, 0, bw, bh); cg.filter = 'none';
      if (ana) {                                                        // forme : contour irrégulier, plein, anneau ou plaques
        const sc_ = document.createElement('canvas'); sc_.width = bw; sc_.height = bh; const sg = sc_.getContext('2d'), R = ana.R, ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3], el = 0.85 + 0.3 * rnd(), rot = rnd() * 3.14;
        const contour = (k) => { sg.beginPath(); for (let i = 0; i <= 48; i++) { const t = (i / 48) * 6.283, rr = R * k * (1 + 0.1 * Math.sin(3 * t + ph[0]) + 0.06 * Math.sin(5 * t + ph[1]) + 0.04 * Math.sin(9 * t + ph[2])); sg.lineTo(ana.cx - bx + Math.cos(t + rot) * rr * el, ana.cy - by + Math.sin(t + rot) * rr / el); } sg.closePath(); };
        const e = o.edge ?? 0.6; sg.fillStyle = '#000'; sg.fillRect(0, 0, bw, bh);
        if (kind === 'anneau') { const rg = o.ring || 0.8; sg.filter = `blur(${Math.max(1, R * 0.05).toFixed(1)}px)`; sg.strokeStyle = `rgba(255,255,255,${alpha})`; sg.lineWidth = R * (o.ringW || 0.2); contour(rg); sg.stroke(); sg.fillStyle = `rgba(255,255,255,${alpha * 0.18})`; contour(rg); sg.fill(); }
        else { sg.filter = `blur(${Math.max(1, R * (1 - e) * 0.45).toFixed(1)}px)`; sg.fillStyle = `rgba(255,255,255,${alpha})`; contour(1 - (1 - e) * 0.4); sg.fill(); }
        sg.filter = 'none'; const sd = sg.getImageData(0, 0, bw, bh).data, cd = cg.getImageData(0, 0, bw, bh), cdd = cd.data, f3 = 1 / Math.max(2, ppm * 0.012 / (o.ns || 0.6));
        for (let yy = 0, q = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++, q += 4) { let v = (cdd[q] * sd[q]) / 255; if (v && kind === 'plaques') v *= Math.max(0, Math.min(1, vn2((bx + xx) * f3, (by + yy) * f3) * 2.4 - 0.7)); else if (v && kind === 'marbre') v *= 0.45 + 0.55 * Math.abs(Math.sin(vn2((bx + xx) * f3, (by + yy) * f3) * 9)); cdd[q] = v; }
        cg.putImageData(cd, 0, 0);
      }
      const im = cg.getImageData(0, 0, bw, bh), dta = im.data, f1 = 1 / Math.max(2, ppm * 0.006), f2 = 1 / Math.max(1.5, ppm * 0.0016), gr = o.grain ?? 1;   // grain : rougeur inégale (taches de 6 mm et de 1,6 mm)
      for (let yy = 0, q = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++, q += 4) {
        const al = dta[q]; if (!al) { dta[q + 3] = 0; continue; }
        const n = 0.6 * vn2((bx + xx) * f1, (by + yy) * f1) + 0.4 * vn2((bx + xx) * f2 + 17, (by + yy) * f2 + 5), sh = 1 - gr * 0.14 + gr * 0.28 * n;
        dta[q] = Math.min(255, mr * sh); dta[q + 1] = Math.min(255, mgc * sh); dta[q + 2] = Math.min(255, mb * sh); dta[q + 3] = Math.min(255, al * (1 - gr * 0.3 + gr * 0.55 * n));
      }
      cg.putImageData(im, 0, 0);
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.6; g.drawImage(col_, bx, by); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.22; g.drawImage(col_, bx, by); g.restore();
      if (o.sq) {                                                       // squames : petites écailles claires, là où la couche est dense
        const nb = Math.min(9000, Math.round(o.sq * bw * bh / (ppm * 0.002) ** 2)), sc = o.sqc ?? 0xf2efe8, sz = ppm * 0.00045;
        for (let i = 0; i < nb; i++) { const xx = (rnd() * bw) | 0, yy = (rnd() * bh) | 0, a = dta[(yy * bw + xx) * 4 + 3]; if (a < 120 || rnd() > a / 255) continue;
          const x = bx + xx, y = by + yy, r = sz * (0.5 + 1.3 * rnd() ** 2); g.fillStyle = rgba(sc, 0.22 + 0.33 * rnd()); g.beginPath(); for (let k = 0; k < 5; k++) { const t = (k / 5) * 6.283 + rnd() * 0.8, rr = r * (0.5 + rnd()); g.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr * 0.7); } g.fill(); }
      }
      tx.needsUpdate = true;
    }
  }
  const at = (x, stade) => (Array.isArray(x) ? x[Math.min(stade, x.length - 1)] : x);
  let centre = null; const marques = [], replis = new Set();   // sommets des lésions posées : la vue rapprochée vise l'une d'elles
  function appliquer(key, stade = 1) {
    const e = CAT && CAT[key]; if (!e) return false; seed = 7 + key.length * 31 + stade; centre = null; marques.length = 0; replis.clear();
    const cands = []; for (const L of [...(e.les || []), ...(e.paint || [])]) { if (!(at(L.n, stade) ?? at(L.a, stade) ?? 1)) continue; for (const z of [].concat(L.z)) { const sp = Z[z] && Z[z]().filter(Boolean)[0]; if (sp) cands.push({ c: sp.c.clone(), dir: sp.dir ? sp.dir.clone() : V3(0, 0, 1), R: sp.R, zone: z }); } }
    const cachee = (c) => REPLIS.test(c.zone);   // replis et zones sous les cheveux : vues en dernier recours
    centre = cands.find((c) => c.dir.z > -0.2 && !cachee(c)) || cands.find((c) => !cachee(c)) || cands[0] || null;   // vue rapprochée : de préférence une zone tournée vers le pharmacien
    for (const L of e.paint || []) {
      const alpha = at(L.a, stade) || 0; if (!alpha) continue;
      const vs = L.z.flatMap((z) => verts(z)); if (!vs.length) continue; for (const z of L.z) if (REPLIS.test(z)) for (const v of verts(z)) replis.add(v);
      const nSpots = L.n ? at(L.n, stade) : 0, grow = at(L.grow, stade) || 1;
      if (nSpots) {                                                     // taches de rayon r (unités de l'atlas)
        const r = (at(L.r, stade) || 3) * U;
        for (let s = 0; s < nSpots; s++) { const ctr = vs[Math.floor(rnd() * vs.length)], rr = r * (0.7 + 0.6 * rnd()); const sub = vs.filter((v) => v.p.distanceTo(ctr.p) < rr * 1.3).map((v) => ({ ...v, w: v.p.distanceTo(ctr.p) / rr })); peindreCouche(sub, L.col, alpha, L.k, { ...L, centre: ctr, Rm: rr }); marques.push(ctr); }
      } else if (L.n == null) { peindreCouche(vs.map((v) => ({ ...v, w: Math.min(1, v.d / Math.min(1, grow)) })), L.col, alpha, L.k, { ...L, plein: true }); marques.push(...vs.filter((v) => v.d < 0.5)); }   // n = 0 à ce stade : pas de tache (et non toute la zone)
    }
    const yeux = (D.eyes || []).map((x) => x.clone()), bouche = D.mouth;
    for (const L of e.les || []) {
      const n = at(L.n, stade) || 0; if (!n) continue;
      const zs = [].concat(L.z).filter((z) => Z[z]);
      const libre = (v) => (zs.includes('paupiere_g') || !yeux.some((y) => v.p.distanceTo(y) < 0.024)) && (zs.includes('levres') || !bouche || !(Math.abs(v.p.x - bouche.x) < 0.028 && Math.abs(v.p.y - bouche.y) < 0.013 && v.p.z > bouche.z - 0.03));   // ni sur les paupières ni sur les lèvres, sauf si c'est la zone
      const vs = zs.flatMap((z) => verts(z)).filter(libre); if (!vs.length) continue; for (const z of zs) if (REPLIS.test(z)) for (const v of verts(z)) replis.add(v);
      let samples = []; const pas = (L.step || 0.3) * U * 4;
      if (L.line) {                                                     // sillons et traits : points alignés sur la peau
        const per = Math.max(2, Math.round((L.len || 2.5) / (L.step || 0.3)));
        for (let l = 0; l < Math.ceil(n / 2); l++) { const s0 = vs[Math.floor(rnd() * vs.length)], d = L.dir ? V3(...L.dir).normalize() : V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
          const cb = (L.m === 'sillon' ? 0.35 : 0.12) * (rnd() - 0.5);   // sillon : tracé sinueux
          for (let j = 0; j < per; j++) { const q = s0.p.clone().addScaledVector(d, j * pas); if (cb) q.addScaledVector(V3(-d.y, d.x, d.z).normalize(), Math.sin(j * 0.9 + l) * pas * 0.6 + cb * j * pas); let b = null, bd = 1e9; for (let k = 0; k < vs.length; k += 3) { const dd = vs[k].p.distanceToSquared(q); if (dd < bd) { bd = dd; b = vs[k]; } } if (b && bd < (0.02) ** 2 && (!samples.length || samples[samples.length - 1].ln !== l || samples[samples.length - 1].i !== b.i)) samples.push({ ...b, ln: l }); } }
      } else if (L.grappe) {                                           // vésicules en bouquets (herpès, zona)
        const ng = L.ng || 1, R = L.grappe * U * 4;
        for (let g = 0; g < ng; g++) { const c0 = vs[Math.floor(rnd() * vs.length)], near = vs.filter((v) => v.p.distanceTo(c0.p) < R); for (let i = 0; i < Math.ceil(n / ng); i++) samples.push(near[Math.floor(rnd() * near.length)]); }
      } else for (let i = 0; i < n; i++) { const v = vs[Math.floor(rnd() * vs.length)]; if (v.d > 0.9 && rnd() < 0.5) continue; samples.push(v); }
      marques.push(...samples.filter(Boolean)); relief(samples, L.m, at(L.s, stade) || 0.2, { col: L.col, flat: L.flat, line: !!L.line && !!(LES[L.m] || {}).line, vs });
    }
    A.applyTenue && A.applyTenue();
    return true;
  }
  function effacer() { for (const g of groupes) g.parent && g.parent.remove(g); groupes.length = 0; }
  /* point de vue rapproché sur la lésion (repère du modèle au repos -> monde, posture actuelle approchée par l'os le plus proche) */
  function regard() {
    if (!centre) return null; const vs = verts(centre.zone); if (!vs.length) return null;
    gltf.scene.updateMatrixWorld(true);
    const monde = (v) => { const sk = v.m.skeleton, bone = sk.bones[v.bone], toBone = sk.boneInverses[v.bone].clone().multiply(v.m.bindMatrix), toMesh = gltf.scene.matrixWorld.clone().invert().multiply(v.m.matrixWorld).invert();
      return { p: v.p.clone().applyMatrix4(toMesh).applyMatrix4(toBone).applyMatrix4(bone.matrixWorld), n: v.n.clone().transformDirection(toMesh).transformDirection(toBone).transformDirection(bone.matrixWorld) }; };
    const couche = A.base === 'lit' || (A.stage && A.stage.lie);
    let w;
    if (couche) {                                  // patient allongé : on choisit le point de la lésion le plus tourné vers le haut (le dessous touche le matelas)
      const cand = vs.slice().sort((a, b) => a.d - b.d).slice(0, 120).map(monde); w = cand.reduce((a, x) => (x.n.y > a.n.y ? x : a));
      const n = w.n.clone(), cache = n.y < 0.2;           // lésion sous le corps (talon, sacrum) : on regarde de côté, au ras du matelas
      if (cache) {                                         // pieds : depuis le bout du lit ; ailleurs : de côté, au-dessus de la barrière
        const kz = A.rig.bones.LeftLeg ? A.rig.bones.LeftLeg.getWorldPosition(V3(0, 0, 0)).z : w.p.z - 1;
        if (w.p.z > kz + 0.15) n.set(Math.sign(w.p.x || 1), 0.8, 0.45); else n.set(Math.sign(w.p.x || 1), 0.9, 0);
      } else n.y = Math.max(n.y, 0.75);
      n.normalize();
      const dist = cache ? 0.6 : Math.max(0.3, Math.min(0.6, centre.R * 3.2)), pos = w.p.clone().add(n.multiplyScalar(dist)); pos.y = Math.max(pos.y, w.p.y + (cache ? 0.12 : 0.25));
      return { pos, look: w.p };
    }
    const pref = centre.dir.clone().transformDirection(gltf.scene.matrixWorld).normalize(), hb = A.rig.bones.Hips, ax = hb ? hb.getWorldPosition(V3(0, 0, 0)) : V3(0, 0, 0);
    const pool = marques.length ? marques : vs.filter((v) => v.d < 0.75), pas = Math.max(1, pool.length >> 8);   // point le mieux exposé : tourné comme la zone, vers l'avant, vers l'extérieur du corps, près du centre
    const cands = []; for (let i = 0; i < pool.length; i += pas) { const x = monde(pool[i]), out = V3(x.p.x - ax.x, 0, x.p.z - ax.z).normalize(), sc = x.n.dot(pref) * 0.8 + x.n.z * 0.6 + x.n.dot(out) * 0.4 - (marques.length ? 0 : pool[i].d * 0.6) - (A._lesionsVisibles && !A._lesionsVisibles(pool[i].p) ? 2 : 0) - (pool[i].m.visible ? 0 : 3) - (replis.has(pool[i]) ? 1.5 : 0) - (marques.length && pool[i].p.y > ey + 0.05 && (pool[i].n.y > 0.35 || pool[i].n.z < 0.2) ? 1.5 : 0); cands.push({ sc, x }); }
    cands.sort((a, b) => b.sc - a.sc);
    if (!cands.length) cands.push({ sc: 0, x: monde(vs.reduce((a, x) => (x.d < a.d ? x : a))) });
    const dist = Math.max(0.22, Math.min(0.55, centre.R * 3.2)), rc = new THREE.Raycaster(), cibles = [];
    gltf.scene.traverse((o) => { if (o.isMesh && o.visible && !o.isInstancedMesh) { let vis = true; for (let p = o.parent; p; p = p.parent) if (!p.visible) vis = false; if (vis) { if (o.isSkinnedMesh) { o.computeBoundingSphere(); o.computeBoundingBox(); } cibles.push(o); } } });
    const vue = (w) => { const n = w.n.clone(); if (n.z > -0.5 && n.z < 0.15) n.z = 0.15; n.normalize();   // lésion du dos : vue de derrière
      if (n.y < -0.15) { n.y = -0.15; n.normalize(); }                                                 // pas de vue par en dessous (lèvre inférieure, menton)
      return { pos: w.p.clone().addScaledVector(n, dist), look: w.p, n }; };
    for (const c of cands.slice(0, 14)) {                              // premier point d'où la caméra voit la lésion sans traverser le corps (bras le long du tronc, coude contre la hanche)
      const v = vue(c.x); rc.set(c.x.p.clone().addScaledVector(v.n, 0.012), v.n); rc.far = dist; const h = rc.intersectObjects(cibles, false);
      if (!h.length) return { pos: v.pos, look: v.look };
    }
    const v = vue(cands[0].x); return { pos: v.pos, look: v.look };
  }
  return { appliquer, effacer, regard, zones: Object.keys(Z), verts };
}
