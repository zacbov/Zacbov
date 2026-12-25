import * as THREE from 'three';
import L from '../game/logique.js';
import { BRUIT, BOSSE, SOL, MONDE_V, greffer } from '../render/glsl.js';

const G = L.N + 1, H = new Float32Array(G * G), DEMI = L.MONDE / 2;
for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) H[j * G + i] = L.hauteur(i * L.CELL - DEMI, j * L.CELL - DEMI);
/* hauteur du sol, lue dans une grille : assez rapide pour des milliers d'appels par image */
export function sol(x, z) {
  let u = (x + DEMI) / L.CELL, v = (z + DEMI) / L.CELL;
  if (u < 0 || v < 0 || u >= G - 1 || v >= G - 1) return L.hauteur(x, z);
  const i = u | 0, j = v | 0, a = j * G + i; u -= i; v -= j;
  return (H[a] * (1 - u) + H[a + 1] * u) * (1 - v) + (H[a + G] * (1 - u) + H[a + G + 1] * u) * v;
}
export const eauY = z => L.hauteur(L.riviereX(z), z) + 5.6;

const lisser = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };

/* Parcelles : Voronoï sur grille irrégulière. Renvoie [clé, orientation, distance à la haie] */
const PC = 74;
export function parcelle(x, z) {
  const cx = Math.floor(x / PC), cz = Math.floor(z / PC); let d1 = 1e9, d2 = 1e9, k = 0, a = 0, x1 = 0, z1 = 0, x2 = 0, z2 = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const u = cx + i, v = cz + j, px = (u + .15 + .7 * h2(u, v)) * PC, pz = (v + .15 + .7 * h2(v + 91, u)) * PC, d = Math.max(Math.abs(px - x), Math.abs(pz - z)) * .55 + Math.hypot(px - x, pz - z) * .45;
    if (d < d1) { d2 = d1; x2 = x1; z2 = z1; d1 = d; x1 = px; z1 = pz; k = h2(u * 7 + 3, v * 5 + 1); a = h2(u + 17, v + 53); } else if (d < d2) { d2 = d; x2 = px; z2 = pz; }
  }
  return [k, a, (d2 - d1) * .5];
}

