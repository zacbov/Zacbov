# GAME_BLUEPRINT — base de travail pour nos jeux 3D dans le navigateur

Version 1, 25 décembre 2026. Tiré du code de **Pharma of the Dead** (POTD, version 4) et de **Pharma Kart à la faculté** (version du 24 décembre).

**Repères utilisés**
- **[CODE]** : relu dans le code des deux jeux.
- **[MESURÉ]** : mesuré par un test.
- **[CONSEIL]** : recommandation, pas encore éprouvée dans nos jeux.

**Limite à connaître.** Les 60 images par seconde n'ont jamais été mesurées sur une vraie carte graphique, ni pour POTD, ni pour le Kart : les tests ont tourné sans carte graphique. Ce document donne les moyens d'atteindre 60 i/s. Seule la touche `I` sur ta machine le prouve, dès la phase 1.

## 0. Instructions pour l'IA (à garder dans tout contexte)

1. Livrer un seul fichier HTML, jouable hors ligne, sans requête externe. Interface en français.
2. Travailler dans des petits fichiers `src/*.js` assemblés par `construire.py`. Ne jamais lire ni modifier le HTML assemblé.
3. Séparer : `jeu.js` calcule (ni THREE, ni DOM, ni son), `vue.js` dessine, `sons.js` joue, `entrees.js` lit les commandes.
4. Calculer à pas fixe, dessiner avec interpolation. Aucune vitesse « par image ».
5. Ne rien créer pendant la partie : réserves, tableaux typés, vecteurs réutilisés.
6. Mettre chaque valeur réglable dans `reglages.js`, avec son rôle, ses valeurs conseillées et son effet.
7. Faire des modifications ciblées. Ne pas réécrire un fichier pour changer dix lignes.
8. Lancer `construire.py` puis `essai.py` avant de dire « c'est fait ». Dire ce qui n'a pas été vérifié.
9. Avant toute ressource externe, vérifier la licence et remplir `SOURCES.md` (nom et lien, type, licence, rôle). Écrire « Licence à vérifier » si elle n'est pas confirmée.
10. Au début d'un projet, chercher des ressources sur GitHub et Hugging Face, en séparant « vérifié » et « à vérifier ».
11. Vérifier dans la documentation toute fonction Three.js incertaine, pour la version exacte du projet (section 5).

**Quelle section donner à l'IA, et quand**

| Moment | Sections à donner |
|---|---|
| Création du projet | Sections 0, 1.1 à 1.4, 2 et 3, avec le dossier `squelette-jeu` déjà copié. Sans le dossier : tout le document, une seule fois |
| Ajout ou correction courante | Section 0 et `ETAT.md` (section 4) |
| Travail sur l'image, la caméra ou le ressenti | Section 0 et section 2 |
| Baisse de fluidité | Sections 0, 2.6 et 2.7 |
| Changement de version de Three.js | Sections 0 et 5 |

---

## 1. Stack technique et architecture de référence

### 1.1 La stack des deux jeux [CODE]

| Domaine | POTD | Kart |
|---|---|---|
| Genre | Première personne, seul | Course, 1 à 4 joueurs, adversaires, à distance |
| Moteur | Three.js **r160**, inclus dans le fichier, WebGL 2 | Three.js **r160**, chargé depuis jsDelivr dans la version en ligne (donc pas hors ligne : à ne pas recopier) |
| Construction | 9 fichiers JS et `construire.py` | Un fichier HTML et ses ressources, version « un seul fichier » |
| Boucle | `requestAnimationFrame`, `dt` variable plafonné à 0,05 s | Idem, plus un Worker qui continue la course si l'onglet de l'hôte est caché |
| États | `MODE` : titre, planque, sortie, pause, fin, bilan | `raceState` : waiting, countdown, racing, done |
| Lumière | Calculée d'avance (Embree, Python) : 2 cartes, nuit et lampes, plus des sondes pour les personnages | Calculée d'avance (Blender Cycles), stockée sur les sommets |
| Ombres | Aucune carte d'ombre permanente. Torche : une seule. Ailleurs : taches de contact | Aucune. Taches de contact |
| Reflets | Cube photographié autour du joueur, une face par image | Miroir du sol à définition réduite, plus des sondes fixes |
| Image finale | HDR demi-flottant, MSAA, halos, AgX, étalonnage, grain | Idem, plus flou de vitesse |
| Visibilité | Table calculée d'avance : ce que l'on voit depuis chaque point | Liste de zones visibles depuis chaque zone |
| Collisions | Carte de distance aux murs, glissement ; arbre de boîtes (BVH) pour les tirs | Carte de distance aux bords, deux cercles par véhicule |
| Chemins | Réseau de points tous les 35 cm, champ de distance | Ligne de course avec vitesse conseillée |
| Son | Web Audio, tout fabriqué par le code, position dans l'espace, réverbération | Moteur à deux oscillateurs, klaxon |
| Commandes | Clavier, souris capturée | Clavier, téléphone en manette, inclinaison, tactile |
| Réseau | Aucun | WebSocket par un relais ; l'hôte calcule tout |
| Interface | HTML et CSS par-dessus le canvas | Idem |

**Mesures** [MESURÉ, sans carte graphique, donc sans valeur de fluidité]

| Relevé | Valeur |
|---|---|
| POTD, six lieux, par image | 137 à 452 appels de dessin, 0,50 à 1,97 million de triangles |
| Kart, secteur témoin du 22 décembre, 4 joueurs | 2 415 appels en moyenne avant regroupement, 1 091 après |
| Kart, décor sur ordinateur puis sur téléphone | 872 000 puis 295 000 triangles |
| Taille du fichier | POTD 18,7 Mo ; Kart 29,3 Mo |

### 1.2 Ce que le squelette change par rapport aux deux jeux

- **Pas fixe et interpolation.** Les deux jeux avancent avec un `dt` variable. Cela fonctionne, mais la physique dépend un peu de la cadence. Un nouveau jeu part à pas fixe de 1/60 s.
- **Lissage exact.** Remplacer `v += (cible - v) * Math.min(1, k*dt)` par `1 - Math.exp(-k*dt)`. À `k` égal, le ressenti est presque le même, sans dépendre de la cadence.
- **Vraies réserves.** Les deux jeux plafonnent leurs particules mais créent un objet à chacune. Le squelette utilise des tableaux typés.

### 1.3 Architecture

```mermaid
flowchart LR
  E[entrees.js] -->|ENT| B[boucle.js]
  R[reglages.js] --> J
  B -->|pas fixe 1/60 s| J[jeu.js : état et règles]
  J -->|état avant et après| V[vue.js : interpolation]
  J -->|événements| V
  V --> S[sons.js]
  V --> M[moteur.js : HDR, halos, AgX]
  J --> I[interface.js]
```

Sens unique : le jeu annonce des **événements** (`tir`, `touche`, `mort`), la vue et le son y réagissent. Conséquence utile : on teste les règles sans écran, et on change tout l'habillage sans toucher aux règles.

```
mon-jeu/
  ETAT.md  SOURCES.md  GAME_BLUEPRINT.md
  page.html  style.css  construire.py  essai.py
  src/  reglages · moteur · reserves · entrees · sons · jeu · vue · interface · boucle
  lib/three.iife.js      (jamais lu par l'IA)
  donnees/               (images, modèles, lumière)
  atelier/               (scripts qui préparent les données)
```

### 1.4 Installation

```bash
npm i three@0.160.0 esbuild
mkdir -p src lib
npx esbuild node_modules/three/build/three.module.js --bundle --minify --format=iife --global-name=THREE --outfile=lib/three.iife.js
python3 construire.py            # crée jeu.html
pip install playwright && playwright install chromium
python3 essai.py                 # doit afficher TOUT EST BON
```

**Version de Three.js.** Garder **r160** pour retrouver le même rendu : c'est celle des deux jeux. Le squelette a aussi passé ses tests avec r188, la dernière version publiée (21 décembre 2026). Ne jamais mélanger deux versions, ni écrire « latest ».

### 1.5 Squelette prêt à l'emploi

Petit jeu d'arène complet : bouger, viser, tirer, ennemis, score, pause, fin. Chaque bloc porte le nom de son fichier. Les mêmes fichiers existent dans `squelette-jeu.zip` : **copier le dossier plutôt que de faire réécrire ce code par l'IA**. Pour un nouveau jeu, on garde tout sauf `jeu.js`, `vue.js` et une partie de `reglages.js`.

**`src/reglages.js`**

```js fichier=src/reglages.js
// RÉGLAGES — changer une valeur, reconstruire, recharger. Chaque ligne : rôle, valeurs conseillées, effet.
const REGLAGES = {
  // Pas de calcul du jeu, en secondes. 1/60 = conseillé ; 1/120 = collisions plus fines mais deux fois plus de calcul
  pas: 1 / 60,
  // Pas rattrapés au plus par image. 5 = conseillé ; au-delà, le jeu ralentit au lieu de se figer
  pasMax: 5,
  // "auto" s'adapte à la machine ; sinon "basse", "moyenne", "haute" (aussi par l'adresse : ?qualite=basse)
  qualite: new URLSearchParams(location.search).get("qualite") || "auto",
  // Images par seconde visées par la qualité automatique. 60 = ordinateur, 50 = téléphone
  imagesParSeconde: 60,
  // Clarté générale. 1.2 = sombre, 1.9 = conseillé, 2.8 = vidéoprojecteur
  exposition: 1.9,
  // Halos autour des lumières. 0 = aucun, 0.10 = conseillé, 0.2 = très diffus
  halo: 0.1,
  // Contraste (0.9 plat, 1.08 conseillé, 1.25 dur) et saturation (0.6 fade, 1.12 conseillé, 1.4 criard)
  contraste: 1.08,
  saturation: 1.12,
  // Coins sombres (0 à 0.8, 0.35 conseillé) et grain de pellicule (0 à 0.06, 0.022 conseillé)
  vignettage: 0.35,
  grain: 0.022,
  // Champ de vision en degrés. 55 = serré, 66 = conseillé en vue arrière, 74 = première personne
  champ: 66,
  // Sensibilité de la souris. 0.5 = lente, 1 = normale, 2 = rapide
  souris: 1,
  // Secousses de caméra. 0 = aucune (mal de mer), 1 = normal
  secousses: 1,
  // Volume, de 0 à 1
  volume: 0.7,
  // Jeu : vitesse du joueur (m/s), ennemis présents au plus, cadence de tir (s)
  vitesse: 6,
  ennemisMax: 24,
  cadence: 0.14,
};
```

