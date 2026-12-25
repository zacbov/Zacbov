import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import L from '../game/logique.js';
import { BRUIT, SOL, MONDE_V, greffer } from '../render/glsl.js';
import { sol, HAUT, parcelle } from './terrain.js';

/* ---------- Brins et frondes : un tapis qui suit la caméra. Tout se passe sur la carte graphique :
   chaque brin lit la carte des hauteurs, des biomes et de l'herbe rouge à l'endroit où il se trouve. */
function tapis(geo, n) {
  const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (geo.index) g.setIndex(geo.index);
  const c = Math.round(Math.sqrt(n)), a = new Float32Array(c * c * 2); for (let i = 0; i < c * c; i++) { a[i * 2] = i % c; a[i * 2 + 1] = i / c | 0; }
  g.setAttribute('aCase', new THREE.InstancedBufferAttribute(a, 2)); g.instanceCount = c * c; g.userData.cote = c; return g;
}
const PLACE = `attribute vec2 aCase; uniform vec2 uCentre; uniform float uPas,uCote,temps; varying vec3 vMonde; varying float vHaut; varying vec3 vTeinte;`;
const POSE = `vec2 cc=aCase+uCote*floor((uCentre/uPas-aCase)/uCote+.5); vec2 al=hs2(cc+.5); vec2 bP=(cc+al)*uPas; float b0=hs1(cc*1.7+3.); float ga=b0*6.2832; mat2 gR2=mat2(cos(ga),-sin(ga),sin(ga),cos(ga));
  float loin=length(bP-uCentre)/(uPas*uCote*.5); float hors=step(518.,max(abs(bP.x),abs(bP.y)));`;

