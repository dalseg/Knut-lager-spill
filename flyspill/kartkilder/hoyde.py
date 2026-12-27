import math,subprocess,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
Z=14;n=2**Z
tx=lambda lo:(lo+180)/360*n
ty=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
x0,x1=int(tx(10.70)),int(tx(10.775)); y0,y1=int(ty(59.945)),int(ty(59.907))
def g(p):
  f=f'el_{p[0]}_{p[1]}.png'; subprocess.run(['curl','-sf','-m','30','-o',f,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{p[0]}/{p[1]}.png'],check=True); return p,np.asarray(Image.open(f).convert('RGB')).astype(float)
P=[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
H=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
with ThreadPoolExecutor(8) as e:
  for (x,y),a in e.map(g,P): H[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
np.savez('hoyde.npz',H=H,x0=x0,y0=y0)
from scipy.ndimage import map_coordinates
def h(lo,la): return map_coordinates(H,[[(ty(la)-y0)*256-.5],[(tx(lo)-x0)*256-.5]],order=1)[0]
for k,lo,la in [('St.Hanshaugen',10.7415,59.9277),('Bislett',10.7325,59.9250),('Slottet',10.7276,59.9169),('Akerselva Vulkan',10.7520,59.9225),('GamleAker',10.7467,59.9236)]: print(k,round(h(lo,la),1))
