/* =======================================================================
   Encodeur QR minimal — mode octet, correction d'erreur L, versions 1→10.
   Suffisant pour une URL de manette (271 caractères au maximum).
   Aucune dépendance : tout est calculé, y compris les codes BCH.
   ======================================================================= */
function qrEncoder() {

  /* --- Corps de Galois GF(256), polynôme générateur 0x11d --- */
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (function () {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();
  const mul = (a, b) => (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]];

  /* Polynôme générateur de Reed-Solomon de degré n */
  function genPoly(n) {
    let p = [1];
    for (let i = 0; i < n; i++) {
      const q = new Array(p.length + 1).fill(0);
      for (let j = 0; j < p.length; j++) {
        q[j] ^= p[j];
        q[j + 1] ^= mul(p[j], EXP[i]);
      }
      p = q;
    }
    return p;
  }

  function reedSolomon(data, nEc) {
    const gen = genPoly(nEc);
    const res = new Array(nEc).fill(0);
    for (const d of data) {
      const facteur = d ^ res[0];
      res.shift();
      res.push(0);
      for (let i = 0; i < nEc; i++) res[i] ^= mul(gen[i + 1], facteur);
    }
    return res;
  }

  /* --- Tables des versions, niveau L uniquement ---
     [codewords de correction par bloc, blocs groupe1, données/bloc g1,
      blocs groupe2, données/bloc g2] */
  const BLOCS = {
    1:  [7,  1, 19,  0, 0],
    2:  [10, 1, 34,  0, 0],
    3:  [15, 1, 55,  0, 0],
    4:  [20, 1, 80,  0, 0],
    5:  [26, 1, 108, 0, 0],
    6:  [18, 2, 68,  0, 0],
    7:  [20, 2, 78,  0, 0],
    8:  [24, 2, 97,  0, 0],
    9:  [30, 2, 116, 0, 0],
    10: [18, 2, 68,  2, 69]
  };
  const ALIGNEMENTS = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
    6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
  };

  const donneesTotales = (v) => {
    const b = BLOCS[v];
    return b[1] * b[2] + b[3] * b[4];
  };
  const capaciteOctets = (v) => donneesTotales(v) - (v >= 10 ? 3 : 2);

  /* --- Codes BCH pour les informations de format et de version --- */
  function bch(valeur, poly, bits) {
    let d = valeur << bits;
    const degre = poly.toString(2).length - 1;
    while (d.toString(2).length - 1 >= degre) {
      d ^= poly << (d.toString(2).length - 1 - degre);
    }
    return d;
  }
  // Niveau L = 01 sur deux bits
  const infoFormat = (masque) => (((0b01 << 3 | masque) << 10) | bch(0b01 << 3 | masque, 0x537, 10)) ^ 0x5412;
  const infoVersion = (v) => (v << 12) | bch(v, 0x1f25, 12);

  /* --- Encodage principal --- */
  function encoder(texte) {
    const octets = [];
    for (const car of unescape(encodeURIComponent(texte))) octets.push(car.charCodeAt(0));

    let version = 0;
    for (let v = 1; v <= 10; v++) {
      if (octets.length <= capaciteOctets(v)) { version = v; break; }
    }
    if (!version) throw new Error('Texte trop long pour un QR version 10 niveau L');

    const taille = version * 4 + 17;
    const bitsCompte = version >= 10 ? 16 : 8;

    /* Flux binaire */
    const bits = [];
    const pousser = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pousser(0b0100, 4);                 // mode octet
    pousser(octets.length, bitsCompte);
    octets.forEach(o => pousser(o, 8));

    const capaciteBits = donneesTotales(version) * 8;
    for (let i = 0; i < 4 && bits.length < capaciteBits; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);

    const motsDonnees = [];
    for (let i = 0; i < bits.length; i += 8) {
      let o = 0;
      for (let j = 0; j < 8; j++) o = (o << 1) | bits[i + j];
      motsDonnees.push(o);
    }
    const remplissage = [0xec, 0x11];
    let k = 0;
    while (motsDonnees.length < donneesTotales(version)) motsDonnees.push(remplissage[k++ % 2]);

    /* Découpage en blocs + correction d'erreur */
    const [nEc, b1, d1, b2, d2] = BLOCS[version];
    const blocsD = [], blocsE = [];
    let pos = 0;
    for (let i = 0; i < b1; i++) { blocsD.push(motsDonnees.slice(pos, pos + d1)); pos += d1; }
    for (let i = 0; i < b2; i++) { blocsD.push(motsDonnees.slice(pos, pos + d2)); pos += d2; }
    blocsD.forEach(b => blocsE.push(reedSolomon(b, nEc)));

    /* Entrelacement */
    const flux = [];
    const maxD = Math.max(d1, d2 || 0);
    for (let i = 0; i < maxD; i++) {
      for (const b of blocsD) if (i < b.length) flux.push(b[i]);
    }
    for (let i = 0; i < nEc; i++) {
      for (const b of blocsE) flux.push(b[i]);
    }

    /* --- Matrice --- */
    const mod = [], reserve = [];
    for (let i = 0; i < taille; i++) {
      mod.push(new Array(taille).fill(0));
      reserve.push(new Array(taille).fill(false));
    }
    const set = (x, y, v) => { mod[y][x] = v ? 1 : 0; reserve[y][x] = true; };

    // Motifs de repérage + séparateurs
    const reperage = (cx, cy) => {
      for (let dy = -1; dy <= 7; dy++) {
        for (let dx = -1; dx <= 7; dx++) {
          const x = cx + dx, y = cy + dy;
          if (x < 0 || y < 0 || x >= taille || y >= taille) continue;
          const bord = (dx >= 0 && dx <= 6 && (dy === 0 || dy === 6)) ||
                       (dy >= 0 && dy <= 6 && (dx === 0 || dx === 6));
          const coeur = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
          set(x, y, bord || coeur);
        }
      }
    };
    reperage(0, 0); reperage(taille - 7, 0); reperage(0, taille - 7);

    // Motifs d'alignement
    const al = ALIGNEMENTS[version];
    for (const cy of al) {
      for (const cx of al) {
        if ((cx === 6 && cy === 6) || (cx === 6 && cy === taille - 7) ||
            (cx === taille - 7 && cy === 6)) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const m = Math.max(Math.abs(dx), Math.abs(dy));
            set(cx + dx, cy + dy, m !== 1);
          }
        }
      }
    }

    // Motifs de synchronisation
    for (let i = 8; i < taille - 8; i++) {
      if (!reserve[6][i]) set(i, 6, i % 2 === 0);
      if (!reserve[i][6]) set(6, i, i % 2 === 0);
    }

    // Module sombre obligatoire
    set(8, taille - 8, 1);

    // Réservation des zones d'information de format
    for (let i = 0; i < 9; i++) {
      if (!reserve[8][i]) { reserve[8][i] = true; mod[8][i] = 0; }
      if (!reserve[i][8]) { reserve[i][8] = true; mod[i][8] = 0; }
    }
    for (let i = 0; i < 8; i++) {
      reserve[8][taille - 1 - i] = true;
      reserve[taille - 1 - i][8] = true;
    }
    // Réservation des informations de version
    if (version >= 7) {
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 3; j++) {
          reserve[i][taille - 11 + j] = true;
          reserve[taille - 11 + j][i] = true;
        }
      }
    }

    /* Placement des données en zigzag depuis le coin bas droit */
    let bitIndex = 0;
    const totalBits = flux.length * 8;
    const bitAt = (i) => i < totalBits ? (flux[i >> 3] >> (7 - (i & 7))) & 1 : 0;
    let montant = true;
    for (let col = taille - 1; col > 0; col -= 2) {
      if (col === 6) col--;                        // on saute la colonne de synchro
      for (let n = 0; n < taille; n++) {
        const y = montant ? taille - 1 - n : n;
        for (let d = 0; d < 2; d++) {
          const x = col - d;
          if (reserve[y][x]) continue;
          mod[y][x] = bitAt(bitIndex++);
        }
      }
      montant = !montant;
    }

    /* Masquage : on essaie les huit et on garde le moins pénalisé */
    const regleMasque = (m, x, y) => {
      switch (m) {
        case 0: return (y + x) % 2 === 0;
        case 1: return y % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (y + x) % 3 === 0;
        case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
        case 5: return ((y * x) % 2) + ((y * x) % 3) === 0;
        case 6: return (((y * x) % 2) + ((y * x) % 3)) % 2 === 0;
        case 7: return (((y + x) % 2) + ((y * x) % 3)) % 2 === 0;
      }
    };

    let meilleur = null, meilleurScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const g = mod.map(l => l.slice());
      for (let y = 0; y < taille; y++) {
        for (let x = 0; x < taille; x++) {
          if (!reserve[y][x] && regleMasque(m, x, y)) g[y][x] ^= 1;
        }
      }
      // Informations de format
      const f = infoFormat(m);
      for (let i = 0; i < 15; i++) {
        const b = (f >> i) & 1;
        if (i < 6) { g[i][8] = b; }
        else if (i === 6) { g[7][8] = b; }
        else if (i === 7) { g[8][8] = b; }
        else if (i === 8) { g[8][7] = b; }
        else { g[8][14 - i] = b; }
        if (i < 8) { g[8][taille - 1 - i] = b; }
        else { g[taille - 15 + i][8] = b; }
      }
      g[taille - 8][8] = 1;
      // Informations de version
      if (version >= 7) {
        const vi = infoVersion(version);
        for (let i = 0; i < 18; i++) {
          const b = (vi >> i) & 1;
          g[Math.floor(i / 3)][taille - 11 + (i % 3)] = b;
          g[taille - 11 + (i % 3)][Math.floor(i / 3)] = b;
        }
      }
      const s = penalite(g, taille);
      if (s < meilleurScore) { meilleurScore = s; meilleur = g; }
    }

    return { taille: taille, version: version, modules: meilleur };
  }

  /* Pénalités standard, pour choisir le masque */
  function penalite(g, n) {
    let score = 0;
    // Règle 1 : suites de 5 modules identiques ou plus
    for (let i = 0; i < n; i++) {
      for (const ligne of [true, false]) {
        let compte = 1, prec = ligne ? g[i][0] : g[0][i];
        for (let j = 1; j < n; j++) {
          const v = ligne ? g[i][j] : g[j][i];
          if (v === prec) compte++;
          else { if (compte >= 5) score += compte - 2; compte = 1; prec = v; }
        }
        if (compte >= 5) score += compte - 2;
      }
    }
    // Règle 2 : blocs 2x2 uniformes
    for (let y = 0; y < n - 1; y++) {
      for (let x = 0; x < n - 1; x++) {
        const v = g[y][x];
        if (v === g[y][x + 1] && v === g[y + 1][x] && v === g[y + 1][x + 1]) score += 3;
      }
    }
    // Règle 3 : motif 1:1:3:1:1 accompagné de quatre modules clairs
    const motifs = [[1,0,1,1,1,0,1,0,0,0,0], [0,0,0,0,1,0,1,1,1,0,1]];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= n - 11; j++) {
        for (const p of motifs) {
          let okL = true, okC = true;
          for (let k = 0; k < 11; k++) {
            if (g[i][j + k] !== p[k]) okL = false;
            if (g[j + k][i] !== p[k]) okC = false;
          }
          if (okL) score += 40;
          if (okC) score += 40;
        }
      }
    }
    // Règle 4 : écart au 50 % de modules sombres
    let sombres = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sombres += g[y][x];
    const pct = sombres * 100 / (n * n);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  return encoder;
}
