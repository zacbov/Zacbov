# Scans de vrais champignons → maillages légers pour le jeu. Usage : python3 cuisson/scans.py <dossier des .glb>
#   phalloides.glb  © cesar.lomas, CC-BY 4.0        rubescens.glb  © Vincent Lagardère, CC-BY-NC 4.0   
#   paris.glb       © james___uk, CC-BY 4.0          mouches.glb    © gibbsluke, CC-BY 4.0             (voir SOURCES.md)
# Sortie : client/matieres/scan_<nom>.bin (même format compact que la redingote) et scan_<nom>.webp
import bpy, bmesh, sys, os, io, json, gzip, struct
import numpy as np
from mathutils import Vector
from PIL import Image
ici = os.path.dirname(os.path.abspath(__file__)); src = sys.argv[1]; TRI = int(os.environ.get('TRI', 13000)); PX = 1024
def image(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n; m = j['materials'][0]; q = m.get('pbrMetallicRoughness', {}).get('baseColorTexture') or m.get('extensions', {}).get('KHR_materials_pbrSpecularGlossiness', {}).get('diffuseTexture') or m.get('emissiveTexture'); v = j['bufferViews'][j['images'][j['textures'][q['index']]['source']]['bufferView']]; i = o + v.get('byteOffset', 0); return Image.open(io.BytesIO(b[i:i + v['byteLength']])).convert('RGB')
Image.MAX_IMAGE_PIXELS = None
for nom in (os.environ.get('NOMS') or 'phalloides,rubescens,paris,mouches').split(','):
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=f'{src}/{nom}.glb'); M = [o for o in S.objects if o.type == 'MESH']
    for o in M: o.data.transform(o.matrix_world); o.parent = None; o.matrix_world.identity(); [o.data.uv_layers.remove(l) for l in list(o.data.uv_layers)[1:]]; o.data.uv_layers[0].name = 'uv'
    for o in S.objects: o.select_set(o in M)
    bpy.context.view_layer.objects.active = M[0]; bpy.ops.object.join(); o = bpy.context.object; bm = bmesh.new(); bm.from_mesh(o.data); e = max(o.dimensions); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=e * 1e-5)
    if nom == 'phalloides':   # on dégage la mousse : il ne reste qu'une motte autour du pied
        z = np.array([v.co.z for v in bm.verts]); P = np.array([v.co for v in bm.verts]); h0, h1 = z.min(), z.max(); mi = P[(z > h0 + .34 * (h1 - h0)) & (z < h0 + .5 * (h1 - h0))]; c = np.median(mi, 0); H = h1 - h0
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < h0 + .30 * H and (v.co.x - c[0]) ** 2 + (v.co.y - c[1]) ** 2 > (.165 * H) ** 2], context='VERTS')
    # on garde le seul grand morceau
    for v in bm.verts: v.tag = False
    iles = []
    for v in bm.verts:
        if v.tag: continue
        pile, l = [v], []; v.tag = True
        while pile:
            q = pile.pop(); l.append(q)
            for a in q.link_edges:
                w = a.other_vert(q)
                if not w.tag: w.tag = True; pile.append(w)
        iles.append(l)
    iles.sort(key=len); bmesh.ops.delete(bm, geom=[v for l in iles[:-1] for v in l], context='VERTS'); bm.to_mesh(o.data); bm.free()
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, TRI / len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d'); me = o.data; me.calc_loop_triangles(); t = len(me.loop_triangles)
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.empty_like(co).ravel(); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3); L = np.empty(t * 3, np.int32); me.loop_triangles.foreach_get('loops', L); V = np.empty(t * 3, np.int32); me.loop_triangles.foreach_get('vertices', V); uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)[L]
    k = np.concatenate([V[:, None], np.round(uv * 8192).astype(int)], 1); _, a, I = np.unique(k, axis=0, return_index=True, return_inverse=True); I = I.ravel(); P = co[V[a]]; N = no[V[a]]; U = uv[a]
    f = lambda q: np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1); P, N = f(P), f(N); U = np.stack([U[:, 0] % 1, U[:, 1] % 1], 1)
    mn, mx = P.min(0), P.max(0); H = mx[1] - mn[1]; P = (P - [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2]) / H; mn = P.min(0); ep = float((P.max(0) - mn).max())
    tete = json.dumps(dict(n=len(P), t=len(I), min=mn.tolist(), ech=ep, groupes=[[0, 0, len(I)]])).encode(); tete += b' ' * (-(4 + len(tete)) % 4)
    brut = np.array([len(tete)], '<u4').tobytes() + tete + I.astype('<u4').tobytes() + np.round((P - mn) / ep * 65535).astype('<u2').tobytes() + np.round(U / 4 * 65535).astype('<u2').tobytes() + np.round(N * 127).astype('i1').tobytes()
    b = f'{ici}/../client/matieres/scan_{nom}'; open(b + '.bin', 'wb').write(gzip.compress(brut, 9, mtime=0)); image(f'{src}/{nom}.glb').resize((PX, PX), Image.LANCZOS).save(b + '.webp', quality=84, method=6); print(nom, t, 'triangles', len(P), 'sommets', os.path.getsize(b + '.bin') // 1024, '+', os.path.getsize(b + '.webp') // 1024, 'Ko')