**`src/moteur.js`**

```js fichier=src/moteur.js
// MOTEUR — rendu HDR, halos, étalonnage AgX, qualité automatique. Ne connaît rien du jeu.
const $ = (id) => document.getElementById(id),
  borne = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t;
const amorti = (k, dt) => 1 - Math.exp(-k * dt); // lissage identique à 30, 60 ou 144 images/s
const HF = THREE.HalfFloatType;
const renderer = new THREE.WebGLRenderer({
  canvas: $("c"),
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: "high-performance",
});
renderer.toneMapping = THREE.NoToneMapping;
renderer.info.autoReset = false;
renderer.setClearColor(0, 1);
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(REGLAGES.champ, 1, 0.1, 300);
// def : part de la définition de l'écran ; aa : lissage des bords (MSAA) ; halo : étages de flou
const NIVEAUX = [
  { nom: "basse", def: 0.6, aa: 2, halo: 4 },
  { nom: "moyenne", def: 0.8, aa: 2, halo: 5 },
  { nom: "haute", def: 1, aa: 4, halo: 5 },
  { nom: "très haute", def: 1.35, aa: 4, halo: 6 },
];
let niveau = { basse: 0, moyenne: 1, haute: 2 }[REGLAGES.qualite] ?? 2;

// un seul triangle couvre l'écran : moins de travail que deux
const _fsG = new THREE.BufferGeometry();
_fsG.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const _fsM = new THREE.Mesh(_fsG),
  _fsS = new THREE.Scene(),
  _fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
_fsM.frustumCulled = false;
_fsS.add(_fsM);
const plein = (fs, uniforms, o = {}) =>
  new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: "varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: "varying vec2 u;" + fs,
    ...o,
  });
const passe = (m, cible) => {
  _fsM.material = m;
  renderer.setRenderTarget(cible);
  renderer.render(_fsS, _fsC);
};
const mBas = plein(
  `uniform sampler2D t;uniform vec2 p;uniform float k;
  vec3 s(vec2 o){vec3 c=textureLod(t,u+o*p,0.).rgb;if(!(c.r+c.g+c.b<1e5))c=vec3(0.);c=min(c,vec3(40.));return k>.5?c/(1.+max(c.r,max(c.g,c.b))):c;}   // un pixel invalide ne contamine pas l'image
  void main(){vec3 a=s(vec2(0.))*.5+(s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))*.125;if(k>.5)a/=max(1.-max(a.r,max(a.g,a.b)),.02);gl_FragColor=vec4(a,1.);}`,
  { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } },
);
const mHaut = plein(
  `uniform sampler2D t;uniform vec2 p;
  void main(){vec3 a=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)a+=textureLod(t,u+vec2(x,y)*p,0.).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;gl_FragColor=vec4(a*.85,1.);}`,
  { t: { value: null }, p: { value: new THREE.Vector2() } },
  { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
);
const mFin = plein(
  `uniform sampler2D t,h;uniform vec4 a,b;uniform float T,choc,fondu;
  vec3 agx(vec3 c){const mat3 R=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
    c=A*(R*c);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 q=c*c,r=q*q;return 15.5*r*q-40.14*r*c+31.96*r-6.868*q*c+.4298*q+.1191*c-.00232;}
  vec3 agxFin(vec3 c){const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405),Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
    return clamp(Q*pow(max(B*c,vec3(0.)),vec3(2.2)),0.,1.);}
  float al(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 q=u-.5;float r2=dot(q,q),f=(.0012+.008*choc)*smoothstep(.04,.5,r2);
    vec3 c=vec3(texture2D(t,u+q*f).r,texture2D(t,u).g,texture2D(t,u-q*f).b);
    c=mix(c,texture2D(h,u).rgb,a.y)*a.x;c*=1.-a.w*smoothstep(.08,.62,r2)*1.2;
    vec3 x=clamp((agx(c)-.5)*a.z+.5,0.,1.);float l=dot(x,vec3(.2126,.7152,.0722));x=l+(x-l)*b.x;
    x+=mix(vec3(-.010,.0,.014),vec3(.012,.003,-.010),smoothstep(.1,.75,l));x=agxFin(x);x=mix(x,x*vec3(1.,.45,.4),choc*smoothstep(.06,.42,r2));
    x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));
    x+=(al(gl_FragCoord.xy+fract(T)*61.)-.5)*(b.y+.004);gl_FragColor=vec4(x*fondu,1.);}`,
  {
    t: { value: null },
    h: { value: null },
    a: { value: new THREE.Vector4() },
    b: { value: new THREE.Vector4() },
    T: { value: 0 },
    choc: { value: 0 },
    fondu: { value: 1 },
  },
);

let RT = null,
  _cle = "",
  _W = 1,
  _H = 1,
  _sale = true;
new ResizeObserver(() => {
  _sale = true;
}).observe($("c"));
addEventListener("resize", () => {
  _sale = true;
});
function cibles() {
  // appelée au début de l'image, jamais dans l'événement
  if (_sale) {
    _sale = false;
    _W = Math.max(1, innerWidth);
    _H = Math.max(1, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(_W, _H, false);
    camera.aspect = _W / _H;
    camera.updateProjectionMatrix();
  }
  const N = NIVEAUX[niveau],
    r = renderer.getPixelRatio() * N.def,
    w = Math.max(64, Math.round(_W * r)),
    h = Math.max(64, Math.round(_H * r)),
    k = w + "x" + h + "_" + niveau;
  if (k === _cle) return;
  _cle = k;
  if (RT) for (const t of [RT.m, ...RT.b]) t.dispose();
  const b = [];
  for (let i = 0, x = w, y = h; i < N.halo; i++) {
    x = Math.max(4, x >> 1);
    y = Math.max(4, y >> 1);
    b.push(new THREE.WebGLRenderTarget(x, y, { type: HF, depthBuffer: false }));
  }
  RT = { m: new THREE.WebGLRenderTarget(w, h, { type: HF, samples: N.aa }), b, w, h };
}
const FX = { choc: 0, fondu: 1 }; // écrits par la vue, lus ici
function image(t) {
  renderer.info.reset();
  cibles();
  renderer.setRenderTarget(RT.m);
  renderer.render(scene, camera);
  let s = RT.m;
  for (let i = 0; i < RT.b.length; i++) {
    const U = mBas.uniforms;
    U.t.value = s.texture;
    U.p.value.set(1 / s.width, 1 / s.height);
    U.k.value = i ? 0 : 1;
    passe(mBas, RT.b[i]);
    s = RT.b[i];
  }
  renderer.autoClear = false;
  for (let i = RT.b.length - 1; i > 0; i--) {
    const U = mHaut.uniforms;
    U.t.value = RT.b[i].texture;
    U.p.value.set(1 / RT.b[i].width, 1 / RT.b[i].height);
    passe(mHaut, RT.b[i - 1]);
  }
  renderer.autoClear = true;
  const U = mFin.uniforms,
    R = REGLAGES;
  U.t.value = RT.m.texture;
  U.h.value = RT.b[0].texture;
  U.a.value.set(R.exposition, R.halo * 0.3, R.contraste, R.vignettage);
  U.b.value.set(R.saturation, R.grain, 0, 0);
  U.T.value = t % 60;
  U.choc.value = FX.choc;
  U.fondu.value = FX.fondu;
  passe(mFin, null);
}
// qualité automatique : baisse vite, remonte prudemment, ne réessaie pas tout de suite un niveau qui a échoué
const _qa = { t: new Float64Array(50), n: 0, der: 0, mauvais: 9, quand: 0 };
function adapterQualite(now) {
  if (REGLAGES.qualite !== "auto") return;
  const q = _qa;
  if (q.n && now - q.t[(q.n - 1) % 50] > 250) q.n = 0;
  const vieux = q.t[q.n % 50];
  q.t[q.n % 50] = now;
  q.n++;
  if (q.n <= 50 || now - q.der < 1500) return;
  const dt = (now - vieux) / 50,
    vise = 1000 / REGLAGES.imagesParSeconde;
  let n = niveau;
  if (dt > vise * 1.22 && n > 0) {
    n--;
    q.mauvais = niveau;
    q.quand = now;
  } else if (dt < vise * 1.06 && n < NIVEAUX.length - 1 && (n + 1 < q.mauvais || now - q.quand > 45000)) n++;
  if (n !== niveau) {
    niveau = n;
    q.der = now;
    q.n = 0;
  }
}
```

**`src/reserves.js`**

