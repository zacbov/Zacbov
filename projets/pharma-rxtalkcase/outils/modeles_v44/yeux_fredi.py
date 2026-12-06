# globes oculaires de Fredi : légèrement réduits et reculés pour qu'ils ne traversent plus les paupières
import bpy, bmesh, sys, os, numpy as np, mathutils
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
K=float(os.environ.get('K','0.93')); R=float(os.environ.get('R','0.0015'))
o=bpy.data.objects['Body']; M=o.matrix_world; Mi=M.inverted()
bm=bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
seen=set(); yeux=[]
for f in bm.faces:
    if f.index in seen: continue
    st=[f]; comp=[]; seen.add(f.index)
    while st:
        g=st.pop(); comp.append(g)
        for e in g.edges:
            for h in e.link_faces:
                if h.index not in seen: seen.add(h.index); st.append(h)
    P=np.array([(M@v.co)[:] for g in comp for v in g.verts])
    if len(comp) in (460,300) and P.mean(0)[2]>1.66: yeux.append(comp)
# regroupe globe (460) + cornée (300) du même côté
cotes={}
for c in yeux:
    vs=set(v for f in c for v in f.verts); x=np.mean([(M@v.co).x for v in vs]); cotes.setdefault(x>0.012,set()).update(vs)
sk=bm.verts.layers.shape
for s,vs in cotes.items():
    P=np.array([(M@v.co)[:] for v in vs]); c=(P.max(0)+P.min(0))/2
    for v in vs:
        p=np.array((M@v.co)[:]); q=c+(p-c)*K+np.array([0,R,0]); d=Mi.to_3x3()@mathutils.Vector(q-p)
        v.co+=d
        for l in sk.values(): v[l]+=d
    print('côté', s, 'centre', c.round(4), len(vs))
bm.to_mesh(o.data); bm.free(); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1]); print('OK')
