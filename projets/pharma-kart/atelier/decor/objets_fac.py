# Allège les numérisations 3D libres (musées) et les range en mètres : fac/objets.pkl
import bpy,sys,os,pickle,numpy as np,json
import fast_simplification as fs
D='../fac/obj/'; O={}
# fichier : (nom, hauteur en m, triangles, garder les couleurs)
L={'c339fb40':('hygie',2.15,6000),'2983d92a':('venus',2.05,5000),'d34d277d':('jeune',1.35,4500),'b8d4bde0':('relief',1.7,4500),'6ccc01ad':('auguste',.52,2600),'a7e0a77f':('marcaurele',.0,3000),'6a08e517':('rheteur',.78,3000),'3f5afc34':('chapiteau',.0,3600),'e7a99b90':('lustre',2.6,6000),'56f6dcb3':('lampadaire',3.5,2200),'84426d65':('banc',.82,1500),'5676b179':('extincteur',.62,1100)}
for f,(nom,h,nt) in L.items():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(D+f+'.glb')); bpy.context.view_layer.update(); V=[];F=[];C=[];M=[];k=0
    for o in bpy.data.objects:
        if o.type!='MESH': continue
        me=o.data; me.calc_loop_triangles(); v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); W=np.array(o.matrix_world); v=v@W[:3,:3].T+W[:3,3]
        t=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('vertices',t); t=t.reshape(-1,3); mi=np.empty(len(t),int); me.loop_triangles.foreach_get('material_index',mi)
        col=np.full((len(v),3),.6)
        for q,ms in enumerate(me.materials):                        # couleur moyenne, lue dans la texture si elle existe
            if ms is None: continue
            b=ms.node_tree.nodes.get('Principled BSDF') if ms.node_tree else None; c=np.array([.6]*3)
            if b:
                i=b.inputs['Base Color']; c=np.array(i.default_value[:3])
                n=i.links[0].from_node if i.links else None
                while n is not None and n.type!='TEX_IMAGE': n=next((x.links[0].from_node for x in n.inputs if x.links),None)
                if n is not None and n.image and me.uv_layers:
                    im=n.image; w,hh=im.size; px=np.empty(w*hh*4,np.float32); im.pixels.foreach_get(px); px=px.reshape(hh,w,4); uv=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); lv=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',lv); s=np.unique(t[mi==q]); m=np.isin(lv,s); u=(uv[m]%1); col[lv[m]]=px[(u[:,1]*(hh-1)).astype(int),(u[:,0]*(w-1)).astype(int),:3]; continue
            col[np.unique(t[mi==q])]=c
        V.append(v);F.append(t+k);C.append(col);M.append(np.array([(me.materials[a].name if len(me.materials) and me.materials[a] else '') for a in mi],dtype=object)); k+=len(v)
    V=np.concatenate(V);F=np.concatenate(F);C=np.concatenate(C);M=np.concatenate(M); V=np.stack([V[:,0],V[:,2],-V[:,1]],1)       # y vers le haut
    if nom=='marcaurele':                                            # retire le cube de socle ajouté au scan
        cut=V[:,1].min()+ (V[:,1].max()-V[:,1].min())*.415; m=(V[F][:,:,1].min(1)>cut); F=F[m]; h=.95
    if nom=='chapiteau': h=.62
    u,inv=np.unique(F,return_inverse=True); V=V[u];C=C[u];F=inv.reshape(-1,3)
    q=np.unique(np.round(V/((V.max(0)-V.min(0)).max()*1e-5)).astype(np.int64),axis=0,return_index=True,return_inverse=True); V2=V[q[1]];C2=C[q[1]];F2=q[2].reshape(-1)[F]; F2=F2[(F2[:,0]!=F2[:,1])&(F2[:,1]!=F2[:,2])&(F2[:,0]!=F2[:,2])]
    if len(F2)>nt*1.05:
        v,f=V2.astype(np.float32),F2.astype(np.int32)
        for ag in(4,7,8,9,10):
            if len(f)>nt*1.08: v,f=fs.simplify(np.ascontiguousarray(v,np.float32),np.ascontiguousarray(f,np.int32),target_count=nt,agg=ag)
        from scipy.spatial import cKDTree; c=C2[cKDTree(V2).query(v,k=6)[1]].mean(1)
    else: v,f,c=V2,F2,C2
    v=np.asarray(v,float); s=h/(v[:,1].max()-v[:,1].min()); ce=(v.max(0)+v.min(0))/2; v=(v-np.array([ce[0],v[:,1].min(),ce[2]]))*s
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); n=np.zeros_like(v)
    for i in range(3): np.add.at(n,f[:,i],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    O[nom]=dict(V=v,N=n,F=np.asarray(f),C=c); print(nom,len(v),len(f),'taille',(v.max(0)-v.min(0)).round(2),'couleur',c.mean(0).round(2),sorted(set(M))[:6],flush=True)
pickle.dump(O,open('../fac/objets.pkl','wb'))
