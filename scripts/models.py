"""Blender 4.3 --background --factory-startup --python scripts/models.py"""
import bpy
import math
from pathlib import Path

dest = Path(__file__).resolve().parents[1] / 'assets'
dest.mkdir(exist_ok=True)
ops = bpy.ops
scene = bpy.context.scene
ops.object.select_all(action='SELECT')
ops.object.delete()
materials = {}
for key, color, metal, rough in [
    ('paint', 'e42238', .26, .28), ('iron', '273447', .46, .38),
    ('brass', 'f9ac39', .61, .24), ('chrome', 'b2c2d0', .78, .24),
    ('hair', 'aa481d', 0, .66), ('locks', 'd87127', 0, .55),
    ('skin', 'ffc294', 0, .68), ('blush', 'ff886c', 0, .86),
    ('knit', 'ce1332', 0, .84), ('wool', 'fff6dd', 0, .94),
    ('powder', 'f8fcff', 0, .8)]:
    mat = bpy.data.materials.new(key)
    mat.diffuse_color = [pow(int(color[i:i+2],16)/255,2.2) for i in [0,2,4]]+[1]
    mat.metallic, mat.roughness = metal, rough
    materials[key] = mat

def make(mat, x,y,z, w,h,d, bevel=0, angle=0, sphere=False):
    pos=(x,-z,y)
    if sphere:
        ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, location=pos)
    else:
        ops.mesh.primitive_cube_add(size=1, location=pos)
    ob=bpy.context.object
    ob.data.materials.append(materials[mat])
    ob.scale=(w,d,h)
    ob.rotation_euler.y=-angle
    ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=ob.modifiers.new('Fillet','BEVEL')
        mod.width,mod.segments,mod.harden_normals=bevel,4,True
        ops.object.modifier_apply(modifier=mod.name)
        ops.object.shade_smooth_by_angle()
        mod=ob.modifiers.new('Panel normals','WEIGHTED_NORMAL')
        mod.keep_sharp=True
        ops.object.modifier_apply(modifier=mod.name)
    if sphere:
        ops.object.shade_smooth()
    return ob

def oval(*args):
    return make(*args,sphere=True)

def export(name):
    ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active=next(iter(scene.objects))
    ops.object.join()
    ops.object.origin_set(type='ORIGIN_CURSOR')
    ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.context.object.name=name
    ops.export_scene.gltf(filepath=str(dest/(name+'.glb')),export_format='GLB',export_yup=True,export_animations=False)
    ops.object.delete()

for i in range(6):
    w=[1.43,1.63,1.73,1.49,1.62,1.82][i]
    b=[.245,.19,.09,.22,.11,.08][i]
    make('paint',0,1.45,-.993,w,1.1,2.09,b)
    # Each cowling has a separate rolled upper lip and ribbed radiator.
    make('paint',0,1.92,-1,w+.018,.2,1.94,.09)
    make('iron',0,1.395,-2.047,1.21,.88,.092,.044)
    for k in range(-5,6):
        if i in (0,2,5):
            make('chrome',k*.098,1.405,-2.099,.044,.74,.032,.012)
        else:
            make('chrome',0,1.403+k*.068,-2.099,1.04,.025,.036,.01)
    make('brass',0,1.65,-2.128,.205,.205,.045,.02,.785)
    for s in (-1,1):
        x=s*w*.5
        make('brass' if i in (0,1,5) else 'chrome',x,1.81,-1,.042,.058,1.68,.016)
        make('iron',x,1.413,-1.02,.036,.58,1.51,.017)
        for k in range(8):
            z=-1.64+.175*k
            make('brass' if i==0 else 'chrome',x+s*.024,1.42,z,.038,.44,.044,.013)
            for y in (1.083,1.74):
                if k%2==0:
                    oval('chrome',x+s*.025,y,z,.027,.029,.029)
        if i in (2,4,5):
            for k in range(3):
                make('iron',x+s*.054,1.385,-1.75+.7*k,.114,.87,.115,.033)
            make('chrome',x+s*.12,1.67,-1,.06,.062,1.7,.025)
        if i==3:
            make('paint',s*.69,1.77,-1.13,.37,.45,1.66,.15)
            make('chrome',s*.4,2.02,-1,.075,.037,1.68,.018)
        if i==0:
            make('brass',s*.27,2.027,-.96,.034,.024,1.61,.011)
        if i==1:
            make('iron',s*.78,2.8,-.25,.098,1.83,.098,.039)
        if i==5:
            make('paint',s*.52,2.01,-1.18,.32,.24,1.46,.06)
    export('engine'+str(i))

oval('skin',0,0,0,.416,.441,.39)
oval('hair',0,.159,.079,.453,.37,.421)
for s in (-1,1):
    oval('skin',s*.405,-.012,0,.083,.115,.063)
    oval('blush',s*.42,-.017,-.052,.044,.073,.018)
    oval('blush',s*.243,-.083,-.299,.083,.041,.016)
    for i in range(5):
        oval('hair' if i%2 else 'locks',s*(.401-i*.038),.08+i*.011,.016+i*.071,.058,.172,.082,0,s*.17)
