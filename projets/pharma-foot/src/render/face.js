/* Photo du joueur mise au style du jeu : visage détouré en ovale (le décor de
   la pièce disparaît), fondu dans la teinte de peau relevée sur la photo, puis
   réduit en aplats comme le reste du décor. */

/* ---- Réglages ---- */
const GRID = 150;       // finesse : 32 = très cubique, 96 = aplats fins, 150+ = photo
const LEVELS = 18;      // nombre de tons par couleur : 4 = affiche, 18+ = photo
const SATURATION = 1.18;// 1 = couleurs d'origine
const OVAL = { x: 0.5, y: 0.5, rx: 0.33, ry: 0.44 };  // même gabarit que la manette

const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };

/* Teinte de peau : médiane des joues, du nez et du front. */
function skinTone(d, n) {
  const px = [];
  for (const [cx, cy] of [[0.4, 0.56], [0.6, 0.56], [0.5, 0.52], [0.5, 0.32]])
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
      const i = ((Math.round(cy * n) + y) * n + Math.round(cx * n) + x) * 4;
      px.push([d[i], d[i + 1], d[i + 2]]);
    }
  px.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  const m = px[px.length >> 1];
  // garde-fou : photo trop sombre, brûlée ou teintée
  const l = (m[0] + m[1] + m[2]) / 3, k = l < 45 ? 45 / Math.max(8, l) : l > 225 ? 225 / l : 1;
  const c = m.map((v) => Math.min(255, v * k));
  c[0] = Math.max(c[0], c[2] * 1.05);
  return c;
}

/* Teinte des cheveux : haut de l'ovale. Un front dégarni donne la peau, et
   c'est voulu ; un vert ou un bleu trahit le décor, on garde alors le choix
   fait sur la manette (null). */
function hairTone(d, n) {
  const px = [];
  for (const cx of [0.4, 0.45, 0.5, 0.55, 0.6]) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
    const i = ((Math.round((OVAL.y - OVAL.ry * 0.9) * n) + y) * n + Math.round(cx * n) + x) * 4;
    px.push([d[i], d[i + 1], d[i + 2]]);
  }
  px.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  const c = px[px.length >> 1];
  return c[2] > c[0] + 14 || c[1] > c[0] + 10 ? null : c;
}

export function stylizeFace(img, size = 256) {
  const n = GRID, c = canvas(n), x = c.getContext('2d', { willReadFrequently: true });
  const side = Math.min(img.width, img.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, n, n);
  const im = x.getImageData(0, 0, n, n), d = im.data, s = skinTone(d, n), hr = hairTone(d, n);
  // recadrage sur l'ovale : le visage remplit toute la face de la tête
  const src = new Uint8ClampedArray(d), w = OVAL.rx * 1.12, h = OVAL.ry * 1.06;
  const step = 255 / (LEVELS - 1);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1;
    const sx = Math.min(n - 1, Math.max(0, Math.round((OVAL.x + u * w) * n - 0.5)));
    const sy = Math.min(n - 1, Math.max(0, Math.round((OVAL.y + v * h) * n - 0.5)));
    const q = (sy * n + sx) * 4, o = (j * n + i) * 4;
    const r = Math.sqrt(u * u + v * v), a = 1 - Math.min(1, Math.max(0, (r - 0.8) / 0.18));
    let R = src[q], G = src[q + 1], B = src[q + 2];
    const L = R * 0.3 + G * 0.59 + B * 0.11;
    R = L + (R - L) * SATURATION; G = L + (G - L) * SATURATION; B = L + (B - L) * SATURATION;
    R = Math.round(R / step) * step; G = Math.round(G / step) * step; B = Math.round(B / step) * step;
    d[o] = s[0] + (R - s[0]) * a; d[o + 1] = s[1] + (G - s[1]) * a; d[o + 2] = s[2] + (B - s[2]) * a; d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const out = canvas(size), y = out.getContext('2d');
  y.imageSmoothingQuality = 'high';
  y.drawImage(c, 0, 0, size, size);
  const rgb = (c) => 'rgb(' + c.map((v) => Math.round(v)).join(',') + ')';
  return { canvas: out, skin: rgb(s), hair: hr && rgb(hr) };
}
