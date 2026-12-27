from t1 import *
import base64,numpy as np,json
SC={ # navn: (sek, {tilstand}, effekt)
'rod':({'flyr':1,'fart':34,'type':'rod','stil':'fly','musikk':0},None),
'rod_sakte':({'flyr':1,'fart':12,'type':'rod','musikk':0},None),
'turbo':({'flyr':1,'fart':64,'type':'rod','musikk':0,'turbo':1},'turbo'),
'heli':({'flyr':1,'fart':10,'type':'heli','maks':32,'musikk':0},None),
'gull':({'flyr':1,'fart':56,'type':'gull','maks':56,'musikk':0},None),
'park':({'flyr':1,'fart':30,'type':'rod','musikk':0,'trar':1,'hoyde':20},None),
'mus_rolig':({'stil':'rolig'},None),'mus_fly':({'stil':'fly'},None),'mus_oppdrag':({'stil':'oppdrag'},None),'mus_skjelv':({'stil':'skjelv'},None),
'alt_fly':({'flyr':1,'fart':40,'type':'rod','stil':'oppdrag','trar':.5},'mynt'),
'alt_skjelv':({'flyr':1,'fart':40,'type':'rod','stil':'skjelv'},'rumle'),
}
for k in 'mynt hent lever nei skru triks sirene rumle torden dunk slipp klikk turbo forbi fanfare'.split(): SC['fx_'+k]=({'musikk':0},k)
JS='''async([st,fx,sek])=>{const {lagLyd}=await import('/lyd.js');const sr=32000,ac=new OfflineAudioContext(1,sr*sek,sr),L=lagLyd(ac);L.steg(st);
for(let t=.1;t<sek-.05;t+=.1) ac.suspend(t).then(()=>{L.steg(st); if(fx){const i=Math.round(t*10); if(i===10||(fx==='rumle'||fx==='mynt')&&i>10&&i%3===0&&i<30) L[fx]();} ac.resume();});
const b=(await ac.startRendering()).getChannelData(0);const u=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}'''
with sync_playwright() as p:
  b,g=side(p,320,200); ut={}
  for k,(st,fx) in SC.items():
    if len(sys.argv)>1 and not any(k.startswith(a) for a in sys.argv[1:]): continue
    st={'musikk':1,**st}; n=18 if k.startswith('mus') else 6 if k[:2]!='fx' else 4
    a=np.frombuffer(base64.b64decode(g.evaluate(JS,[st,fx,n])),dtype='<f4'); ut[k]=a; x=a[32000:]; S=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/32000); E=lambda lo,hi:100*S[(f>=lo)&(f<hi)].sum()/S.sum()
    print(f"{k:12} topp {np.abs(a).max():.2f} rms {20*np.log10(np.sqrt((x**2).mean())+1e-9):6.1f} dB  <150:{E(20,150):3.0f}% mobil {20*np.log10(np.sqrt(2*S[f>400].sum())/len(x)+1e-9):6.1f} dB 150-500:{E(150,500):3.0f}% 500-2k:{E(500,2000):3.0f}% >2k:{E(2000,16000):3.0f}% nan{int(np.isnan(a).sum())}",flush=True)
  np.savez('/tmp/lyd.npz',**ut); print(g.feil); b.close()
