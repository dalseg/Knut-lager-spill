# Lager flyene, bilene og trikken i Blender og skriver ../modeller.js. Kjør: python modeller.py
# Blender: x = høyre, y = framover, z = opp. Spillet: x = høyre, y = opp, z = bakover (nesa mot -z).
import bpy,bmesh,math,json,base64,sys
import numpy as np
from mathutils import Vector
RØD,MØRKRØD=(.86,.20,.17),(.66,.13,.12); LAPP=(.93,.82,.66); GRÅ=(.62,.66,.70); MØRK=(.17,.17,.20); HVIT=(.95,.95,.93); BLÅ=(.19,.52,.82); GULL=(.96,.73,.12); GUL=(.97,.77,.10); GLASS=(.62,.85,.94); LÆR=(.48,.30,.18); LÆRM=(.30,.18,.11); HUD=(.98,.80,.65); HÅR=(.93,.74,.36); SKJERF=(.85,.16,.15)
def ny(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mal(ob,f):
  """f(senter,normal)->farge, eller en fast farge. Lagres per flate."""
  me=ob.data; a=me.color_attributes.get('F') or me.color_attributes.new('F','FLOAT_COLOR','CORNER')
  for p in me.polygons:
    c=f(ob.matrix_world@p.center,p.normal) if callable(f) else f
    for l in p.loop_indices: a.data[l].color=(*c,1)
  return ob
def fra(verts,faces,navn='d',glatt=0,farge=GRÅ,bevel=0,speil=False,vinkel=40):
  me=bpy.data.meshes.new(navn); me.from_pydata(verts,[],faces); me.update(); ob=bpy.data.objects.new(navn,me); bpy.context.collection.objects.link(ob)
  bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
  if bevel: m=ob.modifiers.new('b','BEVEL'); m.width=bevel; m.segments=2; m.limit_method='ANGLE'; m.angle_limit=math.radians(35)
  if glatt: m=ob.modifiers.new('s','SUBSURF'); m.levels=glatt
  ferdig(ob); mal(ob,farge); return ob
def ferdig(ob):
  bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data=me; return ob
def skrog(snitt,n=16,farge=RØD,glatt=1,potens=2.0,**k):
  """snitt: (y,z,halvbredde,halvhøyde) fra hale til nese"""
  v=[];f=[]
  for y,z,b,h in snitt:
    for i in range(n):
      a=2*math.pi*i/n; c,s=math.cos(a),math.sin(a); v.append((b*math.copysign(abs(c)**(2/potens),c),y,z+h*math.copysign(abs(s)**(2/potens),s)))
  for r in range(len(snitt)-1):
    for i in range(n): f.append((r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i))
  f.append(tuple(range(n))); f.append(tuple((len(snitt)-1)*n+i for i in range(n))); return fra(v,f,glatt=glatt,farge=farge,**k)
def vinge(spenn,rot,tupp,pil,tykk,y,z,dihedral=.0,farge=RØD,rund=True,x0=0,side=None,ret='h'):
  """Vinge med profil. rot/tupp er korder. side=None gir begge."""
  prof=[(.5,0),(.38,.55),(.12,1),(-.22,.62),(-.5,.06),(-.22,-.35),(.12,-.5),(.38,-.35)]; ut=[]
  st=[(0,1),(.35,1),(.7,1),(.88,.97),(.96,.82),(1.0,.5)] if rund else [(0,1),(.5,1),(.97,1),(1,.9)]
  for sd in ([1,-1] if side is None else [side]):
    v=[];f=[];n=len(prof)
    for t,k in st:
      ko=(rot+(tupp-rot)*t)*k
      for a,b in prof:
        s=x0+spenn*t; q=(y-pil*t+a*ko); h=b*tykk*(1-.45*t)*(.55+.45*k)
        v.append((sd*s,q,z+dihedral*t+h) if ret=='h' else (h,q,z+s))
    for r in range(len(st)-1):
      for i in range(n): f.append((r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i))
    f.append(tuple(range(n))); f.append(tuple((len(st)-1)*n+i for i in range(n))); ut.append(fra(v,f,glatt=1,farge=farge))
    if ret=='v': break
  return ut
def kule(p,r,farge,sub=2,skala=(1,1,1)):
  bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=p); o=bpy.context.object; o.scale=[r*s for s in skala]; bpy.ops.object.transform_apply(location=False,scale=True); return mal(o,farge)
