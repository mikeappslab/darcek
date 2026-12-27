"""Run with Blender 4.5 from the project root (or python with bpy).
Game axes in the constructors: +Y up, -Z forward. Each moving assembly
has its own origin. Linked wheels and shoes are instanced by the game.
"""
import bpy
import bmesh
from math import sin, cos, pi
from pathlib import Path
from mathutils import Vector, Euler

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path.cwd() / 'assets'
paint, shadow, sage, rubber, steel, brass, snow, lamp, red, glass = (
    '39796a', '21464a', '70a18a', '202c3b', '586575', 'ffb537',
    'effbff', 'ffe597', 'd94135', '72dcee')
materials = {}
for color in [paint, shadow, sage, rubber, steel, brass, snow, lamp, red, glass]:
    m = bpy.data.materials.new('paint' if color == paint else color)
    m.diffuse_color = [((int(color[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)] + [1]
    m.metallic = .32 if color in (steel, brass) else .08
    m.roughness = .6
    materials[color] = m

def xyz(p):
    return p[0], -p[2], p[1]

def assembly(name, p=(0,0,0), parent=None):
    a = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(a)
    a.parent, a.location = parent, xyz(p)
    return a

def solid(color, p, verts, faces, rotation=(0,0,0)):
    entry = meshes.setdefault((root, color), ([], []))
    points, polys = entry
    offset = len(points)
    rot = Euler(rotation).to_matrix()
    points.extend(xyz(rot @ Vector(v) + Vector(p)) for v in verts)
    polys.extend(tuple(i+offset for i in f) for f in faces)

def rings(color, p, rows, rotation=(0,0,0)):
    n = len(rows[0])
    faces = [list(range(n)), list(range(n*(len(rows)-1), n*len(rows)))]
    for j in range(len(rows)-1):
        for i in range(n):
            a, b = n*j+i, n*j+(i+1)%n
            faces.append([a,b,b+n,a+n])
    solid(color,p,sum(rows,[]),faces,rotation)

def box(color,x,y,z,w,h,d,angle=0,roll=0):
    rings(color,(x,y,z),[[(i*w/2,j*h/2,k*d/2) for i,k in ((1,1),(-1,1),(-1,-1),(1,-1))] for j in (-1,1)],(angle,0,roll))

def lathe(color,x,y,z,profile,n=16,rotation=(0,0,0),stretch=1):
    rings(color,(x,y,z),[[(r*cos(2*pi*i/n),h,stretch*r*sin(2*pi*i/n)) for i in range(n)] for h,r in profile],rotation)

def tube(color,x,y,z,r,h,axis='y',n=12):
    lathe(color,x,y,z,[(-h/2,r),(h/2,r)],n,{'x':(0,0,pi/2),'y':(0,0,0),'z':(pi/2,0,0)}[axis])

meshes = {}
hull = root = assembly('Hull')
# Raked glacis, cut corners, turret race and ribbed engine deck.
rings(paint,(0,0,0),[[(w-.19,y,-f),(w,y,-f+.24),(w,y,b-.18),(w-.16,y,b),(-w+.16,y,b),(-w,y,b-.18),(-w,y,-f+.24),(-w+.19,y,-f)] for y,w,f,b in [(.37,.95,2.1,2.26),(.86,1.08,2.54,2.49),(1.32,1.09,1.92,2.4)]])
tube(shadow,0,1.34,-.24,1.04,.13,n=24)
for i in range(8):
    box(rubber,0,1.334,1.18+i*.132,1.56,.045,.089)
for s in (-1,1):
    x=s*1.14
    box(shadow,x,1.12,0,.7,.12,4.87)
    box(paint,x,1.21,.04,.74,.1,4.72)
    box(paint,x,1.09,-2.39,.74,.12,.43,.65)
    box(rubber,x,.83,2.41,.63,.58,.08,-.13)
    for z in (-.87,.31,1.57):
        box(paint,s*1.29,1.39,z,.41,.26,1.04)
        box(sage,s*1.29,1.53,z,.43,.055,1.06)
        box(brass,s*1.505,1.43,z,.039,.095,.15)
    for z in (-1.88,-1.69):
        box(snow,x,1.268,z,.72,.02,.094)
    tube(shadow,s*.82,1.25,-2.12,.19,.28,'z')
    tube(lamp,s*.82,1.25,-2.269,.144,.03,'z')
    box(steel,s*.58,.78,-2.46,.24,.46,.23)
    box(red,x,1.19,2.47,.26,.12,.05)
    # strapped reserve drums
    tube(paint,s*.65,1.05,2.65,.298,1.17,'x',16)
    for offset in (-.4,.4):
        tube(shadow,s*.65+offset,1.05,2.65,.31,.074,'x',16)
    tube(sage,s*1.25,1.05,2.65,.252,.04,'x')
    for i in range(5):
        box(steel,s*.96,.61,(i-2)*.82+.09,.23,.17,.48,.52)
box(shadow,0,.96,-2.414,1.05,.095,.055,.9)
for i in range(7):
    box(steel,(i-3)*.131,1.06,-2.306,.092,.29,.089,.9)
turret = root = assembly('Turret',(0,1.38,-.24),hull)
lathe(paint,0,0,0,[(0,.91),(.11,1.08),(.29,1.11),(.48,1.015),(.68,.81),(.78,.57)],24,stretch=1.09)
tube(shadow,0,.79,0,.59,.05,n=20)
for s in (-1,1):
    x=s*.425
    tube(shadow,x,.79,.07,.35,.155)
    tube(paint,x,.891,.07,.372,.088)
    tube(sage,x,.945,.07,.299,.03)
    box(shadow,x,.985,.07,.21,.062,.047)
    box(rubber,x,.779,-.346,.29,.184,.146)
    box(glass,x,.8,-.424,.215,.068,.024)
    tube(steel,s*1.064,.34,.1,.036,1.16,'z',8)
    for z in (-.46,.1,.66):
        tube(steel,s*.964,.34,z,.036,.23,'x',8)
    # Winter rescue livery with snowflake roundels
    tube(shadow,s*1.093,.326,-.11,.255,.074,'x',16)
    for i in range(3):
        box(snow,s*1.14,.326,-.11,.025,.386,.05,i*pi/3)
box(shadow,0,.33,1.128,1.37,.42,.42)
box(paint,0,.381,1.21,1.25,.36,.33)
for s in (-1,1):
    box(brass,s*.4,.39,1.216,.066,.38,.35)
tube(rubber,.72,1.06,.56,.019,1.18,n=6)
tube(red,.72,1.68,.56,.043,.09,n=8)
tube(shadow,-.712,.56,-.814,.207,.28,'z')
tube(lamp,-.712,.56,-.963,.161,.025,'z')
gun = root = assembly('Trunnion',(0,.345,-.87),turret)
tube(shadow,0,0,-.183,.298,.78,'x',16)
tube(paint,0,0,-.31,.257,.43,'z',16)
barrel = root = assembly('Barrel',parent=gun)
lathe(paint,0,0,0,[(-3.92,.109),(-1.07,.131),(-.78,.169),(-.34,.192)],16,(pi/2,0,0))
for z,r,d,c in [(-.59,.204,.085,steel),(-1.14,.145,.084,shadow),(-2.87,.116,.13,snow),(-3.1,.116,.085,snow),(-3.45,.16,.41,shadow),(-3.46,.165,.29,paint),(-3.91,.132,.16,steel),(-3.997,.087,.015,rubber)]:
    tube(c,0,0,z,r,d,'z',16)

# One prototype per running component, linked copies for the .blend.
wheel = root = assembly('Wheel',parent=hull)
tube(rubber,0,0,0,.395,.42,'x',16)
tube(sage,.216,0,0,.324,.038,'x',16)
tube(shadow,.24,0,0,.278,.047,'x',16)
tube(paint,.272,0,0,.17,.05,'x')
tube(steel,.305,0,0,.087,.03,'x')
for i in range(6):
    tube(sage,.266,.216*cos(i*pi/3),.216*sin(i*pi/3),.034,.039,'x',6)
shoe = root = assembly('Shoe',parent=hull)
box(rubber,0,0,0,.557,.088,.192)
box(steel,0,-.047,0,.596,.039,.057)
box(steel,0,.024,0,.59,.073,.065)
for (parent,c),(points,faces) in meshes.items():
    data = bpy.data.meshes.new(c)
    data.from_pydata(points,[],faces)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    data.materials.append(materials[c])
    obj = bpy.data.objects.new(parent.name+'_'+c,data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent

# glTF Y-up, identity transforms on wheel and shoe templates.
bpy.ops.export_scene.gltf(filepath=str(out/'tank.glb'),export_yup=True,export_animations=False)
# The editable file includes a short rig preview. The smaller runtime
# file deliberately leaves animation to the fixed-step simulation.
from math import hypot, atan2
path=[(-2.16,.362),(-1.64,.065),(1.64,.065),(2.16,.362)]
for i in range(1,13):
    a=pi*i/12
    path.append((2.16+.322*sin(a),.684-.322*cos(a)))
path.extend([(0,.967),(-2.16,1.006)])
for i in range(1,13):
    a=pi*i/12
    path.append((-2.16-.322*sin(a),.684+.322*cos(a)))
lengths=[hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(path,path[1:])]
pitch=sum(lengths)/60
scene=bpy.context.scene
scene.frame_end=121
scene.render.fps=30

def key(part,attr,frame):
    part.keyframe_insert(data_path=attr,frame=frame)

for frame in (1,31,61,91,121):
    turret.rotation_euler.z=.52*sin(pi*(frame-1)/60)
    gun.rotation_euler.x=.09-.08*cos(pi*(frame-1)/60)
    key(turret,'rotation_euler',frame)
    key(gun,'rotation_euler',frame)
for frame,kick in [(1,0),(60,0),(62,.42),(71,.08),(78,0),(121,0)]:
    barrel.location.y=-kick
    key(barrel,'location',frame)

for proto in (wheel,shoe):
    for child in proto.children:
        child.hide_viewport=child.hide_render=True
    for side in (-1,1):
        for i in range(7 if proto==wheel else 60):
            part=assembly(f'{proto.name}_{side}_{i}',parent=hull)
            for child in proto.children:
                copy=child.copy()
                bpy.context.collection.objects.link(copy)
                copy.parent=part
                copy.hide_viewport=copy.hide_render=False
            if proto==wheel:
                end=i in (0,6)
                part.location=xyz((side*1.14,.684 if end else .46,(i-3)*(.72 if end else .82)))
                part.scale=(side,.74,.74) if end else (side,1,1)
                for frame in (1,121):
                    part.rotation_euler.x=-(frame-1)*pitch/2/(.29 if end else .395)
                    key(part,'rotation_euler',frame)
            else:
                last=0
                for frame in range(1,122,2):
                    d=(i+(frame-1)/2)%60*pitch
                    for j,length in enumerate(lengths):
                        if d<=length:
                            z,y=path[j]
                            dz,dy=path[j+1][0]-z,path[j+1][1]-y
                            angle=-atan2(dy,dz)
                            angle+=2*pi*round((last-angle)/(2*pi))
                            last=angle
                            part.location=xyz((side*1.14,y+d*dy/length,z+d*dz/length))
                            part.rotation_euler.x=angle
                            key(part,'location',frame)
                            key(part,'rotation_euler',frame)
                            break
                        d-=length
            for curve in part.animation_data.action.fcurves:
                for k in curve.keyframe_points:
                    k.interpolation='LINEAR'

scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'tank.blend'),compress=True)
