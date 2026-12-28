"""HOOK v4 — built to the Consistency Engine spec (Balloon-Head v1, 3D-A palette).

usage:  python scene4.py <outdir> <f0> <f1> <samples> <scale>
"""
import bpy, math, sys, os, random
from mathutils import Vector

outdir = sys.argv[1] if len(sys.argv) > 1 else 'frames4'
f0 = int(sys.argv[2]) if len(sys.argv) > 2 else 1
f1 = int(sys.argv[3]) if len(sys.argv) > 3 else 300
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 2
SCALE = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
os.makedirs(outdir, exist_ok=True)
random.seed(1931)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
COL = bpy.context.collection

# ------------------------------------------------ palette (3D-A, Consistency Engine p.91)
def srgb(hexstr):
    h = hexstr.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i+2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)

PAL = {
    'rock':  srgb('#d9652f'),
    'sand':  srgb('#e9bb85'),
    'sky':   srgb('#2f4bb5'),
    'shade': srgb('#3a3d85'),
    'teal':  srgb('#2e8f96'),
    'brass': srgb('#d9a13b'),
    'ink':   srgb('#1a1420'),
}
U = 1.75 / 100.0          # one character unit in metres (total height 1.75 m)

# ------------------------------------------------ materials
def pm(name, col, rough=0.85, nscale=0, var=0.10, bump=0.08, spec=0.15):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; p = t.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*col, 1)
    p.inputs['Roughness'].default_value = rough
    if 'Specular IOR Level' in p.inputs:
        p.inputs['Specular IOR Level'].default_value = spec
    if nscale:
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = nscale
        n.inputs['Detail'].default_value = 6.0
        r = t.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].color = (col[0]*0.88, col[1]*0.88, col[2]*0.88, 1)
        r.color_ramp.elements[1].color = (min(1,col[0]*1.10), min(1,col[1]*1.10), min(1,col[2]*1.10), 1)
        t.links.new(n.outputs['Fac'], r.inputs['Fac'])
        t.links.new(r.outputs['Color'], p.inputs['Base Color'])
        if bump:
            b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump
            t.links.new(n.outputs['Fac'], b.inputs['Height'])
            t.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m

M_ROCK  = pm('rock',  PAL['rock'],  .92, 4.0, .18, .35)
M_SAND  = pm('sand',  PAL['sand'],  .95, 9.0, .12, .18)
M_TEAL  = pm('teal',  PAL['teal'],  .70, 12.0, .10, .12)
M_ARM   = pm('teal_arm', tuple(c * 0.80 for c in PAL['teal']), .68, 14.0, .10, .12)
M_TEALD = pm('teal_d', tuple(c * 0.72 for c in PAL['teal']), .68, 14.0, .10, .12)
M_BRASS = pm('brass', PAL['brass'], .55, 18.0, .10, .10, .35)
M_SKIN  = pm('skin',  (0.74, 0.58, 0.46), .56, 0, 0, 0, .10)
M_DARK  = pm('dark',  (0.105, 0.085, 0.125), .70, 0, 0, 0, .10)
M_SHADE = pm('shade', PAL['shade'], .90, 0, 0, 0, .10)

# ------------------------------------------------ world: one sun sky (blue) + warm horizon
w = bpy.data.worlds.new('W'); S.world = w; w.use_nodes = True
t = w.node_tree; t.nodes.clear()
tc = t.nodes.new('ShaderNodeTexCoord')
sep = t.nodes.new('ShaderNodeSeparateXYZ')
mr = t.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value = -0.05
mr.inputs['From Max'].default_value = 0.55
ram = t.nodes.new('ShaderNodeValToRGB')
ram.color_ramp.elements[0].color = (*PAL['brass'], 1)
ram.color_ramp.elements[1].color = (*PAL['sky'], 1)
e = ram.color_ramp.elements.new(0.45); e.color = (*PAL['rock'], 1)
bg = t.nodes.new('ShaderNodeBackground')
bg.inputs['Strength'].default_value = 0.35      # spec: world 0.35
wo = t.nodes.new('ShaderNodeOutputWorld')
t.links.new(tc.outputs['Generated'], sep.inputs[0])
t.links.new(sep.outputs['Z'], mr.inputs['Value'])
t.links.new(mr.outputs['Result'], ram.inputs['Fac'])
t.links.new(ram.outputs['Color'], bg.inputs['Color'])
t.links.new(bg.outputs[0], wo.inputs[0])