for j in range(7):
    oval('locks' if j%3 else 'hair',(j-3)*.108,.284-.017*j,-.312+abs(j-3)*.035,.106,.157,.093,0,-.66)
oval('skin',0,-.044,-.388,.062,.047,.056)
export('jurko')
for j in range(16):
    t=j*math.pi/8
    oval('wool',.391*math.cos(t),0,.38*math.sin(t),.1,.089,.1)
for j in range(6):
    r=.424-j*.059
    oval('knit',j*j*.014,.068+j*.065,0,r,.156,r*.98,0,-.22*j)
export('bonnet')
ops.mesh.primitive_ico_sphere_add(subdivisions=4)
snow=bpy.context.object
snow.data.materials.append(materials['powder'])
for v in snow.data.vertices:
    x,y,z=v.co
    v.co*=1+.018*math.sin(x*11+y*6)*math.sin(z*12-y*3)+.008*math.cos(z*26+x*14)
ops.object.shade_smooth()
export('snowball')

# These accessory shells are only decoded for close-up quality profiles.
# Their local origin is the same suspension mount as the engine assembly.
def pipe(material, points, radius):
    curve=bpy.data.curves.new('Bent tube','CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=radius
    curve.bevel_resolution=3
    segment=curve.splines.new('BEZIER')
    segment.bezier_points.add(len(points)-1)
    for vertex,(x,y,z) in zip(segment.bezier_points,points):
        vertex.co=(x,-z,y)
        vertex.handle_left_type=vertex.handle_right_type='AUTO'
    ob=bpy.data.objects.new('Tubing',curve)
    scene.collection.objects.link(ob)
    ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    ops.object.convert(target='MESH')
    ob.data.materials.append(materials[material])
    ops.object.shade_smooth()

for i in range(6):
    for s in (-1,1):
        for r,z in [(.228,-2.066),(.205,-2.087)]:
            ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.023,major_segments=40,minor_segments=10, location=(s*.77,-z,1.57),rotation=(math.pi/2,0,0))
            bpy.context.object.data.materials.append(materials['brass' if i==0 else 'chrome'])
            ops.object.shade_smooth()
        make('iron',s*.64,.986,.24,.46,.39,.66,.081)
        for k in range(4):
            make('chrome',s*.92,.93,.073+k*.12,.42,.048,.057,.019)
        pipe('chrome',[(s*.74,.97,.04),(s*.91,1.13,.052),(s*.88,1.64,.065)],.036)
        pipe('iron',[(s*.68,.78,1.21),(s*.58,1.14,1.46),(s*.59,1.03,1.81)],.047)
        if i==0:
            pipe('brass',[(s*.79,1.32,-1.62),(s*.88,1.54,-1.42),(s*.91,1.53,-.68),(s*.86,1.39,-.44)],.038)
            for k in range(4):
                make('chrome',s*.84,1.605,-1.7+k*.34,.167,.08,.173,.039)
        if i in (1,4,5):
            y=3.76 if i==1 else 3.94
            pipe('chrome',[(s*.76,y-.28,-.16),(s*1.12,y-.28,-.29),(s*1.19,y-.5,-.31)],.037)
            make('iron',s*1.19,y-.65,-.31,.3,.43,.144,.069)
            make('chrome',s*1.19,y-.65,-.23,.25,.35,.052,.025)
            make('paint',s*.73,y-.05,.67,.67,.245,2.1,.109)
            for j in range(4):
                make('iron',s*(.22+.166*j),y+.122,.82,.057,.045,1.48,.018)
        if i==2:
            # The track guards now fit each axle in FenderRig.
            for j in range(5):
                make('iron',s*.52,2.025,-1.71+j*.27,.42,.044,.127,.019)
        if i==3:
            make('paint',s*1.23,2.86,1.93,.129,.49,.79,.055)
            pipe('chrome',[(s*.68,1.41,.16),(s*.81,1.87,.17),(s*.81,1.93,.22),(s*.81,2.42,.27)],.087)
            make('iron',s*.53,1.96,-1.22,.19,.177,.94,.085)
        if i in (4,5):
            for j in range(3):
                make('chrome',s*.92,.88+j*.09,-2.24,.39,.055,.189,.026)
            pipe('iron',[(s*.89,.84,-2.23),(s*.93,1.35,-2.22),(s*.98,1.63,-1.96)],.054)
        if i==5:
            pipe('chrome',[(s*.68,1.47,1.48),(s*.72,1.78,1.61),(s*.74,3.51,1.65),(s*.82,3.78,1.71)],.09)
    make('iron',0,.78,-2.17,1.963,.28,.315,.09)
    for k in range(-4,5):
        oval('chrome',.209*k,.78,-2.33,.034,.034,.018)
    export('trim'+str(i))
