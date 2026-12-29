# Planches de l'atlas → client/matieres/pl_*.webp
#   tue-mouches, rougissante, champignon : Anna Maria Hussey, Illustrations of British Mycology (1847), domaine public.
#   phalloïde : absente chez Hussey ; peinte ici à l'aquarelle par le calcul, d'après le scan de cesar.lomas (CC-BY 4.0).
# Usage : python3 cuisson/planches.py <dossier des planches Hussey> <phalloides.glb>
import bpy, sys, os, math
import numpy as np
from mathutils import Vector
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter as flou, median_filter, sobel, zoom
ici = os.path.dirname(os.path.abspath(__file__)); H, G = sys.argv[1:3]; S0 = ici + '/../client/matieres/pl_'; L, HT = 640, 700
CADRES = {'mouches': ('Plate01', (170, 0, 1380, 1323)), 'rougissante': ('Plate23', (330, 170, 1290, 1220)), 'champignon': ('Plate90', (330, 290, 1640, 1130))}
papier = None
def fond(im, l, h):
    """Pose un dessin sur une page de la teinte du papier, sans l'étirer."""
    a = np.asarray(im, float); c = np.median(np.concatenate([a[:14].reshape(-1, 3), a[-14:].reshape(-1, 3)]), 0); p = Image.new('RGB', (l, h), tuple(int(x) for x in c)); k = min(l / im.width, h / im.height); q = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); m = Image.new('L', q.size, 0); m.paste(255, (34, 34, q.width - 34, q.height - 34)); p.paste(q, ((l - q.width) // 2, (h - q.height) // 2), m.filter(ImageFilter.GaussianBlur(16))); return p
for n, (f, b) in CADRES.items():
    p = fond(Image.open(f'{H}/{f}.jpg').convert('RGB').crop(b), L, HT); p.save(S0 + n + '.webp', quality=86, method=6); papier = np.asarray(p, float)[4, 4]
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=G); M = [o for o in S.objects if o.type == 'MESH']; P = [o.matrix_world @ Vector(c) for o in M for c in o.bound_box]; mn = Vector([min(p[i] for p in P) for i in range(3)]); mx = Vector([max(p[i] for p in P) for i in range(3)]); c = (mn + mx) / 2; d = (mx - mn).length
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
l = bpy.data.lights.new('l', 'SUN'); l.energy = 3; l.angle = .5; o = bpy.data.objects.new('l', l); o.rotation_euler = (.9, 0, -.8); S.collection.objects.link(o)
k = bpy.data.cameras.new('c'); k.lens = 60; k.clip_start = d * .001; k.clip_end = d * 100; o = bpy.data.objects.new('c', k); S.collection.objects.link(o); S.camera = o; v = Vector((.35, -1, -.02)).normalized(); o.location = c + v * d * 1.30; o.rotation_euler = (c - o.location).to_track_quat('-Z', 'Y').to_euler()
S.render.engine = 'CYCLES'; S.cycles.samples = 48; S.render.film_transparent = True; S.view_settings.view_transform = 'Standard'; S.render.resolution_x, S.render.resolution_y = L, HT; S.render.filepath = '/tmp/ph.png'; bpy.ops.render.render(write_still=True)
a = np.asarray(Image.open('/tmp/ph.png').convert('RGBA'), float) / 255; A = a[..., 3]; C = a[..., :3]; R = np.random.default_rng(3)
for i in range(3): C = np.stack([median_filter(C[..., q], 5) for q in range(3)], -1)          # aplats de lavis
lum = C.mean(-1); C = lum[..., None] + (C - lum[..., None]) * .92; C = np.clip(C * np.array([.93, 1.02, .92]) * .92 + .15, 0, 1); pal = np.round(C * 11) / 11; C = .55 * C + .45 * np.stack([flou(pal[..., q], 1.1) for q in range(3)], -1)
trait = np.hypot(sobel(flou(lum * A, 1), 0), sobel(flou(lum * A, 1), 1)); trait = np.clip(trait * .5 - .09, 0, .34); gr = flou(R.standard_normal(A.shape), .8) * .05 + flou(R.standard_normal(A.shape), 9) * .5
m = flou(A, 1.2); yy = np.arange(HT)[:, None] / HT; m *= np.clip((.985 - yy) / .10 + gr * 2, 0, 1); pa = papier / 255 * (1 + flou(R.standard_normal(A.shape), .7)[..., None] * .012)
im = pa * (1 - m[..., None]) + (pa * (C * (1 + gr[..., None] * .35)) * 1.06) * m[..., None]; im = im * (1 - trait[..., None] * np.array([.75, .8, .85]))
Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(S0 + 'phalloide.webp', quality=88, method=6)
for n in list(CADRES) + ['phalloide']: print(n, os.path.getsize(S0 + n + '.webp') // 1024, 'Ko')