export function cuireCartes(M) {
  const S = 520, biome = new Uint8Array(S * S * 4), sols = new Uint8Array(S * S * 4), champ = new Uint8Array(S * S * 4), pas = L.MONDE / S;
  const bourgs = {}; for (const b of M.batiments) { const o = bourgs[b.bourg] || (bourgs[b.bourg] = { x: 0, z: 0, n: 0 }); o.x += b.x; o.z += b.z; o.n++; }
  const lb = Object.values(bourgs).map(o => ({ x: o.x / o.n, z: o.z / o.n, r: 15 + o.n * 1.1 }));
  const poids = [0, 0, 0, 0].map(() => new Float32Array(S * S));
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = (i + .5) * pas - DEMI, z = (j + .5) * pas - DEMI, k = j * S + i, b = L.biomeEn(x, z); if (b > 0 && b < 5) poids[b - 1][k] = 1;
    let bo = 0; for (const o of lb) { const d = Math.hypot(x - o.x, z - o.z); bo = Math.max(bo, 1 - lisser(o.r * .8, o.r * 1.25, d)); }
    const p = parcelle(x, z);
    sols[k * 4] = Math.min(255, L.distRoute(x, z) / 20 * 255); sols[k * 4 + 1] = Math.min(255, p[2] / 20 * 255); sols[k * 4 + 2] = bo * 255; sols[k * 4 + 3] = Math.min(255, Math.abs(x - L.riviereX(z)) / 60 * 255);
    champ[k * 4] = p[0] * 255; champ[k * 4 + 1] = p[1] * 255; champ[k * 4 + 3] = 255;
  }
  /* biomes : lisières fondues sur ~14 unités (deux passes de moyenne glissante) */
  const R = 5, tmp = new Float32Array(S * S);
  poids.forEach((P, c) => {
    for (let t = 0; t < 2; t++) {
      for (let j = 0; j < S; j++) { let s = 0; for (let i = -R; i < S; i++) { s += P[j * S + Math.min(S - 1, i + R)] - (i - R - 1 >= -R ? P[j * S + Math.max(0, i - R - 1)] : 0); if (i >= 0) tmp[j * S + i] = s / (2 * R + 1); } }
      for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) { let s = 0, n = 0; for (let q = -R; q <= R; q++) { const y = j + q; if (y >= 0 && y < S) { s += tmp[y * S + i]; n++; } } P[j * S + i] = s / n; }
    }
    for (let k = 0; k < S * S; k++) biome[k * 4 + c] = Math.min(255, Math.max(0, P[k] * 255));
  });
  const T = (d, n, f) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.minFilter = t.magFilter = f; t.needsUpdate = true; return t; };
  const demi = new Uint16Array(G * G); for (let k = 0; k < G * G; k++) demi[k] = THREE.DataUtils.toHalfFloat(H[k]);
  const tHaut = new THREE.DataTexture(demi, G, G, THREE.RedFormat, THREE.HalfFloatType); tHaut.minFilter = tHaut.magFilter = THREE.LinearFilter; tHaut.needsUpdate = true;
  const herbe = new Uint8Array(L.N * L.N * 4), vision = new Uint8Array(L.N * L.N * 4);
  return { tBiome: { value: T(biome, S, THREE.LinearFilter) }, tSol: { value: T(sols, S, THREE.LinearFilter) }, tChamp: { value: T(champ, S, THREE.NearestFilter) },
    tHerbe: { value: T(herbe, L.N, THREE.LinearFilter) }, tVision: { value: T(vision, L.N, THREE.LinearFilter) }, tHaut: { value: tHaut }, herbe, vision };
}
export const HAUT = /* glsl */`uniform sampler2D tHaut; float solY(vec2 p){ return texture2D(tHaut,((p+520.)/4.+.5)/261.).r; }`;

export const matiereSol = (C, temps, ext) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  return greffer(m, 'sol', Object.assign({ tBiome: C.tBiome, tSol: C.tSol, tChamp: C.tChamp, tHerbe: C.tHerbe, temps }, ext.uniforms(['terre', 'chair'])), {
    vDecl: 'varying vec3 vMonde;', vPos: MONDE_V,
    fDecl: 'varying vec3 vMonde; uniform float temps; float gR,gH,gW,gV;\n' + BRUIT + BOSSE + SOL + ext.glsl(['terre', 'chair']),
    fCouleur: `vec2 P=vMonde.xz; float fin=1.-smoothstep(.10,.45,max(length(dFdx(P)),length(dFdy(P))));
      vec3 S=couleurSol(P,fin,gR,gH); vec4 HB=texture2D(tHerbe,uvM(P));
      if(ext_terre>.5){ vec3 tx=ext_terre_c(P*.09); S*=mix(vec3(1.),tx*2.4,.75); }
      float cen=smoothstep(.15,.7,HB.g+(fbm(P*.3)-.5)*.6); S=mix(S,vec3(.022,.019,.017)+.02*br(P*1.7),cen*.9);
      gW=recouvre(P); vec2 q=P*.42+vec2(br(P*.3),br(P*.3+9.))*2.2; float v1=abs(br(q)-.5)*2., v2=abs(br(q*2.7+5.)-.5)*2.; gV=1.-min(smoothstep(0.,.22,v1),smoothstep(0.,.30,v2)*.6+.4);
      float mous=fbm(P*1.1); vec3 W=mix(vec3(.040,.002,.004),vec3(.200,.010,.010),mous); W=mix(W,vec3(.36,.022,.012),gV*.7); W=mix(W,vec3(.30,.05,.02),smoothstep(.7,.9,br(P*.09))*.35);
      if(ext_chair>.5) W=mix(W,W*ext_chair_c(P*.12)*2.2,.6);
      float lis=smoothstep(.0,.25,gW)*(1.-smoothstep(.55,1.,gW)); S=mix(S,S*vec3(.55,.30,.26),smoothstep(.0,.3,gW)); diffuseColor.rgb=mix(S,W,smoothstep(.2,.75,gW));
      gR=mix(gR,.62+.2*mous,gW); gH=mix(gH,mous*.45+gV*.22+.25,gW)*fin;`,
    fRugo: 'vec4 xD=mix(ext_terre_d(P*.09),ext_chair_d(P*.12),smoothstep(.2,.75,gW)); roughnessFactor=clamp(gR*xD.z,.08,1.);',
    fNormale: 'normal=bosse(normal,-vViewPosition,gH*.8); normal=normalize(normal+(viewMatrix*vec4(xD.x,0.,-xD.y,0.)).xyz*.8);',
    fEmis: 'float puls=pow(max(0.,sin(length(P)*.11-temps*1.6+br(P*.05)*6.)),6.); totalEmissiveRadiance+=vec3(.55,.035,.012)*gV*gW*(.05+.28*puls);'
  });
};