function geoTouffe() {   // cinq brins courbes
  const p = [], h = [], n = [], ix = [];
  for (let b = 0; b < 6; b++) { const a = b * 1.047 + (b % 2) * .4, r = .10 + .22 * (b % 3), cx = Math.cos(a) * r, cz = Math.sin(a) * r, w = .055, H = .75 + .25 * ((b * 7) % 3) / 2, px = -Math.sin(a) * w, pz = Math.cos(a) * w, o = p.length / 3;
    for (let s = 0; s < 3; s++) { const t = s / 2.4, e = 1 - t * .75, d = t * t * .55; for (const q of [-1, 1]) { p.push(cx + Math.cos(a) * d + px * q * e, t * H, cz + Math.sin(a) * d + pz * q * e); h.push(t); n.push(Math.cos(a) * .35, .94, Math.sin(a) * .35); } }
    p.push(cx + Math.cos(a) * .62, H, cz + Math.sin(a) * .62); h.push(1); n.push(Math.cos(a) * .35, .94, Math.sin(a) * .35);
    ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3, o + 2, o + 4, o + 3, o + 3, o + 4, o + 5, o + 4, o + 6, o + 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 1)); g.setIndex(ix); return g;
}
function geoFronde(nb, S) {   // vrille martienne : tiges charnues à bulbes, enroulées au bout
  const p = [], h = [], n = [], ix = [];
  for (let b = 0; b < nb; b++) { const a = b * 6.283 / nb + b * .3, H = 1 - .18 * b; let o = p.length / 3;
    for (let s = 0; s <= S; s++) { const t = s / S, ench = Math.max(0, t - .55) / .45 * 3.6, R = .18 + t * .5 - Math.sin(ench) * .16 * t, y = t * H * 1.15 - (1 - Math.cos(ench)) * .16, w = (.085 * (1 - t) + .018) * (s === S - 1 ? 1.9 : 1);
      for (let q = 0; q < 3; q++) { const u = q * 2.094, nx = Math.cos(u), ny = Math.sin(u); p.push(Math.cos(a) * R - Math.sin(a) * nx * w, y + ny * w * .4, Math.sin(a) * R + Math.cos(a) * nx * w + ny * w * .6); h.push(t); n.push(-Math.sin(a) * nx + Math.cos(a) * ny * .3, .5 + ny * .3, Math.cos(a) * nx + Math.sin(a) * ny * .3); }
      if (s < S) for (let q = 0; q < 3; q++) { const i = o + s * 3 + q, j = o + s * 3 + (q + 1) % 3; ix.push(i, i + 3, j, j, i + 3, j + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 1)); g.setIndex(ix); return g;
}

export function creerTapis(C, temps, niveau) {
  const grp = new THREE.Group(), base = { tBiome: C.tBiome, tSol: C.tSol, tChamp: C.tChamp, tHerbe: C.tHerbe, tHaut: C.tHaut, temps, uPieds: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] } };
  const faire = (geo, nb, pas, cle, pos, frag, mat) => {
    const g = tapis(geo, nb), u = Object.assign({ uCentre: { value: new THREE.Vector2() }, uPas: { value: pas }, uCote: { value: g.userData.cote } }, base);
    const m = greffer(new THREE.MeshStandardMaterial(Object.assign({ side: THREE.DoubleSide, roughness: .85 }, mat)), cle, u, { vDecl: PLACE + 'attribute float aH; uniform vec4 uPieds[3];\n' + BRUIT + SOL + HAUT, vPos: pos,
      vNormale: '', fDecl: 'varying vec3 vMonde; varying float vHaut; varying vec3 vTeinte; uniform float temps;', fCouleur: frag.c, fEmis: frag.e || '', fNormale: 'normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.65));' });
    const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.receiveShadow = true; me.userData.u = u; grp.add(me); return me;
  };
  const foule = `for(int i=0;i<3;i++){ vec2 dd=bP-uPieds[i].xy; float l=length(dd); float f=uPieds[i].z*smoothstep(4.2,.8,l); transformed.y*=1.-.85*f; transformed.xz+=dd/(l+.01)*f*.8; }`;
  const pv = niveau.herbes > 9000 ? 1.12 : 1.5;
  const vert = faire(geoTouffe(), niveau.herbes, pv, 'brins', POSE + `
      float r0,h0; vec3 S=couleurSol(bP,0.,r0,h0); vec4 B0=texture2D(tBiome,uvM(bP)), S0=texture2D(tSol,uvM(bP)); vec2 tors=(vec2(br(bP*.12),br(bP*.12+40.))-.5)*3.; float k=texture2D(tChamp,uvM(bP+tors)).r; vec4 HB=texture2D(tHerbe,uvM(bP));
      float ble=step(.56,k)*step(k,.80)*(1.-max(max(B0.r,B0.g),max(B0.b,B0.a))), lab=step(.80,k)*(1.-max(max(B0.r,B0.g),max(B0.b,B0.a)));
      float t=(.55+.75*b0)*(1.-.75*B0.a)*(1.+.8*B0.b)*(1.-.45*B0.r)*mix(1.,1.85,ble)*(1.-lab*.9)*smoothstep(3.2,5.5,S0.r*20.)*(1.-S0.b*.85)*smoothstep(12.,15.,S0.a*60.)*(1.-smoothstep(.05,.35,HB.r))*(1.-smoothstep(.1,.5,HB.g))*(1.-hors)*(1.-smoothstep(.78,1.,loin));
      t*=1.5; transformed=vec3(gR2*position.xz*vec2(mix(1.,.8,ble)),0.).xzy*1.; transformed.y=position.y; transformed*=t; ${foule}
      float vent=sin(temps*1.7+bP.x*.09+bP.y*.06)+.5*sin(temps*3.1+bP.x*.21); transformed.xz+=vec2(.10,.06)*vent*aH*aH*t*1.6;
      transformed+=vec3(bP.x,solY(bP)-.04,bP.y); vHaut=aH; vTeinte=S*mix(vec3(1.05,1.12,.95),vec3(1.25,1.12,.85),ble)*(.85+.5*b0); vMonde=transformed;`,
    { c: 'diffuseColor.rgb=vTeinte*mix(.62,1.55,vHaut);' }, {});
  const rouge = faire(geoFronde(niveau.rouges > 20000 ? 4 : 3, niveau.rouges > 9000 ? 6 : 5), niveau.rouges, niveau.rouges > 6000 ? 1.75 : 2.3, 'frondes', POSE + `
      float d=recouvre(bP), brut=texture2D(tHerbe,uvM(bP)).r; float t=smoothstep(.35,.9,d)*(.7+1.5*b0*b0)*mix(.75,1.5,smoothstep(.4,1.,brut))*(1.-hors)*(1.-smoothstep(.8,1.,loin)); t*=1.55;
      transformed=position; transformed.xz=gR2*transformed.xz; transformed*=t; ${foule}
      float ond=sin(temps*1.1+b0*20.+aH*2.5); transformed.xz+=vec2(cos(ga),sin(ga))*ond*aH*aH*.22*t; transformed+=vec3(bP.x,solY(bP)-.05,bP.y); vHaut=aH; vTeinte=vec3(b0,brut,0.); vMonde=transformed;`,
    { c: 'diffuseColor.rgb=mix(vec3(.070,.004,.006),mix(vec3(.34,.014,.012),vec3(.52,.060,.018),vTeinte.x*vTeinte.x),vHaut*vHaut*.8+.12);', e: 'totalEmissiveRadiance+=vec3(.9,.07,.02)*smoothstep(.72,1.,vHaut)*(.10+.22*pow(.5+.5*sin(temps*1.4+vTeinte.x*30.),4.));' }, { roughness: .62, envMapIntensity: .55 });
  return { grp, vert, rouge, pieds: base.uPieds.value, suivre(x, z, dist) { const s = Math.min(1.7, Math.max(.85, dist / 110)); for (const m of [vert, rouge]) m.userData.u.uCentre.value.set(x, z); vert.visible = dist < 230; } };
}

