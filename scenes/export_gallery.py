"""Export the architecture and gameplay anchors only, from an edited gallery.blend."""
from pathlib import Path
import bpy

root = Path(__file__).resolve().parents[1]
assert Path(bpy.data.filepath).name == 'gallery.blend'
for i in range(3):
    assert bpy.data.objects['Lotus'+str(i)].type == 'EMPTY'
bpy.ops.object.select_all(action='DESELECT')
for collection in bpy.context.scene.collection.children:
    if collection.name.startswith('06 |'): continue
    for obj in collection.all_objects:
        obj.select_set(True)
# Keep detailed procedural Cycles shaders in the source. The browser assigns materials by name.
active = [mat for mat in bpy.data.materials if mat.use_nodes]
try:
    for mat in active:
        mat.use_nodes=False
    bpy.ops.export_scene.gltf(filepath=str(root/'assets/gallery.glb'),use_selection=True,
                              export_apply=True,export_format='GLB',export_texcoords=False,
                              export_tangents=False,export_animations=False)
finally:
    for mat in active:
        mat.use_nodes=True