```js fichier=src/reserves.js
// RÉSERVES — aucun objet créé pendant la partie. Les n premiers éléments sont vivants, les autres attendent.
class Reserve {
  constructor(max, cree) {
    this.o = Array.from({ length: max }, (_, i) => cree(i));
    this.n = 0;
  }
  prendre() {
    return this.n < this.o.length ? this.o[this.n++] : null;
  } // null = plein : on renonce, on n'agrandit pas
  rendre(i) {
    const d = --this.n,
      a = this.o[i];
    this.o[i] = this.o[d];
    this.o[d] = a;
  } // parcourir de la fin vers le début
  vider() {
    this.n = 0;
  }
}
// nuée : jusqu'à max points lumineux ou fumées en UN SEUL appel de dessin
class Nuee {
  constructor(max, additif) {
    this.max = max;
    this.n = 0;
    this.P = new Float32Array(max * 4);
    this.C = new Float32Array(max * 4);
    this.D = new Float32Array(max * 8); // D : vx,vy,vz,vie,vie0,taille,gravité,frein
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.p = new THREE.InstancedBufferAttribute(this.P, 4).setUsage(THREE.DynamicDrawUsage);
    this.c = new THREE.InstancedBufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("iP", this.p);
    g.setAttribute("iC", this.c);
    g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader:
        "attribute vec4 iP,iC;varying vec2 u;varying vec4 c;void main(){u=position.xy;c=iC;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=position.xy*iP.w;gl_Position=projectionMatrix*v;}",
      fragmentShader:
        "varying vec2 u;varying vec4 c;void main(){float d=dot(u,u);if(d>1.)discard;gl_FragColor=vec4(c.rgb,c.a*(1.-d)*(1.-d));}",
    });
    this.o = new THREE.Mesh(g, m);
    this.o.frustumCulled = false;
    this.o.renderOrder = additif ? 20 : 19;
    scene.add(this.o);
  }
  ajoute(x, y, z, vx, vy, vz, vie, taille, r, v, b, a = 1, grav = 0, frein = 0) {
    if (this.n >= this.max) return;
    const i = this.n++,
      p = i * 4,
      d = i * 8,
      P = this.P,
      C = this.C,
      D = this.D;
    P[p] = x;
    P[p + 1] = y;
    P[p + 2] = z;
    P[p + 3] = taille;
    C[p] = r;
    C[p + 1] = v;
    C[p + 2] = b;
    C[p + 3] = a;
    D[d] = vx;
    D[d + 1] = vy;
    D[d + 2] = vz;
    D[d + 3] = D[d + 4] = vie;
    D[d + 5] = a;
    D[d + 6] = grav;
    D[d + 7] = frein;
  }
  tick(dt) {
    const { P, C, D } = this;
    for (let i = this.n - 1; i >= 0; i--) {
      const p = i * 4,
        d = i * 8;
      D[d + 3] -= dt;
      if (D[d + 3] <= 0) {
        const q = --this.n;
        P.copyWithin(p, q * 4, q * 4 + 4);
        C.copyWithin(p, q * 4, q * 4 + 4);
        D.copyWithin(d, q * 8, q * 8 + 8);
        continue;
      }
      const f = Math.exp(-D[d + 7] * dt);
      D[d] *= f;
      D[d + 1] = D[d + 1] * f - D[d + 6] * dt;
      D[d + 2] *= f;
      P[p] += D[d] * dt;
      P[p + 1] += D[d + 1] * dt;
      P[p + 2] += D[d + 2] * dt;
      C[p + 3] = (D[d + 5] * D[d + 3]) / D[d + 4];
    }
    this.g.instanceCount = this.n;
    this.p.needsUpdate = this.c.needsUpdate = true;
  }
}
```

**`src/entrees.js`**

```js fichier=src/entrees.js
// ENTRÉES — clavier (touches physiques), souris, manette. Le jeu ne lit que ENT, jamais les événements.
const ENT = { x: 0, y: 0, tir: false, dx: 0, dy: 0 },
  _k = {},
  _presse = {};
const TOUCHES = {
  haut: ["KeyW", "ArrowUp"],
  bas: ["KeyS", "ArrowDown"],
  gauche: ["KeyA", "ArrowLeft"],
  droite: ["KeyD", "ArrowRight"],
}; // KeyW = Z sur un clavier français
let _clic = false;
const tenue = (a) => TOUCHES[a].some((c) => _k[c]);
const pressee = (c, duree = 0.12) => {
  const t = _presse[c];
  if (t === undefined || performance.now() - t > duree * 1000) return false;
  delete _presse[c];
  return true;
}; // mémorise un appui trop précoce
addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
  if (!e.repeat) _presse[e.code] = performance.now();
  _k[e.code] = true;
});
addEventListener("keyup", (e) => {
  _k[e.code] = false;
});
addEventListener("mousedown", (e) => {
  if (e.button === 0) _clic = true;
});
addEventListener("mouseup", (e) => {
  if (e.button === 0) _clic = false;
});
addEventListener("mousemove", (e) => {
  if (document.pointerLockElement) {
    ENT.dx += e.movementX;
    ENT.dy += e.movementY;
  }
});
const relacher = () => {
  for (const c in _k) _k[c] = false;
  _clic = false;
  ENT.dx = ENT.dy = 0;
};
addEventListener("blur", relacher); // sinon une touche reste enfoncée
function capturer() {
  try {
    const p = $("c").requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function lireEntrees() {
  let x = (tenue("droite") ? 1 : 0) - (tenue("gauche") ? 1 : 0),
    y = (tenue("haut") ? 1 : 0) - (tenue("bas") ? 1 : 0),
    t = _clic;
  const g = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const m of g) {
    if (!m) continue;
    const z = (v) => (Math.abs(v) < 0.15 ? 0 : v);
    x += z(m.axes[0] || 0);
    y -= z(m.axes[1] || 0);
    ENT.dx += z(m.axes[2] || 0) * 14;
    ENT.dy += z(m.axes[3] || 0) * 9;
    if (m.buttons[7] && m.buttons[7].pressed) t = true;
    break;
  }
  const l = Math.hypot(x, y);
  if (l > 1) {
    x /= l;
    y /= l;
  }
  ENT.x = x;
  ENT.y = y;
  ENT.tir = t;
}
```

**`src/sons.js`**

```js fichier=src/sons.js
// SONS — fabriqués par le navigateur, aucun fichier. Démarrés au premier clic (règle des navigateurs).
const SON = (() => {
  let C = null,
    M = null,
    bruit = null;
  const S = {},
    dernier = {};
  S.demarre = () => {
    if (C) {
      if (C.state === "suspended") C.resume();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    C = new A();
    M = C.createGain();
    M.gain.value = REGLAGES.volume;
    const k = C.createDynamicsCompressor();
    k.threshold.value = -16;
    k.ratio.value = 5;
    M.connect(k);
    k.connect(C.destination);
    bruit = C.createBuffer(1, C.sampleRate, C.sampleRate);
    const a = bruit.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  };
  S.pause = (v) => {
    if (C) v ? C.suspend() : C.resume();
  };
  const env = (g, t, v, d) => {
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(v, t + 0.004);
    g.exponentialRampToValueAtTime(0.0001, t + d);
  };
  const note = (d, f0, f1, v, type = "sine") => {
    const t = C.currentTime,
      o = C.createOscillator(),
      g = C.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + d);
    env(g.gain, t, v, d);
    o.connect(g);
    g.connect(M);
    o.start(t);
    o.stop(t + d + 0.05);
  };
  const souffle = (d, f0, f1, v) => {
    const t = C.currentTime,
      n = C.createBufferSource(),
      f = C.createBiquadFilter(),
      g = C.createGain();
    n.buffer = bruit;
    f.type = "bandpass";
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + d);
    env(g.gain, t, v, d);
    n.connect(f);
    f.connect(g);
    g.connect(M);
    n.start(t, Math.random() * 0.5);
    n.stop(t + d + 0.05);
  };
  const joue = (nom, ecart, f) => () => {
    if (!C || C.state !== "running") return;
    const t = C.currentTime;
    if (t - (dernier[nom] ?? -9) < ecart) return;
    dernier[nom] = t;
    f(1 + (Math.random() - 0.5) * 0.16);
  }; // écart minimal et hauteur variée : pas de mitraillage
  S.tir = joue("tir", 0.05, (h) => {
    souffle(0.09, 3200 * h, 900, 0.5);
    note(0.07, 420 * h, 120, 0.3, "triangle");
  });
  S.touche = joue("touche", 0.04, (h) => {
    souffle(0.08, 1400 * h, 300, 0.5);
  });
  S.mort = joue("mort", 0.05, (h) => {
    note(0.22, 300 * h, 60, 0.5, "triangle");
    souffle(0.2, 900, 120, 0.6);
  });
  S.degat = joue("degat", 0.2, () => {
    note(0.3, 160, 45, 0.9);
  });
  S.fin = joue("fin", 1, () => {
    note(1.1, 220, 55, 0.6, "sawtooth");
  });
  return S;
})();
```

**`src/jeu.js`**

