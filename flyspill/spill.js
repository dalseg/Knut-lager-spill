// Flygeren Knut: styring, oppdrag, verksted, jordskjelv og moduser
import {scene,luft,kam,tegn,settTid,settDetalj,maalFart,TIDNAVN,R} from './grafikk.js';
import * as G_ from './grafikk.js';
import {THREE,leggTil,taBort,gy,topp,sted,kart,kartKlar,bilde,byttBilde,hus,egne,husVed,losne,glemTak,ting,fritt,tingVed,folk,STED,BANE,settSkadet,mormorHus,lysPaa,tog,spor,oppdaterTog,oppdaterTrafikk,trafikk,nyTing,nyttBygg,antallFaste,skyer,FLY,skygge,tex} from './verden.js';
import {mat} from './grafikk.js';
import {lagLyd} from './lyd.js';
const $=i=>document.getElementById(i), B=window.BILDER, V=THREE.Vector3;
const img=(k,s='')=>`<img src="${B[k]}" alt="" style="${s}">`;
const klem=(v,a,b)=>Math.max(a,Math.min(b,v)), r1=()=>Math.random(), velg=a=>a[Math.floor(r1()*a.length)];
const avst=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// ---------- Utstyr ----------
const FLYDATA={rod:{n:'Det røde flyet',b:'rodSide',fart:34},heli:{n:'Helikopteret',b:'heliSide',fart:32},blaa:{n:'Det blå flyet',b:'blaSide',fart:44},gull:{n:'Gullflyet',b:'gullSide',fart:56}};
const VARER=[
  {id:'propell',b:'propell',n:'Raskere propell',t:'Alle flyene går fortere.',p:50},
  {id:'royk',b:'royk',n:'Triksrøyk',t:'Trykk Y og gjør triks med regnbuerøyk.',p:80},
  {id:'heli',b:'heliHalv',n:'Helikopter med krok',t:'Kan stå stille i lufta og løfte trær.',p:140,fly:1},
  {id:'motor',b:'motor',n:'Rakettmotor',t:'Hold X for å fly superfort.',p:120},
  {id:'klo',b:'klo',n:'Gripeklo',t:'Helikopteret kan løfte store steinhauger.',p:120,krev:'heli'},
  {id:'blaa',b:'blaSide',n:'Blått fly',t:'To propeller. Raskere enn det røde.',p:220,fly:1},
  {id:'magnet',b:'magnet',n:'Magnet',t:'Helikopteret kan løfte biler. Mynter kommer til deg.',p:150,krev:'heli'},
  {id:'gull',b:'gullSide',n:'Gullflyet',t:'Premieflyet! Det raskeste av alle.',p:500,fly:1},
];
const VERN=[
  {id:'sand',b:'sand',n:'Sandsekker',p:15},{id:'bjelke',b:'bjelke',n:'Støttebjelker',p:20},{id:'fjaer',b:'fjaer',n:'Fjærer under huset',p:20},{id:'nett',b:'nett',n:'Sikkerhetsnett',p:20},{id:'kuppel',b:'kuppel',n:'Kuppel',p:40},
];
const KLOSSER=[['hus','hus','Rødt hus'],['gult','gult','Gult hus'],['blokk','blokk','Blokk'],['skyskraper','skyskraper','Skyskraper'],['stasjon','stasjon','Togstasjon'],['laave','laave','Låve'],['sykehus','sykehus','Sykehus'],['tre','tre','Tre'],['gran','gran','Grantre'],['bil','bil','Bil']];

// ---------- Lagring ----------
let modus='lett', S=null;
const NY=()=>({mynter:0,eier:{},vern:{sand:2},fly:'rod',bygd:false,oppdrag:0,skadet:[],flyttet:{},satt:[],finale:false,sisteSkjelv:0,kart:'oslo'});
const lagreId=()=>'flygeren-knut-v1-'+modus;
function lagre(){ if(!S) return; try{ S.skadet=hus.filter(b=>b.skadet).map(b=>b.id); localStorage.setItem(lagreId(),JSON.stringify(S)); }catch(e){} }
function hent(m){ try{ return JSON.parse(localStorage.getItem('flygeren-knut-v1-'+m)); }catch(e){ return null; } }
const eier=k=>k==='rod'||k==='krok'&&S.eier.heli||!!S.eier[k];
let tidV='dag',detV='auto'; try{ tidV=localStorage.getItem('flygeren-tid')||'dag'; detV=localStorage.getItem('flygeren-detalj')||'auto'; }catch(e){} if(!TIDNAVN[tidV]) tidV='dag'; settTid(tidV); if(detV!=='auto') settDetalj(detV); const lagreValg=()=>{ try{ localStorage.setItem('flygeren-tid',tidV); localStorage.setItem('flygeren-detalj',detV); localStorage.setItem('flygeren-lyd',lyd?'1':'0'); localStorage.setItem('flygeren-musikk',musikk?'1':'0'); }catch(e){} };
let snuOpp=false; try{ snuOpp=localStorage.getItem('flygeren-snu')==='1'; }catch(e){}

// ---------- Lyd ----------
let AC=null, LY=null, lyd=true, musikk=true, snakker=0; try{ lyd=localStorage.getItem('flygeren-lyd')!=='0'; musikk=localStorage.getItem('flygeren-musikk')!=='0'; }catch(e){}
const LYD=new Proxy({},{get:(_,k)=>(...a)=>{ if(lyd&&LY) try{ LY[k](...a); }catch(e){} }}); // stille til første trykk har åpnet lyden
function startLyd(){ try{ if(!AC){ AC=new (window.AudioContext||window.webkitAudioContext)(); LY=lagLyd(AC); } if(AC.state!=='running') AC.resume(); }catch(e){} }
for(const h of ['pointerup','keydown']) addEventListener(h,()=>{ if(AC&&AC.state!=='running'&&!document.hidden) startLyd(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ AC?.suspend(); TS?.cancel(); snakker=0; } else AC?.resume(); });
let lydT=0; const trRute=new Map(), TR=45, trNk=(x,z)=>Math.round(x/TR)*1000+Math.round(z/TR); for(const t of ting) if(t.tre){ const k=trNk(t.x,t.z); trRute.set(k,(trRute.get(k)||0)+1); }
function lydSteg(dt){ if(!LY||(lydT-=dt)>0) return; lydT=.05; const p=P.pos, flyr=fase==='fly'||fase==='lett'; let n=0; for(let i=-1;i<2;i++) for(let j=-1;j<2;j++) n+=trRute.get(trNk(p.x+i*TR,p.z+j*TR))||0;
  const stil=Q?'skjelv':flyr?(O?'oppdrag':'fly'):'rolig';
  LY.steg({paa:lyd,musikk,pause,flyr,type:P.fly,fart:P.fart,maks:maksFart(),turbo:P.turbo,stig:P.stig,hoyde:p.y-gy(p.x,p.z),trar:klem(n/90,0,1),natt:G_.U.natt.value,stil,spenning:O?.tid?klem(1-O.tid/25,0,1):0,snakker:snakker>performance.now(),trikkAvst:Math.hypot(tog.pos.x-p.x,tog.pos.z-p.z)}); }
let stemme=null; const TS=window.speechSynthesis; const finnS=()=>{ stemme=TS.getVoices().find(x=>/^(nb|no|nn)/i.test(x.lang))||null; }; if(TS){ finnS(); TS.onvoiceschanged=finnS; }
function si(t){ if(!lyd||!TS||!stemme) return; TS.cancel(); const u=new SpeechSynthesisUtterance(t.replace(/<[^>]+>/g,' ')); u.voice=stemme; u.lang=stemme.lang; snakker=performance.now()+800+t.length*75; u.onend=()=>{ if(!TS.speaking) snakker=0; }; TS.speak(u); }
let meldT=0; function meld(t,sek=2.6,snakk=true){ $('meldning').innerHTML=t; $('meldning').classList.add('vis'); document.body.classList.add('melder'); meldT=sek; if(snakk) si(t); }
function flyt(t){ const e=document.createElement('span'); e.innerHTML=t; const f=$('flyt'); e.style.top=52-f.childElementCount%3*7+'%'; f.append(e); setTimeout(()=>e.remove(),1200); }

const klokke=[]; const om=(f,ms)=>klokke.push({t:ms/1000,f}); // følger spilltiden, så pause virker
// ---------- Tegneflate ----------

// ---------- Input ----------
const tast={}, forr={}, tk={A:0,X:0,Y:0}, ts={x:0,y:0}; let inn={x:0,y:0}, ned={}, trykt={};
addEventListener('keydown',e=>{ tast[e.code]=1; if(/^(Space|Tab|Arrow)/.test(e.code)) e.preventDefault(); }); addEventListener('keyup',e=>{ tast[e.code]=0; }); addEventListener('blur',()=>{ for(const k in tast) tast[k]=0; });
{ const st=$('stikke'),p=st.firstElementChild; let id=null;
  addEventListener('touchstart',()=>{ $('touch').hidden=false; document.body.classList.add('touch'); },{once:true});
  const f=e=>{ for(const t of e.changedTouches) if(t.identifier===id){ const r=st.getBoundingClientRect(); let x=(t.clientX-r.left)/r.width*2-1,y=(t.clientY-r.top)/r.height*2-1; const l=Math.max(1,Math.hypot(x,y)); ts.x=x/l; ts.y=y/l; p.style.transform=`translate(${ts.x*44}px,${ts.y*44}px)`; } e.preventDefault(); };
  st.addEventListener('touchstart',e=>{ id=e.changedTouches[0].identifier; f(e); },{passive:false}); st.addEventListener('touchmove',f,{passive:false});
  for(const n of ['touchend','touchcancel']) st.addEventListener(n,e=>{ for(const t of e.changedTouches) if(t.identifier===id){ id=null; ts.x=ts.y=0; p.style.transform=''; } });
  for(const k of ['A','X','Y']){ const b=$('t'+k); b.addEventListener('touchstart',e=>{ tk[k]=1; e.preventDefault(); },{passive:false}); for(const n of ['touchend','touchcancel']) b.addEventListener(n,()=>{ tk[k]=0; }); } }
function les(){
  let x=(tast.ArrowRight||tast.KeyD?1:0)-(tast.ArrowLeft||tast.KeyA?1:0)+ts.x, y=(tast.ArrowDown||tast.KeyS?1:0)-(tast.ArrowUp||tast.KeyW?1:0)+ts.y;
  const n={A:tast.Space||tast.Enter||tk.A,X:tast.KeyF||tast.ShiftLeft||tk.X,Y:tast.KeyR||tast.KeyE||tk.Y,syn:tast.KeyC,fly:tast.KeyQ,meny:tast.KeyM||tast.Tab||tast.Escape,opp:tast.ArrowUp||tast.KeyW,ned:tast.ArrowDown||tast.KeyS,v:tast.ArrowLeft||tast.KeyA,h:tast.ArrowRight||tast.KeyD,B:tast.Escape};
  for(const g of navigator.getGamepads?.()||[]){ if(!g) continue; const p=i=>g.buttons[i]?.pressed,a=g.axes[0]||0,b=g.axes[1]||0; if(Math.hypot(a,b)>.18){ x+=a; y+=b; } if(p(14)){x--;n.v=1} if(p(15)){x++;n.h=1} if(p(12)){y--;n.opp=1} if(p(13)){y++;n.ned=1} if(b<-.6)n.opp=1; if(b>.6)n.ned=1; if(a<-.6)n.v=1; if(a>.6)n.h=1; if(p(0))n.A=1; if(p(1)){n.syn=1;n.B=1} if(p(2)||p(7))n.X=1; if(p(3))n.Y=1; if(p(4)||p(5))n.fly=1; if(p(9)||p(8))n.meny=1; }
  inn={x:klem(x,-1,1),y:klem(y,-1,1)}; ned=n; trykt={}; for(const k in n){ trykt[k]=n[k]&&!forr[k]; forr[k]=n[k]; }
}

