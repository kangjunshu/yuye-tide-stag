"""Celadon. Run from root with blender -b -t 4 -P art/sculpt.py"""
import bpy as b, math as m, os
from mathutils import Vector as V
b.ops.wm.read_factory_settings(use_empty=True)
def sculpt(name,profiles,span=32,kind='body'):
 # coordinates y, z, width, depth in the Three rig
 vs=[];fs=[];uv=[];rows=len(profiles)
 for i,(y,z,w,d) in enumerate(profiles):
  dy,dz=[profiles[min(rows-1,i+1)][j]-profiles[max(i-1,0)][j] for j in [0,1]]
  a=m.atan2(dy,dz)
  for j in range(span):
   u=2*m.pi*j/span;s=m.sin(u);c=m.cos(u)
   x=w*s;Y=y+d*c*m.cos(a);Z=z-d*c*m.sin(a)
   if kind=='body':
    # arch of sternum, sweep of shoulder and musculature over the haunch
    x*=1+.053*m.cos(3*u+.48*i)*m.exp(-((i-9)/3)**2)+.035*m.sin(i*.8)
    Z+=.032*m.exp(-((i-11)/3)**2)*m.exp(-x*x/.013)
   if kind=='mask':
    x*=1-.12*m.exp(-((Z-.22)/.114)**2-((Y-.26)/.082)**2)
    Y+=.025*m.exp(-((Z-.32)/.13)**2)*max(c,0)
   vs.append((x,-Z,Y))
   if i:
    k=(i-1)*span+j;l=(i-1)*span+(j+1)%span
    fs.append([k,k+span,l+span,l])
    uv.extend([(j/span,(i-1)/(rows-1)),(j/span,i/(rows-1)),((j+1)/span,i/(rows-1)),((j+1)/span,(i-1)/(rows-1))])
 fs.extend([list(range(span)),list(reversed(range((rows-1)*span,rows*span)))])
 mesh=b.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
 layer=mesh.uv_layers.new()
 for j,t in enumerate(uv):layer.data[j].uv=t
 obj=b.data.objects.new(name,mesh);b.context.collection.objects.link(obj)
 b.context.view_layer.objects.active=obj
 obj.select_set(True)
 b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_all(action='SELECT');b.ops.mesh.normals_make_consistent(inside=False);b.ops.object.mode_set(mode='OBJECT')
 for f in mesh.polygons:f.use_smooth=True
 sub=obj.modifiers.new('Porcelain surface','SUBSURF');sub.levels=1;sub.render_levels=2
 obj.select_set(False)
sculpt('Porcelain',[(.63,-1.30,.045,.05),(.63,-1.27,.246,.248),(.63,-1.155,.399,.397),(.65,-.92,.532,.49),(.65,-.73,.555,.526),(.68,-.49,.506,.494),(.70,-.26,.476,.489),(.72,-.05,.507,.519),(.77,.16,.552,.562),(.87,.32,.547,.546),(1.08,.395,.449,.418),(1.28,.378,.366,.354),(1.47,.33,.285,.283),(1.69,.306,.245,.251),(1.96,.29,.215,.221),(2.155,.27,.207,.222),(2.29,.237,.193,.172),(2.359,.23,.153,.146)],40)
sculpt('Mask',[(.218,-.213,.069,.055),(.22,-.18,.172,.187),(.212,-.097,.258,.274),(.215,.042,.299,.293),(.224,.163,.282,.255),(.205,.252,.245,.218),(.184,.352,.177,.172),(.159,.45,.144,.136),(.139,.543,.133,.112),(.135,.593,.12,.104),(.132,.648,.096,.084),(.136,.674,.063,.05)],32,'mask')
for front in [True,False]:
 sign=1 if front else -1
 sculpt('Shoulder' if front else 'Haunch',[(.112,0,.148,.155),(.025,0,.19,.215),(-.11,-.026*sign,.17,.18),(-.25,-.032*sign,.111,.132),(-.36,0,.081,.089),(-.421,.004,.083,.081),(-.466,0,.056,.052)],18,'leg')
sculpt('Shank',[(.04,0,.055,.055),(0,0,.079,.085),(-.062,-.008,.069,.071),(-.221,-.022,.046,.047),(-.36,-.013,.054,.05),(-.415,.003,.05,.054),(-.45,.006,.044,.043)],16,'leg')
sculpt('Hoof',[(-.418,.01,.044,.05),(-.445,.021,.061,.069),(-.487,.035,.072,.094),(-.499,.035,.071,.097),(-.5,.035,.06,.079)],16,'leg')
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.save_as_mainfile(filepath=root+'/art/celadon.blend',compress=True)
b.ops.export_scene.gltf(filepath=root+'/public/celadon.glb',export_format='GLB',export_apply=True,export_materials='NONE')
