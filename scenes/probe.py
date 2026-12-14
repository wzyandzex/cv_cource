"""Run once per Blender process, with a fresh default cube."""
import bpy, json, sys, time, platform
from pathlib import Path


def enable(kind):
    s=bpy.context.scene
    s.render.engine='CYCLES'
    if kind=='CPU':
        s.cycles.device='CPU'
        return [platform.processor()]
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type=kind
    prefs.get_devices()
    for d in prefs.devices:
        d.use=(d.type==kind)
    names=[d.name for d in prefs.devices if d.use]
    if not names: raise RuntimeError('No '+kind+' device')
    s.cycles.device='GPU'
    return names


def probe(kind):
    path=Path('results/env.json')
    env=json.loads(path.read_text()) if path.exists() else dict(blender=bpy.app.binary_path,version=bpy.app.version_string,build=bpy.app.build_hash.decode(),runs=[])
    rec=dict(kind=kind,n=128,samples=8)
    try:
        rec['devices']=enable(kind)
        s=bpy.context.scene
        s.render.resolution_x=s.render.resolution_y=128
        s.render.resolution_percentage=100
        s.cycles.samples=8
        s.cycles.use_denoising=False
        t=time.perf_counter()
        if bpy.ops.render.render()!={'FINISHED'}: raise RuntimeError('render failed')
        rec['seconds']=time.perf_counter()-t
    except Exception as exc:
        rec['error']=str(exc)
    env['runs'].append(rec)
    valid=[r for r in env['runs'] if 'seconds' in r]
    env['selected']=min(valid,key=lambda r:r['seconds'])['kind'] if valid else None
    path.write_text(json.dumps(env,indent=2))
    print(rec)


if __name__=='__main__': probe(sys.argv[-1] if '--' in sys.argv else 'CPU')
