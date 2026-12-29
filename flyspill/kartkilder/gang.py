# Lager gangveiene som folk og hunder går på (window.OSLO.gang i ../kartdata.js). Kjøres etter lag.py, i samme mappe som *.parquet.
# Bruk: python gang.py sti/til/kartdata.js
import sys,json,math
import pyarrow.parquet as pq
from shapely import wkb
from shapely.ops import transform,unary_union,linemerge
from shapely.geometry import Polygon
def L(n): return pq.read_table(n+'.parquet').to_pylist()
def G(x): return transform(lambda lo,la,*_:((lo-10.738)*33464.6,-(la-59.926)*66792),wkb.loads(x['geometry']))
fil=sys.argv[1]; linjer=[l for l in open(fil).read().split('\n') if l and not l.startswith('window.OSLO.gang=')]
K=json.loads(linjer[1][len('window.OSLO='):].rstrip(';')); hus=[]
for h in K['hus']:
  x=y=0; c=[]
  for a,b in zip(h[6][::2],h[6][1::2]): x+=a; y+=b; c.append((x/10,y/10))
  hus.append(Polygon(c).buffer(0))
hus=unary_union(hus).buffer(1.2)
parker=unary_union([g for g in (G(x) for x in L('land_use') if x['class'] in('park','village_green','cemetery','recreation_ground')) if g.area>900]).buffer(1.5)
veier=[G(x) for x in L('segment') if x['class'] in('footway','path','pedestrian')]
x0,z0,x1,z1=K['omr']
bil=unary_union([G(x).buffer(6) for x in L('segment') if x['class'] in('trunk','primary','secondary','tertiary','residential','unclassified','living_street')]) # ikke gå oppå veier og parkerte biler
m=unary_union(veier).intersection(parker).difference(hus).difference(bil); m=linemerge(m) if m.geom_type!='LineString' else m
ut=[]
for g in getattr(m,'geoms',[m]):
  g=g.simplify(.3)
  if g.length<22 or any(math.hypot(x,z)>520 or not(x0+20<x<x1-20 and z0+20<z<z1-20) for x,z in g.coords): continue
  o=[];p=q=0
  for x,z in g.coords: X,Z=round(x*10),round(z*10); o+=[X-p,Z-q]; p,q=X,Z
  ut.append(o)
print(len(ut),'gangveier',round(sum(g.length for g in getattr(m,'geoms',[m]))),'enheter')
open(fil,'w').write('\n'.join(linjer)+'\nwindow.OSLO.gang='+json.dumps(ut,separators=(',',':'))+';\n')
