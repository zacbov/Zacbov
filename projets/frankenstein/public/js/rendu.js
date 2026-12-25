'use strict';
/* =======================================================================
   RENDU — chaîne d'image de Frankenstein's Lab (Three.js r180)
   -----------------------------------------------------------------------
   1. la scène est dessinée en HDR linéaire dans une cible MSAA + profondeur
   2. occlusion ambiante en demi-résolution, puis flou guidé par la profondeur
   3. bloom (5 niveaux) sur les seules hautes lumières
   4. composition : occlusion, brume au sol, bloom, courbe de tons, étalonnage
   5. étiquettes et jauges par-dessus, nettes, jamais étalonnées ni floutées
   La résolution interne (1 à 4) s'adapte toute seule au temps par image ;
   l'interface, elle, reste toujours en pleine résolution.
   Paramètres d'URL : ?ao=0 ?bloom=0 ?brume=0 ?qualite=haute|moyenne|economie ?adapt=0
   ======================================================================= */
const COUCHE_SURCOUCHE = 1;           // étiquettes, jauges, badges
function surcouche(o) { o.layers.set(COUCHE_SURCOUCHE); return o; }

const NIVEAUX_QUALITE = {
  haute:    { nom: 'élevée',  msaa: 4, ao: true,  bloom: true, brume: true,  ombres: 2048, echelle: 1,    dprMax: 2 },
  moyenne:  { nom: 'moyenne', msaa: 2, ao: true,  bloom: true, brume: true,  ombres: 2048, echelle: 0.85, dprMax: 1.25 },
  economie: { nom: 'économe', msaa: 0, ao: false, bloom: true, brume: false, ombres: 1024, echelle: 0.75, dprMax: 1 }
};

