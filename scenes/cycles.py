"""Run inside Blender. All pictures are separate orthographic observations."""
import sys, time, json, argparse, hashlib, math
from pathlib import Path
import bpy, numpy as np
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from probe import enable


def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()


def mesh_grid(h):
    n=len(h); y,x=np.mgrid[:n,:n]
    verts=np.stack(((x+.5)/n-.5,.5-(y+.5)/n,h),-1).astype('f')
    ix=np.arange(n*n,dtype=np.int32).reshape(n,n)[:-1,:-1].ravel()
    quads=np.stack([ix,ix+n,ix+n+1,ix+1],1)
    m=bpy.data.meshes.new('Relief'); m.vertices.add(n*n)
    m.vertices.foreach_set('co',verts.ravel()); m.loops.add(quads.size)
    m.loops.foreach_set('vertex_index',quads.ravel()); m.polygons.add(len(ix))
    m.polygons.foreach_set('loop_start',np.arange(len(ix),dtype=np.int32)*4)
    m.polygons.foreach_set('use_smooth',np.ones(len(ix),dtype=bool)); m.update(calc_edges=True)
    obj=bpy.data.objects.new('G',m); s.collection.objects.link(obj)
    return obj


def surface(rep,arr=None):
    m=bpy.data.materials.new(rep); m.use_nodes=True
    tree=m.node_tree; nodes=tree.nodes; nodes.clear(); link=tree.links.new
    out=nodes.new('ShaderNodeOutputMaterial'); out.location=(400,0)
    d=nodes.new('ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value=(1,1,1,1)
    link(d.outputs[0],out.inputs[0])
    if arr is None: return m
    n=len(arr); tex=nodes.new('ShaderNodeTexImage'); tex.location=(-630,0)
    im=bpy.data.images.new(rep,n,n,float_buffer=True); im.colorspace_settings.name='Non-Color'
    rgba=np.ones((n,n,4),'f'); rgba[...,:3]=arr[::-1]
    im.pixels.foreach_set(rgba.ravel()); im.update(); im.pack(); tex.image=im; tex.extension='EXTEND'
    if rep=='N':
        normal=nodes.new('ShaderNodeNormalMap'); normal.location=(-275,0)
        link(tex.outputs[0],normal.inputs['Color']); link(normal.outputs[0],d.inputs['Normal'])
    else: link(tex.outputs[0],d.inputs['Color'])
    return m


def frame(key,direction):
    base=folder/key; base.parent.mkdir(exist_ok=True,parents=True)
    files=[base.with_suffix(ext) for ext in ('.exr','.png','.npy')]
    old=record['frames'].get(key)
    if old and all(p.exists() and sha(p)==digest for p,digest in zip(files,old['sha256'])):
        return np.load(files[2])
    sun.rotation_euler=(-Vector(direction)).to_track_quat('-Z','Y').to_euler()
    t=time.perf_counter(); tmp=folder/'writing.exr'; s.render.filepath=str(tmp.resolve())
    s.render.image_settings.file_format='OPEN_EXR'; s.render.image_settings.color_depth='32'
    if bpy.ops.render.render(write_still=True)!={'FINISHED'}: raise RuntimeError(key)
    im=bpy.data.images.load(str(tmp.resolve()),check_existing=False)
    values=np.empty(n*n*4,'f'); im.pixels.foreach_get(values)
    a=values.reshape(n,n,4)[::-1,:,0].copy(); bpy.data.images.remove(im)
    if not np.isfinite(a).all(): raise ValueError(key)
    tmp.replace(files[0]); np.save(folder/'writing.npy',a); (folder/'writing.npy').replace(files[2])
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_depth='8'
    png=folder/'writing.png'; bpy.data.images['Render Result'].save_render(str(png.resolve()),scene=s); png.replace(files[1])
    record['frames'][key]=dict(seconds=time.perf_counter()-t,sha256=[sha(p) for p in files])
    save(); return a


def save():
    temp=folder/'manifest.tmp'; temp.write_text(json.dumps(record,indent=2)); temp.replace(folder/'manifest.json')


def camera(position=(0,0,2),scale=1):
    cam.location=position; cam.rotation_euler=(0,0,0) if position[:2]==(0,0) else (-Vector(position)).to_track_quat('-Z','Y').to_euler(); cam.data.ortho_scale=scale


parser=argparse.ArgumentParser(); parser.add_argument('--job'); parser.add_argument('--preview',action='store_true')
parser.add_argument('--device',default='CPU'); parser.add_argument('--out')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:]); job=json.loads(Path(args.job).read_text())
hero=job['name']=='hero'; preview=args.preview
n=256 if preview or not hero else 1024
for item in job['jobs']:
    folder=Path(args.out or ('renders/preview' if preview else 'renders/'+job['name']))
    if not hero: folder/=item['origin']
    folder.mkdir(exist_ok=True,parents=True)
    data=np.load(item['source'],allow_pickle=False); h=data['h']
    if hashlib.sha256(h.tobytes()).hexdigest()!=item['sha256']: raise ValueError('height changed')
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; enable(args.device)
    s.world=bpy.data.worlds.new('Black'); s.world.color=(0,0,0)
    s.render.resolution_x=s.render.resolution_y=n; s.render.resolution_percentage=100
    s.cycles.samples=8 if preview else 32; s.cycles.use_adaptive_sampling=False
    s.cycles.max_bounces=0; s.cycles.use_denoising=False; s.cycles.seed=42
    s.cycles.pixel_filter_type='BOX'; s.render.use_persistent_data=True
    s.view_settings.view_transform='Standard'; s.view_settings.exposure=0; s.render.dither_intensity=0
    bpy.ops.object.camera_add(); cam=bpy.context.object; cam.data.type='ORTHO'; camera(); s.camera=cam
    bpy.ops.object.light_add(type='SUN',location=(0,0,2)); sun=bpy.context.object; sun.data.angle=0; sun.data.energy=math.pi*.9
    bpy.ops.mesh.primitive_plane_add(size=1); plane=bpy.context.object; plane.name='Flat'
    plane.data.materials.append(surface('white'))
    grid=mesh_grid(h); grid.data.materials.append(surface('G')); grid.hide_render=True
    config=dict(origin=item['origin'],device=args.device,n=n,samples=s.cycles.samples,build=bpy.app.build_hash.decode(),job=sha(Path(args.job)),arrays=sha(Path(item['source'])),code=sha(Path(__file__)))
    previous=folder/'manifest.json'
    record=json.loads(previous.read_text()) if previous.exists() else dict(config=config,frames={})
    if config!=record['config']: raise ValueError('new output directory required')
    lights=job['lights']; k=round(n*.05); roi=np.s_[k:-k,k:-k]
    white=float(frame('white',lights[32])[roi].mean()); record['white']=white
    if not .88<white<.92: raise RuntimeError(white)
    lamps=[32,0,8] if preview else ([32,*range(32)] if hero else [32,0,4,8,12,16,20,24,28])
    refs={}
    for rep in ('GNB' if hero else 'GN'):
        grid.hide_render=rep!='G'; plane.hide_render=rep=='G'
        if rep!='G':
            plane.data.materials[0]=surface(rep,data['normal'] if rep=='N' else data['bake'][...,None])
            if rep=='N': normalmat=plane.data.materials[0]
        for i in lamps:
            a=frame(f'{rep}/{i:02}',lights[i])
            if i==32: refs[rep]=a[roi]/white
    record['mae']={rep:float(np.abs(a-refs['G']).mean()) for rep,a in refs.items()}
    if hero:
        grid.hide_render=False; plane.hide_render=True; plane.hide_viewport=True
        plane.data.materials.append(normalmat); camera((.55,-1.85,.8),1.31)
        frame('side',lights[22]); camera(); sun.rotation_euler=(0,0,0)
        if not preview and not Path('scenes/hero.blend').exists():
            bpy.ops.wm.save_as_mainfile(filepath=str(Path('scenes/hero.blend').resolve()),compress=True)
    save(); print('CHECK',folder,record['mae'])
