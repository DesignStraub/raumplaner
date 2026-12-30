"""Import-Short in Blender (Cycles): Grundriss auf dem Schreibtisch → Handy → Modellhaus wächst aus dem Papier → innen → Abend.
   Blender -b --factory-startup -P import-short/scene.py -- --shot A|BC|D|E1|E2|F|G [--range 1-48] [--still 10,40] [--pct 50] [--samples 48] [--engine eevee]
   Ausgabe: out/import/r/<shot>/f0001.png. 1 Einheit = 1 m im Haus; der Tisch ist 40-mal so groß wie echt, dadurch wirkt das Haus wie ein Modell."""
import bpy, sys, os, math, json, random
from mathutils import Vector, Euler
HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(HERE); sys.path.insert(0, HERE)
from shots import SHOTS, FPS, B, C
av = sys.argv[sys.argv.index('--') + 1:]
arg = lambda k, d=None: av[av.index('--' + k) + 1] if '--' + k in av else d
SHOT = arg('shot'); N = round(SHOTS[SHOT] * FPS); IN = V + '/out/import'; OUT = arg('out', f'{IN}/r/{SHOT}'); os.makedirs(OUT, exist_ok=True)
sc = bpy.context.scene; col = sc.collection; random.seed(4)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, int(arg('pct', 100)); r.fps = FPS; sc.frame_start, sc.frame_end = 1, N
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
if arg('engine') == 'eevee': r.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 32; sc.eevee.use_raytracing = True
else:
    r.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    c = sc.cycles; c.device = 'GPU'; c.samples = int(arg('samples', 40)); c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    try: c.denoising_use_gpu = True
    except Exception: pass
    c.max_bounces = 7; c.diffuse_bounces = 4; c.glossy_bounces = 3; c.transmission_bounces = 4; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
    r.use_persistent_data = True
r.use_motion_blur = True; r.motion_blur_shutter = .45

# ---------- Helfer ----------
cl = lambda x: max(0., min(1., x))
S = lambda x: cl(x) ** 2 * (3 - 2 * cl(x))                      # weich
SS = lambda x: cl(x) ** 3 * (cl(x) * (cl(x) * 6 - 15) + 10)     # noch weicher
def back(x, k=1.25): x = cl(x) - 1; return x * x * ((k + 1) * x + k) + 1
def bounce(x):
    x = cl(x); n = 7.5625
    if x < 1 / 2.75: return n * x * x
    if x < 2 / 2.75: x -= 1.5 / 2.75; return 1 - (1 - (n * x * x + .75)) * .35
    if x < 2.5 / 2.75: x -= 2.25 / 2.75; return 1 - (1 - (n * x * x + .9375)) * .35
    return 1
