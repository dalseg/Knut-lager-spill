# Lager ../modeller.js av gratismodellene fra Quaternius (CC0): folk, hest, kanon, stridsvogn, våpen, trær og steiner.
# Kjør: python bak.py <mappe med de nedlastede filene>   (trenger «pip install bpy»; filene står i LISENSER.md)
# Hver figur får færre flater, og så lagres hjørnene for 14 bilder: 0-5 løp, 6-8 angrep (skyttere: 6 sikter, 7 skyter), 9 truffet, 10-13 faller.
import bpy,sys,math,json,base64
import numpy as np
from mathutils import Matrix,Vector
RAA=sys.argv[1]; UT={}; SKALA=.8
hx=lambda s:tuple(int(s[i:i+2],16) for i in (1,3,5))
FARGER={'Skin':'#d9a075','Eyebrows':'#3a2418','Hair':'#4a2f1d','Eye':'#1c1420','Black':'#26222e','Grey':'#50525e','DarkBrown':'#4a3426','Brown':'#7a5230','Brown2':'#5a3c24','Hair_Brown':'#3f2818','Hair_White':'#d8d8d8','White':'#e6e0d2','Gold':'#d9a441','Metal':'#98a0ae','Metal_Dark':'#5d6472'}
def les(f):
  bpy.ops.wm.read_factory_settings(use_empty=True); p=f'{RAA}/{f}'
  bpy.ops.import_scene.gltf(filepath=p) if f.endswith('gltf') else bpy.ops.wm.obj_import(filepath=p)
def bildefarge(mat):
  for n in (mat.node_tree.nodes if mat and mat.node_tree else []):
    if n.type=='TEX_IMAGE' and n.image: im=n.image; return np.array(im.pixels[:]).reshape(im.size[1],im.size[0],-1)
def nett(ob,dg,farger):
  """hjørner i verden, trekanter og farge per trekant"""
  ev=ob.evaluated_get(dg); me=ev.to_mesh(); me.calc_loop_triangles(); M=ev.matrix_world; V=np.array([M@v.co for v in me.vertices]).reshape(-1,3)
  T=[tuple(t.vertices) for t in me.loop_triangles]; bil=[bildefarge(m) for m in me.materials]; uv=me.uv_layers.active; C=[]
  for t in me.loop_triangles:
    navn=me.materials[t.material_index].name.split('.')[0] if me.materials else ''; b=bil[t.material_index] if bil else None
    if b is not None and uv: u=sum((uv.data[l].uv for l in t.loops),Vector((0,0)))/3; px=b[int(u.y%1*(b.shape[0]-1)),int(u.x%1*(b.shape[1]-1))][:3]; C.append(tuple(int(255*min(1,v*1.1)) for v in px))
    else: C.append(hx(farger.get(navn) or FARGER.get(navn,'#ff00ff')))
  ev.to_mesh_clear(); return V,T,C
# Løse deler (våpen og hatter): bygges med nesa mot -y
def rør(a,b,r,f,n=6,r2=None):
  a,b=Vector(a),Vector(b); d=(b-a).normalized(); s=d.orthogonal().normalized(); t=d.cross(s); r2=r if r2 is None else r2
  V=[a+(s*math.cos(k*math.tau/n)+t*math.sin(k*math.tau/n))*r for k in range(n)]+[b+(s*math.cos(k*math.tau/n)+t*math.sin(k*math.tau/n))*r2 for k in range(n)]+[a,b]
  T=[]; 
  for k in range(n): j=(k+1)%n; T+=[(k,n+j,n+k),(k,j,n+j),(2*n,j,k),(2*n+1,n+k,n+j)]
  return np.array(V),[tuple(reversed(q)) for q in T] if False else T,[hx(f)]*len(T)
def boks(p,s,f):
  V=np.array([[p[0]+x*s[0]/2,p[1]+y*s[1]/2,p[2]+z*s[2]/2] for x in(-1,1) for y in(-1,1) for z in(-1,1)]); T=[(0,1,3),(0,3,2),(4,6,7),(4,7,5),(0,4,5),(0,5,1),(2,3,7),(2,7,6),(0,2,6),(0,6,4),(1,5,7),(1,7,3)]; return V,T,[hx(f)]*12
def samle(d):
  V=[];T=[];C=[];n=0
  for v,t,c in d: V.append(np.asarray(v,float)); T+=[tuple(i+n for i in q) for q in t]; C+=c; n+=len(v)
  return np.concatenate(V),T,C