// ---------- Flyet ----------
const P={pos:new V(-170,30,40),yaw:2.6,stig:0,krengning:0,sving:0,fart:0,fly:'rod',triks:0,triksT:0,treff:0,bunn:0};
const fly={}; for(const k in FLY){ fly[k]=FLY[k](); fly[k].scale.setScalar(.88); fly[k].visible=false; fly[k].rotation.order='YXZ'; leggTil(fly[k]); }
const pSkygge=skygge(4); leggTil(pSkygge);
const tau=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1,6),mat({farge:0x5a4632})); tau.visible=false; leggTil(tau);
const redskap=bilde('krok',2.8); redskap.visible=false; leggTil(redskap);
let utsikt='ute', fase='start', pause=true, tid=0; // fase: start, gaa, lett (takeoff), fly
const erHeli=()=>P.fly==='heli';
const maksFart=()=>FLYDATA[P.fly].fart*(eier('propell')?1.2:1);

// cockpit
const DASH={rod:['#d8372b','#a3261d'],blaa:['#2f7fd0','#1f5c9e'],gull:['#f2b90c','#c98d08'],heli:['#f6c619','#cf9d0c']};
let dashFor='';
function byggCockpit(){ if(dashFor===P.fly) return; dashFor=P.fly; const [a,b]=DASH[P.fly],h=erHeli(),S='stroke="#2c1c14" stroke-width="7" stroke-linejoin="round"';
  const maaler=(x,id,f,t)=>`<circle cx="${x}" cy="178" r="56" fill="#fffaf0" ${S}/><path d="M${x-36} 204A44 44 0 1 1 ${x+36} 204" fill="none" stroke="${f}" stroke-width="10"/><g id="${id}"><path d="M${x-5} 180 ${x} 134 ${x+5} 180Z" fill="#e2382c" stroke="#2c1c14" stroke-width="3"/></g><circle cx="${x}" cy="178" r="8" fill="#2c1c14"/><text x="${x}" y="222" text-anchor="middle" font-size="18" font-weight="800" fill="#2c1c14">${t}</text>`;
  const haand=(x,s)=>`<path d="M${x-s*70} 380 ${x-s*18} 262 ${x+s*14} 276 ${x-s*10} 380Z" fill="#7a4a2a" ${S}/><ellipse cx="${x-s*8}" cy="272" rx="27" ry="13" transform="rotate(${s*20} ${x-s*8} 272)" fill="#f3e6cf" ${S}/><circle cx="${x}" cy="254" r="21" fill="#ffd3ae" ${S}/>`;
  $('cockpit').innerHTML=`<svg viewBox="0 0 1000 320">${h?`<path d="M-30 130C60-300 120-700 60-1500M1030 130C940-300 880-700 940-1500" fill="none" stroke="#2c1c14" stroke-width="30"/><path d="M-30 130C60-300 120-700 60-1500M1030 130C940-300 880-700 940-1500" fill="none" stroke="${a}" stroke-width="16"/>`:
   `${P.fly==='rod'?`<g id="prop" style="transform-origin:500px 40px"><circle cx="500" cy="40" r="250" fill="#fff" opacity=".13"/><path d="M488 40 482-200 500-212 518-200 512 40 518 280 500 292 482 280Z" fill="#c9cdd4" opacity=".5"/></g>`:''}<ellipse cx="500" cy="150" rx="215" ry="125" fill="${a}" ${S}/><path d="M400 58Q500 20 600 58" fill="none" stroke="#fff" stroke-width="9" opacity=".55" stroke-linecap="round"/>${P.fly==='rod'?'<circle cx="500" cy="38" r="22" fill="#f2c230" '+S+'/>':P.fly==='gull'?`<path d="m500 34 9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3Z" fill="#e2382c" ${S}/>`:`<path d="M470 30h60l14 60h-88Z" fill="#fff" ${S}/>`}`}
   <path d="M-2500 400V150Q-200 96 180 96H820Q1200 96 3500 150V400Z" fill="${b}" ${S}/><path d="M-2500 156Q-200 104 180 104H820Q1200 104 3500 156" fill="none" stroke="${a}" stroke-width="12"/>
   ${maaler(322,'nFart','#2f9e3c','FART')}${maaler(678,'nHoy','#2f6fd0','HØYDE')}<circle cx="500" cy="176" r="77" fill="#5f9c4b" ${S}/>
   <g id="ratt" style="transform-origin:500px 330px"><path d="M412 262Q500 306 588 262" fill="none" stroke="#2c1c14" stroke-width="30" stroke-linecap="round"/><path d="M412 262Q500 306 588 262" fill="none" stroke="#5d646e" stroke-width="16" stroke-linecap="round"/>${haand(405,1)}${haand(595,-1)}</g></svg><canvas id="radar" width="220" height="220" style="left:42.8%;top:32.5%;width:14.4%;border-radius:50%"></canvas>`; }
let radarT=0;
function tegnRadar(){ const c=$('kart').hidden?$('radar'):$('kart'); if(!c) return; const g=c.getContext('2d'),M=110,sk=110/190,p=P.pos; g.setTransform(1,0,0,1,0,0); g.fillStyle='#a3ad84'; g.fillRect(0,0,220,220); g.translate(M,M); g.rotate(-P.yaw); g.scale(sk,sk); g.translate(-p.x,-p.z);
  const Q0=window.OSLO.omr; g.imageSmoothingEnabled=true; { const kx=kart.width/(Q0[2]-Q0[0]),kz=kart.height/(Q0[3]-Q0[1]),r=280; let x0=Math.max(Q0[0],p.x-r),x1=Math.min(Q0[2],p.x+r),z0=Math.max(Q0[1],p.z-r),z1=Math.min(Q0[3],p.z+r); if(x1>x0&&z1>z0) g.drawImage(kart,(x0-Q0[0])*kx,(z0-Q0[1])*kz,(x1-x0)*kx,(z1-z0)*kz,x0,z0,x1-x0,z1-z0); } g.fillStyle='#e2382c'; for(const b of hus) if(b.skadet) g.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d); g.fillStyle='#2458a8'; g.beginPath(); g.arc(tog.pos.x,tog.pos.z,9,0,7); g.fill();
  const m=maal(); if(m){ let x=m.x,z=m.z; const d=Math.hypot(x-p.x,z-p.z); if(d>160){ x=p.x+(x-p.x)/d*160; z=p.z+(z-p.z)/d*160; } g.fillStyle='#ffe000'; g.strokeStyle='#2c1c14'; g.lineWidth=5; g.beginPath(); g.arc(x,z,17,0,7); g.fill(); g.stroke(); }
  g.setTransform(1,0,0,1,M,M); g.fillStyle='#fff'; g.strokeStyle='#2c1c14'; g.lineWidth=5; g.beginPath(); g.moveTo(0,-20); g.lineTo(14,16); g.lineTo(0,8); g.lineTo(-14,16); g.closePath(); g.fill(); g.stroke(); }

// ---------- Partikler, mynter, ringer og lysstråle ----------
const part=[]; for(let i=0;i<70;i++){ const m=bilde('stov',1,{gj:true}); { const o=m.material; m.material=o.clone(); m.material.onBeforeCompile=o.onBeforeCompile; } m.visible=false; leggTil(m); part.push({m,t:0}); } let pi=0;
function puff(p,h=5,farge=0xffffff,liv=1.2,v){ const q=part[pi++%part.length]; q.t=q.liv=liv; q.h=h; q.v=v; q.m.position.copy(p); q.m.material.color.set(farge); q.m.visible=true; }
const REGNBUE=[0xff5a5a,0xffa53a,0xffe14a,0x7ddc6a,0x5ab6ff,0xb77bff];
const mynter=[]; function nyeMynter(){ const a=r1()*7,cx=-340+r1()*740,cz=-420+r1()*840; let y=0; for(let i=0;i<6;i++) y=Math.max(y,topp(cx+Math.sin(a)*i*15,cz-Math.cos(a)*i*15)); y+=9+r1()*16; for(let i=0;i<6;i++){ const m=bilde('mynt',5); m.position.set(cx+Math.sin(a)*i*15,y,cz-Math.cos(a)*i*15); leggTil(m); mynter.push(m); } }
const ringG=new THREE.TorusGeometry(11,1.1,10,36), ringM=mat({farge:0xffc81f}); let ringer=[];
const strale=new THREE.Mesh(new THREE.CylinderGeometry(7,7,170,24,1,true),new THREE.MeshBasicMaterial({color:0xffe53a,transparent:true,opacity:.36,side:THREE.DoubleSide,depthWrite:false})); strale.userData.luft=true; strale.visible=false; leggTil(strale);
const maalIkon=bilde('batteri',7); maalIkon.visible=false; leggTil(maalIkon);
const fall=[]; // ting som faller ned eller hentes opp
function slippNed(k,til,ferdig){ const m=bilde(k,6); m.position.copy(P.pos); leggTil(m); fall.push({m,fra:P.pos.clone(),til:new V(til.x,til.bygning?gy(til.x,til.z)+til.h*.8:gy(til.x,til.z),til.z),t:0,ferdig}); }
let last=null, lastM=null; // liten ting vi bærer
function settLast(k){ if(lastM) taBort(lastM); last=k; lastM=k?bilde(k,4):null; if(lastM) leggTil(lastM); hud(); }
let loft=null; // stor ting i kroken

