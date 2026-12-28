"""HOOK v2 in Blender — inflatable tank tethered over a golden-hour field.
Headless:  python scene.py <outdir> <f0> <f1> <samples> <scale>
"""
import bpy, math, sys, os, random
from mathutils import Vector

outdir = sys.argv[1] if len(sys.argv) > 1 else 'frames'
f0 = int(sys.argv[2]) if len(sys.argv) > 2 else 1
f1 = int(sys.argv[3]) if len(sys.argv) > 3 else 300
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 10
SCALE = float(sys.argv[5]) if len(sys.argv) > 5 else 0.6
os.makedirs(outdir, exist_ok=True)
random.seed(5)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

# ---------------- world: hand-built golden-hour gradient ----------------
w = bpy.data.worlds.new('W'); S.world = w; w.use_nodes = True
nt = w.node_tree; nt.nodes.clear()
tc = nt.nodes.new('ShaderNodeTexCoord')
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
mr = nt.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value = -0.08
mr.inputs['From Max'].default_value = 0.55
ramp = nt.nodes.new('ShaderNodeValToRGB')
cr = ramp.color_ramp
cr.elements[0].position = 0.0;  cr.elements[0].color = (1.00, 0.46, 0.16, 1)   # horizon fire
cr.elements[1].position = 0.30; cr.elements[1].color = (1.00, 0.62, 0.30, 1)
e2 = cr.elements.new(0.55);     e2.color = (0.46, 0.42, 0.40, 1)               # dust band
e3 = cr.elements.new(0.80);     e3.color = (0.16, 0.24, 0.34, 1)               # upper sky
bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = 1.5
wo = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(tc.outputs['Generated'], sep.inputs[0])
nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
nt.links.new(bg.outputs[0], wo.inputs[0])

# ---------------- materials ----------------
def pmat(name, col, rough=0.6, metal=0.1, nscale=0, var=0.0, bump=0.0):
    mm = bpy.data.materials.new(name); mm.use_nodes = True
    t = mm.node_tree
    p = t.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*col, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if nscale:
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = nscale
        n.inputs['Detail'].default_value = 6.0
        r = t.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].color = (col[0] * (1 - var), col[1] * (1 - var), col[2] * (1 - var), 1)
        r.color_ramp.elements[1].color = (min(1, col[0] * (1 + var)), min(1, col[1] * (1 + var)), min(1, col[2] * (1 + var)), 1)
        t.links.new(n.outputs['Fac'], r.inputs['Fac'])
        t.links.new(r.outputs['Color'], p.inputs['Base Color'])
        if bump:
            bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
            t.links.new(n.outputs['Fac'], bp.inputs['Height'])
            t.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    return mm

OLIVE = pmat('olive', (0.105, 0.125, 0.048), .55, .22, 40, .38, .12)
DARKM = pmat('dark', (0.030, 0.030, 0.026), .65, .35)
RUB = pmat('rubber', (0.052, 0.050, 0.046), .74, .0)
SOIL = pmat('soil', (0.215, 0.165, 0.095), .95, 0, 11, .55, .40)
ROPE = pmat('rope', (0.20, 0.15, 0.085), .88, 0, 90, .4)
STEEL = pmat('steel', (0.19, 0.19, 0.18), .38, .8)

# ---------------- ground ----------------
bpy.ops.mesh.primitive_plane_add(size=900, location=(0, 0, 0))
gnd = bpy.context.object; gnd.data.materials.append(SOIL)

# ---------------- grass ----------------
verts, faces = [], []
for i in range(18000):
    a = random.uniform(0, 6.28318); d = 1.2 + (random.random() ** 0.45) * 30
    x, y = math.cos(a) * d, math.sin(a) * d
    h = random.uniform(0.22, 0.58); wdt = random.uniform(0.016, 0.034)
    lean = random.uniform(-0.4, 0.4); la = random.uniform(0, 6.28)
    tx, ty = math.cos(la) * lean * h, math.sin(la) * lean * h
    px, py = -math.sin(la) * wdt, math.cos(la) * wdt
    b = len(verts)
    verts += [(x - px, y - py, 0.0), (x + px, y + py, 0.0), (x + tx, y + ty, h)]
    faces.append((b, b + 1, b + 2))
