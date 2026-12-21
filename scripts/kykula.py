"""Generate route data from OSRM GeoJSON response, OSM XML and Skadi HGT."""
import sys,json,math,gzip,struct,xml.etree.ElementTree as ET
from bisect import bisect_right
from math import hypot,sin,cos,atan2
route,osm,hgt,*relations=sys.argv[1:]
def xy(lon,lat):return (lon-17.946371)*73305,(48.869714-lat)*111209
points=[xy(*p) for p in json.load(open(route))['routes'][0]['geometry']['coordinates']]
D=[0]
for a,b in zip(points,points[1:]): D.append(D[-1]+math.dist(a,b))
L=round(D[-1])
def at(d):
    i=max(0,min(len(D)-2,bisect_right(D,d)-1))
    u=(d-D[i])/(D[i+1]-D[i])
    return tuple(a+(b-a)*u for a,b in zip(points[i],points[i+1]))
data=gzip.open(hgt).read()
def altitude(x,z):
    a=(x/73305+.946371)*3600
    b=(z/111209+.130286)*3600
    return sum((1-abs(a-i))*(1-abs(b-j))*struct.unpack_from('>h',data,2*(j*3601+i))[0] for i in [int(a),int(a)+1] for j in [int(b),int(b)+1])
root=ET.parse(osm).getroot()
nodes={n.get('id'):xy(float(n.get('lon')),float(n.get('lat'))) for n in root.findall('node')}
trees=[]; houses=[]; roads=[]
samples=[at(d) for d in range(0,L+1,5)]
def locate(x,z):
    i=min(range(len(samples)),key=lambda i:(x-samples[i][0])**2+(z-samples[i][1])**2)
    d=i*5
    a,b=at(d-4); c,e=at(d+4)
    h=atan2(c-a,b-e)
    dx,dz=x-samples[i][0],z-samples[i][1]
    return round(d+dx*sin(h)-dz*cos(h)),round(dx*cos(h)+dz*sin(h),1),h,hypot(dx,dz)
for way in root.findall('way'):
    tags={t.get('k'):t.get('v') for t in way.findall('tag')}
    p=[nodes[n.get('ref')] for n in way.findall('nd') if n.get('ref') in nodes]
    if len(p)<2:continue
    if tags.get('landuse')=='forest' or tags.get('natural')=='wood':
        trees.append((min(x for x,z in p),max(x for x,z in p),min(z for x,z in p),max(z for x,z in p),p))
    if 'building' in tags and len(p)>3:
        a,b=max(zip(p,p[1:]),key=lambda v:math.dist(*v))
        angle=atan2(b[1]-a[1],b[0]-a[0])
        u=[x*cos(angle)+z*sin(angle) for x,z in p]
        v=[z*cos(angle)-x*sin(angle) for x,z in p]
        w,l=max(u)-min(u),max(v)-min(v)
        x,z=(max(u)+min(u))/2,(max(v)+min(v))/2
        d,r,h,dist=locate(x*cos(angle)-z*sin(angle),z*cos(angle)+x*sin(angle))
        if dist<56 and -35<d<L+48 and min(w,l)>2:
            houses.append([d,r,round(w,1),round(l,1),round(h-angle,3)])
            if tags.get('name'):print(d,tags['name'])
    if tags.get('highway') in ('residential','tertiary','unclassified','service','track','secondary','living_street'):
        for a,b in [(p[0],p[1]),(p[-1],p[-2])]:
            if math.dist(a,b)<4:continue
            d,r,h,dist=locate(*a)
            if dist<3 and abs(r)<1.5:
                ang=atan2(b[0]-a[0],a[1]-b[1])-h
                if abs(sin(ang))>.55:roads.append([d,round(ang,3)])
# Even-odd scan across all rings of each multipolygon, including clearings.
edges=[]
for path in relations:
    rel=ET.parse(path)
    ns={n.get('id'):xy(float(n.get('lon')),float(n.get('lat'))) for n in rel.findall('node')}
    bands={}
    for w in rel.findall('way'):
        pts=[ns[n.get('ref')] for n in w.findall('nd')]
        for (u,v),(s,t) in zip(pts,pts[1:]):
            for k in range(math.floor(min(v,t)/30),math.floor(max(v,t)/30)+1):
                bands.setdefault(k,[]).append((u,v,s,t))
    edges.append(bands)
def inside(x,z):
    for bands in edges:
        if sum((v>z)!=(t>z) and x<(s-u)*(z-v)/(t-v)+u for u,v,s,t in bands.get(math.floor(z/30),[]))%2:return True
    for a,b,c,e,p in trees:
        if a<x<b and c<z<e and sum((v>z)!=(t>z) and x<(s-u)*(z-v)/(t-v)+u for (u,v),(s,t) in zip(p,p[1:]))%2:return True
    return False
rows=[]
for d in [*range(0,L,5),L]:
    x,z=at(d)
    a,b=at(d-7);c,e=at(d+7)
    h=atan2(c-a,b-e)
    forest=sum(1<<i for i,r in enumerate([-16,16,-38,38]) if inside(x+r*cos(h),z+r*sin(h)))
    cross=[round(altitude(x+r*cos(h),z+r*sin(h))-altitude(x,z),1) for r in (-42,42)]
    rows.append([d,round(x,2),round(z,2),round(altitude(x,z),1),forest,*cross])
print(L,rows[0],rows[-1],len(houses),len(roads),len(trees))
print(sorted(houses)[:8],sorted(houses)[-8:])
for i in range(0,L,500):
    print(i,sum(i<=d<i+500 for d,*_ in houses),sum(bool(f) for d,x,z,y,f,*_ in rows if i<=d<i+500),round(altitude(*at(i))))
with open('kykulaData.ts','w') as f:
    print('// © OpenStreetMap contributors (ODbL), AWS Terrain Tiles. See KYKULA.md',file=f)
    for name,val in [('line',rows),('buildings',sorted(houses)),('junctions',sorted(roads))]:
        print('export const '+name+':number[][]='+json.dumps(val,separators=(',',':'))+';',file=f)