/* ---------- Arbres : tronc et nuage de feuillage découpé, éclairé comme un volume */
function texFeuilles() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 230; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 104, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 11 + R() * 11, v = 120 + R() * 135 | 0; g.save(); g.translate(x, y); g.rotate(a + (R() - .5) * 2); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .62, l, 0); g.quadraticCurveTo(0, l * .62, -l, 0); g.fill(); g.restore(); }
  /* le fond transparent garde une teinte moyenne pour éviter un liseré noir */
  const d = g.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 170; }
  const t = new THREE.DataTexture(new Uint8Array(d.data), 256, 256); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function geoArbre(type, g0) {
  let s = g0 * 7919 + 13; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; const P = [], NN = [], UV = [], K = [], ix = [];
  const carte = (x, y, z, t, cx, cy, cz, tombe) => { const o = P.length / 3, a = R() * 6.283, b = (R() - .5) * 1.5 + tombe, ux = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), uy = new THREE.Vector3(-Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b));
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = x + (ux.x * i + uy.x * j) * t, py = y + (ux.y * i + uy.y * j) * t, pz = z + (ux.z * i + uy.z * j) * t; P.push(px, py, pz); const n = new THREE.Vector3(px - cx, (py - cy) * 1.15 + .25, pz - cz).normalize(); NN.push(n.x, n.y, n.z); UV.push(i * .5 + .5, j * .5 + .5); K.push(.35 + .65 * Math.min(1, Math.hypot(px - cx, py - cy, pz - cz) / 2.6), 1); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const tige = (h, r0, r1, bx, bz) => { const o = P.length / 3, S = 6; for (let j = 0; j < 3; j++) { const t = j / 2, r = r0 + (r1 - r0) * t + (j ? 0 : r0 * .5); for (let i = 0; i <= S; i++) { const a = i / S * 6.283; P.push(Math.cos(a) * r + bx * t * t, h * t - .3, Math.sin(a) * r + bz * t * t); NN.push(Math.cos(a), 0, Math.sin(a)); UV.push(.5, .5); K.push(.5 + .5 * t, 0); } } for (let j = 0; j < 2; j++) for (let i = 0; i < S; i++) { const a = o + j * (S + 1) + i; ix.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2); } };
  if (type === 'feuillu') { tige(4.4, .42, .22, .3, .2); const lob = [[0, 6.6, 0, 2.7]]; for (let i = 0; i < 5; i++) { const a = i * 1.257 + R(), r = 1.7 + R() * .7; lob.push([Math.cos(a) * r, 4.9 + R() * 1.6, Math.sin(a) * r, 1.6 + R() * .6]); } for (const [x, y, z, r] of lob) for (let i = 0; i < r * 9; i++) { const u = R() * 2 - .8, a = R() * 6.283, q = Math.sqrt(Math.max(0, 1 - u * u)), d = r * (.62 + .38 * R()); carte(x + Math.cos(a) * q * d, y + u * d * .85, z + Math.sin(a) * q * d, .95 + R() * .45, 0, 5.4, 0, 0); } }
  else if (type === 'pin') { tige(9.2, .34, .08, 0, 0); for (let e = 0; e < 8; e++) { const y = 2 + e * 1.0, r = 2.7 * (1 - e / 8.6); const n = 9 - (e * .8 | 0); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + e, d = r * (.45 + .5 * R()); carte(Math.cos(a) * d, y - d * .28, Math.sin(a) * d, .55 + r * .30, 0, y - .9, 0, 1.0); } } carte(0, 10.1, 0, .5, 0, 9, 0, 0); }
  else { for (let i = 0; i < 26; i++) { const a = R() * 6.283, d = Math.sqrt(R()); carte(Math.cos(a) * d * 1.35, .55 + R() * 1.15 * (1 - d * .4), Math.sin(a) * d * 1.0, .62 + R() * .3, 0, .4, 0, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(ix); return g;
}

export function creerArbres(M, C, temps, niveau) {
  const R = L.alea(M.graine * 13 + 5), grp = new THREE.Group(), tex = texFeuilles(), D = 8, T = L.MONDE / D, liste = [];
  const libre = (x, z, r) => { if (L.distRoute(x, z) < 4.5 + r || Math.abs(x - L.riviereX(z)) < 14 + r || Math.hypot(x + 150, z + 140) < 24) return false; for (const b of M.batiments) if ((b.x - x) ** 2 + (b.z - z) ** 2 < (b.l * .8 + 3 + r) ** 2) return false; return true; };
  const aj = (type, x, z, s, t) => liste.push({ type, x, z, s, t, a: R() * 6.283, etat: 0 });
  const pasF = 9.5; for (let z = -515; z < 515; z += pasF) for (let x = -515; x < 515; x += pasF) { const px = x + R() * pasF, pz = z + R() * pasF, b = L.biomeEn(px, pz), q = R();
    const p = b === L.FORET ? .74 : b === L.LANDE ? .045 : b === L.MARAIS ? .06 : b === L.CRAIE ? .025 : .032; if (q > p * niveau.arbres || !libre(px, pz, 1.5)) continue; aj(b === L.LANDE || (b === L.FORET && L.BOIS.findIndex(o => Math.hypot(px - o.x, pz - o.z) < o.r * 1.1) % 2 === 0 && R() < .8) ? 'pin' : 'feuillu', px, pz, .85 + R() * .75, R()); }
  /* haies : elles suivent vraiment les limites des parcelles, avec leurs arbres de lisière */
  const pasH = 2.7; for (let z = -514; z < 514; z += pasH) for (let x = -514; x < 514; x += pasH) { const px = x + R() * pasH, pz = z + R() * pasH; if (L.biomeEn(px, pz) !== L.BOCAGE) continue; const e = parcelle(px, pz)[2]; if (e > 1.15 || R() > .82 * (.55 + niveau.arbres * .45) || !libre(px, pz, .5)) continue; if (R() < .045) aj('feuillu', px, pz, .75 + R() * .5, R()); else aj('buisson', px, pz, .95 + R() * .55, R()); }
  const VENT = `float vk=aK.y; vec3 pi=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float vt=sin(temps*1.3+pi.x*.05+pi.z*.04)+.4*sin(temps*2.9+pi.x*.3); transformed.xz+=vec2(.05,.035)*vt*position.y*.35; transformed.xz+=vk*.05*sin(temps*3.4+position.yx*4.+pi.x);`;
  const mat = greffer(new THREE.MeshStandardMaterial({ map: null, roughness: .9, side: THREE.DoubleSide, alphaTest: .5 }), 'arbre', { temps, tF: { value: tex }, tHerbe: C.tHerbe }, {
    vDecl: 'attribute vec2 aK; attribute vec2 aArbre; uniform float temps; varying vec2 vUvF; varying vec2 vK; varying vec2 vA; varying vec3 vMonde;', vPos: VENT + ' vUvF=uv; vK=aK; vA=aArbre;' + MONDE_V,
    fDecl: 'uniform sampler2D tF,tHerbe; varying vec2 vUvF,vK,vA; varying vec3 vMonde; float gT;\n' + BRUIT,
    fCouleur: `vec4 F=texture2D(tF,vUvF); float feu=step(.5,vK.y); diffuseColor.a=mix(1.,F.a*1.25,feu); if(feu>.5&&vA.y>.6&&hs1(floor(vUvF*9.))>.28) diffuseColor.a=0.;
      vec3 v1=mix(vec3(.085,.135,.030),vec3(.180,.195,.045),vA.x); v1=mix(v1,vec3(.34,.20,.045),smoothstep(.86,1.,vA.x)*.75); v1*=(.45+.85*F.g)*mix(.42,1.2,vK.x); vec3 ec=mix(vec3(.052,.038,.026),vec3(.12,.095,.068),br(vMonde.xy*vec2(5.,.9)+vMonde.z));
      float w=smoothstep(.3,.8,texture2D(tHerbe,vMonde.xz/1040.+.5).r); vec3 c=mix(ec,v1,feu); c=mix(c,vec3(.24,.014,.012)*(.35+F.g),w*.8*step(br(vMonde.xz*.9+vMonde.y*.7),.62)); c=mix(c,vec3(.012,.010,.009),smoothstep(.2,.8,vA.y)); diffuseColor.rgb=c; gT=feu*(1.-smoothstep(.2,.8,vA.y));`,
    fNormale: 'if(gl_FrontFacing==false&&vK.y>.5) normal=-normal;',
    fFin: '' });
  const prof = greffer(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, alphaTest: .5 }), 'arbre-ombre', { temps, tF: { value: tex } }, { vDecl: 'attribute vec2 aK; attribute vec2 aArbre; uniform float temps; varying vec2 vUvF; varying vec2 vK; varying vec2 vA; varying vec3 vMonde;', vPos: VENT + ' vUvF=uv; vK=aK; vA=aArbre;' + MONDE_V, fDecl: 'uniform sampler2D tF; varying vec2 vUvF,vK,vA; varying vec3 vMonde;', fAvantCoupe: 'if(vK.y>.5) diffuseColor.a=vA.y>.6?0.:texture2D(tF,vUvF).a*1.2;' });
  const geos = { feuillu: [geoArbre('feuillu', 1), geoArbre('feuillu', 2)], pin: [geoArbre('pin', 3)], buisson: [geoArbre('buisson', 4)] }, dalles = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  liste.forEach((a, i) => { const V = geos[a.type], k = a.type + (i % V.length) + '|' + Math.floor((a.x + 520) / T) + '|' + Math.floor((a.z + 520) / T); if (!dalles.has(k)) dalles.set(k, { geo: V[i % V.length], l: [] }); dalles.get(k).l.push(a); });
  const poser = (a, pente = 0, dx = 0, dz = 0) => { e.set(dz * pente, a.a, -dx * pente, 'XZY'); q.setFromEuler(e); v.set(a.x, sol(a.x, a.z) - .05, a.z); sc.set(a.s, a.s * (.9 + a.t * .25), a.s); m4.compose(v, q, sc); a.me.setMatrixAt(a.i, m4); a.me.instanceMatrix.needsUpdate = true; };
  for (const d of dalles.values()) { const g = d.geo.clone(), me = new THREE.InstancedMesh(g, mat, d.l.length), at = new THREE.InstancedBufferAttribute(new Float32Array(d.l.length * 2), 2); g.setAttribute('aArbre', at); d.l.forEach((a, i) => { a.me = me; a.i = i; at.setXY(i, a.t, 0); poser(a); }); me.customDepthMaterial = prof; me.castShadow = me.receiveShadow = true; me.computeBoundingSphere(); grp.add(me); }
  /* index spatial pour abattre et brûler sans parcourir toute la forêt */
  const cases = new Map(), CC = 16, cle = (x, z) => Math.floor(x / CC) * 1000 + Math.floor(z / CC); liste.forEach(a => { const k = cle(a.x, a.z); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(a); });
  const pres = (x, z, r, f) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = cases.get(cle(x + i * CC, z + j * CC)); if (c) for (const a of c) if ((a.x - x) ** 2 + (a.z - z) ** 2 < r * r) f(a); } };
  const chutes = [];
  return { grp, liste, abattre(x, z, r) { let n = 0; pres(x, z, r, a => { if (a.tombe) return; a.tombe = 1; const d = Math.hypot(a.x - x, a.z - z) || 1; chutes.push({ a, t: 0, dx: (a.x - x) / d, dz: (a.z - z) / d }); n++; }); return n; },
    bruler(x, z, r) { let n = 0; pres(x, z, r, a => { const at = a.me.geometry.attributes.aArbre, v = at.getY(a.i); if (v >= 1) return; const w = Math.min(1, v + .09); at.setY(a.i, w); at.needsUpdate = true; if (v < .15) n++; }); return n; },
    maj(dt) { for (let i = chutes.length - 1; i >= 0; i--) { const c = chutes[i]; c.t = Math.min(1, c.t + dt * 1.5); const k = c.t * c.t * (c.a.type === 'buisson' ? 1.2 : 1.42); poser(c.a, k, c.dx, c.dz); if (c.t >= 1) chutes.splice(i, 1); } } };
}
