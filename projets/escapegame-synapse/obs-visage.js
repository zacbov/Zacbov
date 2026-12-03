/* OBS — animation du visage 3D (obs_visage_rig.glb)
   Lèvres calées sur la voix Piper comme l'avatar patient : on suit la position réelle dans la phrase (OBS.parole())
   et on forme la bouche lettre par lettre (visèmes A, É, I, O, OU, M/B/P, F/V…), ouverte selon le volume du son.
   Clignements naturels, sourire à la demande, petits mouvements de tête facultatifs.
   Aucun import : marche avec n'importe quelle version récente de three.js.

   Branchement, après le chargement du modèle :
     <script src="obs-visage.js"></script>
     const visage = OBSVisage.brancher(gltf.scene);              // ou un tableau : [modeleNormal, modeleHologramme]
     // dans la boucle de rendu :
     visage.maj(horloge.getDelta());                               // dt en secondes

   Double modèle (rendu « normal + hologramme par-dessus ») :
     const holo = OBSVisage.hologramme(THREE, gltf.scene);       // copie du modèle, même place, matériau hologramme
     groupe.add(gltf.scene, holo.objet);
     const visage = OBSVisage.brancher([gltf.scene, holo.objet], { tete: true, noeudTete: groupe }); // les deux bouches bougent ensemble
     // dans la boucle : holo.maj(dt, OBS.amplitude());   pour changer de teinte : holo.couleur('#ff5a5f')
     Si tu charges le .glb deux fois toi-même avec ton propre shader, passe simplement les deux scènes à brancher([...]).

   Options : OBSVisage.brancher(racines, {
     parole: () => OBS.parole(),         // par défaut si obs-client.js est chargé : { texte, position, amplitude } ou null
     amplitude: () => OBS.amplitude(),   // utilisé seul si parole() n'est pas disponible
     intensite: 1,                       // 0.6 = bouche plus discrète, 1.3 = plus marquée
     tete: false,                        // true = légers mouvements de tête (respiration, hochements en parlant)
     noeudTete: racines[0],              // l'objet à faire bouger si tete: true (mettre le groupe qui contient les deux modèles)
   });
   Pendant le jeu :
     visage.expression('sourire', 0.5);  // 0 pour revenir au neutre ; marche aussi avec un nom de forme, ex. 'Jaw_Down'
     visage.cligner();                   // clignement immédiat
   Formes disponibles (mêmes noms que les avatars patients) : Jaw_Down, MouthOpen, Smile_Left/Right,
   MouthWhistle_NarrowAdjust_Left/Right, MouthNarrow_Left/Right, UpperLipIn, LowerLipIn, Blink_Left/Right.
*/
(function () {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const W = 'MouthWhistle_NarrowAdjust_';
  const D2 = (n, v) => ({ [n + '_Left']: v, [n + '_Right']: v });

  /* visèmes : même table que avatar.js (patients), un peu plus ouverte pour la tête d'OBS */
  const VIS = {
    A: { Jaw_Down: .7, MouthOpen: .55 },
    E: { Jaw_Down: .38, MouthOpen: .15, ...D2('Smile', .35) },
    I: { Jaw_Down: .16, ...D2('Smile', .55) },
    O: { Jaw_Down: .42, MouthOpen: .3, [W + 'Left']: .5, [W + 'Right']: .5 },
    U: { Jaw_Down: .14, [W + 'Left']: .85, [W + 'Right']: .85, ...D2('MouthNarrow', .45) },
    EU: { Jaw_Down: .3, [W + 'Left']: .4, [W + 'Right']: .4 },
    M: { UpperLipIn: .55, LowerLipIn: .55 },
    F: { LowerLipIn: .75, Jaw_Down: .05 },
    CH: { Jaw_Down: .15, [W + 'Left']: .35, [W + 'Right']: .35 },
    T: { Jaw_Down: .16, MouthOpen: .08 },
    S: { Jaw_Down: .1, ...D2('Smile', .2) },
    K: { Jaw_Down: .2, MouthOpen: .05 },
    _: {},
  };
  function visemes(text) {
    const t = String(text || '').toLowerCase(), out = new Array(t.length).fill('_');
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
  // repli sans texte (voix sans position) : une forme de voyelle tirée à chaque nouvelle syllabe
  const VOY = [VIS.A, VIS.E, VIS.O, VIS.U, { Jaw_Down: .55, MouthOpen: .35, ...D2('Smile', .2) }];

  function brancher(racines, opt = {}) {
    racines = [].concat(racines).filter(Boolean);
    const meshes = [];
    for (const r of racines) r.traverse((o) => { if (o.morphTargetDictionary && o.morphTargetInfluences) meshes.push(o); });
    if (!meshes.length) console.warn('OBSVisage : aucune forme trouvée. Est-ce bien obs_visage_rig.glb ?');
    const noms = [...new Set(meshes.flatMap((m) => Object.keys(m.morphTargetDictionary)))];
    const paroleFn = opt.parole || (() => (window.OBS && OBS.parole ? OBS.parole() : null));
    const ampFn = opt.amplitude || (() => (window.OBS && OBS.amplitude ? OBS.amplitude() : 0));
    const k = opt.intensite ?? 1;
    const tete = opt.tete ? (opt.noeudTete || racines[0]) : null;
    const r0 = tete ? { x: tete.rotation.x, y: tete.rotation.y, z: tete.rotation.z } : null;
    const cur = {}, tgt = {}, expr = {};
    let t = 0, env = 0, prev = 0, forme = VOY[0], syl = 1, nextBlink = 1.2, blinkT = -9, texteVu = null, VQ = [];

    const poser = (n, v) => { for (const m of meshes) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = v; } };
    const ajouter = (obj, x) => { if (x > 0) for (const n in obj) tgt[n] = (tgt[n] || 0) + obj[n] * x; };

    function maj(dt = 1 / 60) {
      dt = Math.min(Math.max(dt, 0), 0.1); t += dt;
      for (const n of noms) tgt[n] = 0;
      const p = paroleFn();
      const a = clamp((p ? p.amplitude : ampFn()) * k);
      env += (a - env) * (1 - Math.exp(-dt * (a > env ? 28 : 11)));      // attaque rapide, relâche douce

      if (p && p.texte) {
        // comme le patient : position réelle dans le texte, ouverture selon le volume du son
        if (p.texte !== texteVu) { texteVu = p.texte; VQ = visemes(p.texte); }
        const pos = clamp(p.position) * VQ.length, i = Math.floor(pos), f = pos - i;
        const o = env > 0.02 ? Math.min(1.1, 0.12 + 1.3 * env) * k : 0;
        ajouter(VIS[VQ[i] || '_'], (1 - f) * o); ajouter(VIS[VQ[i + 1] || '_'], f * o);
      } else {
        texteVu = null;
        syl += dt;
        if (env > 0.12 && env - prev > 0.012 && syl > 0.12) { forme = VOY[(Math.random() * VOY.length) | 0]; syl = 0; }
        ajouter(forme, clamp((env - 0.04) * 1.7) * 0.9);
      }
      prev = env;
      for (const n in expr) tgt[n] = (tgt[n] || 0) + expr[n];

      if (t > nextBlink) { blinkT = t; nextBlink = t + 2.2 + Math.random() * 3.8; if (Math.random() < 0.15) nextBlink = t + 0.35; }
      const x = (t - blinkT) / 0.17, b = x >= 0 && x < 1 ? Math.sin(x * Math.PI) : 0;

      for (const n of noms) {
        if (n.startsWith('Blink_')) { cur[n] = clamp(Math.max(b, tgt[n] || 0)); }
        else { const c = cur[n] || 0; cur[n] = c + (clamp(tgt[n] || 0) - c) * (1 - Math.exp(-dt * 22)); }
        poser(n, cur[n]);
      }
      if (tete) {
        tete.rotation.x = r0.x + Math.sin(t * 0.7) * 0.012 + env * 0.035 * Math.sin(t * 5.1);
        tete.rotation.y = r0.y + Math.sin(t * 0.43) * 0.03;
        tete.rotation.z = r0.z + Math.sin(t * 0.31) * 0.01;
      }
    }

    return {
      maj, noms, meshes,
      get voix() { return env; },
      expression(n, v) { if (n === 'sourire') { expr.Smile_Left = v; expr.Smile_Right = v; } else expr[n] = v; },
      cligner() { nextBlink = t; },
    };
  }

  /* Copie « hologramme » du modèle, posée exactement au même endroit, à superposer au modèle normal
     (le même « truc » que deux .glb aux mêmes coordonnées, mais sans charger le fichier deux fois).
     Matériau three.js standard modifié (onBeforeCompile) : les formes de la bouche marchent sans rien ajouter.
     Options : couleur '#7fe3ff', force 1 (intensité), lignes 140 (lignes de balayage par unité de hauteur),
               bas 0.35 (hauteur, en unités du modèle, sous laquelle l'hologramme prend le dessus : cou, épaules),
               cacher /Bouche/ (maillages sans hologramme, pour que l'intérieur de la bouche reste sombre). */
  function hologramme(THREE, source, opt = {}) {
    const o = { couleur: '#7fe3ff', force: 1, lignes: 140, bas: 0.35, cacher: /Bouche/i, ...opt };
    const objet = source.clone(true);
    objet.name = (source.name || 'OBS') + '_Hologramme';
    const U = { uTemps: { value: 0 }, uCouleur: { value: new THREE.Color(o.couleur) }, uForce: { value: o.force }, uVoix: { value: 0 },
      uLignes: { value: o.lignes }, uBas: { value: o.bas }, uScintille: { value: 0.15 } };
    const mats = new Map();
    const fabriquer = (m0) => {
      if (mats.has(m0)) return mats.get(m0);
      const m = new THREE.MeshBasicMaterial({ map: (m0 && m0.map) || null, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, toneMapped: false });
      m.name = ((m0 && m0.name) || '') + '_Holo';
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = 'varying vec3 vHoloMonde;\nvarying vec3 vHoloN;\nvarying vec3 vHoloV;\n' + sh.vertexShader.replace('#include <project_vertex>',
          `#include <project_vertex>
  vHoloMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vHoloN = normalize(normalMatrix * normal);
  vHoloV = -mvPosition.xyz;`);
        sh.fragmentShader = `uniform float uTemps, uForce, uVoix, uLignes, uBas, uScintille;
uniform vec3 uCouleur;
varying vec3 vHoloMonde;
varying vec3 vHoloN;
varying vec3 vHoloV;
float holoBruit(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
` + sh.fragmentShader.replace('#include <dithering_fragment>',
          `#include <dithering_fragment>
  float fres = pow(1.0 - abs(dot(normalize(vHoloN), normalize(vHoloV))), 2.2);
  float y = vHoloMonde.y;
  float ligne = 0.6 + 0.4 * sin(y * uLignes * 6.2832 - uTemps * 3.0);
  float bande = exp(-pow((fract(uTemps * 0.09) * 1.8 - 0.4 - y) * 10.0, 2.0));
  float basse = 1.0 - smoothstep(uBas - 0.25, uBas + 0.05, y);
  float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  float scint = 1.0 - uScintille * step(0.985, holoBruit(vec2(floor(uTemps * 20.0), floor(y * 50.0))));
  float a = (0.08 + 0.6 * fres + 0.6 * basse + 0.3 * bande + 0.2 * uVoix) * ligne * scint;
  vec3 c = uCouleur * (0.35 + 0.9 * lum) + vec3(0.6, 0.9, 1.0) * fres * 0.3;
  gl_FragColor = vec4(c * a * uForce, 1.0);`);
      };
      m.customProgramCacheKey = () => 'obs-holo-1';
      mats.set(m0, m); return m;
    };
    objet.traverse((n) => {
      if (!n.isMesh) return;
      const m0 = Array.isArray(n.material) ? n.material : [n.material];
      if (o.cacher && m0.some((m) => o.cacher.test((m && m.name) || ''))) { n.visible = false; return; }
      n.material = Array.isArray(n.material) ? m0.map(fabriquer) : fabriquer(n.material);
      n.renderOrder = 2;
    });
    return {
      objet, uniforms: U,
      maj(dt, voix = 0) { U.uTemps.value += Math.min(0.1, dt || 0); U.uVoix.value += (voix - U.uVoix.value) * 0.25; },
      couleur(c) { U.uCouleur.value.set(c); },
      force(f) { U.uForce.value = f; },
      scintiller(x) { U.uScintille.value = x; },
    };
  }

  window.OBSVisage = { brancher, hologramme, visemes };
})();
