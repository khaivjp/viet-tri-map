"""Build the public ODbL map, gazetteer and directed network from extract.py output."""
import sys,pickle,math,re,collections,gzip,json,itertools,pathlib
from math import hypot
stamp,nodes,ways,rels=pickle.load(open(sys.argv[1],"rb"))
base=pathlib.Path('docs/data')
base.mkdir(exist_ok=True,parents=True)
def output(name,data):
    blob=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
    out=gzip.compress(blob,compresslevel=6,mtime=0)
    (base/(name+'.bin')).write_bytes(out)
    print(name,len(blob),len(out),flush=True)
def dist(p):return hypot(p[0]*1.112,p[1]*1.036)
def name(t):return (t.get('name:vi') or t.get('name') or t.get('ref','')).strip()
# Vehicle bits are motorcycle, car, bicycle, pedestrian, respectively.
TYPES=['motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','track','cycleway','footway','pedestrian','path','steps','road','busway']
motor,car,bike,foot=1,2,4,8
def allow(t,m):
    for key,bits in [('access',15),('vehicle',7),('motor_vehicle',3),('motorcar',car),('motorcycle',motor),('bicycle',bike),('foot',foot)]:
        a=t.get(key)
        if a in ('no','private','customers','agricultural','forestry','permit','delivery','use_sidepath','dismount','military','destination_only'):m &=~bits
        if a in ('yes','permissive','designated','official','destination','public'):m |= bits
    return m
barriers={}
for i,(_,t) in nodes.items():
    b=t.get('barrier')
    if b or t.get('access') or t.get('motor_vehicle'):
        m=0 if b in ('block','fence','wall','gate','lift_gate','chain','swing_gate') else 12 if b in ('bollard','cycle_barrier','bus_trap') else 8 if b in ('stile','turnstile','kissing_gate') else 15
        barriers[i]=allow(t,m)
def flags(t,h):
    m=allow(t,{'motorway':2,'cycleway':12,'footway':8,'pedestrian':8,'steps':8,'path':12,'busway':0,'track':13}.get(h,15))
    if t.get('motorroad')=='yes' or h=='motorway': m &=2
    if t.get('smoothness') in ('impassable','very_horrible'):m &=8
    if t.get('surface') in ('sand','mud'):m&=12
    v=t.get('oneway','yes' if h=='motorway' or t.get('junction') in ('roundabout','circular') else 'no')
    f=r=m
    for mode,bit in (('motorcycle',motor),('motorcar',car),('bicycle',bike),('foot',foot)):
        x=t.get('oneway:'+mode,'no' if mode=='foot' else v)
        if bit==bike and t.get('cycleway','').startswith('opposite'): x='no'
        if x in ('yes','1','true'):r&=~bit
        if x in ('-1','reverse'):f&=~bit
    return f,r
names={'':0};coords=[];idx={};segments=[];wayid={};pois=[];seen=set()
def add_node(item):
    id,p=item
    if id not in idx:
        idx[id]=len(idx);coords.extend(p)
    return idx[id]
def poi(p,t,kind=''):
    if dist(p)>50100:return
    n=(t.get('name:vi') or t.get('name') or '').strip()
    addr=' '.join(t.get('addr:'+key,'') for key in ['housenumber','street','suburb','city']).strip()
    if not n and addr and t.get('addr:street'):n,addr=addr,''
    if not kind:kind=t.get('amenity') or t.get('shop') or t.get('tourism') or t.get('place') or t.get('leisure') or t.get('railway') or t.get('natural') or 'place'
    if not n: n={'fuel':'Trạm xăng','atm':'ATM','pharmacy':'Nhà thuốc','cafe':'Quán cà phê','restaurant':'Quán ăn','parking':'Bãi đỗ xe'}.get(kind)
    if not n or n.isdigit() or len(n)>135:return
    key=(n.lower(),p[0]//40,p[1]//40)
    if key in seen:return
    seen.add(key)
    alt=t.get('alt_name') or t.get('old_name') or t.get('short_name') or ''
    pois.append([n,kind,*p,addr,alt])
for i,(p,t) in nodes.items():poi(p,t)
for wid,(ns,t) in ways.items():
    if not ns:continue
    raw=t.get('highway','')
    h=raw.removesuffix('_link')
    if not raw or t.get('area')=='yes':
        if any(k in t for k in ['name','name:vi','addr:housenumber','shop','amenity']):
            p=tuple(round(sum(pts)/len(ns)) for pts in zip(*(p for _,p in ns)))
            poi(p,t)
        continue
    if h not in TYPES or t.get('construction') not in (None,'no') or not any(dist(p)<57500 for _,p in ns):continue
    f,r=flags(t,h)
    if not (f|r):continue
    n=name(t)
    match=re.search(r'\d+',t.get('maxspeed',''))
    speed=int(match[0]) if match else 0
    if raw.endswith('_link'):speed=min(speed or 32,32)
    if t.get('surface') in ('unpaved','dirt','gravel','earth'):speed=min(speed or 15,15)
    wayid[wid]=len(segments)
    segments.append([names.setdefault(n,len(names)),TYPES.index(h),f,r,speed,*[add_node(e) for e in ns]])
    if n:
        for j in set([len(ns)//2]+list(range(0,len(ns),45))):
            poi(ns[j][1],dict(t,name=n),'street')
turns=[]
for t,ms in rels:
    if t.get('type')!='restriction':continue
    via=next((idx[v] for k,v,r in ms if r=='via' and k=='n' and v in idx),None)
    if via is None: continue
    for a,b in itertools.product(*[[wayid[v] for k,v,r in ms if k=='w' and r==role and v in wayid] for role in ('from','to')]):
        for mode,bit in [('motorcycle',1),('motorcar',2),('bicycle',4)]:
            v=t.get('restriction:'+mode,t.get('restriction',''))
            if v and mode not in t.get('except','').split(';'):
                turns.append([via,a,b,bit,int(v.startswith('only_')),int(v=='no_u_turn')])
print('nodes',len(idx),'ways',len(segments),'restrictions',len(turns),'places',len(pois))
output("graph",dict(points=coords,names=list(names),ways=segments,turns=turns,barriers=[[idx[i],m] for i,m in barriers.items() if i in idx and m!=15]))
pois.sort(key=lambda p:dist(p[2:4]))
output('places',pois)
(base/'meta.json').write_text(json.dumps(dict(timestamp=stamp,places=len(pois),nodes=len(idx),ways=len(segments),center=[21.32274,105.40198],radius=50)))
