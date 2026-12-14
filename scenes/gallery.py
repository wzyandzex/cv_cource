"""Build the three bay study gallery. +X east, -Y into the gallery, Z up. Metres."""
import base64
from array import array
import json
import math
from pathlib import Path
import random
import bpy
import bmesh
from mathutils import noise as terrain
from mathutils import Vector, Matrix

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
rng = random.Random(1204)
pi = math.pi
materials = {}
for key, rgb in dict(wood='753323', dark='352326', gold='c79854', tile='36414b',
                     stone='849295', grout='323e46', ash='76848b', plaster='ddd5b8',
                     bronze='487067', paper='ffb656', jade='a3ad88').items():
    m = materials[key] = bpy.data.materials.new(key)
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color = tuple((v / 255)**2.2 for v in bytes.fromhex(rgb)) + (1,)
    bs.inputs['Base Color'].default_value = m.diffuse_color
    bs.inputs['Roughness'].default_value = .36 if key in ('bronze','gold','wood') else .72
    if key in ('bronze','gold'):
        bs.inputs['Metallic'].default_value = .53
    if key in ('ash','stone','plaster','wood','tile','dark','bronze'):
        nodes = m.node_tree.nodes
        link = m.node_tree.links.new
        coord = nodes.new('ShaderNodeTexCoord')
        scale = nodes.new('ShaderNodeVectorMath')
        noise = nodes.new('ShaderNodeTexNoise')
        ramp = nodes.new('ShaderNodeValToRGB')
        bump = nodes.new('ShaderNodeBump')
        coord.location, scale.location, noise.location = (-1100,0),(-900,0),(-690,0)
        ramp.location, bump.location = (-416,300),(-412,-70)
        scale.operation = 'MULTIPLY'
        scale.inputs[1].default_value = (6,6,.4) if key in ('wood','dark') else (1,1,1)
        noise.inputs['Scale'].default_value = 12 if key!='plaster' else 58
        noise.inputs['Detail'].default_value = 5
        for elem,k in zip(ramp.color_ramp.elements,(.52,1.19)):
            elem.color = tuple(k*v for v in m.diffuse_color[:3])+(1,)
        bump.inputs['Strength'].default_value = .26
        bump.inputs['Distance'].default_value = .003
        link(coord.outputs['Object'],scale.inputs[0])
        link(scale.outputs[0],noise.inputs[0])
        link(noise.outputs[0],ramp.inputs[0])
        link(ramp.outputs[0],bs.inputs['Base Color'])
        link(noise.outputs[0],bump.inputs['Height'])
        link(bump.outputs[0],bs.inputs['Normal'])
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
    finish(.006)
    # Return rails and an open double diamond between flanking grilles.
    for u in (-1,1):
        mid = y+1.6*u
        start('Lattice',(x,mid,1.8))
        for sign in (-1,1):
            solid('wood',(x,mid+sign*.286,1.84),(.078,.046,2.22))
        for h in (.77,1.4,2.22,2.91):
            solid('wood',(x,mid,h),(.083,.57,.048))
        for h in (.86,1.31,2.31,2.82):
            solid('dark',(x,mid,h),(.052,.55,.022))
        for j in range(-2,3):
            for h,span in [(1.085,.58),(2.56,.64)]:
                solid('dark',(x,mid+.095*j,h),(.036,.019,span))
        for sign in (-1,1):
            solid('dark',(x,mid+sign*.192,1.81),(.048,.023,.78))
            for k in (-1,1):
                for r in (.19,.12):
                    solid('wood',(x,mid+sign*r/2,1.81+k*r/2),(.052,r*math.sqrt(2),.024),-sign*k*pi/4,'X')
                solid('wood',(x,mid+sign*.04,1.81+k*.267),(.044,.022,.227))
        finish()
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
assets = json.loads((root/'demo/court/assets.js').read_text().split('=',1)[1].rstrip(';\r\n'))
work = assets['works'][1]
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
        img.location = (-1100,220)
        shader = tree.nodes['Principled BSDF']
        link = tree.links.new
        if i:
            normal = tree.nodes.new('ShaderNodeNormalMap')
            normal.location = (-412,220)
            link(img.outputs[0],normal.inputs['Color'])
            link(normal.outputs[0],shader.inputs['Normal'])
        else:
            # Flatten the reference illumination into the albedo of the print.
            decode = tree.nodes.new('ShaderNodeVectorMath')
            decode.operation = 'MULTIPLY_ADD'
            decode.inputs[1].default_value = (2,2,2)
            decode.inputs[2].default_value = (-1,-1,-1)
            dot = tree.nodes.new('ShaderNodeVectorMath')
            dot.operation = 'DOT_PRODUCT'
            dot.inputs[1].default_value = assets['lights'][7]
            ramp = tree.nodes.new('ShaderNodeValToRGB')
            ramp.color_ramp.elements[0].color = (.056,.09,.077,1)
            ramp.color_ramp.elements[1].color = (.78,.69,.48,1)
            decode.location,dot.location,ramp.location = (-830,220),(-615,220),(-390,220)
            link(img.outputs[0],decode.inputs[0])
            link(decode.outputs[0],dot.inputs[0])
            link(dot.outputs['Value'],ramp.inputs[0])
            link(ramp.outputs[0],shader.inputs['Base Color'])