function creerRendu(renderer) {
  const url = new URLSearchParams(location.search);
  const coupe = (n) => url.get(n) === '0';
  const R = window.REGLAGES_RENDU || {};
  const v2 = () => new THREE.Vector2();
  renderer.autoClear = false;
  renderer.toneMapping = THREE.NoToneMapping;

  const sommet = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const passe = (uniforms, fragmentShader) => new THREE.ShaderMaterial({
    uniforms, fragmentShader, vertexShader: sommet, depthTest: false, depthWrite: false
  });
  const sceneQuad = new THREE.Scene();
  const camQuad = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  sceneQuad.add(quad);
  function dessiner(materiau, cible) {
    quad.material = materiau;
    renderer.setRenderTarget(cible);
    renderer.render(sceneQuad, camQuad);
  }

  /* ---------------------- Occlusion ambiante ---------------------- */
  const PROF = `
    uniform sampler2D tProf; uniform mat4 invProj;
    vec3 vueDe(vec2 uv){ float d = texture2D(tProf, uv).r;
      vec4 p = invProj * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;
  const mAO = passe({
    tProf: { value: null }, invProj: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() },
    texel: { value: v2() }, rayon: { value: 0.55 }, force: { value: 1.15 }
  }, `varying vec2 vUv; uniform mat4 proj; uniform vec2 texel; uniform float rayon, force; ${PROF}
    void main(){
      if (texture2D(tProf, vUv).r >= 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec3 p = vueDe(vUv);
      vec3 xp = vueDe(vUv + vec2(texel.x, 0.0)) - p, xm = p - vueDe(vUv - vec2(texel.x, 0.0));
      vec3 yp = vueDe(vUv + vec2(0.0, texel.y)) - p, ym = p - vueDe(vUv - vec2(0.0, texel.y));
      vec3 n = normalize(cross(abs(xp.z) < abs(xm.z) ? xp : xm, abs(yp.z) < abs(ym.z) ? yp : ym));
      vec2 px = floor(gl_FragCoord.xy);
      // trame ordonnée 4x4 : le flou qui suit l'efface proprement (leçon de Pharma Cook)
      float a0 = (mod(px.x, 4.0) + 4.0 * mod(px.y, 4.0)) * 0.3926991;
      float occ = 0.0;
      for (int i = 0; i < 12; i++) {
        float f = (float(i) + 0.5) / 12.0, a = a0 + float(i) * 2.39996;
        float r = rayon * sqrt(f), z = sqrt(1.0 - f * 0.8);
        vec3 h = vec3(cos(a) * sqrt(f), sin(a) * sqrt(f), z);
        vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
        vec3 q = p + (t * h.x + cross(n, t) * h.y + n * h.z) * r;
        vec4 c = proj * vec4(q, 1.0); vec2 u = c.xy / c.w * 0.5 + 0.5;
        float dz = vueDe(u).z - q.z;
        occ += step(0.025, dz) * smoothstep(0.0, 1.0, rayon / max(abs(p.z - vueDe(u).z), 1e-4));
      }
      gl_FragColor = vec4(vec3(clamp(1.0 - occ / 12.0 * force, 0.0, 1.0)), 1.0);
    }`);
  const mFlou = passe({
    tOcc: { value: null }, tProf: { value: null }, invProj: mAO.uniforms.invProj, texel: { value: v2() }
  }, `varying vec2 vUv; uniform sampler2D tOcc; uniform vec2 texel; ${PROF}
    void main(){
      float z = vueDe(vUv).z, s = 0.0, w = 0.0;
      for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
        vec2 u = vUv + (vec2(float(x), float(y)) + 0.5) * texel;
        float k = exp(-abs(vueDe(u).z - z) * 6.0) + 1e-4;
        s += texture2D(tOcc, u).r * k; w += k;
      }
      gl_FragColor = vec4(vec3(s / w), 1.0);
    }`);

  /* ----------------------------- Bloom ----------------------------- */
  const mDesc = passe({ t: { value: null }, texel: { value: v2() }, premier: { value: 0 }, seuil: { value: 1.0 } },
    `varying vec2 vUv; uniform sampler2D t; uniform vec2 texel; uniform float premier, seuil;
     vec3 lire(vec2 o){ vec3 c = min(texture2D(t, vUv + o * texel).rgb, vec3(24.0));
       if (premier > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(seuil * 0.7, seuil * 1.9, l); c /= 1.0 + l * 0.25; }
       return c; }
     void main(){
       vec3 c = lire(vec2(0.0)) * 0.25;
       c += (lire(vec2(-1.0)) + lire(vec2(1.0, -1.0)) + lire(vec2(-1.0, 1.0)) + lire(vec2(1.0))) * 0.1875;
       gl_FragColor = vec4(c, 1.0); }`);
  const mMont = passe({ t: { value: null }, texel: { value: v2() } },
    `varying vec2 vUv; uniform sampler2D t; uniform vec2 texel;
     void main(){ vec3 c = vec3(0.0);
       for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
         float w = (2.0 - abs(float(x))) * (2.0 - abs(float(y))) / 16.0;
         c += texture2D(t, vUv + vec2(float(x), float(y)) * texel).rgb * w; }
       gl_FragColor = vec4(c, 1.0); }`);
  mMont.blending = THREE.AdditiveBlending; mMont.transparent = true;

  /* -------------------------- Composition -------------------------- */
  const U = {
    tCoul: { value: null }, tProf: { value: null }, tAO: { value: null }, tBloom: { value: null },
    invProj: mAO.uniforms.invProj, invVue: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() },
    temps: { value: 0 }, exposition: { value: 1 }, avecAO: { value: 1 }, forceBloom: { value: 0.55 },
    brume: { value: 0.6 }, brumeCoul: { value: new THREE.Color(0x26324a) }, brumeHaut: { value: 0.7 }, brumeDedans: { value: 0.18 },
    monde: { value: new THREE.Vector2(21, 10) }, eclair: { value: 0 },
    ombresT: { value: new THREE.Color(0.9, 0.95, 1.1) }, hautesT: { value: new THREE.Color(1.06, 1.0, 0.92) },
    saturation: { value: 1.12 }, vignette: { value: 0.34 }, grain: { value: 0.022 }, alarme: { value: 0 }
  };
  const mComp = passe(U, `
    varying vec2 vUv; uniform sampler2D tCoul, tAO, tBloom; uniform mat4 invVue;
    uniform vec3 camPos, brumeCoul, ombresT, hautesT; uniform vec2 monde;
    uniform float temps, exposition, avecAO, forceBloom, brume, brumeHaut, brumeDedans, eclair, saturation, vignette, grain, alarme;
    ${PROF}
    float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ return bruit(p) * 0.55 + bruit(p * 2.1 + 7.0) * 0.3 + bruit(p * 4.3 + 19.0) * 0.15; }
    vec3 aces(vec3 c){
      c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
      c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
      return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }
    void main(){
      vec3 c = texture2D(tCoul, vUv).rgb;
      float d = texture2D(tProf, vUv).r;
      if (avecAO > 0.5) {
        float ao = texture2D(tAO, vUv).r, l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        ao = mix(ao, 1.0, smoothstep(0.6, 2.2, l));             // l'occlusion ne salit pas les lumières
        c *= mix(vec3(0.05, 0.05, 0.10), vec3(1.0), ao);
      }
      // Brume au sol : quelques pas entre le haut de la nappe et la surface
      if (brume > 0.001) {
        vec4 w4 = invVue * vec4(vueDe(vUv), 1.0); vec3 w = w4.xyz;
        vec3 dir = normalize(w - camPos);
        if (w.y < brumeHaut) {
          float y0 = max(w.y, -0.3), t = 0.0;
          for (int i = 0; i < 4; i++) {
            float y = mix(brumeHaut, y0, (float(i) + 0.5) / 4.0);
            vec3 q = w - dir * ((y - w.y) / dir.y) * -1.0;
            float hors = smoothstep(-0.2, 1.6, max(max(-q.x, q.x - monde.x), max(-q.z, q.z - monde.y)));
            float n = fbm(q.xz * 0.42 + vec2(temps * 0.09, temps * 0.035) + y * 0.6);
            t += smoothstep(0.32, 0.85, n) * mix(brumeDedans, 1.0, hors) * (1.0 - y / brumeHaut * 0.7);
          }
          t *= (brumeHaut - y0) * brume * 0.55;
          c = mix(c, brumeCoul * (1.0 + eclair * 3.0), 1.0 - exp(-t));
        }
      }
      c += texture2D(tBloom, vUv).rgb * forceBloom;
      c *= exposition * (1.0 + eclair * 0.55);
      c = aces(c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, saturation);
      c *= mix(ombresT, hautesT, smoothstep(0.05, 0.75, l));
      vec2 q = vUv - 0.5; float v = smoothstep(0.35, 0.95, length(q * vec2(1.05, 1.0)) * 1.25);
      c *= 1.0 - v * vignette;
      c = mix(c, c * vec3(1.25, 0.45, 0.42), v * alarme);      // liseré rouge quand la créature rôde
      c = clamp(c, 0.0, 1.0);
      c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      float g = h2(gl_FragCoord.xy + fract(temps) * 61.0) - 0.5;
      c += g * (grain * (1.0 - l) + 1.0 / 255.0);
      gl_FragColor = vec4(c, 1.0);
    }`);
  mComp.toneMapped = false;

  /* ------------------------ Cibles et qualité ----------------------- */
  let rtHDR = null, rtOcc = null, rtFlou = null, mips = [], ok = true;
  let nomNiveau = 'haute', echelleDyn = 1, largeur = 2, hauteur = 2;
  const q = () => NIVEAUX_QUALITE[nomNiveau];

  function dimensionner() {
    [rtHDR, rtOcc, rtFlou, ...mips].forEach(r => { if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } });
    const ech = q().echelle * echelleDyn;
    const l = Math.max(4, Math.round(renderer.domElement.width * ech));
    const h = Math.max(4, Math.round(renderer.domElement.height * ech));
    largeur = l; hauteur = h;
    const hdr = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    rtHDR = new THREE.WebGLRenderTarget(l, h, { ...hdr, samples: q().msaa, depthBuffer: true });
    rtHDR.depthTexture = new THREE.DepthTexture(l, h);
    const l2 = Math.max(2, l >> 1), h2 = Math.max(2, h >> 1);
    const oct = { ...hdr, type: THREE.UnsignedByteType };
    rtOcc = new THREE.WebGLRenderTarget(l2, h2, oct);
    rtFlou = new THREE.WebGLRenderTarget(l2, h2, oct);
    mips = [];
    for (let i = 0, a = l2, b = h2; i < 5 && a > 8 && b > 8; i++, a >>= 1, b >>= 1) mips.push(new THREE.WebGLRenderTarget(a, b, hdr));
    mAO.uniforms.tProf.value = mFlou.uniforms.tProf.value = U.tProf.value = rtHDR.depthTexture;
    mAO.uniforms.texel.value.set(1 / l2, 1 / h2); mFlou.uniforms.texel.value.set(1 / l2, 1 / h2);
    mFlou.uniforms.tOcc.value = rtOcc.texture;
    U.tCoul.value = rtHDR.texture; U.tAO.value = rtFlou.texture; U.tBloom.value = mips[0].texture;
  }

  /* Résolution dynamique : baisse vite, remonte prudemment (délai doublé à
     chaque baisse) pour que l'image ne « pompe » pas. */
  const adapt = { n: 0, somme: 0, attente: 0, delai: 6, debut: 3.5, planchers: 0, actif: !coupe('adapt'), ms: 0 };
  function adapter(dt) {
    if (!adapt.actif || document.hidden) return;
    if (adapt.debut > 0) { adapt.debut -= dt; return; }
    adapt.attente -= dt; adapt.n++; adapt.somme += dt * 1000;
    if (adapt.n < 45) return;
    const m = adapt.ms = adapt.somme / adapt.n; adapt.n = 0; adapt.somme = 0;
    if (m > 21.5 && echelleDyn > 0.6) {
      echelleDyn = Math.max(0.6, echelleDyn - (m > 30 ? 0.2 : 0.1));
      adapt.delai = Math.min(60, adapt.delai * 2); adapt.attente = adapt.delai; dimensionner();
    } else if (m > 26 && echelleDyn <= 0.6) {
      if (++adapt.planchers >= 2) {
        adapt.planchers = 0;
        const suite = { haute: 'moyenne', moyenne: 'economie' }[nomNiveau];
        if (suite) { api.niveau(suite, true); echelleDyn = 0.85; dimensionner(); }
      }
    } else if (m < 17.4 && echelleDyn < 1 && adapt.attente <= 0) {
      echelleDyn = Math.min(1, echelleDyn + 0.1); adapt.attente = adapt.delai; dimensionner();
    }
  }

  /* Reflets d'ambiance : un petit ciel par chapitre, capturé une fois */
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envCourant = null;
  function environnement(haut, horizon, bas, force) {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { a: { value: new THREE.Color(haut) }, b: { value: new THREE.Color(horizon) }, c: { value: new THREE.Color(bas) } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 p; uniform vec3 a, b, c; void main(){ float y = normalize(p).y; gl_FragColor = vec4(y > 0.0 ? mix(b, a, pow(y, 0.6)) : mix(b, c, pow(-y, 0.5)), 1.0); }'
    })));
    // Deux « fenêtres » lumineuses : ce sont elles qu'on voit briller dans le cuivre et le verre
    [[-9, 9, -6, 5], [10, 7, 4, 3]].forEach(([x, y, z, f]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(horizon).multiplyScalar(f), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    });
    const rt = pmrem.fromScene(s, 0.03);
    s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    if (envCourant) envCourant.dispose();
    envCourant = rt;
    return { texture: rt.texture, force: force };
  }

  const api = {
    U: U, adapt: adapt, environnement: environnement,
    dimensionner: () => { try { dimensionner(); } catch (e) { ok = false; console.warn('Rendu simplifié :', e); } },
    nomNiveau: () => nomNiveau, echelle: () => q().echelle * echelleDyn, taille: () => largeur + '×' + hauteur,
    niveau(n, auto) {
      if (!NIVEAUX_QUALITE[n]) return;
      nomNiveau = n;
      if (!auto) { echelleDyn = 1; adapt.debut = 2; }
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q().dprMax));
      renderer.setSize(innerWidth, innerHeight);
      api.dimensionner();
      if (api.surNiveau) api.surNiveau(q());
    },
    image(scene, camera, dt) {
      adapter(dt);
      U.temps.value += dt;
      camera.layers.set(0);
      if (!ok) {     // filet de sécurité : rendu direct
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera);
      } else {
        const N = q();
        renderer.setRenderTarget(rtHDR); renderer.clear(); renderer.render(scene, camera);
        api.appels = renderer.info.render.calls; api.triangles = renderer.info.render.triangles;
        mAO.uniforms.invProj.value.copy(camera.projectionMatrixInverse);
        mAO.uniforms.proj.value.copy(camera.projectionMatrix);
        U.invVue.value.copy(camera.matrixWorld); U.camPos.value.setFromMatrixPosition(camera.matrixWorld);
        U.avecAO.value = N.ao && !coupe('ao') ? 1 : 0;
        if (U.avecAO.value) { dessiner(mAO, rtOcc); dessiner(mFlou, rtFlou); }
        const fb = N.bloom && !coupe('bloom') ? 1 : 0;
        if (fb) {
          for (let i = 0; i < mips.length; i++) {
            const src = i ? mips[i - 1] : rtHDR;
            mDesc.uniforms.t.value = src.texture; mDesc.uniforms.premier.value = i ? 0 : 1;
            mDesc.uniforms.texel.value.set(1 / src.width, 1 / src.height);
            dessiner(mDesc, mips[i]);
          }
          for (let i = mips.length - 1; i > 0; i--) {
            mMont.uniforms.t.value = mips[i].texture;
            mMont.uniforms.texel.value.set(1 / mips[i].width, 1 / mips[i].height);
            dessiner(mMont, mips[i - 1]);
          }
        }
        U.forceBloom.value = fb * (R.bloom === undefined ? 0.5 : R.bloom);
        const b = U.brume.value; if (!N.brume || coupe('brume')) U.brume.value = 0;
        dessiner(mComp, null);
        U.brume.value = b;
      }
      // Interface dans le monde (étiquettes, jauges) : par-dessus, à pleine résolution
      const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
      renderer.setRenderTarget(null);
      camera.layers.set(COUCHE_SURCOUCHE);
      renderer.render(scene, camera);
      camera.layers.set(0);
      renderer.toneMapping = tm;
    }
  };
  return api;
}

/* =======================================================================
   MATIÈRE — un seul matériau pour tout le décor fixe
   Couleur, rugosité, métal et lueur sont rangés dans les sommets : on peut
   donc fusionner des centaines d'objets en un seul appel de dessin. L'usure
   (teinte, rugosité, micro-relief) est calculée dans le shader : pas une
   seule image à télécharger, et jamais de pixel visible.
   ======================================================================= */
const GLSL_BRUIT3 = `
  float hB(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float nB(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hB(i), hB(i + vec3(1,0,0)), f.x), mix(hB(i + vec3(0,1,0)), hB(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hB(i + vec3(0,0,1)), hB(i + vec3(1,0,1)), f.x), mix(hB(i + vec3(0,1,1)), hB(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
function patiner(m, options) {
  const o = Object.assign({ usure: 1, liseré: 0, sommets: false }, options);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPat;' + (o.sommets ? '\nattribute vec3 aRM; varying vec3 vRM;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat = position;' + (o.sommets ? '\nvRM = aRM;' : '') +
        '\n#ifdef USE_INSTANCING\n vPat += instanceMatrix[3].xyz;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPat;' + (o.sommets ? ' varying vec3 vRM;' : '') + GLSL_BRUIT3)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pA = nB(vPat * 3.3) * 0.65 + nB(vPat * 8.7) * 0.35, pB = nB(vPat * 21.0);
        diffuseColor.rgb *= 1.0 + ((pA - 0.5) * 0.52 + (pB - 0.5) * 0.16) * ${o.usure.toFixed(2)};`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${o.sommets ? 'roughnessFactor = vRM.x;' : ''}
        roughnessFactor = clamp(roughnessFactor + (pA - 0.5) * 0.35 * ${o.usure.toFixed(2)}, 0.06, 1.0);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + (o.sommets ? '\nmetalnessFactor = vRM.y;' : ''))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1), hh = (pA * 0.05 + pB * 0.012) * ${o.usure.toFixed(2)};
          normal = normalize(abs(det) * normal - sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' +
        (o.sommets ? '\ntotalEmissiveRadiance += diffuseColor.rgb * vRM.z;' : ''))
      .replace('#include <opaque_fragment>', (o.liseré ? `{ float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
          outgoingLight += (diffuseColor.rgb * 0.8 + 0.2) * fr * ${o.liseré.toFixed(2)}; }` : '') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'patine|' + o.usure + '|' + o.liseré + '|' + o.sommets;
  return m;
}
const MAT_FUSION = patiner(new THREE.MeshStandardMaterial({ vertexColors: true }), { sommets: true });
const MAT_FUSION_PERSO = patiner(new THREE.MeshStandardMaterial({ vertexColors: true }), { sommets: true, usure: 0.35, liseré: 0.35 });
MAT_FUSION.userData.partage = MAT_FUSION_PERSO.userData.partage = true;

/* Fusionne tout ce qui est fixe sous `racine`. Restent à part : les objets
   marqués userData.vif (animés), transparents, texturés, et les matières
   marquées userData.unique (tenues recolorables), regroupées entre elles. */
function fusionner(racine, materiau) {
  const cible = materiau || MAT_FUSION;
  racine.updateMatrixWorld(true);
  const inv = racine.matrixWorld.clone().invert(), lots = new Map(), aRetirer = [];
  (function visite(o) {
    if (o !== racine && (o.userData.vif || !o.visible)) return;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material)) {
      const m = o.material, std = m.isMeshStandardMaterial && !m.map && !m.transparent && m.side === THREE.FrontSide;
      if (std || m.userData.lueur) {
        const cle = m.userData.unique ? m : cible;
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        Object.keys(g.attributes).forEach(k => { if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); });
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        const n = g.attributes.position.count;
        if (cle === cible) {
          const c = new Float32Array(n * 3), rm = new Float32Array(n * 3), lu = m.userData.lueur || 0;
          for (let i = 0; i < n; i++) {
            c[i * 3] = m.color.r; c[i * 3 + 1] = m.color.g; c[i * 3 + 2] = m.color.b;
            rm[i * 3] = m.roughness === undefined ? 1 : m.roughness; rm[i * 3 + 1] = m.metalness || 0; rm[i * 3 + 2] = lu;
          }
          g.setAttribute('color', new THREE.BufferAttribute(c, 3));
          g.setAttribute('aRM', new THREE.BufferAttribute(rm, 3));
        }
        if (!lots.has(cle)) lots.set(cle, []);
        lots.get(cle).push(g); aRetirer.push(o);
      }
    }
    o.children.slice().forEach(visite);
  })(racine);
  aRetirer.forEach(o => { while (o.children.length) o.parent.add(o.children[0]); o.parent.remove(o); o.geometry.dispose(); });
  lots.forEach((gs, m) => {
    const f = new THREE.Mesh(THREE.mergeGeometries(gs, false), m);
    f.castShadow = f.receiveShadow = true;
    gs.forEach(g => g.dispose());
    racine.add(f);
  });
  return racine;
}