def syl(p,r,h,farge,akse='z',n=14,r2=None):
  bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=h,location=p); o=bpy.context.object
  if akse=='y': o.rotation_euler=(-math.pi/2,0,0)
  if akse=='x': o.rotation_euler=(0,math.pi/2,0)
  bpy.ops.object.transform_apply(location=False,rotation=True); return mal(o,farge)
def boks(p,s,farge,bevel=.0,rot=(0,0,0)):
  bpy.ops.mesh.primitive_cube_add(size=1,location=p); o=bpy.context.object; o.scale=s; o.rotation_euler=rot; bpy.ops.object.transform_apply(location=False,scale=True,rotation=True)
  if bevel: m=o.modifiers.new('b','BEVEL'); m.width=bevel; m.segments=2; ferdig(o)
  return mal(o,farge)
def rør(punkt,r,farge,n=8):
  cu=bpy.data.curves.new('r','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=max(1,n//4); s=cu.splines.new('POLY'); s.points.add(len(punkt)-1)
  for q,p in zip(s.points,punkt): q.co=(*p,1)
  cu.use_fill_caps=True; o=bpy.data.objects.new('r',cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); q=bpy.data.objects.new('r',me); bpy.context.collection.objects.link(q); bpy.data.objects.remove(o); return mal(q,farge)
def stjerne(p,r,farge,ret='z',sd=1,t=.06):
  v=[];
  for lag in (0,t):
    for i in range(10):
      a=math.pi/2+i*math.pi/5; q=r if i%2==0 else r*.42; x,y=q*math.cos(a),q*math.sin(a); v.append((p[0]+x,p[1]+y,p[2]+lag) if ret=='z' else (p[0]+sd*lag,p[1]+x,p[2]+y))
  return fra(v,[tuple(range(10)),tuple(range(10,20))]+[(i,(i+1)%10,10+(i+1)%10,10+i) for i in range(10)],farge=farge)
def lapp(p,r,ret='z',sd=1):
  import random; R=random.Random(int(p[0]*31+p[1]*17)); n=16; v=[]
  for lag in (0,.07):
    R2=random.Random(5)
    for i in range(n):
      a=2*math.pi*i/n; q=r*(1/max(abs(math.cos(a)),abs(math.sin(a))))*(.95 if i%2 else 1.07); x,y=q*math.cos(a),q*math.sin(a)*.85; v.append((p[0]+x,p[1]+y,p[2]+lag) if ret=='z' else (p[0]+sd*lag,p[1]+x,p[2]+y))
  return fra(v,[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],farge=LAPP)
def pilot(y,z,s=1.0,hjelm=LÆR):
  P=lambda a,b,c:(a*s,y+b*s,z+c*s); K=lambda p,r,f,sk=(1,1,1):kule(p,r*s,f,2,sk)
  K(P(0,0,-.35),1.0,LÆR,(1.05,.8,1)); K(P(0,.05,.45),.82,SKJERF,(1.05,1.0,.42))
  K(P(0,.12,1.5),1.12,HUD,(1,.98,1)); K(P(0,-.10,1.66),1.22,hjelm,(1,1,1))            # hode og hjelm
  o=K(P(0,.42,1.42),1.0,HUD,(.93,.90,.86))
  for x in(-.35,0,.35): K(P(x,1.02,2.12-abs(x)*.3),.26,HÅR,(1.2,.8,.8))
  rør([P(1.24*math.cos(a),-.1+1.24*math.sin(a),1.95) for a in [math.pi*i/10 for i in range(-10,11)]],.13*s,LÆRM,8)
  for x in(-1,1):
    K(P(x*1.16,.02,1.35),.36,LÆRM,(.55,1,1.1)); K(P(x*.44,1.03,2.42),.40,GRÅ,(1,.55,.9)); K(P(x*.44,1.19,2.43),.31,GLASS,(1,.5,.9)); K(P(x*.36,1.27,1.42),.12,MØRK,(.8,.5,1.2)); K(P(x*.62,1.18,1.13),.17,(.98,.62,.55),(1,.4,.7)); K(P(x*.95,.35,-.2),.42,LÆR,(1,1.3,1))
  rør([P(.22*t,1.24-.1*abs(t)**2,1.02+.10*t*t) for t in(-1.2,-.6,0,.6,1.2)],.05*s,(.55,.16,.12),6)
  fra([P(-.25,-.7,.45),P(.25,-.7,.45),P(.35,-2.5,.75),P(-.35,-2.4,.55),P(-.25,-.7,.7),P(.25,-.7,.7),P(.35,-2.5,.95),P(-.35,-2.4,.75)],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],farge=SKJERF)