```js fichier=src/jeu.js
// JEU — toute la logique, à pas fixe. N'utilise ni THREE, ni le DOM, ni le son : testable sans écran.
let _gr = 1;
const alea = () => {
  _gr = (_gr * 16807) % 2147483647;
  return _gr / 2147483647;
}; // hasard rejouable
const ARENE = 20; // demi-côté du terrain, en mètres
const G = {
  mode: "titre",
  t: 0,
  score: 0,
  vie: 100,
  recharge: 0,
  vague: 0,
  J: { x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0, r: 0.45 },
};
const ENNEMIS = new Reserve(REGLAGES.ennemisMax, () => ({ x: 0, z: 0, px: 0, pz: 0, r: 0.5, pv: 0, v: 0, flash: 0 }));
const TIRS = new Reserve(64, () => ({ x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0, vie: 0 }));
const EVT = { k: new Array(128), v: new Float32Array(256), n: 0 },
  dire = (k, x = 0, z = 0) => {
    if (EVT.n < 128) {
      EVT.k[EVT.n] = k;
      EVT.v[EVT.n * 2] = x;
      EVT.v[EVT.n * 2 + 1] = z;
      EVT.n++;
    }
  }; // le jeu annonce, la vue et le son réagissent
function nouvellePartie(graine = 1) {
  _gr = graine;
  ENNEMIS.vider();
  TIRS.vider();
  EVT.n = 0;
  Object.assign(G, { mode: "jeu", t: 0, score: 0, vie: 100, recharge: 0, vague: 0 });
  Object.assign(G.J, { x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0 });
}
// cap : direction du regard (radians) ; ex, ey : commandes entre -1 et 1
function pas(dt, ex, ey, cap, tir) {
  const J = G.J;
  J.px = J.x;
  J.pz = J.z;
  G.t += dt;
  G.recharge -= dt;
  const s = Math.sin(cap),
    c = Math.cos(cap),
    V = REGLAGES.vitesse,
    tx = (-s * ey + c * ex) * V,
    tz = (-c * ey - s * ex) * V,
    k = 1 - Math.exp(-(ex || ey ? 14 : 18) * dt);
  J.vx += (tx - J.vx) * k;
  J.vz += (tz - J.vz) * k;
  J.x += J.vx * dt;
  J.z += J.vz * dt;
  const L = ARENE - J.r;
  J.x = Math.max(-L, Math.min(L, J.x));
  J.z = Math.max(-L, Math.min(L, J.z));
  if (tir && G.recharge <= 0) {
    const b = TIRS.prendre();
    if (b) {
      b.x = b.px = J.x - s * 0.6;
      b.z = b.pz = J.z - c * 0.6;
      b.vx = -s * 30;
      b.vz = -c * 30;
      b.vie = 1.2;
      G.recharge = REGLAGES.cadence;
      dire("tir", b.x, b.z);
    }
  }
  G.vague -= dt;
  if (G.vague <= 0) {
    G.vague = Math.max(0.35, 1.6 - G.t * 0.012);
    const e = ENNEMIS.prendre();
    if (e) {
      const a = alea() * 6.283;
      e.x = e.px = Math.sin(a) * (ARENE - 1);
      e.z = e.pz = Math.cos(a) * (ARENE - 1);
      e.pv = 3;
      e.flash = 0;
      e.v = 2 + alea() * 1.6;
    }
  }
  for (let i = ENNEMIS.n - 1; i >= 0; i--) {
    const e = ENNEMIS.o[i];
    e.px = e.x;
    e.pz = e.z;
    e.flash = Math.max(0, e.flash - dt * 6);
    let dx = J.x - e.x,
      dz = J.z - e.z,
      d = Math.hypot(dx, dz) || 1;
    e.x += (dx / d) * e.v * dt;
    e.z += (dz / d) * e.v * dt;
    for (let j = 0; j < i; j++) {
      const o = ENNEMIS.o[j],
        ax = e.x - o.x,
        az = e.z - o.z,
        q = ax * ax + az * az;
      if (q < 1 && q > 1e-6) {
        const l = Math.sqrt(q),
          m = (1 - l) * 0.5;
        e.x += (ax / l) * m;
        e.z += (az / l) * m;
        o.x -= (ax / l) * m;
        o.z -= (az / l) * m;
      }
    }
    if (d < e.r + J.r) {
      ENNEMIS.rendre(i);
      G.vie -= 20;
      dire("degat", e.x, e.z);
      if (G.vie <= 0) {
        G.vie = 0;
        G.mode = "fin";
        dire("fin", J.x, J.z);
        return;
      }
    }
  }
  for (let i = TIRS.n - 1; i >= 0; i--) {
    const b = TIRS.o[i];
    b.px = b.x;
    b.pz = b.z;
    b.vie -= dt;
    const mx = b.vx * dt,
      mz = b.vz * dt;
    let fini = b.vie <= 0;
    for (let j = ENNEMIS.n - 1; j >= 0 && !fini; j--) {
      const e = ENNEMIS.o[j],
        wx = e.x - b.x,
        wz = e.z - b.z,
        u = Math.max(0, Math.min(1, (wx * mx + wz * mz) / (mx * mx + mz * mz))),
        qx = wx - mx * u,
        qz = wz - mz * u;
      if (qx * qx + qz * qz > e.r * e.r) continue; // trajet complet testé : un tir rapide ne traverse pas
      fini = true;
      e.flash = 1;
      e.x += b.vx * 0.006;
      e.z += b.vz * 0.006;
      if (--e.pv <= 0) {
        G.score++;
        dire("mort", e.x, e.z);
        ENNEMIS.rendre(j);
      } else dire("touche", e.x, e.z);
    }
    if (fini) TIRS.rendre(i);
    else {
      b.x += mx;
      b.z += mz;
    }
  }
}
```

**`src/vue.js`**

```js fichier=src/vue.js
// VUE — lit l'état du jeu, l'interpole et le dessine. Ne modifie jamais l'état.
scene.fog = new THREE.FogExp2(0x070b16, 0.022);
scene.background = new THREE.Color(0x070b16);
scene.add(new THREE.HemisphereLight(0x5f82c8, 0x1a1410, 0.9));
{
  const l = new THREE.DirectionalLight(0xffd2a0, 1.3);
  l.position.set(6, 10, 4);
  scene.add(l);
}
// sol : motif et traces calculés dans le shader, une seule matière, un seul appel
{
  const m = new THREE.MeshStandardMaterial({ color: 0x3b4254, roughness: 0.55, metalness: 0.1 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMonde;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMonde=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMonde;")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nvec2 q=abs(fract(vMonde.xz*.5)-.5),a=fwidth(vMonde.xz*.5);float j=max(smoothstep(.5-a.x*1.5,.5,q.x),smoothstep(.5-a.y*1.5,.5,q.y));diffuseColor.rgb*=1.-.55*j;",
      );
  };
  m.customProgramCacheKey = () => "sol";
  const o = new THREE.Mesh(new THREE.PlaneGeometry(ARENE * 2, ARENE * 2).rotateX(-Math.PI / 2), m);
  scene.add(o);
  const bord = new THREE.InstancedMesh(
      new THREE.BoxGeometry(ARENE * 2, 0.12, 0.12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 2.4, 1.5) }),
      4,
    ),
    t = new THREE.Object3D();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    t.position.set(Math.sin(a) * ARENE, 0.3, Math.cos(a) * ARENE);
    t.rotation.y = a;
    t.updateMatrix();
    bord.setMatrixAt(i, t.matrix);
  }
  scene.add(bord);
} // couleur > 1 : la matière brille et nourrit les halos
const heros = new THREE.Group();
{
  const c = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.4, 0.8, 6, 14),
    new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.6 }),
  );
  c.position.y = 0.85;
  const v = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.16, 0.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.6, 1.8) }),
  );
  v.position.set(0, 1.25, -0.34);
  heros.add(c, v);
  scene.add(heros);
}
const _o = new THREE.Object3D(),
  _c = new THREE.Color(),
  serie = (g, m, n) => {
    const s = new THREE.InstancedMesh(g, m, n);
    s.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    s.frustumCulled = false;
    s.count = 0;
    scene.add(s);
    return s;
  };
const sEnn = serie(
  new THREE.IcosahedronGeometry(0.5, 3),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }),
  REGLAGES.ennemisMax,
);
sEnn.setColorAt(0, _c);
sEnn.instanceColor.setUsage(THREE.DynamicDrawUsage);
const sTir = serie(
  new THREE.SphereGeometry(0.09, 8, 6).scale(1, 1, 5),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 1.6) }),
  64,
);
const sOmb = serie(
  new THREE.CircleGeometry(0.62, 20).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.5, depthWrite: false }),
  REGLAGES.ennemisMax + 1,
); // ombres de contact : ancrent au sol sans carte d'ombre
const ECLATS = new Nuee(400, true),
  FUMEE = new Nuee(200, false);
const CAM = { cap: 0, tang: -0.32, secousse: 0, arret: 0, x: 0, z: 0 };
const secouer = (v) => {
  CAM.secousse = Math.min(1, CAM.secousse + v * REGLAGES.secousses);
};
const gerbe = (x, y, z, n, v, r, g, b) => {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283,
      w = v * (0.4 + Math.random() * 0.6);
    ECLATS.ajoute(
      x,
      y,
      z,
      Math.sin(a) * w,
      Math.random() * v * 0.8,
      Math.cos(a) * w,
      0.2 + Math.random() * 0.3,
      0.05,
      r,
      g,
      b,
      1,
      9,
      1,
    );
  }
};
const REACTIONS = {
  // tout le « game feel » est ici : image + mouvement + son
  tir(x, z) {
    gerbe(x, 1, z, 2, 2, 4, 3, 1.2);
    secouer(0.05);
    SON.tir();
  },
  touche(x, z) {
    gerbe(x, 1, z, 6, 5, 5, 1.6, 0.8);
    CAM.arret = Math.max(CAM.arret, 0.018);
    SON.touche();
  },
  mort(x, z) {
    gerbe(x, 0.8, z, 22, 7, 3, 5, 2);
    for (let i = 0; i < 6; i++)
      FUMEE.ajoute(x, 0.7, z, (Math.random() - 0.5) * 2, 0.8, (Math.random() - 0.5) * 2, 0.7, 0.6, 0.1, 0.14, 0.13, 0.5, 0, 2);
    secouer(0.22);
    CAM.arret = Math.max(CAM.arret, 0.045);
    SON.mort();
  },
  degat(x, z) {
    gerbe(x, 1, z, 14, 6, 6, 0.6, 0.4);
    secouer(0.7);
    FX.choc = 1;
    CAM.arret = Math.max(CAM.arret, 0.07);
    SON.degat();
  },
  fin() {
    secouer(1);
    SON.fin();
  },
};
function reagir() {
  for (let i = 0; i < EVT.n; i++) REACTIONS[EVT.k[i]](EVT.v[i * 2], EVT.v[i * 2 + 1]);
  EVT.n = 0;
}
function regard() {
  const s = 0.0022 * REGLAGES.souris;
  CAM.cap -= ENT.dx * s;
  CAM.tang = borne(CAM.tang - ENT.dy * s, -1.1, -0.05);
  ENT.dx = ENT.dy = 0;
} // à chaque image, hors du pas fixe : aucun retard de visée
function dessiner(a, dt, t) {
  // a : position entre deux pas de calcul (0 à 1)
  const J = G.J,
    x = lerp(J.px, J.x, a),
    z = lerp(J.pz, J.z, a);
  heros.position.set(x, 0, z);
  heros.rotation.y = CAM.cap;
  heros.rotation.z = borne((Math.cos(CAM.cap) * J.vx - Math.sin(CAM.cap) * J.vz) * -0.02, -0.15, 0.15);
  let n = 0;
  _o.rotation.set(0, 0, 0);
  _o.scale.setScalar(1);
  _o.position.set(x, 0.02, z);
  _o.updateMatrix();
  sOmb.setMatrixAt(n++, _o.matrix);
  for (let i = 0; i < ENNEMIS.n; i++) {
    const e = ENNEMIS.o[i],
      ex = lerp(e.px, e.x, a),
      ez = lerp(e.pz, e.z, a),
      p = 1 + Math.sin(t * 7 + i) * 0.05 + e.flash * 0.25;
    _o.scale.setScalar(1);
    _o.position.set(ex, 0.02, ez);
    _o.updateMatrix();
    sOmb.setMatrixAt(n++, _o.matrix);
    _o.position.y = 0.62;
    _o.scale.set(p, 2 - p, p);
    _o.updateMatrix();
    sEnn.setMatrixAt(i, _o.matrix);
    sEnn.setColorAt(i, _c.setRGB(0.55 + e.flash * 5, 0.09 + e.flash * 4, 0.16 + e.flash * 3));
  }
  sEnn.count = ENNEMIS.n;
  sOmb.count = n;
  sEnn.instanceMatrix.needsUpdate = sOmb.instanceMatrix.needsUpdate = sEnn.instanceColor.needsUpdate = true;
  _o.scale.setScalar(1);
  for (let i = 0; i < TIRS.n; i++) {
    const b = TIRS.o[i];
    _o.position.set(lerp(b.px, b.x, a), 1, lerp(b.pz, b.z, a));
    _o.rotation.y = Math.atan2(b.vx, b.vz);
    _o.updateMatrix();
    sTir.setMatrixAt(i, _o.matrix);
  }
  sTir.count = TIRS.n;
  sTir.instanceMatrix.needsUpdate = true;
  _o.rotation.y = 0;
  ECLATS.tick(dt);
  FUMEE.tick(dt);
  CAM.x += (x - CAM.x) * amorti(16, dt);
  CAM.z += (z - CAM.z) * amorti(16, dt);
  CAM.secousse *= Math.exp(-dt * 6);
  FX.choc *= Math.exp(-dt * 4);
  const q = CAM.secousse * CAM.secousse * 0.35,
    D = 7.5,
    h = Math.cos(CAM.tang) * D;
  camera.position.set(
    CAM.x + Math.sin(CAM.cap) * h + Math.sin(t * 71) * q,
    1.4 - Math.sin(CAM.tang) * D + Math.sin(t * 83) * q,
    CAM.z + Math.cos(CAM.cap) * h + Math.sin(t * 67) * q,
  );
  camera.rotation.set(CAM.tang, CAM.cap, Math.sin(t * 59) * q * 0.12, "YXZ");
}
```

