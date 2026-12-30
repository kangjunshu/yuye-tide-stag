if mode=='hart':hart()
else:environment()
s=b.context.scene
def aim(o,p):o.rotation_euler=(xyz(*p)-o.location).to_track_quat('-Z','Y').to_euler()
target={'hart':(-.25,1.96,0),'hall':(0,1.7,0),'fire':(0,1.36,0),'isles':(0,0,0)}[mode]
pos={'hart':(-3,3,9),'hall':(.45,2.38,4.64),'fire':(-1,2.25,7),'isles':(7,11,14)}[mode]
b.ops.object.camera_add(location=xyz(*pos));cam=b.context.object;aim(cam,target);s.camera=cam;cam.data.type='ORTHO' if mode in ['hart','isles'] else 'PERSP';cam.data.ortho_scale=5.9 if mode=='hart' else 20;cam.data.lens=32
s.world=b.data.worlds.new('Day');s.world.color=(.23,.26,.27)
for pos,power,sz in [((-4,6,4),530,4),((3,4,-3),720,3),((1,3,2),85,2)]:
 b.ops.object.light_add(type='AREA',location=xyz(*pos));lamp=b.context.object;lamp.data.energy=power;lamp.data.shape='RECTANGLE';lamp.data.size=sz;lamp.data.size_y=sz*.52;aim(lamp,target)
s.render.engine='CYCLES';s.cycles.samples=14;s.cycles.use_denoising=False
s.render.resolution_x=640;s.render.resolution_y=480;s.render.resolution_percentage=100
s.render.filepath=base+'/proof/'+mode+'.jpg';s.render.image_settings.file_format='JPEG'
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=base+'/art/'+mode+'.blend',compress=True)
b.ops.render.render(write_still=True)
