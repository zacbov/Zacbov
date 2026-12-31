# Scène Blender de la faculté : aperçu ou cuisson (lumière par sommet + carte de lumière du sol vue en plan)
import bpy, numpy as np, pickle, math, sys, json, time, os, warnings; warnings.filterwarnings('ignore')
from mathutils import Matrix,Vector
sys.path.insert(0,'../fac'); import plan_fac as PF; from geo import *
D=pickle.load(open(os.environ['PACK']+'_decor.pkl','rb')); mode=sys.argv[1]; U=PF.U
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; cy=sc.cycles; cy.use_light_tree=True; cy.max_bounces=6; cy.diffuse_bounces=5; cy.glossy_bounces=2; cy.transparent_max_bounces=6; cy.sample_clamp_indirect=3
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.30,.48,1.,1); bg.inputs[1].default_value={'D':.05,'E':.05,'F':.035}[os.environ['PACK']]
def B(P): P=np.asarray(P); return np.stack([P[...,0],-P[...,2],P[...,1]],-1)
def maille(nom,P,F,C=None,T=None,m=None):
    me=bpy.data.meshes.new(nom); n=len(P); f=len(F); me.vertices.add(n); me.vertices.foreach_set('co',B(P).astype(np.float32).ravel()); me.loops.add(f*3); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(f); me.polygons.foreach_set('loop_start',np.arange(0,f*3,3))
    if C is not None: a=me.color_attributes.new('teinte','FLOAT_COLOR','POINT'); a.data.foreach_set('color',C.astype(np.float32).ravel())
    if T is not None: u=me.uv_layers.new(name='uv'); u.data.foreach_set('uv',T[F.ravel()].astype(np.float32).ravel())
    me.update(calc_edges=True); o=bpy.data.objects.new(nom,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def mat(nom,alb,rough=.9,metal=0.,em=0,tex=False,trans=0.):
    m=bpy.data.materials.new(nom); m.use_nodes=True; N=m.node_tree; b=N.nodes['Principled BSDF']; a=N.nodes.new('ShaderNodeVertexColor'); a.layer_name='teinte'; x=N.nodes.new('ShaderNodeVectorMath'); x.operation='MULTIPLY'; x.inputs[1].default_value=alb; N.links.new(a.outputs[0],x.inputs[0]); N.links.new(x.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=.2 if mode!='apercu' else .4; b.inputs['Metallic'].default_value=metal if mode=='apercu' else 0
    if trans: b.inputs['Alpha'].default_value=1-trans
    if em and mode=='apercu': b.inputs['Emission Strength'].default_value=1; s=N.nodes.new('ShaderNodeVectorMath'); s.operation='SCALE'; q=N.nodes.new('ShaderNodeMath'); q.operation='POWER'; q.inputs[1].default_value=2; k=N.nodes.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=12; N.links.new(a.outputs[1],k.inputs[0]); N.links.new(k.outputs[0],q.inputs[0]); N.links.new(q.outputs[0],s.inputs['Scale']); N.links.new(a.outputs[0],s.inputs[0]); N.links.new(s.outputs[0],b.inputs['Emission Color'])
    if tex and mode=='apercu':
        if tex in('taille','toile'):                                  # pierre appareillée, tableaux : image multipliée par la teinte
            t=N.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.abspath('taille_c.png' if tex=='taille' else 'tableaux_p.png')); y=N.nodes.new('ShaderNodeVectorMath'); y.operation='MULTIPLY'; y.inputs[1].default_value=(2.54,)*3 if tex=='taille' else (3.3,)*3; N.links.new(t.outputs[0],y.inputs[0]); z=N.nodes.new('ShaderNodeVectorMath'); z.operation='MULTIPLY'; N.links.new(x.outputs[0],z.inputs[0]); N.links.new(y.outputs[0],z.inputs[1]); N.links.new(z.outputs[0],b.inputs['Base Color'])
        else:
          for f,k in(('atlasf_c.png','Base Color'),)+((('atlasf_e.png','Emission Color'),) if tex is True else ()):
            t=N.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.abspath(f)); N.links.new(t.outputs[0],b.inputs[k])
        g=N.nodes.new('ShaderNodeMath'); g.operation='MULTIPLY'; g.inputs[1].default_value=2.2; 
        if tex is True: N.links.new(a.outputs[1],g.inputs[0]); N.links.new(g.outputs[0],b.inputs['Emission Strength']); b.inputs['Roughness'].default_value=.12
    try: m.cycles.emission_sampling='NONE'
    except Exception: pass
    return m