// ---------- Oppdrag ----------
let O=null, ventO=4, Q=null, sisteType='';
const hint=(navn,pos,k,b)=>({gj:'hent',ting:k,pos,tekst:`Fly til ${navn} og hent ${b}!`});
const lever=(navn,pos,b,etter)=>({gj:'lever',pos,tekst:`Fly til ${navn} med ${b}!`,etter});
const HELI='heli', naer=(h,m=430)=>Math.hypot(h.x-20,h.z)<m, etHus=()=>velg(hus.filter(h=>h.navn.startsWith('huset i ')&&naer(h,340)&&h.w*h.d>90&&h.h>8&&!h.skadet));
const flypl={get x(){return folk.mekaniker.x},get z(){return folk.mekaniker.z}};
function dyttTre(){ const p=spor.pkt(tog.s+tog.ret*(90+r1()*60)>spor.L-30||tog.s+tog.ret*150<30?spor.L*.5:tog.s+tog.ret*(90+r1()*60)); return nyTing('treFalt',p.x,p.z); }
const OPPDRAG={
  strom:{hvem:'mormor',lonn:40,kan:()=>!mormorHus.lys,lag:()=>({si:'Jeg bor i Telthusbakken og har mistet strømmen! Kan du hente et batteri?',steg:[hint('Alexander Kiellands plass',STED.kiellands,'batteri','batteriet'),lever('mormor i Telthusbakken',mormorHus,'batteriet',()=>{ mormorHus.lys=true; lysPaa(); })],takk:'Tusen takk! Nå har jeg lys igjen!'})},
  ringer:{hvem:'jente',lonn:35,kan:()=>true,lag:()=>{ const f=folk.jente,l=[],a0=r1()*6; for(let i=0;i<5;i++){ const x=f.x+Math.sin(a0+i*1.05)*105,z=f.z-Math.cos(a0+i*1.05)*105; let y=0; for(let q=-20;q<=20;q+=10) for(let w=-20;w<=20;w+=10) y=Math.max(y,topp(x+q,z+w)); l.push({x,z,y:y+17+i%2*5}); } return {si:'Jeg står på toppen av St. Hanshaugen! Kan du fly gjennom ringene?',ringer:l,steg:l.map((p,i)=>({gj:'ring',pos:p,ring:i,tekst:`Fly gjennom ringen! ${i+1} av 5`})),takk:'Så flink du er til å fly!'}; }},
  post:{hvem:'lokforer',lonn:40,kan:()=>true,lag:()=>{ const h=etHus(); return {si:`Posten ligger igjen på Adamstuen! Kan du fly den til ${h.navn}?`,steg:[hint('Adamstuen',STED.adamstuen,'post','postsekken'),lever(h.navn,h,'posten')],takk:'Posten kom fram!'}; }},
  lege:{hvem:'doktor',lonn:45,kan:()=>true,lag:()=>({si:'En bonde har slått seg! Kan du hente legevesken på Lovisenberg sykehus?',steg:[hint('Lovisenberg sykehus',STED.lovisenberg,'lege','legevesken'),lever('bonden på Egebergløkka',folk.bonde,'legevesken')],takk:'Nå er bonden frisk igjen!'})},
  gave:{hvem:'gutt',lonn:45,kan:()=>true,lag:()=>{ const h=hus.find(h=>h.navn==='Litteraturhuset')||etHus(); return {si:'Jeg har bursdag i Stensparken! Gaven min ligger ved Litteraturhuset.',steg:[hint('Litteraturhuset',h,'gave','gaven'),lever('Stensparken',folk.gutt,'gaven')],takk:'Hurra! Tusen takk for gaven!'}; }},
  vann:{hvem:'bonde',lonn:40,kan:()=>true,lag:()=>({si:'Grønnsakene på Egebergløkka er tørste! Kan du hente vann i Svanedammen?',steg:[hint('Svanedammen på St. Hanshaugen',STED.svanedammen,'vann','vann'),lever('Egebergløkka',folk.bonde,'vannet',()=>{ for(let i=0;i<8;i++){ const x=folk.bonde.x-15+r1()*30,z=folk.bonde.z-15+r1()*30; puff(new V(x,gy(x,z)+3,z),7,0x7cc8f2); } })],takk:'Nå vokser grønnsakene!'})},
  tog:{hvem:'lokforer',lonn:55,kan:()=>true,lag:()=>({si:'Trikken kjører, men lunsjen min ble igjen på Bislett!',steg:[hint('Bislett stadion',flypl,'kasse','matkassen'),lever('trikken som kjører',tog.pos,'matkassen')],takk:'Nam! Pling pling!'})},
  verktoy:{hvem:'bygger',lonn:40,kan:()=>true,lag:()=>({si:'Jeg har glemt verktøyet mitt på Bislett!',steg:[hint('Bislett stadion',flypl,'verktoy','verktøykassen'),lever('byggmesteren i Kubaparken',folk.bygger,'verktøyet')],takk:'Nå kan jeg bygge videre!'})},
  bensin:{hvem:'mekaniker',lonn:45,kan:()=>true,lag:()=>{ const p=spor.pkt(spor.L*(.45+r1()*.4)),b=nyTing('bil',p.x+7,p.z,{farge:0xf4c430}); return {si:'En gul bil har gått tom for bensin. Kan du hjelpe?',steg:[hint('Bislett stadion',flypl,'bensin','bensin'),lever('den gule bilen',b,'bensinen')],takk:'Brum brum! Bilen virker!',rydd:()=>b.fjern()}; }},
  triks:{hvem:'jente',lonn:50,kan:()=>eier('royk'),lag:()=>({si:'Kan du gjøre tre triks over St. Hanshaugen?',steg:[1,2,3].map(i=>({gj:'triks',pos:folk.jente,tekst:`Gjør triks over St. Hanshaugen med Y! ${i} av 3`})),takk:'Wow! Det var det kuleste jeg har sett!'})},
  trespor:{hvem:'lokforer',lonn:70,tung:1,kan:()=>eier(HELI),lag:()=>{ const t=dyttTre(); return {si:'Et tre har falt over trikkeskinnene! Trikken kommer ikke fram!',steg:[{gj:'loft',obj:t,pos:t,tekst:'Ta helikopteret og løft treet!'},{gj:'slipp',obj:t,pos:null,ok:()=>!naerSpor(t),tekst:'Slipp treet et stykke fra skinnene!'}],takk:'Nå kan trikken kjøre igjen!'}; }},
  plante:{hvem:'gutt',lonn:60,tung:1,kan:()=>eier(HELI),lag:()=>{ const t=ting.filter(t=>t.tre&&t.y===0&&avst(t,STED.haugen)<70)[Math.floor(r1()*60)],m=STED.idioten; return {si:'Parken som heter Idioten trenger et nytt tre! Kan du flytte ett?',steg:[{gj:'loft',obj:t,pos:t,tekst:'Ta helikopteret og løft treet på St. Hanshaugen!'},{gj:'slipp',obj:t,pos:m,ok:()=>avst(t,m)<34,tekst:'Slipp treet i parken Idioten!'}],takk:'For et fint tre!'}; }},
  bil:{hvem:'mekaniker',lonn:75,tung:1,kan:()=>eier('magnet'),lag:()=>{ const e=sted(10.75275,59.9253),t=nyTing('bil',e.x,e.z,{farge:0xf4c430}),m=STED.kiellands; return {si:'En bil har trillet ut i Akerselva! Løft den opp!',steg:[{gj:'loft',obj:t,pos:t,tekst:'Løft bilen med magneten!'},{gj:'slipp',obj:t,pos:m,ok:()=>avst(t,m)<34,tekst:'Slipp bilen på Alexander Kiellands plass!'}],takk:'Bilen er reddet!'}; }},
  grus:{hvem:'bygger',lonn:70,tung:1,kan:()=>eier('klo')&&fritt.some(t=>t.type==='grus'),lag:()=>{ const t=fritt.find(t=>t.type==='grus'),x=t.x,z=t.z; return {si:'Steinene er i veien for meg. Kan du løfte dem bort?',steg:[{gj:'loft',obj:t,pos:t,tekst:'Løft steinhaugen med gripekloa!'},{gj:'slipp',obj:t,pos:null,ok:()=>Math.hypot(t.x-x,t.z-z)>35,tekst:'Slipp steinene et annet sted!',etter:()=>t.fjern()}],takk:'Der ble det ryddig!'}; }},
  fiks:{hvem:'bygger',lonn:60,kan:()=>hus.some(b=>b.skadet),lag:()=>{ const h=velg(hus.filter(b=>b.skadet)); return {si:`Jordskjelvet ødela ${h.navn}! Hent planker, så fikser vi det!`,steg:[hint('byggmesteren i Kubaparken',folk.bygger,'planker','planker'),lever(h.navn,h,'plankene',()=>fiksBygg(h))],takk:'Nå er huset helt igjen!'}; }},
};
const naerSpor=t=>{ for(let q=0;q<spor.L;q+=7) if(avst(spor.pkt(q),t)<12) return true; return false; };
function fiksBygg(h){ stovsky(h,14); settSkadet(h,false); fritt.filter(t=>t.type==='grus'&&t.hus===h).forEach(t=>t.fjern()); LYD.lever(); lagre(); }
function stovsky(b,n){ for(let i=0;i<n;i++) puff(new V(b.x+(r1()-.5)*b.w*1.3,gy(b.x,b.z)+r1()*b.h*.8,b.z+(r1()-.5)*b.d*1.3),9+r1()*8,0xd8cbb8,1.6); }
const REKKE=['strom','ringer','post'];
function nyttOppdrag(type){ if(!type){ if(S.oppdrag<3) type=REKKE[S.oppdrag]; else if(OPPDRAG.fiks.kan()&&sisteType!=='fiks') type='fiks'; else { const l=Object.keys(OPPDRAG).filter(k=>k!==sisteType&&k!=='fiks'&&OPPDRAG[k].kan()); const t=l.filter(k=>OPPDRAG[k].tung); type=t.length&&r1()<.45?velg(t):velg(l); } if(!OPPDRAG[type].kan()) type='ringer'; }
  const d=OPPDRAG[type]; O={type,...d,...d.lag(),i:0}; sisteType=type; if(O.ringer) O.ringer.forEach((p,i,a)=>{ const m=new THREE.Mesh(ringG,ringM); m.position.set(p.x,p.y,p.z); const n=a[i+1]||a[i-1]; m.rotation.y=Math.atan2(n.x-p.x,n.z-p.z); leggTil(m); ringer.push(m); });
  if(modus==='vansk'){ let l=0,f=P.pos; for(const s of O.steg){ if(s.pos){ l+=avst(f,s.pos); f=s.pos; } } O.tid=32+l/34*2.2+(d.tung?45:0); }
  meld(`${img(d.hvem,'height:110px;display:block;margin:auto')}${O.si}`,4.5); LYD.hent(); hud(); }
const steg=()=>O?.steg[O.i];
function nesteSteg(){ const s=steg(); s.etter?.(); O.i++; if(O.i<O.steg.length){ hud(); si(steg().tekst); return; }
  const {takk,lonn,rydd}=O; if(rydd) om(rydd,15000); const l=modus==='vansk'?Math.round(lonn*1.25):lonn; ryddO(); S.oppdrag++; const g=velg(VERN); S.vern[g.id]=(S.vern[g.id]||0)+1; gi(l); LYD.lever(); meld(`${img('knutJubel')}${takk} &nbsp;${img('mynt','height:34px;vertical-align:middle')} ${l} &nbsp; ${img(g.b,'height:40px;vertical-align:middle')} ${g.n}`,4.2,false); si(takk); ventO=6; sjekkFinale(); lagre(); }