def cockpit(y,z,farge):
  rør([(.98*math.cos(a),y+1.25*math.sin(a),z) for a in [2*math.pi*i/20 for i in range(21)]],.13,LÆRM,8)
  v=[];n=8
  for lag,(r,yy,h) in enumerate([(1.0,1.15,0),(.72,.62,1.05)]):
    for i in range(n+1): a=math.pi*i/n; v.append((r*math.cos(a),y+yy+.75*math.sin(a)*(1 if lag==0 else .75),z+h))
  fra(v,[(i,i+1,n+2+i,n+1+i) for i in range(n)],farge=GLASS); rør([v[n+1+i] for i in range(n+1)],.07,GRÅ,6)
def hjulben(x,y,z,farge,h=1.5):
  rør([(x*.75,y,z+h),(x,y,z)],.16,farge,8); syl((x,y,z-.15),.62,.42,MØRK,'x',16); syl((x,y,z-.15),.28,.46,GRÅ,'x',10); skrog([(y-1.0,z,.08,.1),(y-.55,z+.1,.3,.42),(y+.1,z+.15,.38,.55),(y+.7,z+.05,.24,.38),(y+.92,z,.06,.1)],10,farge,0).location.x=x; bpy.context.view_layer.update()
def propellblad(r,n=2,navfarge=RØD,nav=.55):
  for i in range(n):
    a=2*math.pi*i/n+(.0 if n==2 else math.pi/2); v=[]
    for t,b in [(.12,.16),(.45,.34),(.8,.33),(.97,.2),(1,.08)]:
      for s in(-1,1):
        for d in(-.05,.05): v.append((math.cos(a)*r*t-math.sin(a)*b*s,d+s*.07,math.sin(a)*r*t+math.cos(a)*b*s))
    f=[]
    for k in range(4): q=k*4; f+=[(q,q+1,q+5,q+4),(q+1,q+3,q+7,q+5),(q+3,q+2,q+6,q+7),(q+2,q,q+4,q+6)]
    f+=[(0,1,3,2),(16,17,19,18)]; fra(v,f,farge=GRÅ)
  skrog([(-.35,0,nav,nav),(.1,0,nav*.96,nav*.96),(.6,0,nav*.62,nav*.62),(.95,0,.05,.05)],12,navfarge,1)

