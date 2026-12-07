"""Raumplaner – Finish in Blender: 3D-Logo für den Abspann (EEVEE) + Kino-Nachbearbeitung über dem Rohvideo.
Aufruf:
  Blender -b --factory-startup -P finish.py -- --clip roh.mov --out fertig.mov --frames 774 --endcard 21.48 --fonts DIR [--still 100,650]
Kette: Rohvideo + Logo → Bloom → Linse (leichte Farbsäume) → Farbstimmung (ASC-CDL) → Vignette.
"""
import bpy, sys, math, os

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(k, d=None):
    return argv[argv.index('--' + k) + 1] if '--' + k in argv else d
CLIP, OUT = arg('clip'), arg('out')
N = int(arg('frames', '774')); FPS = 30
E0 = round(float(arg('endcard', '21.48')) * FPS) + 1   # Blender zählt ab 1
FONTS = arg('fonts'); STILL = arg('still')

sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
r = sc.render
r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, 100
r.fps = FPS; sc.frame_start, sc.frame_end = 1, N
r.film_transparent = True
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.eevee.taa_render_samples = 48
sc.world = sc.world or bpy.data.worlds.new('W'); sc.world.color = (0, 0, 0)

# ---------- Kamera: 1 Einheit in der Ebene z=0 = 100 Pixel ----------
cam_d = bpy.data.cameras.new('Cam'); cam_d.sensor_fit = 'VERTICAL'; cam_d.sensor_height = 24; cam_d.lens = 25
cam = bpy.data.objects.new('Cam', cam_d); cam.location = (0, 0, 20); sc.collection.objects.link(cam); sc.camera = cam

def ease(obj, path, keys, idx=-1):
    """keys: [(frame, value)], weich ein- und ausschwingend"""
    for f, v in keys:
        if idx >= 0:
            getattr(obj, path)[idx] = v; obj.keyframe_insert(path, index=idx, frame=f)
        else:
            setattr(obj, path, v); obj.keyframe_insert(path, frame=f)

def fcurves_of(id_data):
    ad = id_data.animation_data
    if not ad or not ad.action: return []
    act = ad.action
    if hasattr(act, 'fcurves') and len(getattr(act, 'fcurves', [])): return list(act.fcurves)
    out = []
    for layer in getattr(act, 'layers', []):
        for strip in layer.strips:
            for cb in strip.channelbags: out += list(cb.fcurves)
    return out

def smooth_all(id_data, ease_out=True):
    for fc in fcurves_of(id_data):
        for k in fc.keyframe_points:
            k.interpolation = 'EXPO' if ease_out else 'BEZIER'; k.easing = 'EASE_OUT'

# ---------- Materialien ----------
def mat(name, col, emit, rough=0.2):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    b.inputs['Alpha'].default_value = 0.0
    try: m.surface_render_method = 'DITHERED'
    except Exception: pass
    return m, b
def fade(bsdf, keys):
    for f, v in keys:
        bsdf.inputs['Alpha'].default_value = v; bsdf.inputs['Alpha'].keyframe_insert('default_value', frame=f)

root = bpy.data.objects.new('Logo', None); sc.collection.objects.link(root)
root.location = (0, 1.7, 0); root.scale = (1.32, 1.32, 1.32)

# ---------- Haus-Symbol der App als Linie, die sich selbst zeichnet ----------
S = 0.085
def P(x, y): return ((x - 12) * S, (12 - y) * S + 1.15, 0)
cu = bpy.data.curves.new('Icon', 'CURVE'); cu.dimensions = '3D'
cu.bevel_depth = 0.05; cu.bevel_resolution = 6; cu.use_fill_caps = True
for pts, closed in [([(3, 11), (12, 4), (21, 11), (21, 20), (3, 20)], True), ([(9, 20), (9, 14), (15, 14), (15, 20)], False)]:
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, (x, y) in enumerate(pts): sp.points[i].co = (*P(x, y), 1)
    sp.use_cyclic_u = closed