# ------------------------------------------------ ground + canyon set
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
gnd = bpy.context.object; gnd.data.materials.append(M_SAND)

def bevel(o, width=0.02, seg=2):
    md = o.modifiers.new('b', 'BEVEL'); md.width = width; md.segments = seg
    md.limit_method = 'ANGLE'; md.angle_limit = math.radians(40)
    return o

# canyon buttes (foreground left, mid right, far ridge)
def butte(x, y, w, h, d, mat, jitter=0.25):
    bpy.ops.mesh.primitive_cone_add(vertices=9, radius1=1.0, radius2=0.66, depth=1.0,
                                    location=(x, y, h / 2))
    o = bpy.context.object
    o.scale = (w * 1.25, d * 1.25, h)
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = 1; m.render_levels = 1
    for v in o.data.vertices:
        v.co.x *= 1 + random.uniform(-jitter, jitter) * 0.16
        v.co.y *= 1 + random.uniform(-jitter, jitter) * 0.16
    o.data.materials.append(mat); bevel(o, 0.05, 2)
    for pp in o.data.polygons: pp.use_smooth = True
    return o

butte(-9.5, 9.0, 1.5, 4.6, 1.4, M_ROCK)
butte(-13.0, 6.2, 2.1, 3.1, 1.8, M_ROCK)
butte(11.0, 15.0, 1.9, 4.3, 1.7, M_ROCK)
butte(19.5, 14.0, 1.9, 2.2, 1.7, M_ROCK)
butte(-3.0, 26.5, 6.5, 2.3, 3.0, M_SHADE)
butte(7.5, 31.0, 8.0, 3.4, 3.4, M_SHADE)
butte(-16.0, 32.0, 9.0, 3.0, 3.0, M_SHADE)

# scatter: stones
for i in range(150):
    x = random.uniform(-16, 16); y = random.uniform(-6, 16)
    if abs(y) < 1.6: continue
    s = random.uniform(0.06, 0.42)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=(x, y, s*0.5))
    o = bpy.context.object
    o.scale = (1, random.uniform(0.7, 1.25), random.uniform(0.45, 0.8))
    o.rotation_euler = (random.uniform(0, 3), random.uniform(0, 3), random.uniform(0, 3))
    o.data.materials.append(M_ROCK); bevel(o, 0.02)

# dry brush tufts
gv, gf = [], []
for c in range(1500):
    cx = random.uniform(-18, 18); cy = random.uniform(-7, 16)
    if abs(cy) < 1.7: continue
    for k in range(random.randint(3, 6)):
        x = cx + random.uniform(-0.13, 0.13); y = cy + random.uniform(-0.13, 0.13)
        h = random.uniform(0.10, 0.34); wd = random.uniform(0.008, 0.016)
        lean = random.uniform(-0.5, 0.5); la = random.uniform(0, 6.28)
        b = len(gv)
        gv += [(x - wd*math.cos(la), y - wd*math.sin(la), 0),
               (x + wd*math.cos(la), y + wd*math.sin(la), 0),
               (x + math.cos(la)*lean*h, y + math.sin(la)*lean*h, h)]
        gf.append((b, b + 1, b + 2))
gme = bpy.data.meshes.new('brush'); gme.from_pydata(gv, [], gf); gme.update()
gob = bpy.data.objects.new('brush', gme); COL.objects.link(gob)
gob.data.materials.append(pm('brush', srgb('#b08a4e'), .95, 60, .25, .1))
gob.visible_shadow = False

# telegraph poles (scale reference in the mid ground)
for x in (-11, -4, 3, 10):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.085, depth=5.4, location=(x, 12, 2.7), vertices=6)
    p = bpy.context.object; p.data.materials.append(M_DARK); bevel(p, 0.02)