function ryddO(){ ringer.forEach(r=>taBort(r)); ringer=[]; if(last) settLast(null); O=null; hud(); }
function gi(n){ if(modus==='kose') return; const for0=S.mynter; S.mynter+=n; flyt('+'+n); if(n>1) LYD.mynt(); const v=VARER.find(v=>!S.eier[v.id]&&(!v.krev||S.eier[v.krev])&&for0<v.p&&S.mynter>=v.p); if(v){ $('kMeny').classList.add('nytt'); om(()=>{ if(!pause) meld(`${img(v.b,'height:90px;display:block;margin:auto')}Du har råd til ${v.n.toLowerCase()}! Gå til verkstedet.`,4); },4600); } hud(); }
function sjekkFinale(){ if(modus==='kose'||S.finale||!S.eier.gull||S.oppdrag<12) return; S.finale=true; om(()=>{ pause=true; LYD.fanfare(); $('finaleKort').innerHTML=`<div class="midt">${img('trofe','height:170px')}${img('knutJubel','height:190px')}<h2>Knut er byens beste flyger!</h2><p>Du har bygd gullflyet og hjulpet alle i byen. Du kan fly videre så mye du vil.</p></div><button class="skru" id="videre">Fly videre</button>`; $('finale').hidden=false; $('videre').onclick=()=>{ $('finale').hidden=true; pause=false; }; LYD.lever(); si('Hurra! Knut er byens beste flyger!'); },4500); }

// ---------- Jordskjelv ----------
function startSkjelv(){ const a=hus.filter(b=>naer(b,330)&&!b.skadet&&!b.vern&&b!==loft&&b!==mormorHus&&b.h>9&&b.w*b.d>140); a.sort(()=>r1()-.5); a.sort((x,y)=>(y.kjent&&r1()<.8)-(x.kjent&&r1()<.8)); const n=modus==='vansk'?5:3; const sentrum=a.slice(0,n); sentrum.forEach(losne); Q={st:'varsel',t:modus==='vansk'?55:75,mal:sentrum,sir:0}; if(modus==='kose') Q.t=6; if(last) settLast(null); meld(`${img('sirene','height:100px;display:block;margin:auto')}Jordskjelv kommer! Beskytt husene!`,4); hud(); }
const vernIkon=b=>{ const v=b.vern; const m=bilde(v,v==='kuppel'?Math.max(b.w,b.d)*1.1:6,v==='kuppel'?{gj:true}:{}); if(v==='kuppel'){ m.scale.set(Math.max(b.w,b.d)*1.7,b.h*1.5,1); m.position.set(b.x,gy(b.x,b.z)-1,b.z); } else m.position.set(b.x+b.w/2+2,gy(b.x+b.w/2+2,b.z+b.d/2+2),b.z+b.d/2+2); leggTil(m); b.vernM=[m]; if(v!=='kuppel'){ const n=bilde(v,6); n.position.set(b.x-b.w/2-2,gy(b.x-b.w/2-2,b.z+b.d/2+2),b.z+b.d/2+2); leggTil(n); b.vernM.push(n); } };
function beskytt(b){ let k=VERN.map(v=>v.id).reverse().find(k=>S.vern[k]>0); if(!k){ if(modus==='vansk'){ meld('Du er tom for beskyttelse! Kjøp mer i verkstedet.'); LYD.nei(); return; } k='sand'; } else S.vern[k]--; b.vern=k; LYD.hent(); slippNed(k,b,()=>{ vernIkon(b); LYD.dunk(); flyt('Beskyttet!'); }); hud(); }
function skjelvSteg(dt){ Q.t-=dt; if(Q.st==='varsel'){ Q.sir-=dt; if(Q.sir<0){ LYD.sirene(); Q.sir=4; } $('oTid').textContent=Math.ceil(Q.t)+' sekunder igjen'; if(Q.t<=0||(modus!=='kose'&&Q.mal.every(b=>b.vern)&&!fall.length&&Q.t>4&&(Q.t=4,false))){ Q.st='rist'; Q.t=5; LYD.torden(); rist(1); $('oTid').textContent='Det rister!'; meld('Det rister!',2); byttBilde(folk.bygger.m,'byggerRedd'); } }
  else { if((Q.rum=(Q.rum||0)-dt)<0){ Q.rum=.22+r1()*.2; LYD.rumle(); rist(.55+r1()*.25); } for(const b of Q.mal) if(!b.vern){ b.g.position.x=b.x+(r1()-.5)*.9; b.g.rotation.z=(r1()-.5)*.03; } if(r1()<.4){ const x=P.pos.x+(r1()-.5)*300,z=P.pos.z+(r1()-.5)*300; puff(new V(x,topp(x,z)+1,z),12,0xd8cbb8,1.4); }
    if(Q.t<2.2&&!Q.slo){ Q.slo=1; for(const b of Q.mal) if(!b.vern){ settSkadet(b,true); stovsky(b,12); LYD.dunk(); rist(1); const g=nyTing('grus',b.x+b.w/2+4,b.z+b.d/2+3); g.hus=b; } }
    if(Q.t<=0){ let ok=0; for(const b of hus){ if(!b.g) continue; b.g.position.x=b.x; b.g.rotation.z=0; if(b.vern){ if(Q.mal.includes(b)) ok++; b.vernM?.forEach(m=>taBort(m)); b.vern=b.vernM=null; } } byttBilde(folk.bygger.m,'bygger'); const sk=Q.mal.length-ok; Q=null; S.sisteSkjelv=S.oppdrag; ventO=6; if(modus!=='kose'){ gi(ok*15); meld(ok?`Du reddet ${ok} hus!`+(sk?` ${sk} må fikses.`:' Hele byen er trygg!'):'Uff, husene trenger hjelp. Vi fikser dem!',4); if(!S.eier.heli&&S.oppdrag>2) om(()=>{ if(!pause) meld(`${img('heliKrok','height:120px;display:block;margin:auto')}Med et helikopter kan du løfte tunge ting!`,4); },5000); } lagre(); hud(); } } }

// ---------- Hva er målet nå? ----------
function maal(){ if(fase==='gaa') return deler.length?deler[0].position:{x:-181,z:30,y:0}; if(Q) return Q.st==='varsel'?Q.mal.filter(b=>!b.vern).sort((a,b)=>avst(a,P.pos)-avst(b,P.pos))[0]:null; return steg()?.pos||null; }
const NAR=()=>modus==='vansk'?17:22;
function finnLoft(){ if(!erHeli()||loft) return null; const s=steg(); if(s?.gj==='loft'&&avst(s.obj,P.pos)<16) return s.obj; let best=tingVed(P.pos.x,P.pos.z); if(modus==='kose'){ const h=egne.find(b=>avst(b,P.pos)<12)||husVed(P.pos.x,P.pos.z); if(h&&(!best||avst(best,P.pos)>5)) best=h; } return best; }
function handling(){ // hva A gjør akkurat nå
  if(plass) return {t:'Sett ned',f:settNed};
  if(loft) return {t:'Slipp',f:slippLoft};
  if(Q?.st==='varsel'){ const b=Q.mal.filter(b=>!b.vern).find(b=>avst(b,P.pos)<NAR()+6); if(b) return {t:'Beskytt huset',f:()=>beskytt(b),auto:avst(b,P.pos)<14}; }
  const s=steg(); if(s&&!Q&&s.pos&&avst(s.pos,P.pos)<NAR()){ if(s.gj==='hent') return {t:'Hent',auto:avst(s.pos,P.pos)<11,f:()=>{ const m=bilde(s.ting,6); m.position.set(s.pos.x,gy(s.pos.x,s.pos.z),s.pos.z); leggTil(m); fall.push({m,opp:true,fra:m.position.clone(),t:0,ferdig:()=>settLast(s.ting)}); LYD.hent(); nesteSteg(); }}; if(s.gj==='lever'&&!s.brukt) return {t:'Slipp ned',auto:avst(s.pos,P.pos)<11,f:()=>{ s.brukt=true; const k=last||O.steg[0].ting; settLast(null); slippNed(k,s.pos,()=>{ if(steg()===s) nesteSteg(); }); }}; }
  const l=finnLoft(); if(l) return {t:'Løft '+({tre:'treet',gran:'treet',treFalt:'treet',bil:'bilen',grus:'steinene'}[l.type]||'huset'),f:()=>loftOpp(l)};
  return null; }
function loftOpp(o){ const krav=o.bygning?'klo':o.krav; if(!eier(krav)){ meld(krav==='klo'?'Du trenger gripekloa for å løfte dette!':'Du trenger magneten for å løfte dette!'); LYD.nei(); return; } if(o.bygning&&!o.egen){ losne(o); glemTak(o); } loft=o; LYD.hent(); if(steg()?.gj==='loft'&&steg().obj===o) nesteSteg(); hud(); }
function flyttTil(o,x,y,z){ if(o.bygning){ o.x=x; o.z=z; o.y=y; o.g.position.set(x,gy(x,z)+(o.y0||0)+y,z); } else o.sett(x,y,z); }
function slippLoft(){ const o=loft,x=P.pos.x,z=P.pos.z,y0=Math.max(0,o.y); loft=null; o.faller={v:0}; flyttTil(o,x,y0,z); LYD.slipp(); fallende.push(o); hud(); }
const fallende=[];
function landet(o){ const tung=o.bygning?1:o.type==='grus'||o.type==='bil'?.7:.45; LYD.dunk(tung); rist(tung,o); for(let i=0;i<5;i++) puff(new V(o.x+(r1()-.5)*12,gy(o.x,o.z)+1,o.z+(r1()-.5)*12),6,0xd8cbb8); if(o.tre){ o.flyttet(); if(!fritt.includes(o)) fritt.push(o); } if(o.satt!==undefined&&S.satt[o.satt]){ S.satt[o.satt].x=o.x; S.satt[o.satt].z=o.z; } else if(o.tre){ S.flyttet[o.nr]=[Math.round(o.x),Math.round(o.z)]; }
  const s=steg(); if(s?.gj==='slipp'&&s.obj===o){ if(s.ok()){ if(o.type==='treFalt') om(()=>o.fjern(),25000), o.sperrer=false; nesteSteg(); } else { O.i--; meld('Nesten! Løft det en gang til.'); hud(); } } lagre(); }

// ---------- Byggeboks (kosemodus) ----------
let plass=null; // {type, m}
function velgKloss(t){ if(plass) taBort(plass.m); const k=KLOSSER.find(k=>k[0]===t); plass={type:t,m:bilde(k[1],({skyskraper:46,blokk:28,sykehus:18,stasjon:19,tre:10,gran:11,bil:4}[t]||12),{gj:true})}; leggTil(plass.m); meld('Trykk A for å sette ned '+k[2].toLowerCase(),2); hud(); }
const plassPos=()=>{ const l=erHeli()?26:58; return {x:P.pos.x+Math.sin(P.yaw)*l,z:P.pos.z-Math.cos(P.yaw)*l}; };
function settKloss(o,i){ if(['tre','gran','bil'].includes(o.type)) nyTing(o.type,o.x,o.z,{satt:i,farge:[0xe2382c,0x3f8fd8,0xf4c430][i%3]}); else nyttBygg(o.type,o.x,o.z,o.r||0,{satt:i}); }
function settNed(){ const p=plassPos(),o={type:plass.type,x:Math.round(p.x),z:Math.round(p.z),r:Math.round(P.yaw/(Math.PI/2))%2*Math.PI/2}; S.satt.push(o); settKloss(o,S.satt.length-1); for(let i=0;i<8;i++) puff(new V(o.x+(r1()-.5)*18,gy(o.x,o.z)+1,o.z+(r1()-.5)*18),8,0xd8cbb8); LYD.dunk(); lagre(); }