gm = bpy.data.meshes.new('grass'); gm.from_pydata(verts, [], faces); gm.update()
gobj = bpy.data.objects.new('grass', gm); bpy.context.collection.objects.link(gobj)
gobj.data.materials.append(pmat('blade', (0.26, 0.25, 0.105), .82, 0, 120, .55))

# ---------------- the inflatable tank ----------------
body = []
def box(size, loc, material, rot=(0, 0, 0), bevel=0.04, puffy=True):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = Vector(size); o.data.materials.append(material)
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = 2
        md.limit_method = 'ANGLE'; md.angle_limit = math.radians(40)
        if puffy:
            sb = o.modifiers.new('sub', 'SUBSURF'); sb.levels = 2; sb.render_levels = 2
    body.append(o); return o

def cyl(r, d, loc, rot, material, v=20):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=loc, rotation=rot, vertices=v)
    o = bpy.context.object; o.data.materials.append(material); body.append(o); return o

def dome(rx, ry, rz, loc, material):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=loc, segments=24, ring_count=12)
    o = bpy.context.object; o.scale = (rx, ry, rz)
    o.data.materials.append(material)
    md = o.modifiers.new('sub', 'SUBSURF'); md.levels = 1; md.render_levels = 1
    body.append(o); return o

# hull:main slab + sloped glacis + rear plate  (hull top ~ z 1.28)
box((2.65, 5.10, 0.88), (0, 0.05, 0.80), OLIVE, bevel=0.08)
box((2.46, 1.55, 0.86), (0, -2.20, 0.88), OLIVE, rot=(math.radians(-30), 0, 0), bevel=0.06)
box((2.30, 2.90, 0.26), (0, 0.55, 1.24), OLIVE, bevel=0.05)              # deck
# turret: cast dome + cheek plates
dome(0.92, 1.05, 0.66, (0, -0.25, 1.22), OLIVE)
box((1.38, 1.75, 0.44), (0, -0.25, 1.10), OLIVE, bevel=0.10)
cyl(0.26, 0.55, (0, -1.20, 1.44), (math.radians(90), 0, 0), OLIVE, 18)  # mantlet
cyl(0.085, 3.30, (0, -2.95, 1.45), (math.radians(90), 0, 0), OLIVE, 16)
cyl(0.105, 0.30, (0, -4.56, 1.45), (math.radians(90), 0, 0), DARKM, 16) # muzzle brake
cyl(0.27, 0.10, (0.34, 0.30, 1.86), (0, 0, 0), OLIVE, 18)               # hatch ring
cyl(0.20, 0.08, (0.34, 0.30, 1.90), (0, 0, 0), DARKM, 18)
cyl(0.035, 1.25, (-0.62, 0.75, 2.05), (0, 0, 0), DARKM, 6)              # aerial
box((0.34, 0.42, 0.16), (0.30, -0.62, 1.82), OLIVE, bevel=0.02)         # sight
# running gear: rubber shoes + rounded ends + sprockets
for sg in (-1, 1):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.46, depth=4.45, location=(sg * 1.12, 0.05, 0.52),
                                        rotation=(math.radians(90), 0, 0), vertices=26)
    tr = bpy.context.object; tr.scale = (0.55, 1.0, 0.92); tr.data.materials.append(RUB)
    mdb = tr.modifiers.new('bev', 'BEVEL'); mdb.width = 0.10; mdb.segments = 2
    body.append(tr)
    for i in range(6):
        cyl(0.16, 0.10, (sg * 1.36, -1.70 + i * 0.68, 0.40), (0, math.radians(90), 0), DARKM, 10)