# ------------------------------------------------ the inflatable tank (inflated rubber look)
tp = []
def tbox(size, loc, mat, rot=(0, 0, 0), bev=0.14, sub=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = Vector(size); o.data.materials.append(mat)
    md = o.modifiers.new('b', 'BEVEL'); md.width = bev; md.segments = 3
    sd = o.modifiers.new('s', 'SUBSURF'); sd.levels = sub; sd.render_levels = sub
    tp.append(o); return o

def tcyl(r, d, loc, rot, mat, v=18):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=loc, rotation=rot, vertices=v)
    o = bpy.context.object; o.data.materials.append(mat)
    md = o.modifiers.new('b', 'BEVEL'); md.width = min(0.07, r*0.4); md.segments = 2
    tp.append(o); return o

M_RUB  = pm('rubber', srgb('#7c8455'), .72, 22, .12, .28)
M_RUBD = pm('rubber_d', srgb('#5d6540'), .66, 26, .12, .24)

tbox((2.20, 4.00, 0.85), (0, 0.10, 1.05), M_RUB)                       # hull
tbox((2.05, 1.10, 0.55), (0, -1.80, 0.92), M_RUB, rot=(math.radians(-22), 0, 0), bev=0.16)   # glacis
tbox((1.35, 1.65, 0.55), (0, -0.30, 1.72), M_RUB, bev=0.15)            # turret
bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(0, -0.32, 1.86), segments=22, ring_count=12)
dome = bpy.context.object; dome.scale = (0.66, 0.80, 0.44); dome.data.materials.append(M_RUB)
tp.append(dome)
tbox((1.05, 0.85, 0.16), (0.02, -0.75, 2.02), M_RUBD, bev=0.06, sub=1)  # hatch
tcyl(0.105, 2.70, (0, -1.85, 1.74), (math.radians(90), 0, 0), M_RUB, 12)  # barrel
tcyl(0.145, 0.34, (0, -3.14, 1.74), (math.radians(90), 0, 0), M_RUBD, 12) # muzzle brake
for yy in (-1.35, 0.0, 1.35):                                            # road wheels
    for sx in (-1, 1):
        w = tcyl(0.34, 0.20, (sx * 1.02, yy, 0.60), (0, math.radians(90), 0), M_RUBD, 14)
bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(0, 0.10, 0.66), segments=22, ring_count=12)
belly = bpy.context.object; belly.scale = (1.14, 2.02, 0.46); belly.data.materials.append(M_RUB)
tp.append(belly)
for yy in (-1.75, -0.55, 0.65, 1.85):
    tbox((2.26, 0.06, 0.92), (0, yy, 1.05), M_RUBD, bev=0.02, sub=1)