# ---------- Eksport ----------
MOD={}
def lagre(navn,vinkel=42,flytt=(0,0,0),skala=1,frames=None):
  """Slår sammen alt i scenen, runder normaler der vinkelen er liten og skriver kompakte tall."""
  P=[];N=[];C=[];ix=[]; key={}
  for ob in [o for o in bpy.context.scene.objects if o.type=='MESH']:
    me=ob.data; me.shade_smooth() if hasattr(me,'shade_smooth') else [setattr(p,'use_smooth',True) for p in me.polygons]
    me.set_sharp_from_angle(angle=math.radians(vinkel)); me.calc_loop_triangles(); M=ob.matrix_world; R=M.to_3x3().inverted().transposed(); a=me.color_attributes.get('F'); cn=me.corner_normals
    for t in me.loop_triangles:
      for l in t.loops:
        p=M@me.vertices[me.loops[l].vertex_index].co; n=(R@cn[l].vector).normalized(); c=a.data[l].color
        q=(round((p.x+flytt[0])*skala*500),round((p.z+flytt[2])*skala*500),round(-(p.y+flytt[1])*skala*500),round(n.x*126),round(n.z*126),round(-n.y*126),*[round(min(1,max(0,v))*255) for v in c[:3]])
        if q not in key: key[q]=len(P); P.append(q[:3]); N.append(q[3:6]); C.append(q[6:])
        ix.append(key[q])
  assert len(P)<65536; b=lambda a,t:base64.b64encode(np.array(a,t).tobytes()).decode()
  MOD[navn]={'p':b(P,'<i2'),'n':b(N,'i1'),'c':b(C,'u1'),'i':b(ix,'<u2')}; print(navn,len(P),'hjørner',len(ix)//3,'trekanter',flush=True)

# ---------- Flyene ----------
def haleflate(y,z,h,rot,tupp,pil,farge): vinge(h,rot,tupp,pil,.16,y,z,farge=farge,ret='v')
def rod():
  ny(); hud=lambda c,n:LAPP if False else ((.93,.50,.45) if 4.15<c.y<4.55 else RØD)
  skrog([(-5.6,.55,.12,.3),(-5.0,.5,.35,.62),(-3.4,.25,.85,1.05),(-1.6,.05,1.35,1.4),(.6,0,1.6,1.55),(2.4,0,1.7,1.65),(3.9,0,1.72,1.68),(4.6,0,1.55,1.5),(4.75,0,1.25,1.2)],18,hud)
  syl((0,4.72,0),1.22,.2,MØRK,'y',20); [kule((math.cos(a)*.82,4.8,math.sin(a)*.82),.24,GRÅ,1,(1,.6,1)) for a in [i*math.pi/4 for i in range(8)]]
  vinge(7.6,3.0,2.3,.35,.36,1.0,-.75,.75); vinge(3.1,1.9,1.4,.45,.2,-4.6,.6,.12); haleflate(-4.5,.6,2.9,2.1,1.2,.95,RØD)
  for x,y,z in [(5.2,.85,.02),(-4.6,.7,-.03)]: lapp((x,y,z),.62)
  for sd in(1,-1): lapp((sd*1.13,-2.3,.35),.5,'x',sd)
  for sd in(1,-1): hjulben(sd*1.9,1.7,-2.9,RØD)
  rør([(0,-4.7,.0),(0,-5.0,-.9)],.1,MØRK); syl((0,-5.0,-1.0),.3,.22,MØRK,'x',12)
  cockpit(-.35,1.42,RØD); pilot(-.55,1.75,.98); lagre('rod')
  ny(); propellblad(2.5,2,RØD,.6); lagre('rodP')
def blaa():
  ny()
  def hud(c,n):
    if c.y>5.2: return HVIT
    return BLÅ
  skrog([(-6.4,.6,.12,.3),(-5.7,.55,.36,.6),(-4,.3,.82,.98),(-2,.05,1.3,1.3),(.4,0,1.55,1.45),(2.6,0,1.5,1.38),(4.3,-.05,1.15,1.05),(5.5,-.1,.72,.66),(6.3,-.12,.3,.28),(6.5,-.12,.05,.05)],24,hud)
  SN=[(-5.7,.55,.36,.6),(-4,.3,.82,.98),(-2,.05,1.3,1.3),(.4,0,1.55,1.45),(2.6,0,1.5,1.38),(4.3,-.05,1.15,1.05),(5.4,-.1,.75,.68)]
  for sd in(1,-1):
    for vin in(.30,.62):
      import numpy as _n; ys=_n.linspace(-4.6,5.1,24); I=lambda i:_n.interp(ys,[q[0] for q in SN],[q[i] for q in SN]); rør([(sd*b*.965*math.cos(vin),y,z+h*.965*math.sin(vin)) for y,z,b,h in zip(ys,I(1),I(2),I(3))],.085,HVIT,6)
  st=lambda c,n:HVIT if 5.4<abs(c.x)<5.85 or 6.25<abs(c.x)<6.7 else BLÅ
  vinge(8.8,3.2,2.2,.9,.36,.9,-.6,.8,st); vinge(3.4,1.9,1.4,.7,.2,-5.4,.65,.15,BLÅ); vinge(3.4,2.4,1.3,1.5,.17,-5.1,.6,farge=lambda c,n:HVIT if 2.7<c.z<3.05 else BLÅ,ret='v')
  for sd in(1,-1):
    skrog([(-1.6,-.25,.15,.2),(-.6,-.3,.72,.72),(1.4,-.3,.92,.92),(2.7,-.3,.86,.86),(2.95,-.3,.6,.6)],14,lambda c,n:HVIT if c.y>2.3 else BLÅ).location.x=sd*3.9
  bpy.context.view_layer.update(); cockpit(-.35,1.32,BLÅ); pilot(-.55,1.65,.98); lagre('blaa'); ny(); propellblad(1.75,3,HVIT,.5); lagre('blaaP')
def gull():
  ny(); RD=(.85,.2,.15)
  skrog([(-6.6,.6,.12,.3),(-5.9,.55,.38,.62),(-4,.28,.9,1.05),(-2,.05,1.35,1.35),(.4,0,1.58,1.48),(2.8,0,1.5,1.4),(4.6,-.05,1.12,1.05),(6,-.1,.66,.62),(7,-.12,.25,.24),(7.25,-.12,.04,.04)],20,lambda c,n:(.99,.86,.42) if 3.6<c.y<3.95 or -2.6<c.y<-2.3 else GULL)
  t=lambda c,n:RD if abs(c.x)>7.5 else GULL; vinge(8.8,3.4,1.9,1.9,.34,.9,-.5,.7,t); vinge(3.5,2.0,1.3,1.1,.2,-5.4,.65,.15,lambda c,n:RD if abs(c.x)>2.8 else GULL); vinge(3.6,2.6,1.2,1.9,.17,-5.1,.6,farge=lambda c,n:RD if c.z>3.5 else GULL,ret='v')
  for sd in(1,-1):
    skrog([(-3.9,.3,.5,.5),(-3.3,.3,.72,.72),(-1.6,.3,.86,.86),(-.3,.3,.74,.74),(.05,.3,.5,.5)],14,lambda c,n:RD if -3.4<c.y<-3.0 else GULL).location.x=sd*2.25; bpy.context.view_layer.update(); syl((sd*2.25,-3.9,.3),.46,.12,MØRK,'y',14); syl((sd*2.25,.08,.3),.44,.12,MØRK,'y',14)
    stjerne((sd*5.9,-.35,.12),.75,RD); stjerne((sd*.17,-5.9,2.2),.55,RD,'x',sd)
  cockpit(-.35,1.36,GULL); pilot(-.55,1.7,.98,(.93,.70,.16)); lagre('gull')
def heli():
  ny()
  def hud(c,n):
    if c.y>.75 and c.z>-.85+.25*(c.y-1) : return GLASS
    if abs(c.x)>1.9 and -.75<c.y<.55 and .1<c.z<1.35: return (.55,.80,.92)
    return GUL
  skrog([(-2.6,.5,.6,.7),(-2.2,.4,1.15,1.25),(-1.2,.15,2.0,2.05),(0,0,2.4,2.4),(1.1,-.05,2.35,2.35),(2.1,-.15,1.95,1.95),(2.8,-.3,1.25,1.25),(3.1,-.35,.4,.4)],28,hud,1)
  for sd in(1,-1): rør([(sd*2.28,.78,-.95),(sd*2.38,.72,.0),(sd*1.95,.75,1.35),(sd*1.0,.8,2.2),(0,.82,2.42)],.11,GUL,6)
  skrog([(-8.0,1.15,.22,.3),(-6,.95,.38,.5),(-3.6,.65,.72,.85),(-2,.45,1.1,1.15)],14,GUL,1); vinge(2.0,1.6,1.0,.9,.16,-7.6,1.1,farge=GUL,ret='v'); o=vinge(1.5,1.4,.9,.6,.15,-7.6,0,farge=GUL,ret='v')[0]; o.scale=(1,1,-1); o.location.z=1.2; bpy.context.view_layer.update()
  syl((.42,-7.9,1.2),1.15,.06,(.80,.86,.90),'x',20); syl((.45,-7.9,1.2),.28,.2,MØRK,'x',10)
  skrog([(-1.7,2.35,.35,.2),(-1.1,2.45,.85,.6),(.2,2.5,.95,.62),(1.0,2.35,.5,.3)],14,GUL,1); syl((0,-.2,3.35),.24,1.2,GRÅ,'z',10); kule((0,-.2,4.05),.5,GUL,2,(1,1,.7))
  for sd in(1,-1):
    rør([(sd*2.0,-2.4,-3.5),(sd*2.0,2.6,-3.5),(sd*2.0,3.3,-3.3),(sd*2.0,3.7,-2.9)],.2,(.42,.46,.50),8)
    for y in(-1.2,1.5): rør([(sd*1.2,y,-1.9),(sd*1.75,y,-2.5),(sd*2.0,y,-3.5)],.16,(.42,.46,.50),8)
  lagre('heli'); ny()
  for i in range(4):
    a=i*math.pi/2; o=boks((math.cos(a)*3.9,math.sin(a)*3.9,0),(6.6,.62,.12),(.45,.49,.53),0,(0,0,a))
  lagre('heliP')

# ---------- Biler og trikk (lengderetning x i spillet, derfor bygget med y framover og snudd der) ----------
def bilkropp(L,B,profil,tak,farge,hjul=1.0,ekstra=None):
  """profil: (y,z) rundt siden, tak: (y,z) for kupeen"""
  def ekstruder(pr,b0,b1,f,bev):
    n=len(pr); v=[(-b0,y,z) for y,z in pr]+[(b0,y,z) for y,z in pr]; mz=min(z for _,z in pr); Mz=max(z for _,z in pr)
    v=[(x*(1-(1-b1/b0)*((z-mz)/(Mz-mz))**2),y,z) for x,y,z in v]; return fra(v,[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],farge=f,bevel=bev)
  ekstruder(profil,B/2,B/2*.94,farge,.22)
  if tak:
    y0=min(y for y,_ in tak); y1=max(y for y,_ in tak); zt=max(z for _,z in tak); zb=min(z for _,z in tak)
    ekstruder(tak,B/2*.95,B/2*.78,(.35,.52,.62),.12); topp=[p for p in tak if p[1]>zt-.05]; a,b=min(p[0] for p in topp),max(p[0] for p in topp)
    boks((0,(a+b)/2,zt+.05),(B*.80,b-a+.25,.22),farge,.08)
    for sd in(1,-1):
      for yy,yt in((y0+.12,a),(y1-.12,b),((y0+y1)/2,(a+b)/2)): rør([(sd*B*.475,yy,zb),(sd*B*.39,yt,zt)],.11,farge,6)
  for sd in(1,-1):
    for y in(-L*.31,L*.31): syl((sd*(B/2-.2),y,hjul),hjul,.62,MØRK,'x',14); syl((sd*(B/2-.18),y,hjul),hjul*.5,.68,(.78,.80,.82),'x',10)
    boks((sd*B*.33,L/2-.02,1.9),(.75,.16,.42),(1,.97,.8),.05); boks((sd*B*.36,-L/2+.02,1.95),(.6,.16,.4),(.85,.15,.13),.05)
  boks((0,L/2+.02,1.15),(B*.88,.3,.4),(.30,.31,.34),.08); boks((0,-L/2-.02,1.15),(B*.88,.3,.4),(.30,.31,.34),.08)
L=9; HB=(1,1,1) # hvit = farges per bil i spillet
def biler():
  k=lambda *p:list(p)
  ny(); bilkropp(9,4.5,k((-4.4,.9),(4.4,.9),(4.5,1.9),(4.1,2.35),(1.9,2.75),(-3.6,2.8),(-4.45,2.5)),k((-3.5,2.7),(2.0,2.7),(.7,4.3),(-2.4,4.35)),HB); lagre('bil1',35)      # liten bil
  ny(); bilkropp(10,4.6,k((-4.9,.9),(4.9,.9),(5.0,1.9),(4.6,2.4),(2.0,2.8),(-3.0,2.8),(-4.9,2.65)),k((-4.75,2.7),(2.1,2.7),(.9,4.45),(-4.4,4.5)),HB); lagre('bil2',35)  # stasjonsvogn
  ny(); bilkropp(10.5,5,k((-5.1,1),(5.1,1),(5.2,2.2),(4.9,2.9),(3.6,3.3),(-5.1,3.3)),k((2.0,3.2),(3.7,3.2),(2.9,5.6),(2.0,5.6)),HB,1.15); boks((0,-1.5,4.35),(4.8,7.1,2.9),HB,.25); lagre('varebil',35)
  ny(); bilkropp(18,5.4,k((-8.9,1),(8.9,1),(9,3),(-9,3)),None,(.80,.16,.16),1.25); boks((0,0,4.35),(5.1,17.6,2.0),(.33,.48,.58),.2); boks((0,0,5.7),(5.3,17.9,1.0),(.80,.16,.16),.25); [boks((0,y,4.35),(5.2,.35,2.0),(.80,.16,.16)) for y in(-8.4,-5.6,-2.8,0,2.8,5.6)]; boks((0,8.95,5.6),(3.4,.2,.6),(1,.8,.25)); lagre('buss',35)
def parkert():
  ny()
  def kloss(v,f): fra(v,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],farge=f)
  q=lambda b0,y0,y1,z0,b1,y2,y3,z1:[(-b0,y0,z0),(b0,y0,z0),(b0,y1,z0),(-b0,y1,z0),(-b1,y2,z1),(b1,y2,z1),(b1,y3,z1),(-b1,y3,z1)]
  kloss(q(2.2,-4.4,4.4,.8,2.15,-4.4,4.2,2.6),HB); kloss(q(2.0,-3.6,2.0,2.55,1.7,-2.6,.8,4.1),(.35,.52,.62)); kloss(q(1.72,-2.6,.85,4.1,1.65,-2.5,.75,4.3),HB)
  for y in(-2.8,2.8): boks((0,y,.95),(4.5,1.9,1.9),MØRK)
  lagre('bilP',20)
