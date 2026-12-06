import bpy, sys, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[-1])
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
def bone(n): return np.array((arm.matrix_world @ arm.data.bones['mixamorig_'+n].head_local)[:])
for n in ['Hips','Spine2','Neck','Head','HeadTop_End','LeftShoulder','LeftArm','LeftForeArm','LeftHand','LeftUpLeg','LeftLeg','LeftFoot']: print(n, bone(n).round(3))
for o in bpy.data.objects:
    if o.type=='MESH':
        co=np.array([o.matrix_world @ v.co for v in o.data.vertices]); print(o.name, co.min(0).round(3), co.max(0).round(3))
