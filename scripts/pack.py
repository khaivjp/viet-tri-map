"""Pack graph with delta-coded integer arrays. Keep every vertex and shared node ID."""
import gzip,json,sys,os,math,pathlib
from array import array
base=pathlib.Path('docs/data')
g=json.loads(gzip.decompress((base/'graph.bin').read_bytes()))
pts=g['points']
def append(n,stream):
    while n>=128:
        stream.append((n&127)|128); n>>=7
    stream.append(n)
def delta(v,stream):append(2*v if v>=0 else -2*v-1,stream)
def pack(core):
    idx={};roads={};loc=bytearray();topo=bytearray();lastY=lastX=edges=0
    for wi,w in enumerate(g['ways']):
        if core and not any(math.hypot(pts[i*2]*1.112,pts[i*2+1]*1.036)<16500 for i in w[5:]):continue
        roads[wi]=len(roads);edges+=len(w)-6
        append(len(w)-5,topo);append(w[0],topo)
        topo.extend((w[1],w[2]*16+w[3],min(255,w[4])))
        for i in w[5:]:
            if not i in idx:
                y,x=pts[i*2:i*2+2]
                delta(y-lastY,loc);delta(x-lastX,loc);lastY=y;lastX=x
                idx[i]=len(idx);topo.append(0)
            else:append(len(idx)-idx[i],topo)
    info=dict(n=len(idx),edges=edges,roads=len(roads),names=g['names'],offset=len(loc),
        turns=[[idx[v],roads[f],roads[t],*m] for v,f,t,*m in g['turns'] if v in idx and f in roads and t in roads],
        barriers=[[idx[i],m] for i,m in g['barriers'] if i in idx])
    blob=gzip.compress(json.dumps(info,ensure_ascii=False,separators=(',',':')).encode()+b'\n'+loc+topo,compresslevel=6,mtime=0)
    key='local' if core else 'region';size=720000
    for i in range(0,len(blob),size):(base/f'{key}{i//size}.bin').write_bytes(blob[i:i+size])
    print(key,len(idx),edges,len(blob),flush=True)
    return math.ceil(len(blob)/size)
(base/'parts.json').write_text(json.dumps({'local':pack(True),'region':pack(False)}))
(base/'graph.bin').unlink()