**`src/interface.js`**

```js fichier=src/interface.js
// INTERFACE — écrans et affichage. Le DOM n'est touché que si une valeur change.
const _score = $("hScore"),
  _vie = $("hVie").firstElementChild;
let _vs = -1,
  _vv = -1;
function hud() {
  if (G.score !== _vs) _score.textContent = _vs = G.score;
  if (G.vie !== _vv) {
    _vv = G.vie;
    _vie.style.transform = `scaleX(${G.vie / 100})`;
  }
}
function ecran(titre, texte, bouton) {
  $("ecran").hidden = !titre;
  $("hud").hidden = G.mode === "titre";
  if (titre) {
    $("eTitre").textContent = titre;
    $("eTexte").textContent = texte;
    $("eBouton").textContent = bouton;
  }
}
function pause() {
  if (G.mode !== "jeu") return;
  G.mode = "pause";
  relacher();
  SON.pause(true);
  if (document.exitPointerLock) document.exitPointerLock();
  ecran("Pause", "", "Reprendre");
}
function lancer() {
  SON.demarre();
  SON.pause(false);
  if (G.mode === "pause") G.mode = "jeu";
  else {
    nouvellePartie(((Math.random() * 1e9) | 0) + 1);
    CAM.cap = 0;
    CAM.tang = -0.32;
  }
  ecran("");
  capturer();
}
$("eBouton").addEventListener("click", lancer);
document.addEventListener("pointerlockchange", () => {
  if (!document.pointerLockElement) pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
addEventListener("keydown", (e) => {
  if (e.code === "KeyI") $("perf").hidden = !$("perf").hidden;
  if (e.code === "KeyP") pause();
});
$("c").addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  pause();
  ecran("Affichage interrompu", "Recharger la page.", "Reprendre");
});
```

**`src/boucle.js`**

```js fichier=src/boucle.js
// BOUCLE — calcul à pas fixe, dessin à la cadence de l'écran, positions interpolées.
let _der = performance.now(),
  _acc = 0,
  _T = 0;
const _pf = { t: 0, n: 0, ms: 0 };
function avance(dt) {
  // dt : temps réel écoulé, en secondes
  _T += dt;
  regard();
  lireEntrees();
  if (G.mode === "jeu") {
    if (CAM.arret > 0) CAM.arret -= dt;
    else {
      _acc += dt;
      let n = 0;
      while (_acc >= REGLAGES.pas && n < REGLAGES.pasMax && G.mode === "jeu") {
        pas(REGLAGES.pas, ENT.x, ENT.y, CAM.cap, ENT.tir);
        _acc -= REGLAGES.pas;
        n++;
      }
      if (n === REGLAGES.pasMax) _acc = 0;
    }
  } // arrêt sur impact : quelques millisecondes
  else if (G.mode === "titre") CAM.cap += dt * 0.15;
  reagir();
  if (G.mode === "fin" && $("ecran").hidden) {
    if (document.exitPointerLock) document.exitPointerLock();
    ecran("Fin", "Score : " + G.score, "Rejouer");
  }
  hud();
  dessiner(G.mode === "jeu" ? _acc / REGLAGES.pas : 1, G.mode === "pause" ? 0 : dt, _T);
  image(_T);
}
function boucle(now) {
  requestAnimationFrame(boucle);
  const dt = Math.min(0.1, (now - _der) / 1000);
  _der = now;
  if (dt <= 0) return;
  const t0 = performance.now();
  avance(dt);
  adapterQualite(now);
  _pf.n++;
  _pf.ms += performance.now() - t0;
  if (now - _pf.t > 500) {
    if (!$("perf").hidden)
      $("perf").textContent =
        `${Math.round((_pf.n * 1000) / (now - _pf.t))} images/s · ${(_pf.ms / _pf.n).toFixed(1)} ms de calcul · qualité ${NIVEAUX[niveau].nom}\n${renderer.info.render.calls} appels · ${(renderer.info.render.triangles / 1e3).toFixed(0)} k triangles · ${ECLATS.n + FUMEE.n} particules`;
    _pf.t = now;
    _pf.n = _pf.ms = 0;
  }
}
cibles();
if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
dessiner(1, 0, 0); // matières compilées avant la première image
if (location.hash === "#test")
  window.JEU = {
    G,
    ENNEMIS,
    TIRS,
    EVT,
    ENT,
    CAM,
    FX,
    REGLAGES,
    ECLATS,
    FUMEE,
    pas,
    nouvellePartie,
    avance,
    renderer,
    get niveau() {
      return niveau;
    },
    get RT() {
      return RT;
    },
  };
else requestAnimationFrame(boucle);
```

**`page.html`**

```html fichier=page.html
<canvas id="c"></canvas>
<div id="hud" hidden><b id="hScore">0</b><i id="hVie"><u></u></i></div>
<section id="ecran"><h1 id="eTitre">Mon jeu</h1><p id="eTexte">ZQSD ou flèches : bouger · souris : viser · clic : tirer · Échap : pause</p><button id="eBouton">Jouer</button></section>
<pre id="perf" hidden></pre>
```

**`style.css`**

```css fichier=style.css
:root {
  --encre: #f0ead6;
  --accent: #3fb98f;
} /* couleurs de l'interface : à changer librement */
* {
  box-sizing: border-box;
  margin: 0;
}
html,
body {
  height: 100%;
  overflow: hidden;
  background: #05070c;
  color: var(--encre);
  font:
    16px/1.5 system-ui,
    sans-serif;
}
#c {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
}
[hidden] {
  display: none !important;
}
#hud {
  position: fixed;
  inset: 16px 20px auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  pointer-events: none;
  font-size: 28px;
}
#hVie {
  width: 180px;
  height: 10px;
  background: #0008;
  border-radius: 5px;
  overflow: hidden;
}
#hVie u {
  display: block;
  height: 100%;
  background: var(--accent);
  transform-origin: 0 0;
}
#ecran {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 20px;
  background: #05070caa;
}
#ecran button {
  padding: 12px 32px;
  border: 0;
  border-radius: 8px;
  background: var(--accent);
  color: #04140e;
  font: 700 18px system-ui;
  cursor: pointer;
}
#perf {
  position: fixed;
  left: 12px;
  bottom: 12px;
  padding: 8px;
  background: #000a;
  color: #8f8;
  font: 12px/1.5 monospace;
}
```