// ---------- Meny ----------
let valg=0, rader=[];
function apneMeny(){ if(fase!=='fly') return; pause=true; valg=0; $('kMeny').classList.remove('nytt'); $('meny').hidden=false; tegnMeny(); }
function lukkMeny(){ $('meny').hidden=true; pause=false; hud(); }
function tegnMeny(){ rader=[]; let h=`<div class="rad"><h2>Verkstedet</h2><b style="font-size:22px">${modus==='kose'?'Alt er gratis':img('mynt','height:28px;vertical-align:middle')+' '+S.mynter}</b><button class="lukk" id="lukk">Fly videre</button></div>`;
  const rad=(b,n,t,p,kl,f)=>{ h+=`<button class="vare ${kl}" data-i="${rader.length}">${img(b)}<span><b>${n}</b><small>${t}</small></span><em>${p}</em></button>`; rader.push(f); };
  if(modus==='kose'){ for(const [t,b,n] of KLOSSER) rad(b,n,'Sett ned så mange du vil.','Bygg','',()=>{ velgKloss(t); lukkMeny(); }); rad('sirene','Lag jordskjelv','Hele byen rister!','Rist','',()=>{ lukkMeny(); if(!Q) startSkjelv(); }); rad('verktoy','Fiks alt','Alle ødelagte hus blir hele.','Fiks','',()=>{ hus.filter(b=>b.skadet).forEach(fiksBygg); lukkMeny(); }); if(S.satt.length) rad('grus','Rydd bort det jeg har bygd','Fjerner alt fra byggeboksen.','Rydd','',()=>{ S.satt=[]; lagre(); location.reload(); }); }
  else { for(const v of VARER){ const e=S.eier[v.id],l=v.krev&&!S.eier[v.krev]; rad(v.b,v.n,l?'Du må bygge helikopteret først.':v.t,e?'Har':v.p,e?'har':S.mynter<v.p||l?'dyr':'',()=>{ if(e) return; if(l||S.mynter<v.p){ LYD.nei(); si(l?'Du må bygge helikopteret først':'Du trenger flere mynter'); return; } S.mynter-=v.p; S.eier[v.id]=1; lagre(); if(v.fly){ $('meny').hidden=true; apneBygg(v.id); } else { LYD.lever(); si(v.n+'! '+v.t); tegnMeny(); } }); }
    h+='<h2 style="margin-top:12px">Beskyttelse mot jordskjelv</h2>'; for(const v of VERN) rad(v.b,v.n,`Du har ${S.vern[v.id]||0}.`,v.p,S.mynter<v.p?'dyr':'',()=>{ if(S.mynter<v.p){ LYD.nei(); return; } S.mynter-=v.p; S.vern[v.id]=(S.vern[v.id]||0)+1; LYD.mynt(); lagre(); tegnMeny(); }); }
  h+='<h2 style="margin-top:12px">Innstillinger</h2>'; rad('sirene','Lyd',lyd?'Lyden er på.':'Lyden er av.',lyd?'På':'Av','',()=>{ lyd=!lyd; if(!lyd) TS?.cancel(); lagreValg(); tegnMeny(); }); rad('jente','Musikk',musikk?'Musikken er på.':'Musikken er av.',musikk?'På':'Av','',()=>{ musikk=!musikk; lagreValg(); tegnMeny(); }); rad('sol','Tid på døgnet','Morgen, dag, kveld eller natt.',TIDNAVN[tidV],'',()=>{ const l=Object.keys(TIDNAVN); tidV=l[(l.indexOf(tidV)+1)%4]; settTid(tidV); lagreValg(); tegnMeny(); }); rad('stjerne','Detaljer',detV==='auto'?'Velger selv det som går fint her.':'Lavere går raskere på mobilen.',{auto:'Auto',hoy:'Høy',middels:'Middels',lav:'Lav'}[detV],'',()=>{ const l=['auto','hoy','middels','lav']; detV=l[(l.indexOf(detV)+1)%4]; settDetalj(detV); lagreValg(); tegnMeny(); }); rad('vinger','Opp og ned',snuOpp?'Dra stikka ned for å fly opp.':'Dytt stikka opp for å fly opp.','Bytt','',()=>{ snuOpp=!snuOpp; try{ localStorage.setItem('flygeren-snu',snuOpp?'1':'0'); }catch(e){} tegnMeny(); }); rad('hangar','Til startskjermen','Spillet er lagret.','Gå','',()=>{ lagre(); location.reload(); });
  h+='<p class="kilde">Kart: © OpenStreetMap-bidragsytere (ODbL), via Overture Maps. Terreng: © Kartverket (CC BY 4.0). Høyder og fasader er delvis gjettet.</p>'; const k=$('menyKort'),s=k.scrollTop; k.innerHTML=h; k.scrollTop=s; $('lukk').onclick=lukkMeny; k.querySelectorAll('.vare').forEach(e=>e.onclick=()=>{ valg=+e.dataset.i; rader[valg](); }); merk(); }
function merk(){ const e=[...$('menyKort').querySelectorAll('.vare')]; e.forEach((x,i)=>x.classList.toggle('valgt',i===valg)); }
const HALV={rod:'rodHalv',heli:'heliHalv',blaa:'blaSide',gull:'gullSide'}; let B_=null;
function apneBygg(id){ pause=true; B_={id,n:0}; $('bygg').hidden=false; tegnBygg(); si('Skru! Trykk mange ganger!'); }
function tegnBygg(){ const f=B_.n>=8; $('byggKort').innerHTML=`<h2 class="midt">${f?FLYDATA[B_.id].n+' er ferdig!':'Bygg '+FLYDATA[B_.id].n.toLowerCase()}</h2>${img(f?FLYDATA[B_.id].b:HALV[B_.id])}<div class="bar"><i style="width:${B_.n/8*100}%"></i></div><button class="skru" id="skru">${f?'Fly!':'Skru! (A)'}</button>`; const i=$('byggKort').querySelector('img'); i.className='bygd'; if(!f&&(B_.id==='blaa'||B_.id==='gull')) i.style.filter=`grayscale(${1-B_.n/8}) opacity(${.4+B_.n/14})`; if(!f) i.style.transform=`rotate(${B_.n%2?2:-2}deg)`; $('skru').onclick=skru; }
function skru(){ if(B_.n<8){ B_.n++; LYD.skru(); if(B_.n===8){ LYD.lever(); si(FLYDATA[B_.id].n+' er ferdig!'); } tegnBygg(); return; } $('bygg').hidden=true; const id=B_.id; B_=null; pause=false; if(id==='rod'){ S.bygd=true; S.mynter=Math.max(S.mynter,0); lagre(); takeoff(); } else { byttFly(id); lagre(); sjekkFinale(); } }

// ---------- HUD ----------
function hud(){ if(!S) return; const k=modus==='kose'; $('mynter').innerHTML=img('mynt')+(k?'Gratis':S.mynter); $('stjerner').hidden=k; $('stjerner').innerHTML=img('stjerne')+S.oppdrag; $('baerer').hidden=!last&&!loft; $('baerer').innerHTML=last?img(last):loft?img(loft.bygning&&!loft.egen?'gult':loft.type):''; $('bensin').hidden=modus!=='vansk'; if(modus==='vansk'&&!$('bensin').firstChild) $('bensin').innerHTML=img('bensin')+'<i><b></b></i>';
  $('kFly').innerHTML=img(FLYDATA[P.fly].b); $('kFly').hidden=fase!=='fly'||Object.keys(FLYDATA).filter(eier).length<2; $('kSyn').hidden=$('kMeny').hidden=fase!=='fly'; $('kSyn').textContent=utsikt==='cockpit'?'Se utenfra':'Cockpit'; $('kMeny').textContent=k?'Byggeboks':'Verksted';
  const s=steg(); $('oppdrag').hidden=!(fase==='gaa'||O||Q); if(fase==='gaa'){ $('oBilde').src=B.mekaniker; $('oTekst').textContent=deler.length?`Finn delene til flyet! ${deler.length} igjen`:'Gå til hangaren og bygg flyet!'; $('oTid').textContent=''; } else if(Q){ $('oBilde').src=B.sirene; const n=Q.mal.filter(b=>!b.vern).length; $('oTekst').textContent=n?`Beskytt husene! ${n} igjen`:'Alle husene er beskyttet!'; } else if(O){ $('oBilde').src=B[O.hvem]; $('oTekst').textContent=s.tekst; if(modus!=='vansk') $('oTid').textContent=''; }
  $('tX').innerHTML=erHeli()?'▲':img('motor'); $('tX').hidden=fase!=='fly'||!(erHeli()||eier('motor')); $('tY').innerHTML=img('royk'); $('tY').hidden=fase!=='fly'||!eier('royk')||erHeli();
  const m=maal(), ik=fase==='gaa'?null:s?.gj==='hent'?s.ting:s?.gj==='lever'?(O.steg[0].ting):Q?'bjelke':s?.gj==='loft'?'krok':null; maalIkon.visible=!!(m&&ik); if(ik) byttBilde(maalIkon,ik); }

