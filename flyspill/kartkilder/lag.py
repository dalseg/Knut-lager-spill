import math,json,base64,random,numpy as np,pyarrow.parquet as pq,shapely,shapely.wkb as W,zlib
from shapely.geometry import *; from shapely.ops import transform,linemerge; from shapely.strtree import STRtree; from shapely import affinity
from PIL import Image,ImageDraw
from scipy.ndimage import map_coordinates,gaussian_filter
random.seed(4)
LO,LA=10.738,59.9260; S=.6; V=.75
MX=math.cos(math.radians(LA))*111320*S; MZ=111320*S
X=lambda lo:(np.asarray(lo)-LO)*MX; Zf=lambda la:-(np.asarray(la)-LA)*MZ
B0,B1=float(X(10.7205)),float(X(10.7575)); D0,D1=float(Zf(59.9365)),float(Zf(59.9155))
R=box(B0,D0,B1,D1); print('omraade',B0,D0,B1,D1)
def L(n): return pq.read_table(n+'.parquet').to_pylist()
def G(x):
  g=transform(lambda a,b,c=None:(X(a),Zf(b)),W.loads(x['geometry'])); return g if g.is_valid else g.buffer(0)
nm=lambda x:(x.get('names') or {}).get('primary')
# --- terreng
n=2**14; q=np.load('hoyde.npz'); H=gaussian_filter(q['H'],1.0)
def el(x,z):
  lo=np.asarray(x)/MX+LO; la=np.radians(-np.asarray(z)/MZ+LA)
  return map_coordinates(H,[((1-np.arcsinh(np.tan(la))/np.pi)/2*n-q['y0'])*256-.5,((lo+180)/360*n-q['x0'])*256-.5],order=1)
NX,NZ=208,236; gx=np.linspace(B0,B1,NX); gz=np.linspace(D0,D1,NZ); E=el(*np.meshgrid(gx,gz)); E0=E.min(); T=((E-E0)*V*10).round().astype('<u2'); print('hoyder',E.min(),E.max())
# --- veier
seg=L('segment'); VB=dict(trunk=15,primary=13,secondary=11,tertiary=9.5,residential=8,unclassified=8,living_street=6,pedestrian=7,service=4.2,track=2.5,cycleway=2.6,footway=2.2,path=1.8,steps=2.4,unknown=2.6)
def flagg(x):
  f=[a for r in (x.get('road_flags') or [])+(x.get('rail_flags') or []) for a in (r['values'] or [])]; return 'is_tunnel' in f or any((r['value'] or 0)<0 for r in (x.get('level_rules') or []))
veier=[];spor=[];kjor=[]
for s in seg:
  if flagg(s): continue
  g=G(s)
  if s['subtype']=='rail':
    if s['class']=='tram': spor.append(g)
    continue
  if g.intersects(R): veier.append((s['class'],g,nm(s)))
gater=[(g,k) for c,g,k in veier if k and c in('trunk','primary','secondary','tertiary','residential','unclassified','living_street','pedestrian')]; gt=STRtree([g for g,_ in gater])
use=L('land_use'); land=L('land'); vann=[G(w) for w in L('water') if w['class'] not in('ocean','stream','ditch','drain','fish_pass','waterfall')]; vann=[v for v in vann if v.geom_type.endswith('Polygon') and v.area>8]
# --- kart
PH=4096; pp=PH/(D1-D0); PW=round((B1-B0)*pp); print('kart',PW,PH)
C=dict(gaard='#a3ad84',gress='#7fae52',park='#74a84a',skog='#5f9440',grav='#86a865',bane='#5aa84c',lop='#c8603f',lek='#d9b77c',torg='#cdbfa6',fortau='#bdb6a8',vei='#77777c',gang='#d6c7a3',vann='#4a9ccb',bed='#d987a6',jord='#9a7044',strek='#f2ede0',skinne='#4b4a50',skole='#c2b295')
pal=list(C); im=Image.new('P',(PW,PH),0); im.putpalette(sum([list(bytes.fromhex(C[k][1:])) for k in pal],[])); dr=ImageDraw.Draw(im); ix={k:i for i,k in enumerate(pal)}
P=lambda c:[((x-B0)*pp,(z-D0)*pp) for x,z,*_ in c]
def fyll(g,k):
  for p in getattr(g,'geoms',[g]):
    if p.geom_type=='Polygon' and p.area>0:
      p=p.intersection(R.buffer(5))
      for p in getattr(p,'geoms',[p]):
        if p.geom_type!='Polygon' or p.is_empty: continue
        if p.interiors:
          m=Image.new('1',(PW,PH),0); d=ImageDraw.Draw(m); d.polygon(P(p.exterior.coords),fill=1); [d.polygon(P(i.coords),fill=0) for i in p.interiors]; im.paste(ix[k],(0,0),m)
        else: dr.polygon(P(p.exterior.coords),fill=ix[k])
