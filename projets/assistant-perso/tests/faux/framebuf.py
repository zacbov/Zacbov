import numpy as np
MONO_HLSB = 3
class FrameBuffer:
    def __init__(s, buf, w, h, fmt):
        assert fmt == MONO_HLSB
        s.w, s.h, s.p = w, h, (w + 7) // 8
        s.b = np.frombuffer(buf, dtype=np.uint8)
        assert len(s.b) >= s.p * h, "tampon trop court"
    def _r(s, x, y, w, h, c):
        x0, y0, x1, y1 = max(0, x), max(0, y), min(s.w, x + w), min(s.h, y + h)
        if x1 <= x0 or y1 <= y0: return
        a = s.arr(); a[y0:y1, x0:x1] = c; s.put(a)
    def arr(s): return np.unpackbits(s.b[:s.p * s.h].reshape(s.h, s.p), axis=1)[:, :s.p * 8].copy()
    def put(s, a): s.b[:s.p * s.h] = np.packbits(a, axis=1).reshape(-1)
    def fill(s, c): s.b[:] = 255 if c else 0
    def fill_rect(s, x, y, w, h, c): 
        assert all(isinstance(v, int) for v in (x, y, w, h)), (x, y, w, h); s._r(x, y, w, h, c)
    def rect(s, x, y, w, h, c): s._r(x,y,w,1,c); s._r(x,y+h-1,w,1,c); s._r(x,y,1,h,c); s._r(x+w-1,y,1,h,c)
    def pixel(s, x, y, c): s._r(x, y, 1, 1, c)
    hors = []
    def blit(s, g, x, y, key=-1, pal=None):
        assert isinstance(x, int) and isinstance(y, int)
        if x < 0 or y < 0 or x + g.w > s.w + 8 or y + g.h > s.h + 8: s.hors.append((x, y, g.w, g.h))
        a, q = s.arr(), g.arr()[:, :g.w]
        if pal is not None: q = pal.arr()[0][q]
        x0, y0, x1, y1 = max(0, x), max(0, y), min(s.w, x + g.w), min(s.h, y + g.h)
        if x1 <= x0 or y1 <= y0: return
        q = q[y0 - y:y1 - y, x0 - x:x1 - x]; z = a[y0:y1, x0:x1]; z[q != key] = q[q != key]; s.put(a)