**`construire.py`**

```python fichier=construire.py
# python3 construire.py -> jeu.html : un seul fichier, jouable hors ligne
import os
D=os.path.dirname(os.path.abspath(__file__)); lire=lambda f:open(os.path.join(D,f),encoding='utf8').read()
ORDRE=['reglages','moteur','reserves','entrees','sons','jeu','vue','interface','boucle']      # portée commune : l'ordre compte
js='\n'.join(lire(f'src/{n}.js') for n in ORDRE)
html=f'''<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mon jeu</title>
<style>{lire('style.css')}</style></head><body>{lire('page.html')}<script>{lire('lib/three.iife.js').replace('</script','<\\/script')}</script>
<script type="module">\n{js}\n</script></body></html>'''
open(os.path.join(D,'jeu.html'),'w',encoding='utf8').write(html); print('jeu.html', round(len(html.encode())/1e6,2),'Mo')
```

**`essai.py`**

```python fichier=essai.py
# python3 essai.py -> vérifie jeu.html sans écran : erreurs, règles, fuites, réseau, image
import os,sys
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); err=[]; ext=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':960,'height':540})
    g.on('pageerror',lambda e:err.append(str(e))); g.on('console',lambda m:err.append(m.text) if m.type=='error' else None); g.on('request',lambda r:ext.append(r.url) if r.url.startswith('http') else None)
    g.goto('file://'+D+'/jeu.html#test'); g.wait_for_function('window.JEU',timeout=120000)
    r=g.evaluate('''()=>{ const {G,ENNEMIS,TIRS,EVT,pas,nouvellePartie,avance,renderer,REGLAGES}=JEU, out={};
      const partie=()=>{ nouvellePartie(7); for(let i=0;i<60*40&&G.mode==="jeu";i++){ let c=0,m=1e9; for(let k=0;k<ENNEMIS.n;k++){ const e=ENNEMIS.o[k],d=Math.hypot(e.x-G.J.x,e.z-G.J.z); if(d<m){ m=d; c=Math.atan2(G.J.x-e.x,G.J.z-e.z); } } pas(1/60,0,m<4?-1:0,c,m<15); EVT.n=0; } return [G.score,G.vie,+G.t.toFixed(2),+G.J.x.toFixed(5)].join(); };
      out.a=partie(); out.b=partie();                                  // même graine : même partie
      const fps=f=>{ nouvellePartie(3); JEU.CAM.arret=0; let n=0; for(let t=0;t<2;t+=1/f){ avance(1/f); n++; } return +G.t.toFixed(2); }; out.t30=fps(30); out.t144=fps(144);      // même durée jouée à 30 et 144 images/s
      nouvellePartie(5); const mem=()=>renderer.info.memory.geometries+"/"+renderer.info.memory.textures; for(let i=0;i<30;i++) avance(1/60); const m0=mem(); for(let i=0;i<120;i++){ JEU.ENT.dx=3; avance(1/60); } out.memoire=[m0,mem()]; out.appels=renderer.info.render.calls; out.triangles=renderer.info.render.triangles;
      nouvellePartie(1); let n=0; const t0=performance.now(); for(let i=0;i<20000;i++){ G.vie=100; G.mode="jeu"; pas(1/60,.5,.5,i*.01,true); EVT.n=0; n++; } out.msParPas=+((performance.now()-t0)/n).toFixed(4); return out; }''')
    g.evaluate('()=>{ JEU.nouvellePartie(7); for(let i=0;i<600;i++){ JEU.pas(1/60,0,0,i*.05,true); if(JEU.G.vie<60) JEU.G.vie=100; } document.getElementById("ecran").hidden=true; document.getElementById("hud").hidden=false; for(let i=0;i<4;i++) JEU.avance(1/60); }'); g.screenshot(path=os.path.join(D,'essai.png')); b.close()
ok=not err and not ext and r['a']==r['b'] and abs(r['t30']-r['t144'])<.06 and r['memoire'][0]==r['memoire'][1]
print(r,'\nerreurs',err[:5],'\nrequêtes',ext[:5],'\n','TOUT EST BON' if ok else 'ÉCHEC'); sys.exit(not ok)
```

### 1.6 Résultat des tests du squelette [MESURÉ, 25 décembre 2026]

| Vérification | Résultat |
|---|---|
| Three.js r160 et r188 | Aucune erreur |
| Même graine, même partie | Oui |
| Durée jouée à 30 et à 144 images/s | Identique |
| Géométries et textures en mémoire après 120 images | Stables |
| Appels de dessin | 16, halos et image finale compris |
| Calcul d'un pas | Environ 0,005 ms sur la machine de test |
| Requêtes externes | Aucune |
| Clic, capture de la souris, redimensionnement, pause, reprise, fin | Vérifiés dans Chromium |
| 60 i/s sur vraie carte graphique, manette, son écouté | **Non vérifiés** |

---

## 2. Standards de qualité

Les valeurs [CODE] sont celles des deux jeux. S'en servir comme départ, pas comme loi.

### 2.1 Image et lumière

| Règle | Détail |
|---|---|
| Lumière calculée d'avance pour le décor | Embree ou Blender. En direct : seulement ce qui bouge ou clignote |
| Peu de lumières dynamiques | POTD : la torche et l'éclat des tirs. Rien d'autre |
| Contact au sol obligatoire | Une tache sombre sous chaque objet mobile. Sans elle, il flotte |
| Personnages éclairés par le lieu | Lire la lumière du décor à leur position (sondes) |
| Deux familles de couleurs | Extérieur froid, lampes chaudes. POTD : nuit `[.045,.085,.175]`, lampe `[1.18,.86,.52]` |
| Une couleur de lampe par lieu | On sait où l'on est sans lire de texte |
| Sources plus claires que 1 | Couleur de matière supérieure à 1 pour nourrir les halos |
| Sols mouillés ou vernis | Ce sont les reflets qui donnent la richesse de l'image |
| Matières cassées | Bruit à deux échelles au moins, crasse au ras du sol. Jamais d'aplat uni |

### 2.2 Chaîne d'image (ordre strict) [CODE]

1. Scène en HDR (`HalfFloatType`), MSAA 2 ou 4, `NoToneMapping`.
2. Halos : 4 à 6 réductions par deux, puis remontée additive. Halo réglé à 0,09-0,10, mélangé très bas.
3. Exposition 1,9 à 2,1, puis vignettage, avant la courbe de tons.
4. AgX, contraste 1,08-1,10, saturation 1,12, ombres bleutées et lumières chaudes.
5. Conversion sRGB **une seule fois**, à la fin, puis grain 0,022-0,030 contre les bandes.

- Couleurs peintes : `SRGBColorSpace`. Reliefs, rugosité, masques : aucun espace de couleur.
- Œil qui s'habitue (POTD) : l'exposition baisse vite (2,6) et remonte lentement (0,9), entre 0,62 et 2,5 fois la valeur de base.
- Réunir tous les effets d'écran dans **un seul** shader final.

### 2.3 Caméra

| Réglage | POTD, première personne | Kart, vue arrière |
|---|---|---|
| Champ de vision | 74°, +5 en courant, −20 en visant | 62°, +9 selon la vitesse, +11 en boost |
| Vitesse de changement du champ | 9 | 4 |
| Position | Yeux à 1,66 m, accroupi 1,05 m | 7,4 m derrière, 2,9 m de haut, +1,3 m en vitesse et +1,3 m en boost |
| Retard | Aucun sur le regard | Direction 7,5, hauteur 10 |
| Mur | Sans objet | Se rapproche vite (22), s'éloigne lentement (4) |
| Secousse, amortissement | 4,5 | 3,2 |

- Le regard à la souris s'applique à **chaque image**, hors du pas fixe, sans lissage.
- Prévoir un réglage pour couper secousses et balancement (mal de mer).

### 2.4 Physique et commandes

| Réglage | POTD | Kart |
|---|---|---|
| Vitesse | Marche 3,25 m/s, course 5,3, accroupi 1,6 | 36 à 48 selon le véhicule, × 0,84 |
| Mise en mouvement | 11 au sol, 2,5 en l'air | Accélération 13 à 30, freinage 40, frottement 8 |
| Gravité et saut | 13 et 4,1 | 30 |
| Rotation | Souris | 1,8 à 3,8 rad/s, réduite à l'arrêt |
| Bonus | Aucun | Boost × 1,42 pendant 1 s |
| Murs | Glissement | Glissement, perte de vitesse selon l'angle du choc |

- Gravité plus forte que la réalité pour un jeu vif. Garder le réalisme pour un jeu lent.
- Toujours glisser le long d'un mur. Ne jamais bloquer net.
- Mémoriser un appui trop précoce pendant 0,12 s [CONSEIL].
- Un choc compte **une fois**, pas à chaque image : délai de 0,15 s dans le Kart.
- Objet rapide : tester tout le trajet, pas seulement l'arrivée.
- `event.code` pour les touches, afin que ZQSD et WASD soient les mêmes.
- Relâcher toutes les touches quand la fenêtre perd le focus.

### 2.5 Retours et transitions

Une action importante déclenche **au moins trois** réactions dans la même image.

| Événement | Image | Caméra | Son |
|---|---|---|---|
| Tir | Éclat lumineux (amortissement 26), trait lumineux, fumée au point touché | Recul (amortissement 7) | Souffle et note grave |
| Touche | Étincelles, cible qui blanchit, réticule | Arrêt de 15 à 20 ms [CONSEIL] | Clic court, différent à la tête |
| Mort | Gerbe, fumée, corps qui tombe | Secousse 0,2, arrêt de 45 ms [CONSEIL] | Grave descendant |
| Dégât reçu | Bords rouges, couleurs décalées | Secousse 0,7 | Choc sourd, puis cœur sous 34 % de vie |
| Accélération | Traînée, flou des bords | Recul et champ élargi | Moteur plus aigu |
| Pas | Balancement de 2 à 3 cm | Rien | Un pas tous les 1,42 m, selon le sol |

