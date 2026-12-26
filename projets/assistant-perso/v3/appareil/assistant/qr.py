# qr.py : petit générateur de QR code (version 3, correction L, 53 caractères maximum).
def _gf():
    e, l, x = [0] * 512, [0] * 256, 1
    for i in range(255):
        e[i] = e[i + 255] = x
        l[x] = i
        x = x << 1 ^ (0x11D if x & 128 else 0)
    return e, l


def _correction(data, n):
    e, l = _gf()
    g = [1]
    for i in range(n):
        h = [0] * (len(g) + 1)
        for j, c in enumerate(g):
            h[j] ^= c
            h[j + 1] ^= e[l[c] + i] if c else 0
        g = h
    r = list(data) + [0] * n
    for i in range(len(data)):
        c = r[i]
        if c:
            for j in range(1, n + 1):
                r[i + j] ^= e[l[g[j]] + l[c]] if g[j] else 0
    return r[-n:]


def matrice(texte):
    """Liste de 29 lignes de 29 booléens."""
    t = texte.encode()
    if len(t) > 53:
        raise ValueError("texte trop long pour le QR code")
    v = 4 << 8 | len(t)
    for c in t:
        v = v << 8 | c
    v <<= 4
    data = [v >> 8 * (len(t) + 1 - i) & 255 for i in range(len(t) + 2)]
    k = 0
    while len(data) < 55:
        data.append((0xEC, 0x11)[k % 2])
        k += 1
    data += _correction(data, 15)
    N = 29
    m = [[None] * N for _ in range(N)]
    for oy, ox in ((0, 0), (0, N - 7), (N - 7, 0)):
        for y in range(-1, 8):
            for x in range(-1, 8):
                if 0 <= oy + y < N and 0 <= ox + x < N:
                    d = max(abs(y - 3), abs(x - 3))
                    m[oy + y][ox + x] = d != 2 and d != 4
    for y in range(-2, 3):
        for x in range(-2, 3):
            m[22 + y][22 + x] = max(abs(x), abs(y)) != 1
    for i in range(8, N - 8):
        m[6][i] = m[i][6] = i % 2 == 0
    f = 0b111011111000100            # niveau L, masque 0
    for i in range(15):
        b = bool(f >> i & 1)
        if i < 6:
            m[i][8] = b
        elif i < 8:
            m[i + 1][8] = b
        else:
            m[N - 15 + i][8] = b
        if i < 8:
            m[8][N - 1 - i] = b
        elif i == 8:
            m[8][7] = b
        else:
            m[8][14 - i] = b
    m[N - 8][8] = True
    i, x, haut = 0, N - 1, True
    while x > 0:
        if x == 6:
            x -= 1
        for y in (range(N - 1, -1, -1) if haut else range(N)):
            for c in (x, x - 1):
                if m[y][c] is None:
                    b = i < 560 and data[i >> 3] >> (7 - i % 8) & 1
                    m[y][c] = bool(b) != ((y + c) % 2 == 0)
                    i += 1
        haut = not haut
        x -= 2
    return m
