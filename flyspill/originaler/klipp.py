import numpy as np, json
from PIL import Image
from scipy import ndimage as nd
O='/mnt/project-files/flyspill/originaler/'
P=[('side_1_knut_og_innbyggerne','knut knutGaa knutJubel knutBygg knutBatteri knutSkjelv mekaniker mormor bonde lokforer jente bygger doktor gutt mormorGlad byggerRedd'),
('side_2_fly_og_helikoptre','rodBak rodSide rodFor blaBak blaSide blaFor gullBak gullSide gullFor heliBak heliSide heliFor heliKrok rodHalv heliHalv rodSkadd'),
('side_3_bygninger','hus husS gult gultS blokk blokkS skyskraper skyskraperS stasjon stasjonS sykehus sykehusS laave laaveS husNatt husLys'),
('side_4_tog_by_og_natur','lok vogn tommervogn skinne hangar taarn helipad vindpolse stolpe lykt tre gran treFalt bil bru grus'),
('side_5_oppdragsting_og_flydeler','batteri kasse lege gave post verktoy planker vann propell motor vinger royk bensin krok klo magnet'),
('side_6_jordskjelv_effekter_ikoner','sprekk stov sirene kuppel bjelke sand nett fjaer mynt stjerne ring skyen hjerte trofe sol storm')]
forh={}
kont=[]
for side,navn in P:
  A=np.asarray(Image.open(O+side+'.png').convert('RGB')).astype(np.float32)
  ark=Image.new('RGB',(1024,1024),(235,120,190))
  for i,k in enumerate(navn.split()):
    r,c=divmod(i,4); C=A[r*256:r*256+256,c*256:c*256+256]
    kant=np.concatenate([C[4:14].reshape(-1,3),C[-14:-4].reshape(-1,3)]); d=kant[:,1]-np.maximum(kant[:,0],kant[:,2])
    bg=np.median(kant[d>150],0); d0=bg[1]-max(bg[0],bg[2])
    D=C[...,1]-np.maximum(C[...,0],C[...,2])
    lo=75 if k in('tre','gran','treFalt') else 22
    t=np.clip((D-lo)/(d0*.93-lo),0,1)
    a=1-t; 
    F=(C-(1-a[...,None])*bg)/np.maximum(a[...,None],.05); F=np.clip(F,0,255)
    # fjern gront skjaer i halvgjennomsiktige/kantpunkter
    m=a<.98; g=np.minimum(F[...,1],np.maximum(F[...,0],F[...,2])); 
    if lo<70: F[...,1]=np.where(m,g,np.minimum(F[...,1],np.maximum(F[...,0],F[...,2])+22))
    else: F[...,1]=np.where(m,np.minimum(F[...,1],np.maximum(F[...,0],F[...,2])+35),F[...,1])
    a[a<.06]=0
    # fjern smaa rester fra naboruter ved kanten
    lab,n=nd.label(a>.08)
    for j in range(1,n+1):
      ys,xs=np.where(lab==j)
      if len(ys)<12 or (len(ys)<250 and (xs.max()<8 or xs.min()>247 or ys.max()<8 or ys.min()>247)): a[lab==j]=0
    ys,xs=np.where(a>.1); y0,y1,x0,x1=max(0,ys.min()-1),min(256,ys.max()+2),max(0,xs.min()-1),min(256,xs.max()+2)
    F[a==0]=(70,48,36)
    im=Image.fromarray(np.dstack([F,a*255]).astype(np.uint8),'RGBA').crop((x0,y0,x1,y1))
    im.save(f'ut/bilder/{k}.webp',quality=92,method=6,exact=True); forh[k]=round(im.width/im.height,3)
    ark.paste(im,(c*256+(256-im.width)//2,r*256+(256-im.height)//2),im)
  kont.append(ark)
T=Image.open(O+'side_7_bakgrunnsteksturer.png').convert('RGB')
for i,k in enumerate('gress asfalt torg aaker hav rullebane'.split()):
  r,c=divmod(i,3); T.crop((int(c*341.3)+7,r*512+7,int((c+1)*341.3)-7,r*512+505)).resize((256,512) if k!='torg' else (256,512),Image.LANCZOS).save(f'ut/bilder/t-{k}.jpg',quality=86)
Image.open(O+'side_8_tittelbilde.png').convert('RGB').save('ut/bilder/tittel.jpg',quality=86)
open('ut/bilder.js','w').write('// Bildene fra Gemini, klippet ut. FORH = bredde delt på høyde.\nwindow.FORH='+json.dumps(forh)+';\nwindow.BILDER={};for(const k in FORH)BILDER[k]="bilder/"+k+".webp";\nfor(const k of ["gress","asfalt","torg","aaker","hav","rullebane"])BILDER["t-"+k]="bilder/t-"+k+".jpg";\nBILDER.tittel="bilder/tittel.jpg";\n')
S=Image.new('RGB',(3072,2048))
for i,a in enumerate(kont): S.paste(a,(i%3*1024,i//3*1024))
S.resize((2100,1400)).save('kontakt.jpg')
