// VILLE — l'île, l'eau, la lumière, les bâtiments, la circulation. Ne connaît pas les règles : elle exécute des ordres simples.
const SAISONS = {
  printemps: { nom: "Printemps", herbe: "#7fb45a", arbres: [0x7fbf56, 0xf2a9c4, 0x9ccb62, 0xf6c3d4], neige: 0, chute: [1, 0.72, 0.82] },
  ete: { nom: "Été", herbe: "#6aa84a", arbres: [0x4f9a43, 0x6bb04c, 0x3f8a4a, 0x7ab84f], neige: 0, chute: null },
  automne: { nom: "Automne", herbe: "#a3a04c", arbres: [0xd9772b, 0xe0a531, 0xb9482a, 0xc9b13d], neige: 0, chute: [0.95, 0.45, 0.12] },
  hiver: { nom: "Hiver", herbe: "#e8eef2", arbres: [0x4d7f63, 0x5d8c74, 0x47705c, 0x6d977f], neige: 0.9, chute: [1, 1, 1] },
};
const _noms = Object.keys(SAISONS);
let SAISON = SAISONS[REGLAGES.saison] || SAISONS[_noms[(Math.random() * 4) | 0]];
// heures du jour : soleil (couleur, force, azimut, hauteur), ciel haut, horizon, lumière du sol, force du ciel, eau profonde, eau claire, nuit
const HEURES = [
  { h: 0, s: 0xffddb0, f: 4.5, a: -0.95, e: 0.55, z: 0x5d9bd6, o: 0xffe0b8, b: 0x8a7a5c, c: 1.25, p: 0x1c6f8f, l: 0x63c5c4, n: 0 },
  { h: 0.2, s: 0xfff0d8, f: 4.7, a: -0.35, e: 0.95, z: 0x3f8fe0, o: 0xd5ecfa, b: 0x7c8a68, c: 1.22, p: 0x12719e, l: 0x5fd0d2, n: 0 },
  { h: 0.42, s: 0xffb765, f: 4.4, a: 0.75, e: 0.5, z: 0x5a86c8, o: 0xffd29a, b: 0x8d6f50, c: 1.15, p: 0x226a88, l: 0x7cc4b4, n: 0.08 },
  { h: 0.54, s: 0xff7a4a, f: 2.6, a: 1.15, e: 0.24, z: 0x3b4f92, o: 0xff9c74, b: 0x6b4a56, c: 0.95, p: 0x243f72, l: 0x9a7f9c, n: 0.65 },
  { h: 0.66, s: 0xc3cdf0, f: 1.25, a: -0.6, e: 0.8, z: 0x2b3350, o: 0x5b6484, b: 0x46424c, c: 0.72, p: 0x10233c, l: 0x2c5670, n: 1 },
  { h: 0.84, s: 0xc3cdf0, f: 1.25, a: -0.3, e: 0.85, z: 0x2b3350, o: 0x5b6484, b: 0x46424c, c: 0.72, p: 0x10233c, l: 0x2c5670, n: 1 },
  { h: 0.93, s: 0xffa889, f: 2.4, a: -1.2, e: 0.28, z: 0x4d6bb0, o: 0xffc0a6, b: 0x6d5a66, c: 0.95, p: 0x2b5480, l: 0x86aeb8, n: 0.5 },
];
const CIEL = { zenith: new THREE.Color(), horizon: new THREE.Color(), prof: new THREE.Color(), clair: new THREE.Color(), dir: new THREE.Vector3(0, 1, 0), nuit: 0 };
const U = { nuit: { value: 0 }, neige: { value: SAISON.neige }, T: { value: 0 }, zenith: { value: CIEL.zenith }, horizon: { value: CIEL.horizon }, prof: { value: CIEL.prof }, clair: { value: CIEL.clair },
  soleil: { value: CIEL.dir }, fsoleil: { value: new THREE.Color() }, loin: { value: 24 } };