def trikk():
  b=(.20,.47,.76); lys=(.93,.92,.87)
  for navn,front in(('trikkM',0),('trikkF',1)):
    ny(); boks((0,0,.55),(2.7,9.6,.7),(.25,.26,.30),.1)
    if front:
      n=[(-5,.85),(4.2,.85),(5.0,1.3),(5.05,2.1),(4.5,3.6),(3.9,4.35),(-5,4.35)]; m=len(n); v=[(-1.6,y,z) for y,z in n]+[(1.6,y,z) for y,z in n]
      fra(v,[tuple(range(m)),tuple(range(m,2*m))]+[(i,(i+1)%m,m+(i+1)%m,m+i) for i in range(m)],farge=lambda c,q:(.32,.47,.57) if q.y>.45 and 2.2<c.z<3.9 else (b if c.z<2.3 or q.y>.45 else lys),bevel=.12); L0,L1=-4.8,3.4
      for sd in(1,-1): boks((sd*1.0,5.02,1.55),(.55,.16,.35),(1,.97,.8),.04)
    else: boks((0,0,2.6),(3.2,10,3.5),lys,.14); L0,L1=-4.8,4.8
    for sd in(1,-1):
      boks((sd*1.6,(L0+L1)/2-.05,1.45),(.1,L1-L0+(.9 if front else .2),1.15),b); boks((sd*1.61,(L0+L1)/2,2.95),(.1,L1-L0,1.35),(.32,.47,.57))
      y=L0
      while y<=L1+.01: boks((sd*1.63,y,2.95),(.12,.2,1.4),b); y+=(L1-L0)/6
    boks((0,-.3,4.5),(2.3,7,.35),(.70,.72,.74),.1)
    if not front: rør([(0,-1.2,4.6),(0,.4,5.7),(0,-1.0,6.7)],.08,MØRK); boks((0,-1.0,6.75),(2.8,.2,.1),MØRK)
    lagre(navn,35)
