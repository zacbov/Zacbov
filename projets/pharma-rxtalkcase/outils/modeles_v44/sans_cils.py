# supprime les îles « cils » (cartes de cils devenues opaques après le cuisson de la texture de Fredi)
import bpy, bmesh, sys, numpy as np
import os; TAILLES=[int(t) for t in os.environ.get("TAILLES","144").split(",")]
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
o=bpy.data.objects['Body']; M=o.matrix_world
bm=bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
seen=set(); suppr=[]
for f in bm.faces:
    if f.index in seen: continue
    st=[f]; comp=[]; seen.add(f.index)
    while st:
        g=st.pop(); comp.append(g)
        for e in g.edges:
            for h in e.link_faces:
                if h.index not in seen: seen.add(h.index); st.append(h)
    P=np.array([(M@v.co)[:] for g in comp for v in g.verts]); ext=P.max(0)-P.min(0)
    if len(comp) in TAILLES and P.mean(0)[2]>1.66: suppr+=comp; print('cils', P.mean(0).round(3))
vs=set(v for f in suppr for v in f.verts)
bmesh.ops.delete(bm, geom=list(vs), context='VERTS'); bm.to_mesh(o.data); bm.free()
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1]); print('OK', len(suppr))