for i in range(3):
    for s in (-1,1):
        data = bpy.data.lights.new('Lantern','POINT')
        data.energy, data.color, data.shadow_soft_size = 68, (1,.44,.16), .33
        add('Lamp',data,(s*1.48,-8.1-4*i,2.32))
# Water and layered stone islets provide context for the Blender camera.
water = materials['Water'] = bpy.data.materials.new('Water')
water.use_nodes = True
bs = water.node_tree.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value = (.009,.048,.067,1)
bs.inputs['Metallic'].default_value = .65
bs.inputs['Roughness'].default_value = .19
noise = water.node_tree.nodes.new('ShaderNodeTexNoise')
coord = water.node_tree.nodes.new('ShaderNodeTexCoord')
bump = water.node_tree.nodes.new('ShaderNodeBump')
coord.location,noise.location,bump.location = (-920,0),(-710,0),(-405,0)
noise.inputs['Scale'].default_value=2.6
bump.inputs['Distance'].default_value=.025
link=water.node_tree.links.new
link(coord.outputs['Object'],noise.inputs[0])
link(noise.outputs[0],bump.inputs['Height'])
link(bump.outputs[0],bs.inputs['Normal'])
start('Water')
solid('Water',(0,-12,-.41),(260,260,.06))
finish()
# Three continuous folded slopes, with a saddle framed by the last bay.
for j, tint in enumerate([(.013,.04,.06),(.033,.084,.131),(.065,.136,.232)]):
    start('Ridge')
    key = 'Distance '+str(j+1)
    mat = materials[key] = bpy.data.materials.new(key)
    mat.use_nodes=True
    shader = mat.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (*tint,1)
    shader.inputs['Emission Color'].default_value = (*tint,1)
    shader.inputs['Emission Strength'].default_value = .74
    bm = meshes[key] = bmesh.new()
    rows = []
    count = 720
    for i in range(count):
        a = 2*pi*i/count-pi
        ux,uy = math.sin(a),math.cos(a)
        def noise(f, z):
            return terrain.noise(Vector((ux*f,uy*f,z+12*j)),noise_basis='PERLIN_ORIGINAL')
        saddle = 1-(.92-.24*j)*math.exp(-((a-.05)/.26)**2)
        peak = .85+sum(w*noise(f,1) for w,f in [(1,6),(.55,15),(.27,35),(.13,86),(.07,175)])
        height = .22+saddle*(1.8+4.35*j)*max(.12,peak)
        radius = 24+17*j+3.4*noise(5,3)
        row = []
        for k in range(14):
            t = k/13
            r = radius+(t-1)*(6+2*j)+1.3*noise(33,t)+.34*noise(96,3*t)
            h = -.65+(height+.65)*t**1.32+.22*noise(49,5*t)
            row.append(bm.verts.new((r*ux,-12-r*uy,h)))
        rows.append(row)
    for i in range(count):
        for k in range(1,14):
            bm.faces.new((rows[i-1][k-1],rows[i][k-1],rows[i][k],rows[i-1][k])).smooth=True
    finish()
cam = add('Gallery view',bpy.data.cameras.new('Visitor'),(.34,-6.5,1.56))
cam.data.lens=22
cam.rotation_euler = (Vector((0,-13,1.47))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
scene.world=bpy.data.worlds.new('Evening')
scene.world.color=(.085,.163,.32)
moon = bpy.data.lights.new('Moon rim','SUN')
moon.color,moon.energy,moon.angle=(.43,.68,1),1.25,.17
add('Moon rim',moon).rotation_euler=(.68,.98,.34)
scene.render.film_transparent=False
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.render.resolution_x,scene.render.resolution_y=1440,900
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D': area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/gallery.blend'),compress=True)
