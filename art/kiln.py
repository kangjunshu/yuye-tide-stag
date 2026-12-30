"""blender -b -t 4 -P art/kiln.py"""
import bpy as b,math as m,random,os
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(12)
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def material(name,c,rough=.68,metal=0):
 mat=b.data.materials.new(name);mat.diffuse_color=(*c,1);mat.roughness=rough;mat.metallic=metal;return mat
wood=material('Walnut',(.18,.074,.03));edge=material('Turned bronze',(.62,.31,.098),.31,.7)
ash=material('Ash',(.048,.029,.023))
clay=[material('Kiln brick '+str(i),(.09+i*.038,.042+i*.016,.023+i*.01)) for i in range(5)]
def mesh(name,v,f,mat,smooth=False):
 data=b.data.meshes.new(name)
 data.from_pydata([(x,-z,y) for x,y,z in v],[],f);data.update()
 ob=b.data.objects.new(name,data);b.context.collection.objects.link(ob);data.materials.append(mat)
 for p in data.polygons:p.use_smooth=smooth
 if not smooth:
  bevel=ob.modifiers.new('Soft brick edge','BEVEL');bevel.width=.024;bevel.segments=2
 return ob
def turn(profile,mat):
 n=112
 v=[(r*m.cos(i*6.283185/n),h,r*m.sin(i*6.283185/n)) for r,h in profile for i in range(n)]
 f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(profile)-1) for i in range(n)]
 mesh('Wheel',v,f,mat,True)
turn([(0,.0),(1.45,0),(1.49,-.014),(1.50,-.05),(1.50,-.162),(1.48,-.195),(1.41,-.204),(1.40,-.213),(1.395,-.25),(1.35,-.269),(1.11,-.27),(1.09,-.32),(.96,-.364),(.955,-.42),(.68,-.48),(.61,-.57),(.60,-1.9)],wood)
for r in [.38,.59,.86,1.14,1.30,1.40]:
 turn([(r-.005,.001),(r,.003),(r+.005,.001)],edge)
for r,y in [(1.502,-.106),(1.395,-.221),(.96,-.382)]:
 turn([(r,y),(r+.003,y-.014),(r,y-.027)],edge)
def brick(a,z,d,mat):
 v=[(x,y,t) for t in [z,z+d] for x,y in a]
 mesh('Hearth',v,[(0,3,2,1),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],mat)
def block(x,y,w,h,z,d,mat):
 brick([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],z,d,mat)
block(-6,-2,12,9,-2.9,.15,ash)
block(-6,-1,12,.63,-3,5,ash)
for j in range(12):
 for i in range(-4,4):
  block(i*.89-.43*(j%2),j*.34-.35,.875,.328,-2.75,.135,random.choice(clay[:3]))
for s in [-1,1]:
 for j in range(5):block(1.66 if s==1 else -2.27,j*.366-.35,.61,.36,-2.6,3.9,random.choice(clay))
for i in range(21):
 a=i*m.pi/21+.002;c=(i+1)*m.pi/21-.002
 brick([(r*m.cos(t),1.48+r*m.sin(t)) for r,t in [(1.66,a),(2.27,a),(2.27,c),(1.66,c)]],-2.61,3.9+random.random()*.04,random.choice(clay))
b.ops.wm.save_as_mainfile(filepath=root+'/art/kiln.blend',compress=True)
for name in ['Wheel','Hearth']:
 b.ops.object.select_all(action='DESELECT')
 for o in b.context.scene.objects:o.select_set(o.name.startswith(name))
 b.ops.object.convert(target='MESH') if False else None
 b.context.view_layer.objects.active=b.context.selected_objects[0]
 b.ops.object.convert(target='MESH');b.ops.object.join()
 b.ops.export_scene.gltf(filepath=root+'/public/'+name+'.glb',use_selection=True,export_format='GLB',export_apply=True)