- **Son** : hauteur variée de ± 8 %, écart minimal entre deux sons identiques, compresseur en sortie, démarrage au premier clic.
- **Transitions** : fondu de 0,5 à 1 s, jamais de coupure nette. Fond de menu en mouvement dans le vrai décor.
- **Réglages** : tout temps de réaction de plus de 100 ms à une commande est un défaut [CONSEIL].

### 2.6 Budgets par image [CONSEIL, d'après nos mesures]

| | Ordinateur | Téléphone |
|---|---|---|
| Temps total | 16,6 ms | 20 ms (50 i/s visés dans le Kart) |
| Calcul du jeu | ≤ 4 ms | ≤ 6 ms |
| Appels de dessin | ≤ 450, ≤ 1 100 à 4 vues | ≤ 150 |
| Triangles | ≤ 2 millions | ≤ 300 000 |
| Définition maximale | 1,5 pixel par point | 2, puis réduite par la qualité automatique |
| Lumières dynamiques | ≤ 2 | ≤ 1 |
| Particules | ≤ 1 000, en 2 appels | ≤ 300 |
| Fichier livré | ≤ 30 Mo | ≤ 15 Mo |

**Qualité automatique** [CODE] : mesurer 50 images. Baisser d'un niveau si l'image dépasse 1,22 fois la durée visée. Remonter sous 1,06 fois. Attendre 1,5 s entre deux changements et 45 s avant de retenter un niveau qui a échoué. Jouer d'abord sur la **définition**, puis sur les reflets et le MSAA.

### 2.7 Anti-patterns interdits

**Ce qui fait chuter les images par seconde**

| À éviter | À faire |
|---|---|
| Un `Mesh` par objet répété | `InstancedMesh` ou géométrie fusionnée |
| `new`, `clone()`, `[...]`, `filter()`, `map()` dans la boucle | Variables réutilisées, `for`, réserves |
| Lumières ou matières ajoutées en jeu | Tout créer au chargement ; intensité à 0 plutôt que retrait (sinon, recompilation) |
| Carte d'ombre pour chaque lumière | Lumière cuite et taches de contact |
| `EffectComposer` avec beaucoup de passes | Un shader final unique |
| Pleine définition sur écran très dense | Plafond à 1,5 |
| `Raycaster` sur tout le décor | BVH, ou carte de distance |
| `getImageData`, `readPixels`, `toDataURL` en jeu | Au chargement seulement |
| DOM lu ou écrit à chaque image | Références gardées, écriture si la valeur change |
| Redimensionner dans l'événement `resize` | Le noter, agir au début de l'image suivante |
| Oublier `dispose()` | Libérer géométries, matières, textures et cibles |
| Dessiner ce qui est derrière les murs | Zones ou table de visibilité |
| Grandes surfaces transparentes superposées | Petites particules, `alphaToCoverage` pour les feuillages |

**Ce qui casse l'immersion**

