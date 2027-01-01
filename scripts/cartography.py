"""Compact OSM cartography for central Việt Trì. The outer area uses OSM standard."""
import pickle,sys,math,json,gzip,collections
stamp,n,w,r=pickle.load(open(sys.argv[1],'rb'))
def near(p):return abs(p[0])<8600 and abs(p[1])<11400
def geom(t):
    if t.get("natural")=="water" or t.get("waterway")=='riverbank':return 3
    if t.get("natural") in ('wood','grassland','scrub') or t.get('landuse') in ('forest','grass','meadow','orchard') or t.get('leisure') in ('park','pitch','garden','recreation_ground','stadium'):return 2
    if t.get('landuse') in ('industrial','commercial','retail') or t.get('amenity') in ('school','university','hospital'):return 1
    if t.get('landuse')=='residential':return 0
    if t.get('waterway')=='river':return 4
    if t.get('railway')=='rail': return 5
    h=t.get('highway','').removesuffix('_link')
    if h in ('motorway','trunk','primary'):return 10
    if h in ('secondary','tertiary'):return 9
    if h in ('residential','unclassified','living_street','road'):return 8
    if h in ('service','track'):return 7
    if h in ('footway','path','cycleway','pedestrian'):return 6
shapes=[]
def add(ns,k,t):
    if k is None or not ns or not any(near(p) for _,p in ns[::3]):return
    if k<4 and ns[0][0]!=ns[-1][0]:return
    if k<6 or k>7 or any(math.hypot(*p)<5300 for _,p in ns):
        a=[k,t.get('name','') if k in (4,8,9,10) else '']
        y0=x0=0
        for j,(_, (y,x)) in enumerate(ns):
            if j>0 and j<len(ns)-1 and abs(y-y0)+abs(x-x0)<(8 if k<6 else 4):continue
            a.extend([y-y0,x-x0]);y0=y;x0=x
        if len(a)>4:shapes.append(a)
for i,(ns,t) in w.items():
    if ns and (near(ns[0][1]) or near(ns[-1][1]) or len(ns)>60):add(ns,geom(t),t)
for t,ms in r:
    k=geom(t)
    if k is None or t.get('type')!='multipolygon':continue
    outer=[w[v][0] for tag,v,role in ms if tag=='w' and role in ('','outer') and v in w and w[v][0]]
    while outer:
        a=outer.pop()
        while a[-1][0]!=a[0][0]:
            j=next((i for i,b in enumerate(outer) if a[-1][0] in (b[0][0],b[-1][0])),None)
            if j is None:break
            b=outer.pop(j);a=a+(b if a[-1][0]==b[0][0] else b[::-1])[1:]
        add(a,k,t)
shapes.sort(key=lambda a:a[0])
print(collections.Counter(a[0] for a in shapes))
with open('docs/data/city.bin','wb') as f:f.write(gzip.compress(json.dumps(shapes,separators=(',',':'),ensure_ascii=False).encode(),mtime=0))
