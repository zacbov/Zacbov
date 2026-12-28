import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { debardeur, comblerNuque } from './jeux/debardeur.js';
import { retailler } from './vetements.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const W = 'MouthWhistle_NarrowAdjust_', B2 = (n, v) => ({ [n + '_Left']: v, [n + '_Right']: v });

/* ---------- expressions du visage (jeu de 50 formes) + geste et posture de tête associés ---------- */
export const EMOTIONS = {
  neutre: { face: {}, gesture: 'repos', head: [0, 0, 0] },
  surprise: { face: { ...B2('BrowsUp', .9), ...B2('EyesWide', .9), Jaw_Down: .3, MouthOpen: .25, ...B2('UpperLipUp', .15) }, gesture: 'surprise', head: [-0.08, 0, 0] },
  tristesse: { face: { ...B2('BrowsIn', .6), ...B2('BrowsUp', .2), ...B2('Frown', .5), MouthDown: .25, LowerLipOut: .25, ...B2('Blink', .15) }, gesture: 'abattu', head: [0.32, 0.06, 0.05], regard: [0.05, 0.28] },
  joie: { face: { ...B2('Smile', .85), ...B2('Squint', .35), ...B2('CheekPuff', .1), ...B2('BrowsUp', .12) }, gesture: 'ouvert', head: [-0.03, 0, 0] },
  colere: { face: { ...B2('BrowsDown', .8), ...B2('Frown', .35), ...B2('Squint', .3), ...B2('NoseScrunch', .4), ...B2('MouthNarrow', .3), LowerLipIn: .2 }, gesture: 'poings', head: [0.1, 0, 0] },
  peur: { face: { ...B2('BrowsUp', .8), ...B2('BrowsIn', .6), ...B2('EyesWide', .8), ...B2('MouthNarrow', .3), Jaw_Down: .2 }, gesture: 'protege', head: [-0.05, 0, 0] },
  degout: { face: { ...B2('NoseScrunch', .8), ...B2('UpperLipUp', .6), ...B2('BrowsDown', .4), ...B2('Squint', .3), MouthDown: .2 }, gesture: 'repousse', head: [-0.04, 0.34, 0.08], regard: [0.1, 0] },
  doute: { face: { BrowsUp_Left: .65, BrowsDown_Right: .3, MouthNarrow_Left: .4, Midmouth_Left: .3, Squint_Right: .15 }, gesture: 'reflexion', head: [0.04, 0.12, 0.13], regard: [0.3, -0.2], regardDur: 2.6 },
  fatigue: { face: { ...B2('Blink', .45), ...B2('BrowsDown', .15), Jaw_Down: .05 }, gesture: 'abattu', head: [0.22, 0, -0.08], regard: [0, 0.16] },
  douleur: { face: { ...B2('Squint', .6), ...B2('BrowsIn', .5), ...B2('BrowsDown', .3), ...B2('MouthNarrow', .5), ...B2('Frown', .3), ...B2('NoseScrunch', .3) }, gesture: 'ventre', head: [0.1, 0, 0] },
  anxieux: { face: { ...B2('BrowsIn', .55), ...B2('BrowsUp', .15), ...B2('EyesWide', .35), ...B2('Frown', .35), ...B2('MouthNarrow', .25), MouthDown: .15, LowerLipIn: .15 }, gesture: 'protege', head: [0.02, 0, 0], jitter: 0.008, blink: 1.6 },
  presse: { face: { ...B2('Frown', .35), ...B2('BrowsDown', .3) }, gesture: 'heure', head: [0.12, 0.05, 0], regard: [0.06, 0.45], regardDur: 1.7, tete: [0.34, 0.08, 0], jitter: 0.006 },
  bavard: { face: { ...B2('Smile', .3), ...B2('BrowsUp', .15) }, gesture: 'explique', head: [0, 0, 0] },
  gene: { face: { ...B2('BrowsIn', .2), ...B2('BrowsUp', .15), ...B2('MouthNarrow', .15) }, gesture: 'nuque', head: [0.16, 0.2, 0.06], regard: [0.25, 0.2], regardDur: 3 },
};
export const PROFIL_EMO = { presse: 'presse', bavard: 'bavard', anxieux: 'anxieux', observance: 'gene', '': 'neutre' };
export function guessEmotion(text, profil = '') {
  const t = (text || '').toLowerCase(), base = PROFIL_EMO[profil] || 'neutre';
  if (/inquiet|peur|angoiss|stress/.test(t)) return 'peur';
  if (/fatigu|épuis|crev|sommeil/.test(t)) return 'fatigue';
  if (/douleur|j'ai mal|ça fait mal|souffr/.test(t)) return 'douleur';
  if (/triste|déprim|pleur|moral/.test(t)) return 'tristesse';
  if (/comprends pas|je ne sais pas|je sais plus|pas sûr/.test(t)) return 'doute';
  if (/merci|content|soulag|ravi|super/.test(t)) return 'joie';
  if (/vraiment\s*\?|quoi\s*\?|comment\s*\?|ah bon/.test(t)) return 'surprise';
  return base;
}

/* ---------- gestes ----------
   Chaque geste donne, pour chaque bras, soit une position de poignet (w), soit un point de contact de la paume sur le corps (c, avec la normale n de la surface).
   fing = direction des doigts, palm = direction vers laquelle la paume regarde, pole = direction du coude, curl = fermeture de la main (0 à 1). Repère du modèle : x vers la gauche du patient, y vers le haut, z vers le pharmacien. */
const P = (o, x, y, z) => V3(o * x, y, z);
export function surf(D, y, ang, o = 1) {                         // point de la surface du tronc (ellipse lue sur les vêtements) : ang 0 = devant, PI/2 = flanc, PI = dos
  const rx = D.hx(y), zf = D.zf(y), zb = D.zb(y), zc = (zf + zb) / 2, rz = Math.max((zf - zb) / 2, 0.05);
  return { c: V3(o * rx * Math.sin(ang), y, zc + rz * Math.cos(ang)), n: V3(o * Math.sin(ang) / rx, 0, Math.cos(ang) / rz).normalize() };
}
const hip = (D, o) => { const { c, n } = surf(D, D.hipsY + 0.085, 1.85, o); return { c, n, fing: V3(0, -0.5, 1), pole: P(o, 1, 0.05, -0.35), curl: 0.12 }; };   // main posée sur la hanche, doigts vers l'avant, coude écarté
const aPortee = (D, o, p, f = 0.86) => {                       // cible ramenée vers l'épaule si le bras devrait être tendu (coude plié)
  if (!D.armLen) return p; const S = V3(o * D.armX, D.shoulderY, D.armZ), d = p.clone().sub(S), L = d.length(), m = f * D.armLen;
  return L > m ? S.add(d.multiplyScalar(m / L)) : p; };
const hang = (D, o) => {                                         // bras ballant : presque tendu depuis l'épaule (avant v73 le poignet était à hauteur du bassin, coudes pliés, « cow-boy »), paume vers la cuisse
  const dx = Math.max(D.hx(D.hipsY) + 0.03 - (D.armX || 0.17), 0.035), dz = 0.05, l = 0.982 * (D.armLen || 0.5), dy = Math.sqrt(Math.max(l * l - dx * dx - dz * dz, 0.04));
  return { w: V3(o * ((D.armX || 0.17) + dx), D.shoulderY - dy, (D.armZ || 0) + dz), pole: P(o, 0.25, 0, -1), fing: P(o, -0.06, -1, 0.1), palm: P(o, -1, 0, -0.3), curl: 0.24, thumb: 0.3, suit: 0.8, ballant: 1 }; };   // bras ballant, paume contre la cuisse
export const GESTURES = {
  repos: (D, s, o) => hang(D, o),                                                                           // bras détendus le long du corps, coudes à peine pliés (au comptoir)
  hanches: (D, s, o) => hip(D, o),                                                                          // mains sur les hanches
  explique: (D, s, o) => s === 'Right' ? { w: P(o, 0.2, D.chestY - 0.11, D.zf(D.chestY) + 0.1), pole: P(o, 0.45, -1, -0.4), fing: P(o, 0.1, 0.25, 1), palm: P(o, -0.55, 0.8, 0), curl: 0.18, thumb: 0.1, suit: 0.35 } : hang(D, o),
  surprise: (D, s, o) => ({ w: P(o, 0.15, D.chestY - 0.13, D.zf(D.chestY - 0.1) + 0.12), pole: P(o, 0.55, -1, -0.25), fing: P(o, 0.15, 0.75, 0.6), palm: P(o, -0.25, -0.15, 1), curl: 0.12, thumb: 0.1, suit: 0.55 }),   // mains un peu levées devant le ventre, paumes vers l'avant, poignets dans l'axe
  jointes: (D, s, o) => ({ w: aPortee(D, o, P(o, 0.05, D.hipsY + 0.01, D.zf(D.hipsY) + 0.1)), pole: P(o, 1, -0.7, -0.15), fing: P(o, -0.75, -0.6, 0.15), palm: P(o, -0.25, 0.1, -1), curl: 0.3, thumb: 0.25, suit: 0.7 }),   // attente : mains jointes devant le bas-ventre
  abattu: (D, s, o) => ({ ...hang(D, o), curl: 0.28, shrug: -0.2 }),                                       // bras ballants, épaules affaissées
  ouvert: (D, s, o) => ({ w: P(o, 0.22, D.hipsY + 0.14, D.zf(D.hipsY + 0.1) + 0.17), pole: P(o, 0.6, -1, -0.2), fing: P(o, 0.3, 0.1, 1), palm: V3(0, 1, 0.1), curl: 0.25, thumb: 0.05, suit: 0.5 }),   // paumes ouvertes vers le haut
  poings: (D, s, o) => ({ w: P(o, D.hx(D.hipsY) + 0.07, D.hipsY + 0.05, 0.07), pole: P(o, 0.5, 0, -1), fing: V3(0, -1, 0.25), palm: P(o, -1, 0, 0), curl: 1, thumb: 1, shrug: 0.2, suit: 0.8 }),   // poings serrés le long du corps, bras tendus
  protege: (D, s, o) => ({ w: P(o, 0.14, D.chestY + 0.03, D.zf(D.chestY) + 0.12), pole: P(o, 0.55, -1, -0.25), fing: P(o, -0.15, 1, 0.2), palm: P(o, -0.25, 0, 1), suit: 0.3, curl: 0.05, thumb: 0.1 }),   // mains levées devant la poitrine, paumes vers l'avant, doigts souples (pas de griffe)
  reflexion: (D, s, o) => s === 'Right'
    ? { c: D.chin.clone().add(V3(0, -0.022, 0.012)), n: V3(0, -0.6, 0.8), fing: V3(0, 0.7, 0.7), pole: P(o, 0.3, -1, D.bust > 0.012 ? 0.75 : 0), curl: 0.85, thumb: 0.55 }     // main sous le menton
    : (() => { const { c, n } = surf(D, D.hipsY + 0.2, -0.35, o); return { c, n, fing: P(o, -1, 0.15, 0), pole: P(o, 1, -0.6, 0.1), curl: 0.2, thumb: 0.15 }; })(),   // avant-bras en travers du ventre
  ventre: (D, s, o) => s === 'Right' ? (() => { const { c, n } = surf(D, D.hipsY + 0.12, 0.15, o); return { c, n, fing: V3(-o, -0.35, 0), pole: P(o, 0.9, -0.6, -0.3), curl: 0.15 }; })() : hang(D, o),   // une main sur le ventre, l'autre bras ballant
  heure: (D, s, o) => s === 'Left' ? { w: P(o, 0.03, D.chestY + 0.0, D.zf(D.chestY) + 0.13), pole: P(o, 0.7, -1, -0.1), fing: P(o, -1, 0.1, 0.05), palm: V3(0, -0.75, -0.65), curl: 0.42, thumb: 0.4, suit: 0.8 } : hang(D, o),   // regarde sa montre (poignet gauche)
  nuque: (D, s, o) => D.bust > 0.012 ? GESTURES.jointes(D, s, o) : s === 'Right' ? { c: V3(o * 0.035, D.neckY + 0.035, D.neckBack ?? -0.08), n: P(o, 0.45, 0, -1), fing: V3(-o, -0.12, 0), pole: P(o, 1, 0.25, 0.45), curl: 0.3, thumb: 0.2 } : hang(D, o),   // gêne : l'homme se passe la main sur la nuque, la femme joint les mains
  repousse: (D, s, o) => s === 'Right' ? { w: P(o, 0.17, D.chestY - 0.03, D.zf(D.chestY) + 0.17), pole: P(o, 0.6, -1, -0.2), fing: P(o, -0.1, 1, 0.25), palm: P(o, -0.1, 0.1, 1), curl: 0.1, thumb: 0.05, suit: 0.25, shrug: 0.15 } : hang(D, o),   // dégoût : une main écarte, la tête se détourne
  haussement: (D, s, o) => ({ ...hang(D, o), curl: 0.2, shrug: 1 }),                                     // seules les épaules montent
};
/* parties du corps : la paume se pose sur la zone (main opposée pour l'épaule, le bras et la poitrine). Le bras touché est lu sur le squelette, donc la main suit sa position réelle. */
export const TOUCH = {
  front: (D, s, o, R) => ({ hand: 'Right', c: D.forehead.clone().add(V3(0, -0.004, -0.004)), n: V3(-0.45, 0.05, 1), fing: V3(1, 0.1, 0), pole: P(-1, 1, -0.3, 0.5), curl: 0.27, thumb: 0.4, av: 0.12, ep: 0.014 }),   /* bout des doigts posé sur le front (avant : la paume, et les doigts dépassaient de la tête) */   // coude écarté sur le côté, avant-bras presque horizontal
  gorge: (D, s, o, R) => ({ hand: 'Right', c: V3(0, D.neckY - 0.03, D.neckFront), n: V3(0, -0.15, 1), fing: V3(1, 0.45, 0), pole: P(-1, 0.4, -1, 0.1), curl: 0.3 }),
  poitrine: (D, s, o, R) => { const big = D.bust > 0.012, { c, n } = surf(D, big ? (D.chestY + D.shoulderY) / 2 + 0.03 : D.chestY + 0.07, big ? 0.3 : 0.32, o); return { hand: s === 'Left' ? 'Right' : 'Left', c, n, fing: V3(o * 0.95, 0.4, 0), pole: P(-o, 0.7, -1, big ? 0.7 : 0.25), curl: 0.14, thumb: 0.2, av: 0.085, ep: 0.026 }; },
  ventre: (D, s, o, R) => { const { c, n } = surf(D, D.hipsY + 0.11, s === 'Left' ? 0.35 : -0.2, D.sideSign.Left); return { hand: 'Right', c, n, fing: V3(D.sideSign.Left, -0.3, 0), pole: P(D.sideSign.Right, 0.9, -0.6, -0.3), curl: 0.15 }; },
  epaule: (D, s, o, R) => { const a = R.local(s + 'Arm'); return { hand: s === 'Left' ? 'Right' : 'Left', c: a.clone().add(V3(o * 0.012, 0.05, 0.035)), n: V3(o * 0.25, 0.75, 0.6), fing: V3(o * 0.75, 0.2, -0.65), pole: P(-o, 0.1, -1, 0.7), curl: 0.3, thumb: 0.2, av: 0.09, ep: 0.022, os: 1 }; },   /* la main coiffe l'épaule (point lu sur l'os), doigts vers l'arrière */
  bras: (D, s, o, R) => { const a = R.local(s + 'Arm'), e = R.local(s + 'ForeArm'), ax = e.clone().sub(a).normalize(), m = a.clone().lerp(e, 0.48), n = V3(o * 0.92, 0, 0.4); n.sub(ax.clone().multiplyScalar(n.dot(ax))).normalize();
    return { hand: s === 'Left' ? 'Right' : 'Left', c: m.addScaledVector(n, (R.armR || 0.05) * 0.95), n, fing: V3(o * 0.1, 0.12, -1), pole: P(-o, 0.25, -1, 0.6 + 6 * Math.max(0, D.bust || 0)), curl: 0.3, thumb: 0.05, av: 0.075, ep: 0.022 }; },   /* la main enveloppe l'extérieur du bras, doigts vers l'arrière ; l'avant-bras passe devant la poitrine (avant : poing en l'air devant le bras) */
  reins: (D, s, o, R) => { const { c, n } = surf(D, D.hipsY + 0.08, 2.5, o); return { hand: s, c, n, fing: P(o, -0.45, -1, 0), pole: P(o, 1, 0, -0.5), curl: 0.1 }; },
  cuisse: (D, s, o, R) => ({ hand: s, c: P(o, D.hx(D.hipsY) * 0.8, D.hipsY - 0.13, D.zf(D.hipsY - 0.1) - 0.02), n: P(o, 0.55, 0, 1), fing: P(o, -0.12, -1, 0), pole: P(o, 0.5, 0, -1), curl: 0.16, thumb: 0.15 }),   /* sur l'avant de la cuisse (avant : trop près de l'aine) */
};
export const ZONES = { front: 'Tête (front)', gorge: 'Gorge', poitrine: 'Poitrine', ventre: 'Ventre', epaule: 'Épaule', bras: 'Bras', reins: 'Bas du dos', cuisse: 'Cuisse' };
export function guessTouch(text) {
  const t = (text || '').toLowerCase(); if (!/mal|douleur|douloureu|gêne|brûl|pique|serre|tiraille|lance|crampe|souffr|élanc|courbatu/.test(t)) return null;
  const map = [[/épaule/, 'epaule'], [/\bbras\b|coude|poignet/, 'bras'], [/tête|front|crâne|migraine|céphal|tempe/, 'front'], [/gorge|\bcou\b|nuque|avaler/, 'gorge'], [/poitrine|thorax|cœur|coeur|sternum/, 'poitrine'],
    [/ventre|estomac|abdomen|bas-ventre|nombril|digest/, 'ventre'], [/\bdos\b|reins|lombaire|hanche/, 'reins'], [/cuisse|jambe|genou|mollet/, 'cuisse']];
  for (const [rx, part] of map) { const m = rx.exec(t); if (m) { const near = t.slice(Math.max(0, m.index - 25), m.index + 35); return { part, side: /gauche/.test(near) ? 'Left' : 'Right' }; } }
  return null;
}
/* une spécification de contact devient une cible de poignet : la paume (à ~7 cm du poignet le long des doigts) se pose sur la surface */
export function resolveSpec(sp) {
  if (!sp.c) return sp;
  const n = sp.n.clone().normalize(), f = sp.fing.clone().sub(n.clone().multiplyScalar(sp.fing.dot(n))).normalize();
  return { ...sp, w: sp.c.clone().add(n.clone().multiplyScalar(sp.ep ?? 0.032)).sub(f.clone().multiplyScalar(sp.av ?? 0.07)), fing: f, palm: n.clone().negate() };   // av : distance poignet → point de contact le long des doigts ; ep : épaisseur de la main à cet endroit
}

/* ---------- squelette : calcul géométrique pur (testable sans navigateur) ---------- */
export class Rig {
  constructor(root) {
    this.root = root; this.bones = {}; this.tpose = {}; this.out = {}; this.fingers = { Left: [], Right: [] }; this.thumbs = { Left: [], Right: [] }; this.l1 = {}; this.l2 = {}; this.meshes = []; this.morphs = []; this.fingL = {}; this.palmL = {};
    root.traverse((o) => {
      if (o.isBone) { const k = o.name.replace(/^mixamorig[_:]/, ''); this.bones[k] = o; this.tpose[k] = o.quaternion.clone(); }
      if (o.isSkinnedMesh) { o.frustumCulled = false; this.meshes.push(o); if (o.morphTargetDictionary) { this.body = o; this.dict = o.morphTargetDictionary; this.morphs.push(o); } }
    });
    if (!this.body) { this.body = this.meshes.find((m) => /^body/i.test(m.name)) || this.meshes[0]; this.dict = this.body && this.body.morphTargetDictionary || {}; }   // modèle sans expressions
    root.updateMatrixWorld(true);
    const wp = (n) => this.bones[n].getWorldPosition(V3(0, 0, 0)), wq = (b) => b.getWorldQuaternion(new THREE.Quaternion());
    this.restWQ = {}; for (const k in this.bones) this.restWQ[k] = wq(this.bones[k]);   // orientation de repos (repère du modèle) de chaque os
    for (const s of ['Left', 'Right']) {
      const A = this.bones[s + 'Arm'], F = this.bones[s + 'ForeArm'], H = this.bones[s + 'Hand'];
      this.out[s] = A && F ? Math.sign(wp(s + 'ForeArm').x - wp(s + 'Arm').x) || 1 : 1;
      if (!A || !F || !H) continue;
      this.l1[s] = wp(s + 'Arm').distanceTo(wp(s + 'ForeArm')); this.l2[s] = wp(s + 'ForeArm').distanceTo(wp(s + 'Hand'));
      const hq = wq(H).invert(), f = wp(s + 'HandMiddle1').sub(wp(s + 'Hand')).normalize(), side = wp(s + 'HandIndex1').sub(wp(s + 'HandPinky1')).normalize();
      let pn = f.clone().cross(side).normalize(); if (pn.y > 0) pn.negate();                          // en pose en T, les paumes regardent vers le bas
      this.fingL[s] = f.clone().applyQuaternion(hq); this.palmL[s] = pn.clone().applyQuaternion(hq);
      for (const fn of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {        // axe de flexion de chaque phalange, calculé en pose en T
        const chain = [];
        for (let k = 1; k <= 3; k++) {
          const b = this.bones[`${s}Hand${fn}${k}`], c = this.bones[`${s}Hand${fn}${k + 1}`] || null; if (!b) continue;
          const p = b.getWorldPosition(V3(0, 0, 0)), q = c ? c.getWorldPosition(V3(0, 0, 0)) : p.clone().add(p.clone().sub(b.parent.getWorldPosition(V3(0, 0, 0))));
          const dir = q.sub(p).normalize(), axisW = fn === 'Thumb' ? dir.clone().cross(pn).normalize().multiplyScalar(-1) : dir.clone().cross(V3(0, -1, 0)).normalize();
          if (fn === 'Thumb' && this.out[s] < 0) axisW.negate();
          const ent = { b, key: `${s}Hand${fn}${k}`, axis: axisW.applyQuaternion(wq(b).invert()).normalize() };
          if (k === 1 && fn !== 'Thumb') { const sd = side.clone().multiplyScalar({ Index: 1, Middle: 0.15, Ring: -1, Pinky: -1 }[fn]); const sa = dir.clone().cross(sd); if (sa.lengthSq() > 1e-6) ent.spread = sa.normalize().applyQuaternion(wq(b).invert()).normalize(); }   // écartement : chaque doigt s'éloigne un peu du majeur (main détendue en éventail)
          chain.push(ent);
        }
        if (chain.length) (fn === 'Thumb' ? this.thumbs[s] : this.fingers[s]).push({ f: fn, chain });
      }
    }
    for (const s of ['Left', 'Right']) this.pouce(s);
    this.measure();
  }
  /* pouce : la position « poing » est résolue une fois (le bout du pouce vient se poser sur l'index et le majeur pliés). L'ancien axe fixe faisait sortir le pouce du poing sur certains modèles. */
  pouce(s) {
    const T = this.thumbs[s][0]; if (!T || T.chain.length < 2 || !this.palmL[s]) return; const ch = T.chain, wp = (b) => b.getWorldPosition(V3(0, 0, 0)), b4 = this.bones[`${s}HandThumb4`];
    this.curl(s, 1, 0); for (const e of ch) e.b.quaternion.copy(this.tpose[e.key]); this.root.updateMatrixWorld(true);
    const p = (f, k) => { const b = this.bones[`${s}Hand${f}${k}`]; return b ? wp(b) : null; }, i2 = p('Index', 2), i3 = p('Index', 3), m2 = p('Middle', 2), m3 = p('Middle', 3); if (!i2 || !m2 || !i3 || !m3) return;
    const H = this.bones[s + 'Hand'], base = wp(this.bones[`${s}HandMiddle1`]), av = i2.clone().add(m2).multiplyScalar(0.5).sub(base).normalize(), pn = this.palmL[s].clone().applyQuaternion(H.getWorldQuaternion(new THREE.Quaternion())), L = wp(ch[1].b).distanceTo(wp(ch[ch.length - 1].b)) || 0.03;
    const dehors = i2.clone().add(i3).add(m2).add(m3).multiplyScalar(0.25).sub(wp(H)).normalize(), cible = i2.clone().lerp(i3, 0.55).lerp(m2.clone().lerp(m3, 0.55), 0.45).addScaledVector(pn, 0.014).addScaledVector(dehors, 0.008);
    const bout = () => b4 ? wp(b4) : wp(ch[ch.length - 1].b).clone().addScaledVector(wp(ch[ch.length - 1].b).sub(wp(ch[ch.length - 2].b)).normalize(), L * 0.85);
    const butee = [0.95, 0.8, 0.95];
    for (let it = 0; it < 30; it++) for (let i = ch.length - 1; i >= 0; i--) { const { b, key } = ch[i], o = wp(b), u = bout().sub(o).normalize(), v = cible.clone().sub(o).normalize(), q = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(u, v), 0.35);
      this.setWorldQ(b, q.multiply(b.getWorldQuaternion(new THREE.Quaternion()))); const a = b.quaternion.angleTo(this.tpose[key]); if (a > butee[i]) b.quaternion.copy(this.tpose[key].clone().slerp(b.quaternion, butee[i] / a)); this.root.updateMatrixWorld(true); }
    for (const e of ch) e.poing = e.b.quaternion.clone(); for (const k in this.bones) if (k.startsWith(s + 'Hand') && k !== s + 'Hand') this.bones[k].quaternion.copy(this.tpose[k]); this.root.updateMatrixWorld(true);
  }
  local(n) { return this.root.worldToLocal(this.bones[n].getWorldPosition(V3(0, 0, 0))); }
  measure() {                                                       // dimensions du corps (repère du modèle), lues sur le squelette et sur les vêtements en pose de repos
    const L = (n) => this.local(n), hips = L('Hips'), neck = L('Neck'), head = L('Head'), A = L('LeftArm');
    const top = this.bones.HeadTop_End ? L('HeadTop_End') : head.clone().add(V3(0, 0.2, 0));
    const bins = {}, y0 = hips.y - 0.15, y1 = A.y + 0.05, step = 0.04, face = []; let neckFront = neck.z + 0.06, neckBack = neck.z;
    for (const m of this.meshes) {
      const cloth = /sweat|shirt|pants/i.test(m.name), body = m === this.body || this.morphs.includes(m) || /^body/i.test(m.name); if (!cloth && !body) continue;
      const p = V3(0, 0, 0), pos = m.geometry.attributes.position, n = pos.count;
      for (let i = 0; i < n; i += 2) { p.fromBufferAttribute(pos, i); const w = this.root.worldToLocal(m.localToWorld(p.clone()));
        if (body) { if (Math.abs(w.x) < 0.02 && Math.abs(w.y - (neck.y - 0.03)) < 0.02) neckFront = Math.max(neckFront, w.z); if (body && Math.abs(w.x) < 0.03 && Math.abs(w.y - (neck.y + 0.03)) < 0.025) neckBack = Math.min(neckBack, w.z); if (w.y > neck.y + 0.02 && Math.abs(w.x) < 0.12) face.push(w); continue; }
        if (Math.abs(w.x) > 0.23 || w.y < y0 || w.y > y1) continue;
        const k = Math.round((w.y - y0) / step), b = bins[k] || (bins[k] = { hx: 0, zf: -9, zb: 9 }); b.hx = Math.max(b.hx, Math.abs(w.x)); b.zf = Math.max(b.zf, w.z); b.zb = Math.min(b.zb, w.z); }
    }
    { const A0 = this.local('LeftArm'), E0 = this.local('LeftForeArm'), ax = E0.clone().sub(A0), L2 = ax.lengthSq(), ds = [];       // rayon du haut du bras (manche comprise)
      const m = this.meshes.find((x) => /sweat/i.test(x.name)) || this.body, p = V3(0, 0, 0), pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); const w = this.root.worldToLocal(m.localToWorld(p.clone())), t = w.clone().sub(A0).dot(ax) / L2; if (t > 0.3 && t < 0.6) ds.push(w.distanceTo(A0.clone().add(ax.clone().multiplyScalar(t)))); }
      ds.sort((x, y) => x - y); this.armR = ds.length ? ds[Math.floor(ds.length * 0.85)] : 0.05; }
    const at = (y, key, def) => { const k = Math.round((y - y0) / step); for (const d of [0, 1, -1, 2, -2]) { const b = bins[k + d]; if (b && b.hx > 0) return b[key]; } return def; };
    this.D = { hipsY: hips.y, chestY: (hips.y + A.y) / 2 + 0.03, shoulderY: A.y, neckY: neck.y, headY: head.y, neckFront, neckBack, sideSign: { Left: this.out.Left, Right: this.out.Right },
      hx: (y) => at(y, 'hx', 0.17), zf: (y) => at(y, 'zf', 0.12), zb: (y) => at(y, 'zb', -0.1),
      chin: head.clone().add(V3(0, -0.06, 0.1)), forehead: head.clone().add(V3(0, 0.088, 0.112)) };
    { const a = this.local('LeftArm'), e = this.local('LeftForeArm'), h = this.local('LeftHand'); this.D.armLen = a.distanceTo(e) + e.distanceTo(h); this.D.armX = Math.abs(a.x); this.D.armZ = a.z; }   // portée du bras (cibles atteignables)
    // visage lu sur le maillage, à partir des yeux : front, bouche, menton (chaque modèle a ses proportions)
    const eyes = ['LeftEye', 'RightEye'].filter((k) => this.bones[k]).map((k) => L(k));
    this.D.head0 = head.clone();
    if (eyes.length && face.length > 50) {                          // visage lu sur le maillage, en proportion de la hauteur œil–menton
      const ey = eyes.reduce((a, e) => a + e.y, 0) / eyes.length, mid = face.filter((w) => Math.abs(w.x) < 0.012);
      const front = (y0_, y1_) => { let b = null; for (const w of mid) if (w.y > y0_ && w.y < y1_ && (!b || w.z > b.z)) b = w; return b && b.clone(); };
      const fz = mid.filter((w) => w.z > neckFront + 0.02 && w.y < ey - 0.04), lowest = fz.reduce((a, w) => (!a || w.y < a.y ? w : a), null);
      const chin = lowest ? (front(lowest.y + 0.004, lowest.y + 0.018) || lowest.clone()) : this.D.chin, h = ey - chin.y;
      this.D.chin = chin; this.D.eyeY = ey; this.D.eyes = eyes;
      this.D.forehead = front(ey + 0.45 * h, ey + 0.58 * h) || this.D.forehead;
      this.D.nose = front(ey - 0.5 * h, ey - 0.25 * h);
      this.D.mouth = front(ey - 0.74 * h, ey - 0.64 * h);
      let ear = null; for (const w of face) if (Math.abs(w.y - (ey - 0.3 * h)) < 0.012 && w.x > 0 && Math.abs(w.z - head.z) < 0.06 && (!ear || w.x > ear.x)) ear = w;
      this.D.lobe = ear && ear.clone();
    }
    this.D.bust = this.D.zf(this.D.chestY + 0.05) - this.D.zf(this.D.hipsY + 0.12);   // relief de la poitrine (patiente) : les coudes passent devant
    if (this.root.getObjectByName('SoutienGorge')) this.D.bust = Math.max(this.D.bust, 0.03);   // haut ample (vetements.js) : le relief n'est plus lisible sur le tissu
    if (this.D.bust > 0.012) { const D = this.D, scan = (a, b_, f) => { let best = null; for (let y = a; y <= b_; y += 0.01) { const v = f(y); if (best === null || v > best.v) best = { y, v }; } return best ? best.y : (a + b_) / 2; };
      D.waistY = scan(D.hipsY + 0.04, D.chestY + 0.02, (y) => -D.hx(y));                         // taille : tronc le plus étroit
      D.bustY = scan(D.chestY - 0.04, D.shoulderY - 0.06, (y) => D.zf(y));                       // poitrine : relief maximal
      D.hipY = Math.max(D.hipsY - 0.03, scan(D.hipsY - 0.08, D.waistY - 0.06, (y) => D.hx(y))); }                         // hanches : bassin le plus large
  }
  aim(b, child, dir) {                                             // oriente un os vers une direction du monde, quel que soit son repère local
    const p = b.getWorldPosition(V3(0, 0, 0)), c = child.getWorldPosition(V3(0, 0, 0)), cur = c.sub(p).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize()), wq = b.getWorldQuaternion(new THREE.Quaternion()).premultiply(q);
    b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(wq)); b.updateMatrixWorld(true);
  }
  setWorldQ(b, q) { b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); b.updateMatrixWorld(true); }
  reset(...names) { for (const n of names) if (this.bones[n]) this.bones[n].quaternion.copy(this.tpose[n]); this.root.updateMatrixWorld(true); }
  reach(s, wModel, poleModel, shrug = 0, fingModel = null, palmModel = null, suit = 0, plat = false) {   // suit : 0..1, les doigts prolongent l'avant-bras (poignet droit, naturel au repos)   // cinématique inverse à deux os (poignet sur la cible, coude vers le pôle), puis orientation de la main
    const sh = this.bones[s + 'Shoulder'], A = this.bones[s + 'Arm'], F = this.bones[s + 'ForeArm'], H = this.bones[s + 'Hand']; if (!A || !F || !H) return;
    const M = this.root.matrixWorld; this.reset(s + 'Shoulder', s + 'Arm', s + 'ForeArm', s + 'Hand');
    if (sh) this.aim(sh, A, V3(this.out[s], 0.12 + 0.4 * shrug, 0).transformDirection(M));
    const S = A.getWorldPosition(V3(0, 0, 0)), l1 = this.l1[s], l2 = this.l2[s], u = this.root.localToWorld(wModel.clone()).sub(S); let d = clamp(u.length(), Math.abs(l1 - l2) + 0.05, (l1 + l2) * 0.995); u.normalize();
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(l1 * l1 - a * a, 0)), pl = poleModel.clone().transformDirection(M), pp = pl.sub(u.clone().multiplyScalar(pl.dot(u))).normalize();
    const E = S.clone().add(u.clone().multiplyScalar(a)).add(pp.multiplyScalar(h)), W = S.clone().add(u.clone().multiplyScalar(d));
    this.aim(A, F, E.clone().sub(S)); this.aim(F, H, W.clone().sub(E));
    if (!fingModel || !palmModel) return;
    const ax = W.clone().sub(E).normalize(); let Fw = fingModel.clone().transformDirection(M);
    if (suit > 0) { const up = V3(0, 1, 0).transformDirection(M), prol = plat ? ax.clone().sub(up.clone().multiplyScalar(ax.dot(up) - 0.03)).normalize() : ax.clone();   /* plat : doigts à l'horizontale, à peine relevés (la flexion des doigts ramène le bout sur la table) */ Fw.lerp(prol, suit).normalize(); }   // prolonge l'avant-bras, à plat (la main repose sur le plan où est le poignet)
    {                                                                                   // butées du poignet : flexion 70°, extension 60°, inclinaisons 25°
      const n0 = palmModel.clone().transformDirection(M); n0.sub(ax.clone().multiplyScalar(n0.dot(ax)));
      if (n0.lengthSq() > 1e-6) {
        n0.normalize(); const r = ax.clone().cross(n0), x = Fw.dot(ax), y = Fw.dot(n0), z = Fw.dot(r);
        const sp = this.souple ? 1.3 : 1, fl = clamp(Math.atan2(y, Math.max(x, 1e-3)), -1.05 * sp, 1.22 * sp), dv = clamp(Math.atan2(z, Math.max(x, 1e-3)), -0.44 * sp, 0.44 * sp);   // contact (main posée) : butées plus larges
        Fw = ax.clone().add(n0.multiplyScalar(Math.tan(fl))).add(r.multiplyScalar(Math.tan(dv))).normalize();
      }
    }
    const Nw = palmModel.clone().transformDirection(M); Nw.sub(Fw.clone().multiplyScalar(Nw.dot(Fw))).normalize();
    const proj = (v) => v.clone().sub(ax.clone().multiplyScalar(v.dot(ax))).normalize();          // pronation / supination : la moitié par l'avant-bras, le reste par le poignet
    const cur = proj(this.palmL[s].clone().applyQuaternion(H.getWorldQuaternion(new THREE.Quaternion()))), tgt = proj(Nw);
    const roll = Math.atan2(cur.clone().cross(tgt).dot(ax), cur.dot(tgt));
    this.setWorldQ(F, new THREE.Quaternion().setFromAxisAngle(ax, clamp(roll * 0.6, -1.05, 1.05)).multiply(F.getWorldQuaternion(new THREE.Quaternion())));   // la rotation de l'avant-bras porte presque toute la supination : le poignet ne se tord plus
    const hq = H.getWorldQuaternion(new THREE.Quaternion()), fw = this.fingL[s].clone().applyQuaternion(hq), nw = this.palmL[s].clone().applyQuaternion(hq);
    nw.sub(fw.clone().multiplyScalar(nw.dot(fw))).normalize();
    const Mc = new THREE.Matrix4().makeBasis(fw, nw, fw.clone().cross(nw)), Mt = new THREE.Matrix4().makeBasis(Fw, Nw, Fw.clone().cross(Nw));
    const R = new THREE.Quaternion().setFromRotationMatrix(Mt.multiply(Mc.transpose()));
    this.setWorldQ(H, R.multiply(hq));
  }
  curl(s, amount, thumb = 0) {                                     // 0 = main ouverte, 1 = poing
    /* main naturelle : les doigts ne plient pas tous pareil. Cascade de l'index (le plus droit) à l'auriculaire (le plus fléchi), l'articulation du milieu plie plus que la base,
       et les doigts s'écartent légèrement en éventail quand la main est ouverte (ils se resserrent en fermant). Avant (v50), quatre doigts parallèles et pliés à l'identique : main « en râteau ». */
    const ang = [1.5, 1.8, 1.15], tang = [0.35, 0.7, 0.75], casc = { Index: -0.09, Middle: 0, Ring: 0.07, Pinky: 0.14 }, ecart = { Index: 0.1, Middle: 0.03, Ring: 0.07, Pinky: 0.17 };
    const a0 = clamp(amount, 0, 1);
    for (const { f, chain } of this.fingers[s]) {
      const a = clamp(a0 + (casc[f] || 0) * (1 - 0.6 * a0), 0, 1);          // la cascade s'efface dans le poing
      chain.forEach(({ b, key, axis, spread }, i) => {
        const k = i === 0 ? Math.pow(a, 1.15) : i === 1 ? Math.min(1, a * 1.08) : a;   // base un peu moins pliée que le milieu (main détendue)
        b.quaternion.copy(this.tpose[key]).multiply(new THREE.Quaternion().setFromAxisAngle(axis, ang[i] * k));
        if (spread) b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(spread, (ecart[f] || 0) * (1 - 0.85 * a)));
      });
    }
    const tb = clamp(thumb, -0.3, 1);
    for (const { chain } of this.thumbs[s]) chain.forEach(({ b, key, axis, poing }, i) => { if (poing) { b.quaternion.copy(this.tpose[key]).slerp(poing, clamp(tb * 0.92 + 0.08, 0, 1)); return; } b.quaternion.copy(this.tpose[key]).multiply(new THREE.Quaternion().setFromAxisAngle(axis, tang[i] * tb + (i ? 0.12 : 0.05))); });   // pouce jamais tout raide
  }
  turn(name, ax, ang, add = false) {                               // rotation autour d'un axe du monde ; add = s'ajoute à la rotation déjà appliquée dans l'image
    const b = this.bones[name]; if (!b) return; const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()), q = new THREE.Quaternion().setFromAxisAngle(ax, ang);
    b.quaternion.copy(pq.clone().invert().multiply(q).multiply(pq).multiply(add ? b.quaternion.clone() : this.tpose[name]));
  }
}