UK=dict(park='park',village_green='park',grass='gress',garden='gress',cemetery='grav',recreation_ground='gress',pitch='bane',track='lop',playground='lek',flowerbed='bed',pedestrian='torg',plaza='torg',school='skole',kindergarten='lek',farmland='jord',allotments='jord',stadium='torg',farmyard='gaard',traffic_island='gress')
orden=['school','farmyard','park','village_green','recreation_ground','cemetery','garden','allotments','farmland','stadium','plaza','pedestrian','grass','kindergarten','playground','track','pitch','flowerbed','traffic_island']
A={k:[] for k in orden}
for u in use:
  if u['class'] in A:
    g=G(u)
    if g.area<4e5: A[u['class']].append(g)
for k in orden:
  if k in('grass','kindergarten','playground','track','pitch','flowerbed','traffic_island','pedestrian','plaza'): continue
  for g in A[k]: fyll(g,UK[k])
for w in land:
  if w['class'] in('wood','scrub','grassland'):
    g=G(w)
    if g.area<2e5: fyll(g,'skog')
for v in vann: fyll(v,'vann')
def strek(g,b,k):
  for l in getattr(g,'geoms',[g]):
    c=P(l.coords); w=max(1,round(b*S*pp)); dr.line(c,fill=ix[k],width=w,joint='curve'); r=w/2
    if w>3: [dr.ellipse((x-r,y-r,x+r,y+r),fill=ix[k]) for x,y in (c[0],c[-1])]
bil=[v for v in veier if v[0] in('trunk','primary','secondary','tertiary','residential','unclassified','living_street')]
for c,g,k in bil: strek(g,VB[c]+6,'fortau')
for k in ('plaza','pedestrian','grass'):
  for g in A[k]:
    if g.geom_type.endswith('Polygon'): fyll(g,UK[k])
for c,g,k in veier:
  if c in('footway','path','steps','unknown','cycleway','track'): strek(g,VB[c],'gang')
  if c=='pedestrian': strek(g,VB[c],'torg')
for c,g,k in veier:
  if c=='service': strek(g,VB[c],'vei')
for c,g,k in bil: strek(g,VB[c],'vei')
for k in ('kindergarten','playground','track','pitch','flowerbed','traffic_island'):
  for g in A[k]:
    if g.geom_type.endswith('Polygon'): fyll(g,UK[k])
for c,g,k in bil:
  if c in('primary','secondary','trunk','tertiary') and g.geom_type=='LineString':
    d=3
    while d<g.length-3: a=g.interpolate(d);b=g.interpolate(d+1.8); dr.line(P([a.coords[0],b.coords[0]]),fill=ix['strek'],width=2); d+=5