// ---------- Fly og bytte ----------
function byttFly(id){ if(!id){ if(loft) return; const l=['rod','heli','blaa','gull'].filter(eier); id=l[(l.indexOf(P.fly)+1)%l.length]; if(id===P.fly) return; } for(let i=0;i<8;i++) puff(P.pos.clone().add(new V((r1()-.5)*9,(r1()-.5)*6,(r1()-.5)*9)),8); P.fly=S.fly=id; P.triksT=0; LYD.hent(); flyt(FLYDATA[id].n); byggCockpit(); hud(); }
function byttSyn(){ utsikt=utsikt==='cockpit'?'ute':'cockpit'; hud(); }
$('kFly').onclick=()=>{ if(fase==='fly'&&!pause) byttFly(); }; $('kSyn').onclick=()=>byttSyn(); $('kMeny').onclick=apneMeny;
// ---------- Fullskjerm, tilbakesveip og å fortsette der man var ----------
const doc=document, beror=()=>window.matchMedia?.('(pointer:coarse)').matches, fullPaa=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement), nekt='Fullskjerm er sperret her. Åpne lenken i Chrome.';
async function full(si_fra){ const e=doc.documentElement, f=e.requestFullscreen||e.webkitRequestFullscreen; try{ if(!f) throw 0; if(!fullPaa()) await f.call(e,{navigationUI:'hide'}); }catch(x){ if(si_fra) meld(nekt,4); } visFull(); }
let varFull=false; function visFull(){ const p=fullPaa(); $('kFull').hidden=$('sFull').hidden=p; if(varFull&&!p&&!doc.hidden) stans(); varFull=p; }
function stans(){ if(pause||fase==='start'||!beror()) return; huskSted(); pause=true; TS?.cancel(); $('tilbake').hidden=false; } // ut av fullskjerm betyr nesten alltid et sveip fra kanten
for(const h of ['fullscreenchange','webkitfullscreenchange']) doc.addEventListener(h,visFull);
$('kFull').onclick=()=>full(true); $('sFull').onclick=async()=>{ await full(); if(!fullPaa()) $('sFull').textContent=nekt; }; doc.addEventListener('contextmenu',e=>e.preventDefault());
let vakt=false; // et ekstra steg i historikken fanger opp tilbakesveipet
addEventListener('pointerup',()=>{ if(!vakt&&fase!=='start'&&$('tilbake').hidden) try{ history.pushState({flyger:1},''); vakt=true; }catch(e){} });
addEventListener('popstate',()=>{ if(!vakt) return; vakt=false; huskSted(); if(!$('meny').hidden){ lukkMeny(); return; } if(!pause){ huskSted(); pause=true; TS?.cancel(); $('tilbake').hidden=false; } });
function flyVidere(){ $('tilbake').hidden=true; pause=false; if(beror()) full(); }
$('kVidere').onclick=flyVidere;
const STED_ID='flygeren-sist';
function huskSted(){ if(!S||fase!=='fly') return; try{ localStorage.setItem(STED_ID,JSON.stringify({t:Date.now(),modus,fly:P.fly,x:P.pos.x,y:P.pos.y,z:P.pos.z,yaw:P.yaw,utsikt,oppdrag:O?.type})); }catch(e){} }
function hentSted(){ try{ const q=JSON.parse(localStorage.getItem(STED_ID)); return q&&Date.now()-q.t<12*3600e3&&['lett','vansk','kose'].includes(q.modus)&&[q.x,q.y,q.z,q.yaw].every(Number.isFinite)?q:null; }catch(e){ return null; } }
function fortsett(q){ start(q.modus); if(!S.bygd) return; if(FLYDATA[q.fly]&&eier(q.fly)) P.fly=S.fly=q.fly; P.pos.set(q.x,Math.max(q.y,topp(q.x,q.z)+8),q.z); P.yaw=q.yaw; P.fart=erHeli()?0:maksFart()*.8; utsikt=q.utsikt==='cockpit'?'cockpit':'ute'; fase='fly'; ventO=2.5; P.uteFor=false; byggCockpit(); meld('Vi flyr videre!',1.8); if(modus!=='kose'&&OPPDRAG[q.oppdrag]?.kan()) nyttOppdrag(q.oppdrag); hud(); }
addEventListener('pagehide',huskSted); doc.addEventListener('visibilitychange',()=>{ if(doc.hidden) huskSted(); }); setInterval(()=>{ if(!pause) huskSted(); },3000);
function takeoff(){ fase='lett'; P.lt=0; P.pos.set(-172,gy(-172,40)+2.2,40); P.yaw=2.6; P.stig=0; P.fart=4; P.fly=S.fly; byggCockpit(); if(knut) knut.visible=false; $('hud').hidden=false; meld('Klar til å fly? Her går det unna!',2.5); hud(); }
let knut=null; const deler=[];
function startGaa(){ fase='gaa'; $('hud').hidden=false; knut=bilde('knut',5); knut.position.set(-150,gy(-150,76),76); P.pos.copy(knut.position); leggTil(knut); for(const [k,x,z] of [['propell',-136,92],['vinger',-168,72],['verktoy',-150,40]]){ const m=bilde(k,4.5); m.position.set(x,gy(x,z),z); leggTil(m); deler.push(m); } meld(`${img('mekaniker','height:120px;display:block;margin:auto')}Hei, Knut! Velkommen til Bislett! Finn delene, så bygger vi et fly!`,4.5); hud(); }
function gaaSteg(dt){ const l=Math.hypot(inn.x,inn.y), p=knut.position; if(l>.15){ p.x=klem(p.x+inn.x*20*dt,BANE.x0,BANE.x1); p.z=klem(p.z+inn.y*20*dt,BANE.z0,BANE.z1); p.y=gy(p.x,p.z); byttBilde(knut,Math.sin(tid*10)>0?'knutGaa':'knut',inn.x<0); } else byttBilde(knut,deler.length?'knut':'knutBygg'); P.pos.copy(p);
  for(const d of deler.slice()) if(avst(d.position,p)<6){ taBort(d); deler.splice(deler.indexOf(d),1); LYD.hent(); flyt('Bra!'); if(!deler.length) meld('Alle delene! Gå til hangaren.',3); hud(); }
  if(!deler.length&&avst(p,{x:-181,z:30})<9){ fase='bygg'; hud(); apneBygg('rod'); }
  kam.position.lerp(new V(p.x,p.y+11,p.z+22),Math.min(1,dt*5)); kam.rotation.set(-.32,0,0); }

// ---------- Fartsfølelse: risting, vindstriper og virvler fra vingene ----------
const rolig=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; let sjokk=0;
function rist(v,fra){ if(fra) v*=klem(1.25-Math.hypot(fra.x-P.pos.x,fra.z-P.pos.z)/130,0,1); if(v<.05) return; sjokk=Math.min(1,Math.max(sjokk,v)); const k=klem(v,0,1); try{ if(document.body.classList.contains('touch')) navigator.vibrate?.(Math.round(20+k*70)); for(const g of navigator.getGamepads?.()||[]) g?.vibrationActuator?.playEffect?.('dual-rumble',{duration:120+k*260,strongMagnitude:k,weakMagnitude:k*.6})?.catch?.(()=>{}); }catch(e){} }
const STR=46, stripeM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}), striper=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),stripeM,STR), stripeP=[...Array(STR)].map(()=>({p:new V(0,-999,0),l:1})); striper.frustumCulled=false; striper.userData.luft=true; striper.visible=false; leggTil(striper);
const sM=new THREE.Matrix4(),sQ=new THREE.Quaternion(),sS=new V(),sF=new V(),sD=new V(),sZ=new V(0,0,1); let stripeA=0;
function stripeSteg(dt){ const q=Math.abs(P.fart), mal=rolig||fase!=='fly'?0:klem((q-26)/55,0,1)*.75; stripeA+=(mal-stripeA)*Math.min(1,dt*3); striper.visible=stripeA>.02; if(!striper.visible) return; stripeM.opacity=stripeA; const c=Math.cos(P.stig); sF.set(Math.sin(P.yaw)*c,Math.sin(P.stig),-Math.cos(P.yaw)*c); sQ.setFromUnitVectors(sZ,sF);
  stripeP.forEach((s,i)=>{ sD.copy(s.p).sub(kam.position); const f=sD.dot(sF); if(f<2||f>130||sD.lengthSq()-f*f>70*70){ const a=r1()*6.283,r=11+r1()*34,d=f<2&&s.p.y>-900?70+r1()*55:15+r1()*110; s.p.copy(kam.position).addScaledVector(sF,d); s.p.x+=Math.cos(a)*r*-Math.cos(P.yaw); s.p.z+=Math.cos(a)*r*-Math.sin(P.yaw); s.p.y+=Math.sin(a)*r; s.l=.6+r1()*.8; } s.p.addScaledVector(sF,-q*.35*dt); const l=s.l*(2+q*.085); sS.set(.11,.11,l); striper.setMatrixAt(i,sM.compose(s.p,sQ,sS)); }); striper.instanceMatrix.needsUpdate=true; }
const VL=26, virvel=[-1,1].map(side=>{ const g=new THREE.BufferGeometry(), p=new Float32Array(VL*6), c=new Float32Array(VL*8).fill(1), ix=[]; for(let i=0;i<VL-1;i++) ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('color',new THREE.BufferAttribute(c,4)); g.setIndex(ix); const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide})); m.frustumCulled=false; m.userData.luft=true; leggTil(m); return {side,m,p,c,h:[]}; }), VINGE={rod:7.6,blaa:8.6,gull:8.6,heli:0}, vT=new V(); let virvelT=0;
function virvelSteg(dt){ const b=VINGE[P.fly], styrke=fase==='fly'&&utsikt==='ute'&&b?klem((Math.abs(P.krengning)-.22)*2.6+(P.turbo?.55:0)+(P.triksT>0?.6:0),0,.8):0; virvelT-=dt; const ny=virvelT<=0; if(ny) virvelT=.03;
  for(const w of virvel){ if(ny){ vT.set(w.side*b*.9,.1,.2).applyQuaternion(fly[P.fly].quaternion).add(fly[P.fly].position); if(w.h[0]&&vT.distanceTo(w.h[0].p)>40) w.h.length=0; w.h.unshift({p:vT.clone(),a:styrke}); if(w.h.length>VL) w.h.pop(); } let synlig=false; for(let i=0;i<VL;i++){ const q=w.h[Math.min(i,w.h.length-1)]; if(!q) break; const y=.13*(1+i*.03); w.p.set([q.p.x,q.p.y+y,q.p.z,q.p.x,q.p.y-y,q.p.z],i*6); const a=i<w.h.length?q.a*(1-i/VL):0; if(a>.01) synlig=true; w.c[i*8+3]=w.c[i*8+7]=a; } w.m.visible=synlig; if(synlig){ w.m.geometry.attributes.position.needsUpdate=w.m.geometry.attributes.color.needsUpdate=true; } } }