const soleil = new THREE.DirectionalLight(0xffffff, 4), voute = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
soleil.castShadow = true; soleil.shadow.mapSize.set(NIVEAUX[niveau].omb, NIVEAUX[niveau].omb);
Object.assign(soleil.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 5, far: 55 });
soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.03; soleil.shadow.radius = 2.5;
scene.add(soleil, soleil.target, voute);
scene.fog = new THREE.Fog(0xffffff, 40, 105);
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function heure(h) {
  h = ((h % 1) + 1) % 1;
  let i = HEURES.length - 1; while (HEURES[i].h > h) i--;
  const A = HEURES[i], B = HEURES[(i + 1) % HEURES.length], k0 = (h - A.h) / ((B.h <= A.h ? 1 : B.h) - A.h), k = k0 * k0 * (3 - 2 * k0);
  const m = (q, c) => c.copy(_c1.set(A[q])).lerp(_c2.set(B[q]), k), f = (q) => lerp(A[q], B[q], k);
  m("s", soleil.color); soleil.intensity = f("f"); m("z", CIEL.zenith); m("o", CIEL.horizon); m("p", CIEL.prof); m("l", CIEL.clair);
  m("o", voute.color).lerp(CIEL.zenith, 0.35); m("b", voute.groundColor); voute.intensity = f("c") * 1.05;
  const a = f("a"), e = f("e");
  CIEL.dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e) * 0.8).normalize();
  soleil.position.copy(CIEL.dir).multiplyScalar(30);
  CIEL.nuit = U.nuit.value = f("n"); U.fsoleil.value.copy(soleil.color).multiplyScalar(soleil.intensity * 0.3);
  scene.fog.color.copy(CIEL.horizon); FX.expo = lerp(1.06, 1.4, CIEL.nuit);
}
// ── matière commune à toute la ville : couleurs sur les sommets, teinte par exemplaire, fenêtres qui s'allument, neige
const matVille = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.78, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.55 });
matVille.shadowSide = THREE.DoubleSide;
matVille.onBeforeCompile = (s) => {
  s.uniforms.uNuit = U.nuit; s.uniforms.uNeige = U.neige;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float zone;attribute float iAct;varying float vZ,vA,vR;varying vec3 vT,vL;")
    .replace("#include <color_vertex>", `vColor=color;vZ=zone;vA=iAct;vT=vec3(1.);vR=0.;vL=position;
      #ifdef USE_INSTANCING_COLOR
        vT=instanceColor;
      #endif
      #ifdef USE_INSTANCING
        vR=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);
      #endif
      if(abs(zone-1.)<.5)vColor=vT*max(.72,max(color.r,max(color.g,color.b)));`);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNuit,uNeige;varying float vZ,vA,vR;varying vec3 vT,vL;")
    .replace("#include <roughnessmap_fragment>", "bool vit=vZ>1.5&&vZ<2.5;float roughnessFactor=vit?.12:roughness;")
    .replace("#include <emissivemap_fragment>", `
      diffuseColor.rgb*=mix(.7,1.,smoothstep(0.,.22,vL.y));
      float haut=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
      if(!vit&&vZ<2.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),uNeige*smoothstep(.6,.85,haut));
      if(vit){vec3 q=floor(vL*vec3(8.3,7.1,8.3)+.5);float a=fract(sin(dot(q,vec3(12.7,31.1,7.4))+vR*61.)*437.5);
        diffuseColor.rgb*=.75;totalEmissiveRadiance+=mix(vec3(1.,.44,.1),vec3(1.,.6,.22),fract(a*7.))*uNuit*mix(.2,.72,smoothstep(.1,.75,a));}
      if(vZ>2.5)totalEmissiveRadiance+=diffuseColor.rgb*(.35+uNuit*1.3);
      totalEmissiveRadiance+=vT*vA*(.28+1.1*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.));`);
};
class Serie {
  constructor(geo, max, o = {}) {
    const g = geo.clone(); this.act = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute("iAct", this.act);
    const m = (this.m = new THREE.InstancedMesh(g, matVille, max)); this.max = max; this.n = 0; m.count = 0; m.frustumCulled = false;
    m.castShadow = o.ombre !== false; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); m.visible = false; scene.add(m);
  }
  pose(i, x, y, z, ry = 0, s = 1, sy = s, rx = 0, rz = 0) { _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz); _o.scale.set(s, sy, s); _o.updateMatrix(); this.m.setMatrixAt(i, _o.matrix); this.m.instanceMatrix.needsUpdate = true; }
  teinte(i, c) { this.m.setColorAt(i, _c1.set(c)); this.m.instanceColor.needsUpdate = true; }
  compte(n) { this.n = this.m.count = n; this.m.visible = n > 0; }
  allume(i, v) { if (this.act.array[i] !== v) { this.act.array[i] = v; this.act.needsUpdate = true; } }
}
const _o = new THREE.Object3D(), rnd = (() => { let g = 4242; return () => (g = (g * 16807) % 2147483647) / 2147483647; })();
// ── plan : 12 colonnes × 4 rangs de parcelles par joueur, deux grandes parcelles de monument de chaque côté
const LX = 9.75, LZ = 6.75, PAS = 1.1, RANG = 1.14, Z0 = 1.74;
const PARCELLES = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) PARCELLES.push({ x: (c - 5.5) * PAS, z: Z0 + r * RANG, r, c });
const LOTS = { gare: [-8.05, 2.35], cc: [8.05, 2.35], parc: [8.05, 4.95], radio: [-8.05, 4.95] };
const TEXSOL = document.createElement("canvas");
const texSol = new THREE.CanvasTexture(TEXSOL); texSol.colorSpace = THREE.SRGBColorSpace; texSol.anisotropy = 8;
function peindreSol() {
  const E = TACTILE ? 84 : 118, W = Math.round(LX * 2 * E), H = Math.round(LZ * 2 * E), g = TEXSOL.getContext("2d");
  if (TEXSOL.width !== W) { TEXSOL.width = W; TEXSOL.height = H; }
  const R = (x, z, w, d, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect((x + LX) * E, (z + LZ) * E, w * E, d * E, r * E); g.fill(); };
  R(-LX, -LZ, LX * 2, LZ * 2, "#cfc3aa"); R(-LX + 0.22, -LZ + 0.22, LX * 2 - 0.44, LZ * 2 - 0.44, SAISON.herbe, 0.8);
  const hiver = SAISON.neige > 0, dalle = hiver ? "#cdd3d8" : "#d9cdb4", joint = "rgba(90,75,50,.16)";
  for (const s of [1, -1]) {
    const zz = (z, d) => (s > 0 ? z : -z - d);
    R(-LX + 0.22, zz(0.86, 0.34), LX * 2 - 0.44, 0.34, dalle);
    for (let x = -LX + 0.22; x < LX - 0.3; x += 0.17) R(x, zz(0.86, 0.34), 0.012, 0.34, joint);
    for (let c = 0; c <= 12; c++) { const x = (c - 6) * PAS; if (c % 3 === 0) { R(x - 0.05, zz(1.2, 4.5), 0.1, 4.5, dalle); } }
    R(-6.72, zz(Z0 + RANG * 1.5 - 0.06, 0.12), 13.44, 0.12, dalle); R(-6.72, zz(5.68, 0.14), 13.44, 0.14, dalle);
    for (const x of [-6.86, 6.72]) R(x, zz(1.2, 4.62), 0.14, 4.62, dalle);
    for (const p of PARCELLES) { const z = s > 0 ? p.z : -p.z; R(p.x - 0.47, z - 0.47, 0.94, 0.94, hiver ? "rgba(255,255,255,.5)" : "rgba(255,255,220,.12)", 0.08); }
    for (const k in LOTS) R(LOTS[k][0] - 1.12, s * LOTS[k][1] - 1.0, 2.24, 2.0, dalle, 0.14);
  }
  R(-LX, -0.86, LX * 2, 1.72, "#4a5058"); R(-LX, -0.83, LX * 2, 0.03, "#e9e2cf"); R(-LX, 0.8, LX * 2, 0.03, "#e9e2cf");
  for (let x = -LX; x < LX; x += 0.62) if (Math.abs(x + 0.15) > 0.62) R(x, -0.018, 0.34, 0.036, "#f3ecd8");
  for (let i = -4; i <= 4; i++) R(-0.34, i * 0.17 - 0.05, 0.68, 0.1, "#f6f1e2");
  for (const s of [-1, 1]) R(s * 0.52 - 0.03, s < 0 ? 0.03 : -0.8, 0.06, 0.77, "#f6f1e2");
  // grain, taches et fleurs : jamais d'aplat uni
  for (let i = 0; i < 26000; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(20,30,10,.055)" : "rgba(255,255,230,.06)"; const t = 1 + rnd() * 5; g.fillRect(rnd() * W, rnd() * H, t, t); }
  if (!hiver) for (let i = 0; i < 900; i++) { const z = rnd() * LZ * 2 - LZ, x = rnd() * LX * 2 - LX; if (Math.abs(z) < 1.3 || Math.abs(z) > LZ - 0.5) continue; g.fillStyle = ["#fff6d8", "#ffd54d", "#f08fb0", "#ffffff"][i % 4]; g.fillRect((x + LX) * E, (z + LZ) * E, 3, 3); }
  texSol.needsUpdate = true;
}
const matSol = new THREE.MeshStandardMaterial({ map: texSol, roughness: 0.95, envMapIntensity: 0.3 });
matSol.onBeforeCompile = (s) => { // à nuit tombée, la chaussée prend un reflet chaud sous les lampadaires
  s.uniforms.uNuit = U.nuit;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vM;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvM=position;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNuit;varying vec3 vM;")
    .replace("#include <emissivemap_fragment>", "float ax=abs(vM.x);vec2 l=vec2(min(abs(ax-2.3),min(abs(ax-5.1),abs(ax-7.9))),abs(vM.z)-.75);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.28)*uNuit*1.1*exp(-dot(l*vec2(1.5,1.7),l*vec2(1.5,1.7)));");
};
{
  const f = new THREE.Shape(), r = 1.3; f.moveTo(-LX + r, -LZ); f.lineTo(LX - r, -LZ); f.quadraticCurveTo(LX, -LZ, LX, -LZ + r); f.lineTo(LX, LZ - r); f.quadraticCurveTo(LX, LZ, LX - r, LZ);
  f.lineTo(-LX + r, LZ); f.quadraticCurveTo(-LX, LZ, -LX, LZ - r); f.lineTo(-LX, -LZ + r); f.quadraticCurveTo(-LX, -LZ, -LX + r, -LZ);
  const haut = new THREE.ShapeGeometry(f, 12).rotateX(-Math.PI / 2), p = haut.attributes.position, uv = haut.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + LX) / (LX * 2), 1 - (p.getZ(i) + LZ) / (LZ * 2));
  const s = new THREE.Mesh(haut, matSol); s.receiveShadow = true; scene.add(s);
  const flanc = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.9, bevelEnabled: false, curveSegments: 12 }).rotateX(Math.PI / 2).translate(0, -0.004, 0),
    new THREE.MeshStandardMaterial({ color: 0xb9a888, roughness: 1 })); flanc.receiveShadow = true; scene.add(flanc);
}
// ponts, quais et mobilier fixe, en une seule géométrie
{
  const a = new Atelier();
  for (const s of [-1, 1]) {
    a.boite(s * (LX + 25), -0.12, 0, 50.1, 0.115, 2.1, T.gris).boite(s * (LX + 25), -0.005, 0, 50.1, 0.006, 1.72, 0x4a5058);
    for (let i = 0; i < 26; i++) { const x = s * (LX + 0.6 + i * 1.9); a.boite(x, 0.001, 0, 0.6, 0.004, 0.036, 0xf3ecd8); if (i % 2) a.boite(x, -1.2, 0, 0.32, 1.1, 1.7, T.pierre); }
    for (const z of [-1.0, 1.0]) { a.boite(s * (LX + 25), 0.14, z, 50, 0.03, 0.03, 0x2f7d63); for (let i = 0; i < 60; i++) a.boite(s * (LX + 0.2 + i * 0.8), 0, z, 0.035, 0.16, 0.035, 0x2f7d63); }
    for (let i = 0; i < 30; i++) a.boite(-LX + 1.5 + i * 0.57, 0, s * (LZ - 0.1), 0.07, 0.12, 0.07, T.pierre);
    a.boite(0, 0.09, s * (LZ - 0.1), LX * 2 - 2.8, 0.025, 0.03, T.fonce);
    a.boite(s * -3.4, -0.35, LZ + 0.55, 0.5, 0.08, 1.3, T.bois).boite(s * -3.4, -0.35, -LZ - 0.55, 0.5, 0.08, 1.3, T.bois);
  }
  for (const z of [-1, 1]) for (let i = 0; i < 7; i++) { const x = (i - 3) * 2.8 + 1.1; if (Math.abs(x) < 1) continue; a.boite(x, 0.07, z * 1.12, 0.26, 0.02, 0.08, T.bois).boite(x, 0.09, z * 1.155, 0.26, 0.08, 0.015, T.bois).boite(x - 0.1, 0, z * 1.12, 0.02, 0.07, 0.07, T.fonce).boite(x + 0.1, 0, z * 1.12, 0.02, 0.07, 0.07, T.fonce); }
  const fx = (nom, x, z, ry) => { const m = MODELES[nom], b = a.p.length; a.modele(nom, Math.max(m.t[0], m.t[2]) * m.e * 0.34, x, 0, z, ry); return b; };
  fx("abri", -6.7, -1.04, Math.PI / 2); fx("feu", -1.5, 0.95, 0); fx("feu", 1.5, -0.95, Math.PI);
  for (const s of [-1, 1]) for (const x of [-7.9, -5.1, -2.3, 2.3, 5.1, 7.9]) fx("lampe", x, s * 0.93, s > 0 ? Math.PI / 2 : -Math.PI / 2);
  const s = new Serie(a.fini("fixe"), 1); s.pose(0, 0, 0, 0); s.compte(1);
}
// ── eau et ciel
const NUEES = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}`;
{
  const eau = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader: `varying vec3 w;uniform vec3 zenith,horizon,prof,clair,soleil,fsoleil;uniform float T,nuit,loin;` + NUEES + `
      float vg(vec2 p){return ns(p*1.1+T*vec2(.22,.13))*.6+ns(p*2.7-T*vec2(.18,.31))*.28+ns(p*6.3+T*vec2(.5,-.2))*.12;}
      void main(){vec2 p=w.xz;float D=length(w-cameraPosition),e=.08;float h=vg(p);vec3 n=normalize(vec3((h-vg(p+vec2(e,0.)))*1.6,1.6,(h-vg(p+vec2(0.,e)))*1.6)*vec3(1.,.55,1.));
        n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(20.,90.,D)*.8));
        vec3 v=normalize(cameraPosition-w);float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);
        vec2 q=abs(p)-vec2(${LX}-1.2,${LZ}-1.2);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-1.2;
        if(d<-.05)discard;
        float c=exp(-max(d,0.)*.42);vec3 col=mix(prof,clair,c*.85+.12*h);
        vec3 r=reflect(-v,n);col=mix(col,mix(horizon,zenith,clamp(r.y*1.3,0.,1.)),f);
        col+=fsoleil*(pow(max(dot(r,soleil),0.),260.)*9.+pow(max(dot(r,soleil),0.),24.)*.14);
        float b=ns(p*3.+T*.3),o=sin(d*7.-T*1.1+b*3.);float ec=smoothstep(.16,.0,d-b*.13)+smoothstep(.75,1.,o)*smoothstep(1.6,.1,d)*.4*b;
        col=mix(col,(horizon*.5+fsoleil*.22)*1.05,clamp(ec,0.,.85));
        gl_FragColor=vec4(mix(col,horizon,smoothstep(18.,88.,D-loin)),1.);}` }));
  eau.position.y = -0.42; scene.add(eau);
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(140, 24, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;uniform vec3 zenith,horizon,soleil,fsoleil;uniform float T,nuit;` + NUEES + `
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(horizon,zenith,pow(smoothstep(0.,.55,y),.7));
        vec2 p=v.xz/(y+.12)*1.4+T*.012;float n=ns(p)*.55+ns(p*2.1)*.28+ns(p*4.4)*.17;c=mix(c,horizon*.75+fsoleil*.35+.04,smoothstep(.5,.82,n)*smoothstep(.01,.16,y)*(1.-nuit*.75));
        float s=max(dot(v,soleil),0.);c+=fsoleil*(pow(s,900.)*16.+pow(s,9.)*.16);
        vec3 q=floor(v*170.);float e=fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.);c+=step(.9975,e)*nuit*smoothstep(.05,.3,y)*1.4*(.6+.4*sin(T*2.+e*900.));
        gl_FragColor=vec4(c,1.);}` }));
  scene.add(ciel);
  // reflets : une petite photo du ciel, reprise à chaque changement d'heure
  const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(); sc.add(ciel.clone()); let rt = null;
  scene.userData.reflets = () => { const n = pm.fromScene(sc, 0.03, 1, 200); if (rt) rt.dispose(); rt = n; scene.environment = n.texture; };
}
// ── végétation : arbres sur les parcelles libres (ils laissent la place aux bâtiments), haies sur les bords
const VERT = { a: new Serie(GEO.arbre, 260), s: new Serie(GEO.sapin, 200), b: new Serie(GEO.buisson, 220) }, PLANTES = [];
{
  const plante = (t, x, z, e, lib) => PLANTES.push({ t, x, z, e, lib, k: 1, i: VERT[t].n, ry: rnd() * 6.28, c: rnd() }) && VERT[t].compte(VERT[t].n + 1);
  for (const s of [1, -1]) {
    PARCELLES.forEach((p, i) => { const n = 1 + (rnd() < 0.55); for (let k = 0; k < n; k++) plante(["a", "a", "s", "b"][(rnd() * 4) | 0], p.x + (rnd() - 0.5) * 0.6, s * p.z + (rnd() - 0.5) * 0.6, 0.75 + rnd() * 0.5, (s > 0 ? "p" : "n") + i); });
    for (const k in LOTS) for (let n = 0; n < 5; n++) plante(n % 2 ? "a" : "s", LOTS[k][0] + (rnd() - 0.5) * 1.7, s * LOTS[k][1] + (rnd() - 0.5) * 1.4, 0.8 + rnd() * 0.5, (s > 0 ? "p" : "n") + k);
    for (let i = 0; i < 26; i++) plante(rnd() < 0.6 ? "a" : "s", -LX + 1.4 + (i / 25) * (LX * 2 - 2.8) + (rnd() - 0.5) * 0.3, s * (LZ - 0.52) + (rnd() - 0.5) * 0.16, 0.8 + rnd() * 0.4);
    for (let i = 0; i < 34; i++) { const x = -LX + 0.6 + (i / 33) * (LX * 2 - 1.2); if (i % 3) plante("b", x, s * 1.29, 0.55); }
  }
}
function saison(nom) {
  if (nom) SAISON = SAISONS[nom] || SAISONS[_noms[(Math.random() * 4) | 0]];
  U.neige.value = SAISON.neige; peindreSol();
  for (const p of PLANTES) VERT[p.t].teinte(p.i, p.t === "s" ? [0x3f7f58, 0x4d8d5f, 0x356f50][(p.c * 3) | 0] : p.t === "b" ? [0x6aa650, 0x7fb35c][(p.c * 2) | 0] : SAISON.arbres[(p.c * 4) | 0]);
}
// ── bâtiments
const SERIES = {}; for (const id in CARTES) SERIES[id] = new Serie(GEO[id], 40);
const MSER = {}; for (const m of MONUMENTS) MSER[m.id] = new Serie(GEO[m.id], 2);
const MCOL = { gare: 0xe8a23a, cc: 0xe5603a, parc: 0x35b27a, radio: 0x3f82f0 };
const EXTRA = { roue: new Serie(GEO.roue, 2), nacelle: new Serie(GEO.nacelle, 24), parabole: new Serie(GEO.parabole, 2), train: new Serie(GEO.train, 4) };
for (let i = 0; i < 24; i++) EXTRA.nacelle.teinte(i, [0xe5492f, 0x3f82f0, 0xf0b83a, 0x1fb573][i % 4]);
for (let i = 0; i < 4; i++) EXTRA.train.teinte(i, i % 2 ? 0x3f82f0 : 0x1fb573);
const ECLATS = new Nuee(900, true), FUMEE = new Nuee(260, false);
const VILLE = { b: [], m: [], occ: {}, cam: { choc: 0 } };
const rebond = (t) => { if (t >= 1) return 1; const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
VILLE.vider = () => { VILLE.b.length = VILLE.m.length = 0; VILLE.occ = {}; for (const k in SERIES) SERIES[k].compte(0); for (const k in MSER) MSER[k].compte(0); for (const k in EXTRA) EXTRA[k].compte(0); };
// cote : +1 = près de la caméra (moi), −1 = en face
VILLE.construire = (cote, id, anime) => {
  const occ = (VILLE.occ[cote] ||= new Map()), frere = VILLE.b.filter((q) => q.id === id && q.cote === cote);
  let mieux = null, note = 1e9;
  PARCELLES.forEach((p, i) => { // même carte : à côté, devant ou derrière ; sinon au plus près du centre
    if (occ.has(i)) return;
    let s = Math.abs(p.x) * 0.55 + p.r * 0.95;
    if (frere.length) s = Math.min(...frere.map((q) => Math.hypot(q.x - p.x, (q.z * cote - p.z) * 0.98))) * 10 + s * 0.1;
    if (s < note) { note = s; mieux = i; }
  });
  if (mieux === null || SERIES[id].n >= SERIES[id].max) return null; // île pleine : la carte compte quand même
  const p = PARCELLES[mieux], S = SERIES[id], q = { id, cote, x: p.x, z: p.z * cote, i: S.n, t: anime ? 0 : 1, act: 0, saut: 0, lot: (cote > 0 ? "p" : "n") + mieux, h: GEO[id].boundingBox.max.y };
  occ.set(mieux, id); S.compte(S.n + 1); S.teinte(q.i, COULEURS[CARTES[id].col].hex); VILLE.b.push(q); return q;
};
VILLE.monument = (cote, id, anime) => {
  const S = MSER[id], q = { mon: id, cote, x: LOTS[id][0], z: LOTS[id][1] * cote, i: S.n, t: anime ? 0 : 1, act: 0, saut: 0, lot: (cote > 0 ? "p" : "n") + id, h: GEO[id].boundingBox.max.y };
  S.compte(S.n + 1); S.teinte(q.i, MCOL[id]); VILLE.m.push(q); return q;
};
VILLE.trouver = (cote, id) => VILLE.b.filter((q) => q.cote === cote && q.id === id);
VILLE.poussiere = (q, n = 14, r = 0.5) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 0.6 + Math.random() * 1.2; FUMEE.ajoute(q.x + Math.cos(a) * r, 0.08, q.z + Math.sin(a) * r, Math.cos(a) * v, 0.35 + Math.random() * 0.5, Math.sin(a) * v, 0.8 + Math.random() * 0.5, 0.14, 0.9, 0.84, 0.72, 0.42, 0, 3, 0.35); } };
VILLE.gerbe = (x, y, z, n, v, c, vie = 0.8, taille = 0.045, grav = 4) => { _c1.set(c); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, w = v * (0.35 + Math.random() * 0.65), e = Math.random() * 1.4 - 0.2; ECLATS.ajoute(x, y, z, Math.cos(a) * w * Math.cos(e), w * Math.sin(e) + v * 0.35, Math.sin(a) * w * Math.cos(e), vie * (0.6 + Math.random() * 0.6), taille, _c1.r * 5, _c1.g * 5, _c1.b * 5, 1, grav, 1.1); } };
VILLE.artifice = () => { const x = (Math.random() - 0.5) * 16, y = 4 + Math.random() * 2.5, z = (Math.random() - 0.5) * 9, c = [0xffb347, 0x3ddc97, 0x4f9dff, 0xff5a6e, 0xc07bff][(Math.random() * 5) | 0]; VILLE.gerbe(x, y, z, 70, 3.4, c, 1.5, 0.055, 1.1); };
function _batir(q, S, dt, base) {
  const av = q.t; if (q.t < 1) q.t = Math.min(1, q.t + dt / (q.mon ? 1.5 : 0.75));
  q.act *= Math.exp(-dt * 1.5); if (q.saut > 0) q.saut = Math.max(0, q.saut - dt * 1.9);
  const g = q.t < 1 ? rebond(borne(q.t * 1.05, 0, 1)) : 1, s = q.saut > 0 ? Math.sin(q.saut * Math.PI * 2) * q.saut * 0.16 : 0;
  if (av < 0.42 && q.t >= 0.42) { VILLE.poussiere(q, q.mon ? 46 : 16, q.mon ? 1 : 0.48); VILLE.cam.choc = Math.max(VILLE.cam.choc, q.mon ? 0.9 : 0.35); }
  const chute = q.t < 1 ? Math.pow(1 - borne(q.t / 0.42, 0, 1), 2) * (q.mon ? 3.4 : 2.2) : 0;
  S.pose(q.i, q.x, chute + Math.max(0, s) * 1.2, q.z, 0, base * (q.t < 0.42 ? borne(q.t * 6, 0, 1) : 1) * (1 - s * 0.35), base * Math.max(0.01, (q.t < 0.42 ? 1.12 : g)) * (1 + s));
  S.allume(q.i, q.act > 0.01 ? q.act : 0);
}
// ── circulation : voitures et taxis roulent à droite, s'arrêtent au passage piéton ; passants ; bateaux ; ciel
const AUTOS = [], ROUTE = { rouge: 0, t: 0 }, sV = new Serie(GEO._voiture, 14), sT = new Serie(GEO._taxi, 8), sP = new Serie(GEO.passant, 30), sB = new Serie(GEO.bateau, 7), sM = new Serie(GEO.mouette, 9, { ombre: false }), sD = new Serie(GEO.dirigeable, 1);
const PX = MODELES.voiture.e * 0.34, TX = MODELES.taxi.e * 0.34;
for (let i = 0; i < 9; i++) { const t = i % 4 === 3, S = t ? sT : sV; AUTOS.push({ S, t, i: S.n, d: i % 2 ? 1 : -1, x: -26 + i * 6.3, v: 1.5, vm: 1.5 + rnd() * 0.7 }); S.compte(S.n + 1); if (!t) S.teinte(S.n - 1, [0x3f82f0, 0xe5492f, 0xf4ecd8, 0x1fb573, 0x2f3a40, 0xf0b83a, 0x9350d8][i % 7]); }
const GENS = Array.from({ length: 26 }, (_, i) => ({ x: rnd() * 18 - 9, z: (rnd() < 0.5 ? 1 : -1) * (0.95 + rnd() * 0.16), d: rnd() < 0.5 ? 1 : -1, v: 0.16 + rnd() * 0.14, p: rnd() * 9, tr: 0 }));
GENS.forEach((g, i) => sP.teinte(i, [0xe5492f, 0x3f82f0, 0xf0b83a, 0x1fb573, 0x9350d8, 0xf4ecd8][i % 6])); sP.compte(26); sB.compte(7); sM.compte(9); sD.compte(1);
for (let i = 0; i < 7; i++) sB.teinte(i, [0xffffff, 0xe5492f, 0xffffff, 0x3f82f0, 0xf0b83a, 0xffffff, 0x1fb573][i]);
const BAT = Array.from({ length: 7 }, (_, i) => ({ r: 13.5 + (i % 4) * 3.1 + rnd() * 2, a: i * 0.9, v: (i % 2 ? 1 : -1) * (0.012 + rnd() * 0.012) }));
const NEIGE = new Nuee(320, false);
let _meteo = 0, _fumee = 0, _hRef = -1;
VILLE.maj = (dt, t, h) => {
  U.T.value = t; heure(h);
  if (Math.abs(h - _hRef) > 0.02) { _hRef = h; scene.userData.reflets(); }
  for (const q of VILLE.b) _batir(q, SERIES[q.id], dt, 1);
  for (const q of VILLE.m) _batir(q, MSER[q.mon], dt, 1);
  // plantes
  const pris = {}; for (const q of VILLE.b) pris[q.lot] = 1; for (const q of VILLE.m) pris[q.lot] = 1;
  for (const p of PLANTES) { const c = p.lib && pris[p.lib] ? 0 : 1; if (p.k !== c || !p.pose) { p.k = Math.abs(p.k - c) < 0.02 ? c : lerp(p.k, c, amorti(9, dt)); p.pose = 1; VERT[p.t].pose(p.i, p.x, 0, p.z, p.ry, Math.max(0.001, p.e * p.k)); } }
  // parties mobiles des monuments
  let nr = 0, nn = 0, np = 0, nt = 0;
  for (const q of VILLE.m) {
    const e = q.t < 0.5 ? 0.001 : borne((q.t - 0.5) * 3, 0, 1);
    if (q.mon === "parc") { const a = t * 0.22; EXTRA.roue.teinte(nr, MCOL.parc); EXTRA.roue.pose(nr++, q.x, 1.25, q.z, 0, e, e, 0, a); for (let i = 0; i < 12; i++) { const g = a + (i * Math.PI) / 6; EXTRA.nacelle.pose(nn++, q.x + Math.cos(g) * 0.98 * e, 1.25 + Math.sin(g) * 0.98 * e, q.z, 0, e); } }
    if (q.mon === "radio") { EXTRA.parabole.pose(np++, q.x + 0.42, 0.34, q.z + 0.22, t * 0.5, e); if (Math.sin(t * 3) > 0.985) ECLATS.ajoute(q.x, 3.24, q.z, 0, 0, 0, 0.7, 0.2, 3, 0.4, 0.3, 0.8, 0, 0, 1.4); }
    if (q.mon === "gare") for (let k = 0; k < 2; k++) { const c = (t * 0.07 + k * 0.5) % 1, u = c < 0.4 ? -1 + Math.pow(1 - c / 0.4, 2) * -0 : 0, x = Math.sin(c * 6.283) * 0.42; EXTRA.train.pose(nt++, q.x + x * (k ? -1 : 1), 0.03, q.z - (k ? 0.52 : 0.2), k ? Math.PI : 0, e); }
  }
  EXTRA.roue.compte(nr); EXTRA.nacelle.compte(nn); EXTRA.parabole.compte(np); EXTRA.train.compte(nt);
  // feu : vert 9 s, rouge 4 s ; les dés arrêtent la circulation
  ROUTE.t += dt; const rouge = ROUTE.rouge > 0 || ROUTE.t % 13 > 9; ROUTE.rouge = Math.max(0, ROUTE.rouge - dt);
  for (const v of AUTOS) {
    let libre = 9; for (const o of AUTOS) if (o !== v && o.d === v.d) { const g = (o.x - v.x) * v.d; if (g > 0) libre = Math.min(libre, g - 1.75); }
    const ligne = ROUTE.rouge > 0 ? -2.1 : -0.75, avant = ligne - v.x * v.d; if (rouge && avant > -0.12) libre = Math.min(libre, avant);
    v.v += (borne(libre * 1.5, 0, v.vm * (ROUTE.rouge > 0 && Math.abs(v.x) < 2 ? 2.4 : 1)) - v.v) * amorti(libre < 1.5 ? 7 : 2, dt); v.x += v.v * v.d * dt; if (v.x * v.d > 34) v.x = -34 * v.d;
    v.S.pose(v.i, v.x, 0.005, v.d * 0.42, (v.t ? -1 : 1) * v.d * Math.PI / 2, v.t ? TX : PX);
  }
  GENS.forEach((g, i) => {
    if (g.tr) { g.z += g.tr * 0.42 * dt; if (Math.abs(g.z) > 0.97) g.tr = 0; }
    else { g.x += g.d * g.v * dt; if (Math.abs(g.x) > 9.2) g.d *= -1; if (rouge && ROUTE.rouge <= 0 && ROUTE.t % 13 < 11 && Math.abs(g.x) < 0.24 && !g.fait) { g.tr = -Math.sign(g.z); g.fait = 1; } if (Math.abs(g.x) > 1) g.fait = 0; }
    sP.pose(i, g.x, Math.abs(Math.sin(t * 9 + g.p)) * 0.014, g.z, g.tr ? (g.tr > 0 ? 0 : Math.PI) : (g.d * Math.PI) / 2, 1.15);
  });
  BAT.forEach((b, i) => { b.a += b.v * dt; const x = Math.cos(b.a) * b.r * 1.35, z = Math.sin(b.a) * b.r * 0.95 + (Math.abs(Math.sin(b.a)) < 0.13 ? 0 : 0); sB.pose(i, x, -0.46 + Math.sin(t * 1.1 + i) * 0.03, z, -b.a - (b.v > 0 ? 1.57 : -1.57), Math.abs(z) < 1.9 ? 0.001 : 1.5, undefined, Math.sin(t * 0.9 + i) * 0.05); });
  for (let i = 0; i < 9; i++) { const a = t * 0.16 + i * 0.13 + (i > 4 ? 3 : 0), r = 9 + (i % 5) * 0.55; sM.pose(i, Math.cos(a) * r, 3.3 + Math.sin(t * 0.7 + i) * 0.3, Math.sin(a) * r * 0.7, -a, 0.75, 0.3 + Math.abs(Math.sin(t * 5 + i * 1.7)) * 2.6); }
  { const a = t * 0.035 + 2.2; sD.pose(0, Math.cos(a) * 15, 4.6 + Math.sin(t * 0.4) * 0.2, Math.sin(a) * 3.5 - 14, -a - Math.PI / 2, 0.95); }
  // fumées d'usine, météo
  _fumee += dt; if (_fumee > 0.16) { _fumee = 0; for (const q of VILLE.b) if (q.id === "usine_gerbet" && q.t >= 1) FUMEE.ajoute(q.x + (Math.random() < 0.5 ? 0.12 : 0.32), 0.95, q.z - 0.28, 0.12, 0.42, 0.02, 2.6, 0.05, 0.85, 0.85, 0.88, 0.3, 0, 0.3, 0.12); }
  if (SAISON.chute) { _meteo += dt * (SAISON.neige ? 60 : 12); const [r, g, b] = SAISON.chute, k = lerp(1, 0.4, CIEL.nuit); while (_meteo > 1) { _meteo--; NEIGE.ajoute(Math.random() * 26 - 13, 5 + Math.random() * 3, Math.random() * 18 - 9, 0.35 + Math.random() * 0.3, SAISON.neige ? -1.5 : -0.8, 0.12, 5, SAISON.neige ? 0.028 : 0.036, r * k, g * k, b * k, 0.95); } }
  ECLATS.tick(dt); FUMEE.tick(dt); NEIGE.tick(dt);
};
