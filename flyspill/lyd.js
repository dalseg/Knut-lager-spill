// All lyd i spillet lages her med Web Audio: motor, vind, fugler, by, effekter og musikk. Ingen lydfiler.
const hz=m=>440*2**((m-69)/12), r=()=>Math.random(), klem=(v,a,b)=>Math.max(a,Math.min(b,v));

// ---------- Musikk: egne melodier. Tall er toner (72 = C), 0 er pause, 8 per takt ----------
const LEK=[76,0,79,0,84,0,83,79, 74,0,0,0,79,0,0,0, 76,0,72,0,81,0,79,76, 77,0,0,0,72,0,74,0, 76,0,79,0,84,0,86,84, 83,0,0,79,0,0,76,0, 81,0,77,0,84,0,81,0, 79,0,0,0,83,0,86,0];
const SVAR=[72,0,0,76,0,0,79,0, 83,0,79,0,74,0,0,0, 81,0,0,84,0,0,81,0, 79,0,77,0,76,0,74,0, 72,0,76,0,79,0,76,0, 74,0,71,0,76,0,0,0, 77,0,81,0,79,0,77,0, 74,0,0,0,0,0,0,0];
const FARE=[69,0,0,72,0,0,71,0, 69,0,64,0,0,0,0,0, 65,0,0,69,0,0,72,0, 71,0,68,0,64,0,0,0];
const C=[48,52,55],G=[43,47,50],Am=[45,48,52],F=[41,45,48],Em=[40,43,47],Dm=[38,41,45],E=[40,44,47];
const STILER={
  rolig:{bpm:92,akk:[C,Am,F,G],mel:null,tromme:0,plukk:.85,bass:.7,teppe:.8},
  fly:{bpm:112,akk:[C,G,Am,F,C,Em,F,G],mel:[SVAR,null,LEK,null],tromme:.35,plukk:.6,bass:.8,teppe:.7},
  oppdrag:{bpm:118,akk:[C,G,Am,F,C,Em,F,G],mel:[LEK,null,SVAR,null],tromme:1,plukk:.75,bass:1,teppe:.45},
  skjelv:{bpm:140,akk:[Am,Am,F,E],mel:[null,FARE],tromme:1.2,plukk:0,bass:1.1,teppe:.9,fare:1},
};