def flytt(d,M): v,t,c=d; return np.array([M@Vector(p) for p in v]),t,c
def modell(f,farger={},mål=1,rot=0,maks=None):
  les(f); obs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.name!='Icosphere']; dg=None; tot=sum(len(p.vertices)-2 for o in obs for p in o.data.polygons)
  if maks and tot>maks:
    for o in obs: w=o.modifiers.new('w','WELD'); w.merge_threshold=.0005; m=o.modifiers.new('d','DECIMATE'); m.ratio=maks/tot
  bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); v,t,c=samle([nett(o,dg,farger) for o in obs]); lo,hi=v.min(0),v.max(0)
  v=(v-[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]])*mål/(hi-lo).max(); return flytt((v,t,c),Matrix.Rotation(rot,4,'Z'))
def lagre(navn,rammer,T,C,skala=SKALA):
  """rammer: liste av hjørner. Samme hjørne med to farger blir to hjørner."""
  key={};K=[];F=[];ix=[]
  for q,c in zip(T,C):
    if len(set(q))<3: continue
    for i in q:
      if (i,c) not in key: key[i,c]=len(K); K.append(i); F.append(c)
      ix.append(key[i,c])
  P=[];N=[]; Ti=np.array(T)
  for V in rammer:
    n=np.zeros_like(V); fn=np.cross(V[Ti[:,1]]-V[Ti[:,0]],V[Ti[:,2]]-V[Ti[:,0]])
    for k in range(3): np.add.at(n,Ti[:,k],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; W=V[K]*skala; P.append(np.stack([W[:,0],W[:,2],-W[:,1]],1)); n=n[K]; N.append(np.stack([n[:,0],n[:,2],-n[:,1]],1))
  b=lambda a,t:base64.b64encode(np.array(a).astype(t).tobytes()).decode()
  UT[navn]={'f':len(rammer),'p':b(np.round(np.array(P)*1000),'<i2'),'n':b(np.round(np.array(N)*126),'i1'),'c':b(F,'u1'),'i':b(ix,'<u2')}; print(navn,len(K),'hjørner',len(ix)//3,'trekanter',len(rammer),'bilder')
def folk(fil,farger,ant,plan,hatt=None,våpen=None,vinkel=None,skjul=(),etter=None):
  """plan: 14 x (handling, del av den). hatt: deler i hvilestilling. våpen: deler med grepet i origo. vinkel: grader opp for hvert bilde"""
  les(fil); arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE'); obs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.name not in ('Icosphere','Pistol') and not any(s in o.name for s in skjul)]
  tot=sum(len(p.vertices)-2 for o in obs for p in o.data.polygons)
  for o in obs:
    m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,ant/tot*(1.6 if 'Head' in o.name else 1)); o.modifiers.move(len(o.modifiers)-1,0)
    w=o.modifiers.new('w','WELD'); w.merge_threshold=.0005; o.modifiers.move(len(o.modifiers)-1,0)
  if not arm.animation_data: arm.animation_data_create()
  R=[]
  for k,(h,u) in enumerate(plan):
    a=next(a for a in bpy.data.actions if a.name.split('.')[0]==h or a.name.startswith(h+'_Char')); arm.animation_data.action=a
    if hasattr(arm.animation_data,'action_slot') and a.slots: arm.animation_data.action_slot=a.slots[0]
    fr=a.frame_range[0]+u*(a.frame_range[1]-a.frame_range[0]); bpy.context.scene.frame_set(int(fr),subframe=fr%1); dg=bpy.context.evaluated_depsgraph_get(); d=[nett(o,dg,farger) for o in obs]
    pb=arm.evaluated_get(dg).pose.bones; W=arm.matrix_world
    if hatt: H=W@pb['Head'].matrix@arm.data.bones['Head'].matrix_local.inverted()@W.inverted(); d.append(flytt(hatt,H))
    if våpen: p=W@pb['Wrist.R'].tail; d.append(flytt(våpen,Matrix.Translation(p)@Matrix.Rotation(-math.radians(vinkel[k]),4,'X')))
    v,T,C=samle(d); R.append(etter(v,k) if etter else v)
  return R,T,C
LØP=[('Run',i/6) for i in range(6)]; DØ=[('Death',.2),('Death',.45),('Death',.7),('Death',1)]; TRUFFET=[('HitRecieve',.35)]
stikk=LØP+[('Idle_Sword',0),('Punch_Right',.35),('Punch_Right',.55)]+TRUFFET+DØ; skyt=[('Run_Shoot',i/6) for i in range(6)]+[('Idle_Gun_Pointing',0),('Idle_Gun_Shoot',.2),('Idle_Gun_Pointing',.5)]+TRUFFET+DØ
hugg=LØP+[('Sword_Slash',.15),('Sword_Slash',.35),('Sword_Slash',.55)]+TRUFFET+DØ
V=lambda løp,a,b,c,t=20:[løp]*6+[a,b,c,t,50,20,0,0]
TRE='#8a5a34'
KONE={'Red':'#8a4a6c','LimeGreen':'#6a5a9c'}
gaffel=samle([rør((0,.55,0),(0,-.75,0),.028,TRE),rør((-.17,-.75,0),(.17,-.75,0),.024,'#aeb6c2')]+[rør((x,-.75,0),(x,-1.12,.03),.02,'#c9d1dc',4,.004) for x in(-.17,0,.17)])
stråhatt=samle([rør((0,-.02,1.62),(0,-.02,1.645),.36,'#e0b84e',10,.33),rør((0,-.0,1.64),(0,-.0,1.8),.18,'#e8c45c',9,.13),rør((0,0,1.645),(0,0,1.685),.187,'#a63a2c',9)])
panne=samle([rør((0,.05,0),(0,-.3,0),.025,'#3a2c26'),rør((0,-.48,-.02),(0,-.48,.03),.2,'#3b3d4a',9)])
def hattsyl(z,h,r,r2,f): return rør((0,.0,z),(0,-.0,z+h),r,f,9,r2)
sjako=samle([hattsyl(1.6,.32,.165,.185,'#23202e'),hattsyl(1.6,.045,.18,.18,'#d9a441'),rør((0,-.17,1.74),(0,-.2,1.74),.06,'#d9a441',6),rør((0,-.1,1.88),(0,-.1,2.14),.035,'#c22f38',6,.05),boks((0,-.2,1.6),(.24,.12,.02),'#23202e')])
if __name__=='__main__':
  rifle=modell('Rifle.gltf',mål=1.25,maks=130); print('rifle',rifle[0].min(0),rifle[0].max(0))
  assault=modell('Assault.obj',{'DarkMetal':'#33363f','DarkWood':'#3c3a36','Metal':'#5a5f6a','Black':'#22242b'},.95,maks=130); print('assault',assault[0].min(0),assault[0].max(0))
  sverd=modell('Sword.gltf',mål=1.0,maks=90); print('sverd',sverd[0].min(0),sverd[0].max(0))
  mus=samle([flytt(rifle,Matrix.Translation((0,-.3,-.12))@Matrix.Rotation(math.radians(90),4,'Z')),rør((0,-.9,.05),(0,-1.25,.05),.02,'#dfe6ee',4,.004)]); ass=flytt(assault,Matrix.Translation((0,-.25,-.12))@Matrix.Rotation(math.radians(90),4,'Z')); sab=flytt(sverd,Matrix.Rotation(math.radians(90),4,'X')@Matrix.Translation((0,0,-.12)))
  def ut(n,a,s=SKALA): lagre(n,*a,s)
  ut('bonde',folk('Farmer.gltf',{'LightBlue':'#40669c','Beige':'#c9b27a','Red':'#a8352c','Brown':'#7a5230'},620,stikk,stråhatt,gaffel,V(8,15,2,0)))
  ut('kone',folk('Formal.gltf',KONE,640,stikk,None,panne,V(35,70,20,-10)))
  ut('musket',folk('Suit.gltf',{'Suit':'#2c4aa8','Tie':'#e6e0d2','White':'#e6e0d2','Hair':'#5a3a22'},620,skyt,sjako,mus,V(25,0,8,0)))
  ut('soldat',folk('Soldier.gltf',{'Swat':'#66753c','Black':'#3a4128','Grey':'#4d5a30','Brown':'#4a3f2c'},700,skyt,samle([hattsyl(1.6,.14,.19,.17,'#59692f'),hattsyl(1.74,.07,.17,.08,'#59692f'),hattsyl(1.585,.03,.215,.2,'#46552a')]),ass,V(15,0,8,0)))
  skjold=samle([boks((-.25,-.22,.25),(.62,.05,1.0),'#41618c'),boks((-.25,-.25,.52),(.46,.03,.2),'#a9d4ee'),boks((-.25,-.25,.05),(.46,.03,.12),'#e6e0d2')])
  ut('skjold',folk('Swat.gltf',{'Swat':'#34415f','Swat_Black':'#242a3a','Visor':'#8fc4e8','Grey':'#3f465a','DarkBrown':'#2b2a33'},700,stikk,None,skjold,V(0,0,0,0,0)))
  ut('menneske',folk('Farmer.gltf',{'LightBlue':'#2f5f8a','Beige':'#c9b27a','Red':'#a8352c'},800,[('Wave',i/6) for i in range(6)]))
  # Rytter: hesten galopperer, og mannen sitter på ryggen
  hest=folk('Horse.gltf',{'Main':'#8a5532','Main_Dark':'#5e3820','Main_Light':'#b07a4c','Hooves':'#2d2622','Hair':'#2a211f','Muzzle':'#3d2a22','Eye_White':'#efe9dd','Eye_Black':'#15101a'},560,[('Gallop',i/6) for i in range(6)]+[('Gallop',.1),('Gallop',.3),('Gallop',.5),('Idle_HitReact1',.4),('Death',.25),('Death',.5),('Death',.75),('Death',1)])
  h=[v*.36 for v in hest[0]]; mann=folk('Suit.gltf',{'Suit':'#b32d35','Tie':'#d9a441','White':'#e6e0d2','Hair':'#3a2418'},460,[('Idle_Sword',0)]*6+[('Sword_Slash',.15),('Sword_Slash',.35),('Sword_Slash',.55),('HitRecieve',.4)]+[('Death',.2),('Death',.45),('Death',.7),('Death',1)],sjako,sab,V(60,80,20,-20),skjul=('Legs','Feet'))
  print('hest',h[0].min(0),h[0].max(0)); lår=samle([rør((s*.1,.0,.95),(s*.3,-.22,.82),.1,'#e6e0d2',6,.085) for s in(-1,1)]+[rør((s*.3,-.22,.84),(s*.32,-.12,.38),.085,'#26222e',6,.07) for s in(-1,1)])
  R=[]
  for k in range(14):
    sitt=[.33,.38,.42,.42,.38,.34][k] if k<6 else .36 if k<10 else 0; m=mann[0][k]+[0 if k<10 else .5,.1,sitt]; l=lår[0]+[0,.1,sitt] if k<10 else lår[0]*0+[0,0,.1]; R.append(np.concatenate([h[k],m,l]))
  v,T,C=samle([(h[0],hest[1],hest[2]),(mann[0][0],mann[1],mann[2]),lår]); ut('rytter',(R,T,C))
  # Sjefene
  tank=modell('Tank.obj',{'Main':'#66753c','Main_Dark':'#48552b','Main_Details':'#33363f','Main_Light':'#8a9a55','Wheels':'#2a2a30'},3,math.radians(-90),maks=1300); print('tank',tank[0].min(0),tank[0].max(0)); lagre('tanks',[tank[0]],*tank[1:],1)
  kanon=modell('Cannon.gltf',mål=2,rot=math.radians(-90),maks=900); print('kanon',kanon[0].min(0),kanon[0].max(0)); jern=[max(abs(kanon[0][i][0]) for i in t)<.33 and min(kanon[0][i][2] for i in t)>.45 for t in kanon[1]]; lagre('kanon',[kanon[0]],kanon[1],[hx('#474a57') if j else hx('#7d5232') if max(abs(kanon[0][i][0]) for i in t)<.6 else hx('#5d3c26') for j,t in zip(jern,kanon[1])],1)
  hjul=lambda x,y,r,b:[rør((x-b/2,y,r),(x+b/2,y,r),r,'#26242c',12),rør((x-b/2-.02,y,r),(x+b/2+.02,y,r),r*.5,'#e0b84e',8)]
  tr=[boks((0,-.65,.85),(.62,1.3,.55),'#b5322b'),boks((0,-.65,1.15),(.5,1.25,.08),'#8e2520'),boks((0,-1.32,.82),(.5,.06,.44),'#2e2c36'),boks((0,.35,.75),(.9,.9,.4),'#8e2520'),boks((0,.62,1.2),(.5,.1,.5),'#2e2c36'),rør((.18,-.8,1.1),(.18,-.8,1.75),.05,'#2e2c36'),boks((-.62,.45,1.2),(.36,1.0,.07),'#b5322b'),boks((.62,.45,1.2),(.36,1.0,.07),'#b5322b')]
  for s in(-1,1): tr+=hjul(s*.66,.45,.62,.32)+hjul(s*.48,-1.0,.36,.2)+[rør((s*.2,-1.33,.98),(s*.2,-1.38,.98),.08,'#fff0b0',8)]
  b=folk('Farmer.gltf',{'LightBlue':'#40669c','Beige':'#c9b27a','Red':'#a8352c'},400,[('Idle_Gun_Pointing',0)],stråhatt,skjul=('Feet','Pants')); tr.append((b[0][0]+[0,.38,.15],b[1],b[2])); v,T,C=samle(tr); lagre('traktor',[v],T,C,1)
  # Natur
  for n,f,fa,m,k in [('tre','Tre.obj',{'Wood':'#5b4a48'},4.2,420),('busk','Busk.obj',{'Green':'#3f6b3c'},1.1,120),('stein','Stein.obj',{'Rock':'#77808f'},1.1,60),('stubbe','Stubbe.obj',{'Green':'#4f7a3f','Wood':'#6a4a35','LightWood':'#b98f60'},.8,90),('gress','Gress.obj',{'Green':'#5f8f4a'},.7,40)]:
    q=modell(f,fa,m,maks=k); lagre(n,[q[0]],*q[1:],1)
  open(__file__.rsplit('/',1)[0]+'/../modeller.js','w').write('// Laget av blender/bak.py av gratismodeller fra Quaternius (CC0). Ikke rediger for hånd.\nexport const DATA='+json.dumps(UT,separators=(',',':'))+';\n')