bpy.ops.object.select_all(action='DESELECT')
for o in tp: o.select_set(True)
bpy.context.view_layer.objects.active = tp[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
tank = bpy.context.object; tank.name = 'tank'
for p in tank.data.polygons: p.use_smooth = True
bevel(tank, 0.05)

# teal ID band on the hull (palette accent)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -1.12, 1.72))
band = bpy.context.object; band.scale = (1.30, 0.06, 0.46)
band.data.materials.append(M_TEAL); band.parent = tank; band.matrix_parent_inverse = tank.matrix_world.inverted()

# ------------------------------------------------ Balloon-Head character (spec v1)
def pk(child, parent):
    bpy.context.view_layer.update()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    return child

def make_hero(name, coat_mat, root_loc=(0, 0, 0)):
    """all measurements in units of total height = 100 u"""
    parts = {}
    root = bpy.data.objects.new(name, None); COL.objects.link(root); root.location = root_loc
    mitten = pm(name + '_mitt', srgb('#b5713a'), .70)
    boot = pm(name + '_boot', srgb('#4a3a33'), .85)

    def sphere(r_u, z_u, mat, scale=(1, 1, 1), seg=24, ring=16, x_u=0.0, y_u=0.0, smooth=True):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r_u * U, location=(x_u * U, y_u * U, z_u * U),
                                             segments=seg, ring_count=ring)
        o = bpy.context.object; o.scale = scale; o.data.materials.append(mat)
        if smooth:
            for p in o.data.polygons: p.use_smooth = True
        return o

    # torso: 22 u top -> 27 u hem, 33 u tall  (26 -> 59 u)
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=13.5 * U, radius2=11.0 * U, depth=33 * U,
                                    location=(0, 0, 42.5 * U))
    torso = bpy.context.object; torso.name = name + '_torso'
    torso.scale = (1.0, 0.80, 1.0); torso.data.materials.append(coat_mat)
    bevel(torso, 0.012, 3)
    pk(torso, root); parts['torso'] = torso

    # head: circle Ø 36 u, centred at 82 u  (never an egg)
    head = sphere(18, 82, M_SKIN, (1, 0.96, 1), 32, 22)
    head.name = name + '_head'
    pk(head, root); parts['head'] = head

    # eyes: two dots r 2.1 u, ±6 u, at 80 u
    for sx in (-1, 1):
        pk(sphere(2.1, 80, M_DARK, (1, 0.55, 1), 14, 10, x_u=sx * 6.0, y_u=-16.6), head)
    # brow: one stroke 11 u wide, 3 u above the eyes
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -16.2 * U, 84.6 * U))
    brow = bpy.context.object; brow.scale = (10 * U, 1.6 * U, 1.15 * U)
    bevel(brow, 0.004, 2); brow.data.materials.append(M_DARK); pk(brow, head)
    # mouth: one curve 12 u wide at 73.5 u
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -15.0 * U, 73.2 * U))
    mouth = bpy.context.object; mouth.scale = (9.0 * U, 1.6 * U, 1.1 * U)
    bevel(mouth, 0.004, 2); mouth.data.materials.append(M_DARK); pk(mouth, head)
    nose = sphere(2.6, 76.5, M_SKIN, (1, 0.8, 0.85), 14, 10, y_u=-17.6)
    nose.scale = (1.0, 0.75, 0.85); pk(nose, head)

    # headwear: band 6 u + dome 17 u + brim 1.25 Ø
    bpy.ops.mesh.primitive_uv_sphere_add(radius=17 * U, location=(0, 0, 97 * U), segments=24, ring_count=14)
    hat = bpy.context.object; hat.scale = (1.02, 1.04, 0.74); hat.data.materials.append(coat_mat)
    for p in hat.data.polygons: p.use_smooth = True
    bevel(hat, 0.01, 2); pk(hat, head)
    bpy.ops.mesh.primitive_cylinder_add(radius=21.5 * U, depth=2.4 * U, location=(0, 0, 89.4 * U), vertices=26)
    brim = bpy.context.object; brim.data.materials.append(coat_mat)
    bevel(brim, 0.008, 2); pk(brim, head)

    # arms: 4.6 u stroke, 22 u long, mitten r 4.4 u  (shoulders at 54 u)
    TILT = math.radians(7.0)
    for sx, key in ((-1, 'armL'), (1, 'armR')):
        sh = Vector((sx * 14.6 * U, -2.2 * U, 55.0 * U))
        bpy.ops.mesh.primitive_cylinder_add(radius=2.3 * U, depth=22 * U,
                                            location=(sh.x, sh.y, sh.z - 11 * U), vertices=10)
        arm = bpy.context.object; arm.name = name + '_' + key
        arm.data.materials.append(M_ARM)
        bpy.context.scene.cursor.location = sh
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        arm.rotation_euler = (0, sx * TILT, 0)
        pk(arm, root); parts[key] = arm
        cap = sphere(4.3, 0, M_ARM, (1, 1, 1), 16, 12)
        cap.location = (sh.x - sx * 1.6 * U, sh.y, sh.z - 1.2 * U); pk(cap, arm)
        hand = sphere(4.7, 0, mitten, (1.0, 0.9, 1.05), 16, 12)
        hand.location = (sh.x + sx * 19.0 * U * math.sin(TILT),
                         sh.y - 0.6 * U,
                         sh.z - 19.0 * U * math.cos(TILT))
        pk(hand, arm)
        parts[key + '_hand'] = hand

    # legs: 5.5 u stroke, 26 u long, foot 14 x 8 u blob
    for sx, key in ((-1, 'legL'), (1, 'legR')):
        hip = Vector((sx * 5.6 * U, 0, 26 * U))
        bpy.ops.mesh.primitive_cylinder_add(radius=2.75 * U, depth=26 * U,
                                            location=(hip.x, hip.y, hip.z - 13 * U), vertices=10)
        leg = bpy.context.object; leg.name = name + '_' + key
        leg.data.materials.append(M_DARK)
        bpy.context.scene.cursor.location = hip
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        pk(leg, root); parts[key] = leg
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(hip.x, -2.0 * U, 1.6 * U), segments=14, ring_count=10)
        foot = bpy.context.object; foot.scale = (7 * U, 4 * U, 2.4 * U)
        for p in foot.data.polygons: p.use_smooth = True
        foot.data.materials.append(boot); pk(foot, leg)

    parts['root'] = root
    return parts