btre=STRtree([g for _,g,_ in bil])
for i in L('infrastructure'):
  if i['class']=='crossing':
    p=G(i)
    if p.geom_type!='Point' or not R.contains(p): continue
    j=btre.nearest(p); c,g,_=bil[j]
    if g.distance(p)>1.5: continue
    d=g.project(p); a=g.interpolate(max(0,d-1)); b=g.interpolate(d+1); dx,dz=b.x-a.x,b.y-a.y; l=math.hypot(dx,dz) or 1; dx/=l;dz/=l; w=VB[c]*S/2
    t=-w+.4
    while t<w-.2: q0=(p.x-dz*t-dx*.9,p.y+dx*t-dz*.9); q1=(p.x-dz*t+dx*.9,p.y+dx*t+dz*.9); dr.line(P([q0,q1]),fill=ix['strek'],width=max(1,round(.35*pp))); t+=.75
for g in spor:
  if g.intersects(R):
    for l in getattr(g,'geoms',[g]):
      for o in(-.42,.42):
        k=l.parallel_offset(abs(o),'left' if o<0 else 'right')
        for m in getattr(k,'geoms',[k]):
          if len(m.coords)>1: dr.line(P(m.coords),fill=ix['skinne'],width=1)
im.save('ut/kart.png',optimize=True)
# --- hus
NAVN={'Det kongelige slott':'Slottet','Litteraturhuset':'Litteraturhuset','Bislet Bad & Trening':'Bislet Bad','St. Hanshaugen Studentby':'St. Hanshaugen studentby','Gamle Aker kirke':'Gamle Aker kirke','Mathallen':'Mathallen','Sankt Olav domkirke':'St. Olav domkirke','Trefoldighetskirken':'Trefoldighetskirken','Fagerborg kirke':'Fagerborg kirke','Tårnhuset':'Tårnhuset på St. Hanshaugen','Lovisenberg diakonale sykehus':'Lovisenberg sykehus','Lovisenberg kirke':'Lovisenberg kirke','Kunstnernes hus':'Kunstnernes hus','Markus kirke':'Markus kirke','Synagogen for Det mosaiske trossamfunn i Oslo':'synagogen','Historisk museum':'Historisk museum','Nasjonalgalleriet':'Nasjonalgalleriet','Grünerløkka studenthus':'studenthuset i siloen','Iladalen kirke':'Iladalen kirke','Kulturkirken Jakob':'Jakobskirken','Vulkan flerbrukshall':'Vulkan-hallen','Grotten':'Grotten','Studenterhjemmet':'Studenterhjemmet','Fredshuset':'Fredshuset','Teknologihuset':'Teknologihuset'}
b=L('building'); deler={}
for p in L('building_part'):
  if not p['is_underground']: deler.setdefault(p['building_id'],[]).append(p)
KL={'apartments':17,'house':7.5,'semidetached_house':7.5,'terrace':7.5,'garage':2.8,'garages':2.8,'shed':2.6,'roof':3.5,'office':17,'church':12,'cathedral':14,'school':13,'university':14,'hospital':16,'kindergarten':6,'kiosk':3,'greenhouse':3,'shelter':2.6,'service':3}
VEGG=dict(ap=['#d9a441','#d98f6c','#e6cfa0','#c9b48f','#a8b39a','#b5563f','#e4d9c3','#c7a07e','#cf7f5f','#9fb0b5','#dcbf73','#b98a5e'],tre=['#f1ece0','#e3b94f','#b23a2e','#e9dcb8','#8fa7b0','#c98b3e','#f1ece0'],kon=['#b9b6ae','#a65c45','#8f9aa3','#cfc6b4','#7d8a94'],kirke=['#b9ad99'],teg=['#a9523c'])
TAK=dict(ap=['#8f4634','#5a5560','#6b4a3d','#4f5b63','#9c5138'],tre=['#8f4634','#4b4b52','#6b4a3d'],kon=['#7f7c78','#6a6d72'],kirke=['#5c9a86','#4f565e'])
fv=[];fi={}
def fk(h):
  if h not in fi: fi[h]=len(fv); fv.append(h)
  return fi[h]
def rett(p):
  r=p.minimum_rotated_rectangle
  if r.geom_type!='Polygon' or p.area/r.area<.8 or p.interiors: return None
  c=list(r.exterior.coords)[:4]; a=math.dist(c[0],c[1]); d=math.dist(c[1],c[2]); return (c,a,d) if a>=d else (c[1:]+c[:1],d,a)