MT=dict(platre=((.66,)*3,.8),taille=((.60,.60,.60),.8,0,0,'taille'),marbre=((1,1,1),.25),pierre=((.56,.52,.45),.85),pierre2=((1,1,1),.8),bois=((1,1,1),.35),planche=((1,1,1),.6),tissu=((1,1,1),.9),dore=((1,1,1),.25,.9),metal=((1,1,1),.4),plast=((1,1,1),.35),feuille=((1,1,1),.6),ecorce=((.20,.17,.13),.9),terre=((1,1,1),.9),beton=((.4,.4,.39),.7),toit=((.6,)*3,.6),zinc=((.8,)*3,.5),neon=((.02,)*3,.5,0,1),enseigne=((.12,)*3,.3,0,0,True),vitre=((.06,)*3,.1,0,0,True),livre=((1.,1.,1.),.7,0,0,'livre'),tableau=((.3,)*3,.4,0,0,'toile'),verre=((.9,)*3,.05,0,0,False,.88),verriere=((.95,)*3,.3,0,0,False,.72))
cles=sorted(D['m'])
for mt,a in MT.items():
    L=[D['m'][k] for k in cles if k[0]==mt]
    if not L or (mt=='neon' and mode!='apercu') or (mt=='verre' and mode!='apercu'): continue
    off=np.cumsum([0]+[len(b['P']) for b in L]); maille(mt,np.concatenate([b['P'] for b in L]),np.concatenate([b['F']+o for b,o in zip(L,off)]),np.concatenate([b['C'] for b in L]),np.concatenate([b['T'] for b in L]),mat(mt,*a))
# ---- sols : dalles planes ou rampes, carte de lumière (voir dalles.py)
import dalles as DA
ALBS=dict(int=(.50,.47,.41),ext=(.24,.22,.19),gazon=(.05,.075,.025),bois=(.28,.16,.08),eau=(.01,.03,.03),acier=(.12,.13,.14),tapis=(.26,.03,.02),parquet=(.46,.40,.31),carrel=(.45,.42,.36),matelas=(.10,.20,.42),beton=(.22,.22,.21),gradin=(.28,.16,.08))
SP=[];SF=[];ST=[];SC=[];k0=0; DL=DA.dalles(D['sols'])
for d in DL:
    x0,y0,x1,y1=d['r']; h0,h1=d['h']; a0,b0,a1,b1=d['uv']; nx,ny=max(1,int((x1-x0)/40)),max(1,int((y1-y0)/40)); X,Yv=np.meshgrid(np.linspace(x0,x1,nx+1),np.linspace(y0,y1,ny+1)); X=X.ravel();Yv=Yv.ravel(); f=(X-x0)/(x1-x0) if d['axe']=='x' else (y1-Yv)/(y1-y0); hh=h0+(h1-h0)*f
    SP.append(np.stack([PF.mx(X),hh,PF.mz(Yv)],1)); ST.append(np.stack([(a0+(a1-a0)*(X-x0)/(x1-x0))/DA.LW,1-(b0+(b1-b0)*(Yv-y0)/(y1-y0))/DA.LH],1)); SC.append(np.tile([*ALBS[d['t']],1.],(len(X),1)))
    for j in range(ny):
        for i in range(nx): q=k0+j*(nx+1)+i; SF+=[(q,q+nx+2,q+1),(q,q+nx+1,q+nx+2)]
    k0+=len(X)