/* ---------- avatar complet : scène, animation, voix ---------- */
const MOUTH = /^(Jaw|Mouth|Midmouth|LowerLip|UpperLip|Tongue)/;
const W_ = (n) => W + n;
const VIS = { A: { Jaw_Down: .55, MouthOpen: .45 }, E: { Jaw_Down: .3, ...B2('Smile', .35) }, I: { Jaw_Down: .12, ...B2('Smile', .55) }, O: { Jaw_Down: .3, MouthOpen: .25, [W_('Left')]: .45, [W_('Right')]: .45 },
  U: { Jaw_Down: .1, [W_('Left')]: .8, [W_('Right')]: .8, ...B2('MouthNarrow', .4) }, EU: { Jaw_Down: .25, [W_('Left')]: .35, [W_('Right')]: .35 }, M: { UpperLipIn: .5, LowerLipIn: .5 },
  F: { LowerLipIn: .7, ...B2('UpperLipUp', .2) }, CH: { Jaw_Down: .12, [W_('Left')]: .3, [W_('Right')]: .3 }, T: { Jaw_Down: .12, TongueUp: .5 }, S: { Jaw_Down: .08, ...B2('Smile', .2) }, K: { Jaw_Down: .15 }, _: {} };
export function visemes(text) {
  const t = text.toLowerCase(), out = new Array(t.length).fill('_');
  for (let i = 0; i < t.length; i++) {
    const c = t[i], n = t[i + 1] || ''; let v = '_';
    if ('aàâ'.includes(c)) v = 'A'; else if ('eéèêë'.includes(c)) v = 'E'; else if ('iîïy'.includes(c)) v = 'I'; else if ('oô'.includes(c)) v = n === 'u' ? 'U' : 'O';
    else if ('uûùü'.includes(c)) v = 'U'; else if (c === 'œ') v = 'EU'; else if ('pbm'.includes(c)) v = 'M'; else if ('fv'.includes(c)) v = 'F';
    else if (c === 'j' || (c === 'c' && n === 'h') || (c === 'g' && 'ei'.includes(n))) v = 'CH'; else if ('tdnl'.includes(c)) v = 'T';
    else if ('szx'.includes(c) || (c === 'c' && 'ei'.includes(n))) v = 'S'; else if ('rkqgc'.includes(c)) v = 'K';
    out[i] = v;
    if (c === 'o' && n === 'u') { out[i + 1] = 'U'; i++; } else if (c === 'e' && n === 'u') { out[i] = out[i + 1] = 'EU'; i++; }
  }
  return out;
}