# ---------- Folk og hunder: noen stillbilder av gange og vinking, føttene på z=0. Helt hvite flater får egen farge per person i spillet ----------
def person(navn,ramme,hode=HUD,hår=(.35,.22,.13),bukse=(.24,.33,.50),kjole=False,langt=False,lue=None,stokk=False,ballong=False):
  """ramme 0-3: gange, 4-5: vinking"""
  ny(); T=(1,1,1); sv=[.62,0,-.62,0][ramme] if ramme<4 else 0; hopp=[0,.22,0,.22,0,.3][ramme]; Z=lambda p:(p[0],p[1],p[2]+hopp)
  for sd in(-1,1):
    a=sv*sd; løft=.75 if (ramme==1 and sd==1) or (ramme==3 and sd==-1) else 0; f=(sd*.55,math.sin(a)*3.0,.42+(1-math.cos(a))*1.6+løft); kne=(sd*.58,math.sin(a)*1.6+.25+løft*.7,2.2+løft*.4)
    rør([(sd*.5,0,4.0+hopp),kne,f],.46,hode if kjole else bukse,8); kule((f[0],f[1]+.28,f[2]-.05),.5,MØRK,1,(.95,1.45,.75))
    if ramme>=4 and sd==1: h=[(1.15,0,6.6),(2.2,.1,7.6),(2.1+(.75 if ramme==4 else -.55),.2,9.5)]
    elif stokk and sd==-1: h=[(-1.15,0,6.6),(-1.6,.5,5.4),(-1.5,1.5,4.6)]
    elif ballong and sd==-1: h=[(-1.15,0,6.6),(-1.9,.3,6.6),(-2.1,.7,7.7)]
    else: h=[(sd*1.15,0,6.6),(sd*1.5,-math.sin(a)*.9,5.3),(sd*1.45,-math.sin(a)*2.0+.2,4.3)]
    h=[Z(q) for q in h]; rør(h,.42,T,8); kule(h[2],.46,hode,1)
    if stokk and sd==-1: rør([h[2],(h[2][0],h[2][1]+.3,.05)],.13,LÆRM,6)
    if ballong and sd==-1: b=(h[2][0]-.3,h[2][1]-.3,13.2+hopp); rør([h[2],b],.05,HVIT,4); kule((b[0],b[1],b[2]+1.2),1.45,(.89,.20,.16),2,(1,1,1.15))
  if kjole: syl((0,0,4.6+hopp),1.75,3.2,T,'z',14,.95); kule((0,0,6.2+hopp),1.15,T,2,(1,.8,1))
  else: kule((0,0,4.2+hopp),1.12,bukse,2,(1,.8,.7)); kule((0,0,5.6+hopp),1.28,T,2,(1,.78,1.25))
  kule((0,.05,8.35+hopp),1.45,hode,2,(1,.96,1))
  kule((0,-.22,8.72+hopp),1.5,lue or hår,2,(1.02,.98,.98))
  if lue: kule((0,1.15,8.95+hopp),.7,lue,1,(1.25,1,.25))
  if langt: kule((0,-.85,7.4+hopp),1.15,hår,2,(1.1,.6,1.5))
  for sd in(-1,1): kule((sd*.5,1.32,8.3+hopp),.18,MØRK,1,(.8,.6,1.2)); kule((sd*.85,1.08,7.85+hopp),.24,(.97,.60,.53),1,(1,.5,.7))
  rør([(.4*t,1.36-.08*t*t,7.72+.12*t*t+hopp) for t in(-1,0,1)],.07,(.55,.16,.12),4); lagre(navn+str(ramme),50,skala=.8)