hero = make_hero('hero', M_TEAL)

# ------------------------------------------------ three-source light rig (p. 23)
ALPHA = math.radians(24.0)           # sun elevation -> shadow L = h / tan(24°) = 2.25 h
bpy.ops.object.light_add(type='SUN', location=(-6, 8, 4))   # key: 40-60° to one side, back-right
key = bpy.context.object
key.data.energy = 4.0                # spec: strength 4.0
key.data.color = (1.0, 0.78, 0.60)   # ~3600 K
key.data.angle = math.radians(3.0)   # spec: 3-4°
key.rotation_euler = (math.radians(90) - ALPHA, 0, math.radians(38))

bpy.ops.object.light_add(type='SUN', location=(6, 10, 3))   # rim: 140-175° from camera, 1.3x
rim = bpy.context.object
rim.data.energy = 5.2                # spec: rim 1.3 x key
rim.data.color = (1.0, 0.70, 0.52)   # ~3000 K
rim.data.angle = math.radians(4.0)
rim.rotation_euler = (math.radians(90) - math.radians(16), 0, math.radians(-142))

bpy.ops.object.light_add(type='AREA', location=(-7, -9, 5))  # fill: 7500 K, 0.30x, no shadow
fill = bpy.context.object
fill.data.energy = 1.2 * 4.0 * 60
fill.data.size = 14
fill.data.color = (0.62, 0.74, 1.0)
fill.data.use_shadow = False
fill.rotation_euler = (Vector((0, 0, 1.2)) - fill.location).to_track_quat('-Z', 'Y').to_euler()

# ------------------------------------------------ camera: 28 mm, push-in 2.3 %/s
bpy.ops.object.camera_add(location=(2.55, -1.55, 0.86))
cam = bpy.context.object; S.camera = cam
cam.data.lens = 28
cam.data.sensor_width = 36
cam.data.sensor_fit = 'AUTO'
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 4.0

def look_at(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()

S.render.fps = 30
SPEED = 0.42
SMOOTH = lambda u: u * u * (3 - 2 * u)

for f in range(1, 301):
    tt = (f - 1) / 30.0
    u = (f - 1) / 299.0
    ee = SMOOTH(u)

    # hero walks toward frame-right (+X)
    hero['root'].location = (SPEED * tt - 0.60, 0, 0)
    hero['root'].rotation_euler = (0, 0, math.radians(-8))
    hero['root'].keyframe_insert('location', frame=f)
    hero['root'].keyframe_insert('rotation_euler', frame=f)

    s_ = math.sin(tt * 2 * math.pi * 1.1)
    hero['legL'].rotation_euler = (math.radians(26) * s_, 0, 0)
    hero['legR'].rotation_euler = (-math.radians(26) * s_, 0, 0)
    hero['armL'].rotation_euler = (-math.radians(18) * s_, 0, math.radians(4))
    hero['armR'].rotation_euler = (math.radians(14) * s_, 0, math.radians(-4))
    for k in ('legL', 'legR', 'armL', 'armR'):
        hero[k].keyframe_insert('rotation_euler', frame=f)

    # tank floats on its tethers, slowly bobbing
    tank.location = (hero['root'].location.x + 2.75, 3.55, 2.85 + 0.10 * math.sin(tt * 1.4))
    tank.rotation_euler = (0.03 * math.sin(tt * 1.2), 0.02 * math.cos(tt * 0.8), math.radians(-68))
    tank.keyframe_insert('location', frame=f)
    tank.keyframe_insert('rotation_euler', frame=f)

    # camera: 28 mm low-angle push-in, 3.00 m -> 2.30 m (2.3 %/s), tracking the hero
    d = 4.35 - 0.85 * ee
    hx = hero['root'].location.x
    cam.location = (hx + 0.25 * (d / 4.35), -d * 0.96, 1.34 + 0.08 * ee)
    look_at(cam, (hx + 0.42, 0.90, 1.80))
    cam.keyframe_insert('location', frame=f)
    cam.keyframe_insert('rotation_euler', frame=f)
    cam.data.dof.focus_distance = d

# tethers: four cables from the tank belly to ground stakes (everything trucks together)
def cable(p1, p2, r=0.013):
    a, b = Vector(p1), Vector(p2)
    mid = (a + b) / 2.0; dv = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=dv.length, location=mid, vertices=6)
    o = bpy.context.object
    o.rotation_euler = dv.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(M_CABLE)
    o.parent = hero['root']; o.matrix_parent_inverse = hero['root'].matrix_world.inverted()
    return o

