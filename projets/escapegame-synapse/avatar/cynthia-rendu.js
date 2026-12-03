/* cynthia-rendu.js : rendu plus réaliste de Cynthia dans la console (le .glb n'est pas modifié).
   - Combinaison : tissu (reflet « sheen » des textiles), fin tissage en relief, liserés turquoise et rouges légèrement lumineux.
   - Peau : reflet doux et chaud (diffusion sous la peau simulée), un peu moins brillante.
   - Éclairage de studio léger : lumière principale chaude de trois quarts, débouchage froid, deux contre-jours cyan qui
     détachent la silhouette du fond, rendu filmique (ACES).
   Réglages : ameliorer(A, { exposition, lueurLiseres, contreJour, tissage }) — ou ?rendu=0 dans l'adresse pour l'ancien rendu. */
export function ameliorer(A, o = {}) {
  const THREE = A.THREE, R = A.renderer, scene = A.scene;
  o = { exposition: 1.05, lueurLiseres: 0.9, contreJour: 1.0, tissage: 0.35, ...o };

  /* rendu filmique : hautes lumières douces, couleurs plus naturelles */
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = o.exposition;

  /* éclairage : on reprend les lumières d'avatar.js et on les règle */
  const dirs = scene.children.filter((l) => l.isDirectionalLight), hemi = scene.children.find((l) => l.isHemisphereLight);
  if (hemi) { hemi.color.set(0xdfe9ff); hemi.groundColor.set(0x1a2230); hemi.intensity = 0.45; }
  const [cle, debouche, dos] = dirs;
  if (cle) { cle.color.set(0xfff0e2); cle.intensity = 2.4; cle.position.set(-1.6, 2.8, 2.4); }        // principale chaude, de trois quarts
  if (debouche) { debouche.color.set(0xcfe0ff); debouche.intensity = 0.55; debouche.position.set(2.2, 1.0, 1.8); }   // débouchage froid
  if (dos) { dos.color.set(0xffffff); dos.intensity = 0.6; dos.position.set(0, 3, -2.5); }
  const rim = (x) => { const l = new THREE.DirectionalLight(0x7fe3ff, 1.5 * o.contreJour); l.position.set(x, 1.8, -2.2); scene.add(l); return l; };
  const rims = [rim(-1.8), rim(1.8)];                                                                    // contre-jours cyan (console)
  const bas = new THREE.PointLight(0x5fd6ff, 0.6 * o.contreJour, 3, 2); bas.position.set(0, 0.15, 0.6); scene.add(bas);   // lueur du projecteur au sol

  /* matières */
  const tissage = fabriquerTissage(THREE);
  const vus = new Map();
  A.root.traverse((m) => {
    if (!m.isMesh) return;
    m.material = [].concat(m.material).map((mt) => {
      if (!mt) return mt; if (vus.has(mt)) return vus.get(mt);
      let n = mt; const nom = mt.name || '';
      if (/Combinaison/i.test(nom)) {
        n = physique(THREE, mt);
        n.sheen = 0.3; n.sheenRoughness = 0.6; n.sheenColor = new THREE.Color(0x4a5d78); n.roughness = 0.66;
        n.normalMap = tissage; n.normalScale = new THREE.Vector2(o.tissage, o.tissage);
        n.clearcoat = 0.06; n.clearcoatRoughness = 0.55;
        const lueur = masqueLiseres(THREE, mt.map); if (lueur) { n.emissiveMap = lueur; n.emissive = new THREE.Color(0xffffff); n.emissiveIntensity = o.lueurLiseres; }
      } else if (/Peau/i.test(nom)) {
        n = physique(THREE, mt);
        n.sheen = 0.35; n.sheenRoughness = 0.4; n.sheenColor = new THREE.Color(0xd9967c);   // diffusion chaude sous la peau
        n.roughness = /OBS_Peau/.test(nom) ? 0.62 : 0.58; n.envMapIntensity = 0.5;
      } else if (/Shoes/i.test(nom)) { n = physique(THREE, mt); n.clearcoat = 0.4; n.clearcoatRoughness = 0.3; }
      vus.set(mt, n); return n;
    });
    if (m.material.length === 1) m.material = m.material[0];
  });
  return { rims, bas, tissage };
}

function physique(THREE, mt) {   // MeshStandard → MeshPhysical (mêmes cartes, mêmes réglages)
  const n = new THREE.MeshPhysicalMaterial();
  for (const k of ['name', 'map', 'normalMap', 'normalScale', 'roughnessMap', 'metalnessMap', 'roughness', 'metalness', 'color', 'transparent', 'alphaTest', 'side', 'opacity', 'envMapIntensity', 'aoMap', 'emissive', 'emissiveMap', 'emissiveIntensity', 'depthWrite', 'alphaMap']) if (mt[k] !== undefined) n[k] = mt[k] && mt[k].clone && !mt[k].isTexture ? mt[k].clone() : mt[k];
  n.envMapIntensity = mt.envMapIntensity ?? 0.35; return n;
}

/* tissage fin (carte de relief) : petite toile répétée */
function fabriquerTissage(THREE) {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * Math.PI * 2 * 16, v = (y / N) * Math.PI * 2 * 16;
    const fil = Math.sign(Math.sin(u / 2) * Math.sin(v / 2));             // fils qui passent dessus / dessous
    const dx = Math.cos(u) * 0.5 * (fil > 0 ? 1 : 0.4), dy = Math.cos(v) * 0.5 * (fil > 0 ? 0.4 : 1);
    const i = (y * N + x) * 4; im.data[i] = 128 + dx * 90; im.data[i + 1] = 128 + dy * 90; im.data[i + 2] = 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 24); t.colorSpace = THREE.NoColorSpace; return t;
}

/* liserés lumineux : pixels turquoise / rouges saturés de la texture de la combinaison */
function masqueLiseres(THREE, map) {
  const img = map && map.image; if (!img || !img.width) return null;
  const W = Math.min(2048, img.width), H = Math.round(img.height * W / img.width), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], gg = p[i + 1], b = p[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
    const turquoise = gg > 120 && b > 120 && r < 0.6 * gg, rouge = r > 140 && gg < 0.45 * r && b < 0.55 * r;
    const k = sat > 0.45 && mx > 110 && (turquoise || rouge) ? Math.min(1, (sat - 0.45) * 3) : 0;
    p[i] *= k; p[i + 1] *= k; p[i + 2] *= k; p[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = map.flipY; t.channel = map.channel; return t;
}
