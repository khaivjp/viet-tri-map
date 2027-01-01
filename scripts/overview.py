import sys,pickle,math,gzip,json
stamp,n,w,r=pickle.load(open(sys.argv[1],'rb'))
overview=[]
for wid,(ns,t) in w.items():
    if len(ns)<2:continue
    h=t.get('highway','').removesuffix('_link')
    if h in ['motorway','trunk','primary']:k=10
    elif h in ['secondary','tertiary']:k=9
    elif t.get('waterway')=='river':k=4
    elif t.get('railway')=='rail':k=5
    elif t.get('natural') in ('wood','water') and len(ns)>55 and ns[0]==ns[-1]:k=3 if t['natural']=='water' else 2
    else:continue
    a=[k,t.get('name','') if k!=9 else ''];y0=x0=0
    for j,(_, (y,x)) in enumerate(ns):
        if j not in (0,len(ns)-1) and abs(y-y0)+abs(x-x0)<45:continue
        a.extend([y-y0,x-x0]);y0=y;x0=x
    if len(a)>=6:overview.append(a)
overview.sort(key=lambda a:a[0])
with open('docs/data/overview.bin','wb') as f:f.write(gzip.compress(json.dumps(overview,separators=(',',':'),ensure_ascii=False).encode(),mtime=0))