icon = bpy.data.objects.new('Icon', cu); icon.parent = root; sc.collection.objects.link(icon)
m_icon, b_icon = mat('IconM', (1, 1, 1), 1.2, 0.3); cu.materials.append(m_icon)
ease(cu, 'bevel_factor_end', [(1, 0.0), (E0, 0.0), (E0 + 26, 1.0)])
fade(b_icon, [(1, 0), (E0, 0), (E0 + 5, 1)])

# ---------- Schriftzug „Raum“ + „planer“ ----------
def txt(body, font, size, col, emit):
    t = bpy.data.curves.new(body, 'FONT'); t.body = body; t.size = size; t.extrude = 0.035; t.bevel_depth = 0.006
    t.font = bpy.data.fonts.load(font); t.align_y = 'BOTTOM_BASELINE'
    o = bpy.data.objects.new(body, t); o.parent = root; sc.collection.objects.link(o)
    m, b = mat(body + 'M', col, emit, 0.16); t.materials.append(m)
    return o, b
raum, b_raum = txt('Raum', os.path.join(FONTS, 'SF-680.ttf'), 1.12, (1, 1, 1), 0.75)
plan, b_plan = txt('planer', os.path.join(FONTS, 'SF-400.ttf'), 1.12, (0.62, 0.62, 0.64), 0.55)
bpy.context.view_layer.update()
sc_ = root.scale.x; wr, wp, gap = raum.dimensions.x / sc_, plan.dimensions.x / sc_, 0.02
x0 = -(wr + gap + wp) / 2
for o, x, d in [(raum, x0, 0), (plan, x0 + wr + gap, 4)]:
    ease(o, 'location', [(1, -0.42), (E0 + 8 + d, -0.42), (E0 + 30 + d, -0.62 + 0.2)], idx=1)
    o.location.x = x; o.keyframe_insert('location', index=0, frame=1)
    smooth_all(o)
fade(b_raum, [(1, 0), (E0 + 8, 0), (E0 + 20, 1)])
fade(b_plan, [(1, 0), (E0 + 12, 0), (E0 + 24, 1)])

# Ganze Marke dreht sich aus der Tiefe herein
ease(root, 'rotation_euler', [(1, 0.42), (E0, 0.42), (E0 + 60, 0.0)], idx=1)
ease(root, 'location', [(1, -2.2), (E0, -2.2), (E0 + 60, 0.0)], idx=2)
smooth_all(root)

# Lichtstreifen wandert als Glanz über die Schrift
ld = bpy.data.lights.new('Sweep', 'AREA'); ld.shape = 'RECTANGLE'; ld.size = 0.35; ld.size_y = 9; ld.energy = 900
sweep = bpy.data.objects.new('Sweep', ld); sweep.location = (-7, 0, 4); sweep.rotation_euler = (0, math.radians(-25), math.radians(12))
sc.collection.objects.link(sweep)
ease(sweep, 'location', [(1, -7), (E0 + 22, -7), (E0 + 85, 7)], idx=0)
kd = bpy.data.lights.new('Key', 'AREA'); kd.size = 8; kd.energy = 250
key = bpy.data.objects.new('Key', kd); key.location = (0, 3, 9); sc.collection.objects.link(key)

# ---------- Nachbearbeitung ----------
tree = bpy.data.node_groups.new('Finish', 'CompositorNodeTree'); sc.compositing_node_group = tree
tree.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
nd = tree.nodes; ln = tree.links.new
def setm(sock, *vals):
    for v in vals:
        try: sock.default_value = v; return
        except Exception: pass
    print('Menü-Wert nicht gesetzt:', sock.name, vals)