# inflatable seams around the hull
for yy in (-1.9, -0.6, 0.7, 1.95):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, yy, 0.78))
    sm_ = bpy.context.object; sm_.scale = Vector((2.72, 0.07, 0.92)); sm_.data.materials.append(DARKM)
    md2 = sm_.modifiers.new('bev', 'BEVEL'); md2.width = 0.05; md2.segments = 2
    body.append(sm_)

# stowage + spare track link on the deck
box((0.55, 0.85, 0.30), (-0.68, 1.30, 1.42), OLIVE, bevel=0.04)
cyl(0.14, 0.85, (0.60, 1.50, 1.20), (math.radians(90), 0, 0), STEEL, 10)

bpy.ops.object.select_all(action='DESELECT')
for o in body: o.select_set(True)
bpy.context.view_layer.objects.active = body[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
tank = bpy.context.object; tank.name = 'tank'

# ---------------- tethers ----------------
def strut(p0, p1, r, mat, sag=0.0):
    p0, p1 = Vector(p0), Vector(p1)
    mid = (p0 + p1) / 2
    if sag == 0:
        d = p1 - p0
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, location=mid, vertices=7)
        o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    else:
        cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'
        cu.bevel_depth = r; cu.bevel_resolution = 2
        sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
        m2 = mid - Vector((0, 0, sag))
        pts = [p0, m2, p1]
        for i, (bp, pt) in enumerate(zip(sp.bezier_points, pts)):
            bp.co = pt; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        o = bpy.data.objects.new('tether', cu); bpy.context.collection.objects.link(o)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.convert(target='MESH')
        o = bpy.context.object
    o.data.materials.append(mat); return o

tether_objs = []
for c, s in zip([(1.0, 1.95, -0.05), (-1.0, 1.95, -0.05), (1.0, -1.95, -0.05), (-1.0, -1.95, -0.05)],
                [(2.4, 4.2, 0), (-2.4, 4.2, 0), (2.9, -4.6, 0), (-2.9, -4.6, 0)]):
    tether_objs.append(strut((c[0], c[1], 2.26 + c[2]), (s[0], s[1], 0.05), 0.014, ROPE, sag=0.06))
    strut((s[0], s[1], 0.0), (s[0], s[1], 0.55), 0.05, ROPE)

# ---------------- light ----------------
bpy.ops.object.light_add(type='SUN', location=(-18, 10, 2.6))
sun = bpy.context.object
sun.data.energy = 14.0; sun.data.color = (1.0, 0.58, 0.27); sun.data.angle = math.radians(2.2)
sun.rotation_euler = (Vector((0.4, 0.2, 2.6)) - sun.location).to_track_quat('-Z', 'Y').to_euler()

bpy.ops.object.light_add(type='AREA', location=(6, -12, 1.6))
fill = bpy.context.object
fill.data.energy = 700; fill.data.size = 24; fill.data.color = (1.0, 0.62, 0.36)
fill.rotation_euler = (Vector((0, -3.0, 0.0)) - fill.location).to_track_quat('-Z', 'Y').to_euler()

# ---------------- dust motes ----------------
motem = pmat('mote', (1.0, 0.8, 0.5), .5, 0)
mp = motem.node_tree.nodes['Principled BSDF']
mp.inputs['Emission Color'].default_value = (1, 0.80, 0.52, 1)
mp.inputs['Emission Strength'].default_value = 14
mv, mf = [], []
for i in range(55):
    x = random.uniform(-6, 6); y = random.uniform(-9, 2); z = random.uniform(0.2, 2.6)
    r = random.uniform(0.006, 0.017); b = len(mv)
    for k in range(4):
        a = k * math.pi / 2
        mv.append((x + math.cos(a) * r, y + math.sin(a) * r, z))
    mf.append((b, b + 1, b + 2)); mf.append((b, b + 2, b + 3))