let turboFor=false, naerT=0;
function flySteg(dt){
  const d=FLYDATA[P.fly], heli=erHeli(), m=maal(), pos=P.pos; let sx=inn.x, sy=inn.y*(snuOpp&&!heli?-1:1), turbo=false;
  if(fase==='lett'){ sx=0; P.lt+=dt; sy=P.lt>1?-1.7:0; P.fart=Math.min(maksFart(),P.fart+dt*(P.lt>1?9:14)); if(pos.y>gy(pos.x,pos.z)+42){ fase='fly'; ventO=2.5; hud(); } }
  else if(heli){ const f=-sy*maksFart()*(loft?.75:1); P.fart+=(f-P.fart)*Math.min(1,dt*2.2); }
  else { turbo=ned.X&&eier('motor')&&(modus!=='vansk'||P.bensin>0); const f=maksFart()*(turbo?1.9:1)*(modus==='vansk'&&P.bensin<=0?.5:1)*(P.treff>0?.6:1); P.fart+=(f-P.fart)*Math.min(1,dt*1.6); }
  if(turbo&&!turboFor){ LYD.turbo(); rist(.45); } turboFor=turbo; P.turbo=turbo; P.treff=Math.max(0,P.treff-dt);
  // litt hjelp mot målet i lett modus
  if(m&&fase==='fly'&&!heli&&modus!=='vansk'&&Math.abs(sx)<.12){ let v=Math.atan2(m.x-pos.x,-(m.z-pos.z))-P.yaw; v=Math.atan2(Math.sin(v),Math.cos(v)); if(Math.abs(v)<.7) sx=klem(v*1.6,-.45,.45); }
  // kanten av kartet
  const r=Math.hypot((pos.x-25)/.93,pos.z/1.08); if(r>505&&fase==='fly'){ let v=Math.atan2(25-pos.x,pos.z)-P.yaw; v=Math.atan2(Math.sin(v),Math.cos(v)); if(Math.abs(v)>.6){ sx=Math.sign(v); if(!P.kant){ P.kant=1; meld('Her slutter kartet. Vi snur tilbake!',2); } } } else P.kant=0;
  P.sving+=(sx-P.sving)*Math.min(1,dt*4.5); P.yaw+=P.sving*dt*(heli?1.35:.95+P.fart*.006); P.krengning+=(P.sving*(heli?.25:.62)-P.krengning)*Math.min(1,dt*4);
  const fx=Math.sin(P.yaw),fz=-Math.cos(P.yaw); pos.x+=fx*P.fart*dt; pos.z+=fz*P.fart*dt; if(heli&&r>535){ pos.x+=(25-pos.x)*.01; pos.z*=.99; }
  // hold klaring over hus
  const bakke=gy(pos.x,pos.z); let hoyest=bakke; const se=heli?7:P.fart*1.45; for(let q=-4;q<=se;q+=4) for(const w of [-5,0,5]) hoyest=Math.max(hoyest,topp(pos.x+fx*q-fz*w,pos.z+fz*q+fx*w)); for(const b of egne){ if(b===loft) continue; const dx=b.x-pos.x,dz=b.z-pos.z,fram=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx),rb=Math.hypot(b.w,b.d)/2; if(fram>-rb-3&&fram<se+rb&&side<rb+4) hoyest=Math.max(hoyest,gy(b.x,b.z)+b.h); }
  const klar=heli?Math.max(bakke+15,hoyest+6)+(loft?loft.h+7:0):Math.max(bakke+7,hoyest+5);
  if(heli){ const mal=Math.max(klar,ned.X?bakke+75:0); const v=klem((mal-pos.y)*1.6,-9,20); pos.y+=v*dt; P.stig+=(sy*.22-P.stig)*Math.min(1,dt*4); }
  else { let s=-sy*.55; if(pos.y<klar) s=Math.max(s,Math.min(.95,(klar-pos.y)*.09)); if(pos.y>bakke+105) s=Math.min(s,-.1); if(fase==='lett') s=sy===0?0:.95; P.stig+=(s-P.stig)*Math.min(1,dt*3.2); pos.y=Math.max(bakke+(fase==='lett'?2.2:5),pos.y+Math.sin(P.stig)*P.fart*dt); }
  const tp=topp(pos.x,pos.z); if(tp>bakke+1&&pos.y<tp+2.5&&fase==='fly'){ pos.y+=(tp+3-pos.y)*Math.min(1,dt*9); if(modus==='vansk'&&P.treff<=0){ P.treff=1.6; const t=Math.min(3,S.mynter); S.mynter-=t; flyt(t?'Au! -'+t:'Au!'); LYD.dunk(); rist(.8); hud(); } }
  if((naerT-=dt)<0&&!heli&&fase==='fly'&&P.fart>38&&pos.y-hoyest<7&&hoyest>bakke+6){ naerT=2.5; LYD.forbi(); }
  // triks
  if(trykt.Y&&fase==='fly'){ if(heli){ if(P.triksT<=0){ P.triksT=1; P.triks=3; LYD.triks(); } } else if(!eier('royk')){ meld('Kjøp triksrøyk i verkstedet for å gjøre triks!',2.4); } else if(P.triksT<=0){ P.triksT=1.5; P.triks=P.triks===1?2:1; LYD.triks(); const s=steg(); if(s?.gj==='triks'&&avst(s.pos,pos)<75){ om(()=>{ if(steg()===s) nesteSteg(); },1300); } else if(Object.values(folk).some(f=>avst(f,pos)<60)&&tid-(P.sistWow||-9)>8){ P.sistWow=tid; om(()=>{ flyt('Wow!'); gi(3); },1200); } } }
  if(P.triksT>0){ P.triksT-=dt; if(!heli) puff(pos,3.6,REGNBUE[Math.floor(tid*14)%6],1.5); } else if(turbo&&r1()<dt*34) puff(new V(pos.x-fx*5+(r1()-.5),pos.y-1.6,pos.z-fz*5+(r1()-.5)),1.5,r1()<.5?0xffd34a:0xff8a3a,.13);
  // mynter
  const rad=eier('magnet')&&modus!=='kose'?30:0; for(const c of mynter.slice()){ const a=c.position.distanceTo(pos); if(a<rad) c.position.lerp(pos,Math.min(1,dt*3.5)); if(a<(modus==='vansk'?8:12)){ taBort(c); mynter.splice(mynter.indexOf(c),1); LYD.mynt(); gi(2); } } if(mynter.length<96) nyeMynter();
  // drivstoff i vanskelig modus
  if(modus==='vansk'&&fase==='fly'){ const f0=P.bensin; P.bensin=Math.max(0,P.bensin-dt*(turbo?1.6:.62)); $('bensin').querySelector('b').style.width=P.bensin+'%'; if(f0>20&&P.bensin<=20) meld('Lite bensin! Fly gjennom en bensinkanne.',3); for(const k of kanner) if(k.position.distanceTo(pos)<13){ P.bensin=100; LYD.hent(); flyt('Full tank!'); flyttKanne(k); }
    for(const s of stormer){ s.position.x+=s.userData.v*dt; if(Math.abs(s.position.x)>430) s.userData.v*=-1; if(P.treff<=0&&s.position.distanceTo(pos)<19){ P.treff=2; LYD.torden(); rist(.9); flyt('Uvær!'); P.yaw+=(r1()-.5)*1.2; } } }
  if(fase!=='fly') return;
  // oppdrag
  const st=steg(); if(st?.gj==='ring'&&pos.distanceTo(ringer[st.ring].position)<(modus==='vansk'?13:17)){ taBort(ringer[st.ring]); LYD.mynt(); flyt('Bra!'); nesteSteg(); }
  if(O?.tid){ O.tid-=dt; $('oTid').textContent=Math.ceil(O.tid)+' sekunder igjen'; if(O.tid<=0){ const o=O.steg.find(s=>s.obj)?.obj; if(loft){ const l=loft; slippLoft(); if(o===l) l.sperrer=false; } if(o?.type==='treFalt') o.fjern(); ryddO(); ventO=5; meld('Tiden er ute! Vi prøver et nytt oppdrag.',3); LYD.nei(); } }
  if(Q) skjelvSteg(dt); else if(!O&&modus!=='kose'){ ventO-=dt; if(ventO<=0){ if(S.oppdrag>=3&&S.oppdrag-S.sisteSkjelv>=(modus==='vansk'?3:4)||S.oppdrag===3&&!S.sisteSkjelv) startSkjelv(); else nyttOppdrag(); } }
  const h=handling(); const vil=O&&steg()?.gj==='loft'&&!heli; $('prompt').hidden=!(h||vil); if(h) $('prompt').innerHTML=`<i>A</i>${h.t}`; else if(vil) $('prompt').textContent='Bytt til helikopteret (Q / LB)';
  if(h&&(trykt.A||h.auto&&modus==='lett')) h.f(); else if(trykt.A&&!h) LYD.klikk();
  if(trykt.syn) byttSyn(); if(trykt.fly) byttFly();
}
const kanner=[],stormer=[]; const flyttKanne=k=>{ const x=-300+r1()*640,z=-360+r1()*720; k.position.set(x,topp(x,z)+12+r1()*12,z); };
function visning(dt){ // plasser modell og kamera
  const heli=erHeli(),pos=P.pos,ute=utsikt==='ute'||P.triksT>0&&!heli; for(const k in fly) fly[k].visible=k===P.fly&&ute&&fase!=='gaa'&&fase!=='bygg'; const f=fly[P.fly]; f.position.copy(pos); let rull=-P.krengning,nikk=heli?P.stig*-1.4:P.stig, y=0, gir=0; if(P.triksT>0){ const q=1-P.triksT/(heli?1:1.5); if(P.triks===1){ nikk+=q*Math.PI*2; y=Math.sin(q*Math.PI)*16; } else if(P.triks===2) rull+=q*Math.PI*4; else gir=q*Math.PI*2; } f.position.y+=y; f.rotation.set(nikk,-P.yaw-gir,rull); f.userData.rot?.forEach(p=>p.rotation.z+=dt*28); if(f.userData.rotor) f.userData.rotor.rotation.y+=dt*24; f.userData.ild?.forEach(i=>i.scale.y=(P.turbo?2.2:1)*(.8+r1()*.4));
  pSkygge.visible=fase!=='gaa'; pSkygge.visible=pSkygge.visible&&pos.y>gy(pos.x,pos.z)+4; pSkygge.position.set(pos.x,topp(pos.x,pos.z)+.3,pos.z); $('cockpit').hidden=ute||fase==='gaa'||fase==='bygg'; $('kart').hidden=!ute||fase!=='fly'; if((radarT-=dt)<0){ radarT=.1; tegnRadar(); }
  const fx=Math.sin(P.yaw),fz=-Math.cos(P.yaw), m=maal(), naer=heli&&(loft||finnLoft()||m&&avst(m,pos)<34); P.sikt=(P.sikt||0)+((naer?1:0)-(P.sikt||0))*Math.min(1,dt*2);
  sjokk=Math.max(0,sjokk-dt*1.5); const rs=rolig?0:sjokk*sjokk*1.5+(P.turbo?.05:0), bolge=(a,b)=>(Math.sin(tid*a)+Math.sin(tid*b+1.7))*.5, rx=bolge(47,31)*rs,ry=bolge(53,37)*rs;
  P.fartG=(P.fartG??P.fart)+(P.fart-(P.fartG??P.fart))*Math.min(1,dt*1.3); const gass=klem((P.fart-P.fartG)/20,-1,1); // hvor mye farten endrer seg akkurat nå
  const bred=(kam.aspect<1?76:60)+(rolig||fase==='gaa'||fase==='bygg'?0:heli?0:klem((P.fart-24)/80,0,1)*13); if(Math.abs(kam.fov-bred)>.05){ kam.fov+=(bred-kam.fov)*Math.min(1,dt*3); kam.updateProjectionMatrix(); }
  if(fase!=='gaa'&&fase!=='bygg'){ if(ute){ const b=(heli?17+P.sikt*7+(loft?loft.h*.7:0):16.5)+(rolig||heli?0:gass*4.5),h=heli?7+P.sikt*8:8.4; const til=new V(pos.x-fx*b,pos.y+h,pos.z-fz*b); til.y=Math.max(til.y,topp(til.x,til.z)+1.5); if(!P.kamB||!P.uteFor) P.kamB=til.clone(); else P.kamB.lerp(til,Math.min(1,dt*6)); kam.position.copy(P.kamB); kam.position.x+=rx*-fz; kam.position.z+=rx*fx; kam.position.y+=ry; kam.lookAt(pos.x+fx*14,pos.y-P.sikt*8,pos.z+fz*14); if(!rolig) kam.rotateZ(-P.krengning*(heli?.1:.2)+rx*.02); } else { kam.position.set(pos.x+rx*.6*-fz,pos.y+1.2+ry*.6,pos.z+rx*.6*fx); const d=heli?-.16-P.sikt*.42:-.13; kam.rotation.set(P.stig*.75+d+(kam.aspect<1?-.06:0)+ry*.012,-P.yaw,-P.krengning*.75+rx*.015); } } stripeSteg(dt); virvelSteg(dt); P.uteFor=ute;
  // tau, krok og last
  const h=heli&&(loft||finnLoft()||steg()?.gj==='loft'); tau.visible=redskap.visible=!!h; if(h){ const topp_=loft?Math.min(pos.y-4,gy(loft.x,loft.z)+loft.y+loft.h+2):pos.y-7; tau.scale.y=pos.y-1.6-topp_; tau.position.set(pos.x+fx*(ute?0:7),(pos.y-1.6+topp_)/2,pos.z+fz*(ute?0:7)); redskap.position.set(tau.position.x,topp_-2.4,tau.position.z); byttBilde(redskap,loft?(loft.bygning?'klo':loft.krav):eier('klo')?'klo':'krok'); }
  if(loft){ const o=ute?0:7+Math.min(24,loft.h*.8),ty=Math.max(.5,pos.y-gy(loft.x,loft.z)-loft.h-7); flyttTil(loft,loft.x+(pos.x+fx*o-loft.x)*Math.min(1,dt*7),loft.y+(ty-loft.y)*Math.min(1,dt*3),loft.z+(pos.z+fz*o-loft.z)*Math.min(1,dt*7)); }
  if(lastM){ lastM.visible=ute; lastM.position.set(pos.x,pos.y-5.5,pos.z); }
  if(plass){ const p=plassPos(); plass.m.position.set(p.x,gy(p.x,p.z)+.3+Math.sin(tid*4)*.6+.6,p.z); }
  // mål
  const vis=m&&(fase==='gaa'||steg()?.gj!=='ring'); strale.visible=!!vis; if(vis){ strale.position.set(m.x,gy(m.x,m.z)+80,m.z); strale.scale.x=strale.scale.z=(fase==='gaa'?.5:1)*(1+Math.sin(tid*4)*.12); strale.material.opacity=.36*klem((Math.hypot(m.x-kam.position.x,m.z-kam.position.z)-14)/50,0,1); maalIkon.position.set(m.x,gy(m.x,m.z)+(m.h||8)+5+Math.sin(tid*3)*1.5,m.z); } else maalIkon.visible=false;
  ringer.forEach((r,i)=>{ const n=steg()?.ring===i; r.scale.setScalar(n?1.15+Math.sin(tid*5)*.1:.8); });
  $('pil').hidden=!m||fase==='lett'; if(m){ const v=Math.atan2(m.x-pos.x,-(m.z-pos.z))-(fase==='gaa'?0:P.yaw); $('pil').firstElementChild.style.transform=`rotate(${v}rad)`; $('avstand').textContent=Math.round(avst(m,pos))+' m'; }
  if(!ute&&$('nFart')){ $('nFart').setAttribute('transform',`rotate(${klem(Math.abs(P.fart)/110*250-125,-125,125)} 322 178)`); $('nHoy').setAttribute('transform',`rotate(${klem((pos.y-gy(pos.x,pos.z))/105*250-125,-125,125)} 678 178)`); $('ratt').style.transform=`rotate(${P.sving*24}deg) translateY(${inn.y*8}px)`; if($('prop')) $('prop').style.transform=`rotate(${tid*1500%360}deg)`; }
}
function verdenSteg(dt){ tid+=dt; for(const k of klokke.slice()) if((k.t-=dt)<=0){ klokke.splice(klokke.indexOf(k),1); k.f(); } G_.U.tid.value=tid; oppdaterTog(dt); oppdaterTrafikk(dt); for(const s of skyer){ s.position.x+=dt*2; if(s.position.x>720) s.position.x=-720; }
  for(const q of part) if(q.t>0){ q.t-=dt; const a=q.t/q.liv; q.m.material.opacity=Math.max(0,a)*.85; const h=q.h*(1.5-a*.6); q.m.scale.set(h*1.1,h,1); q.m.position.y+=dt*1.5; if(q.t<=0) q.m.visible=false; }
  for(const f of fall.slice()){ f.t+=dt*(f.opp?2:1.1); const a=Math.min(1,f.t); f.m.position.lerpVectors(f.fra,f.opp?P.pos:f.til,f.opp?a:a*a*.6+a*.4); if(a>=1){ taBort(f.m); fall.splice(fall.indexOf(f),1); if(!f.opp) for(let i=0;i<3;i++) puff(f.til,6); f.ferdig?.(); } }
  for(const o of fallende.slice()){ o.faller.v+=40*dt; const y=Math.max(0,o.y-o.faller.v*dt); flyttTil(o,o.x,y,o.z); if(y<=0){ fallende.splice(fallende.indexOf(o),1); landet(o); } }
  for(const k in folk){ const f=folk[k],n=avst(f,P.pos)<70; f.m.position.y=f.g+(n?Math.abs(Math.sin(tid*6+f.x))*1.4:0); }
  if(meldT>0&&(meldT-=dt)<=0) { $('meldning').classList.remove('vis'); document.body.classList.remove('melder'); } }