def ren(p):
  p=p.simplify(.18); p=shapely.set_precision(p,.05) if p.is_valid else p
  if p.geom_type!='Polygon':
    g=[x for x in getattr(p,'geoms',[]) if x.geom_type=='Polygon']; p=max(g,key=lambda x:x.area) if g else None
  return p
def lin(c):
  c=[(round(x*10),round(z*10)) for x,z in c]; o=[c[0][0],c[0][1]]; [o.extend((q[0]-r[0],q[1]-r[1])) for r,q in zip(c,c[1:])]; return o
hus=[];flat=[]
def ut(p,h,h0,shape,rh,ty,vf,tf,hid):
  p=ren(p)
  if p is None or p.area<2: return
  p=orient(p); ext=list(p.exterior.coords)[:-1]
  if len(ext)<3: return
  hull=[lin(list(i.coords)[:-1]) for i in p.interiors if Polygon(i).area>6]
  tak=[0]; rk=rett(p)
  if shape in('gabled','hipped','half_hipped','saltbox','gambrel','mansard','pyramidal') or shape is None and ty in(0,1,4):
    if shape=='pyramidal': tak=[3,round((rh or 5)*V*10)]
    elif rk and rk[2]*1.0<17 and (shape or ty in(1,4) or len(ext)<=6):
      c,a,d=rk; r=(rh*V if rh else min(d*.5*(.95 if ty else .75),5)); ins=0 if shape!='hipped' and ty!=9 else d*.45; m=lambda u,v,t:(u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t); e0=m(c[1],c[2],.5); e1=m(c[3],c[0],.5); f=ins/a; tak=[1,round(r*10),lin(c),lin([m(e1,e0,f),m(e0,e1,f)])]
    else:
      for d in(3.2,2.4,1.7,1.1):
        q=p.buffer(-d,join_style=2,mitre_limit=20)
        if q.geom_type=='Polygon' and not q.is_empty and len(q.exterior.coords)==len(p.exterior.coords) and len(q.interiors)==len(p.interiors) and len(hull)==len(p.interiors):
          def par(o,i):
            o=list(o.coords)[:-1]; i=list(i.coords)[:-1]
            if len(i)!=len(o): return None
            k=min(range(len(i)),key=lambda s:sum(math.dist(o[j],i[(j+s)%len(i)]) for j in range(len(i)))); i=i[k:]+i[:k]; return i if max(math.dist(u,v) for u,v in zip(o,i))<d*3.2 else None
          q=orient(q); pr=[par(p.exterior,q.exterior)]+[par(o,i) for o,i in zip(p.interiors,q.interiors)]
          if all(pr): tak=[2,round(min(d*1.05,3)*10)]+[lin(c) for c in pr]; break
  hus.append([hid,ty,round(h*V*10),round(h0*V*10),fk(vf),fk(tf),lin(ext),hull,tak])
from shapely.geometry.polygon import orient
hid=0; info=[]
stad=box(0,0,0,0)
for u in use:
  if u['class']=='stadium': stad=G(u)