- Vitesse, particules ou probabilités « par image » : tout change entre 60 et 144 Hz.
- Objet sans ombre de contact, mur visible d'un seul côté, porte donnant sur un mur.
- Deux surfaces au même endroit : elles scintillent. Les écarter d'au moins 1 cm.
- Conversion sRGB appliquée deux fois : image délavée. Oubliée : image trop sombre.
- Verts et rouges inversés (ordre BGR d'OpenCV) dans une image fabriquée par script.
- Lampe placée à l'intérieur de son abat-jour pendant la cuisson : la pièce reste noire.
- Son identique répété, silence total, menu figé.

**Défauts présents dans nos deux jeux, à ne pas recopier** [CODE]

- Kart : `getElementById` à chaque image pour la vitesse affichée.
- Kart : clavier lu par `setInterval` à 60 Hz au lieu de la boucle.
- Kart : fumée des pneus tirée au hasard à chaque image, donc plus dense à 144 Hz.
- Les deux : un objet et un petit tableau créés pour chaque particule.
- POTD : petits objets créés à chaque lecture de la lumière ambiante.

### 2.8 Multijoueur, si nécessaire [CODE, Kart]

- L'hôte calcule tout. Les invités envoient seulement leurs commandes.
- 20 envois par seconde. Autres joueurs affichés avec 0,11 s de retard, pour glisser entre deux états connus.
- Son propre véhicule est calculé tout de suite chez l'invité, puis corrigé de 20 % à chaque envoi. Au-delà de 9 unités d'écart, il est replacé.
- 12 s pour revenir après une coupure.
- Le jeu doit rester jouable sans réseau. Décider du multijoueur **avant** la phase 2 : l'ajouter après oblige à revoir la logique.

---

## 3. De l'idée au jeu jouable

Une phase = une conversation. On ne passe à la suivante que si **tu as joué** et coché la liste.

### Phase 0 — Cadrage (sans code)
**Produire** : `ETAT.md` rempli, `SOURCES.md` créé, recherche GitHub et Hugging Face.

À valider :
- [ ] Une phrase : « Je suis…, je dois…, mais… »
- [ ] Une boucle de 30 secondes décrite en quatre verbes
- [ ] Trois choses que le jeu **ne fera pas**
- [ ] Vue, commandes, appareil visé, seul ou à plusieurs
- [ ] Une image de référence pour l'ambiance

### Phase 1 — Prototype jouable
**Produire** : le squelette adapté, des formes simples, une seule action. Aucun décor.

À valider :
- [ ] Bouger est agréable **sans aucun objectif**, pendant deux minutes
- [ ] La commande répond aussitôt
- [ ] Touche `I` : au moins 60 i/s sur ta machine, et sur le téléphone s'il est visé
- [ ] `essai.py` affiche TOUT EST BON

Ne pas continuer si bouger est ennuyeux. Un beau décor ne le corrigera pas.

### Phase 2 — Boucle de jeu
**Produire** : but, danger, récompense, fin, recommencer. Toujours en formes simples. Un joueur automatique dans `essai.py`.

À valider :
- [ ] Une partie complète se joue du titre à la fin, puis se relance
- [ ] Quelqu'un comprend le but sans explication en moins d'une minute
- [ ] Tu as envie de relancer une partie
- [ ] On perd à cause de soi, pas à cause du jeu
- [ ] Le joueur automatique finit plusieurs parties sans se bloquer

### Phase 3 — Tranche témoin, puis habillage
**Produire** : **un seul lieu** fini à 100 % (lumière, matières, sons, retours). Le généraliser seulement après ton accord.

À valider :
- [ ] Une capture du lieu témoin te plaît sans commentaire
- [ ] Chaque action a ses trois réactions (section 2.5)
- [ ] Jouer les yeux fermés : les sons racontent ce qui se passe
- [ ] Le jeu reste lisible : danger, but et sortie se voient tout de suite
- [ ] Toujours 60 i/s dans le lieu témoin
- [ ] Licences notées dans `SOURCES.md`

### Phase 4 — Optimisation et livraison
**Produire** : budgets respectés partout, HTML unique, `LISEZMOI.md`.

À valider :
- [ ] Le pire endroit du jeu tient la cadence, en qualité automatique
- [ ] Dix minutes de jeu sans ralentissement progressif
- [ ] Le fichier s'ouvre réseau coupé
- [ ] Pause, changement d'onglet, redimensionnement, reprise
- [ ] Droits réglés avant tout partage public

**Si le décor vient d'un plan ou de photos** : le plan donne les volumes, la photo gagne en cas de conflit. Corriger dans une couche à part (`corrige.py`, avec coordonnées), jamais à la main dans le résultat. Contrôler par script : portes sur mur, fenêtres sur mur, passages étroits, lieux inaccessibles.

---

## 4. Économiser les tokens (guide pour toi)

### 4.1 Les règles qui comptent le plus

1. **Ne jamais donner le HTML final.** Le code source de POTD pèse environ 270 Ko. Son HTML pèse 18,7 Mo, soit 70 fois plus, surtout des images encodées.
2. **Une conversation par tâche.** Tout l'historique est relu à chaque message. Finir, mettre à jour `ETAT.md`, ouvrir une nouvelle conversation.
3. **Nommer le fichier et la fonction.** « Dans `vue.js`, `REACTIONS.mort` » évite de parcourir tout le projet.
4. **Grouper les remarques.** Dix défauts en une liste numérotée coûtent bien moins que dix messages.
5. **Après deux corrections ratées, recommencer** une conversation, avec une demande qui contient ce que l'on a appris.
6. **Régler soi-même.** Vitesse, couleur, durée : changer `reglages.js` ne coûte rien.

### 4.2 Découpage

- Un fichier = un rôle, **moins de 300 lignes**. Au-delà, le couper.
- Des lignes courtes (130 caractères environ). Les lignes de plusieurs milliers de caractères de nos deux jeux coûtent cher à chaque lecture partielle.
- Données (niveaux, textes, ennemis) dans des fichiers à part, jamais au milieu du code.
- Bibliothèques, images et modèles dans `lib/` et `donnees/` : l'IA ne les ouvre pas.

### 4.3 Ce qu'il ne faut jamais coller

| Ne pas coller | Donner à la place |
|---|---|
| Le HTML assemblé, `three.iife.js`, du base64 | Le fichier `src/` concerné |
| Toute la console | La première erreur et les 5 lignes autour |
| Un fichier entier pour une fonction | Le nom de la fonction, ou ses 30 lignes |
| Un gros JSON de niveau | Trois entrées et le nombre total |
| Dix captures en pleine définition | Une ou deux, recadrées, avec « ici, il faudrait… » |
| Ce document entier à chaque fois | Les sections du tableau de la partie 0 |

### 4.4 Modification ciblée ou fichier régénéré ?

| Situation | Demander |
|---|---|
| Moins d'un tiers du fichier change | Modification ciblée |
| Correction de bug | Toujours ciblée, avec la cause expliquée en une phrase |
| Même changement dans plusieurs fichiers | Un script de remplacement qui échoue si le texte est introuvable |
| Plus de la moitié change, ou structure à revoir | Régénérer **ce fichier seul** |
| Nouveau système | Un nouveau fichier, et une ligne ajoutée à `ORDRE` |

Formule utile : « Ne réaffiche pas le code. Dis-moi seulement ce qui change et ce que tu n'as pas vérifié. »

### 4.5 `ETAT.md`, la mémoire courte du projet

Une page au plus. L'IA le met à jour à la fin de chaque tâche, en **remplaçant** les lignes périmées. Dans Claude Code, le garder sous 200 lignes si tu l'utilises comme `CLAUDE.md`.

```markdown
# ETAT — [nom du jeu]                      (mis à jour le …)
Idée : je suis…, je dois…, mais…
Phase : 2 — boucle de jeu. Three.js r160.
Ne fera pas : …

## Fichiers
jeu.js : règles, `pas()` · vue.js : dessin, `REACTIONS` · …

## Décisions (ne pas rediscuter)
- Vue arrière, pas de saut. Seul au clavier.

## Marche et vérifié
- Déplacement, tir, 3 ennemis (essai.py du …). […] i/s sur mon PC, qualité […].

## À faire ensuite (3 au plus)
1. …

## Pièges connus
- Le sol et le tapis scintillent s'ils sont à moins de 1 cm.
```

### 4.6 Modèles de demandes

**A. Ajouter une fonction**
```text
Contexte : ETAT.md. Fichiers utiles : src/jeu.js (pas), src/vue.js (REACTIONS).
Ajoute : [une phrase, du point de vue du joueur].
Règles : [2 à 4 valeurs : durée, distance, dégâts].
Retours : image […], caméra […], son […].
Ne touche pas à : [fichiers ou comportements].
Fini quand : [un fait observable], et essai.py passe.
Modifications ciblées, réglages commentés dans reglages.js. Ne réaffiche pas le code.
```

**B. Corriger un bug**
```text
Bug : [ce que je vois]. Attendu : [ce que je veux].
Pour le reproduire : [étapes]. Toujours / parfois. Appareil et qualité affichée (touche I) : […].
Apparu après : [dernier changement]. Première erreur de la console : [1 ligne].
Piste : src/[fichier].js, fonction [nom].
Trouve d'abord la cause et dis-la en une phrase. Ajoute dans essai.py un test qui échoue, puis corrige.
Rien d'autre ne change.
```

**C. Liste de retouches après une partie**
```text
J'ai joué 10 minutes. Corrige dans cet ordre, une modification ciblée par point :
1. [lieu ou action] : [défaut] → [voulu]
2. …
Si un point demande plus de 50 lignes, ne le fais pas : dis-le-moi.
À la fin : ce qui est fait, ce qui ne l'est pas, ce qui n'est pas vérifié. Mets ETAT.md à jour.
```

**Démarrer un nouveau jeu**
```text
Lis GAME_BLUEPRINT.md. Mon idée : [une à trois phrases]. Ambiance : [référence ou image].
Appareil : [ordinateur / téléphone]. Joueurs : [seul / à plusieurs].
Fais seulement la phase 0 : ETAT.md, SOURCES.md, recherche de ressources avec licences.
Pose-moi 5 questions au plus, puis attends mon accord avant la phase 1.
```

---

## 5. Sources et références

**Règle pour l'IA.** Une fonction Three.js trouvée dans un exemple ou un tutoriel peut avoir changé de nom. Vérifier dans cet ordre : le code du projet, les fichiers de la version installée (`node_modules/three/src`), le guide de migration, puis la documentation en ligne, qui décrit la **dernière** version et non r160.

### 5.1 Pages relues le 25 décembre 2026

| Référence | Pour vérifier |
|---|---|
| [Guide de migration Three.js](https://github.com/mrdoob/three.js/wiki/Migration-Guide) | Tout changement de version (copie lue : jusqu'à r187) |
| [Notes de la version r188](https://github.com/mrdoob/three.js/releases/tag/r188) | Dernière version publiée, 21 décembre 2026 |
| [Consignes Three.js pour les IA](https://threejs.org/docs/llms.txt) | Bon usage actuel. Vise r188 : à adapter pour r160 |
| [Gestion des couleurs](https://threejs.org/manual/en/color-management.html) | `colorSpace`, conversion de sortie |
| [Libérer la mémoire](https://threejs.org/manual/en/how-to-dispose-of-objects.html) | `dispose()` |
| [Courbes de tons de Three.js](https://github.com/mrdoob/three.js/blob/dev/src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js) | Matrices AgX |
| [Fix Your Timestep](https://gafferongames.com/post/fix_your_timestep/) | Pas fixe, interpolation, spirale de retard |
| [Bonnes pratiques WebGL, MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) | Appels, mémoire, lectures bloquantes |
| [requestAnimationFrame, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) | Cadence selon l'écran |
| [Visibilité de la page, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) | Onglet caché |
| [Web Audio, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) | Démarrage au clic |
| [Capture de la souris, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API) | Geste requis, erreurs |
| [KeyboardEvent.code, MDN](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code) | ZQSD et WASD |
| [Manettes, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API) | Lecture à chaque image |
| [Interpolation des entités, G. Gambetta](https://www.gabrielgambetta.com/entity-interpolation.html) | Multijoueur |
| [esbuild](https://esbuild.github.io/api/) et [Playwright](https://playwright.dev/docs/api/class-page) | Construction et tests |
| [Réduire les tokens, Claude Code](https://code.claude.com/docs/en/costs) et [bonnes pratiques](https://code.claude.com/docs/en/best-practices) | Section 4 |

### 5.2 Changements de Three.js après r160 qui piègent

| Version | Changement |
|---|---|
| r161 | `build/three.js` et `three.min.js` supprimés : modules seulement |
| r162 | `WebGLMultipleRenderTargets` remplacé par l'option `count` |
| r163 | WebGL 1 abandonné. `envMapIntensity` n'agit plus sur `scene.environment` : utiliser `scene.environmentIntensity` |
| r164 | Fragment `lightmap_fragment` supprimé |
| r178 | `MultiplyBlending` exige `premultipliedAlpha` |
| r182 | `PCFSoftShadowMap` déprécié avec WebGL : utiliser `PCFShadowMap` |
| r183 | `Clock` déprécié : utiliser `Timer` (ou `performance.now()`, comme ici) |
| r187 | Reflets PMREM refaits. `setViewport` et `setScissor` ne multiplient plus par la densité quand une cible est active |

Déjà périmé **avant** r160, mais fréquent dans les tutoriels : `.encoding` et `sRGBEncoding` (utiliser `.colorSpace` et `SRGBColorSpace`), `THREE.Geometry` (utiliser `BufferGeometry`).

Les matières modifiées avec `onBeforeCompile` dépendent des fragments internes de Three.js : les relire à **chaque** changement de version. Rester sur `WebGLRenderer` ; `WebGPURenderer` demanderait de réécrire tous nos shaders en TSL.

### 5.3 Outils et ressources, avec licence

| Ressource | Type | Licence | Rôle |
|---|---|---|---|
| [Three.js](https://github.com/mrdoob/three.js) | Bibliothèque | MIT (vérifiée) | Affichage 3D |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | Bibliothèque | MIT (vérifiée) | Rayons rapides. Compatibilité r160 à vérifier |
| [esbuild](https://github.com/evanw/esbuild), [meshoptimizer](https://github.com/zeux/meshoptimizer) | Outils | MIT (vérifiée) | Assemblage, allègement des modèles |
| [Embree](https://github.com/RenderKit/embree), [embreex](https://github.com/trimesh/embreex) | Atelier | Apache 2.0 ; BSD 2 clauses (vérifiées) | Lumière et visibilité calculées d'avance |
| [Poly Haven](https://polyhaven.com/license) | Matières, ciels, modèles | CC0 (vérifiée) | Matières. [Copie en 1k sur Hugging Face](https://huggingface.co/datasets/hanshuo123i/polyhaven-textures-1k) |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | Personnages | MIT (vérifiée) | Silhouettes animées |
| [100STYLE](https://www.ianxmason.com/100style/) | Mouvements | CC BY 4.0 (vérifiée) : citer les auteurs | Démarches. [Copie GLB sur Hugging Face](https://huggingface.co/datasets/codepawl/100style-glb) |
| [Objaverse](https://huggingface.co/datasets/allenai/objaverse) | Modèles 3D | **Différente pour chaque objet** : à vérifier un par un | Objets de décor |
| [Fraunces](https://fontsource.org/fonts/fraunces), [IBM Plex Mono](https://fontsource.org/fonts/ibm-plex-mono) | Polices | OFL 1.1 (vérifiée) | Interface |

Licences vérifiées pendant POTD (23 au 25 décembre 2026). À revérifier à chaque nouveau projet.

### 5.4 À vérifier avant usage

- [Juice It or Lose It, GDC](https://gdcvault.com/play/1016789/Juice-It-or-Lose) : conférence sur les retours de jeu, trouvée mais non visionnée.
- Hunyuan3D : écarté du Kart, licence hors Union européenne.
- TRELLIS.2 : MIT d'après nos notes, jamais testé, téléchargement bloqué.
- Images trouvées, photos et œuvres : un auteur reste protégé 70 ans après sa mort en France. Demander l'accord avant un partage public.
