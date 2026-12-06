# peau du corps (base mesh) : teinte accordée aux mains et au cou du patient, carte de relief gardée
import bpy, sys, numpy as np
blend, tex, nrm, out = sys.argv[-4:]
bpy.ops.wm.open_mainfile(filepath=blend)
c = bpy.data.objects['Corps']; B = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.shape_keys][0]
def med(o, img, sel):
    W, H = img.size; PX = np.array(img.pixels[:]).reshape(H, W, 4)[..., :3]; uv = o.data.uv_layers.active.data; S = []
    for p in o.data.polygons:
        if sel(o.matrix_world @ p.center):
            for l in p.loop_indices: u = uv[l].uv; S.append(PX[min(H - 1, int(u[1] % 1 * H)), min(W - 1, int(u[0] % 1 * W))])
    return np.median(np.array(S), 0)
imB = next(n.image for n in B.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE')
ref = med(B, imB, lambda p: abs(p.x) > 0.7 and p.z > 1.35)                      # dos des mains du patient
it = bpy.data.images.load(tex); cur = med(c, it, lambda p: 0.45 < abs(p.x) < 0.62 and p.z > 1.3)   # avant-bras du modèle
g = (ref ** 2.2) / np.maximum(cur ** 2.2, 1e-4); print('mains', ref.round(3), 'avant-bras', cur.round(3), 'gain linéaire', g.round(3))
W, H = it.size; PX = np.array(it.pixels[:]).reshape(H, W, 4); PX[..., :3] = np.clip((PX[..., :3] ** 2.2) * g, 0, 1) ** (1 / 2.2)
im2 = bpy.data.images.new('peau_bm', W, H); im2.pixels = PX.ravel(); im2.filepath_raw = out; im2.file_format = 'JPEG'; im2.save()
m = bpy.data.materials.new('Peau_corps_h'); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = 0.6
if 'Specular IOR Level' in bs.inputs: bs.inputs['Specular IOR Level'].default_value = 0.3
tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(out); nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(nrm); tn.image.colorspace_settings.name = 'Non-Color'
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bs.inputs['Normal'])
c.data.materials.clear(); c.data.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=blend); print('OK')