for x in b:
  if x['is_underground']: continue
  g=G(x); c=g.representative_point()
  if not R.buffer(-2).contains(c): continue
  for g in getattr(g,'geoms',[g]):
    if g.geom_type!='Polygon': continue
    k=x['class'] or 'apartments'; m2=g.area/S/S; N=nm(x)
    h=x['num_floors']*3.15+.8 if x['num_floors'] and k not in('church','cathedral') and not N=='Grünerløkka studenthus' else x['height'] or (KL.get(k,12) if x['class'] else (3 if m2<60 else 12))
    j=gt.nearest(c); gate=gater[j][1]
    rnd=random.Random(gate+str(round(c.x/9))); 
    ty=0 if k in('apartments','residential','dormitory','hotel') and h>8.5 else 1 if h<=11 and k in('house','semidetached_house','terrace','apartments','residential','kindergarten') else 3 if k in('garage','garages','shed','roof','shelter','service','greenhouse','kiosk') else 4 if k in('church','cathedral') else 2
    if ty==2 and rnd.random()<.45 and h<24: ty=0
    vk=['ap','tre','kon','kon','kirke'][ty]; vf=rnd.choice(VEGG[vk]); tf=rnd.choice(TAK[vk if vk!='kirke' else 'kirke'])
    if N=='Det kongelige slott': vf,tf='#ecd9a0','#5f7a72'
    if N in('Lovisenberg kirke','Mathallen','Markus kirke','Trefoldighetskirken','Sankt Olav domkirke','Iladalen kirke','Lovisenberg diakonale sykehus'): vf='#a9523c'
    if N=='Gamle Aker kirke': vf,tf='#c4bba9','#5a5560'
    if gate in('Telthusbakken','Damstredet') and ty==1: vf=rnd.choice(VEGG['tre'][:5])
    navn=NAVN.get(N) or (f'huset i {gate}'); info.append([navn,round(c.x*10),round(c.y*10),1 if N in NAVN else 0]); D=deler.get(x['id'])
    if x['has_parts'] and D:
      for p in D:
        pg=G(p); 
        for pg in getattr(pg,'geoms',[pg]):
          if pg.geom_type!='Polygon': continue
          rh=p['roof_height'] or 0; hh=p['height'] or (p['num_floors']*3.2 if p['num_floors'] else h); sh=p['roof_shape']
          if sh in('dome','onion','round','cone'): sh='pyramidal'
          if sh and sh!='flat' and not rh: rh=min(7,math.sqrt(pg.area)*.7)
          ut(pg,max(2,hh-(rh if sh and sh!='flat' else 0)),p['min_height'] or 0,sh or 'flat',rh,ty,vf,tf,hid)
    else:
      sh=x['roof_shape']; rh=x['roof_height']; 
      if sh=='flat' or ty in(2,3) and not sh: sh='flat'
      ut(g,max(2,h-(rh or 0)),0,sh,rh,ty,vf,tf,hid)
    hid+=1
print('hus',hid,len(hus),'tak',{k:sum(1 for x in hus if x[8][0]==k) for k in range(4)})
# --- traer og lykter
bt=STRtree([G(x) for x in b if not x['is_underground']]); tr=[]
def tre(x,z,s=None):
  p=Point(x,z)
  if R.buffer(-3).contains(p) and not len(bt.query(p,predicate='within')) and not stad.contains(p): tr.append((round(x*10),round(z*10),round((s or random.uniform(.75,1.25))*100)))
for t in land:
  if t['class']=='tree': g=G(t); tre(g.x,g.y)
  if t['class']=='tree_row':
    g=G(t); d=0
    while d<g.length: p=g.interpolate(d); tre(p.x,p.y); d+=5
  if t['class']=='wood':
    g=G(t)
    if g.area<2e5:
      a=g.intersection(R); k=int(a.area/75); x0,y0,x1,y1=a.bounds if not a.is_empty else(0,0,0,0)
      for _ in range(k*3):
        p=Point(random.uniform(x0,x1),random.uniform(y0,y1))
        if a.contains(p): tre(p.x,p.y,random.uniform(.8,1.4)); k-=1
        if k<=0: break
for g in A['cemetery']:
  a=g.intersection(R); n0=sum(1 for t in tr if a.contains(Point(t[0]/10,t[1]/10))); k=int(a.area/150)-n0; x0,y0,x1,y1=a.bounds if not a.is_empty else (0,0,0,0)
  for _ in range(max(0,k)*2):
    p=Point(random.uniform(x0,x1),random.uniform(y0,y1))
    if a.contains(p) and k>0: tre(p.x,p.y); k-=1