export function creerTerrain(C, temps, ext) {
  const g = new THREE.Group(), m = matiereSol(C, temps, ext), D = 8, n = L.N / 4 / 2;   // 8 × 8 dalles
  const parDalle = 65 / 2; const q = Math.floor(L.N / D);
  for (let b = 0; b < D; b++) for (let a = 0; a < D; a++) {
    const i0 = Math.round(a * L.N / D), i1 = Math.round((a + 1) * L.N / D), j0 = Math.round(b * L.N / D), j1 = Math.round((b + 1) * L.N / D), w = i1 - i0 + 1, h = j1 - j0 + 1;
    const p = new Float32Array(w * h * 3), no = new Float32Array(w * h * 3), ix = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 3, u = Math.min(G - 1, i0 + i), v = Math.min(G - 1, j0 + j), at = (x, y) => H[Math.min(G - 1, Math.max(0, y)) * G + Math.min(G - 1, Math.max(0, x))];
      p[k] = u * L.CELL - DEMI; p[k + 1] = at(u, v); p[k + 2] = v * L.CELL - DEMI;
      const nx = at(u - 1, v) - at(u + 1, v), nz = at(u, v - 1) - at(u, v + 1), l = Math.hypot(nx, 8, nz); no[k] = nx / l; no[k + 1] = 8 / l; no[k + 2] = nz / l;
      if (i < w - 1 && j < h - 1) { const c = j * w + i; ix.push(c, c + w, c + 1, c + 1, c + w, c + w + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(no, 3)); geo.setIndex(ix);
    const me = new THREE.Mesh(geo, m); me.receiveShadow = true; me.castShadow = true; g.add(me);
  }
  /* au-delà de la carte : le pays continue, en gros carreaux, jusqu'à se perdre dans la brume */
  const N2 = 72, pas = 52, p = [], ix = [];
  for (let j = 0; j <= N2; j++) for (let i = 0; i <= N2; i++) { const x = (i - N2 / 2) * pas, z = (j - N2 / 2) * pas, dans = Math.max(Math.abs(x), Math.abs(z)); p.push(x, L.hauteur(x, z) - (dans < 519 ? 60 : .3), z); }
  for (let j = 0; j < N2; j++) for (let i = 0; i < N2; i++) { const x = (i + .5 - N2 / 2) * pas, z = (j + .5 - N2 / 2) * pas; if (Math.max(Math.abs(x), Math.abs(z)) < 500) continue; const c = j * (N2 + 1) + i; ix.push(c, c + N2 + 1, c + 1, c + 1, c + N2 + 1, c + N2 + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(ix); geo.computeVertexNormals(); const loin = new THREE.Mesh(geo, m); loin.receiveShadow = false; g.add(loin);
  return g;
}

export function creerEau(temps, ext) {
  const p = [], uv = [], ix = [], n = 420, W = 21;
  for (let i = 0; i <= n; i++) { const z = -900 + 1800 * i / n, x = L.riviereX(z), y = eauY(z), dx = L.riviereX(z + 1) - x, l = Math.hypot(dx, 1); for (const s of [-1, -.33, .33, 1]) { p.push(x + s * W / l, y, z - s * W * dx / l); uv.push(s, z); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; ix.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = greffer(new THREE.MeshStandardMaterial({ roughness: .1, metalness: 0, envMapIntensity: 1.5 }), 'eau', Object.assign({ temps }, ext.uniforms(['eau'])), {
    vDecl: 'varying vec3 vMonde; varying vec2 vE;', vPos: MONDE_V + ' vE=uv;', fDecl: 'varying vec3 vMonde; varying vec2 vE; uniform float temps; float ec;\n' + BRUIT + BOSSE + ext.glsl(['eau']),
    fCouleur: `vec2 e=vec2(vE.x*21.,vE.y); float d=abs(vE.x)*21.; float n=br(e*vec2(.5,.16)+vec2(0.,temps*.55)); ec=smoothstep(9.,11.2,d+n*1.6)*smoothstep(.50,.72,fbm(e*vec2(2.1,1.3)+vec2(0.,temps*1.1)));
      diffuseColor.rgb=mix(vec3(.012,.026,.024),vec3(.060,.062,.036),smoothstep(3.,11.,d+n*2.)); if(ext_eau>.5) diffuseColor.rgb*=mix(vec3(1.),ext_eau_c(e*vec2(.05,.03)+vec2(0.,temps*.02))*2.2,.7); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.39,.34),ec*.6);`,
    fRugo: 'vec4 xD=ext_eau_d(e*vec2(.05,.03)+vec2(0.,temps*.02)); roughnessFactor=mix(.09,.7,ec)*xD.z;',
    fNormale: 'float hE=fbm(e*vec2(.55,.30)+vec2(0.,temps*.8))*.55+fbm(e*vec2(1.7,1.1)+vec2(temps*.3,temps*1.5))*.16; normal=bosse(normal,-vViewPosition,hE*.55); normal=normalize(normal+(viewMatrix*vec4(xD.x,0.,-xD.y,0.)).xyz*.35);'
  });
  const me = new THREE.Mesh(g, m); me.receiveShadow = true; return me;
}

/* ciel de fin d'après-midi, peint par le calcul ; sert aussi à l'éclairage d'ambiance */
export function creerCiel(monde) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { soleil: { value: monde.soleil }, temps: monde.temps, teinte: monde.teinte },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 soleil; uniform float temps,teinte; ${BRUIT}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.), s=max(0.,dot(v,soleil)); vec3 c=mix(vec3(.86,.60,.36),vec3(.20,.34,.56),pow(y,.42)); c=mix(c,vec3(1.25,.70,.32),pow(s,5.)*(1.-y)*.8);
        vec2 q=v.xz/(y+.12); float n=fbm(q*.8+temps*.004), n2=fbm(q*2.1-temps*.006); float nu=smoothstep(.46,.78,n*.7+n2*.3)*smoothstep(.02,.22,y); c=mix(c,mix(vec3(.40,.36,.38),vec3(1.5,1.12,.78),pow(s,2.)*.6+.35*n2),nu*.8);
        c+=vec3(9.,6.2,3.4)*smoothstep(.9992,.9997,s)+vec3(1.4,.8,.36)*pow(s,90.); c=mix(c,vec3(.20,.17,.11),smoothstep(.02,-.2,v.y)); c=mix(c,c*vec3(1.18,.70,.62),teinte*.8); gl_FragColor=vec4(c,1.); }` });
  const me = new THREE.Mesh(new THREE.IcosahedronGeometry(1000, 4), m); me.frustumCulled = false; me.renderOrder = -10; return me;
}
