"""Convertit les instruments LabAtlas (OpenUSD, Apache 2.0) en GLB légers pour le labo.
   python3 -I labatlas_vers_glb.py <dossier instruments> <dossier sortie> [numéro…]
   Les maillages sont fondus par matériau à l'intérieur de chaque pièce ; les pièces mobiles listées dans PIECES restent séparées
   (nœud nommé, pivot à l'origine de la pièce). Repère de sortie : mètres, y vers le haut. Positions sur 16 bits, normales sur 8."""
import sys, os, re, json, struct, glob, io
import numpy as np
from pxr import Usd, UsdGeom, UsdShade, UsdSkel, Gf
import fast_simplification as fs
from PIL import Image
# préfixes de chemin des pièces à garder séparées
PIECES = {'060': [r'/Lid$'], '040': [r'/Rotor$', r'/[^/]*Lid[^/]*$'], '041': [r'/[^/]*Cap[^/]*$'], '056': [r'/Lung(Left|Right)$', r'/Diaphragm$'],
          '027': [], '049': [r'/[^/]*(Probe|Electrode|Glass)[^/]*$'], '031': [r'/[^/]*(Plunger|Dispenser)[^/]*$'], '126': [r'/[^/]*(Lid|Cover)[^/]*$'], '079': [r'/[^/]*(Dropper|Bulb|Cap|Pipette)[^/]*$'],
          '047': [r'/[^/]*(Stopper|Plug)[^/]*$'], '036': [r'/[^/]*(Stopper|Plug)[^/]*$'], '118': [r'/[^/]*(Cap|Snuffer)[^/]*$'], '037': [r'/[^/]*(Pipettor|Pipette|Plunger)[^/]*$'], '106': [r'/[^/]*(Marker|Holder)[^/]*$'], '050': [r'/[^/]*Lid[^/]*$'], '130': [], '099': [r'/[^/]*(Curtain|Lamp)[^/]*$']}
MAXTRI = 26000; MAXI = {'040': 64000, '056': 90000, '002': 60000}
YUP = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)
def val(sh, n, d=None):
    i = sh.GetInput(n)
    if not i: return d
    v = i.Get(); return d if v is None else v
def materiau(mat, cache):
    if mat is None: return ('defaut', dict(c=[.7, .7, .7], a=1, r=.5, m=0, t=None))
    k = str(mat.GetPath())
    if k in cache: return k, cache[k]
    o = dict(c=[.8, .8, .8], a=1., r=.4, m=0., t=None, e=None); trouve = False
    for p in Usd.PrimRange(mat.GetPrim()):
        s = UsdShade.Shader(p)
        if not s: continue
        idn = s.GetIdAttr().Get()
        if idn == 'UsdPreviewSurface':
            trouve = True; c = val(s, 'diffuseColor'); o['c'] = [float(x) for x in c] if c is not None else o['c']; o['a'] = float(val(s, 'opacity', 1.)); o['r'] = float(val(s, 'roughness', .5)); o['m'] = float(val(s, 'metallic', 0.))
            op = s.GetInput('opacity'); src_ = op.GetConnectedSources()[0] if op else None
            if src_: o['a_tex'] = str(src_[0].sourceName); o['a_src'] = val(UsdShade.Shader(src_[0].source.GetPrim()), 'file'); o['a_src'] = o['a_src'].resolvedPath if o['a_src'] else None
            e = val(s, 'emissiveColor'); o['e'] = [float(x) for x in e] if e is not None and max(e) > 0 else None
        elif idn == 'UsdUVTexture':
            f = val(s, 'file')
            if f and f.resolvedPath and not o['t']: o['t'] = f.resolvedPath
        elif not trouve:   # MDL : verre, métal ou couleur simple
            for n in ('diffuse_color_constant', 'diffuse_reflection_color', 'base_color', 'glass_color', 'diffuse_tint'):
                v = val(s, n)
                if v is not None: o['c'] = [float(x) for x in v][:3]; break
            v = val(s, 'reflection_roughness_constant'); o['r'] = float(v) if v is not None else o['r']
            v = val(s, 'metallic_constant'); o['m'] = float(v) if v is not None else o['m']
            src = str(s.GetSourceAsset('mdl').path if s.GetSourceAsset('mdl') else '') + str(s.GetPrim().GetAttributes())
            if re.search('glass|transmission|optical|liquid', src + k, re.I): o['a'] = .22; o['verre'] = 1
    if re.search(r'glass|borosil|quartz|OpticalMedia', k, re.I) and o['a'] < 1: o['verre'] = 1
    cache[k] = o; return k, o
