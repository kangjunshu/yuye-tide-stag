"""Run blender -b -t 4 -P art/jade.py. Profiles written in viewer coordinates."""
import bpy as b,math as m, os
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def oval(path,n=24):
 v=[];f=[]
 for i,(x,y,z,d,w) in enumerate(path):
  p=path[max(0,i-1)];q=path[min(len(path)-1,i+1)]
  a=m.atan2(q[1]-p[1],q[0]-p[0])
  for j in range(n):
   t=j*2*m.pi/n;h=d*m.cos(t)
   v.append((x-h*m.sin(a),-z-w*m.sin(t),y+h*m.cos(a)))
   k=i*n+j;l=i*n+(j+1)%n
   if i:f.append((k-n,l-n,l,k))
 f.extend([list(reversed(range(n))),list(range(len(v)-n,len(v)))])
 mesh=b.data.meshes.new("Profile");mesh.from_pydata(v,[],f);mesh.update()
 o=b.data.objects.new('Porcelain',mesh);b.context.collection.objects.link(o);o.select_set(True);b.context.view_layer.objects.active=o
 mod=o.modifiers.new('Form','SUBSURF');mod.levels=2;b.ops.object.modifier_apply(modifier=mod.name)
oval([(1.22,1.36,0,.05,.04),(1.18,1.39,0,.3,.23),(.93,1.42,0,.5,.39),(.62,1.4,0,.49,.407),(.34,1.39,0,.42,.35),(.02,1.37,0,.47,.36),(-.33,1.36,0,.536,.409),(-.65,1.37,0,.55,.424),(-.84,1.44,0,.494,.38),(-.94,1.59,0,.37,.33),(-1,1.82,0,.32,.27),(-1.07,2.07,0,.25,.216),(-1.156,2.3,0,.182,.168),(-1.18,2.55,0,.18,.16),(-1.2,2.64,0,.11,.12)])
oval([(-.973,2.555,0,.052,.048),(-1.012,2.58,0,.187,.169),(-1.14,2.6,0,.252,.22),(-1.30,2.592,0,.25,.234),(-1.435,2.573,0,.199,.186),(-1.55,2.54,0,.135,.13),(-1.708,2.532,0,.096,.113),(-1.791,2.55,0,.079,.085),(-1.824,2.55,0,.03,.032)])
oval([(1,1.58,0,.085,.07),(1.22,1.64,0,.136,.114),(1.34,1.78,0,.075,.062),(1.38,1.91,0,.018,.02)])
for s in [-1,1]:
 z=s*.217
 k=.24 if s==-1 else 0
 oval([(.76,1.74,z*.7,.12,.09),(.835,1.46,z,.316,.19),(.81,1.21,z,.282,.172),(.68,1.03,z,.198,.139),(.78,.89,z,.145,.113),(1.022+k,.649,z,.076,.067),(1.04+k,.61,z,.089,.079),(1.007+k,.517,z,.058,.052),(.922+k,.227,z,.042,.043),(.924+k,.166,z,.068,.054),(.848+k,.044,z,.078,.059),(.82+k,.009,z,.076,.056)])
 top=[(-.724,1.74,z*.77,.11,.105),(-.754,1.443,z,.22,.187),(-.77,1.146,z,.156,.137),(-.749,.938,z,.099,.089)]
 oval(top+([(-.754,.646,z,.062,.058),(-.746,.571,z,.081,.071),(-.746,.508,z,.057,.053),(-.794,.204,z,.044,.04),(-.79,.164,z,.058,.053),(-.858,.061,z,.074,.062),(-.89,.006,z,.074,.058)] if s==1 else [(-1,.75,z,.096,.078),(-1.295,.64,z,.092,.082),(-1.319,.574,z,.066,.064),(-1.16,.268,z,.046,.046),(-1.16,.19,z,.064,.051),(-1.198,.096,z,.068,.057)]))
b.ops.object.join();o=b.context.object;o.name='Jade'
o.data.remesh_voxel_size=.016;b.ops.object.voxel_remesh()
for name,typ,opts in [('Slip','SMOOTH',dict(factor=.76,iterations=11)),('Mesh','DECIMATE',dict(ratio=28000/len(o.data.polygons)/2))]:
 mod=o.modifiers.new(name,typ)
 for key,value in opts.items():setattr(mod,key,value)
 b.ops.object.modifier_apply(modifier=name)
for v in o.data.vertices:
 x,z,y=v.co
 if y<.072 and (x>0 or z<0):v.co.z=max(.005,y)
 if 2.4<y<2.77:v.co.y*=1-.107*m.exp(-((x+1.396)/.085)**2-((y-2.60)/.052)**2)
for f in o.data.polygons:f.use_smooth=True
b.ops.export_scene.gltf(filepath=root+'/public/jade.glb',export_format='GLB',export_normals=False,export_materials='NONE')
mod=o.modifiers.new('Polish','SUBSURF');mod.levels=2
b.ops.wm.save_as_mainfile(filepath=root+'/art/jade.blend',compress=True)