def hund(navn,ramme,pels,mørk,buk):
  """ramme 0-3: løp, 4-5: sitter opp og hopper"""
  ny(); hp=ramme>=4; z0=[0,.2,0,.2,.1,1.1][ramme]; sv=[.6,0,-.6,0,0,.5][ramme]
  skrog([(-2.0,2.7+z0,.35,.4),(-1.6,2.7+z0,.85,.9),(0,2.6+z0,.95,.98),(1.4,2.75+z0,.95,1.05),(2.0,3.0+z0,.5,.6)],10,lambda c,n:buk if c.z<2.15+z0 else pels,1)
  for y in(-1.4,1.35):
    for sd in(-1,1): a=sv*sd*(1 if y>0 else -1); rør([(sd*.55,y,2.3+z0),(sd*.6,y+math.sin(a)*1.7,.35+(z0 if hp else 0)+(1-math.cos(a)))],.33,pels,6); kule((sd*.6,y+math.sin(a)*1.7+.15,.32+(z0 if hp else 0)+(1-math.cos(a))),.4,buk,1,(1,1.2,.7))
  h=z0+(.4 if hp else 0); kule((0,2.5,4.3+h),1.15,pels,2,(1,1,.95)); kule((0,3.45,4.0+h),.62,buk,2,(1,1.15,.8)); kule((0,4.1,4.2+h),.25,MØRK,1)
  if hp: kule((0,3.75,3.45+h),.3,(.93,.42,.45),1,(1,.8,1.1))
  for sd in(-1,1): kule((sd*.95,2.2,4.55+h),.5,mørk,1,(.5,.8,1.4)); kule((sd*.45,3.4,4.65+h),.17,MØRK,1)
  rør([(0,-1.9,3.0+z0),((.5 if ramme%2 else -.5),-2.7,3.9+z0),((.9 if ramme%2 else -.9),-3.0,4.7+z0)],.26,mørk,6); rør([(.85*math.cos(a),1.95+.15*math.sin(a),3.45+z0+.75*math.sin(a)) for a in [i*math.pi/5 for i in range(11)]],.14,(.85,.2,.17),4); lagre(navn+str(ramme),50,skala=.8)
def folkOgHunder():
  for r in range(6):
    person('mann',r,lue=(.80,.25,.20)); person('dame',r,kjole=True,langt=True,hår=(.86,.62,.28)); person('eldre',r,hode=(.96,.76,.62),hår=(.86,.86,.86),bukse=(.42,.36,.30),stokk=True); person('barn',r,hode=(.62,.42,.29),hår=(.16,.11,.09),bukse=(.30,.52,.35),ballong=True)
    hund('hundA',r,(.85,.58,.28),(.62,.38,.17),(.97,.88,.72)); hund('hundB',r,(.24,.23,.27),(.16,.15,.18),(.95,.94,.92))
if __name__=='__main__':
  for f in (rod,blaa,gull,heli,biler,parkert,trikk,folkOgHunder): f()
  open('../modeller.js','w').write('// Laget i Blender av modeller.py\nwindow.MODELLER='+json.dumps(MOD)+';\n')
