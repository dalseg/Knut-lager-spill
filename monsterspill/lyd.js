// All lyd lages her med Web Audio. Ingen lydfiler.
let ac=null, ut=null, musikk=null, paa=true, sist={}, neste=0, slag=0, stoy=null;
export function start(){
  if(ac){ if(ac.state==='suspended') ac.resume().catch(()=>{}); return; }
  const A=window.AudioContext||window.webkitAudioContext; if(!A) return;
  ac=new A(); const k=ac.createDynamicsCompressor(); ut=ac.createGain(); ut.gain.value=paa?.55:0; ut.connect(k); k.connect(ac.destination);
  musikk=ac.createGain(); musikk.gain.value=.32; musikk.connect(ut);
  stoy=ac.createBuffer(1,ac.sampleRate,ac.sampleRate); const d=stoy.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  neste=ac.currentTime+.1;
}
export function settPaa(v){ paa=v; if(ut) ut.gain.setTargetAtTime(v?.55:0,ac.currentTime,.02); if(!v) try{ speechSynthesis.cancel(); }catch(e){} }
export const dvale=v=>{ if(ac) (v?ac.suspend():ac.resume()).catch(()=>{}); };
function tone(f0,f1,tid,styrke,type='sine',naar=0,mal=ut){
  const t=ac.currentTime+naar,o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+tid);
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(styrke,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+tid); o.connect(g); g.connect(mal); o.start(t); o.stop(t+tid+.02);
}
function sus(f0,f1,tid,styrke,type='bandpass',naar=0,mal=ut){
  const t=ac.currentTime+naar,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(); s.buffer=stoy; f.type=type; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+tid);
  g.gain.setValueAtTime(styrke,t); g.gain.exponentialRampToValueAtTime(.0001,t+tid); s.connect(f); f.connect(g); g.connect(mal); s.start(t,Math.random()*.4,tid+.02);
}
const L={
  tramp:s=>{ tone(150-s*50,42,.16,.5+s*.3); sus(500,120,.09,.22,'lowpass'); },
  rumpe:()=>{ tone(110,34,.34,.95); sus(700,90,.25,.5,'lowpass'); tone(190,70,.22,.12,'sawtooth',.03); },
  splatt:()=>{ const f=260+Math.random()*320; tone(f,f*.35,.09,.13,'triangle'); sus(1400,400,.06,.1); },
  xp:n=>tone(520*2**((n%12)/12),900*2**((n%12)/12),.07,.07,'triangle'),
  laser:()=>{ tone(1500,240,.2,.09,'sawtooth'); tone(2200,500,.14,.05,'square'); },
  ild:()=>sus(300,1100,.55,.3), klor:()=>sus(3200,900,.11,.22,'highpass'), bitt:()=>{ tone(320,120,.06,.14,'square'); }, vind:()=>{ sus(260,1700,.32,.4); sus(1500,300,.4,.22,'bandpass',.12); }, stang:()=>{ tone(90,260,.22,.28,'sawtooth'); sus(400,1300,.2,.2); },
  skudd:s=>{ sus(s>.3?700:1700,150,s>.3?.35:.14,.28,'lowpass'); tone(s>.3?120:260,50,.16,.22); },
  klonk:()=>{ tone(980,760,.12,.2,'triangle'); tone(1730,1500,.07,.1,'square'); sus(3000,900,.05,.15); },
  treff:()=>{ tone(210+Math.random()*60,60,.09,.3,'triangle'); sus(2600,500,.05,.22); },
  au:()=>{ tone(230,70,.26,.4,'sawtooth'); tone(90,40,.2,.5); sus(700,120,.16,.35,'lowpass'); }, hjerte:()=>[523,784].forEach((f,i)=>tone(f,f,.15,.16,'triangle',i*.09)),
  blomst:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f*1.01,.3,.13,'triangle',i*.07)),
  del:()=>{ [392,523,659,784,1047].forEach((f,i)=>tone(f,f,.35,.15,'triangle',i*.06)); tone(70,230,.5,.3,'sawtooth'); },
  velg:()=>[659,988].forEach((f,i)=>tone(f,f,.16,.16,'triangle',i*.07)),
  super:()=>{ [262,392,523,659,784,1047,1319].forEach((f,i)=>tone(f,f,.6,.14,'square',i*.08,ut)); tone(50,300,1,.4,'sawtooth'); sus(200,5000,1,.3); },
  brol:()=>{ tone(160,55,.9,.45,'sawtooth'); sus(500,140,.8,.4,'lowpass'); }, lyn:()=>{ sus(5000,200,.5,.7,'lowpass'); tone(900,50,.4,.3,'sawtooth'); }};
const PAUSE={treff:.05,tramp:.07,splatt:.035,xp:.03,laser:.09,bitt:.07,klor:.1,ild:.4,vind:.2,stang:.2,au:.2,skudd:.12};
export function spill(navn,x=0){ if(!ac||!paa||ac.state!=='running') return; const t=ac.currentTime; if(t-(sist[navn]??-9)<(PAUSE[navn]||0)) return; sist[navn]=t; L[navn](x); }
// Musikken får flere lag etter hvert som monsteret vokser (niva 0..1)
const BASS=[45,45,48,43,41,41,43,40], TEMA=[69,0,72,71,0,69,64,0,67,0,69,64,0,62,64,0], hz=m=>440*2**((m-69)/12);
export function steg(niva,spiller){
  if(!ac||ac.state!=='running') return; if(neste<ac.currentTime) neste=ac.currentTime+.05;
  const s16=60/(112+niva*26)/4;
  while(neste<ac.currentTime+.15){
    const n=neste-ac.currentTime,i=slag%16,takt=Math.floor(slag/16);
    if(spiller){
      const b=BASS[takt%8]; if(i%4===0||(niva>.3&&i%4===2)) tone(hz(b),hz(b)*.99,.2,.4,'triangle',n,musikk);
      if(i%8===0) tone(130,40,.13,.6,'sine',n,musikk); if(niva>.15&&i%8===4) sus(1800,900,.1,.32,'bandpass',n,musikk);
      if(niva>.4&&i%2===0) sus(7000,8000,.03,.12,'highpass',n,musikk);
      const m=TEMA[i]; if(m&&takt%4>1) tone(hz(m+(BASS[takt%8]-45)),hz(m+(BASS[takt%8]-45)),.18,.13,niva>.6?'square':'triangle',n,musikk);
    }
    neste+=s16; slag++;
  }
}
export function si(tekst){ if(!paa) return; try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(tekst); const v=speechSynthesis.getVoices().find(v=>/^(nb|no)/i.test(v.lang)); if(v) u.voice=v; u.lang='nb-NO'; u.rate=1.05; u.pitch=.9; speechSynthesis.speak(u); }catch(e){} }
