"""Build the three bay study gallery. +X east, -Y into the gallery, Z up. Metres."""
import base64
from array import array
import json
import math
from pathlib import Path
import random
import bpy
import bmesh
from mathutils import Vector, Matrix

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
rng = random.Random(1204)
pi = math.pi
materials = {}
for key, rgb in dict(wood='753323', dark='352326', gold='c79854', tile='36414b',
                     stone='899597', grout='323e46', ash='687782', plaster='ddd5b8',
                     bronze='487067', paper='ffb656', jade='a3ad88').items():
    m = materials[key] = bpy.data.materials.new(key)
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color = tuple((v / 255)**2.2 for v in bytes.fromhex(rgb)) + (1,)
    bs.inputs['Base Color'].default_value = m.diffuse_color
    bs.inputs['Roughness'].default_value = .36 if key in ('bronze','gold','wood') else .72
    if key in ('bronze','gold'):
        bs.inputs['Metallic'].default_value = .53
    if key == 'paper':
        bs.inputs['Emission Color'].default_value = m.diffuse_color
        bs.inputs['Emission Strength'].default_value = 3.5


def collection(name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def add(name, data, at=(0,0,0)):
    obj = bpy.data.objects.new(name, data)
    layer.objects.link(obj)
    obj.location = at
    return obj


# Construct editable components in local coordinates. Keep similar components together.
def start(name, origin=(0,0,0)):
    global meshes, label, pivot
    label, meshes, pivot = name, {}, Vector(origin)


def finish(bevel=0):
    for key, bm in meshes.items():
        data = bpy.data.meshes.new(label + '_' + key)
        bm.to_mesh(data)
        bm.free()
        data.materials.append(materials[key])
        obj = add(data.name, data, pivot)
        if bevel:
            mod = obj.modifiers.new('Edge radius', 'BEVEL')
            mod.width, mod.segments, mod.limit_method = bevel, 1, 'ANGLE'
            mod.harden_normals = True


def solid(key, pos, size, angle=0, axis='Z', sides=0, taper=1):
    if key not in meshes:
        meshes[key] = bmesh.new()
    bm = meshes[key]
    mat = Matrix.Translation(Vector(pos) - pivot) @ Matrix.Rotation(angle,4,axis) @ Matrix.Diagonal((*size,1))
    if sides:
        bmesh.ops.create_cone(bm,segments=sides,cap_ends=True,radius1=1,radius2=taper,depth=1,matrix=mat)
    else:
        bmesh.ops.create_cube(bm,size=1,matrix=mat)


def ring(key, pos, axis, radius, tube, n=64):
    if key not in meshes: meshes[key] = bmesh.new()
    bm = meshes[key]
    rows = []
    for i in range(n):
        a = 2*pi*i/n
        row = []
        for j in range(8):
            b = 2*pi*j/8
            r = radius+tube*math.cos(b)
            v = (r*math.cos(a),r*math.sin(a),tube*math.sin(b))
            row.append(bm.verts.new(Vector(pos)-pivot+Vector((v[2],v[0],v[1]) if axis=='X' else v)))
        rows.append(row)
    for i in range(n):
        for j in range(8):
            bm.faces.new((rows[i-1][j-1],rows[i][j-1],rows[i][j],rows[i-1][j]))


def post(x,y):
    start('Column',(x,y,0))
    for z,r,h,k in [(.09,.225,.18,'ash'),(.2,.189,.06,'stone'),(.259,.145,.07,'dark'),
                    (1.84,.127,3.13,'wood'),(.32,.137,.021,'gold'),(2.77,.136,.035,'gold'),(3.02,.16,.13,'dark')]:
        solid(k,(x,y,z),(r,r,h),sides=16,taper=.88 if h>3 else 1)
    for z,w in [(3.11,.39),(3.26,.62),(3.39,.82)]:
        solid('wood',(x,y,z),(w,.23,.13))
        solid('dark',(x,y,z+.063),(.25,w,.067))
    finish(.006)


def lamp(x,y):
    start('Pendant',(x,y,2.42))
    solid('gold',(x,y,3),(.009,.009,.8),sides=8)
    solid('paper',(x,y,2.42),(.159,.159,.39),sides=8)
    for i in range(8):
        a = i*pi/4
        solid('dark',(x+.158*math.cos(a),y+.158*math.sin(a),2.42),(.013,.013,.42))
    for sign in (-1,1):
        for d,r,h,k in [(.194,.176,.045,'dark'),(.22,.15,.017,'gold'),(.244,.11,.038,'wood')]:
            solid(k,(x,y,2.42+sign*d),(r,r,h),sides=8)
    solid('gold',(x,y,2.108),(.025,.025,.112),sides=8)
    solid('wood',(x,y,1.94),(.035,.035,.23),sides=12,taper=.53)
    finish()


def railing(s,y):
    x = 2.27*s
    start('Openwork',(x,y,.3))
    for z,w,h,k in [(.1,.22,.2,'ash'),(.24,.17,.074,'stone'),(.58,.17,.07,'stone'),(.66,.24,.098,'ash'),(.72,.22,.035,'stone')]:
        solid(k,(x,y,z),(w,3.82,h))
    for i in range(7):
        u = y+(i-3)*.587
        solid('ash',(x,u,.41),(.137,.142,.3))
        for a in (-1,1):
            for b in (-1,1):
                solid('stone',(x,u+.087*a,.41+.118*b),(.129,.097,.097),pi/4,'X')
    finish(.005)


def screen(s,y):
    x = s*2.26
    start('MoonScreen',(x,y,1.53))
    solid('plaster',(x,y,1.61),(.126,2.47,3.22))
    for u in (-1.24,1.24):
        solid('wood',(x,y+u,1.58),(.2,.132,3.16))
    for h in (.32,2.8):
        solid('dark',(x-.074*s,y,h),(.09,2.49,.12))
    for u in (-1,1):
        for i in range(6):
            t = y+u*(1.37+i*.092)
            solid('dark',(x,t,1.76),(.068,.028,2.18))
        for h in (.93,1.13,2.02,2.49,2.64):
            solid('wood',(x,y+1.61*u,h),(.071,.61,.036))
    finish(.006)
    start('Halo',(x,y,1.56))
    for r,t,k in [(1.04,.038,'wood'),(.989,.009,'gold'),(.951,.016,'bronze')]:
        ring(k,(s*2.18,y,1.56),'X',r,t,96)
    for i in range(32):
        a = pi*i/16
        solid('gold',(s*2.155,y+.9*math.cos(a),1.56+.9*math.sin(a)),(.016,.045,.045),a+pi/4,'X')
    finish()
    x = s*1.91
    start('OfferingTable',(x,y,0))
    for a in (-1,1):
        for b in (-1,1):
            solid('wood',(x+.19*a,y+.74*b,.403),(.092,.101,.806))
            solid('bronze',(x+.19*a,y+.74*b,.077),(.105,.115,.095))
        solid('dark',(x+.19*a,y,.2),(.054,1.5,.065))
        solid('wood',(x+.19*a,y,.68),(.083,1.55,.118))
        solid('dark',(x,y+.74*a,.26),(.45,.055,.075))
    for z,w,d,h,k in [(.77,1.95,.55,.073,'wood'),(.814,1.98,.59,.019,'gold'),(.848,2.04,.61,.059,'dark'),(.905,1.11,.35,.059,'bronze')]:
        solid(k,(x,y,z),(d,w,h))
    finish(.008)
    start('Medallion',(x,y,1.56))
    solid('bronze',(x,y,1.56),(.656,.656,.101),pi/2,'Y',96)
    for r,t,k in [(.639,.022,'gold'),(.603,.016,'dark'),(.582,.01,'gold')]:
        ring(k,(s*1.855,y,1.56),'X',r,t,96)
    finish()


layer = collection('01 | Foundation')
start('Jetty')
solid('grout',(0,-13.52,-.29),(4.86,12.04,.43))
for s in (-1,1):
    solid('ash',(s*2.34,-13.52,-.13),(.275,12,.245))
    for i in range(4):
        solid('ash',(s*2.14,-7.52-4*i,-.63),(.45,.45,1.24))
finish()
for i in range(4):
    y = -7.52-4*i
    layer = collection(f'0{i+2} | Span {i+1}')
    for s in (-1,1):
        post(2.27*s,y)
    start('Tie beam',(0,y,3.22))
    solid('wood',(0,y,3.26),(5.53,.215,.264))
    solid('dark',(0,y,3.13),(4.62,.222,.052))
    for s in (-1,1):
        solid('wood',(s*1.83,y,2.89),(1.11,.116,.101),-s*.54,'Y')
        solid('gold',(s*2.26,y+.127,3.24),(.115,.025,.115),pi/4,'Y')
    finish(.006)
    start('Frieze',(0,y,2.947))
    for j in range(-5,6):
        x = j*.346
        for a in (-1,1):
            solid('wood',(x+a*.153,y,3.008),(.024,.058,.173))
            solid('wood',(x+a*.112,y,2.93),(.105,.058,.024))
            solid('wood',(x+a*.071,y,2.884),(.024,.058,.116))
        solid('wood',(x,y,2.839),(.153,.058,.024))
        solid('bronze',(x,y,3.05),(.076,.049,.076),pi/4,'Y')
    finish()
    if i == 3:
        start('End bench')
        for h in (.17,.58): solid('ash',(0,y,h),(4.5,.32,.142))
        for j in range(-9,10): solid('stone',(j*.221,y,.37),(.09,.15,.33))
        finish(.008)
        break
    y -= 2
    for s in (-1,1):
        railing(s,y)
        lamp(s*1.71,y+1.59)
    start('Paving',(0,y,0))
    for j in range(8):
        for k in range(8):
            solid(rng.choice(['stone','ash','ash']),((j-3.5)*.552,y+(k-3.5)*.5,-.046),(.548,.496,.092))
    finish(.004)
    start('Rafter',(0,y,3.5))
    for j in range(-2,3):
        solid('wood',(j*1.124,y,3.904-.222*abs(j)),(.158,4,.156))
    for s in (-1,1):
        for j in range(16):
            solid('dark',(s*1.432,y+(j-7.5)*.25,3.753),(2.97,.077,.113),s*.207,'Y')
        solid('tile',(s*1.43,y,3.84),(2.95,4,.081),s*.207,'Y')
        for j in range(24):
            solid('tile',(s*1.46,y+(j-11.5)/6,3.906),(.083,.083,3.04),s*(pi/2+.207),'Y',8)
    finish()
    side = (-1)**i
    screen(side,y)
    anchor = add('Lotus'+str(i),None,(side*1.847,y,1.56))
    anchor.empty_display_size = .16
    anchor.rotation_euler = (pi/2,0,-side*pi/2)

layer = collection('06 | Blender study only')
work = json.loads((root/'demo/court/assets.js').read_text().split('=',1)[1].rstrip(';\r\n'))['works'][1]
height = array('H',base64.b64decode(work['height']))
for i in range(3):
    anchor = bpy.data.objects['Lotus'+str(i)]
    verts, faces = [], []
    n = 161
    for v in range(n):
        for u in range(n):
            x,z = (u/160-.5)*1.24,(v/160-.5)*1.24
            d = height[round((1-v/160)*511)*512+round(u/160*511)]/65535*1.24*work['depth']
            verts.append((x,z,d if i==2 else 0))
            j = len(verts)-1
            if u and v and math.hypot(x,z)<.58: faces.append((j-n-1,j-n,j,j-1))
    me = bpy.data.meshes.new('Study')
    me.from_pydata(verts,[],faces)
    me.materials.append(materials['jade'])
    obj = add(['Print','Normal','Relief'][i],me)
    obj.parent = anchor
    for poly in me.polygons: poly.use_smooth=True
    if i<2:
        # Packed textures allow a separate Cycles inspection of the same three representations.
        mat = materials['jade'].copy()
        me.materials[0] = mat
        uv = me.uv_layers.new()
        for loop in me.loops:
            idx = loop.vertex_index
            uv.data[loop.index].uv = (idx%161/160,idx//161/160)
        tree = mat.node_tree
        img = tree.nodes.new('ShaderNodeTexImage')
        path = root/'.tools/gallery-normal.png'
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(base64.b64decode(work['normal'].split(',')[1]))
        img.image = bpy.data.images.load(str(path),check_existing=True)
        img.image.colorspace_settings.name = 'Non-Color'
        img.image.pack()
        img.location = (-720,220)
        shader = tree.nodes['Principled BSDF']
        node = tree.nodes.new('ShaderNodeNormalMap' if i else 'ShaderNodeSeparateXYZ')
        node.location = (-412,220)
        tree.links.new(img.outputs[0],node.inputs['Color' if i else 0])
        tree.links.new(node.outputs[0 if i else 2],shader.inputs['Normal' if i else 'Base Color'])

for i in range(3):
    for s in (-1,1):
        data = bpy.data.lights.new('Lantern','POINT')
        data.energy, data.color, data.shadow_soft_size = 68, (1,.44,.16), .33
        add('Lamp',data,(s*1.48,-8.1-4*i,2.32))
cam = add('Gallery view',bpy.data.cameras.new('Visitor'),(.34,-6.5,1.56))
cam.data.lens=22
cam.rotation_euler = (Vector((0,-13,1.47))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
scene.world=bpy.data.worlds.new('Evening')
scene.world.color=(.09,.155,.27)
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.render.resolution_x,scene.render.resolution_y=1440,900
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D': area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/gallery.blend'),compress=True)