const NEG = new Set(['tristesse', 'colere', 'peur', 'degout', 'douleur', 'fatigue', 'anxieux', 'presse', 'gene', 'doute']);
export async function createAvatar(el, opts = {}) {
  const o = { glb: 'avatar/patient_homme.glb', background: 'avatar/decor_pharmacie.webp', tensio: 'avatar/tensiometre-draco.glb', draco: 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/', interactive: false, view: 'buste', ...opts };
  el.style.position = el.style.position || 'relative'; if (o.background) el.style.background = `#13201b url(${o.background}) center/cover no-repeat`;
  let API_SOL = null;
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block' + (o.interactive ? '' : ';pointer-events:none'); el.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.05, 20);
  /* éclairage : modelé plutôt que lumière plate — ambiance réduite, plafonnier chaud de trois quarts, appoint froid, contre-jour, reflets d'une pièce */
  scene.add(new THREE.HemisphereLight(0xfff4e8, 0x4a5058, 0.55));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.6); key.position.set(-1.2, 3.2, 2.2); scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.7); fill.position.set(2.2, 1.2, 1.6); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.3); rim.position.set(0.6, 2.4, -2.5); scene.add(rim);
  try { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); } catch (e) {}
  const ENV_I = 0.35;   // reflets d'environnement discrets (peau, yeux, tissus)
  const controls = o.interactive ? new OrbitControls(camera, canvas) : null; if (controls) { controls.enablePan = false; controls.minDistance = 0.4; controls.maxDistance = 4; }   // en situation, le patient ne se manipule pas
  const fit = () => { const w = el.clientWidth || 300, h = el.clientHeight || 400; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(fit); ro.observe(el); fit();
  const gltf = await new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(o.draco || 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/')).setMeshoptDecoder(MeshoptDecoder).loadAsync(o.glb); scene.add(gltf.scene);
  try { gltf.scene.updateMatrixWorld(true); retailler(THREE, gltf.scene); } catch (e) { console.warn('Vêtements d\'origine conservés :', e); }
  gltf.scene.traverse((m) => { if (m.isMesh) for (const mt of [].concat(m.material)) if (mt && 'envMapIntensity' in mt) mt.envMapIntensity = ENV_I; });
  const rig = new Rig(gltf.scene), /* formes du visage de TOUS les maillages (tête, bouche, cils, yeux…) : avant, seul le dernier comptait → Amanda et Crowd84 n'avaient ni expression ni mouvement des lèvres */
    names = [...new Set([...Object.keys(rig.dict || {}), ...rig.morphs.flatMap((m) => Object.keys(m.morphTargetDictionary)).filter((n) => /Blink|Brow|Smile|Frown|Squint|Eyes|Jaw|Mouth|Mid|Lip|Cheek|Nose|Tongue|Bouche/.test(n))])], D = rig.D, look = V3(0, 1.4, 0);
  {                                                                    // sol sous les pieds : carrelage clair qui se fond dans le décor + ombre de contact
    const tex = (dessin) => { const c = document.createElement('canvas'); c.width = c.height = 512; dessin(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
    const sol = tex((g) => {
      g.fillStyle = '#d9d4cb'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(120,110,95,0.35)'; g.lineWidth = 2;
      for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
      const r = g.createRadialGradient(256, 256, 60, 256, 256, 256); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = r; g.fillRect(0, 0, 512, 512);
    });
    const ombre = tex((g) => { const r = g.createRadialGradient(256, 256, 0, 256, 256, 256); r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(0.5, 'rgba(0,0,0,0.25)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 512); });
    const y0 = new THREE.Box3().setFromObject(gltf.scene).min.y;
    const plan = (taille, map, y, ordre) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(taille, taille), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = ordre; m.name = 'Sol'; scene.add(m); return m; };
    API_SOL = [plan(3.2, sol, y0 - 0.002, -2), plan(0.75, ombre, y0 - 0.001, -1)];
  }
  const API = { sol: API_SOL, names, manual: {}, rig, scene, camera, controls, THREE, emotion: 'neutre', gesture: null, D, profil: '', muted: false, rate: 1, voiceIndex: 0, speaking: false, extras: [] };
  function view(kind = o.view) {
    const h = rig.local('Head'), face = kind === 'visage';                // position de la tête debout (indépendante d'une transition en cours)
    look.set(h.x, h.y - (face ? 0.02 : 0.3), h.z); camera.position.set(h.x, h.y + (face ? 0.02 : -0.08), h.z + (face ? 0.8 : 2.1));
    if (controls) { controls.target.copy(look); controls.update(); } else camera.lookAt(look);
  }
  view();
  /* décor de la pharmacie : la photo de fond suit la caméra comme un mur situé 3 m derrière le patient
     (parallaxe : regarder les pieds fait voir le bas de la photo, s'approcher l'agrandit) */
  const DECOR = { a: 1.5, ok: false, x0: look.x, y0: look.y, cle: '' };
  if (o.background) { const im = new Image(); im.onload = () => { DECOR.a = im.naturalWidth / im.naturalHeight; DECOR.ok = true; }; im.src = o.background; }
  const _fv = V3(0, 0, 0), _fp = V3(0, 0, 0), RECUL = 3, TAN = Math.tan(camera.fov * Math.PI / 360);
  function suivreFond() {
    if (!DECOR.ok || API.base === 'lit') return;
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    const hz = DECOR.hz ?? (DECOR.hz = rig.local('Head').z), d = Math.max(0.3, camera.position.z - hz);   // profondeur du patient figée : le fond ne suit plus le balancement (impression de caméra qui tremble)
    camera.getWorldDirection(_fv); _fp.copy(camera.position).addScaledVector(_fv, d / Math.max(0.2, -_fv.z));   // point visé dans le plan du patient
    const s = 1.5 * (2.1 + RECUL) / (d + RECUL);
    let bw, bh; if (w / h > DECOR.a) { bw = w; bh = w / DECOR.a; } else { bh = h; bw = h * DECOR.a; } bw *= s; bh *= s;
    const vis = 2 * (d + RECUL) * TAN, k = h / vis * (d / (d + RECUL)) * 1.6;   // décalage apparent du mur (plus lent que le patient)
    const x = Math.min(0, Math.max(w - bw, (w - bw) / 2 - (_fp.x - DECOR.x0) * k)), y = Math.min(0, Math.max(h - bh, (h - bh) / 2 + (_fp.y - DECOR.y0) * k));
    const cle = `${bw | 0} ${bh | 0} ${x | 0} ${y | 0}`;
    if (cle !== DECOR.cle) { DECOR.cle = cle; el.style.backgroundSize = `${bw | 0}px ${bh | 0}px`; el.style.backgroundPosition = `${x | 0}px ${y | 0}px`; }
  }
  // --- voix du navigateur (voix Windows) ---
  let voices = [], VQ = [], charPos = 0, cps = 14, lastB = null, ext = null;   // ext : lecture en cours par une voix locale (voix-locale.js)
  const hasTTS = typeof speechSynthesis !== 'undefined';
  const loadVoices = () => { if (!hasTTS) return; const all = speechSynthesis.getVoices(); voices = all.filter((v) => v.lang.toLowerCase().startsWith('fr')); if (!voices.length) voices = all; API.voices = voices; API.onvoices && API.onvoices(voices); };
  if (hasTTS) { speechSynthesis.onvoiceschanged = loadVoices; loadVoices(); }
  let touchState = null;
  API.touch = (part, side = 'Right', sec = 2.4) => { touchState = TOUCH[part] ? { part, side, dur: Math.min(sec, 2.6), t0: performance.now() / 1000, until: null } : null; };   // geste bref, au début de la parole
  API.say = (text, opt = {}) => new Promise((resolve) => {
    const brut = (text || '').trim(); if (!brut) return resolve();
    if (/touss|\btoux\b|\bkof\b|\*toux/i.test(brut)) API.tousser();
    const txt = brut.replace(/\*[^*\n]{1,300}\*/g, ' ').replace(/\*/g, '').replace(/\s{2,}/g, ' ').replace(/\s+([,.!?…])/g, '$1').trim();   // didascalies *soupire* : jouées, pas lues
    if (opt.emotion) API.emotion = opt.emotion; API._relance = true; API._phrase = (API._phrase || 0) + 1;
    if (!txt) return resolve();
    VQ = visemes(txt); charPos = 0; cps = 14 * API.rate; lastB = null;
    const end = () => { API.speaking = false; resolve(); };
    const V = API.voixExterne;                                    // voix locale (Piper) : audio synthétisé dans la page, lèvres sur l'enveloppe du son
    if (V && !API.muted && V.active() && !opt.navigateur) {
      if (hasTTS) speechSynthesis.cancel(); if (ext) ext.stop();
      API.speaking = false; const e = ext = V.parler(txt, { sexe: API.voixSexe, vitesse: API.rate });   // bouche et gestes de parole : seulement quand le son part (voir boucle)
      if (!e) { ext = null; return API.say(txt, { ...opt, navigateur: true }).then(resolve); }   // pas de voix locale du bon sexe : voix du navigateur
      const repli = () => { if (ext === e) { e.stop(); ext = null; } API.speaking = false; API.say(txt, { ...opt, navigateur: true }).then(resolve); };   // cette réplique par la voix du navigateur
      const lent = setTimeout(() => { if (ext === e && !e.demarre()) { console.warn('Voix locale : pas de son après 20 s (modèle en chargement ?), réplique lue par le navigateur'); repli(); } }, 20000);
      e.fin.then(() => { clearTimeout(lent); API._echecsVoix = 0; if (ext === e) { ext = null; end(); } }, (err) => { clearTimeout(lent); if (ext !== e) return; console.warn('Voix locale indisponible, repli sur la voix du navigateur', err);
        API._echecsVoix = (API._echecsVoix || 0) + 1; if (API._echecsVoix >= 3 && V.suspendre) { V.suspendre(120000); API._echecsVoix = 0; }   // après 3 échecs : voix du navigateur 2 min, puis nouvel essai
        repli(); });
      return;
    }
    if (API.muted || !hasTTS) { API.speaking = true; setTimeout(end, Math.min(20000, txt.length / cps * 1000)); return; }   // sans voix : l'avatar parle quand même
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; if (voices[API.voiceIndex]) u.voice = voices[API.voiceIndex]; u.rate = API.rate;
    u.onstart = () => { API.speaking = true; }; u.onend = u.onerror = end;
    u.onboundary = (e) => { const now = performance.now(); if (lastB && e.charIndex > lastB.i && now > lastB.t) cps = clamp((e.charIndex - lastB.i) / ((now - lastB.t) / 1000), 5, 40); charPos = e.charIndex; lastB = { i: e.charIndex, t: now }; };
    speechSynthesis.speak(u);
  });
  /* voix venant d'un flux (mode Live : audio de l'API Gemini Live joué par live.js). h : { fin, stop(), demarre(), position(), amp(), texte() }.
     Les lèvres suivent le volume du son ; les visèmes suivent la transcription, qui arrive en même temps que l'audio. */
  API.flux = (h) => { if (hasTTS) speechSynthesis.cancel(); if (ext && ext !== h) ext.stop(); ext = h; h._n = -1; VQ = visemes('a'); charPos = 0; API._relance = true;
    h.fin.then(() => { if (ext === h) { ext = null; API.speaking = false; } }, () => { if (ext === h) { ext = null; API.speaking = false; } }); };
  API.stop = () => { if (hasTTS) speechSynthesis.cancel(); if (ext) { ext.stop(); ext = null; } API.speaking = false; touchState = null; };
  API.gestes = (url) => chargerGestes(url).catch((e) => { console.warn('Gestes capturés indisponibles :', e); return null; });
  API.jouer = (nom, o) => jouer(nom, o);
  API._mc = () => ({ MC, echantillon });   // essais : couche de capture
  API._morphs = () => ({ ...cur });        // essais : poids des morphs du visage
  /* arrivée au comptoir : le patient attend hors champ (à droite, un peu en retrait), puis marche jusqu'au comptoir et se tourne vers le pharmacien.
     A.arriver({ attendre: true }) le place hors champ ; A.arriver() le fait venir ; A.arriver(false) l'installe directement. */
  let ARR = null; const ARR_DE = V3(1.2, 0, -0.45);
  API.arriver = (o = {}) => {
    if (o === false) { if (ARR) ARR.fin = true; return; }
    o = o || {};
    const base = ARR && ARR.p0 ? { p0: ARR.p0, ry0: ARR.ry0 } : {};            // position de comptoir gardée d'un appel à l'autre
    if (o.attendre) { ARR = { attente: true, ph: 0, ...base }; return; }
    ARR = { t0: null, dur: o.duree || 2.4, ph: ARR ? ARR.ph : 0, ...base };
  };
  Object.defineProperty(API, 'arrive', { get: () => !ARR });
  API._arrEtat = () => (ARR ? (ARR.attente ? 'attente' : 'marche') : 'arrive');
  API.tousser = () => { MC.toux = { t0: last || performance.now() / 1000 }; };
  API.view = view; API.canvas = canvas; API.root = gltf.scene; API.renderer = renderer; API.flip = () => { gltf.scene.rotation.y += Math.PI; }; API.resize = fit;
  API.dispose = () => { renderer.setAnimationLoop(null); ro.disconnect(); API.stop(); renderer.dispose(); canvas.remove(); };
  // --- prise de tension : patient assis, brassard sur le haut du bras gauche, tensiomètre au premier plan ---
  let T = null, seat = 0, lie = 0, jb = 0, hose = null, table = null, stool = null;
  /* scène courante : posture, bras imposés, caméra, table. Utilisée par la prise de tension et par les objets à placer (equip.js) */
  API.stage = { seat: 0, arms: null, cam: null, table: false };
  const camPos = V3(0, 0, 0), camLook = V3(0, 0, 0); let camInit = false;
  API.furniture = () => {                                               // table et tabouret, créés à la demande
    if (table) return;
    table = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.035, 0.62), new THREE.MeshStandardMaterial({ color: 0xc9b79a, roughness: 0.7 }));
    table.position.set(0, D.hipsY + 0.142, 0.5); gltf.scene.add(table);
    stool = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), new THREE.MeshStandardMaterial({ color: 0x4a4f57, roughness: 0.6 }));
    stool.position.set(0, D.hipsY - 0.08, -0.05); gltf.scene.add(stool); table.visible = stool.visible = false;
  };
  const SEATED = (D, s, o) => s === 'Left'
    ? { w: P(o, 0.2, D.hipsY + 0.19, 0.37), pole: P(o, 0.35, -1, -0.45), fing: V3(0, -0.05, 1), palm: V3(0, 1, 0), curl: 0.3, thumb: 0.1 }       // avant-bras posé sur la table, paume vers le haut
    : { w: P(o, 0.13, D.hipsY + 0.19, 0.36), pole: P(o, 0.6, -1, -0.3), fing: P(o, -0.4, 0, 1), palm: V3(0, -1, 0), curl: 0.2 };
  API.tension = async (vals = {}) => {                                  // entre dans la scène de mesure ; vals = { sys, dia, pul } du cas
    if (!T) {
      const { loadTensio } = await import('./tensio.js'); T = await loadTensio(o.tensio, o.draco);
      scene.add(camera); camera.add(T.box); T.box.scale.setScalar(0.16); T.box.rotation.set(0.05, -0.3, 0);
      scene.add(T.cuff);
      API.furniture();
      hose = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x5b6066, roughness: 0.5 })); scene.add(hose);
    }
    API.values = { sys: vals.sys ?? '', dia: vals.dia ?? '', pul: vals.pul ?? '' }; T.show({ sys: '', dia: '', pul: '', heart: false });
    if (!API._tens) { API._tens = { eq: API._eqHide, manches: API.manches }; API._eqHide = [...(API._eqHide || []), 'Sweatshirt']; API.manches = true; API.applyTenue(); }   /* brassard sur le bras nu : sweat retiré, manches relevées (avant, il serrait le sweat ou la manche du t-shirt) */
    T.box.visible = T.cuff.visible = hose.visible = true; API.stage = { seat: 1, arms: SEATED, cam: { pos: V3(0.55, 1.08, 1.45), look: V3(0.12, 0.93, 0.15) }, table: true }; API.posture = 'assis';
  };
  API.mesurer = async () => { if (!T || !T.cuff.visible) return null; const v = API.values || {}; return T.measure(v, (ph, p) => { T.cuff.userData.inflate = ph === 'fin' ? 0 : p; }); };
  API.quitterTension = () => { API.debout(); if (T) T.box.visible = T.cuff.visible = hose.visible = false; if (API._tens) { API._eqHide = API._tens.eq; API.manches = API._tens.manches; API._tens = null; API.applyTenue(); } };
  /* ---------- chambre d'hôpital : patient allongé sur le lit ---------- */
  let lit = null, sol = null, bg0 = null;
  async function chargerLit(url) {
    const g = (await new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(o.draco || 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/')).loadAsync(url)).scene;
    let b = new THREE.Box3().setFromObject(g), sz = b.getSize(V3(0, 0, 0));
    if (sz.x > sz.z) { g.rotation.y = Math.PI / 2; g.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(g); sz = b.getSize(V3(0, 0, 0)); }   // longueur du lit selon z
    g.rotation.y += Math.PI; g.updateMatrixWorld(true);                 // oreiller côté tête (vers -z)
    const k = 2.1 / sz.z, w = new THREE.Group(); w.add(g); w.scale.setScalar(k); w.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(w);
    const c = b.getCenter(V3(0, 0, 0)); w.position.set(-c.x, -b.min.y, -0.82 - c.z); w.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(V3(0, 3, -0.82), V3(0, -1, 0)), hit = ray.intersectObject(w, true)[0];   // dessus du matelas
    w.userData.matelas = hit ? hit.point.y : 0.6;
    w.traverse((m) => { if (m.isMesh) m.frustumCulled = false; }); scene.add(w); return w;
  }
  API.alite = async (on = true, url = o.lit || 'avatar/lit_hopital.glb') => {
    if (on && !lit) { try { lit = await chargerLit(url); } catch (e) { console.warn('lit', e); return false; } }
    if (!sol) { sol = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ color: 0xd7dcd9, roughness: 0.9 })); sol.rotation.x = -Math.PI / 2; sol.position.y = 0.001; scene.add(sol); }
    if (lit) lit.visible = on; sol.visible = on;
    if (bg0 === null) bg0 = el.style.background;
    el.style.background = on ? 'linear-gradient(#eef2f1 0%, #e1e8e6 62%, #c9d1cf 62.2%, #d7dcd9 100%)' : bg0; DECOR.cle = '';   // mur et sol de chambre
    API.base = on ? 'lit' : null; API.debout(); return true;
  };
  /* ---------- malaise (vagal) : pâleur et sueurs de la peau ; allongé au sol, jambes surélevées (angle en radians) ---------- */
  API.paleur = (k = 0, sueur = k) => {
    for (const m of (API._skin ? API._skin.skins : [])) { const M = m.material, u = M.userData; if (!u.c0) { u.c0 = M.color.clone(); u.e0 = M.emissive ? M.emissive.clone() : null; u.r0 = M.roughness; }
      M.color.copy(u.c0).lerp(new THREE.Color(0.84, 0.93, 0.9), 0.6 * k);                                   // moins de rouge : teint pâle, un peu gris-vert
      if (u.e0) M.emissive.copy(u.e0).add(new THREE.Color(0.075, 0.08, 0.078).multiplyScalar(k));            // éclairci
      if (u.r0 !== undefined) M.roughness = Math.max(0.3, u.r0 - 0.28 * sueur); }                           // peau moite : plus brillante
  };
  API.allonger = (on = true, jambes = 0, loin = 1) => {
    if (!sol) { sol = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ color: 0xd7dcd9, roughness: 0.9 })); sol.rotation.x = -Math.PI / 2; sol.position.y = 0.001; scene.add(sol); }
    if (lit) lit.visible = false; sol.visible = on; sol.material.color.set(on ? 0x9c9488 : 0xd7dcd9);
    if (!on) { if (API.base === 'sol') API.base = null; API.debout(); return; }
    API.base = 'sol'; const y = 0.035 - (D.zb(D.chestY) || -0.1), hz = -(rig.local('Head').y - 0.12);
    API.stage = { seat: 0, lie: 1, bedY: y, jambes, headPitch: 0.05, headLock: true, arms: (D_, s_, o_) => ({ ...hang(D_, o_), w: P(o_, D_.hx(D_.hipsY) + 0.1, D_.hipsY + 0.02, D_.zb(D_.hipsY) - 0.02), pole: P(o_, 1, 0, 0.15), fing: V3(0, -1, 0), palm: V3(0, 0, -1), curl: 0.3 }),
      cam: { pos: V3(3.7 * loin, 0.35 + 0.9 * loin, hz * 0.55), look: V3(0, 0.38, hz * 0.55) } };
    API.posture = 'sol';
  };
  /* ---------- patient en fauteuil roulant (cas qui le décrivent) : assis dans le fauteuil au lieu de debout ---------- */
  let fauteuil = null, fdrop = 0.43;
  const surCuisses = (D_, s_, o_) => ({ w: P(o_, 0.14, D_.hipsY + 0.07, 0.28), pole: P(o_, 0.6, -0.4, -0.6), fing: V3(0, -0.3, 1), palm: V3(0, -1, 0), curl: 0.22 });   // mains posées sur les cuisses
  API.fauteuil = async (on = true, url = 'avatar/equip/fauteuil_roulant.glb') => {
    if (on && !fauteuil) {
      try { const g = (await new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(o.draco || 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/')).loadAsync(url)).scene;
        g.updateMatrixWorld(true); const hit = new THREE.Raycaster(V3(0, 2, 0.04), V3(0, -1, 0)).intersectObject(g, true)[0], sy = hit ? hit.point.y : 0.5;   // dessus du siège
        fauteuil = new THREE.Group(); fauteuil.add(g); fauteuil.position.set(0, 0, -0.06); fauteuil.userData.siege = sy; scene.add(fauteuil);
        fauteuil.traverse((m) => { if (m.isMesh) m.frustumCulled = false; });
      } catch (e) { console.warn('fauteuil', e); return false; }
    }
    if (fauteuil) { fauteuil.visible = false; fdrop = D.hipsY - 0.055 - fauteuil.userData.siege; }
    if (on) API.base = 'fauteuil'; else if (API.base === 'fauteuil') API.base = null;
    API.debout(); return true;
  };
  API.debout = () => {                                                  // retour debout : la caméra glisse vers le cadrage « buste » de la position debout
    if (API.base === 'lit' && lit) {                                     // ou retour au lit
      const y = lit.userData.matelas + 0.01 - (D.zb(D.chestY) || -0.1);
      API.stage = { seat: 0, lie: 1, bedY: y, headPitch: 0.3, headLock: true, arms: (D_, s_, o_) => ({ ...hang(D_, o_), w: P(o_, D_.hx(D_.hipsY) + 0.08, D_.hipsY + 0.02, D_.zb(D_.hipsY) + 0.06), pole: P(o_, 1, 0, 0.15), fing: V3(0, -1, 0), palm: V3(0, 0, -1), curl: 0.25 }),   // bras posés sur le matelas
        cam: (() => { const hz = -(rig.local('Head').y - 0.12); return { pos: V3(0.62, y + 1.05, hz + 0.95), look: V3(0.06, y + 0.12, hz) }; })() };   // visage et buste du patient couché (la tête est à z = −hauteur de la tête)
      API.posture = 'couche'; return;
    }
    if (API.base === 'fauteuil' && fauteuil) {                           // ou retour dans le fauteuil roulant
      const h = rig.local('Head');
      API.stage = { seat: 1, drop: fdrop, knee: 1.5, arms: surCuisses, table: false, cam: { pos: V3(h.x, h.y - fdrop - 0.12, h.z + 2.2), look: V3(h.x, h.y - fdrop - 0.38, h.z) } };
      API.posture = 'fauteuil'; return;
    }
    const h = rig.local('Head'), face = o.view === 'visage';
    API.stage = { seat: 0, arms: null, table: false, cam: { pos: V3(h.x, h.y + (face ? 0.02 : -0.08), h.z + (face ? 0.8 : 2.1)), look: V3(h.x, h.y - (face ? 0.02 : 0.3), h.z) } };
    API.posture = 'debout'; const st0 = API.stage; setTimeout(() => { if (API.posture === 'debout' && API.stage === st0)   /* une scène ouverte entre-temps garde sa caméra */ { API.stage.cam = null; camInit = false; view(); } }, 2500);
  };
  function placeCuff() {
    const A = rig.bones.LeftArm.getWorldPosition(V3(0, 0, 0)), E = rig.bones.LeftForeArm.getWorldPosition(V3(0, 0, 0)), ax = A.clone().sub(E).normalize();
    const front = V3(0, -0.4, 1).transformDirection(gltf.scene.matrixWorld); front.sub(ax.clone().multiplyScalar(front.dot(ax))).normalize();   // prise du tuyau vers l'avant et le bas
    T.cuff.position.copy(E.clone().lerp(A, 0.56)); T.cuff.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax.clone().cross(front.clone().negate()), ax, front.clone().negate()));
    const inf = 1 + 0.07 * (T.cuff.userData.inflate || 0), s0 = rig.armR * 0.84 / T.cuffRadius; T.cuff.scale.set(s0 * inf, 0.135 / 0.564, s0 * inf);   // brassard de 13,5 cm de haut
    const dd = 0.6, hh = dd * Math.tan(camera.fov * Math.PI / 360), hw = hh * camera.aspect, k = Math.min(1, hw * 0.55 / 0.16, hh * 0.5 / 0.16); T.box.scale.setScalar(0.16 * k); T.box.rotation.set(0.05, 0.3, 0); T.box.position.set(-hw + 0.09 * k, -hh + 0.085 * k, -dd);   // tensiomètre petit, coin inférieur gauche : le bras brassardé (à droite de l'écran) reste visible
    T.cuff.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    const p0 = T.cuff.localToWorld(T.cuffPort.clone()), p3 = T.box.children[0].localToWorld(T.boxPort.clone()), mid = p0.clone().lerp(p3, 0.5);
    const curve = new THREE.CatmullRomCurve3([p0, p0.clone().add(front.clone().multiplyScalar(0.05)).add(V3(0, -0.04, 0)), V3(mid.x, Math.min(p0.y, p3.y) - 0.08, mid.z), p3]);
    hose.geometry.dispose(); hose.geometry = new THREE.TubeGeometry(curve, 48, 0.0035, 8, false);
  }
  // --- animation ---
  const st = { Left: null, Right: null }, emoW = {}, cur = {}, AX = { x: V3(1, 0, 0), y: V3(0, 1, 0), z: V3(0, 0, 1) };
  /* ---------- capture de mouvement : animations Mixamo reciblées sur le patient ----------
     gestes.json/.bin : pour chaque os et chaque image, rotation « delta » dans le monde (pose animée × repos⁻¹, Y-haut).
     Reciblage : rotation du patient = delta × sa rotation de repos (les deux squelettes sont en T au repos).
     La couche donne la pose de fond (attente, parole, réactions) ; les gestes précis (toucher une zone, objets,
     tension, assis, allongé) restent calculés par IK et prennent la main bras par bras. */
  const MC = { clips: null, w: 0, amp: 0.3, bras: { Left: 0, Right: 0 }, cour: null, prec: null, fondu: 1, react: null, toux: null };
  {
    for (const k in rig.bones) rig.bones[k].quaternion.copy(rig.tpose[k]);
    gltf.scene.updateMatrixWorld(true);
    const rq = gltf.scene.getWorldQuaternion(new THREE.Quaternion()).invert();
    MC.W0 = {}; MC.par = {}; MC.PQ0 = {};
    for (const k in rig.bones) {
      const b = rig.bones[k]; MC.W0[k] = rq.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion()));
      const pk = Object.keys(rig.bones).find((n) => rig.bones[n] === b.parent); MC.par[k] = pk || null;
      if (!pk) MC.PQ0[k] = rq.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion()));
    }
    const prof = (k) => { let d = 0, b = rig.bones[k]; while (b.parent && b.parent.isBone) { d++; b = b.parent; } return d; };
    MC.ordre = Object.keys(rig.bones).sort((a, b) => prof(a) - prof(b));
    const H = rig.bones.Hips; MC.hips0 = H.position.clone();
    const sol = new THREE.Box3().setFromObject(gltf.scene).min.y, hy = gltf.scene.worldToLocal(H.getWorldPosition(V3(0, 0, 0))).y;
    MC.hH = hy - gltf.scene.worldToLocal(V3(0, sol, 0)).y;
    MC.parInv = new THREE.Matrix4().copy(gltf.scene.matrixWorld).invert().multiply(H.parent.matrixWorld).invert();   // repère du patient -> repère du parent du bassin
    const sInv = new THREE.Matrix4().copy(gltf.scene.matrixWorld).invert();
    MC.M0i = { Hips: sInv.clone().multiply(H.matrixWorld).invert(), Spine2: sInv.clone().multiply(rig.bones.Spine2.matrixWorld).invert() };
  }
  const _mH = new THREE.Matrix4(), _mS = new THREE.Matrix4(), _sInv = new THREE.Matrix4(), _qH = new THREE.Quaternion(), _qS = new THREE.Quaternion(), _qT = new THREE.Quaternion(), _p1 = V3(0, 0, 0), _p2 = V3(0, 0, 0);
  function suivreCorps(spec, D) {                     // cibles des mains calculées au repos -> suivent le bassin (bas) et le haut du tronc (haut)
    const a = lisse(D.hipsY, D.chestY, spec.w ? spec.w.y : D.hipsY);
    const move = (v) => { _p1.copy(v).applyMatrix4(_mH); _p2.copy(v).applyMatrix4(_mS); return v.copy(_p1.lerp(_p2, a)); };
    const turn = (v) => { _qT.copy(_qH).slerp(_qS, a); return v.applyQuaternion(_qT); };
    if (spec.w) move(spec.w); if (spec.c) move(spec.c);
    for (const k of ['pole', 'fing', 'palm', 'n']) if (spec[k] && spec[k].isVector3) turn(spec[k]);
    return spec;
  }
  async function chargerGestes(url) {
    const [m, b] = await Promise.all([fetch(url + '.json').then((r) => r.json()), fetch(url + '.bin').then((r) => r.arrayBuffer())]);
    const C = {};
    for (const [n, c] of Object.entries(m.clips)) {
      const ix = {}; c.os.forEach((o, i) => { if (rig.bones[o]) ix[o] = i; });
      C[n] = { n, images: c.images, nb: c.os.length, ix, q: new Int16Array(b, c.q, c.images * c.os.length * 4), h: new Int16Array(b, c.h, c.images * 3) };
    }
    MC.clips = C; return C;
  }
  const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
  function deltaQ(c, j, fr, out) { const o = (fr * c.nb + j) * 4; return out.set(c.q[o] / 32767, c.q[o + 1] / 32767, c.q[o + 2] / 32767, c.q[o + 3] / 32767).normalize(); }
  function echantillon(c, tt, boucle, out) {          // out[k] = rotation locale du patient ; out._h = déplacement du bassin
    const x = boucle ? ((tt * 30) % c.images + c.images) % c.images : clamp(tt * 30, 0, c.images - 1.001), i0 = Math.floor(x), i1 = boucle ? (i0 + 1) % c.images : Math.min(i0 + 1, c.images - 1), f = x - i0;
    const Wd = {};
    for (const k of MC.ordre) {
      const j = c.ix[k]; if (j === undefined) continue;
      const d = deltaQ(c, j, i0, _qa).slerp(deltaQ(c, j, i1, _qb), f), Wt = d.clone().multiply(MC.W0[k]);
      const pk = MC.par[k], PW = pk ? (Wd[pk] || MC.W0[pk]) : MC.PQ0[k];
      out[k] = (out[k] || new THREE.Quaternion()).copy(PW).invert().multiply(Wt); Wd[k] = Wt;
    }
    const h0 = i0 * 3, h1 = i1 * 3, hv = (o) => (c.h[h0 + o] * (1 - f) + c.h[h1 + o] * f) / 8000;
    out._h = V3(hv(0), hv(1), hv(2)).multiplyScalar(MC.hH); out._W = Wd; return out;
  }
  function jouer(nom, o = {}) {                       // réaction ponctuelle (o.boucle : devient la pose de fond)
    if (!MC.clips || !MC.clips[nom]) return false;
    MC.react = { nom, t0: performance.now() / 1000, dur: MC.clips[nom].images / 30, fondu: o.fondu || 0.4 }; return true;
  }
  const PAROLE = ['Talking', 'Talking_1', 'Talking_2', 'Talking_3'];
  const REACTION = { surprise: 'Reacting', joie: 'Thankful' };
  const FOND = { fatigue: 'Dizzy_Idle', douleur: 'Dizzy_Idle' };
  const MC_OS_BRAS = (s) => [s + 'Shoulder', s + 'Arm', s + 'ForeArm', s + 'Hand', ...Object.keys(rig.bones).filter((k) => k.startsWith(s + 'Hand') && k !== s + 'Hand')];
  const MC_TRONC = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
  const poseA = {}, poseB = {}, poseR = {}, poseT = {};
  let nextBlink = 1.5, blinkT = -9, last = 0, sacc = [0, 0], nextSacc = 2, headS = [0, 0, 0], regS = [0, 0], eT0 = 0, ePrev = null, gPrev = null, gT0 = 0;
  /* les émotions fortes sont des réactions : le geste dure quelques secondes puis le patient revient à une attitude d'attente,
     et le visage garde une version atténuée de l'émotion */
  const BREF = { surprise: 2.2, protege: 3.5, poings: 3, ouvert: 2.5, reflexion: 4, heure: 2.4, repousse: 2.2, nuque: 3.2, ventre: 5, explique: 99 };
  const CALME = { anxieux: 'jointes', peur: 'jointes', gene: 'jointes', doute: 'jointes' };
  const VIF = { surprise: [2.5, 0.25], peur: [4, 0.5], colere: [4, 0.45], douleur: [6, 0.6], anxieux: [5, 0.7], joie: [4, 0.55] };   // durée pleine, puis part gardée
  const lisse = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  let tVoile = 0;
  const boucle = (ms) => {
    if (ms - tVoile > 500) { tVoile = ms; API._voileVerif && API._voileVerif(); }
    const t = ms / 1000, dt = Math.min(0.1, t - last || 0.016); last = t; const E = EMOTIONS[API.emotion] || EMOTIONS.neutre, neg = NEG.has(API.emotion);
    if (API.emotion !== ePrev || API._relance) { ePrev = API.emotion; eT0 = t; gT0 = t; API._relance = false; if (MC.react) { const R_ = MC.react, tt = performance.now() / 1000 - R_.t0; R_.dur = Math.min(R_.dur, tt + R_.fondu); } }   // nouvelle émotion : la réaction précédente se fond au lieu de continuer
    const vif = VIF[API.emotion], fI = vif ? 1 - (1 - vif[1]) * lisse(vif[0], vif[0] + 1.5, t - eT0) : 1;
    if (ext && !API.speaking && (!ext.demarre || ext.demarre())) API.speaking = true;
    if (ext && ext.texte) { const tx = ext.texte(); if (tx.length !== ext._n) { ext._n = tx.length; VQ = visemes(tx || 'a'); } }   // flux Live : visèmes de la transcription reçue   // voix locale : la synthèse de la 1re phrase prend 0,3 à 2 s
    if (rig.body) {                                                                      // visage
      const tw = {}, add = (obj, kk = 1) => { for (const n in obj) tw[n] = (tw[n] || 0) + obj[n] * kk * (neg && n.startsWith('Smile_') ? 0.25 : 1); };
      if (API.speaking && ext) {                                        // voix locale : position réelle dans le texte, ouverture selon le volume
        charPos = ext.position() * VQ.length; const a = Math.min(1, 0.25 + 1.3 * ext.amp()), i = Math.floor(charPos), f = charPos - i;
        add(VIS[VQ[i] || '_'], (1 - f) * a); add(VIS[VQ[i + 1] || '_'], f * a);
      } else if (API.speaking) { charPos += cps * dt; const i = Math.floor(charPos), f = charPos - i; add(VIS[VQ[i] || '_'], 1 - f); add(VIS[VQ[i + 1] || '_'], f); if (i > VQ.length + 2) API.speaking = false; }
      for (const n of new Set([...Object.keys(E.face), ...Object.keys(emoW)])) emoW[n] = (emoW[n] || 0) + ((E.face[n] || 0) - (emoW[n] || 0)) * (1 - Math.exp(-dt * 6));
      for (const n in emoW) tw[n] = (tw[n] || 0) + emoW[n] * fI * (API.speaking && MOUTH.test(n) ? 0.2 : 1);   // en parlant, l'expression ne pince plus les lèvres (douleur : MouthNarrow)
      if (API.boucheJaw && tw.Jaw_Down) { tw.BoucheOuverte = (tw.BoucheOuverte || 0) + tw.Jaw_Down * API.boucheJaw; tw.Jaw_Down *= 0.3; if (tw.MouthOpen) tw.MouthOpen *= 0.5; }   // patiente v5 : la vraie ouverture (lèvres, dents, langue) remplace le menton seul
      if (t > nextBlink) { blinkT = t; nextBlink = t + (2.5 + Math.random() * 3) / (E.blink || 1); }
      const x = (t - blinkT) / 0.18, bw = x >= 0 && x < 1 ? Math.sin(x * Math.PI) : 0;
      for (const n of names) {
        const m = API.manual[n], goal = m !== undefined && m > 0 ? m : (tw[n] || 0); cur[n] = (cur[n] || 0) + (goal - (cur[n] || 0)) * (1 - Math.exp(-dt * 22));
        let val = clamp(n.startsWith('Blink_') ? Math.max(cur[n], bw) : cur[n], 0, 1);
        if (API.asym && n.endsWith('_' + API.asym.side) && !/^Frown/.test(n) && !(API.asym.central && /^(Brows|Blink|Squint|EyesWide)/.test(n))) val *= 0.12;   // paralysie faciale : la moitié du visage ne bouge plus (le front reste mobile si l'atteinte est centrale)
        if (API.asym && n === 'Frown_' + API.asym.side) val = Math.max(val, 0.55);
        for (const mm of rig.morphs) { const ix = mm.morphTargetDictionary[n]; if (ix !== undefined) mm.morphTargetInfluences[ix] = val; }   // un visage à plusieurs matériaux = plusieurs maillages
      }
    }
    let g0 = ARR ? 'repos' : (API.gesture || E.gesture); if (g0 !== gPrev) { gPrev = g0; gT0 = t; }
    /* arrivée : position et orientation du corps, amplitude de la marche */
    let marche = 0;
    if (ARR) {
      if (!ARR.p0) { ARR.p0 = gltf.scene.position.clone(); ARR.ry0 = gltf.scene.rotation.y; }
      let u = 0;
      if (ARR.fin) u = 1; else if (!ARR.attente) { if (ARR.t0 === null) ARR.t0 = t; u = clamp((t - ARR.t0) / ARR.dur, 0, 1); }
      const sP = u * u * (3 - 2 * u), v = 6 * u * (1 - u);                             // trajet adouci au départ et à l'arrivée ; vitesse relative
      marche = ARR.attente || ARR.fin ? 0 : clamp(v * 0.75, 0, 1) * (1 - lisse(0.88, 1, u));
      const yw = Math.atan2(-ARR_DE.x, -ARR_DE.z) * (1 - lisse(0.55, 0.92, u));        // face au chemin, puis se tourne vers le comptoir
      gltf.scene.position.x = ARR.p0.x + ARR_DE.x * (1 - sP); gltf.scene.position.z = ARR.p0.z + ARR_DE.z * (1 - sP); gltf.scene.rotation.y = ARR.ry0 + yw;
      ARR.ph += dt * Math.PI * 2 * 0.95 * Math.min(1, 0.35 + marche);
      if (u >= 1) { gltf.scene.position.x = ARR.p0.x; gltf.scene.position.z = ARR.p0.z; gltf.scene.rotation.y = ARR.ry0; ARR = null; }
    }
    /* capture de mouvement : fond (attente / parole) + réaction en cours, fondus */
    let MP = null;
    {
      const SG0 = API.stage, debout = (SG0.seat || 0) < 0.05 && (SG0.lie || 0) < 0.05 && seat < 0.05 && lie < 0.05 && !SG0.arms && !SG0.noMocap && !API.mocapOff;
      MC.debout = debout; MC.w += ((MC.clips && debout ? 1 : 0) - MC.w) * (1 - Math.exp(-dt * (debout ? 2.5 : 6)));
      if (MC.clips && MC.w > 0.002) {
        if (t - eT0 < 0.05 && MC.relanceEmo !== eT0) { MC.relanceEmo = eT0; const r = REACTION[API.emotion]; if (r) jouer(r); }
        const fond = API.speaking ? (MC.parole && API._phrase === MC.phraseId ? MC.parole : (MC.phraseId = API._phrase, MC.parole = PAROLE[Math.floor(Math.random() * PAROLE.length)])) : (FOND[API.emotion] || 'Idle');
        if (!MC.cour || MC.cour.nom !== fond) { MC.prec = MC.cour; MC.cour = { nom: fond, t0: t }; MC.fondu = 0; }
        MC.fondu = Math.min(1, MC.fondu + dt / 0.6);
        const vit = (n) => (/Idle/.test(n) ? 0.6 : 1);                                   // attente : clip ralenti
        echantillon(MC.clips[MC.cour.nom], (t - MC.cour.t0) * vit(MC.cour.nom), true, poseA);
        if (MC.prec && MC.fondu < 1) { echantillon(MC.clips[MC.prec.nom], (t - MC.prec.t0) * vit(MC.prec.nom), true, poseB); for (const k in poseA) if (poseB[k] && k[0] !== '_') poseA[k].slerp(poseB[k], 1 - MC.fondu); poseA._h.lerp(poseB._h, 1 - MC.fondu); }
        if (API.speaking && API.emotion === 'colere') { echantillon(MC.clips.Standing_Arguing, t - MC.cour.t0, true, poseT); for (const k in poseA) if (poseT[k] && k[0] !== '_') poseA[k].slerp(poseT[k], 0.5); }   // colère : dispute atténuée de moitié
        let rw = 0;
        if (MC.react) {
          const R_ = MC.react, tt = Math.max(0, performance.now() / 1000 - R_.t0);
          if (tt > R_.dur) MC.react = null;
          else { rw = Math.min(1, tt / R_.fondu, (R_.dur - tt) / R_.fondu); echantillon(MC.clips[R_.nom], tt, false, poseR); for (const k in poseA) if (poseR[k] && k[0] !== '_') poseA[k].slerp(poseR[k], rw); poseA._h.lerp(poseR._h, rw); }
        }
        MP = poseA; MC.rw = rw;
      }
    }
    if (BREF[g0] && t - gT0 > BREF[g0] && !(API.speaking && g0 === API.gesture)) g0 = CALME[API.emotion] || 'repos';   // retour à l'attente
    const gn = API.speaking && g0 === 'repos' ? 'explique' : g0, k = 1 - Math.exp(-dt * (g0 === gPrev ? 5 : 2.5));   // tronc, tête, regard (retour au calme plus lent)
    rig.bones.Spine2.quaternion.copy(rig.tpose.Spine2);   // os sans réglage procédural : remis au repos à chaque image (sinon la toux s'accumule)
    rig.turn('Spine1', AX.x, Math.sin(t * 1.4) * 0.012); rig.turn('Spine', AX.z, Math.sin(t * 0.27) * 0.012);   // respiration, léger balancement
    const HL = API.stage.headLock ? 0.15 : 1, jit = HL * (E.jitter || 0) * Math.sin(t * 7), hp = ((E.tete && t - eT0 < (E.regardDur || 0) ? E.tete : E.head) || [0, 0, 0]).map((v) => v * HL);   // collier cervical : tête maintenue
    headS = headS.map((v, i) => v + (hp[i] - v) * k);   // (v73 : cette ligne était avalée par le commentaire précédent → la tête ne suivait aucune émotion)
    regS = regS.map((v, i) => v + (((E.regard && t - eT0 < (E.regardDur || 1e9) ? E.regard[i] : 0) * HL) - v) * k);
    rig.turn('Neck', AX.y, HL * Math.sin(t * 0.6) * 0.02 + jit + headS[1] * 0.5); rig.turn('Neck', AX.x, headS[0] * 0.5, true);
    rig.turn('Head', AX.x, HL * (Math.sin(t * 0.9) * 0.01 + (API.speaking ? Math.sin(t * 5.5) * 0.025 : 0)) + headS[0] * 0.5); rig.turn('Head', AX.y, headS[1] * 0.5, true); rig.turn('Head', AX.z, headS[2], true);
    if (API.stage.headPitch) { API._hp = (API._hp || 0) + (API.stage.headPitch - (API._hp || 0)) * k; } else API._hp = (API._hp || 0) * (1 - k);
    if (MP) {                                                                           // tronc et jambes : pose capturée ; les inclinaisons de tête de l'émotion s'ajoutent
      MC.amp += ((MC.rw > 0.05 ? 0.8 : API.speaking ? 0.5 : 0.3) - MC.amp) * (1 - Math.exp(-dt * 2));   // capture adoucie : attente 30 %, parole 50 % (v31 : le déhanché penchait trop)
      if (MC.debout && rig.tpose.Hips) rig.bones.Hips.quaternion.copy(rig.tpose.Hips);   // le bassin n'a pas de réglage procédural debout : sans remise au repos, le mélange convergeait vers 100 % de la pose capturée
      for (const k of MC_TRONC.slice(0, 6)) if (MP[k] && rig.bones[k]) rig.bones[k].quaternion.slerp(MP[k], MC.w * MC.amp);
      const hx = clamp(MP._h.x, -0.04, 0.04), hz = clamp(MP._h.z, -0.05, 0.05), hp_ = V3(0, 0, 0).applyMatrix4(MC.parInv), hv = V3(hx, MP._h.y, hz).applyMatrix4(MC.parInv).sub(hp_);
      rig.bones.Hips.position.copy(MC.hips0).addScaledVector(hv, MC.w * MC.amp);
      rig.turn('Head', AX.x, headS[0] * 0.5 * MC.w, true); rig.turn('Head', AX.y, headS[1] * 0.5 * MC.w, true); rig.turn('Head', AX.z, headS[2] * MC.w, true);
    } else if (rig.bones.Hips.position.distanceToSquared(MC.hips0) > 1e-12) rig.bones.Hips.position.copy(MC.hips0);
    if (MC.toux) {                                                                      // quinte de toux : mouvement relatif du haut du corps, quelle que soit la posture
      const tt = Math.max(0, t - MC.toux.t0), c = MC.clips && MC.clips.Laying_Severe_Cough;
      if (!c || tt > c.images / 30) MC.toux = null;
      else {
        const fr = Math.min(c.images - 1, Math.floor(tt * 30)), aw = Math.min(1, tt / 0.3, (c.images / 30 - tt) / 0.3), h0 = deltaQ(c, c.ix.Hips, 0, new THREE.Quaternion()), rq = gltf.scene.getWorldQuaternion(new THREE.Quaternion());
        const OS = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head'], avant = OS.map((k) => rig.bones[k].getWorldQuaternion(new THREE.Quaternion()));   // orientations avant la toux
        OS.forEach((k, n) => {
          const j = c.ix[k]; if (j === undefined) return;
          const dr = deltaQ(c, j, fr, new THREE.Quaternion()).multiply(deltaQ(c, j, 0, new THREE.Quaternion()).invert());      // relatif à la 1re image
          const dc = h0.clone().invert().multiply(dr).multiply(h0);                                                     // exprimé dans le repère du corps
          const dw = new THREE.Quaternion().slerp(dc, aw * (lie > 0.5 ? 0.32 : 0.28));   // le clip est une quinte allongée (le buste se redresse) : atténuée, surtout debout
          rig.setWorldQ(rig.bones[k], rq.clone().multiply(dw).multiply(rq.clone().invert()).multiply(avant[n]));         // orientation visée = delta complet × orientation d'origine
        });
      }
    }
    if (Math.abs(API._hp || 0) > 1e-3) { const hb = rig.bones.Head, ax = V3(1, 0, 0).transformDirection(gltf.scene.matrixWorld); rig.turn('Neck', ax, API._hp * 0.45, true); rig.root.updateMatrixWorld(true); rig.turn('Head', ax, API._hp * 0.55, true); }   // tête basculée (prélèvement nasal)
    if (t > nextSacc) { sacc = [(Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.08]; nextSacc = t + 1.5 + Math.random() * 2.5; }
    for (const e of ['LeftEye', 'RightEye']) { const vg = (API.verge ?? (API.corps ? 0.1 : 0)) * (e === 'LeftEye' ? 1 : -1);   /* patient homme : yeux du modèle convergents (il louchait) → axes redressés */
      rig.turn(e, AX.y, vg + sacc[0] + clamp(regS[0] - headS[1] * 0.75, -0.5, 0.5)); rig.turn(e, AX.x, sacc[1] + clamp(regS[1] - headS[0] * 0.75, -0.4, 0.4), true);   /* le regard reste sur le pharmacien quand la tête s'incline, sauf émotion qui le détourne */ }
    const SG = API.stage; seat += ((SG.seat || 0) - seat) * (1 - Math.exp(-dt * 4)); lie += ((SG.lie || 0) - lie) * (1 - Math.exp(-dt * 3));
    const enF = API.base === 'fauteuil' && fauteuil; if (fauteuil) fauteuil.visible = !!enF && seat > 0.5;
    gltf.scene.position.y = -(enF ? fdrop : SG.drop ?? 0.43) * seat + (SG.bedY ?? 0.15) * lie; API._lift = (API._lift || 0) + ((SG.lift || 0) - (API._lift || 0)) * (1 - Math.exp(-dt * 4)); gltf.scene.position.y += API._lift; gltf.scene.rotation.x = -Math.PI / 2 * lie;   /* lift : monté sur le pèse-personne */            // posture assise ; allongé sur le dos (réanimation)            // posture assise
    jb += ((SG.jambes || 0) - jb) * (1 - Math.exp(-dt * 5));   /* malaise : jambes surélevées, patient allongé */
    for (const s of ['Left', 'Right']) { rig.turn(s + 'UpLeg', AX.x, -1.45 * seat - jb * lie); rig.turn(s + 'Leg', AX.x, (SG.knee ?? 1.5) * seat + 0.08 * jb * lie); rig.turn(s + 'Foot', AX.x, (SG.ankle || 0) * seat); }
    if (SG.jointes) { gltf.scene.updateMatrixWorld(true); const av = V3(0, 0, 1).transformDirection(gltf.scene.matrixWorld), ec = (rig.bones.LeftFoot.getWorldPosition(V3(0, 0, 0)).distanceTo(rig.bones.RightFoot.getWorldPosition(V3(0, 0, 0))) / 2 - SG.jointes) / (D.hipsY * 0.9); if (Math.abs(ec) > 0.004) for (const s of ['Left', 'Right']) rig.turn(s + 'UpLeg', av, (rig.out[s] > 0 ? -1 : 1) * ec, true); }   // pieds rapprochés (pèse-personne)
    const pas = marche > 0.01 && ARR ? ARR.ph : null;
    if (MP) for (const k of MC_TRONC.slice(6)) if (MP[k] && rig.bones[k]) { if (MC.debout && rig.tpose[k]) rig.bones[k].quaternion.copy(rig.tpose[k]); rig.bones[k].quaternion.slerp(MP[k], MC.w * Math.min(1, MC.amp + 0.1)); }   // jambes capturées (debout seulement), même amplitude que le bassin
    if (pas !== null) {                                                                // marche (arrivée) : hanche, genou et cheville de chaque jambe, en opposition ; le corps monte et descend à chaque pas
      gltf.scene.updateMatrixWorld(true); const lat = V3(1, 0, 0).transformDirection(gltf.scene.matrixWorld);
      for (const [s, d] of [['Left', 0], ['Right', Math.PI]]) {
        const f = pas + d, sw = Math.sin(f);
        rig.turn(s + 'UpLeg', lat, -0.42 * sw * marche, true); rig.root.updateMatrixWorld(true);
        rig.turn(s + 'Leg', lat, (0.08 + 0.72 * Math.max(0, Math.sin(f + 0.5))) * marche, true); rig.root.updateMatrixWorld(true);
        rig.turn(s + 'Foot', lat, -0.18 * Math.max(0, -Math.sin(f + 0.3)) * marche, true);
      }
      gltf.scene.position.y -= 0.018 * marche * (0.5 - 0.5 * Math.cos(2 * pas));
    }
    if (table) { const hy = rig.bones.Hips ? gltf.scene.worldToLocal(rig.bones.Hips.getWorldPosition(V3(0, 0, 0))).y : 0, debout = !!(MP && MC.debout && MC.w > 0.3) || hy > D.hipsY + 0.2;   /* bassin à hauteur debout : pas de table ni de tabouret */ table.visible = !!SG.table && seat > 0.5 && !debout; stool.visible = seat > 0.5 && !enF && !debout; }   /* animation capturée debout : la table et le tabouret de la prise de tension lui traversaient le buste et la taille */
    if (SG.cam) {                                                                        // caméra de la scène, avec transition douce
      if (!camInit) { camPos.copy(camera.position); camLook.copy(look); camInit = true; }
      const kc = 1 - Math.exp(-dt * 3); camPos.lerp(SG.cam.pos, kc); camLook.lerp(SG.cam.look, kc); camera.position.copy(camPos); camera.lookAt(camLook);
    }
    if (touchState && touchState.until === null && (API.speaking || t - touchState.t0 > 3)) touchState.until = t + touchState.dur;   // montre l'endroit quand la voix part
    if (touchState && touchState.until !== null && t > touchState.until) touchState = null;          // bras et mains
    rig.root.updateMatrixWorld(true); _sInv.copy(gltf.scene.matrixWorld).invert();
    _mH.copy(_sInv).multiply(rig.bones.Hips.matrixWorld).multiply(MC.M0i.Hips); _mS.copy(_sInv).multiply(rig.bones.Spine2.matrixWorld).multiply(MC.M0i.Spine2);
    _mH.decompose(_p1, _qH, _p2); _mS.decompose(_p1, _qS, _p2);
    const G = GESTURES[gn] || GESTURES.repos, tch = touchState && touchState.until !== null && TOUCH[touchState.part] ? touchState : null, th = tch ? TOUCH[tch.part](D, tch.side, rig.out[tch.side], rig).hand : null;
    for (const s of th === 'Left' ? ['Right', 'Left'] : ['Left', 'Right']) {             // la main qui touche est placée en dernier (elle peut viser l'autre bras)
      const raw = SG.arms && SG.arms(D, s, rig.out[s]) ? SG.arms(D, s, rig.out[s]) : s === th ? { ...TOUCH[tch.part](D, tch.side, rig.out[tch.side], rig) } : G(D, s, rig.out[s]), spec = resolveSpec(raw);
      if (MP && !SG.arms && !(s === th && (tch.part === 'bras' || raw.os))) suivreCorps(spec, D);   // 'bras' vise déjà l'os animé
      if (!spec.fing) { spec.fing = V3(0, -1, 0); spec.palm = V3(-rig.out[s], 0, 0); }
      if (!st[s]) st[s] = { w: spec.w.clone(), pole: spec.pole.clone(), fing: spec.fing.clone(), palm: spec.palm.clone(), curl: spec.curl || 0, thumb: spec.thumb || 0, shrug: spec.shrug || 0, suit: spec.suit || 0 };
      const q = st[s], kk = s === th ? 1 - Math.exp(-dt * 7) : k; q.w.lerp(spec.w, kk); q.pole.lerp(spec.pole, kk); q.fing.lerp(spec.fing, kk).normalize(); q.palm.lerp(spec.palm, kk).normalize();
      for (const key of ['curl', 'thumb', 'shrug', 'suit']) q[key] = (q[key] || 0) + ((spec[key] || 0) - (q[key] || 0)) * kk;
      const beat = API.speaking && s === 'Right' && gn === 'explique' && s !== th ? Math.sin(t * 4) : 0, w = q.w.clone(); w.y += beat * 0.03; w.z += beat * 0.015;
      if (pas !== null) { const bal = Math.sin(pas + (s === 'Left' ? 0 : Math.PI)) * marche; w.z -= 0.13 * bal; w.y += 0.025 * Math.abs(bal); }   // bras opposé à la jambe
      q.plat = !!spec.plat; rig.souple = !!raw.c; rig.reach(s, w, q.pole, q.shrug, q.fing, q.palm, q.suit, q.plat);
      {   /* le coude ne rentre pas dans le tronc : on l'écarte (vers l'extérieur et l'avant). La pénétration est mesurée sur la solution SANS correction
             (pas de rebouclage) et la correction est lissée dans le temps : avant (v43), elle s'activait une image sur deux et le coude scintillait. */
        rig.root.updateMatrixWorld(true); const el = rig.local(s + 'ForeArm'); let cible = 0, dir = null, r = 2;
        if (el.y > D.hipsY - 0.12 && el.y < D.shoulderY + 0.02 && D.hx(el.y) > 0.05) {
          const rx = D.hx(el.y) + 0.04, zf = D.zf(el.y) + 0.04, zb = D.zb(el.y) - 0.02, zc = (zf + zb) / 2, rz = Math.max((zf - zb) / 2, 0.06), u = el.x / rx, v = (el.z - zc) / rz; r = Math.hypot(u, v);
          if (r < 1.2) { cible = Math.min(1, (1.2 - r) / 0.35); dir = V3(u / rx, 0, Math.max(v, 0.2) / rz).normalize(); }
        }
        const ka = 1 - Math.exp(-dt * 9); q.ecart = (q.ecart || 0) + (cible - (q.ecart || 0)) * ka;
        if (dir) q.dirE = q.dirE ? q.dirE.lerp(dir, ka).normalize() : dir.clone();
        if (q.ecart > 0.002 && q.dirE) { const pole2 = q.pole.clone().normalize().addScaledVector(q.dirE, (1.5 + 3 * Math.max(0, 1 - r)) * q.ecart).normalize(); rig.reach(s, w, pole2, q.shrug, q.fing, q.palm, q.suit, q.plat); }
      } rig.curl(s, q.curl, q.thumb);
      if (q.plat) {                                                                      // main posée à plat : les doigts ne s'enfoncent pas dans la table (le repos des doigts du modèle les fait plonger)
        rig.root.updateMatrixWorld(true); const Hb = rig.bones[s + 'Hand'], hw = Hb.getWorldPosition(V3(0, 0, 0)), up = V3(0, 1, 0).transformDirection(rig.root.matrixWorld), sol = rig.root.localToWorld(w.clone()).dot(up) - 0.03;
        let pire = 0, lev = 0.1; const test = (p) => { const h = p.dot(up) - (sol + 0.008); if (h < pire) { pire = h; lev = Math.max(0.04, p.clone().sub(hw).sub(up.clone().multiplyScalar(p.clone().sub(hw).dot(up))).length()); } };
        for (const { chain } of rig.fingers[s]) { const P = chain.map(({ b }) => b.getWorldPosition(V3(0, 0, 0))); P.slice(1).forEach(test); if (P.length > 1) test(P[P.length - 1].clone().lerp(P[P.length - 2], -0.85)); }   // articulations et bout du doigt (prolongé)
        if (pire < -0.001) { const fd = rig.bones[s + 'HandMiddle1'] ? rig.bones[s + 'HandMiddle1'].getWorldPosition(V3(0, 0, 0)).sub(hw) : V3(0, 0, 1); const axe = fd.cross(up).normalize();
          if (axe.lengthSq() > 0.5) rig.setWorldQ(Hb, new THREE.Quaternion().setFromAxisAngle(axe, Math.asin(Math.min(0.6, -pire / lev))).multiply(Hb.getWorldQuaternion(new THREE.Quaternion()))); }
        for (const { chain } of rig.thumbs[s] || []) {                                  // pouce : relevé à part s'il touche la table
          const b0 = chain[0].b, base = b0.getWorldPosition(V3(0, 0, 0)), P = chain.map(({ b }) => b.getWorldPosition(V3(0, 0, 0))); if (P.length < 2) continue;
          const tip = P[P.length - 1].clone().lerp(P[P.length - 2], -0.85), h = Math.min(...P.slice(1).map((p) => p.dot(up)), tip.dot(up)) - (sol + 0.008);
          if (h < -0.001) { const d = tip.clone().sub(base), lv = Math.max(0.03, d.clone().sub(up.clone().multiplyScalar(d.dot(up))).length()), ax2 = d.cross(up).normalize();
            if (ax2.lengthSq() > 0.5) rig.setWorldQ(b0, new THREE.Quaternion().setFromAxisAngle(ax2, Math.asin(Math.min(0.7, -h / lv))).multiply(b0.getWorldQuaternion(new THREE.Quaternion()))); }
        }
      }
      if (MP) {                                                                          // bras libre (attente, parole, réaction) : il suit la capture
        const libre = !SG.arms && s !== th && ((gn === 'explique' && API.speaking) || MC.rw > 0.3 || (BREF[gn] && REACTION[API.emotion]));
        MC.bras[s] += ((libre ? (MC.rw > 0.3 ? 1 : 0.6) : 0) - MC.bras[s]) * (1 - Math.exp(-dt * 4));   /* parole : gestes des clips Talking réduits (bras moins écartés au comptoir) */ const bw_ = MC.bras[s] * MC.w;
        if (bw_ > 0.002) for (const k of MC_OS_BRAS(s)) if (MP[k] && rig.bones[k]) rig.bones[k].quaternion.slerp(MP[k], bw_);
      } else MC.bras[s] = 0;
    }
    if (Number.isNaN(rig.bones.Spine2.quaternion.w) || Number.isNaN(rig.bones.Hips.position.y)) { for (const k in rig.bones) rig.bones[k].quaternion.copy(rig.tpose[k]); rig.bones.Hips.position.copy(MC.hips0); for (const s in st) st[s] = null; console.warn('pose invalide : remise au repos'); }   // garde-fou
    if (T && T.cuff.visible) placeCuff();
    for (const fn of API.extras) fn(t, dt);
    if (controls) controls.update(); if (API._camTest) { camera.position.copy(API._camTest.pos); camera.lookAt(API._camTest.look); }   // essais : caméra imposée
    suivreFond(); renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(boucle);
  API._boucle = boucle;   // essais : une image à la fois (horloge imposée)
  /* ---------- tenue, matériel porté, mastectomie, lésions de peau ---------- */
  renderer.localClippingEnabled = true;
  const byName = (n) => gltf.scene.getObjectByName(n);
  const MED = ['BasContention', 'CeintureLombaire', 'Corset', 'SoutienGorgeMastectomie', 'ProtheseMammaire_G', 'ProtheseMammaire_D'];
  API.femme = !!byName('SoutienGorge'); API.corps = !!byName('CorpsHaut');
  API.boucheJaw = names.includes('BoucheOuverte') && !byName('Tete') ? 1.2 : 0;   // v50 : 0,6 → 1,2 (lèvres trop peu mobiles avec la voix locale)
  gltf.scene.traverse((m) => { if (m.isMesh) for (const mt of [].concat(m.material)) if (/^Tissu_Bas/.test(mt.name)) { mt.roughness = 1; mt.metalness = 0; if ('specularIntensity' in mt) mt.specularIntensity = 0.15; } });   // bas en tricot : mat
  if (API.boucheJaw) gltf.scene.traverse((m) => { if (m.isMesh) for (const mt of [].concat(m.material)) if (mt.name === 'Bouche') mt.color.setScalar(0.82); });   // dents un peu moins blanches   // v37 : intérieur de bouche refait (cavité sombre), la parole ouvre vraiment la bouche
  if (API.corps) for (const n of ['CorpsHaut', 'Sweatshirt']) { const o = byName(n); if (o) o.traverse((m) => { if (m.isMesh) for (const mt of [].concat(m.material)) mt.side = THREE.DoubleSide; }); }   // bord coupé de l'avant-bras sous la manche : l'intérieur rend couleur peau (plus de dents sombres)   // patient homme v31 : corps complet sous les vêtements
  {                                                                      // culotte de la couleur du soutien-gorge (bleue comme le pantalon, elle passait pour un reste de pantalon)
    const mats = (n) => { const r = []; const o_ = byName(n); if (o_) o_.traverse((m) => { if (m.isMesh) r.push(m); }); return r; };
    const sg = mats('SoutienGorge')[0];
    if (sg) for (const m of mats('Culotte')) { const mt = [].concat(m.material)[0]; if (mt && !mt.map) { m.material = mt.clone(); m.material.color.copy([].concat(sg.material)[0].color); } }
  }
  API.tenue = { jambes: false, buste: false, poitrine: false }; API.porte = new Set();
  const show = (n, v) => { const o = byName(n); if (o) o.visible = v; };
  function applyTenue() {                                                // une seule source de vérité pour ce qui est visible
    const t = API.tenue, haut = t.buste || t.poitrine, eqHide = API._eqHide || [];
    for (const m of rig.meshes) m.visible = !eqHide.some((h) => m.name.toLowerCase().includes(h.toLowerCase()));
    const hide = (n) => { const o = byName(n); if (o) o.visible = false; }, unhide = (n) => { const o = byName(n); if (o) { o.visible = true; o.traverse((c) => { if (c.isMesh) c.visible = true; }); } };
    if (API.femme || API.corps) {
      if (t.jambes) { hide('Pants'); hide('Shoes'); }
      if (haut) hide('Shirt');
      if (API.femme && (t.poitrine || API.porte.has('SoutienGorgeMastectomie'))) hide('SoutienGorge');
      if (API.corps) { if (!haut) { hide('CorpsHaut'); hide('CorpsTaille'); } if (!t.jambes) hide('CorpsBas'); hide('CorpsBras'); hide('Maillot'); hide('Debardeur'); }
      if (API.femme) { const vu = (n) => { const o = byName(n); return !!o && o.visible; };   // sous-vêtements cachés sous un vêtement opaque (ils traversaient le jean / le t-shirt par endroits)
        if (vu('Pants')) hide('Culotte'); if (vu('Shirt')) hide('SoutienGorge'); }   // corps du patient : seulement la partie découverte (pas de peau qui traverse les vêtements)
    }
    if (haut) hide('Sweatshirt');                                            // patient homme : pas de peau sous le tee-shirt, seul le sweat se retire
    for (const n of MED) API.porte.has(n) ? unhide(n) : hide(n);
    if (API._lesionsTenue) API._lesionsTenue(t, API.femme);
  }
  /* patient homme : pas de peau sous le sweat ni sous le débardeur. On fabrique, une fois, des bras (depuis les manches du sweat) et un torse (depuis le débardeur),
     resserrés vers le corps et couleur peau, montrés quand le vêtement est retiré. */
  const PEAU_H = API.femme || API.corps ? null : (() => {
    const sweat = byName('Sweatshirt'), shirt = byName('Shirt'), body0 = rig.body || rig.meshes[0];
    const meshOf = (o) => { let m = null; if (o) o.traverse((c) => { if (!m && c.isSkinnedMesh) m = c; }); return m; };
    const sw = meshOf(sweat), sh = meshOf(shirt); if (!sw || !body0) return null;
    const mat = new THREE.MeshStandardMaterial({ color: 0xc28a68, roughness: 0.62 });
    const boneMesh0 = (m, n) => { const i = m.skeleton.bones.indexOf(rig.bones[n]); if (i < 0) return null; const M = m.bindMatrixInverse.clone().multiply(m.skeleton.boneInverses[i].clone().invert()); return new THREE.Vector3().setFromMatrixPosition(M); };
    /* manches du sweat : au-delà du coude, la manche suit l'avant-bras (les poids d'origine la gardaient sur le bras :
       coude très plié = manche écrasée et avant-bras nu qui sort du tronc) */
    const GET = [(a, i) => a.getX(i), (a, i) => a.getY(i), (a, i) => a.getZ(i), (a, i) => a.getW(i)];
    for (const m of [sw]) {
      const si = m.geometry.attributes.skinIndex, swt = m.geometry.attributes.skinWeight, pos = m.geometry.attributes.position, B = m.skeleton.bones;
      for (const s of ['Left', 'Right']) {
        const iA = B.indexOf(rig.bones[s + 'Arm']), iF = B.indexOf(rig.bones[s + 'ForeArm']), e = boneMesh0(m, s + 'ForeArm'), a0 = boneMesh0(m, s + 'Arm'), h = boneMesh0(m, s + 'Hand');
        if (iA < 0 || iF < 0 || !e || !a0 || !h) continue;
        const ax = h.clone().sub(a0).normalize(), te = e.clone().sub(a0).dot(ax), v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i); const d = v.clone().sub(a0), tt = d.dot(ax); if (d.clone().addScaledVector(ax, -tt).length() > 0.12) continue;   // hors de la manche
          const f = clamp((tt - te + 0.035) / 0.07, 0, 1); if (f <= 0) continue;
          let wA = 0, wF = 0; const keep = [];
          for (let k = 0; k < 4; k++) { const b = GET[k](si, i), w = GET[k](swt, i); if (b === iA) wA += w; else if (b === iF) wF += w; else if (w > 0) keep.push([b, w]); }
          const mv = wA * f; wA -= mv; wF += mv; const L = [[iA, wA], [iF, wF], ...keep].filter((x) => x[1] > 1e-4).sort((p, q) => q[1] - p[1]).slice(0, 4), S = L.reduce((p, x) => p + x[1], 0) || 1;
          const c = [0, 1, 2, 3].map((k) => L[k] || [0, 0]); si.setXYZW(i, c[0][0], c[1][0], c[2][0], c[3][0]); swt.setXYZW(i, c[0][1] / S, c[1][1] / S, c[2][1] / S, c[3][1] / S);
        }
      }
      for (const a of [si, swt]) { if (a.isInterleavedBufferAttribute) a.data.needsUpdate = true; else a.needsUpdate = true; }
    }
    const boneMesh = (m, n) => { const i = m.skeleton.bones.indexOf(rig.bones[n]); if (i < 0) return null; const M = m.bindMatrixInverse.clone().multiply(m.skeleton.boneInverses[i].clone().invert()); return new THREE.Vector3().setFromMatrixPosition(M); };
    function peau(src, garde, retrait) {                     // copie filtrée d'un vêtement : mêmes os et poids, sommets rentrés le long des normales
      const g = src.geometry, P = g.attributes.position, Nn = g.attributes.normal, idx = g.index ? g.index.array : [...Array(P.count).keys()], keep = [];
      for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (garde(a) && garde(b) && garde(c)) keep.push(a, b, c); }
      const ng = g.clone(); ng.morphAttributes = {}; const pos = ng.attributes.position;
      // sommets soudés par position (coutures), composantes connexes : on écarte les petits morceaux (bords déchiquetés)
      const key = new Map(), wid = new Int32Array(pos.count); for (let i = 0; i < pos.count; i++) { const k = Math.round(pos.getX(i) * 2000) + ',' + Math.round(pos.getY(i) * 2000) + ',' + Math.round(pos.getZ(i) * 2000); if (!key.has(k)) key.set(k, key.size); wid[i] = key.get(k); }
      const par = new Int32Array(key.size).map((_, i) => i), f = (u) => { while (par[u] !== u) u = par[u] = par[par[u]]; return u; };
      for (let t = 0; t < keep.length; t += 3) { const a = f(wid[keep[t]]), b = f(wid[keep[t + 1]]), c = f(wid[keep[t + 2]]); par[b] = a; par[f(c)] = a; }
      const nb = new Map(); for (let t = 0; t < keep.length; t += 3) { const r = f(wid[keep[t]]); nb.set(r, (nb.get(r) || 0) + 1); }
      const keep2 = []; for (let t = 0; t < keep.length; t += 3) if (nb.get(f(wid[keep[t]])) > 200) keep2.push(keep[t], keep[t + 1], keep[t + 2]);
      ng.setIndex(keep2);
      // lissage (les plis du tissu disparaissent), puis retrait vers le corps
      const W = key.size, acc = new Float32Array(W * 3), cnt = new Float32Array(W), Pw = new Float32Array(W * 3);
      for (let i = 0; i < pos.count; i++) { Pw[wid[i] * 3] = pos.getX(i); Pw[wid[i] * 3 + 1] = pos.getY(i); Pw[wid[i] * 3 + 2] = pos.getZ(i); }
      const edges = []; for (let t = 0; t < keep2.length; t += 3) for (const [u, v_] of [[0, 1], [1, 2], [2, 0]]) edges.push(wid[keep2[t + u]], wid[keep2[t + v_]]);
      const ec = new Map(); for (let e = 0; e < edges.length; e += 2) { const k = Math.min(edges[e], edges[e + 1]) * W + Math.max(edges[e], edges[e + 1]); ec.set(k, (ec.get(k) || 0) + 1); }
      const bord = new Uint8Array(W); for (const [k, n] of ec) if (n === 1) { bord[Math.floor(k / W)] = 1; bord[k % W] = 1; }   // les bords ne bougent pas (sinon le lissage les rétracte)
      for (let it = 0; it < 6; it++) { acc.fill(0); cnt.fill(0);
        for (let e = 0; e < edges.length; e += 2) { const u = edges[e], w2 = edges[e + 1]; for (let k = 0; k < 3; k++) { acc[u * 3 + k] += Pw[w2 * 3 + k]; acc[w2 * 3 + k] += Pw[u * 3 + k]; } cnt[u]++; cnt[w2]++; }
        for (let u = 0; u < W; u++) if (cnt[u] && !bord[u]) for (let k = 0; k < 3; k++) Pw[u * 3 + k] = Pw[u * 3 + k] * 0.5 + 0.5 * acc[u * 3 + k] / cnt[u]; }
      for (let i = 0; i < pos.count; i++) { const q = new THREE.Vector3(Pw[wid[i] * 3], Pw[wid[i] * 3 + 1], Pw[wid[i] * 3 + 2]), r = typeof retrait === 'function' ? retrait(i, q) : null;
        if (r && r.isVector3) q.copy(r); else if (r) q.addScaledVector(new THREE.Vector3(Nn.getX(i), Nn.getY(i), Nn.getZ(i)), -r); pos.setXYZ(i, q.x, q.y, q.z); }
      pos.needsUpdate = true; ng.computeVertexNormals();
      const m = new THREE.SkinnedMesh(ng, mat); m.position.copy(src.position); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale); m.bind(src.skeleton, src.bindMatrix); m.frustumCulled = false; m.visible = false; src.parent.add(m); return m;
    }
    const P = sw.geometry.attributes.position, v = new THREE.Vector3(), bras = [];
    const segs = ['Left', 'Right'].flatMap((s) => [[boneMesh(sw, s + 'Arm'), boneMesh(sw, s + 'ForeArm'), -0.04, 1.0], [boneMesh(sw, s + 'ForeArm'), boneMesh(sw, s + 'Hand'), 0, 0.8]]).filter((a) => a[0] && a[1]);
    const tArm = new Float32Array(P.count).fill(-9), sArm = new Int8Array(P.count).fill(-1);   // bras + avant-bras jusqu'à la peau d'origine (qui ne commence qu'au milieu de l'avant-bras)
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); segs.forEach(([S, E, t0, t1], k) => { const ax = E.clone().sub(S), L = ax.length(); ax.normalize(); const d = v.clone().sub(S), t = d.dot(ax) / L, r = d.sub(ax.clone().multiplyScalar(t * L)).length();
      if (t > t0 && t < t1 && r < 0.085 && t > tArm[i]) { tArm[i] = t; sArm[i] = k; } }); }
    const rayon = (k, t) => (k % 2 === 0 ? 0.047 - 0.006 * Math.max(0, t) : 0.042 - 0.004 * t);   // bras puis avant-bras (m)
    const brasM = peau(sw, (i) => tArm[i] > -9, (i, q) => {          // le manche devient un membre : rayon ramené à celui d'un bras, la forme de section est gardée
      const k = sArm[i]; if (k < 0) return 0.011; const [S, E] = segs[k], ax = E.clone().sub(S), L = ax.length(); ax.normalize();
      const d = q.clone().sub(S), t = d.dot(ax) / L, c = S.clone().addScaledVector(ax, t * L), rv = q.clone().sub(c), r = rv.length(), rt = rayon(k, t);
      if (t < 0.05 && k % 2 === 0) return 0.011;                  // épaule : simple retrait
      return r > rt ? c.add(rv.multiplyScalar(rt / r)) : q.clone().addScaledVector(rv.normalize(), -0.002);
    });
    const torseM = sh ? peau(sh, () => true, () => 0.002) : null;
    return { bras: brasM, torse: torseM };
  })();
  API._peauHomme = PEAU_H;
  /* patiente : haut sans manches (manches relevées jusqu'à l'épaule) pour les gestes sur le deltoïde ou le bras */
  let mancheM = null;
  function sansManches() {
    if (mancheM !== null) return mancheM; mancheM = false;
    const o = byName('Shirt'); let src = null; if (o) o.traverse((c) => { if (!src && c.isSkinnedMesh) src = c; }); if (!src) return false;
    const bm = (n) => { const i = src.skeleton.bones.indexOf(rig.bones[n]); if (i < 0) return null; return new THREE.Vector3().setFromMatrixPosition(src.bindMatrixInverse.clone().multiply(src.skeleton.boneInverses[i].clone().invert())); };
    const ax = ['Left', 'Right'].map((s) => [bm(s + 'Arm'), bm(s + 'ForeArm')]).filter((a) => a[0] && a[1]);
    const g = src.geometry, P = g.attributes.position, idx = g.index.array, v = new THREE.Vector3(), keep = [];
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, osBras = new Set(['Left', 'Right'].flatMap((c) => ['Arm', 'ForeArm', 'Hand'].map((n) => src.skeleton.bones.indexOf(rig.bones[c + n]))).filter((i) => i >= 0));
    const poidsBras = (i) => { let w = 0; for (let k = 0; k < 4; k++) if (osBras.has(SI.getComponent(i, k))) w += SW.getComponent(i, k); return w; };   // la manche suit le bras ; le flanc (sous l'aisselle) suit le tronc et reste
    const surBras = (i) => { if (poidsBras(i) < 0.5) return false; v.fromBufferAttribute(P, i); return ax.some(([S, E]) => { const d = E.clone().sub(S), L = d.length(); d.normalize(); return v.clone().sub(S).dot(d) / L > 0.04; }); };
    for (let t = 0; t < idx.length; t += 3) if (!(surBras(idx[t]) || surBras(idx[t + 1]) || surBras(idx[t + 2]))) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    const ng = g.clone(); ng.setIndex(keep);
    /* emmanchures nettes : en plus des triangles retirés, deux plans de coupe liés au tronc (épaule, axe des épaules incliné vers le haut)
       coupent ce qui dépasse — plus de bords en dents de scie ni de lambeaux de manche sous l'aisselle quand le bras est baissé */
    const mats = [].concat(src.material).map((m) => { const c = m.clone(); c.clippingPlanes = [new THREE.Plane(), new THREE.Plane()]; c.clipShadows = true; return c; });
    mancheM = new THREE.SkinnedMesh(ng, Array.isArray(src.material) ? mats : mats[0]); mancheM.position.copy(src.position); mancheM.quaternion.copy(src.quaternion); mancheM.scale.copy(src.scale);
    mancheM.bind(src.skeleton, src.bindMatrix); mancheM.frustumCulled = false; mancheM.visible = false; mancheM.name = 'ShirtSansManches'; src.parent.add(mancheM);
    const pw = (n) => rig.bones[n] ? rig.bones[n].getWorldPosition(new THREE.Vector3()) : null;
    API.extras.push(() => { if (!mancheM.visible) return; const L = pw('LeftArm'), R = pw('RightArm'), S2 = pw('Spine2'), N = pw('Neck'); if (!L || !R || !S2 || !N) return;
      const X = L.clone().sub(R).normalize(), U = N.clone().sub(S2).normalize(), ec = L.distanceTo(R) * 0.06;
      [[L, X], [R, X.clone().negate()]].forEach(([A, x], k) => { const n = x.clone().addScaledVector(U, 0.3).normalize(), P0 = A.clone().addScaledVector(x, -ec);
        for (const m of mats) m.clippingPlanes[k].set(n.clone().negate(), n.dot(P0)); }); });
    if (src.morphTargetInfluences) { mancheM.morphTargetInfluences = src.morphTargetInfluences; mancheM.morphTargetDictionary = src.morphTargetDictionary; }
    return mancheM;
  }
  /* patient homme (corps du scan) : bras nus quand le sweat est retiré (vaccin, perfusion…). Le débardeur couvre le tronc ; on ne montre
     de CorpsHaut que les triangles portés par les os du bras et de l'épaule (sinon la peau du tronc traverserait le débardeur). */
  let brasH = null;
  function corpsBras() {
    if (brasH !== null) return brasH; brasH = false;
    const cuit = byName('CorpsBras'); if (cuit) return (brasH = cuit);   // précalculé (mh/homme/bras.py), même peau que le buste (torse.py)   // précalculé dans le modèle (mh/homme/bras.py : peau non couverte par le débardeur)
    const o = byName('CorpsHaut'); let src = null; if (o) o.traverse((c) => { if (!src && c.isSkinnedMesh) src = c; }); if (!src) return false;
    const g = src.geometry, idx = g.index.array, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, keep = [];
    const os = (L) => new Set(['Left', 'Right'].flatMap((c) => L.map((n) => src.skeleton.bones.indexOf(rig.bones[c + n]))).filter((i) => i >= 0));
    const OB = os(['Arm', 'ForeArm', 'Hand']), OE = os(['Shoulder']);
    const w = (i, S) => { let t = 0; for (let k = 0; k < 4; k++) if (S.has(SI.getComponent(i, k))) t += SW.getComponent(i, k); return t; };
    const bras = (i) => w(i, OB) > 0.5 || (w(i, OB) + w(i, OE) > 0.75 && w(i, OB) > 0.15);
    for (let t = 0; t < idx.length; t += 3) if (bras(idx[t]) && bras(idx[t + 1]) && bras(idx[t + 2])) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    const ng = g.clone(); ng.setIndex(keep);
    brasH = new THREE.SkinnedMesh(ng, src.material); brasH.position.copy(src.position); brasH.quaternion.copy(src.quaternion); brasH.scale.copy(src.scale);
    brasH.bind(src.skeleton, src.bindMatrix); brasH.frustumCulled = false; brasH.visible = false; brasH.name = 'CorpsBras'; src.parent.add(brasH);
    return brasH;
  }
  API.manches = false;                                                   // true : la patiente relève ses manches (vaccin, perfusion…)
  const applyTenue0 = applyTenue;
  /* patient homme jambes découvertes : boxer tiré du haut du pantalon (bassin et haut des cuisses : couvre comme le pantalon), le corps du scan étant nu dessous */
  /* patient homme, maillot (bras nus) : ourlet ramené sur une ligne (sommets sous la ligne remontés le long de l'axe du corps ; il est caché dans le pantalon).
     Le bord haut du pantalon reste dentelé : essais refusés (coupe au shader → maillot moulant l'aine visible ; bord redescendu → pubis ; bord remonté → poches étirées) */
  if (API.corps) for (const [nom, haut, q] of [['Maillot', false, 0.85]]) { const ma = byName(nom); let m = null; if (ma) ma.traverse((c) => { if (!m && c.isSkinnedMesh) m = c; });
    if (m) { const bind = (n) => { const i = m.skeleton.bones.indexOf(rig.bones[n]); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m.bindMatrixInverse.clone().multiply(m.skeleton.boneInverses[i].clone().invert())); };
      const h = bind('Hips'), kl = bind('LeftLeg'), kr = bind('RightLeg');
      if (h && kl && kr) { const k = kl.clone().lerp(kr, 0.5), u = h.clone().sub(k), L = u.length(); u.normalize();
        const g = m.geometry, P = g.attributes.position, idx = g.index ? g.index.array : [...Array(P.count).keys()], v = new THREE.Vector3(), sv = new Float32Array(P.count);
        for (let i = 0; i < P.count; i++) sv[i] = v.fromBufferAttribute(P, i).sub(k).dot(u) / L;
        const cle = (i) => `${Math.round(P.getX(i) * 4000)},${Math.round(P.getY(i) * 4000)},${Math.round(P.getZ(i) * 4000)}`, ar = new Map();
        for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a1 = idx[t + e], b1 = idx[t + (e + 1) % 3], ka = cle(a1), kb = cle(b1), c = ka < kb ? ka + '|' + kb : kb + '|' + ka; const o = ar.get(c); if (o) o.n++; else ar.set(c, { n: 1, a: a1, b: b1 }); }
        const bas = []; for (const o of ar.values()) if (o.n === 1) for (const i of [o.a, o.b]) if (haut ? sv[i] > 0.85 : sv[i] < 1.05) bas.push(sv[i]);
        if (bas.length > 10) { bas.sort((x, y) => x - y); const ligne = bas[Math.floor(bas.length * q)];
          for (let i = 0; i < P.count; i++) if (haut ? sv[i] > ligne : sv[i] < ligne) { v.fromBufferAttribute(P, i).addScaledVector(u, (ligne - sv[i]) * L); P.setXYZ(i, v.x, v.y, v.z); }
          P.needsUpdate = true; g.computeBoundingSphere(); } } } }
  let DEB_H;   /* patient homme bras nus : débardeur tiré de CorpsHaut/CorpsTaille, peau de la tête retirée dessous ; fente de la nuque recousue */
  function debH() { if (DEB_H !== undefined) return DEB_H; DEB_H = null; const sk = (n) => { const o = byName(n); let m = null; if (o) o.traverse((c) => { if (!m && c.isSkinnedMesh) m = c; }); return m; };
    const src = [sk('CorpsHaut'), sk('CorpsTaille')]; if (!src[0] || !src[1]) return null; const d = debardeur(THREE, src, { masques: [sk('Body')].filter(Boolean) }); return (DEB_H = d.length ? d : null); }
  if (API.corps && !API.femme && !byName('Debardeur')) { const o = byName('Body'); let m = null; if (o) o.traverse((c) => { if (!m && c.isSkinnedMesh) m = c; }); comblerNuque(THREE, m); }
  let BOXER;
  function boxer() {                                         // deux morceaux : haut du pantalon coupé à mi-cuisse + slip tiré de la peau du bassin (comble l'échancrure basse du pantalon)
    if (BOXER !== undefined) return BOXER; BOXER = null;
    const mat = new THREE.MeshStandardMaterial({ color: 0x2d3646, roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), parts = [];
    const part = (nom, bas, haut, gonfle) => {
      const o = byName(nom); let m = null; if (o) o.traverse((c) => { if (!m && c.isSkinnedMesh) m = c; }); if (!m) return;
      const bind = (n) => { const i = m.skeleton.bones.indexOf(rig.bones[n]); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m.bindMatrixInverse.clone().multiply(m.skeleton.boneInverses[i].clone().invert())); };
      const h = bind('Hips'), kl = bind('LeftLeg'), kr = bind('RightLeg'); if (!h || !kl || !kr) return;
      const k = kl.clone().lerp(kr, 0.5), u = h.clone().sub(k), L = u.length(); u.normalize();
      const g0 = m.geometry, P = g0.attributes.position, N = g0.attributes.normal, idx = g0.index ? g0.index.array : [...Array(P.count).keys()], v = new THREE.Vector3();
      const s = new Float32Array(P.count); for (let i = 0; i < P.count; i++) s[i] = v.fromBufferAttribute(P, i).sub(k).dot(u) / L;
      const dans = (i) => s[i] > bas && s[i] < haut, keep = []; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (dans(a) || dans(b) || dans(c)) keep.push(a, b, c); }
      if (!keep.length) return;
      const g = g0.clone(); g.morphAttributes = {}; g.setIndex(keep); const pos = g.attributes.position;
      for (const i of new Set(keep)) { const d = s[i] > haut ? haut - s[i] : s[i] < bas ? bas - s[i] : 0; if (d) { v.fromBufferAttribute(pos, i).addScaledVector(u, d * L); pos.setXYZ(i, v.x, v.y, v.z); } }   // bords droits : sommets ramenés sur la ligne de coupe
      if (N && gonfle) for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + N.getX(i) * gonfle, pos.getY(i) + N.getY(i) * gonfle, pos.getZ(i) + N.getZ(i) * gonfle);
      const bx = new THREE.SkinnedMesh(g, mat); bx.frustumCulled = false; bx.position.copy(m.position); bx.quaternion.copy(m.quaternion); bx.scale.copy(m.scale);
      bx.name = 'Boxer_' + nom; bx.visible = false; m.parent.add(bx); bx.bind(m.skeleton, m.bindMatrix); parts.push(bx);
    };
    part('Pants', 0.52, 0.93, 0.004); part('CorpsBas', 0.7, 0.895, 0.009);
    if (!parts.length) return null;
    return (BOXER = { parts, set visible(v) { for (const c of parts) c.visible = v; } });
  }
  function applyTenueH() {
    applyTenue0(); { const pa = byName('Pants'), sh = byName('Shirt'), v = !!(pa && pa.visible && sh && sh.visible); gltf.scene.traverse((q) => { if (/^Ceinture_/.test(q.name)) q.visible = v; if (/^Taille_/.test(q.name)) q.visible = false; }); }   // doublure de la ceinture (vetements.js)
    if (API.corps) { const bx = boxer(), cb = byName('CorpsBas'), pa = byName('Pants'), ct = byName('CorpsTaille'); if (bx) { const jambes = !!cb && cb.visible && !(pa && pa.visible), torse = !!ct && ct.visible;   /* torse nu : le haut du slip dépasse du pantalon (taille basse, pubis sinon visible) */
      for (const q of bx.parts) q.visible = jambes || (torse && q.name === 'Boxer_CorpsBas'); } }
    if (API.corps) {   /* sweat retiré (vaccin, perfusion…) : peau du buste entière (CorpsHaut + CorpsTaille) sous un débardeur ajusté au corps du scan
                          (mh/homme/debardeur.py) ; l'ancien débardeur, trop étroit pour ce corps, est caché. Ancien modèle : CorpsBras + Maillot. */
      const o = byName('Sweatshirt'), ch = byName('CorpsHaut'), deb = byName('Debardeur'); let sw = !!o && o.visible; if (o) o.traverse((c) => { if (c.isMesh && !c.visible) sw = false; });
      const buste = !!(ch && ch.visible), nu = !sw && !buste;
      if (deb) { const shirt = byName('Shirt'), ct = byName('CorpsTaille');
        if (nu && shirt && shirt.visible) { deb.visible = true; shirt.visible = false; ch.visible = true; if (ct) ct.visible = true; } }
      else { const shirt = byName('Shirt'), D = debH(), ct = byName('CorpsTaille');
        if (D) { const porte = nu && !!shirt && shirt.visible; D.porter(porte); if (porte) { shirt.visible = false; ch.visible = true; if (ct) ct.visible = true; } }   /* débardeur tiré de la peau (jeux/debardeur.js) au lieu de CorpsBras + Maillot */
        else { const m = nu ? corpsBras() : brasH; if (m) m.visible = nu; const ma = byName('Maillot'); if (ma && nu && shirt && shirt.visible) { ma.visible = true; shirt.visible = false; } } }
      { const bx = boxer(), pa = byName('Pants'); if (bx && nu && pa && pa.visible) for (const q of bx.parts) if (q.name === 'Boxer_CorpsBas') { q.visible = true; if (!q.userData.m0) { q.userData.m0 = q.material; q.userData.mp = q.material.clone(); q.userData.mp.color.set(0x2a2a2c); } q.material = q.userData.mp; } if (bx && !(nu && pa && pa.visible)) for (const q of bx.parts) if (q.userData.m0) q.material = q.userData.m0; }   // débardeur : ceinture nette, de la couleur du pantalon, devant son bord dentelé
      const pg = byName('Poignet'); if (pg) pg.visible = !(nu || buste); }
    if (!PEAU_H) return;
    const vis = (n) => { const o = byName(n); let v = !!o; if (o) { v = o.visible; o.traverse((c) => { if (c.isMesh && !c.visible) v = false; }); } return v; };
    PEAU_H.bras.visible = !vis('Sweatshirt'); if (PEAU_H.torse) PEAU_H.torse.visible = !vis('Shirt');
  }
  /* MetaHumans (Amanda, Crowd84) : la culotte du modèle (931 sommets) est froissée et percée à l'entrejambe. Remplacée par une culotte tirée de la peau du corps
     (même découpe : taille sous le nombril, échancrure des cuisses montant vers les hanches), bords droits, 2,5 mm au-dessus de la peau, matériau de la culotte d'origine */
  let SLIP;
  function slipF() {
    if (SLIP !== undefined) return SLIP; SLIP = null;
    if (!byName('Tete')) return null;                        // v5 : sa culotte est correcte
    const cu = byName('Culotte'), bo = byName('Body'); let m = null, mc = null;
    if (bo) bo.traverse((c) => { if (!m && c.isSkinnedMesh) m = c; }); if (cu) cu.traverse((c) => { if (!mc && c.isMesh) mc = c; }); if (!m || !mc) return null;
    const bind = (n) => { const i = m.skeleton.bones.indexOf(rig.bones[n]); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m.bindMatrixInverse.clone().multiply(m.skeleton.boneInverses[i].clone().invert())); };
    const h = bind('Hips'), kl = bind('LeftLeg'), kr = bind('RightLeg'), ul = bind('LeftUpLeg'), ur = bind('RightUpLeg'); if (!h || !kl || !kr || !ul || !ur) return null;
    const k = kl.clone().lerp(kr, 0.5), u = h.clone().sub(k), L = u.length(); u.normalize();
    const lat = ul.clone().sub(ur); lat.addScaledVector(u, -lat.dot(u)); const w = lat.length() / 2; lat.normalize();
    const g0 = m.geometry, P = g0.attributes.position, N = g0.attributes.normal, idx = g0.index ? g0.index.array : [...Array(P.count).keys()], v = new THREE.Vector3();
    const s = new Float32Array(P.count), x = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(k); s[i] = v.dot(u) / L; x[i] = Math.abs(v.clone().sub(h.clone().sub(k)).dot(lat)) / w; }
    const haut = 0.98, bas = (i) => 0.72 + 0.21 * Math.min(1, x[i] / 1.9) ** 2;   // échancrure : 0,72 à l'entrejambe, 0,93 sur la hanche
    const dans = (i) => s[i] <= haut && s[i] >= bas(i), keep = [];
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (dans(a) || dans(b) || dans(c)) keep.push(a, b, c); }
    if (!keep.length) return null;
    const g = g0.clone(); g.morphAttributes = {}; g.setIndex(keep); const pos = g.attributes.position;
    for (const i of new Set(keep)) { const d = s[i] > haut ? haut - s[i] : s[i] < bas(i) ? bas(i) - s[i] : 0; v.fromBufferAttribute(pos, i).addScaledVector(u, d * L);
      if (N) v.addScaledVector(new THREE.Vector3().fromBufferAttribute(N, i), 0.0025); pos.setXYZ(i, v.x, v.y, v.z); }
    { /* le tissu enjambe les creux (pli de l'entrejambe) : lissage qui ne fait que sortir, jamais rentrer dans la peau ; voisins par position (coutures d'UV) */
      const cle = new Map(), id = new Int32Array(pos.count); for (const i of new Set(keep)) { const c = `${Math.round(pos.getX(i) * 4000)},${Math.round(pos.getY(i) * 4000)},${Math.round(pos.getZ(i) * 4000)}`; if (!cle.has(c)) cle.set(c, cle.size); id[i] = cle.get(c); }
      const n = cle.size, voisins = Array.from({ length: n }, () => new Set()), P3 = new Float32Array(n * 3), Nn = new Float32Array(n * 3), bord = new Uint8Array(n);
      for (let t = 0; t < keep.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[keep[t + e]], b = id[keep[t + (e + 1) % 3]]; voisins[a].add(b); voisins[b].add(a); }
      for (const i of new Set(keep)) { const j = id[i]; P3[j * 3] = pos.getX(i); P3[j * 3 + 1] = pos.getY(i); P3[j * 3 + 2] = pos.getZ(i); if (N) { Nn[j * 3] = N.getX(i); Nn[j * 3 + 1] = N.getY(i); Nn[j * 3 + 2] = N.getZ(i); } if (!dans(i)) bord[j] = 1; }
      for (let it = 0; it < 12; it++) { const Q = P3.slice(); for (let j = 0; j < n; j++) { if (bord[j] || !voisins[j].size) continue; let mx = 0, my = 0, mz = 0; for (const q of voisins[j]) { mx += Q[q * 3]; my += Q[q * 3 + 1]; mz += Q[q * 3 + 2]; } const c = voisins[j].size;
        const dx = mx / c - Q[j * 3], dy = my / c - Q[j * 3 + 1], dz = mz / c - Q[j * 3 + 2]; if (dx * Nn[j * 3] + dy * Nn[j * 3 + 1] + dz * Nn[j * 3 + 2] > 0) { P3[j * 3] += dx * 0.6; P3[j * 3 + 1] += dy * 0.6; P3[j * 3 + 2] += dz * 0.6; } } }
      for (const i of new Set(keep)) { const j = id[i]; pos.setXYZ(i, P3[j * 3], P3[j * 3 + 1], P3[j * 3 + 2]); } }
    g.computeVertexNormals();
    const mat = (Array.isArray(mc.material) ? mc.material[0] : mc.material).clone(); mat.side = THREE.DoubleSide;
    const sl = new THREE.SkinnedMesh(g, mat); sl.name = 'CulotteNette'; sl.frustumCulled = false; sl.position.copy(m.position); sl.quaternion.copy(m.quaternion); sl.scale.copy(m.scale);
    m.parent.add(sl); sl.bind(m.skeleton, m.bindMatrix); sl.visible = false;
    return (SLIP = sl);
  }
  function applyTenueF() {
    applyTenue0(); if (!API.femme) return;
    { const sl = slipF(), c = byName('Culotte'); if (sl) { let v = !!c && c.visible; if (c) c.traverse((q) => { if (q.isMesh && !q.visible) v = false; }); sl.visible = v; if (c) c.visible = false; } }
    const o = byName('Shirt'), visible = !!o && o.visible && (() => { let v = true; o.traverse((c) => { if (c.isMesh && !c.visible) v = false; }); return v; })();
    const m = API.manches && visible ? sansManches() : mancheM;
    if (m) { m.visible = !!(API.manches && visible); if (m.visible) o.traverse((c) => { if (c.isMesh) c.visible = false; }); }
  }
  /* plancher de teinte du tissu (même règle que kit3d) : replis dans l'ombre du vêtement et envers visibles par les coutures ouvertes au gonflement → plus de traits noirs à l'ourlet et dans les manches */
  const teinteTissu = (m) => { let c = [m.color.r, m.color.g, m.color.b].map((x) => Math.pow(Math.max(0, x), 1 / 2.2));
    try { const im = m.map && m.map.image; if (im && im.width) { const cv = document.createElement('canvas'); cv.width = cv.height = 8; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; const s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k] / 255; c = c.map((x, k) => x * s[k] / 64); } } catch (e) { /* texture illisible */ }
    const v = (f) => `vec3(${c.map((x) => (x * f).toFixed(3)).join(', ')})`; return `if (!gl_FrontFacing) gl_FragColor.rgb = ${v(0.8)}; gl_FragColor.rgb = max(gl_FragColor.rgb, ${v(0.52)});`; };
  for (const nom of (API.femme ? (byName('Tete') ? ['Shirt', 'Pants'] : ['Shirt']) : API.corps ? ['Maillot'] : [])) {   /* MetaHumans (t-shirt) et patient homme (maillot des bras nus, le haut du pantalon le perçait) ; MetaHumans : la peau des épaules et des clavicules perçait le t-shirt (taches claires) → t-shirt gonflé de 3,5 mm dans le shader et prioritaire en profondeur (comme dans les jeux 3D) */
    const sh = byName(nom); if (sh) { sh.updateMatrixWorld(true); sh.traverse((x) => { if (!x.isMesh) return; const v5 = API.femme && !byName('Tete'), k = v5 ? 0 : 0.0035 / Math.max(1e-6, x.matrixWorld.getMaxScaleOnAxis());   /* v5 : pas de gonflement, seulement l'envers du tissu (l'intérieur du col sortait noir aux épaules) */
      for (const m of [].concat(x.material)) { if (!v5) Object.assign(m, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: nom === 'Pants' ? 0 : -1.5, polygonOffsetUnits: nom === 'Pants' ? 0 : -6 });   /* pantalon : pas de décalage de profondeur (les plis de la ceinture perçaient le t-shirt) ; double face : les coutures qui s'ouvrent au gonflement montrent l'envers du tissu */
        const tt = teinteTissu(m); m.onBeforeCompile = (sd) => { sd.vertexShader = sd.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>\n transformed += normalize(objectNormal) * ${k.toFixed(6)};`); sd.fragmentShader = sd.fragmentShader.replace('#include <dithering_fragment>', tt + '\n#include <dithering_fragment>'); };
        m.customProgramCacheKey = () => 'gonfle' + k.toFixed(6) + tt; m.needsUpdate = true; } }); } }
  API.applyTenue = API.femme ? applyTenueF : applyTenueH;
  API.applyTenue();
  API.decouvrir = (zone) => {                                            // 'jambes' | 'buste' | 'poitrine' | 'rhabille'
    if (zone === 'rhabille') { API.tenue = { jambes: false, buste: false, poitrine: false }; for (const n of [...API.porte]) if (!/Prothese|Mastectomie/.test(n)) API.porte.delete(n); }
    else if (zone in API.tenue) { API.tenue[zone] = true; if (zone === 'poitrine') API.tenue.buste = true; }
    API.applyTenue(); return API.tenue;
  };
  API.porter = (n, on = true, dur = 1.4) => {                             // matériel révélé : un bas se déroule du pied vers la cuisse, le reste apparaît en fondu
    const o = byName(n); if (!o) return false;
    if (!on) { API.porte.delete(n); API.applyTenue(); return true; }
    API.porte.add(n); API.applyTenue();
    const mats = []; o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); mats.push(m.material); } });
    const box = new THREE.Box3().setFromObject(o), y0 = box.min.y, y1 = box.max.y, up = /Bas/.test(n), plane = new THREE.Plane(V3(0, -1, 0), y0);
    for (const m of mats) { if (up) m.clippingPlanes = [plane]; else { m.transparent = true; m.opacity = 0; } }
    let t0 = null;
    const step = (t) => { if (t0 === null) t0 = t; const k = Math.min(1, (t - t0) / dur), e = k * k * (3 - 2 * k);
      for (const m of mats) { if (up) plane.constant = y0 + (y1 - y0 + 0.02) * e; else m.opacity = e; }
      if (k >= 1) { for (const m of mats) { m.clippingPlanes = null; m.transparent = false; m.opacity = 1; } API.extras.splice(API.extras.indexOf(step), 1); } };
    API.extras.push(step); return true;
  };
  function bakeForme(name) {                                            // forme appliquée en dur (positions + normales recalculées), réversible
    for (const m of rig.morphs) {
      const g = m.geometry, P = g.attributes.position, N = g.attributes.normal; if (!P || !N) continue;
      if (!g.userData.P0) { g.userData.P0 = P.array.slice(); g.userData.N0 = N.array.slice(); }
      P.array.set(g.userData.P0); N.array.set(g.userData.N0);
      const k = name && m.morphTargetDictionary[name], D = k !== undefined && k !== null && g.morphAttributes.position ? g.morphAttributes.position[k] : null;
      if (D) {
        const moved = [];
        for (let i = 0; i < P.count; i++) { const dx = D.getX(i), dy = D.getY(i), dz = D.getZ(i); if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 1e-6) { P.setXYZ(i, P.getX(i) + dx, P.getY(i) + dy, P.getZ(i) + dz); moved.push(i); } }
        if (moved.length) { const t = new THREE.BufferGeometry(); t.setAttribute('position', P); if (g.index) t.setIndex(g.index); t.computeVertexNormals(); const TN = t.attributes.normal; for (const i of moved) N.setXYZ(i, TN.getX(i), TN.getY(i), TN.getZ(i)); }
      }
      P.needsUpdate = true; N.needsUpdate = true; g.computeBoundingSphere();
    }
  }
  API.mastectomie = (cote) => { API.manual.Mastectomie_Left = 0; API.manual.Mastectomie_Right = 0; bakeForme(null); if (cote) API.peindre('cicatrice', cote === 'gauche' ? 'sein_G' : 'sein_D'); bakeForme(cote === 'gauche' ? 'Mastectomie_Left' : cote === 'droite' ? 'Mastectomie_Right' : null); };

  // peinture sur la peau : on retrouve les sommets proches d'un point du corps (pose de repos) et on peint dans la texture, à leurs coordonnées UV
  const skins = []; gltf.scene.traverse((m) => { if (m.isMesh && m.material && m.material.map && /Peau|Body|body|skin/i.test(m.material.name + m.name)) skins.push(m); });
  const canv = new Map();
  function canvasOf(mat) {
    if (canv.has(mat)) return canv.get(mat);
    const img = mat.map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const tx = new THREE.CanvasTexture(c); tx.flipY = mat.map.flipY; tx.colorSpace = mat.map.colorSpace; tx.wrapS = mat.map.wrapS; tx.wrapT = mat.map.wrapT; tx.channel = mat.map.channel;
    mat.map = tx; mat.needsUpdate = true; const r = { c, g, tx, img }; canv.set(mat, r); return r;
  }
  const restB = {}; for (const k in rig.bones) restB[k] = rig.bones[k].getWorldPosition(V3(0, 0, 0)).applyMatrix4(gltf.scene.matrixWorld.clone().invert());
  const mid = (a, b, t = 0.5) => restB[a] && restB[b] ? restB[a].clone().lerp(restB[b], t) : null;
  const ZONES = {                                                       // centre, direction de la face visible, rayon (m)
    avantbras_G: () => [mid('LeftForeArm', 'LeftHand', 0.45), V3(0, 1, 0.4), 0.07], avantbras_D: () => [mid('RightForeArm', 'RightHand', 0.45), V3(0, 1, 0.4), 0.07],
    bras_G: () => [mid('LeftArm', 'LeftForeArm'), V3(0, 0.3, 1), 0.07], bras_D: () => [mid('RightArm', 'RightForeArm'), V3(0, 0.3, 1), 0.07],
    coude_G: () => [restB.LeftForeArm, V3(0, 0, -1), 0.045], coude_D: () => [restB.RightForeArm, V3(0, 0, -1), 0.045],
    pli_coude_G: () => [restB.LeftForeArm, V3(0, 0, 1), 0.04], pli_coude_D: () => [restB.RightForeArm, V3(0, 0, 1), 0.04],
    thorax: () => [mid('Spine1', 'Spine2', 0.7), V3(0, 0, 1), 0.11, 0.09], abdomen: () => [mid('Hips', 'Spine', 0.9), V3(0, 0, 1), 0.1, 0.08],
    dos: () => [mid('Spine', 'Spine1'), V3(0, 0, -1), 0.12, 0.08], flanc_G: () => [mid('Spine', 'Spine1'), V3(1, 0, 0.3), 0.08, 0.1], flanc_D: () => [mid('Spine', 'Spine1'), V3(-1, 0, 0.3), 0.08, 0.1],
    cuisse_G: () => [mid('LeftUpLeg', 'LeftLeg'), V3(0, 0, 1), 0.09], cuisse_D: () => [mid('RightUpLeg', 'RightLeg'), V3(0, 0, 1), 0.09],
    jambe_G: () => [mid('LeftLeg', 'LeftFoot'), V3(0, 0, 1), 0.08], jambe_D: () => [mid('RightLeg', 'RightFoot'), V3(0, 0, 1), 0.08],
    genou_G: () => [restB.LeftLeg, V3(0, 0, 1), 0.05], genou_D: () => [restB.RightLeg, V3(0, 0, 1), 0.05],
    visage: () => [restB.Head && restB.Head.clone().add(V3(0, 0.07, 0.06)), V3(0, 0, 1), 0.075], cou: () => [mid('Neck', 'Head', 0.3), V3(0, 0, 1), 0.05],
    sein_G: () => [mid('Spine1', 'Spine2', 0.75).add(V3(0.075, 0, 0)), V3(0, 0, 1), 0.07, 0.1], sein_D: () => [mid('Spine1', 'Spine2', 0.75).add(V3(-0.075, 0, 0)), V3(0, 0, 1), 0.07, 0.1],
  };
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  function sample(zone) {                                               // sommets de peau de la zone, regroupés par texture
    const z = ZONES[zone] && ZONES[zone](); if (!z || !z[0]) return [];
    const [c0, dir, R, depth] = z; dir.normalize(); const c = c0.clone().add(dir.clone().multiplyScalar(depth || 0)); const out = [];
    for (const m of skins) {
      const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; if (!U) continue;
      gltf.scene.updateMatrixWorld(true); const Mm = gltf.scene.matrixWorld.clone().invert().multiply(m.matrixWorld), Nm = new THREE.Matrix3().getNormalMatrix(Mm);   // maillage quantifié : on revient au repère du modèle
      const pts = []; const p = V3(0, 0, 0), n = V3(0, 0, 0);
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(Mm); const d = p.distanceTo(c); if (d > R) continue;
        if (N) { n.fromBufferAttribute(N, i).applyMatrix3(Nm).normalize(); if (n.dot(dir) < 0.15) continue; }
        pts.push({ u: U.getX(i), v: U.getY(i), d: d / R, p: p.clone(), i });
      }
      if (pts.length > 8) out.push({ mat: m.material, pts, mesh: m });
    }
    return out;
  }
  const PEINT = {
    urticaire: (g, s, x, y) => { const r = (10 + rnd() * 26) * s; g.fillStyle = 'rgba(214,72,78,.32)'; g.beginPath(); g.ellipse(x, y, r * 1.3, r, rnd() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(250,215,205,.35)'; g.beginPath(); g.ellipse(x, y, r * 0.6, r * 0.45, rnd() * 3, 0, 7); g.fill(); },
    varicelle: (g, s, x, y) => { const r = (7 + rnd() * 6) * s; g.fillStyle = 'rgba(205,50,55,.55)'; g.beginPath(); g.arc(x, y, r * 1.6, 0, 7); g.fill(); if (rnd() < 0.6) { g.fillStyle = 'rgba(255,245,230,.85)'; g.beginPath(); g.arc(x, y, r * 0.7, 0, 7); g.fill(); } else { g.fillStyle = 'rgba(120,60,40,.8)'; g.beginPath(); g.arc(x, y, r * 0.6, 0, 7); g.fill(); } },
    zona: (g, s, x, y) => { g.fillStyle = 'rgba(205,60,60,.30)'; g.beginPath(); g.arc(x, y, 14 * s, 0, 7); g.fill(); for (let k = 0; k < 4; k++) { const a = rnd() * 7, d = rnd() * 9 * s; g.fillStyle = 'rgba(255,240,225,.9)'; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, (2 + rnd() * 2.5) * s, 0, 7); g.fill(); } },
    eczema: (g, s, x, y) => { g.fillStyle = 'rgba(190,60,60,.20)'; g.beginPath(); g.arc(x, y, (14 + rnd() * 18) * s, 0, 7); g.fill(); for (let k = 0; k < 5; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(170,45,45,.45)' : 'rgba(245,225,210,.5)'; g.fillRect(x + (rnd() - 0.5) * 24 * s, y + (rnd() - 0.5) * 24 * s, 2 * s, 2 * s); } },
    psoriasis: (g, s, x, y) => { const r = (12 + rnd() * 16) * s; g.fillStyle = 'rgba(200,62,70,.7)'; g.beginPath(); g.ellipse(x, y, r * 1.2, r, rnd() * 3, 0, 7); g.fill(); for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(238,236,228,.75)'; g.beginPath(); g.arc(x + (rnd() - 0.5) * r * 1.6, y + (rnd() - 0.5) * r * 1.4, (1.5 + rnd() * 3) * s, 0, 7); g.fill(); } },
    piqure: (g, s, x, y) => { g.fillStyle = 'rgba(200,60,60,.45)'; g.beginPath(); g.arc(x, y, 9 * s, 0, 7); g.fill(); g.fillStyle = 'rgba(90,20,20,.9)'; g.beginPath(); g.arc(x, y, 2.2 * s, 0, 7); g.fill(); },
  };
  const DENS = { urticaire: 26, varicelle: 60, zona: 34, eczema: 40, psoriasis: 6, piqure: 1 };
  API.peindre = (type, zone, opt = {}) => {
    seed = opt.seed || 7 + type.length * 13 + zone.length;
    for (const { mat, pts, mesh } of sample(zone)) {
      const { c, g, tx } = canvasOf(mat), W_ = c.width, H_ = c.height;
      const fr = (t) => t - Math.floor(t), px = (q) => [fr(q.u) * W_, (tx.flipY ? 1 - fr(q.v) : fr(q.v)) * H_], s = W_ / 2048;
      if (type === 'plaie') {                                        // écorchure : au point le plus proche du centre visé, taille en mètres (pixels par mètre mesurés)
        const ctr = pts.reduce((a, q) => (q.d < a.d ? q : a)), [cx, cy] = px(ctr); if (!API._plaieV || ctr.d < API._plaieV.d) API._plaieV = { mesh, i: ctr.i, d: ctr.d };   // sommet du centre : la zone « Plaie » du pansement le suit
        let k = 0, n = 0; for (const q of pts) { const dp = q.p.distanceTo(ctr.p); if (dp > 0.006) { const [x, y] = px(q); k += Math.hypot(x - cx, y - cy) / dp; n++; } } const ppm = n ? k / n : 4000;
        const tache = (x0, y0, rx, ry, col, a) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
          g.save(); g.translate(x0, y0); g.rotate(0.4); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
        tache(cx, cy, 0.024 * ppm, 0.013 * ppm, '205,105,95', 0.5);
        for (let i = 0; i < 22; i++) tache(cx + (rnd() - 0.5) * 0.028 * ppm, cy + (rnd() - 0.5) * 0.012 * ppm, (0.003 + rnd() * 0.007) * ppm, (0.0012 + rnd() * 0.002) * ppm, '150,25,28', 0.8);
        for (let i = 0; i < 7; i++) tache(cx + (rnd() - 0.5) * 0.022 * ppm, cy + (rnd() - 0.5) * 0.008 * ppm, (0.001 + rnd() * 0.0018) * ppm, (0.0008 + rnd() * 0.0012) * ppm, '85,20,14', 0.9);
      } else if (type === 'erytheme_migrant' || type === 'cicatrice') {
        const ctr = type === 'cicatrice' ? pts.reduce((a, q) => (q.p.z > a.p.z ? q : a)) : pts.reduce((a, q) => (q.d < a.d ? q : a)); const [cx, cy] = px(ctr);
        let k = 0, n = 0; for (const q of pts) { const dp = q.p.distanceTo(ctr.p); if (dp > 0.01) { const [x, y] = px(q); k += Math.hypot(x - cx, y - cy) / dp; n++; } } const ppm = n ? k / n : 4000;
        g.save(); g.translate(cx, cy);
        if (type === 'erytheme_migrant') { g.lineWidth = 0.012 * ppm; g.strokeStyle = 'rgba(205,60,65,.55)'; g.beginPath(); g.ellipse(0, 0, 0.05 * ppm, 0.042 * ppm, 0.3, 0, 7); g.stroke(); g.fillStyle = 'rgba(205,70,70,.35)'; g.beginPath(); g.arc(0, 0, 0.008 * ppm, 0, 7); g.fill(); }
        else {
          let R_ = 0, G_ = 0, B_ = 0, n_ = 0;                          // ton moyen de la peau autour du sein (anneau), qui recouvre l'aréole et l'ombrage peint
          for (const q of pts) { const dq = q.p.distanceTo(ctr.p); if (dq > 0.075 && dq < 0.09 && q.p.y > ctr.p.y - 0.02) { const [x, y] = px(q); const d_ = g.getImageData(Math.round(x), Math.round(y), 1, 1).data; if (d_[0] + d_[1] + d_[2] > 150) { R_ += d_[0]; G_ += d_[1]; B_ += d_[2]; n_++; } } }
          const tgt = ctr.p.clone().add(V3(0, -0.04, 0)), bas = pts.reduce((a, q) => (q.p.distanceTo(tgt) < a.p.distanceTo(tgt) ? q : a)), [bx, by] = px(bas), ox = (bx - cx) * 0.8, oy = (by - cy) * 0.8;   // le pli peint sous le sein est plus bas
          if (n_) { const col = `rgba(${R_ / n_ | 0},${G_ / n_ | 0},${B_ / n_ | 0},`; for (const [x0, y0, rr] of [[ox * 1.15, oy * 1.15, 0.12], [ox * 0.5, oy * 0.5, 0.1], [0, 0, 0.075]]) { const gr = g.createRadialGradient(x0, y0, 0, x0, y0, rr * ppm); gr.addColorStop(0, col + '.95)'); gr.addColorStop(0.5, col + '.8)'); gr.addColorStop(0.85, col + '.25)'); gr.addColorStop(1, col + '0)'); g.fillStyle = gr; g.beginPath(); g.arc(x0, y0, rr * ppm, 0, 7); g.fill(); } }
          g.strokeStyle = 'rgba(170,70,80,.85)'; g.lineWidth = 0.004 * ppm; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.05 * ppm, 0.005 * ppm); g.quadraticCurveTo(0, -0.008 * ppm, 0.05 * ppm, 0.004 * ppm); g.stroke(); g.strokeStyle = 'rgba(240,200,200,.5)'; g.lineWidth = 0.0015 * ppm; g.stroke(); }
        g.restore();
      } else {
        const f = PEINT[type]; if (!f) continue; const n = Math.round((DENS[type] || 20) * (opt.densite || 1) * Math.min(1, pts.length / 60));
        for (let i = 0; i < n; i++) { const q = pts[Math.floor(rnd() * pts.length)]; if (q.d > 0.85 && rnd() < 0.6) continue; const [x, y] = px(q); f(g, s, x, y); }
      }
      tx.needsUpdate = true;
    }
  };
  /* plaie décrite par le cas (objets.js plaieDuCas) : peinte dans la peau, au même endroit que la zone « Plaie » du pansement */
  const restQ = {}; for (const k in rig.bones) restQ[k] = rig.bones[k].getWorldQuaternion(new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromRotationMatrix(gltf.scene.matrixWorld).invert());
  API.peindrePlaie = (pl, dirTest) => {
    if (!pl) return; const S = pl.cote === 'Right' ? 'Right' : 'Left', T = { avantbras: 0.3, poignet: 0.12, coude: 0.88, main: -0.42 };
    let c, dir;
    if (pl.site === 'genou') { c = mid(S + 'Leg', S + 'UpLeg', 0.04); dir = V3(0, 0, 1); }
    else if (pl.site === 'jambe') { c = mid(S + 'Leg', S + 'Foot', 0.4); dir = V3(0, 0, 1); }
    else { const w = restB[S + 'Hand'], e = restB[S + 'ForeArm'], ax = e.clone().sub(w).normalize(); c = w.clone().lerp(e, T[pl.site] ?? 0.3);
      dir = pl.site === 'main' ? rig.palmL[S].clone().applyQuaternion(restQ[S + 'Hand']).negate() : pl.site === 'coude' ? V3(0, 0, -1) : V3(0, 0.5, 1);   // face antérieure (pose T), dos de la main, pointe du coude
      dir.sub(ax.clone().multiplyScalar(dir.dot(ax))).normalize(); }
    if (dirTest) dir = V3(...dirTest).normalize();
    if (!c) return; ZONES._plaie = () => [c, dir, 0.03, 0.04]; API._plaieV = null; API.peindre('plaie', '_plaie', { seed: 11 });
  };
  /* texture du visage remplacée (même disposition UV que celle du modèle : visage MetaHuman) — vieillissement, autres visages */
  API.visage = (url) => new Promise((res) => {
    const m = byName('Tete') || (!API.femme && byName('Body')); if (!m) return res(false);   // patiente v5 (pas de Tete, UV différent) : rien  // patiente MetaHuman : maillage Tete ; patient homme : Body (atlas MikeAlger complet)
    const poser = (t) => { m.traverse((x) => { if (x.isMesh) { const mt = [].concat(x.material)[0]; if (!mt || !mt.map) return;
      const r = canv.get(mt);                                             // peau déjà repeinte (lésions) : on change l'image de fond du canevas
      if (r) { if (!r.img0) r.img0 = r.img; r.img = t ? t.image : r.img0; r.g.drawImage(r.img, 0, 0, r.c.width, r.c.height); r.tx.needsUpdate = true; return; }
      if (!x.userData.map0) x.userData.map0 = mt.map; mt.map = t || x.userData.map0; mt.needsUpdate = true; } }); };
    if (!url) { poser(null); return res(true); }                        // visage d'origine
    new THREE.TextureLoader().load(url, (t) => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; poser(t); res(true); }, undefined, () => res(false));
  });
  API.cheveuxGris = (on = true) => {                                     // cheveux blancs/gris : texture recalculée (luminance éclaircie, alpha gardé)
    const h = byName('Hair'); if (!h || (API.femme && !byName('Tete'))) return;   // patiente v5 : texture des cheveux partagée avec la peau
    h.traverse((x) => { if (!x.isMesh) return; const mt = [].concat(x.material)[0]; if (!mt || !mt.map) return;
      if (!x.userData.map0) x.userData.map0 = mt.map;
      if (!on) { mt.map = x.userData.map0; mt.needsUpdate = true; return; }
      if (!x.userData.mapGris) { const im = x.userData.map0.image; if (!im || !im.width) return;
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
        for (let i = 0; i < p.length; i += 4) { const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255, v = 105 + 150 * Math.pow(l, 0.7); p[i] = v; p[i + 1] = v * 0.985; p[i + 2] = v * 0.96; }
        g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = x.userData.map0.flipY; t.colorSpace = THREE.SRGBColorSpace; x.userData.mapGris = t; }
      mt.map = x.userData.mapGris; mt.needsUpdate = true; });
  };
  if (o.visage) API.visage(o.visage);
  API.plaieMonde = () => {                                               // position actuelle (monde) du centre de la plaie peinte, et normale approchée
    const P = API._plaieV; if (!P) return null; const m = P.mesh, p = V3(0, 0, 0).fromBufferAttribute(m.geometry.attributes.position, P.i);
    if (m.isSkinnedMesh && m.applyBoneTransform) m.applyBoneTransform(P.i, p); p.applyMatrix4(m.matrixWorld);
    const N = m.geometry.attributes.normal; let n = null;
    if (N) { const p2 = V3(0, 0, 0).fromBufferAttribute(m.geometry.attributes.position, P.i).add(V3(0, 0, 0).fromBufferAttribute(N, P.i).multiplyScalar(0.01)); if (m.isSkinnedMesh && m.applyBoneTransform) m.applyBoneTransform(P.i, p2); p2.applyMatrix4(m.matrixWorld); n = p2.sub(p).normalize(); }
    return { p, n };
  };
  API.effacerPeau = () => { API._plaieV = null; for (const [mat, r] of canv) { r.g.drawImage(r.img, 0, 0); r.tx.needsUpdate = true; } };
  /* ---------- voir l'intérieur : organes de CorpoAtlas (Visible Human ; calque Homme pour le patient), recalés et accrochés aux os ---------- */
  let inter = null, interOn = false;
  async function chargerInterieur(url) {
    const g = (await new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(o.draco || 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/')).loadAsync(url)).scene;
    const body = skins[0], sk = body.skeleton; gltf.scene.updateMatrixWorld(true);
    const toMesh = gltf.scene.matrixWorld.clone().invert().multiply(body.matrixWorld).invert(), parts = [];
    g.updateMatrixWorld(true);
    const meshes = []; g.traverse((m) => { if (m.isMesh) meshes.push(m); });
    if (meshes.some((m) => m.isSkinnedMesh)) {                // v13 : maillages habillés sur le squelette de la patiente (mêmes os, même pose de repos)
      const byName = (n) => { const k = n.replace(/^mixamorig[_:]?/, ''); return rig.bones[k] || null; };
      for (const m of meshes) {
        if (!m.isSkinnedMesh) continue;
        const bones = m.skeleton.bones.map((b) => byName(b.name) || rig.bones.Hips);
        const parent = body.parent; m.removeFromParent(); m.position.copy(body.position); m.quaternion.copy(body.quaternion); m.scale.copy(body.scale); parent.add(m);
        m.bind(new THREE.Skeleton(bones, m.skeleton.boneInverses), body.bindMatrix);
        m.frustumCulled = false; m.renderOrder = 2; m.userData.groupe = m.userData.groupe || m.name.replace(/^Int_/, '').replace(/[_.]\d+$/, '');
        const mt = m.material; if (mt) { mt.side = THREE.DoubleSide; mt.vertexColors = !!m.geometry.attributes.color; mt.needsUpdate = true; }
        parts.push(m);
      }
      return parts;
    }
    for (const m of meshes) {
      let n = m, os = null, grp = null; while (n && !os) { os = n.userData && n.userData.os; grp = n.userData && n.userData.groupe; n = n.parent; }
      const bone = rig.bones[os] || rig.bones.Hips, bi = sk.bones.indexOf(bone); if (bi < 0) continue;
      const M = sk.boneInverses[bi].clone().multiply(body.bindMatrix).multiply(toMesh).multiply(m.matrixWorld);
      m.removeFromParent(); m.matrixAutoUpdate = false; m.matrix.copy(M); m.frustumCulled = false; m.renderOrder = 2; m.userData.groupe = grp;
      const mt = m.material; if (mt) { mt.side = THREE.DoubleSide; mt.depthWrite = true; if (mt.transparent && mt.opacity < 0.3) mt.opacity = 0.35; }
      bone.add(m); parts.push(m);
    }
    return parts;
  }
  const VOILE = [];
  /* voile translucide sur la peau et les vêtements tant que l'intérieur est affiché ; vérifié deux fois par seconde (boucle) : un matériau remplacé
     ensuite (manches coupées, lésions, teinte) redevenait opaque et les muscles et vaisseaux passaient à travers les vêtements */
  const voiler = (m) => { if (Array.isArray(m.material)) return; if (m.userData.matOpaque && m.material.userData && m.material.userData.voile) return;
    m.userData.matOpaque = m.material; const v = m.material.clone(); v.transparent = true; v.opacity = /Hair|Cils/i.test(m.name + v.name) ? 0.08 : 0.16; v.depthWrite = false; v.userData = { ...v.userData, voile: true }; m.material = v; m.renderOrder = 5; if (!VOILE.includes(m)) VOILE.push(m); };
  API._voileVerif = () => { if (!interOn || !inter) return; gltf.scene.traverse((m) => { if (m.isMesh && m.visible && !inter.includes(m) && m.userData.groupe === undefined && m.name) voiler(m); }); };
  API.interieur = async (on = !interOn, url = o.interieur || (API.femme ? 'avatar/interieur_femme.glb' : 'avatar/interieur_homme.glb'), groupes = null) => {
    if (on && !inter) { try { inter = await chargerInterieur(url); } catch (e) { console.warn('intérieur', e); return false; } }
    interOn = on;
    if (inter) for (const m of inter) m.visible = on && (!groupes || groupes.includes(m.userData.groupe));
    gltf.scene.traverse((m) => {                                       // peau et vêtements en voile translucide
      if (!m.isMesh || (inter && inter.includes(m))) return;
      if (on) voiler(m);
      else if (m.userData.matOpaque) { m.material = m.userData.matOpaque; delete m.userData.matOpaque; m.renderOrder = 0; }
    });
    return on;
  };
  API.zonesPeau = Object.keys(ZONES); API._skin = { skins, canvasOf, restB, gltf, rig };   // pour peau.js (lésions de CorpoAtlas) API._sample = (z) => sample(z).map((s) => s.mat.name + ':' + s.pts.length); API._skins = skins.map((m) => m.name + '/' + m.material.name);
  return API;
}