mm2 = bpy.data.meshes.new('motes'); mm2.from_pydata(mv, [], mf); mm2.update()
mo_ = bpy.data.objects.new('motes', mm2); bpy.context.collection.objects.link(mo_)
mo_.data.materials.append(motem)

# ---------------- camera ----------------
bpy.ops.object.camera_add(location=(0.6, -13.5, 1.55))
cam = bpy.context.object; S.camera = cam
cam.data.lens = 30
cam.data.sensor_width = 36

def look_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()

# ---------------- animation ----------------
S.render.fps = 30
random.seed(3)
for f in range(1, 302):
    t = (f - 1) / 30.0
    # tank drifts, gently deflates and rocks
    defl = max(0.0, math.sin(max(0.0, t - 5.2) / 4.8 * math.pi))
    tank.location = (0.34 * math.sin(t * 0.8), 0.14 * math.sin(t * 1.2), 2.34 + 0.17 * math.sin(t * 1.45) - 0.22 * defl)
    tank.rotation_euler = (0.035 * math.sin(t * 1.1) + 0.02 * defl,
                           0.022 * math.cos(t * 0.7),
                           math.radians(62) + 0.08 * math.sin(t * 0.62) + 0.012 * t + 0.05 * defl)
    tank.scale = (1.0, 1.0 + 0.05 * defl, 1.0 - 0.10 * defl)
    tank.keyframe_insert('location', frame=f)
    tank.keyframe_insert('rotation_euler', frame=f)
    tank.keyframe_insert('scale', frame=f)
    # tethers stretch with the tank
    for i, o in enumerate(tether_objs):
        pass
    # camera: slow push-in + rise, tiny handheld drift
    u = (f - 1) / 300.0
    e = u * u * (3 - 2 * u)
    cam.location = (1.35 - 0.55 * e + 0.012 * math.sin(t * 3.1),
                    -6.6 + 0.4 * e + 0.010 * math.cos(t * 2.6),
                    0.62 + 0.62 * e)
    look_at(cam, (-0.1, 0.1, 2.02 + 0.20 * e))
    cam.keyframe_insert('location', frame=f)
    cam.keyframe_insert('rotation_euler', frame=f)

# ---------------- render ----------------
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'
S.cycles.samples = SAMPLES
S.cycles.use_denoising = True
S.cycles.denoiser = 'OPENIMAGEDENOISE'
S.cycles.max_bounces = 3
S.cycles.diffuse_bounces = 2
S.cycles.glossy_bounces = 2
S.cycles.transmission_bounces = 1
S.cycles.volume_bounces = 0
S.cycles.use_fast_gi = True
S.cycles.caustics_reflective = False
S.cycles.caustics_refractive = False
S.cycles.use_adaptive_sampling = True
S.cycles.adaptive_threshold = 0.06
S.render.resolution_x = int(1080 * SCALE)
S.render.resolution_y = int(1920 * SCALE)
S.render.resolution_percentage = 100
S.render.image_settings.file_format = 'PNG'
S.render.image_settings.color_mode = 'RGB'
S.render.image_settings.compression = 30
S.render.filepath = os.path.join(outdir, 'f_')
S.render.use_persistent_data = True
S.view_settings.view_transform = 'AgX'
S.view_settings.look = 'AgX - Punchy'

if os.environ.get('DBG'):
    cam.location = (5.5, -8.5, 4.6); look_at(cam, (0, 0, 1.6))
    cam.data.lens = 55
    S.render.resolution_x = 900; S.render.resolution_y = 600
    S.cycles.samples = 8
    S.render.filepath = '/tmp/dbg.png'
    bpy.ops.render.render(write_still=True)
    print('DBG done'); sys.exit(0)

S.frame_start = f0
S.frame_end = f1
bpy.ops.render.render(animation=True)
print('DONE', f0, f1)