def primitive(p):   # cubes et cylindres USD → sommets, faces (certains objets n'ont pas de maillage)
    if p.IsA(UsdGeom.Cube):
        a = UsdGeom.Cube(p).GetSizeAttr().Get() / 2; P = np.array([[x, y, z] for x in (-a, a) for y in (-a, a) for z in (-a, a)], float); Q = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
        return P, np.full(6, 4), np.array(Q).flatten()
    c = UsdGeom.Cylinder(p); r, h, ax = c.GetRadiusAttr().Get(), c.GetHeightAttr().Get() / 2, c.GetAxisAttr().Get(); n = 28; t = np.arange(n) * 2 * np.pi / n; C = np.c_[np.cos(t) * r, np.sin(t) * r]
    P = np.vstack([np.c_[C, np.full(n, -h)], np.c_[C, np.full(n, h)]]); F = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]; idx = np.array(sum(F, []) + list(range(n))[::-1] + list(range(n, 2 * n)))
    if ax == 'X': P = P[:, [2, 0, 1]]
    if ax == 'Y': P = P[:, [1, 2, 0]]
    return P, np.array([4] * n + [n, n]), idx
def lire(d, num):
    st = Usd.Stage.Open(d + '/asset.usda'); xc = UsdGeom.XformCache(); mats = {}; pcs = {}
    racine = st.GetDefaultPrim() or st.GetPseudoRoot().GetChildren()[0]; inv = np.array(xc.GetLocalToWorldTransform(racine).GetInverse()); motifs = [re.compile(r) for r in PIECES.get(num, [])]
    up = UsdGeom.GetStageUpAxis(st) if st.HasAuthoredMetadata('upAxis') else 'Z'; Y = YUP if up == 'Z' else np.eye(3); ech = UsdGeom.GetStageMetersPerUnit(st) if st.HasAuthoredMetadata('metersPerUnit') else 1.
    def corps(p):   # pièce mobile la plus haute qui contient ce maillage
        r = None; q = p
        while q and q != racine:
            if any(m.search(str(q.GetPath())) for m in motifs): r = q
            q = q.GetParent()
        return r
    for p in st.Traverse(Usd.TraverseInstanceProxies()):
        prim_ = p.IsA(UsdGeom.Cube) or p.IsA(UsdGeom.Cylinder)
        if not (p.IsA(UsdGeom.Mesh) or prim_): continue
        im = UsdGeom.Imageable(p)
        if im.ComputePurpose() in ('guide', 'proxy') or im.ComputeVisibility() == 'invisible': continue
        if prim_ and not UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0]: continue   # volumes de collision
        m = UsdGeom.Mesh(p); P = primitive(p)[0] if prim_ else m.GetPointsAttr().Get()
        if P is None or not len(P) or re.search('collision|collider', str(p.GetPath()), re.I): continue
        P = np.array(P, float); cnt = np.array(m.GetFaceVertexCountsAttr().Get() or []); idx = np.array(m.GetFaceVertexIndicesAttr().Get() or [])
        if prim_: _, cnt, idx = primitive(p)
        W = np.array(xc.GetLocalToWorldTransform(p)) @ inv; Pw = (P @ W[:3, :3] + W[3, :3]) * ech @ Y.T
        N = None if prim_ else m.GetNormalsAttr().Get(); nint = m.GetNormalsInterpolation(); nm = np.linalg.inv(W[:3, :3]).T
        pv = UsdGeom.PrimvarsAPI(p).GetPrimvar('normals')
        if pv and pv.HasValue(): N = pv.ComputeFlattened(); nint = pv.GetInterpolation()
        uv = UsdGeom.PrimvarsAPI(p).GetPrimvar('st'); UV = np.array(uv.ComputeFlattened(), float) if uv and uv.HasValue() else None; uint_ = uv.GetInterpolation() if UV is not None else None
        c = corps(p); cle = c.GetName() if c else ''; piv = np.zeros(3)
        if c: piv = np.array((xc.GetLocalToWorldTransform(c) * Gf.Matrix4d(*[float(x) for x in inv.flatten()])).ExtractTranslation()) * ech @ Y.T
        deb = np.concatenate([[0], np.cumsum(cnt)[:-1]]); tri = []; faces = []
        for f, (a, n) in enumerate(zip(deb, cnt)):
            for k in range(1, n - 1): tri.append((a, a + k, a + k + 1)); faces.append(f)
        tri = np.array(tri).reshape(-1, 3); faces = np.array(faces)
        if (not prim_ and m.GetOrientationAttr().Get() == 'leftHanded') or np.linalg.det(W[:3, :3]) < 0: tri = tri[:, ::-1]
        morph = None
        for q in p.GetChildren():
            if q.IsA(UsdSkel.BlendShape):
                b = UsdSkel.BlendShape(q); off = np.array(b.GetOffsetsAttr().Get(), float); ii = b.GetPointIndicesAttr().Get(); D = np.zeros_like(P)
                if ii: D[np.array(ii)] = off
                else: D[:] = off
                morph = D @ W[:3, :3] * ech @ Y.T
        sub = [] if prim_ else UsdGeom.Subset.GetAllGeomSubsets(m); lots = []
        base = UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0]
        pris = np.zeros(len(cnt), bool)
        for s in sub:
            fi = np.array(s.GetIndicesAttr().Get() or [], int)
            if len(fi) == 0: continue
            bm = UsdShade.MaterialBindingAPI(s.GetPrim()).ComputeBoundMaterial()[0]; pris[fi] = True; lots.append((bm or base, np.isin(faces, fi)))
        if not pris.all(): lots.append((base, ~pris[faces]))
        dc = None if prim_ else m.GetDisplayColorAttr().Get()
        for bm, ms in lots:
            t = tri[ms]
            if not len(t): continue
            k, o = materiau(UsdShade.Material(bm) if bm else None, mats)
            if not bm and dc: k = 'dc' + str(dc[0]); o = mats[k] = dict(c=[float(x) for x in dc[0]], a=1, r=.5, m=0, t=None, e=None)
            coin = t.flatten(); pi = idx[coin]; V = Pw[pi]
            if N is not None and len(N): Na = np.array(N, float); n_ = Na[coin] if nint == 'faceVarying' else Na[pi] if nint in ('vertex', 'varying') else np.repeat(Na[faces[ms]], 3, 0) if nint == 'uniform' else None
            else: n_ = None
            if n_ is not None: n_ = n_ @ nm.T @ Y.T if False else (n_ @ np.linalg.inv(W[:3, :3]).T) @ Y.T; n_ /= np.maximum(1e-9, np.linalg.norm(n_, axis=1, keepdims=True))
            else:
                e1 = np.cross(V[1::3] - V[::3], V[2::3] - V[::3]); e1 /= np.maximum(1e-12, np.linalg.norm(e1, axis=1, keepdims=True)); n_ = np.repeat(e1, 3, 0)
            u = (UV[coin] if uint_ == 'faceVarying' else UV[pi]) if UV is not None and o['t'] else None
            pcs.setdefault(cle, dict(piv=piv, lots={}))['lots'].setdefault(k, []).append((V - piv, n_, u, morph[pi] if morph is not None else None))
    return pcs, mats