export function lagLyd(ac,ut=ac.destination){
  const G_=(v,til)=>{ const g=ac.createGain(); g.gain.value=v; if(til) g.connect(til); return g; };
  const filt=(t,f,q=1,til)=>{ const b=ac.createBiquadFilter(); b.type=t; b.frequency.value=f; b.Q.value=q; if(til) b.connect(til); return b; };
  const komp=ac.createDynamicsCompressor(); komp.threshold.value=-14; komp.knee.value=12; komp.ratio.value=5; komp.attack.value=.004; komp.release.value=.22; komp.connect(ut);
  const alt=G_(.9,komp), fx=G_(1.45,alt), motor=G_(0,alt), miljo=G_(0,alt), mus=G_(.8,alt), musInn=G_(1,mus);
  // litt rom: to ekko som mates tilbake gjennom et mykt filter
  const rom=G_(.32), ek=[.137,.211].map(t=>{ const d=ac.createDelay(.5); d.delayTime.value=t; const f=filt('lowpass',2600), tb=G_(.42); rom.connect(d); d.connect(f); f.connect(alt); f.connect(tb); tb.connect(d); return d; });
  fx.connect(rom); const musRom=G_(.35,rom); musInn.connect(musRom);
  // støy
  const N=ac.sampleRate*2, bufS=ac.createBuffer(1,N,ac.sampleRate), d0=bufS.getChannelData(0); for(let i=0;i<N;i++) d0[i]=r()*2-1;
  const stoyKilde=til=>{ const s=ac.createBufferSource(); s.buffer=bufS; s.loop=true; s.connect(til); s.start(0,r()*1.9); return s; };
  const mot=(p,v,tk=.12)=>p.setTargetAtTime(v,ac.currentTime,tk);

  // ---------- Byggeklosser ----------
  function tone(til,f,t,d,v,{type='sine',til:f2,a=.005,lp,holdt=0,vib=0}={}){ const o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+d);
    if(vib){ const l=ac.createOscillator(),lg=ac.createGain(); l.frequency.value=5.4; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(f*vib,t+Math.min(.25,d)); l.connect(lg).connect(o.frequency); l.start(t); l.stop(t+d+.1); }
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+a); if(holdt) g.gain.setValueAtTime(v,t+Math.max(a,d*holdt)); g.gain.exponentialRampToValueAtTime(.0001,t+d); g.gain.setValueAtTime(0,t+d+.005);
    if(lp){ const b=filt('lowpass',lp); o.connect(b); b.connect(g); } else o.connect(g); g.connect(til); o.start(t); o.stop(t+d+.03); }
  function sus(til,t,d,v,{type='bandpass',f=1000,til:f2,q=1,a=.004}={}){ const s=ac.createBufferSource(),b=filt(type,f,q),g=ac.createGain(); s.buffer=bufS; s.loop=true; b.frequency.setValueAtTime(f,t); if(f2) b.frequency.exponentialRampToValueAtTime(f2,t+d); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(b); b.connect(g); g.connect(til); s.start(t,r()*1.5); s.stop(t+d+.03); }

  // ---------- Motor og vind ----------
  const mLp=filt('lowpass',900,.8), hakk=G_(1,motor), hLfo=ac.createOscillator(), hDyb=G_(.35); mLp.connect(hakk); hLfo.type='sine'; hLfo.frequency.value=22; hLfo.connect(hDyb); hDyb.connect(hakk.gain); hLfo.start();
  const osc=[['sawtooth',1,.24],['sawtooth',2.012,.26],['square',.5,.09],['sawtooth',3.01,.2]].map(([t,m,v])=>{ const o=ac.createOscillator(),g=G_(v,mLp); o.type=t; o.connect(g); o.start(); return {o,m,g,v}; });
  const hylF=filt('bandpass',900,.7), hylG=G_(0,motor); hylF.connect(hylG); stoyKilde(hylF); // rakett og jet
  const slagF=filt('bandpass',330,.5), slagG=G_(0,motor), slagP=G_(0,slagF); slagF.connect(slagG); stoyKilde(slagP); hDyb.connect(slagP.gain); // rotorblader
  const vF=filt('bandpass',500,.6), vG=G_(0,miljo); vF.connect(vG); stoyKilde(vF);
  const byF=filt('lowpass',240,.5), byG=G_(0,miljo); byF.connect(byG); stoyKilde(byF);
  const fugleG=G_(.5,miljo); fugleG.connect(rom);
  const FLYLYD={rod:{f:74,lp:1500,hakk:.42,jet:0},blaa:{f:92,lp:1700,hakk:.3,jet:.02},gull:{f:112,lp:1900,hakk:.16,jet:.07},heli:{f:64,lp:1100,hakk:.2,jet:.03}};

  // ---------- Fugler, katt-ugle og trikk ----------
  let nesteFugl=0, nesteKlokke=0;
  function fugl(t,v){ const k=r(), p=2400+r()*1500; if(k<.4) for(let i=0,n=2+r()*4|0;i<n;i++) tone(fugleG,p*(1+r()*.12),t+i*.11,.09,v,{til:p*(1.25+r()*.2),a:.012}); else if(k<.75){ tone(fugleG,p*1.2,t,.16,v,{til:p*.9,a:.02}); tone(fugleG,p*.95,t+.2,.24,v*.9,{til:p*.8,a:.02}); } else for(let i=0;i<7;i++) tone(fugleG,p*(i%2?1.12:1),t+i*.055,.05,v*.8,{a:.008}); }
  function ugle(t,v){ for(const [q,d] of [[0,.35],[.6,.16],[.8,.5]]) tone(fugleG,390,t+q,d,v*1.6,{til:350,a:.05,holdt:.5}); }

  // ---------- Musikk ----------
  let stil='rolig', nyStil=null, s16=0, runde=0, tid=0, natt=0, spenn=0, musPaa=true, gang=false; const stem=(f,t,d,v)=>tone(musInn,f,t,d,v,{type:'triangle',a:.02,holdt:.55,vib:.006});
  function bytt(k){ if(k===stil&&!nyStil) return; if(k===stil){ nyStil=null; return; } nyStil=k; if(STILER[k].fare) s16=Math.ceil(s16/4)*4; }
  function steg(t){ const S0=STILER[stil], b16=60/(S0.bpm*(1+spenn*.12))/4; if((nyStil&&(s16%16===0||STILER[nyStil].fare&&s16%4===0))){ stil=nyStil; nyStil=null; s16=0; runde=0; return steg(t); }
    const S=S0, takter=S.akk.length, takt=(s16/16|0)%takter, i=s16%16, a=S.akk[takt], ned=1-natt*.45;
    if(i===0&&S.teppe){ const d=b16*16; for(const n of a) for(const u of [-.05,.05]) tone(musInn,hz(n+12+u),t,d*1.08,.028*S.teppe,{type:'sawtooth',a:d*.3,lp:S.fare?1100:780,holdt:.75}); }
    if(S.fare){ if(i%2===0) tone(musInn,hz(a[0]+(i===14?12:0)),t,b16*1.7,.17,{type:'sawtooth',lp:520}); if(i%2===0) tone(musInn,hz(a[(i/2)%3]+24),t,b16*1.4,.035,{type:'square',lp:1500}); }
    else { const bm=[1,0,0,0,0,0,.7,0,.9,0,0,0,.6,0,.5,0][i]; if(bm&&S.bass){ const n=a[0]+(i===6||i===14?7:0); tone(musInn,hz(n),t,b16*2.6,.17*S.bass*bm,{type:'triangle'}); tone(musInn,hz(n+12),t,b16*1.6,.035*S.bass*bm,{type:'square',lp:700}); }
      if(S.plukk&&i%2===0){ const v=[0,1,2,1,3,2,1,2][i/2], n=v===3?a[0]+24:a[v]+12; tone(musInn,hz(n+12),t,.28,.06*S.plukk,{type:'triangle'}); tone(musInn,hz(n+24),t,.12,.018*S.plukk); } }
    if(S.mel){ const m=S.mel[runde%S.mel.length]; if(m&&i%2===0){ const p=(takt*8+i/2)%m.length, n=m[p]; if(n){ let l=1; while(l<4&&!m[(p+l)%m.length]) l++; const d=b16*2*l*.95; if(S.fare){ tone(musInn,hz(n),t,d,.07,{type:'sawtooth',lp:1700,a:.02,holdt:.5}); } else { stem(hz(n),t,d,.085*ned); tone(musInn,hz(n+12),t,d*.5,.014*ned); } } } }
    const T=S.tromme*ned; if(T){ const slag=S.fare?[1,0,0,.5,0,0,.8,0,1,0,.5,0,.8,0,.6,.6][i]:[1,0,0,0,0,0,0,0,1,0,0,0,0,0,.4,0][i]; if(slag) tone(musInn,S.fare?120:130,t,.17,.26*T*slag,{til:44});
      if(!S.fare&&(i===4||i===12)) { sus(musInn,t,.13,.075*T,{type:'highpass',f:1700}); tone(musInn,210,t,.07,.05*T); } if(S.fare&&i%8===4){ sus(musInn,t,.16,.1*T,{type:'highpass',f:1300}); }
      if(i%2===0||S.fare) sus(musInn,t,.04,(i%4===2?.04:.022)*T,{type:'highpass',f:7000}); }
    s16++; if(s16>=takter*16){ s16=0; runde++; } return b16; }

  // ---------- Effekter ----------
  let mRekke=0, mSist=-9; const na=()=>ac.currentTime+.005, SKALA=[0,2,4,7,9,12,14,16,19,21,24];
  const L={
    mynt(){ const t=na(); mRekke=t-mSist<1.6?Math.min(mRekke+1,SKALA.length-1):0; mSist=t; const f=hz(84+SKALA[mRekke]); tone(fx,f,t,.09,.09,{type:'triangle'}); tone(fx,f*1.335,t+.06,.32,.1,{type:'triangle'}); tone(fx,f*2.67,t+.06,.2,.025); },
    hent(){ const t=na(); sus(fx,t,.16,.08,{f:700,til:2600,q:1.5}); tone(fx,430,t,.13,.12,{type:'triangle',til:860}); tone(fx,860,t+.09,.2,.09,{type:'triangle',til:1290}); },
    lever(){ const t=na(); [67,72,76,79,84].forEach((n,i)=>{ const q=t+i*.095,l=i===4?.75:.2; tone(fx,hz(n),q,l,.1,{type:'triangle',holdt:.3}); tone(fx,hz(n-12),q,l,.05,{type:'square',lp:1500}); }); [76,79,88].forEach(n=>tone(fx,hz(n),t+.38,.9,.05,{type:'triangle'})); for(let i=0;i<6;i++) tone(fx,hz(96+SKALA[i]),t+.42+i*.05,.25,.018); },
    nei(){ const t=na(); tone(fx,196,t,.16,.1,{type:'square',lp:800}); tone(fx,147,t+.15,.26,.11,{type:'square',lp:700}); },
    skru(){ const t=na(); for(let i=0;i<4;i++){ sus(fx,t+i*.045,.025,.16,{f:2600+i*250,q:4}); } tone(fx,1500+r()*300,t+.17,.09,.05,{type:'triangle'}); sus(fx,t+.17,.05,.12,{f:900,q:2}); },
    triks(){ const t=na(); sus(fx,t,1.1,.3,{f:350,til:2600,q:.9,a:.35}); [0,4,7,12,16,19].forEach((n,i)=>tone(fx,hz(76+n),t+.12+i*.09,.28,.04,{type:'triangle'})); },
    sirene(){ const t=na(); for(let i=0;i<2;i++){ tone(fx,520,t+i*1.1,.56,.085,{type:'sawtooth',til:880,a:.08,lp:1900,holdt:.9}); tone(fx,880,t+i*1.1+.55,.55,.085,{type:'sawtooth',til:520,a:.03,lp:1900,holdt:.9}); } },
    rumle(){ const t=na(); sus(fx,t,.6,.5,{type:'lowpass',f:170+r()*160,a:.06}); for(let i=0;i<3;i++) sus(fx,t+r()*.4,.12,.3,{f:600+r()*1000,q:1.4}); tone(fx,62+r()*20,t,.45,.16,{type:'triangle',til:38}); },
    torden(){ const t=na(); sus(fx,t,.12,.4,{type:'highpass',f:1600}); sus(fx,t+.04,1.6,.7,{type:'lowpass',f:520,til:90}); sus(fx,t+.5,1.4,.3,{type:'lowpass',f:200,til:70,a:.2}); },
    dunk(v=1){ const t=na(); tone(fx,150,t,.32+v*.15,.3*v,{til:42}); sus(fx,t,.16,.42*v,{f:850,q:.7}); tone(fx,330,t,.12,.12*v,{type:'triangle',til:120}); if(v>.8) sus(fx,t+.05,.6,.16*v,{type:'lowpass',f:420,til:120}); },
    slipp(){ const t=na(); tone(fx,900,t,.32,.07,{type:'sine',til:300}); sus(fx,t,.2,.06,{f:1800,til:700}); },
    klikk(){ const t=na(); tone(fx,540,t,.06,.07,{type:'triangle'}); },
    turbo(){ const t=na(); sus(fx,t,.9,.42,{f:260,til:1900,q:.7,a:.1}); tone(fx,90,t,.5,.16,{type:'sawtooth',til:190,lp:600}); },
    forbi(){ const t=na(); sus(fx,t,.5,.2,{f:1300,til:350,q:.8,a:.12}); },
    fanfare(){ L.lever(); const t=na()+.9; [[72,.18],[72,.12],[79,.3],[76,.15],[84,1.1]].reduce((q,[n,d])=>{ tone(fx,hz(n),q,d*1.1,.11,{type:'sawtooth',lp:2300,holdt:.6,a:.015}); tone(fx,hz(n-5),q,d*1.1,.06,{type:'sawtooth',lp:1700,holdt:.6,a:.015}); return q+d; },t); },
    trikk(v){ const t=na(); for(let i=0;i<3;i++){ tone(miljo,1975,t+i*.24,.4,.1*v); tone(miljo,2960,t+i*.24,.25,.05*v); } },
    // ---------- Kalles hvert bilde ----------
    steg({paa=true,musikk=true,pause=false,flyr=false,type='rod',fart=0,maks=34,turbo=false,stig=0,hoyde=50,trar=0,vann=0,natt:nt=0,stil:st='rolig',spenning=0,snakker=false,trikkAvst=999}={}){
      const t=ac.currentTime, F=FLYLYD[type]||FLYLYD.rod, q=klem(Math.abs(fart)/maks,0,2.2), aktiv=paa&&flyr&&!pause; natt=nt; spenn=spenning;
      mot(alt.gain,paa?.9:0,.06); mot(motor.gain,aktiv?.12:0,.15); mot(miljo.gain,paa&&!pause?.9:0,.2);
      const heli=type==='heli', gr=F.f*(heli?1+q*.12:.72+q*.42)*(1+stig*.16); for(const o of osc) mot(o.o.frequency,gr*o.m,.1); mot(mLp.frequency,F.lp*(.7+q*.45)*(turbo?1.4:1)); mot(hLfo.frequency,heli?12.5+q*2.5:gr/3,.15); mot(hDyb.gain,F.hakk);
      mot(slagG.gain,heli?4:0); mot(hylG.gain,F.jet*4*Math.min(1.2,q)+(turbo?.75:0),turbo?.08:.3); mot(hylF.frequency,turbo?1150:620+q*350);
      mot(vG.gain,aktiv?klem((Math.abs(fart)-14)/95,0,1)**1.3*.55+Math.max(0,-stig)*.09:.012,.2); mot(vF.frequency,330+Math.abs(fart)*12+Math.sin(t*.7)*60);
      const lavt=klem(1-(hoyde-8)/75,0,1); mot(byG.gain,paa&&!pause?.07+.2*lavt*(1-trar*.7)*(1-nt*.5):0,.5);
      const f=trar*(.35+.65*lavt); if(!pause&&t>nesteFugl){ nesteFugl=t+(.5+r()*2.4)/(.25+f); if(f>.06) (nt>.9?(r()<.3?ugle:()=>{}):fugl)(t+.02,.045*(.4+f)); }
      if(!pause&&trikkAvst<110&&t>nesteKlokke){ nesteKlokke=t+9+r()*8; L.trikk(1-trikkAvst/130); }
      musPaa=musikk&&paa; mot(mus.gain,!musPaa?0:snakker?.32:pause?.5:.85,.18); bytt(st);
      if(!gang){ gang=true; tid=t+.05; } if(tid<t-.25) tid=t+.03; while(tid<t+.18){ if(!musPaa){ tid=t+.2; break; } tid+=steg(tid); } } };
  return L; }