M_CABLE = pm('cable', srgb('#6b5a44'), .85)
T0 = Vector((2.75, 3.55, 2.80))
ANCH = (((T0.x - 0.60, T0.y - 1.30, 3.00), (1.45, 3.70)),
        ((T0.x + 1.55, T0.y - 0.90, 3.00), (4.75, 3.10)),
        ((T0.x - 0.20, T0.y + 1.55, 3.05), (2.05, 5.10)),
        ((T0.x + 1.95, T0.y + 1.35, 3.05), (4.15, 4.90)))
for belly_pt, (gx, gy) in ANCH:
    cable(belly_pt, (gx, gy, 0.02))
    bpy.ops.mesh.primitive_cylinder_add(radius=0.05, depth=0.34, location=(gx, gy, 0.15), vertices=8)
    st = bpy.context.object; st.data.materials.append(M_DARK)
    st.parent = hero['root']; st.matrix_parent_inverse = hero['root'].matrix_world.inverted()

# tethered leash: hero hand -> tank belly (rigid, follows the hero)
bpy.ops.mesh.primitive_cylinder_add(radius=0.012, depth=1, vertices=6)
rope = bpy.context.object
rope.data.materials.append(pm('rope', srgb('#8d7550'), .9))
rope.parent = hero['root']; rope.matrix_parent_inverse = hero['root'].matrix_world.inverted()
ln = 2.1
rope.scale = (1, 1, ln)
rope.location = (0.95, -0.22, 1.75)
rope.rotation_euler = (math.radians(-16), math.radians(20), 0)

# ------------------------------------------------ render settings (spec p. 91)
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'
S.cycles.samples = SAMPLES
S.cycles.use_denoising = True
S.cycles.denoiser = 'OPENIMAGEDENOISE'
S.cycles.max_bounces = 3
S.cycles.diffuse_bounces = 2
S.cycles.glossy_bounces = 1
S.cycles.transmission_bounces = 0
S.cycles.volume_bounces = 0
S.cycles.use_fast_gi = True
S.cycles.caustics_reflective = False
S.cycles.caustics_refractive = False
S.cycles.use_adaptive_sampling = True
S.cycles.adaptive_threshold = 0.12
S.render.resolution_x = int(1080 * SCALE)
S.render.resolution_y = int(1920 * SCALE)
S.render.resolution_percentage = 100
S.render.image_settings.file_format = 'PNG'
S.render.image_settings.color_mode = 'RGB'
S.render.image_settings.compression = 40
S.render.filepath = os.path.join(outdir, 'h_')
S.render.use_persistent_data = True
S.view_settings.view_transform = 'AgX'
S.view_settings.look = 'AgX - Medium High Contrast'
S.view_settings.exposure = 0.35

if os.environ.get('DBG'):
    S.frame_set(int(os.environ.get('DBG_FRAME', 1)))
    S.render.filepath = '/tmp/dbg4.png'
    bpy.ops.render.render(write_still=True)
    print('DBG done')
    sys.exit(0)

S.frame_start = f0
S.frame_end = f1
bpy.ops.render.render(animation=True)
print('DONE', f0, f1)