mixv = lambda a, b, t: Vector(a).lerp(Vector(b), t)
def obj(n, d): o = bpy.data.objects.new(n, d); col.objects.link(o); return o
def mat(n, c, rough=.6, metal=0, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for q, v in k.items(): b.inputs[q.replace('_', ' ')].default_value = v
    return m
def setmat(o, m): o.data.materials.clear(); o.data.materials.append(m); return o
def prim(op, m, smooth=False, bevel=0, **k):
    getattr(bpy.ops.mesh, 'primitive_' + op + '_add')(**k); o = bpy.context.object; setmat(o, m)
    if smooth: bpy.ops.object.shade_smooth()
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; bpy.ops.object.shade_smooth()
    return o
def track(o, loc, tgt, roll=0):
    o.location = loc; q = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y'); e = q.to_euler(); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (e.to_matrix() @ Euler((0, 0, roll)).to_matrix()).to_quaternion()
def area(loc, tgt, size, power, color, sy=None):
    d = bpy.data.lights.new('A', 'AREA'); d.energy = power; d.color = color; d.size = size
    if sy: d.shape = 'RECTANGLE'; d.size_y = sy
    o = obj('A', d); track(o, loc, tgt); o.visible_camera = o.visible_glossy = False; return o
def sun(direction, power, color, angle):
    d = bpy.data.lights.new('S', 'SUN'); d.energy = power; d.color = color; d.angle = math.radians(angle); o = obj('S', d); track(o, (0, 0, 0), direction); return o
def world(name, strength, rot=0, tint=(1, 1, 1), sat=1):
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
    e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'/Applications/Blender.app/Contents/Resources/5.1/datafiles/studiolights/world/{name}.exr'); co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = math.radians(rot)
    h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (*tint, 1)
    L = nt.links.new; L(co.outputs['Generated'], mp.inputs[0]); L(mp.outputs[0], e.inputs[0]); L(e.outputs[0], h.inputs['Color']); L(h.outputs[0], mx.inputs[6]); L(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = strength; return bg
cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.clip_end = 2000; cd.clip_start = .02; cam = obj('Cam', cd); sc.camera = cam
def kamera(keys, fstop, lens=50, ease=SS, wob=1.0):
    """keys: [(t 0..1, Ort, Ziel, Schärfepunkt oder None)]; leichtes Atmen wie aus der Hand"""
    cd.dof.use_dof = True
    for f in range(1, N + 1):
        t = (f - 1) / (N - 1); i = max(j for j in range(len(keys)) if keys[j][0] <= t + 1e-9); i = min(i, len(keys) - 2); a, b = keys[i], keys[i + 1]; u = ease((t - a[0]) / (b[0] - a[0]))
        loc, tgt, foc = mixv(a[1], b[1], u), mixv(a[2], b[2], u), mixv(a[3] or a[2], b[3] or b[2], u); z = f / FPS; d = (loc - tgt).length * .0022 * wob
        tgt = tgt + Vector((math.sin(z * 1.1) + .5 * math.sin(z * 2.3 + 1), 0, math.sin(z * .9 + 2) + .4 * math.sin(z * 2.7))) * d
        track(cam, loc, tgt); fw = cam.rotation_quaternion @ Vector((0, 0, -1)); cd.dof.focus_distance = max(.1, (foc - loc).dot(fw)); cd.dof.aperture_fstop = fstop; cd.lens = lens
        cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_quaternion', frame=f); cd.dof.keyframe_insert('focus_distance', frame=f)

# ---------- Schreibtisch ----------
def tisch():
    m = mat('Holz', (.2, .1, .05), .42); nt = m.node_tree; L = nt.links.new; b = nt.nodes['Principled BSDF']
    co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.035, .55, 1); mp.inputs['Rotation'].default_value[2] = .06
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .62; n.inputs['Distortion'].default_value = .5
    cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = .3; e[0].color = (.055, .024, .011, 1); e[1].position = .72; e[1].color = (.27, .135, .062, 1)
    L(co.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], n.inputs[0]); L(n.outputs[0], cr.inputs[0]); L(cr.outputs[0], b.inputs['Base Color'])
    bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .16; bu.inputs['Distance'].default_value = .05; L(n.outputs[0], bu.inputs['Height']); L(bu.outputs[0], b.inputs['Normal'])
    prim('plane', m, size=260, location=(5, -5, -.09))
    paper = mat('Papier2', (.8, .77, .7), .9)
    o = prim('plane', paper, size=1, location=(8, -2, -.07)); o.scale = (17, 16, 1); o.rotation_euler[2] = .23
    o = prim('plane', paper, size=1, location=(3, -9, -.05)); o.scale = (17, 16, 1); o.rotation_euler[2] = -.12
    # Plan
    pm = mat('Plan', (1, 1, 1), .85); nt = pm.node_tree; ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(f'{IN}/plan.png'); mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; mu.inputs[7].default_value = (.88, .85, .79, 1)
    nt.links.new(ti.outputs[0], mu.inputs[6]); nt.links.new(mu.outputs[2], nt.nodes['Principled BSDF'].inputs['Base Color'])
    kx, ky = 11.32 / 11, 9.24 / 9; x0, x1, y1, y0 = -2.5 * kx, 13.5 * kx, 3 * ky, -12 * ky; nx, ny = 64, 60; vs, fs, uv = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny; x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * v; e = max(0, (u + v - 1.72) / .28) ** 2 * .9 + max(0, (.1 - u) / .1) ** 2 * .12 + max(0, (.09 - v) / .09) ** 2 * .18; vs.append((x, y, e)); uv.append((u, v))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; fs.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new('Plan'); me.from_pydata(vs, [], fs); ul = me.uv_layers.new()
    for l in me.loops: ul.data[l.index].uv = uv[l.vertex_index]
    for q in me.polygons: q.use_smooth = True
    setmat(obj('Plan', me), pm)
    # Bleistift, Lineal, Becher, Radiergummi
    z = .3; o = prim('cylinder', mat('Lack', (.72, .33, .03), .3, Coat_Weight=.6), vertices=6, radius=.17, depth=6.4, location=(12.9, -11.7, .1)); o.rotation_euler = (math.pi / 2, 0, .5); base = o
    for m2, r1, r2, d, p in [(mat('Span', (.75, .52, .32), .8), .17, .05, .62, 3.51), (mat('Mine', (.03, .03, .035), .45), .05, .008, .17, 3.9), (mat('Zwinge', (.7, .62, .45), .25, 1), .175, .175, .4, -3.4), (mat('Gummi', (.75, .28, .26), .8), .165, .165, .4, -3.8)]:
        q = prim('cone', m2, True, vertices=24, radius1=r1, radius2=r2, depth=d, location=(0, 0, 0)); q.parent = base; q.location = (0, 0, p)
    k = mat('Stahl', (.55, .56, .58), .28, 1); o = prim('cube', k, size=1, location=(-3.6, -4.4, -.02)); o.scale = (1.1, 12, .05); o.rotation_euler[2] = -.07
    ce = mat('Keramik', (.075, .1, .12), .25, Coat_Weight=.5); mug = prim('cylinder', ce, vertices=64, radius=1.65, depth=3.7, location=(14.6, 5.2, 1.77), bevel=.12); prim('cylinder', mat('Kaffee', (.03, .012, .006), .06), vertices=64, radius=1.48, depth=.02, location=(14.6, 5.2, 3.64)); prim('torus', ce, True, location=(16.5, 5.6, 1.8), rotation=(math.pi / 2, 0, .2), major_radius=1.0, minor_radius=.2)