print('traer',len(tr))
lys=[(round(g.x*10),round(g.y*10)) for i in L('infrastructure') if i['class']=='street_lamp' for g in[G(i)] if g.geom_type=='Point' and R.contains(g)]
# --- trikk og bilruter
gl=[G(s) for s in seg if s['subtype']=='rail' and nm(s)=='Gaustadlinjen']; 
def pt(lo,la): return Point(float(X(lo)),float(Zf(la)))
def retn(l,a): c=list(l.coords); return c if math.dist(c[0],a.coords[0])<math.dist(c[-1],a.coords[0]) else c[::-1]
kort=min([l for l in gl if l.length<700*S and l.length>300*S],key=lambda l:l.length); lang=min([l for l in gl if l.length>1200*S],key=lambda l:l.length)
k1=retn(kort,pt(10.7264,59.923)); k2=retn(lang,pt(10.7309,59.9253)); tk=LineString(k1+k2).intersection(R.buffer(-6)); tk=tk if tk.geom_type=='LineString' else max(tk.geoms,key=lambda l:l.length); print('trikk',tk.length)
ruter=[]
for navn in('Ullevålsveien','Pilestredet','Waldemar Thranes gate','Kirkeveien','Maridalsveien','Bogstadveien','Hegdehaugsveien','Akersbakken','Thereses gate','Geitmyrsveien','Uelands gate','Colletts gate'):
  ls=[g for g,k in gater if k==navn]; 
  if not ls: continue
  m=linemerge(MultiLineString([l for g in ls for l in getattr(g,'geoms',[g])])); m=max(getattr(m,'geoms',[m]),key=lambda l:l.length).intersection(R.buffer(-8)); m=max(getattr(m,'geoms',[m]),key=lambda l:l.length)
  if m.length>90: ruter.append([navn,lin(m.simplify(.3).coords)])
print([(r[0]) for r in ruter])
park=[]
for c,g,k in bil:
  if c in('residential','living_street') and g.geom_type=='LineString':
    d=6
    while d<g.length-6:
      if random.random()<.33:
        a=g.interpolate(d-.5);b2=g.interpolate(d+.5); dx,dz=b2.x-a.x,b2.y-a.y; s=random.choice((-1,1))*VB[c]*S*.36; l=math.hypot(dx,dz) or 1; x,z=(a.x+b2.x)/2-dz/l*s,(a.y+b2.y)/2+dx/l*s
        if R.buffer(-3).contains(Point(x,z)): park.append((round(x*10),round(z*10),round(math.atan2(-dz,dx)*100)))
      d+=3.4
print('parkert',len(park))
st=[g for k in('pitch','track') for g in A[k] if g.intersects(stad)]; print('stadion',stad.bounds,[ (round(g.area),[round(v) for v in g.bounds]) for g in st]); tur=max(st,key=lambda g:g.area)
data=dict(omr=[B0,D0,B1,D1],terr=[NX,NZ,base64.b64encode(T.tobytes()).decode()],farger=fv,hus=hus,info=info,traer=sum(map(list,tr),[]),lys=sum(map(list,lys),[]),trikk=lin(tk.simplify(.1).coords),ruter=ruter,park=sum(map(list,park),[]),stadion=lin(list(stad.exterior.coords)[:-1]) if stad.geom_type=='Polygon' else None)
open('ut/kartdata.js','w').write('// Kartdata: © OpenStreetMap-bidragsytere (ODbL) via Overture Maps. Terreng: © Kartverket (CC BY 4.0).\nwindow.OSLO='+json.dumps(data,separators=(',',':'),ensure_ascii=False)+';\n')
import os; print({f:os.path.getsize('ut/'+f) for f in os.listdir('ut')})
v=im.convert('RGB'); d=ImageDraw.Draw(v)
for h in hus:
  c=np.cumsum(np.array(h[6]).reshape(-1,2),0)/10; d.polygon(P(c),fill=fv[h[5]])
for x,z,s in tr: d.ellipse([(x/10-B0)*pp-4,(z/10-D0)*pp-4,(x/10-B0)*pp+4,(z/10-D0)*pp+4],fill='#2f6b3a')
v.resize((1600,round(1600*PH/PW))).save('oversikt.jpg',quality=85)