rl = nd.new('CompositorNodeRLayers')
img = nd.new('CompositorNodeImage')
mov = bpy.data.images.load(CLIP); mov.source = 'FILE' if CLIP.lower().endswith(('.jpg', '.png')) else 'MOVIE'; mov.colorspace_settings.name = 'sRGB'
img.image = mov; img.frame_duration = N; img.frame_start = 1; img.frame_offset = 0; img.use_auto_refresh = True
over = nd.new('CompositorNodeAlphaOver'); ln(img.outputs['Image'], over.inputs['Background']); ln(rl.outputs['Image'], over.inputs['Foreground'])
gl = nd.new('CompositorNodeGlare'); ln(over.outputs['Image'], gl.inputs['Image'])
setm(gl.inputs['Type'], 'Bloom', 'BLOOM'); setm(gl.inputs['Quality'], 'High', 'HIGH')
gl.inputs['Threshold'].default_value = 0.95; gl.inputs['Smoothness'].default_value = 0.4
gl.inputs['Strength'].default_value = 0.24; gl.inputs['Size'].default_value = 0.62; gl.inputs['Saturation'].default_value = 1.0
gl.inputs['Tint'].default_value = (1.0, 0.92, 0.82, 1)
lens = nd.new('CompositorNodeLensdist'); ln(gl.outputs['Image'], lens.inputs['Image'])
lens.inputs['Distortion'].default_value = -0.012; lens.inputs['Dispersion'].default_value = 0.007; lens.inputs['Fit'].default_value = True
cb = nd.new('CompositorNodeColorBalance'); ln(lens.outputs['Image'], cb.inputs['Image'])
setm(cb.inputs['Type'], 'Offset/Power/Slope (ASC-CDL)', 'OFFSET_POWER_SLOPE', 'ASC-CDL')
def cbset(name, rgb):
    for s in cb.inputs:
        if s.name == name and s.type == 'RGBA': s.default_value = (*rgb, 1)
cbset('Offset', (0.0, 0.0, 0.006)); cbset('Power', (1.04, 1.03, 1.0)); cbset('Slope', (1.035, 1.0, 0.955))
for s in cb.inputs:
    if s.name == 'Offset' and s.type == 'VALUE': s.default_value = -0.003
hs = nd.new('CompositorNodeHueSat'); ln(cb.outputs['Image'], hs.inputs['Image']); hs.inputs['Saturation'].default_value = 1.06
el = nd.new('CompositorNodeEllipseMask'); el.inputs['Size'].default_value = (1.05, 0.95); el.inputs['Position'].default_value = (0.5, 0.5)
bl = nd.new('CompositorNodeBlur'); ln(el.outputs['Mask'], bl.inputs['Image']); bl.inputs['Size'].default_value = (300, 300)
mx = nd.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
fac = [s for s in mx.inputs if s.name == 'Factor' and s.type == 'VALUE'][0]; fac.default_value = 0.42
A = [s for s in mx.inputs if s.name == 'A' and s.type == 'RGBA'][0]; B = [s for s in mx.inputs if s.name == 'B' and s.type == 'RGBA'][0]
ln(hs.outputs['Image'], A); ln(bl.outputs['Image'], B)
outn = nd.new('NodeGroupOutput'); ln([s for s in mx.outputs if s.type == 'RGBA'][0], outn.inputs[0])
DBG = arg('debug')
if DBG == 'logo': ln(rl.outputs['Image'], outn.inputs[0])
if DBG == 'nofx': ln(over.outputs['Image'], outn.inputs[0])
if DBG == 'glare': ln(gl.outputs['Image'], outn.inputs[0])
if DBG == 'lens': ln(lens.outputs['Image'], outn.inputs[0])
if DBG == 'cb': ln(hs.outputs['Image'], outn.inputs[0])
if DBG == 'cb':
    for s_ in cb.inputs: print('CB', s_.name, s_.type, getattr(s_, 'default_value', None) if s_.type != 'RGBA' else tuple(s_.default_value))

if STILL:
    r.image_settings.file_format = 'PNG'
    for f in [int(x) for x in STILL.split(',')]:
        sc.frame_set(f); r.filepath = f'{OUT}-{f:04d}.png'; bpy.ops.render.render(write_still=True)
else:
    # Bildfolge (PNG) – robust; mix-short.sh baut daraus das Video
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 15
    os.makedirs(OUT, exist_ok=True); r.filepath = os.path.join(OUT, 'f')
    if arg('range'): sc.frame_start, sc.frame_end = [int(v) for v in arg('range').split('-')]
    bpy.ops.render.render(animation=True)
print('FERTIG')