def fensterlicht(power=5.5, color=(1, .74, .47)):
    """Tiefe Sonne durch ein Sprossenfenster: die Schatten der Sprossen liegen über dem Tisch"""
    d = Vector((-.62, -.55, -.42)).normalized(); sun(d, power, color, 1.1); m = mat('Schwarz', (0, 0, 0), 1); c0 = Vector((5.6, -4.6, 0)) - d * 60; q = d.to_track_quat('-Z', 'Y')
    for sx, sy, w, h in [(-60.5, 0, 100, 200), (60.5, 0, 100, 200), (0, 63, 40, 100), (0, -63, 40, 100), (0, 0, 1.0, 40), (0, 6.5, 40, .8), (0, -6.5, 40, .8)]:
        o = prim('plane', m, size=1); o.scale = (w, h, 1); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q; o.location = c0 + q @ Vector((sx, sy, 0)); o.visible_camera = False; o.visible_glossy = False; o.visible_diffuse = False

# ---------- Haus aus der App ----------
H = {}
def griffe(eg):
    """Fenstergriffe auf den Flügelrahmen setzen (ältere GLB-Exporte hatten sie in der Scheibe)"""
    n = 0
    for q in eg.children_recursive:
        if not q.name.startswith('opening_'): continue
        ms = [k for k in q.children if k.type == 'MESH']; bb = {k: [k.matrix_basis @ Vector(c) for c in k.bound_box] for k in ms}
        lo = {k: Vector(map(min, zip(*b))) for k, b in bb.items()}; hi = {k: Vector(map(max, zip(*b))) for k, b in bb.items()}
        g = [k for k in ms if all(abs(a - b) < .002 for a, b in zip(sorted(hi[k] - lo[k]), (.025, .03, .13)))]
        gl = [k for k in ms if abs(min(hi[k] - lo[k]) - .012) < .001 and (hi[k] - lo[k]).z > .3]
        if not g or not gl: continue
        x = lambda k: (lo[k].x + hi[k].x) / 2; y = lambda k: (lo[k].y + hi[k].y) / 2; m = x(gl[0])
        for k in g:
            ziel = hi[gl[0]].x - .02 if len(g) == 1 else m + (.05 if x(k) > m else -.05); d = y(k) - y(gl[0]); k.location += Vector((ziel - x(k), -.02 * (1 if d > 0 else -1), 0)); n += 1
    print('GRIFFE', n)