if mode=='apercu':
    for t,r in(('int',.09),('ext',.22),('gazon',.9),('bois',.5),('eau',.03),('acier',.4),('tapis',.9),('parquet',.2),('carrel',.2),('matelas',.5),('beton',.35),('gradin',.35)):
        L=[i for i,d in enumerate(DL) if d['t']==t]; o=0; P_=[];F_=[];C_=[]; off=np.cumsum([0]+[len(p) for p in SP]); FF=np.array(SF)
        for i in L: m=(FF[:,0]>=off[i])&(FF[:,0]<off[i+1]); F_.append(FF[m]-off[i]+o); P_.append(SP[i]); C_.append(SC[i]); o+=len(SP[i])
        if L: maille('sol_'+t,np.concatenate(P_),np.concatenate(F_).astype(np.int32),np.concatenate(C_),None,mat('sol_'+t,(1,1,1),r))
else: sol=maille('sol',np.concatenate(SP),np.array(SF,np.int32),np.concatenate(SC),np.concatenate(ST),mat('sol',(1,1,1)))
R=900; maille('plaine',np.array([[-R,PF.H1-14,-R],[-R,PF.H1-14,R],[R,PF.H1-14,R],[R,PF.H1-14,-R]]),np.array([[0,1,2],[0,2,3]],np.int32),np.full((4,4),.03),None,mat('pl',(1,1,1)))
def oriente(n,d=None):
    z=-Vector(B(np.array(n))).normalized(); x=Vector(B(np.array(d))).normalized() if d else (Vector((0,0,1)).cross(z) if abs(z.z)<.95 else Vector((1,0,0))).normalized(); y=z.cross(x).normalized(); x=y.cross(z); return Matrix((x,y,z)).transposed()
for l in D['lum']:
    t=l['t']; ar='sx' in l; L=bpy.data.lights.new(t,'AREA' if ar else 'SPOT' if t=='spot' else 'POINT'); L.energy=l['w']; L.color=l['c']; o=bpy.data.objects.new(t,L); bpy.context.collection.objects.link(o); M=Matrix.Identity(3)
    if ar: L.shape='RECTANGLE'; L.size=l['sx']; L.size_y=l['sy']; M=oriente(l['n'],l.get('d'))
    elif t=='spot': L.spot_size=l['a']; L.spot_blend=.7; L.shadow_soft_size=.08; M=oriente(l['n'])
    else: L.shadow_soft_size=l.get('r',.2)
    o.matrix_world=Matrix.Translation(B(np.array(l['p'])).tolist())@M.to_4x4()