function menySteg(){ if(!$('tilbake').hidden){ if(trykt.A) flyVidere(); return; } if(!$('bygg').hidden){ if(trykt.A&&document.activeElement?.id!=='skru') skru(); else if(trykt.A&&!tast.Space&&!tast.Enter) skru(); return; } if(!$('finale').hidden){ if(trykt.A) $('videre')?.click(); return; }
  if(!$('start').hidden){ const l=['lett','vansk','kose']; if(trykt.v) mv=mv<0?2:(mv+2)%3; if(trykt.h) mv=(mv+1)%3; if(trykt.v||trykt.h) document.querySelectorAll('.modus').forEach((e,i)=>e.classList.toggle('valgt',i===mv)); if(trykt.A){ if(mv<0) $('fortsett').click(); else start(l[mv]); } return; }
  if(!$('meny').hidden){ if(trykt.opp||trykt.ned){ valg=klem(valg+(trykt.ned?1:-1),0,rader.length-1); merk(); $('menyKort').querySelectorAll('.vare')[valg].scrollIntoView({block:'nearest'}); } if(trykt.A){ rader[valg](); trykt.A=0; } else if(trykt.B||trykt.meny) lukkMeny(); } }
function stegAlt(dt){ les(); if(pause){ menySteg(); return; } if(trykt.meny&&fase==='fly'){ apneMeny(); return; } verdenSteg(dt); if(fase==='gaa') gaaSteg(dt); else if(fase==='fly'||fase==='lett') flySteg(dt); if(!pause) visning(dt); }
let sist=0,forrT=0; function lop(t){ requestAnimationFrame(lop); if(window.fly?.stopp) return; const dt=Math.min(.05,(t-sist)/1000||.016); sist=t; stegAlt(dt); lydSteg(dt); if($('start').hidden){ maalFart((t-forrT)/1000||.016); tegn(P.pos); } forrT=t; }

// ---------- Start ----------
let mv=0;
function start(m){ modus=m; startLyd(); if(beror()) full(); S=Object.assign(NY(),{...hent(m),kart:hent(m)?hent(m).kart||'gammel':'oslo'}); $('start').hidden=true; pause=false;
  if(m==='kose'){ S.bygd=true; S.fly='rod'; for(const v of VARER) S.eier[v.id]=1; for(const v of VERN) S.vern[v.id]=99; }
  if(m==='vansk'){ P.bensin=100; for(let i=0;i<5;i++){ const k=bilde('bensin',8); flyttKanne(k); leggTil(k); kanner.push(k); } for(let i=0;i<6;i++){ const s=bilde('skyen',26,{farge:0x5d6172}); { const x=-330+i*125,z=-330+r1()*660; s.position.set(x,topp(x,z)+26+r1()*14,z); }; s.userData.v=(i%2?1:-1)*(5+r1()*5); leggTil(s); stormer.push(s); } }
  if(S.kart!=='oslo'){ S.kart='oslo'; S.skadet=[]; S.flyttet={}; S.satt=[]; } const nr={}; for(const t of ting) nr[t.nr]=t; for(const i in S.flyttet) if(nr[i]){ nr[i].sett(S.flyttet[i][0],0,S.flyttet[i][1]); nr[i].flyttet(); fritt.push(nr[i]); } for(const i of S.skadet) if(hus[i]){ const b=hus[i]; settSkadet(b,true); nyTing('grus',b.x+b.w/2+4,b.z+b.d/2+3).hus=b; } S.satt.forEach(settKloss);
  if(S.oppdrag>0||m==='kose'){ mormorHus.lys=true; lysPaa(); } for(let i=0;i<16;i++) nyeMynter();
  if(S.bygd){ if(!eier(S.fly)) S.fly='rod'; takeoff(); } else startGaa(); hud(); }
{ const har={lett:hent('lett'),vansk:hent('vansk')}; const sist=hentSted(); $('startKort').innerHTML=`<h1>Flygeren Knut</h1><div>${sist?`<button id="fortsett">${img(FLYDATA[sist.fly]?.b||'rodSide')}<span>Fly videre<small>${{lett:'Lett',vansk:'Vanskelig',kose:'Kose'}[sist.modus]}, der du var</small></span></button>`:''}<div class="moduser">${[['lett','stjerne','Lett','Oppdrag i ditt eget tempo'],['vansk','storm','Vanskelig','Tid, bensin og uvær'],['kose','sol','Kose','Alt er med. Bare fly og bygg']].map(([m,b,n,t],i)=>`<button class="modus${i?'':' valgt'}" data-m="${m}">${img(b)}<b>${n}</b>${har[m]?.bygd?'Fortsett, '+har[m].oppdrag+' oppdrag':t}</button>`).join('')}</div><p class="forklar">Fly over ekte Oslo, fra Bislett til St. Hanshaugen. Xbox: stikke styrer, A henter og slipper, X fart, Y triks, B utsikt, LB bytt fly, Start verksted. Tastatur: piltaster, mellomrom, F, R, C, Q, M.<br>Kart: © OpenStreetMap-bidragsytere. Terreng: © Kartverket.</p></div>`; document.querySelectorAll('.modus').forEach(e=>e.onclick=()=>start(e.dataset.m)); if(sist) $('fortsett').onclick=()=>fortsett(sist); if(sist) mv=-1; if(sist) document.querySelector('.modus.valgt')?.classList.remove('valgt'); }
window.fly={trafikk,lyd:()=>AC,P,stegAlt,render:()=>tegn(P.pos),start,maal,steg,handling,nyttOppdrag,startSkjelv,ting,hus,egne,fritt,folk,STED,topp,gy,tog,settTid,settDetalj,byttFly,byttSyn,velgKloss,settNed,gi,kam,R,tast,inn:v=>{ ts.x=v.x; ts.y=v.y; },A:v=>{ tk.A=v; },get S(){return S},get O(){return O},get Q(){return Q},get fase(){return fase},get pause(){return pause},get loft(){return loft},get modus(){return modus},stopp:false};
requestAnimationFrame(lop);