def haus():
    bpy.ops.import_scene.gltf(filepath=f'{IN}/dach.glb'); objs = [o for o in bpy.context.selected_objects]
    for o in objs:
        if o.type == 'MESH' and any(m and not any(n.type == 'BSDF_PRINCIPLED' for n in m.node_tree.nodes) for m in o.data.materials): bpy.data.objects.remove(o)
    glas = bpy.data.materials.new('Glas'); glas.use_nodes = True; nt = glas.node_tree; nt.nodes.clear(); t = nt.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.95, .98, .98, 1); g = nt.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .02; lw = nt.nodes.new('ShaderNodeLayerWeight'); pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 4; ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .6; ad.inputs[2].default_value = .045; mx = nt.nodes.new('ShaderNodeMixShader'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); L = nt.links.new; L(lw.outputs['Facing'], pw.inputs[0]); L(pw.outputs[0], ad.inputs[0]); L(ad.outputs[0], mx.inputs[0]); L(t.outputs[0], mx.inputs[1]); L(g.outputs[0], mx.inputs[2]); L(mx.outputs[0], ou.inputs[0])
    for o in bpy.data.objects:
        if o.type == 'MESH':
            for sl in o.material_slots:
                b = sl.material and next((n for n in sl.material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
                if b and b.inputs['Alpha'].default_value < .6 and not b.inputs['Alpha'].is_linked: sl.material = glas
                elif b and b.inputs['Emission Strength'].default_value < .2: b.inputs['Emission Strength'].default_value = 0
    top = bpy.data.objects['grp']; top.location.z = .025; eg = bpy.data.objects['grp.001']
    H['walls'] = [o for o in eg.children if o.name.startswith('wall_')]; H['items'] = [o for o in eg.children if o.name.startswith('item_')]; H['floors'] = [o for o in eg.children if o.name.startswith('floor_')]
    # deckungsgleiche Flächen (Rahmenecken, Wandkronen) minimal gegeneinander versetzen, sonst werden sie in Cycles schwarz
    for q in eg.children_recursive:
        if q.name.startswith('opening_'):
            for i, k in enumerate(q.children): k.location += Vector((1, 1, 1)) * .0009 * (i % 7)
    bpy.context.view_layer.update(); griffe(eg)
    for i, w in enumerate(H['walls']): w.scale.z = 1 + .0007 * i; w.location.z += .0002 * i
    dach = obj('Dach', None); dach.parent = top
    for o in list(top.children):
        if o not in (eg, dach): o.parent = dach; o.matrix_parent_inverse.identity()
    H['dach'] = dach; H['top'] = top
    dk = [o for o in dach.children if o.name.startswith('mesh')]; H['decke'] = dk
def aufdecken(center, f0, f1, R=13):
    """Böden breiten sich kreisförmig aus"""
    for m in {s.material for o in H['floors'] for s in o.material_slots}:
        nt = m.node_tree; L = nt.links.new; ou = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); src = ou.inputs[0].links[0].from_socket; ge = nt.nodes.new('ShaderNodeNewGeometry'); di = nt.nodes.new('ShaderNodeVectorMath'); di.operation = 'DISTANCE'; di.inputs[1].default_value = center; ma = nt.nodes.new('ShaderNodeMath'); ma.operation = 'LESS_THAN'
        for f, v in [(1, 0), (f0, 0)] + [(f0 + (f1 - f0) * i / 12, R * S(i / 12)) for i in range(1, 13)]: ma.inputs[1].default_value = v; ma.inputs[1].keyframe_insert('default_value', frame=f)
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); L(ge.outputs['Position'], di.inputs[0]); L(di.outputs['Value'], ma.inputs[0]); L(ma.outputs[0], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(src, mx.inputs[2]); L(mx.outputs[0], ou.inputs[0])
def handy():
    w, h = 2.9, 2.9 * 844 / 390; root = obj('Handy', None); k = .42
    def platte(n, w, h, rad, z0, z1, m, bev=0):
        pts = []; 
        for cx, cy, a0 in [(w/2-rad, h/2-rad, 0), (-w/2+rad, h/2-rad, 90), (-w/2+rad, -h/2+rad, 180), (w/2-rad, -h/2+rad, 270)]:
            pts += [(cx + rad * math.cos(math.radians(a0 + a)), cy + rad * math.sin(math.radians(a0 + a))) for a in range(0, 91, 9)]
        q = len(pts); me = bpy.data.meshes.new(n); fs = [tuple(range(q, 2 * q))]
        if z0 != z1: fs += [tuple(range(q - 1, -1, -1))] + [(i, (i + 1) % q, q + (i + 1) % q, q + i) for i in range(q)]
        me.from_pydata([(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts], [], fs); ul = me.uv_layers.new()
        for l in me.loops: x, y, _ = me.vertices[l.vertex_index].co; ul.data[l.index].uv = (x / w + .5, y / h + .5)
        o = setmat(obj(n, me), m); o.parent = root
        if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 5; b.limit_method = 'ANGLE'
        return o
    platte('Rahmen', w + .22, h + .22, k + .1, -.32, 0, mat('Titan', (.23, .22, .21), .3, 1), .07); platte('Rand', w + .13, h + .13, k + .05, 0, .004, mat('Rand', (.004, .004, .005), .08))
    m = bpy.data.materials.new('Screen'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; ti = nt.nodes.new('ShaderNodeTexImage'); im = bpy.data.images.load(f'{IN}/screen/s0001.jpg'); im.source = 'SEQUENCE'; ti.image = im; ti.image_user.frame_duration = N; ti.image_user.frame_start = 1; ti.image_user.use_auto_refresh = True; ti.extension = 'EXTEND'
    b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Roughness'].default_value = .12; b.inputs['Specular IOR Level'].default_value = .25; ga = nt.nodes.new('ShaderNodeGamma'); ga.inputs[1].default_value = 1.75; nt.links.new(ti.outputs[0], ga.inputs[0]); nt.links.new(ga.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 2.1; platte('Screen', w, h, k, .008, .008, m)
    return root
def baeume(f0=None):
    g1 = [mat('Moos%d' % i, c, .95) for i, c in enumerate([(.13, .2, .1), (.2, .27, .13), (.09, .15, .09)])]; st = mat('Stamm', (.3, .19, .11), .8)
    for i, (x, y, s) in enumerate([(-1.5, -7.6, 1), (-1.7, -1.2, 1.25), (12.7, -8.6, .85), (13, -.4, 1.2), (1.5, -11.1, .7), (9.8, -11.2, .95), (4.2, 1.7, 1.1), (-1.6, -10.6, .6)]):
        e = obj('Baum', None); e.location = (x, y, 0); q = prim('cylinder', st, vertices=10, radius=.07, depth=1.4, location=(0, 0, .7)); q.parent = e
        for dx, dy, dz, rr in [(0, 0, 1.9, .85), (.35, .2, 1.55, .55), (-.35, -.1, 1.6, .5)]:
            b = prim('ico_sphere', g1[i % 3], True, subdivisions=4, radius=rr, location=(dx, dy, dz)); b.parent = e; t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = .16; d = b.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .32
        for f in range(1, N + 1):
            u = back((f - f0 - i * 3) / 14, 1.8) if f0 else 1; e.scale = (s * max(.001, u),) * 3; e.keyframe_insert('scale', frame=f)

MID = Vector((5.66, -4.62, 0))
if SHOT in 'A BC D F'.split(): tisch()
if SHOT == 'A':
    fensterlicht(); world('interior', .55, 40, (1, .93, .84))
    kamera([(0, (2.2, -13.5, 6.2), (3.6, -3.4, 0), (3.6, -3.6, 0)), (1, (5.9, -29, 29), (5.66, -5.6, 0), (5.66, -4.6, 0))], .15, 50, S)
if SHOT == 'BC':
    fensterlicht(4.2); world('interior', .5, 40, (1, .93, .84)); ph = handy(); bf = B / (B + C)
    for f in range(1, N + 1):
        t = (f - 1) / FPS; u = back(t / 1.0, .7); hov = math.sin(t * 1.3) * .035; ph.location = mixv((7.6, -12.5, .4), (5.66, -8.2, 5.2 + hov), u); ph.rotation_euler = (math.radians(8 + 54 * u), math.radians(-14 * (1 - u) + 2.2 * math.sin(t * .8)), math.radians(-26 * (1 - u) + 3.0 * math.cos(t * .55)))
        ph.keyframe_insert('location', frame=f); ph.keyframe_insert('rotation_euler', frame=f)
    n = Vector((0, -math.sin(math.radians(62)), math.cos(math.radians(62)))); up = Vector((0, math.cos(math.radians(62)), math.sin(math.radians(62)))); P = Vector((5.66, -8.2, 5.2))
    area(P + n * 9 + Vector((-9, 0, 4)), P, 5, 700, (.75, .86, 1))
    kamera([(0, P + n * 17 + Vector((1.2, 0, 2.2)), P - up * .3, P), (bf * .3, P + n * 14.5 + Vector((.7, 0, .8)), P + up * .5, P), (bf * .5, P + n * 13.2 + Vector((.3, 0, .4)), P + up * .5, P + up * .4), (bf * .85, P + n * 11.2, P + up * .5, P + up * .45), (bf + (1 - bf) * .62, P + n * 11.0 + Vector((-.2, 0, 0)), P + up * .5, P + up * .3), (1, P + n * 12.2 + Vector((-.3, 0, 0)), P + up * .55, P)], .16, 50, S)
if SHOT == 'D':
    fensterlicht(5.0); world('interior', .75, 40, (1, .94, .87)); haus(); H['dach'].hide_render = True
    for o in H['dach'].children_recursive: o.hide_render = True
    wl = sorted(H['walls'], key=lambda o: o.matrix_world.translation.x * .5 - o.matrix_world.translation.y); b0 = 8
    for i, o in enumerate(wl):
        for f in range(1, N + 1): u = back((f - b0 - i * 2.4) / 22, .9); o.scale.z = max(.002, u) * (1 + .0007 * i); o.hide_render = False; o.keyframe_insert('scale', frame=f)
    aufdecken(Vector((5.66, -4.6, .02)), b0 + 14, b0 + 46)
    it = sorted(H['items'], key=lambda o: ('teppich' not in o.name, o.location.x * .6 - o.location.y * .8)); flat = lambda o: max((c.dimensions.z for c in o.children_recursive if c.type == 'MESH'), default=1) < .1
    it = [o for o in it if flat(o)] + [o for o in it if not flat(o)]
    for i, o in enumerate(it):
        z = o.location.z; f0 = 52 + i * 1.05
        for f in range(1, N + 1):
            u = (f - f0) / 17; o.location.z = z + 4.2 * (1 - bounce(u)); k = max(.001, S(u * 4)); o.scale = (k,) * 3; o.keyframe_insert('location', frame=f); o.keyframe_insert('scale', frame=f)
    area((-6, -16, 16), MID, 9, 900, (1, .9, .78))
    kamera([(0, (-6.5, -28, 15), MID + Vector((0, .2, .2)), MID + Vector((0, -2, 0))), (1, (13.5, -29, 28), MID + Vector((-.5, -.4, .6)), MID + Vector((0, 0, 1)))], .13, 50)
if SHOT in ('E1', 'E2'):
    haus(); world('sunset', 1.35, 150, (1, .87, .74)); sun(Vector((.92, .16, -.33)) if SHOT == 'E1' else Vector((.86, -.42, -.27)), 11, (1, .56, .27), .8); prim('plane', mat('Rasen', (.09, .13, .04), 1), size=300, location=(5, -5, -.35))
    for x, y, sx, sy in [(2.97, .25, 3.3, 1.4), (8.75, .25, 2.1, 1.4)]: area((x, y, 1.5), (x, -4, .9), sx, 34, (1, .9, .82), sy)
    area((-.25, -2.55, 1.5), (4, -2.55, 1), 2.3, 60, (1, .8, .6), 1.4)
    sc.view_settings.exposure = .55 if SHOT == 'E1' else 1.2
    if SHOT == 'E1': kamera([(0, (6.0, -4.55, 1.25), (2.2, -1.0, 1.0), (2.6, -1.4, .7)), (1, (4.9, -4.0, 1.45), (1.9, -.9, 1.0), (2.4, -1.0, .7))], 1.6, 27, S)
    else: kamera([(0, (2.9, -4.2, 1.5), (8.6, -1.5, 1.05), (6.2, -2.0, .9)), (1, (4.5, -3.75, 1.5), (9.2, -1.3, 1.05), (9.0, -2.0, .95))], 1.8, 27, S)
if SHOT == 'F':
    haus(); sc.view_settings.exposure = .75; bg = world('interior', .24, 40, (.3, .5, 1), .5); area((-14, 12, 20), MID, 12, 2300, (.42, .6, 1)); area((20, -20, 14), MID, 10, 420, (1, .62, .35)); fl = 32
    L = []
    for x, y, e in [(2.6, -2.4, 130), (6.35, -2.0, 130), (9.3, -2.2, 130), (7.8, -5.97, 45), (2.1, -7.2, 95), (5.8, -8.0, 55), (9.2, -8.0, 80)]:
        d = bpy.data.lights.new('L', 'POINT'); d.color = (1, .55, .23); d.shadow_soft_size = .22; o = obj('L', d); o.location = (x, y, 2.15); L.append((d, e))
    for i, (d, e) in enumerate(L):
        for f in range(1, N + 1): d.energy = e * 2.1 * S((f - fl - 4 - i * 3) / 5); d.keyframe_insert('energy', frame=f)
    for f in range(1, N + 1): u = f / 24; H['dach'].location.z = 9 * (1 - bounce((f - 5) / 26)) ; H['dach'].keyframe_insert('location', frame=f)
    baeume(fl + 2)
    kamera([(0, (-8.5, -31, 12), MID + Vector((0, 0, 3.0)), MID + Vector((-2, -4, 1.4))), (1, (-15.5, -38, 18), MID + Vector((.7, 0, 1.0)), MID + Vector((-2, -4, 1.4)))], .11, 50, S)
if SHOT == 'G':
    r.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; r.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 48; world('studio', .9)
    root = obj('Logo', None); cu = bpy.data.curves.new('Icon', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .055; cu.bevel_resolution = 6; cu.use_fill_caps = True; kk = .1
    for pts, cy in [([(3, 11), (12, 4), (21, 11), (21, 20), (3, 20)], True), ([(9, 20), (9, 14), (15, 14), (15, 20)], False)]:
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = cy
        for i, (x, y) in enumerate(pts): sp.points[i].co = ((x - 12) * kk, (12 - y) * kk + 1.35, 0, 1)
    ic = obj('Icon', cu); ic.parent = root; cu.materials.append(mat('I', (1, 1, 1), .3, Emission_Color=(1, 1, 1, 1), Emission_Strength=.8)); T = []
    for body, w, c in [('Raum', 680, (1, 1, 1)), ('planer', 400, (.5, .5, .53))]:
        t = bpy.data.curves.new(body, 'FONT'); t.body = body; t.size = 1.25; t.extrude = .04; t.bevel_depth = .006; t.font = bpy.data.fonts.load(f'{V}/blender/fonts/SF-{w}.ttf'); o = obj(body, t); o.parent = root; t.materials.append(mat(body, c, .25, Emission_Color=(*c, 1), Emission_Strength=.7)); T.append(o)
    bpy.context.view_layer.update(); w = T[0].dimensions.x + .03 + T[1].dimensions.x; T[0].location.x = -w / 2; T[1].location.x = -w / 2 + T[0].dimensions.x + .03
    for f in range(1, N + 1):
        cu.bevel_factor_end = max(.0001, S((f - 2) / 24)); cu.keyframe_insert('bevel_factor_end', frame=f); root.rotation_euler = (math.radians(-10 * (1 - S(f / 40))), math.radians(26 * (1 - back(f / 44, .4)) + 3 * math.sin(f / 30)), 0); root.keyframe_insert('rotation_euler', frame=f)
        for i, o in enumerate(T): u = back((f - 8 - i * 4) / 18, .8); o.location.y = -.62 - .5 * (1 - u); o.scale = (max(.001, S((f - 8 - i * 4) / 9)),) * 3; o.keyframe_insert('location', frame=f); o.keyframe_insert('scale', frame=f)
    area((-4, 5, 8), (0, 0, 0), 5, 260, (1, .9, .8)); kamera([(0, (0, 0, 16), (0, .1, 0), None), (1, (0, 0, 15), (0, .1, 0), None)], 50, 48, S, .3)

pr = r.image_settings; pr.file_format = 'PNG'; pr.color_mode = 'RGBA' if SHOT == 'G' else 'RGB'; pr.compression = 15
if arg('still'):
    for f in arg('still').split(','): sc.frame_set(int(f)); r.filepath = f'{OUT}/still{int(f):04d}.png'; bpy.ops.render.render(write_still=True)
else:
    if arg('range'): sc.frame_start, sc.frame_end = map(int, arg('range').split('-'))
    r.use_overwrite = '--neu' in av; r.filepath = f'{OUT}/f'; bpy.ops.render.render(animation=True)
print('FERTIG', SHOT)
