"""Extract OSM geometry for the Việt Trì routing graph and vector map.
Usage: python scripts/extract.py vietnam-latest.osm.pbf region.pkl
"""
import sys, pickle, math, osmium as osm
lat0,lon0 = 21.32274,105.40198
def nearby(p):
    return p.valid() and abs(p.lat-lat0)<0.565 and abs(p.lon-lon0)<0.61
def point(p):
    return (round((p.lat-lat0)*100000),round((p.lon-lon0)*100000))
source=sys.argv[1]
reader=osm.io.Reader(source)
timestamp=reader.header().get('osmosis_replication_timestamp')
reader.close()
nodes={};ways={};relations=[]
for n in osm.FileProcessor(source,osm.osm.NODE).with_filter(osm.filter.KeyFilter('name','name:vi','barrier','amenity','shop','tourism','addr:housenumber','highway')):
    if nearby(n.location):
        nodes[n.id]=(point(n.location), dict(n.tags))
print(timestamp,len(nodes),'tagged nodes',flush=True)
for r in osm.FileProcessor(source,osm.osm.RELATION).with_filter(osm.filter.KeyFilter('restriction','restriction:motorcycle','restriction:motorcar','water','waterway','natural','leisure','landuse')):
    relations.append((dict(r.tags), [(m.type,m.ref,m.role) for m in r.members]))
members={v for t,ms in relations if 'restriction' not in t for k,v,r in ms if k=='w'}
print(len(relations),'candidate relations',flush=True)
stream=osm.FileProcessor(source,osm.osm.NODE|osm.osm.WAY).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY))
for w in stream:
    ns=w.nodes
    if len(ns)<2: continue
    if not nearby(ns[0].location) and not nearby(ns[-1].location):
        if len(ns)<10 or not any(nearby(ns[i].location) for i in range(1,len(ns),9)): continue
    tags=dict(w.tags)
    if w.id not in members and not any(k in tags for k in ('highway','name','water','waterway','natural','leisure','railway','landuse','amenity','shop','addr:housenumber','aeroway')): continue
    ways[w.id]=([(n.ref,point(n.location)) for n in ns if n.location.valid()],tags)
relations=[(t,ms) for t,ms in relations if any(k=='w' and v in ways for k,v,r in ms)]
with open(sys.argv[2],'wb') as f: pickle.dump((timestamp,nodes,ways,relations),f,protocol=5)
print(len(ways),'ways',len(relations),'relations')
