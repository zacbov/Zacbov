/* =====================================================================
   QR — encodeur autonome (mode octet, niveaux L/M, versions 1 à 6)
   Suffisant pour une URL de ~100 caractères. Aucune dépendance.
   ===================================================================== */
/* Encodeur QR validé par décodage réel (jsQR) sur 20 cas.
   Converti en module ES, logique inchangée. */
'use strict';

  /* ---------- corps de Galois GF(256) ---------- */
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (function () {
    let x = 1;
    for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();
  function mul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }
  function polyMul(a, b) {
    const r = new Uint8Array(a.length + b.length - 1);
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) r[i + j] ^= mul(a[i], b[j]);
    return r;
  }
  function genPoly(n) {
    let p = new Uint8Array([1]);
    for (let i = 0; i < n; i++) p = polyMul(p, new Uint8Array([1, EXP[i]]));
    return p;
  }
  function rsEncode(data, ecLen) {
    const gen = genPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const c = res[i];
      if (!c) continue;
      for (let j = 0; j < gen.length; j++) res[i + j] ^= mul(gen[j], c);
    }
    return res.slice(data.length);
  }

  /* ---------- tables (versions 1..6) ---------- */
  // [ codewords EC par bloc, [ [nb blocs, codewords data par bloc], ... ] ]
  const TABLE = {
    L: { 1: [7, [[1, 19]]], 2: [10, [[1, 34]]], 3: [15, [[1, 55]]], 4: [20, [[1, 80]]], 5: [26, [[1, 108]]], 6: [18, [[2, 68]]] },
    M: { 1: [10, [[1, 16]]], 2: [16, [[1, 28]]], 3: [26, [[1, 44]]], 4: [18, [[2, 32]]], 5: [24, [[2, 43]]], 6: [16, [[4, 27]]] }
  };
  const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34] };
  const ECBITS = { L: 1, M: 0, Q: 3, H: 2 };

  function dataCapacity(v, lvl) {
    const [, groups] = TABLE[lvl][v];
    let cw = 0;
    for (const [n, d] of groups) cw += n * d;
    return cw;
  }

  function utf8(str) {
    const out = [];
    for (const ch of str) {
      let c = ch.codePointAt(0);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c < 0x10000) { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
      else { out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    return out;
  }

  /* ---------- flux de bits ---------- */
  function bitStream() {
    const bits = [];
    return {
      bits: bits,
      put(val, len) { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); }
    };
  }

  function makeCodewords(bytes, v, lvl) {
    const [ecLen, groups] = TABLE[lvl][v];
    const totalData = dataCapacity(v, lvl);
    const bs = bitStream();
    bs.put(4, 4);                 // mode octet
    bs.put(bytes.length, 8);      // compteur (versions 1..9)
    for (const b of bytes) bs.put(b, 8);
    const cap = totalData * 8;
    bs.put(0, Math.min(4, cap - bs.bits.length));           // terminateur
    while (bs.bits.length % 8) bs.bits.push(0);
    const cw = [];
    for (let i = 0; i < bs.bits.length; i += 8) {
      let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bs.bits[i + j];
      cw.push(b);
    }
    const PAD = [0xec, 0x11];
    let k = 0;
    while (cw.length < totalData) cw.push(PAD[k++ % 2]);

    // découpage en blocs + Reed-Solomon
    const dataBlocks = [], ecBlocks = [];
    let off = 0;
    for (const [n, d] of groups) {
      for (let i = 0; i < n; i++) {
        const blk = cw.slice(off, off + d); off += d;
        dataBlocks.push(blk);
        ecBlocks.push(rsEncode(Uint8Array.from(blk), ecLen));
      }
    }
    // entrelacement
    const out = [];
    const maxD = Math.max(...dataBlocks.map(b => b.length));
    for (let i = 0; i < maxD; i++) for (const b of dataBlocks) if (i < b.length) out.push(b[i]);
    for (let i = 0; i < ecLen; i++) for (const b of ecBlocks) out.push(b[i]);
    return out;
  }

  /* ---------- matrice ---------- */
  function newGrid(size) {
    const m = [], fn = [];
    for (let i = 0; i < size; i++) { m.push(new Uint8Array(size)); fn.push(new Uint8Array(size)); }
    return { m, fn, size };
  }
  function setFn(g, r, c, v) { if (r < 0 || c < 0 || r >= g.size || c >= g.size) return; g.m[r][c] = v; g.fn[r][c] = 1; }

  function placeFunctions(g, v) {
    const s = g.size;
    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const rr = r0 + r, cc = c0 + c;
        if (rr < 0 || cc < 0 || rr >= s || cc >= s) continue;
        const inRing = (r >= 0 && r <= 6 && (c === 0 || c === 6)) || (c >= 0 && c <= 6 && (r === 0 || r === 6));
        const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setFn(g, rr, cc, (inRing || inCore) ? 1 : 0);
      }
    };
    finder(0, 0); finder(0, s - 7); finder(s - 7, 0);
    // timing
    for (let i = 8; i < s - 8; i++) { setFn(g, 6, i, i % 2 === 0 ? 1 : 0); setFn(g, i, 6, i % 2 === 0 ? 1 : 0); }
    // alignement
    const cen = ALIGN[v];
    for (const r of cen) for (const c of cen) {
      if ((r === 6 && c === 6) || (r === 6 && c === cen[cen.length - 1]) || (r === cen[cen.length - 1] && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
        const ring = Math.max(Math.abs(dr), Math.abs(dc));
        setFn(g, r + dr, c + dc, (ring === 1) ? 0 : 1);
      }
    }
    // module noir + zones de format réservées
    setFn(g, s - 8, 8, 1);
    for (let i = 0; i < 9; i++) { if (!g.fn[8][i]) setFn(g, 8, i, 0); if (!g.fn[i][8]) setFn(g, i, 8, 0); }
    for (let i = 0; i < 8; i++) { if (!g.fn[s - 1 - i][8]) setFn(g, s - 1 - i, 8, 0); if (!g.fn[8][s - 1 - i]) setFn(g, 8, s - 1 - i, 0); }
  }

  function placeData(g, codewords) {
    const s = g.size;
    let bit = 0;
    const total = codewords.length * 8;
    const getBit = i => (codewords[i >> 3] >> (7 - (i & 7))) & 1;
    let upward = true;
    for (let col = s - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let i = 0; i < s; i++) {
        const row = upward ? s - 1 - i : i;
        for (let k = 0; k < 2; k++) {
          const c = col - k;
          if (g.fn[row][c]) continue;
          g.m[row][c] = bit < total ? getBit(bit) : 0;
          bit++;
        }
      }
      upward = !upward;
    }
  }

  const MASKS = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  ];

  function applyMask(g, k) {
    const f = MASKS[k];
    for (let r = 0; r < g.size; r++) for (let c = 0; c < g.size; c++) {
      if (!g.fn[r][c] && f(r, c)) g.m[r][c] ^= 1;
    }
  }

  function formatBits(lvl, mask) {
    let data = (ECBITS[lvl] << 3) | mask;
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
    return ((data << 10) | rem) ^ 0x5412;
  }
  function placeFormat(g, lvl, mask) {
    const s = g.size, f = formatBits(lvl, mask);
    for (let i = 0; i < 15; i++) {
      const b = (f >> i) & 1;
      // copie verticale (colonne 8)
      if (i < 6) g.m[i][8] = b;
      else if (i < 8) g.m[i + 1][8] = b;
      else g.m[s - 15 + i][8] = b;
      // copie horizontale (ligne 8)
      if (i < 8) g.m[8][s - 1 - i] = b;
      else if (i === 8) g.m[8][7] = b;
      else g.m[8][14 - i] = b;
    }
    g.m[s - 8][8] = 1;
  }

  function penalty(g) {
    const s = g.size, m = g.m;
    let p = 0;
    // règle 1 : séries
    for (let r = 0; r < s; r++) {
      let run = 1;
      for (let c = 1; c < s; c++) {
        if (m[r][c] === m[r][c - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; }
        else run = 1;
      }
    }
    for (let c = 0; c < s; c++) {
      let run = 1;
      for (let r = 1; r < s; r++) {
        if (m[r][c] === m[r - 1][c]) { run++; if (run === 5) p += 3; else if (run > 5) p++; }
        else run = 1;
      }
    }
    // règle 2 : blocs 2x2
    for (let r = 0; r < s - 1; r++) for (let c = 0; c < s - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) p += 3;
    }
    // règle 3 : motifs 1:1:3:1:1
    const pat1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], pat2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    const match = (arr, pat) => { for (let i = 0; i < 11; i++) if (arr[i] !== pat[i]) return false; return true; };
    for (let r = 0; r < s; r++) for (let c = 0; c <= s - 11; c++) {
      const w = []; for (let i = 0; i < 11; i++) w.push(m[r][c + i]);
      if (match(w, pat1) || match(w, pat2)) p += 40;
    }
    for (let c = 0; c < s; c++) for (let r = 0; r <= s - 11; r++) {
      const w = []; for (let i = 0; i < 11; i++) w.push(m[r + i][c]);
      if (match(w, pat1) || match(w, pat2)) p += 40;
    }
    // règle 4 : proportion de noir
    let dark = 0;
    for (let r = 0; r < s; r++) for (let c = 0; c < s; c++) dark += m[r][c];
    const ratio = (dark * 100) / (s * s);
    p += Math.floor(Math.abs(ratio - 50) / 5) * 10;
    return p;
  }

  function matrix(text, lvl) {
    lvl = lvl || 'M';
    const bytes = utf8(String(text));
    let v = 0;
    for (let i = 1; i <= 6; i++) {
      if (bytes.length <= dataCapacity(i, lvl) - 2) { v = i; break; }
    }
    if (!v) throw new Error('QR : texte trop long (' + bytes.length + ' octets)');
    const cw = makeCodewords(bytes, v, lvl);

    let best = null, bestScore = Infinity;
    for (let k = 0; k < 8; k++) {
      const g = newGrid(17 + 4 * v);
      placeFunctions(g, v);
      placeData(g, cw);
      applyMask(g, k);
      placeFormat(g, lvl, k);
      const sc = penalty(g);
      if (sc < bestScore) { bestScore = sc; best = g; }
    }
    return { modules: best.m, size: best.size, version: v };
  }

  function draw(canvas, text, opts) {
    opts = opts || {};
    const lvl = opts.level || 'M';
    const quiet = opts.quiet == null ? 3 : opts.quiet;
    const qr = matrix(text, lvl);
    const n = qr.size + quiet * 2;
    const px = Math.max(1, Math.floor((opts.size || 220) / n));
    canvas.width = canvas.height = n * px;
    const x = canvas.getContext('2d');
    x.fillStyle = opts.light || '#ffffff';
    x.fillRect(0, 0, canvas.width, canvas.height);
    x.fillStyle = opts.dark || '#000000';
    for (let r = 0; r < qr.size; r++) for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r][c]) x.fillRect((c + quiet) * px, (r + quiet) * px, px, px);
    }
    return qr;
  }

export const QR = { matrix, draw };
export { matrix, draw };
