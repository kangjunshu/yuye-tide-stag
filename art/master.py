"""blender -b -t 6 -P art/master.py -- hart|hall|fire|isles [export]"""
import bpy as b,sys,os,math as m,random
from mathutils import Vector
from math import pi,sin,cos
b.ops.wm.read_factory_settings(use_empty=True)
base=os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
mode=sys.argv[sys.argv.index('--')+1];random.seed(42)
def xyz(x,y,z):return Vector((x,-z,y))
def obj(name,verts,faces,mat,smooth=True):
 me=b.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
 ob=b.data.objects.new(name,me);b.context.collection.objects.link(ob);me.materials.append(mat)
 for f in me.polygons:f.use_smooth=smooth
 return ob
def mat(name,c,r=.44,metal=0):
 a=b.data.materials.new(name);a.use_nodes=True;v=tuple((int(c[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
 a.diffuse_color=v;bs=a.node_tree.nodes.get('Principled BSDF')
 for key,val in [('Base Color',v),('Roughness',r),('Metallic',metal),('Coat Weight',.45 if r<.35 else 0)]:bs.inputs[key].default_value=val
 return a
jade=mat('Jade','a6d1c5',.22);gold=mat('Gold','d5a05e',.29,.85);ink=mat('Ink','2c302b',.23);cream=mat('Ivory','ffe7cf',.24)
wood=mat('Elm','74452d');trim=mat('Rosewood','40261c');brick=mat('Earth','914c31');wall=mat('Lime','dfcfae');tile=mat('Slate','364548');leaf=mat('Pine','386150');rose=mat('Camellia','d87162')
def tube(name,path,ma,n=10):
 v=[];f=[];up=Vector((0,0,1));pts=[xyz(*a[:3]) for a in path]
 for i,(x,y,z,r) in enumerate(path):
  d=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
  if abs(d.dot(up))>.98:up=Vector((1,0,0))
  u=d.cross(up).normalized();up=u.cross(d)
  for j in range(n):
   t=j*2*pi/n;v.append(pts[i]+r*(cos(t)*up+sin(t)*u));a=i*n+j;k=i*n+(j+1)%n
   if i:f.append((a-n,k-n,k,a))
 f+=[list(range(n))[::-1],list(range(len(v)-n,len(v)))]
 return obj(name,v,f,ma)
def stroke(name,pts,ma):
 from mathutils.geometry import interpolate_bezier
 path=[]
 for i in range(len(pts)-1):
  x,y=Vector(pts[i][:3]),Vector(pts[i+1][:3])
  a=x+(y-Vector(pts[max(0,i-1)][:3]))/6;d=y-(Vector(pts[min(i+2,len(pts)-1)][:3])-x)/6
  for j,z in enumerate(interpolate_bezier(x,a,d,y,7)[:-1]):path.append((*z,pts[i][3]+(pts[i+1][3]-pts[i][3])*j/6))
 return tube(name,path+[pts[-1]],ma,12)
def vase(x,y,z,s,ma,profile=None,n=32,name='Vessel'):
 p=profile or [(0,0),(.22,0),(.23,.04),(.23,.09),(.27,.14),(.32,.26),(.35,.41),(.34,.55),(.31,.62),(.24,.68),(.15,.73),(.11,.81),(.1,.97),(.13,1),(.14,1.02),(.13,1.04),(.09,1.04),(.07,1),(.06,.74),(0,.67)]
 v=[xyz(x+s*r*cos(2*pi*j/n),y+s*h,z+s*r*sin(2*pi*j/n)) for r,h in p for j in range(n)]
 f=[(i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n) for i in range(len(p)-1) for j in range(n)]
 return obj(name,v,f,ma)
def beam(a,d,w,h,ma,name='Beam'):
 A=xyz(*a);B=xyz(*d);e=(B-A).normalized();u=e.cross(Vector((0,0,1)) if abs(e.z)<.95 else Vector((1,0,0))).normalized();v=e.cross(u)
 p=[q+u*i*w/2+v*j*h/2 for q in (A,B) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 return obj(name,p,[(0,3,2,1),(4,5,6,7)]+[(j,(j+1)%4,(j+1)%4+4,j+4) for j in range(4)],ma,False)
def hart():
 with b.data.libraries.load(base+'/art/jade.blend') as (fr,to):to.objects=['Jade']
 ob=to.objects[0];b.context.collection.objects.link(ob);ob.modifiers.clear();ob.data.materials.append(jade)
 for v in ob.data.vertices:
  x,z,y=v.co
  if .6<y<2.3:v.co.y*=1+.062*cos(x*8)*m.exp(-((y-1.35)/.37)**2)
  if y>1.81:v.co.x-=.059*sin(min(pi,(y-1.81)*pi/.66))
 for s in [-1,1]:
  v=[];f=[]
  for i in range(17):
   a=i/16;w=sin(pi*a)**.8
   for j in range(20):
    t=2*pi*j/20
    v.append(xyz(-1.12+.48*a-.055*cos(t)*w,2.654+.245*a+.121*cos(t)*w,s*(.13+.28*a+w*(.071*cos(t)**2+.033*sin(t)))))
    k=i*20+j;l=i*20+(j+1)%20
    if i:f.append((k-20,l-20,l,k))
  obj('Ear',v,f,jade)
  stroke('Eyelid',[(-1.436,2.59,.166*s,.002),(-1.388,2.62,.183*s,.012),(-1.338,2.633,.206*s,.01),(-1.288,2.655,.216*s,.001)],ink)
  stroke('Eye',[(-1.407,2.6,.18*s,.004),(-1.374,2.599,.19*s,.029),(-1.34,2.612,.204*s,.006)],ink)
  stroke('Lip',[(-1.79,2.51,.047*s,.002),(-1.73,2.496,.087*s,.006),(-1.65,2.504,.11*s,.001)],ink)
  def branch(n,ps):stroke(n,[(x-(.24*max(0,y-2.9) if s<0 else 0),y,z*s,r) for x,y,z,r in ps],gold)
  branch('Horn',[(-1.18,2.732,.095,.061),(-1.116,3.042,.19,.045),(-.83,3.26,.272,.037),(-.649,3.564,.336,.028),(-.35,3.812,.355,.013),(-.254,3.94,.341,.002)])
  branch('Tine',[(-1.116,3.042,.19,.035),(-1.335,3.301,.232,.019),(-1.393,3.61,.302,.002)])
  branch('Horn',[(-.83,3.26,.272,.029),(-.505,3.315,.284,.021),(-.17,3.56,.232,.002)])
  branch('Tine',[(-.649,3.564,.336,.02),(-.771,3.81,.381,.014),(-.74,4.022,.377,.002)])
  branch('Tine',[(-.505,3.315,.284,.016),(-.48,3.452,.393,.008),(-.505,3.553,.397,.002)])
 stroke('Nose',[(-1.784,2.563,-.069,.005),(-1.80,2.56,0,.042),(-1.784,2.563,.069,.005)],ink)
 for x,y,z in [(-.894,.05,.217),(-1.208,.126,-.217),(.83,.05,.217),(1.07,.05,-.217)]:
  vase(x,y-.048,z,1,gold,[(0,0),(.082,0),(.085,.016),(.073,.057),(.051,.084),(0,.085)],20,'Hoof')
 b.ops.object.select_all(action='SELECT');b.context.view_layer.objects.active=ob
 b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_all(action='SELECT');b.ops.mesh.normals_make_consistent(inside=False)
 b.ops.uv.smart_project(angle_limit=.91,island_margin=.003,scale_to_bounds=True)
 b.ops.object.mode_set(mode='OBJECT')
def house(x,z,y,s,levels):
 for j in range(levels):
  a=y+j*.96*s
  beam((x-s,a+.44*s,z),(x+s,a+.44*s,z),1.44*s,.88*s,wall)
  for i in range(-2,3):
   u=x+i*s*.46
   beam((u,a,z+.735*s),(u,a+.92*s,z+.735*s),s*.06,s*.068,trim)
   if i!=2:
    for k in range(6):
     l=u+s*(k+1)*.065;beam((l,a+.28*s,z+.74*s),(l,a+.74*s,z+.74*s),.026*s,.03*s,wood)
  for side in [-1,1]:
   for i in range(-12,13):
    u=i*.112
    path=[(x+u*s,a+s*(1.49-.59*t**.67+.09*u**4*t),z+side*t*s*1.1,.081*s) for t in [0,.12,.27,.48,.72,1]]
    tube('Tiles',path,tile,7)
  beam((x-s*1.45,a+s*1.5,z),(x+s*1.45,a+s*1.5,z),s*.11,s*.13,tile)
def environment():
 if mode=='fire':
  with b.data.libraries.load(base+'/art/kiln.blend') as (fr,to):to.objects=[n for n in fr.objects if n.startswith('Hearth')]
  for o in to.objects:
   b.context.collection.objects.link(o)
   for v in o.data.vertices:v.co+=Vector([random.uniform(-.012,.012) for k in range(3)])
  vase(0,-.36,0,1,ash if False else tile,[(0,0),(1.31,0),(1.43,.11),(1.43,.18),(1.38,.21),(0,.21)],64)
  for j in range(3):
   a=2*pi*j/3;vase(.58*cos(a),-.15,.58*sin(a),1,wall,[(0,0),(.11,0),(.08,.142),(0,.15)])
  for side in [-1,1]:
   for j in range(7):
    x=side*(1.38+random.uniform(-.11,.13));y=-.22+j*.112
    tube('Fuel',[(x,y,-2,.095),(x-.06,y+.02,-1.3,.104),(x+.018,y,random.uniform(.41,1.18),.078)],trim,10)
   for k in range(18):
    q=k*.155-1.6
    beam((1.32*side,.68,q),(1.69*side,.68,q),.093,.074,tile)
   for k in range(5):
    x=side*(.17+k*.327)
    beam((x,-.28,1.46),(x,1.49+(1.66**2-x*x)**.5,1.46),.321,.13,brick,'Door')
   for h in [.05,1.72]:beam((.03*side,h,1.55),(1.62*side,h,1.55),.072,.096,ink,'Door')
   stroke('Door',[(.19*side,.68,1.54,.032),(.19*side,.77,1.71,.033),(.19*side,1.19,1.71,.033),(.19*side,1.27,1.55,.032)],gold)
  for o in b.context.scene.objects:
   if o.name.startswith('Door'):o.location.x=1.8*(1 if o.data.vertices[0].co.x>0 else -1)
 elif mode=='hall':
  for i in range(-15,16):
   beam((i*.42,-.083,-5),(i*.42,-.083,6),.416,.15,wood if i%3 else trim)
  for k in [-1,1]:
   for z in [-3.7,-1,2,4.7]:
    x=k*4.94
    tube('Pillar',[(x,0,z,.18),(x,4.65,z,.15)],trim,20)
    vase(x,0,z,1,tile,[(0,0),(.31,0),(.31,.16),(.24,.21),(.22,.35),(.195,.37)])
    for s in [-1,1]:
     stroke('Bracket',[(x,3.34,z,.074),(x,3.83,z+s*.28,.083),(x,4.09,z+s*.87,.053)],wood)
   for j in range(7):
    z=j*1.42-3.5;beam((-5.12,4.35,z),(5.12,4.35,z),.185,.27,trim)
   for i in range(4):
    y=i*.888+.54
    beam((k*1.66,y,-3),(k*4.92,y,-3),.81,.096,trim)
    for j in range(5):
     vase(k*(2+j*.64),y+.048,-2.97,random.uniform(.37,.72),random.choice([jade,cream,ink,brick]))
   for x in [1.68,3.3,4.9]:beam((k*x,0,-3.29),(k*x,4.26,-3.29),.18,.18,wood)
   beam((k*1.7,2.1,-3.64),(k*5,2.1,-3.64),.18,4.2,wall)
  for i in range(-8,9):
   x=i*.19;beam((x,.63,-3.47),(x,4.31,-3.47),.037,.051,trim)
  for y in [.63,.84,1.22,3.57,4.11]:beam((-1.68,y,-3.47),(1.68,y,-3.47),.07,.068,trim)
  beam((-1.68,.35,-3.47),(1.68,.35,-3.47),.14,.7,wood)
  for k in [-1,1]:
   for i in range(-4,5):
    z=i*1.1
    beam((k*5,1.95,z-.55),(k*5,1.95,z+.55),.16,3.9,wall)
  for i in range(-10,11):beam((i*.5,4.63,-4),(i*.5,4.63,6),.49,.12,wood)
  beam((-5,2,5),(5,2,5),.12,4,wall)
  vase(0,0,0,1,trim,[(0,0),(1.49,0),(1.52,.06),(1.52,.15),(1.41,.19),(1.35,.24),(1.32,.83),(1.4,.89),(1.47,.91),(1.48,.98),(0,.98)],88)
  vase(0,0,0,1,gold,[(1.475,.925),(1.49,.933),(1.49,.95),(1.475,.96)],88)
 else:
  for k in [-1,1]:
   for i in range(4):
    x=k*(5+random.random());z=i*4-6
    house(x,z,.06,.83+random.random()*.51,1+(i==2))
    for j in range(9):
     a=x-k*(1.1+random.random());q=z+random.random()*4-2
     vase(a,-.51,q,.63+random.random()*.4,tile,[(0,0),(.84,.25),(.81,.45),(.38,.68),(0,.69)],7)
    beam((x-1.68,0,z),(x+1.68,0,z),3.8,.2,tile)
    for j in range(6):
     u=k*(3.3+.21*j);a=z-1.54;h=1.24+random.random()*2.5
     tube('Bamboo',[(u,0,a,.039),(u+.13,h*.55,a,.028),(u+.38,h,a-.13,.007)],leaf,6)
     for l in range(11):
      y=h*(.44+.54*random.random());d=random.uniform(-.45,.45)
      tube('Blade',[(u+.29*y/h,y,a,.003),(u+.29*y/h+d*.48,y+.18,a-.14,.048),(u+.29*y/h+d,y+.16,a-.31,.002)],leaf,3)
  beam((-15,-.17,0),(15,-.17,0),31,.06,jade,'Water')
exec(open(base+'/art/finish.py').read())