def souder(V, N, U, D):
    cols = [np.round(V, 6), np.round(N, 2)] + ([np.round(U, 4)] if U is not None else []) + ([np.round(D, 6)] if D is not None else [])
    A = np.hstack(cols); _, i, inv = np.unique(A, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    return V[i], N[i], U[i] if U is not None else None, D[i] if D is not None else None, inv.reshape(-1, 3)
def alleger(V, N, F, cible):
    # soude par position, simplifie, recalcule des normales par angle (30°)
    P, inv = np.unique(np.round(V, 6), axis=0, return_inverse=True); F2 = inv.reshape(-1)[F]; F2 = F2[(F2[:, 0] != F2[:, 1]) & (F2[:, 1] != F2[:, 2]) & (F2[:, 0] != F2[:, 2])]
    P2, F3 = fs.simplify(P.astype(np.float32), F2.astype(np.int32), target_count=int(cible), agg=3); P2 = P2.astype(float)
    fn = np.cross(P2[F3[:, 1]] - P2[F3[:, 0]], P2[F3[:, 2]] - P2[F3[:, 0]]); u = fn / np.maximum(1e-15, np.linalg.norm(fn, axis=1, keepdims=True)); par = [[] for _ in P2]
    for f, t in enumerate(F3):
        for v in t: par[v].append(f)
    NV = np.zeros((len(F3) * 3, 3))
    for f, t in enumerate(F3):
        for c, v in enumerate(t):
            l = np.array(par[v]); g = l[u[l] @ u[f] > .8]; s = fn[g].sum(0) if len(g) else fn[f]; NV[f * 3 + c] = s / max(1e-15, np.linalg.norm(s))
    v, n, _, _, ff = souder(P2[F3.flatten()], NV, None, None); return v, n, ff
def ecrire(pcs, mats, sortie, maxtri):
    bin_ = bytearray(); bv = []; acc = []; G = dict(asset=dict(version='2.0', generator='labatlas_vers_glb', copyright='LabAtlas (CSU-JPG), Apache-2.0'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
    def ajout(b, cible=None, pas=None):
        while len(bin_) % 4: bin_.append(0)
        d = dict(buffer=0, byteOffset=len(bin_), byteLength=len(b)); 
        if cible: d['target'] = cible
        if pas: d['byteStride'] = pas
        bin_.extend(b); bv.append(d); return len(bv) - 1
    im = {}; mi = {}; alpha = set()
    def mat(k):
        if k in mi: return mi[k]
        o = mats.get(k) or dict(c=[.7] * 3, a=1, r=.5, m=0, t=None); d = dict(name=re.sub('.*/', '', k) + ('__verre' if o.get('verre') else ''), pbrMetallicRoughness=dict(baseColorFactor=[*o['c'], o['a']], roughnessFactor=o['r'], metallicFactor=o['m']))
        if o['a'] < .99: d['alphaMode'] = 'BLEND'; d['doubleSided'] = True
        if o.get('e'): d['emissiveFactor'] = [min(1, x) for x in o['e']]
        if o['t']:
            if o['t'] not in im:
                I = Image.open(o['t']); I = I.convert('RGBA' if 'A' in I.getbands() or o.get('a_src') else 'RGB')
                if o.get('a_src') and (o['a_src'] != o['t'] or o['a_tex'] != 'a'):
                    al = Image.open(o['a_src']); al = (al.getchannel('A') if o['a_tex'] == 'a' and 'A' in al.getbands() else al.convert('L')).resize(I.size); I.putalpha(al)
                if I.mode == 'RGBA' and I.getchannel('A').getextrema()[0] > 250: I = I.convert('RGB')
                if I.mode == 'RGBA': alpha.add(o['t']); I.thumbnail((768, 768)); b = io.BytesIO(); I.save(b, 'PNG', optimize=True) if I.mode == 'RGBA' else I.save(b, 'JPEG', quality=88)
                G.setdefault('images', []).append(dict(bufferView=ajout(b.getvalue()), mimeType='image/png' if I.mode == 'RGBA' else 'image/jpeg')); G.setdefault('textures', []).append(dict(source=len(G['images']) - 1)); im[o['t']] = len(G['textures']) - 1
            if o['t'] in alpha: d['alphaMode'] = 'BLEND'; d['doubleSided'] = True
            d['pbrMetallicRoughness']['baseColorTexture'] = dict(index=im[o['t']]); d['pbrMetallicRoughness']['baseColorFactor'] = [1, 1, 1, o['a']]
        G['materials'].append(d); mi[k] = len(G['materials']) - 1; return mi[k]
    tot = sum(len(x[0]) // 3 for p in pcs.values() for l in p['lots'].values() for x in l); red = min(1, maxtri / tot); nt = 0
    for nom, pc in pcs.items():
        prims = []; L = []
        for k, l in pc['lots'].items():
            u = all(x[2] is not None for x in l); mo = any(x[3] is not None for x in l)
            V = np.vstack([x[0] for x in l]); N = np.vstack([x[1] for x in l]); U = np.vstack([x[2] for x in l]) if u else None; D = np.vstack([x[3] if x[3] is not None else np.zeros_like(x[0]) for x in l]) if mo else None
            v, n, uu, dd, f = souder(V, N, U, D)
            if red < .95 and not u and not mo and len(f) > 400: v, n, f = alleger(v, n, f, max(300, len(f) * red))
            L.append((k, v, n, uu, dd, f)); nt += len(f)
        lo = np.min([x[1].min(0) for x in L], 0); hi = np.max([x[1].max(0) for x in L], 0); e = float((hi - lo).max()) / 65535 or 1e-9
        for k, v, n, uu, dd, f in L:
            q = np.round((v - lo) / e).astype('<u2'); b = np.zeros((len(q), 4), '<u2'); b[:, :3] = q; at = {}
            acc.append(dict(bufferView=ajout(b.tobytes(), 34962, 8), componentType=5123, count=len(q), type='VEC3', min=q.min(0).tolist(), max=q.max(0).tolist())); at['POSITION'] = len(acc) - 1
            b = np.zeros((len(n), 4), 'i1'); b[:, :3] = np.round(n * 127); acc.append(dict(bufferView=ajout(b.tobytes(), 34962, 4), componentType=5120, normalized=True, count=len(n), type='VEC3')); at['NORMAL'] = len(acc) - 1
            if uu is not None: uu = uu.copy(); uu[:, 1] = 1 - uu[:, 1]; acc.append(dict(bufferView=ajout(uu.astype('<f4').tobytes(), 34962), componentType=5126, count=len(uu), type='VEC2')); at['TEXCOORD_0'] = len(acc) - 1
            pr = dict(attributes=at, material=mat(k)); i = f.astype('<u4' if len(v) > 65535 else '<u2').flatten(); acc.append(dict(bufferView=ajout(i.tobytes(), 34963), componentType=5125 if len(v) > 65535 else 5123, count=len(i), type='SCALAR')); pr['indices'] = len(acc) - 1
            if dd is not None: d = (dd / e).astype('<f4'); acc.append(dict(bufferView=ajout(d.tobytes(), 34962), componentType=5126, count=len(d), type='VEC3', min=d.min(0).tolist(), max=d.max(0).tolist())); pr['targets'] = [dict(POSITION=len(acc) - 1)]
            prims.append(pr)
        G['meshes'].append(dict(primitives=prims)); G['nodes'].append(dict(mesh=len(G['meshes']) - 1, translation=lo.tolist(), scale=[e] * 3))
        G['nodes'].append(dict(name=nom or 'corps', translation=pc['piv'].tolist(), children=[len(G['nodes']) - 1])); G['scenes'][0]['nodes'].append(len(G['nodes']) - 1)
    while len(bin_) % 4: bin_.append(0)
    G['bufferViews'] = bv; G['accessors'] = acc; G['buffers'] = [dict(byteLength=len(bin_))]; j = json.dumps(G, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(sortie, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)); return tot, nt
if __name__ == '__main__':
    src, dst, nums = sys.argv[1], sys.argv[2], sys.argv[3:]
    for d in sorted(glob.glob(src + '/*/')):
        b = os.path.basename(d.rstrip('/')); num = b[:3]
        if nums and num not in nums: continue
        try:
            pcs, mats = lire(d.rstrip('/'), num); s = os.path.join(dst, b + '.glb'); t, n = ecrire(pcs, mats, s, MAXI.get(num, MAXTRI))
            A = [np.vstack([x[0] for l in p['lots'].values() for x in l]) + p['piv'] for p in pcs.values()]; A = np.vstack(A)
            print(f"{b:48s} {t:7d}->{n:6d} tri {os.path.getsize(s)//1024:5d} Ko  bas {np.round(A.min(0),3)} haut {np.round(A.max(0),3)} pièces {[k for k in pcs if k][:9]}")
        except Exception as e: print(b, 'ÉCHEC', repr(e)[:200])