if mode=='apercu':
    # vues : "x,y,h>x,y,h" en pixels du plan et mètres
    cm=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',cm); bpy.context.collection.objects.link(o); sc.camera=o; cm.sensor_fit='VERTICAL'; cm.angle_y=math.radians(62); cm.clip_start=.05; sc.render.resolution_x,sc.render.resolution_y=[int(v) for v in sys.argv[3].split('x')]; cy.samples=int(sys.argv[4]); cy.use_denoising=True; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=1.25; sc.render.image_settings.file_format='JPEG'
    for v in sys.argv[5:]:
        n,v=v.split('='); a,b=[[float(z) for z in q.split(',')] for q in v.split('>')]; p=np.array([PF.mx(a[0]),a[2],PF.mz(a[1])]); q=np.array([PF.mx(b[0]),b[2],PF.mz(b[1])]); o.location=B(p).tolist(); o.rotation_euler=(Vector(B(q).tolist())-o.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=os.path.abspath(sys.argv[2]+'_'+n+'.jpg'); bpy.ops.render.render(write_still=True); print('vue',n,flush=True)
    sys.exit()
def cuire(o,img,spp):
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o; N=o.data.materials[0].node_tree; t=N.nodes.new('ShaderNodeTexImage'); t.image=img; N.nodes.active=t; cy.samples=spp; cy.use_denoising=False; t0=time.time(); sc.render.bake.margin=0
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},use_clear=True,margin=0); print('cuisson',o.name,round(time.time()-t0),'s',flush=True); a=np.empty(img.size[0]*img.size[1]*4,np.float32); img.pixels.foreach_get(a); return a.reshape(img.size[1],img.size[0],4)
if mode in('som','ao'):
    spp=int(sys.argv[2]); LOT=os.environ.get('LOT','').split(); tous=cles; cles=[k for k in cles if not LOT or D['zones'][k[1]].split('@')[0] in LOT]      # LOT="cour hall" : ne recuit que ces zones
    I=np.concatenate([D['m'][k]['I'] for k in cles]); Nn=np.concatenate([D['m'][k]['N'] for k in cles]); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9; K=len(I); W=int(math.ceil(math.sqrt(K)))
    ref=np.where(np.abs(Nn[:,1:2])<.9,[[0,1.,0]],[[1.,0,0]]); t=np.cross(ref,Nn); t/=np.linalg.norm(t,axis=1,keepdims=True); b=np.cross(Nn,t); h=.012; P=np.stack([I-t*h-b*h,I+t*h-b*h,I+t*h+b*h,I-t*h+b*h],1).reshape(-1,3)
    ix=np.arange(K); X=(ix%W)/W; Yv=(ix//W)/W; d=1/W; T=np.stack([np.stack([X,Yv],1),np.stack([X+d,Yv],1),np.stack([X+d,Yv+d],1),np.stack([X,Yv+d],1)],1).reshape(-1,2); q=ix*4; F=np.stack([q,q+1,q+2,q,q+2,q+3],1).reshape(-1,3).astype(np.int32)
    gr=bpy.data.materials.new('gris'); gr.use_nodes=True; su=maille('surfels',P,F,None,T,gr)
    for v in('camera','diffuse','glossy','transmission','volume_scatter','shadow'): setattr(su,'visible_'+v,False)
    im=bpy.data.images.new('s',W,W,float_buffer=True,is_data=True)
    if mode=='ao':                                                   # part de ciel libre à 30 cm : repère les sommets enfouis sous une autre pièce
        for l in list(bpy.data.lights): bpy.data.lights.remove(l)
        w.light_settings.distance=.30; su.select_set(True); bpy.context.view_layer.objects.active=su; N=su.data.materials[0].node_tree; t_=N.nodes.new('ShaderNodeTexImage'); t_.image=im; N.nodes.active=t_; cy.samples=spp; cy.use_denoising=False; bpy.ops.object.bake(type='AO',use_clear=True,margin=0); a=np.empty(W*W*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(-1,4)[:K,0]; np.save(os.environ['PACK']+'_ao.npy',a); print('ok ao',a.mean(),(a<.1).mean(),(a<.4).mean()); sys.exit()
    a=cuire(su,im,spp); r_=a.reshape(-1,4)[:K,:3]
    if LOT:
        T_=np.load(os.environ['PACK']+'_som_brut.npy'); o=q0=0
        for k in tous:
            n=len(D['m'][k]['P'])
            if k in cles: T_[o:o+n]=r_[q0:q0+n]; q0+=n
            o+=n
        r_=T_
    np.save(os.environ['PACK']+'_som.npy',r_); print('ok sommets',K,a[...,:3].mean(),a[...,:3].max())
if mode=='sol':
    LW,LH=int(sys.argv[3]),int(sys.argv[4]); im=bpy.data.images.new('b',LW,LH,float_buffer=True,is_data=True); a=cuire(sol,im,int(sys.argv[2])); np.save(os.environ['PACK']+'_sol.npy',a[...,:3]); print('ok sol',a[...,:3].mean(),a[...,:3].max())

