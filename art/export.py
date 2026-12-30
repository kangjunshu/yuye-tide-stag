import bpy as b,sys,os
base=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
mode=sys.argv[-1];b.ops.wm.open_mainfile(filepath=base+'/art/'+mode+'.blend')
b.ops.object.select_all(action='DESELECT')
for o in b.context.scene.objects:
 if o.type=='MESH':o.select_set(True)
b.context.view_layer.objects.active=b.context.selected_objects[0]
if mode!='hart':
 b.ops.object.convert(target='MESH')
 for o in list(b.context.selected_objects):
  if o.name.startswith(('Door','Water')):o.select_set(False)
 b.context.view_layer.objects.active=b.context.selected_objects[0];b.ops.object.join()
b.ops.export_scene.gltf(filepath=base+'/public/'+mode+'.glb',export_materials='EXPORT',export_apply=True)
