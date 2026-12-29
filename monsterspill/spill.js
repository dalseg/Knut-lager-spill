// Monsterfoten: styring, fiender, krefter, tegning og skjermbilder.
// steg(dt) er selve spillet og tegner ingenting, så det kan prøvespilles fort av en robot (se window.monster).
import {THREE,Monster,KREFTER,SUPER,DELER,SISTE,FIENDER,KULE,PYNT,BLOMST,MENNESKE,FARGE,STREK,flash,treffarge,bildeMat,form} from './figurer.js';
import * as lyd from './lyd.js';

const $=id=>document.getElementById(id), rnd=(a=1,b=0)=>b+Math.random()*(a-b), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), TAU=Math.PI*2;
const rolig=matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOKKEL='monsterfoten-v1'; let lagret={}; try{ lagret=JSON.parse(localStorage.getItem(NOKKEL))||{}; }catch(e){}
const lagre=()=>{ try{ localStorage.setItem(NOKKEL,JSON.stringify(lagret)); }catch(e){} };

// ---------- Tegning ----------
// Fiendene er mennesker fra tre tider. skudd = [avstand, sekunder mellom, fart på kula, størrelse]
const VERDI={bonde:{hp:7,fart:1.7,r:.4,xp:1,s:1},kone:{hp:5,fart:2.8,r:.36,xp:1,s:.95},
  musket:{hp:13,fart:1.8,r:.4,xp:2,s:1,skudd:[4.3,4.5,4.2,.17]},rytter:{hp:34,fart:3,r:.6,xp:4,s:1,tung:.5},
  soldat:{hp:16,fart:2.1,r:.4,xp:2,s:1,skudd:[4.6,3.8,5.8,.13]},skjold:{hp:52,fart:1.5,r:.55,xp:4,s:1.15,tung:.4},
  traktor:{hp:240,fart:1.8,r:.95,xp:22,s:1.5,sjef:1},kanon:{hp:240,fart:1.1,r:.9,xp:22,s:1.5,sjef:1,skudd:[5.5,3.4,4,.42]},tanks:{hp:300,fart:1.4,r:1,xp:22,s:1.6,sjef:1,skudd:[5.5,2.8,5.2,.36]}};
const STOV={bonde:'#f0c75a',kone:'#c9a0ff',musket:'#6f93ff',rytter:'#e9c8a0',soldat:'#a5c46a',skjold:'#9fd8ff',traktor:'#ff9a5c',kanon:'#8f9bb3',tanks:'#a5c46a'};
// Tidene glir over i hverandre: [starter, vanlig, rask eller skytter, tung, sjef]
const TIDER=[[0,'bonde','kone',null,'traktor'],[110,'bonde','musket','rytter','kanon'],[215,'soldat','musket','skjold','tanks']];
const naaTid=()=>S.kjempe>0?TIDER[Math.random()*3|0]:TIDER[S.t<110?0:S.t<215?1:Math.random()<.18?1:2];
const lerret=$('lerret'), rend=new THREE.WebGLRenderer({canvas:lerret,antialias:true}); rend.outputColorSpace=THREE.LinearSRGBColorSpace; rend.setClearColor('#2b4038');
let punkt=Math.min(devicePixelRatio||1,2); rend.setPixelRatio(punkt);
const scene=new THREE.Scene(), kam=new THREE.PerspectiveCamera(36,1,1,160), RET=new THREE.Vector3(0,.84,.56).normalize();
const MAKS=420, TYPER=Object.keys(FIENDER), O=new THREE.Object3D(), FA=new THREE.Color();
function mange(geo,n,strek=true,blink=true){
  const a=new THREE.InstancedMesh(geo,geo.bilder?bildeMat(FARGE,geo):blink?FARGE.clone():FARGE,n); if(geo.bilder){ a.bilde=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3); a.bilde.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aB',a.bilde); } a.frustumCulled=false; a.count=0;
  if(blink){ a.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3); a.instanceColor.setUsage(THREE.DynamicDrawUsage); } a.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(a);
  if(strek){ const b=new THREE.InstancedMesh(geo,STREK,n); b.instanceMatrix=a.instanceMatrix; b.frustumCulled=false; scene.add(b); a.strek=b; } return a;
}
const settAntall=(m,n)=>{ m.count=n; if(m.strek) m.strek.count=n; m.visible=n>0; if(m.strek) m.strek.visible=n>0; m.instanceMatrix.needsUpdate=true; if(m.instanceColor) m.instanceColor.needsUpdate=true; if(m.bilde) m.bilde.needsUpdate=true; };
const fiendeM={}; for(const t of TYPER) fiendeM[t]=mange(FIENDER[t],VERDI[t].sjef?24:MAKS,!!VERDI[t].sjef);
// Bakken
const bakke=new THREE.Mesh(new THREE.PlaneGeometry(240,240).rotateX(-Math.PI/2),new THREE.ShaderMaterial({vertexShader:'varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader:`varying vec2 p; float h(vec2 a){ return fract(sin(dot(a,vec2(12.7,78.2)))*4375.5); } float n(vec2 a){ vec2 i=floor(a),f=fract(a); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ float v=n(p*.16)*.65+n(p*.5)*.35; vec3 c=mix(vec3(.2,.29,.22),vec3(.33,.42,.27),smoothstep(.3,.7,v)); float s=n(p*.07+40.)+n(p*.6)*.16; c=mix(c,vec3(.4,.34,.25),smoothstep(.66,.8,s)*.85); c*=.93+.14*n(p*3.1); c*=1.-.1*step(.82,n(p*7.)); gl_FragColor=vec4(c,1.); }`})); scene.add(bakke);
// Pynten flytter seg rundt spilleren, så verden aldri tar slutt
const FELT=84, pynt=[['gress',240],['blom',60],['stein',46],['busk',38],['stubbe',14],['tre',20]].map(([n,a])=>({m:mange(PYNT[n],a,false,false),p:Array.from({length:a},()=>[rnd(FELT),rnd(FELT),rnd(TAU),rnd(1.7,.9)])}));
const flat=(farge,op,n,geo,blend=THREE.NormalBlending)=>{ const m=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color:farge,transparent:true,opacity:op,depthWrite:false,blending:blend}),n); m.frustumCulled=false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
const skygge=flat('#0c2b3a',.34,MAKS+4,new THREE.CircleGeometry(1,18).rotateX(-Math.PI/2)); skygge.renderOrder=1;
const xpM=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.2),new THREE.MeshBasicMaterial({color:'#e29bff'}),400); xpM.frustumCulled=false; scene.add(xpM);
const PMAKS=700, partM=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial(),PMAKS); partM.frustumCulled=false; partM.setColorAt(0,FA); scene.add(partM);
const sirkel=new THREE.Mesh(new THREE.RingGeometry(.95,1,56).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#eaffc0',transparent:true,depthWrite:false})); scene.add(sirkel); // så langt når sparket
const kuleM=mange(KULE,40,true);
const hjerteM=mange(form([['liten','#ff3f6e',[-.14,.5,0],[.2,.2,.15]],['liten','#ff3f6e',[.14,.5,0],[.2,.2,.15]],['kon','#ff3f6e',[0,.27,0],[.29,.42,.15],[Math.PI,0,0]]]),20,true);
const blomst=new THREE.Group(); { const a=new THREE.Mesh(BLOMST,FARGE); a.add(new THREE.Mesh(BLOMST,STREK)); const s=new THREE.Mesh(new THREE.CylinderGeometry(.75,.45,9,20,1,true).translate(0,4.5,0),new THREE.MeshBasicMaterial({color:'#b04dff',transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); blomst.add(a,s); blomst.sol=a; blomst.visible=false; scene.add(blomst); }
const monster=new Monster(); scene.add(monster.g);
const gutt=mange(MENNESKE,1,false);
const vindGeo=new THREE.BufferGeometry(); { const p=[]; for(const [r,o] of [[1,0],[.86,.35],[.74,-.3]]) for(let i=0;i<10;i++){ const t=x=>.035*Math.sin(x/10*Math.PI), q=(j,s)=>{ const a=-.34+o*.3+j*.062; return [Math.sin(a)*(r+s*t(j)),0,Math.cos(a)*(r+s*t(j))]; }; p.push(...q(i,-1),...q(i,1),...q(i+1,1),...q(i,-1),...q(i+1,1),...q(i+1,-1)); } vindGeo.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); }
const vindM=flat('#f2f7ee',.75,64,vindGeo); vindM.material.side=THREE.DoubleSide;
// Korte effekter: stråler, ringer og klor
const straaler=Array.from({length:24},()=>{ const g=new THREE.Group(), l=(r,f,o,b)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,10,1).rotateX(Math.PI/2).translate(0,0,.5),new THREE.MeshBasicMaterial({color:f,transparent:true,opacity:o,depthWrite:false,blending:b})); g.add(m); }; l(.2,'#ff2255',.55,THREE.AdditiveBlending); l(.09,'#ffe9c0',1,THREE.NormalBlending); g.visible=false; scene.add(g); return g; });
const effekt=(geo,n)=>Array.from({length:n},()=>{ const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide})); m.visible=false; m.liv=0; scene.add(m); return m; });
const ringer=effekt(new THREE.RingGeometry(.78,1,36).rotateX(-Math.PI/2),12);
const klorGeo=new THREE.BufferGeometry(); { const p=[]; for(const r of [.62,.8,.98]) for(let i=0;i<12;i++){ const a0=-1.05+i*.175,a1=a0+.175,t=x=>.055*Math.cos(x*1.45),q=(a,s)=>[Math.sin(a)*(r+s*t(a)),0,Math.cos(a)*(r+s*t(a))]; p.push(...q(a0,-1),...q(a0,1),...q(a1,1),...q(a0,-1),...q(a1,1),...q(a1,-1)); } klorGeo.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); }
const klorene=effekt(klorGeo,24);
const visEff=(liste,x,y,z,r,farge,tid,rot=0)=>{ const m=liste.find(m=>m.liv<=0); if(!m) return; m.liv=m.tid=tid; m.r=r; m.material.color.set(farge); m.position.set(x,y,z); m.rotation.y=rot; };
const part=[]; 
function sprut(x,y,z,farge,n,fart=4,str=.13,liv=.5,opp=3,tyng=12){ if(S.stille) return; for(let i=0;i<n;i++){ if(part.length>=PMAKS) part.shift(); const a=rnd(TAU),v=rnd(fart); part.push({x,y,z,vx:Math.sin(a)*v,vy:rnd(opp,opp*.3),vz:Math.cos(a)*v,l:liv*rnd(1.2,.7),t:0,s:str*rnd(1.3,.6),f:farge,g:tyng}); } }
const ILDF=['#fff0a0','#ffc22e','#ff7a1f','#e23b2b','#5b3344'];
function flamme(x,y,z,vx,vz,liv,s){ if(S.stille) return; if(part.length>=PMAKS) part.shift(); part.push({x,y,z,vx:vx+rnd(.8,-.8),vy:rnd(1.8,.4),vz:vz+rnd(.8,-.8),l:liv,t:0,s,ild:1,g:-1}); }

// ---------- Spillet ----------
const MAKSNIVA=4;
let S;
function nytt(modus){
  S={fase:'spill',modus,t:0,x:0,z:0,ret:0,sikt:0,h:0,vx:0,vz:0,hopp:0,bakke:true,gaar:0,trinn:0,krefter:{laser:0,vinger:0,ild:0,horn:0,klor:0,hoder:0},sup:{},skala:1,visSkala:.1,
    maksLiv:modus==='lett'?5:3,trygg:1.5,xp:0,niva:0,fiender:[],kuler:[],xpk:[],hjerter:[],spor:[],vind:[],tall:[],blomst:null,cd:{laser:1,ild:1.5,horn:2.5,klor:.5,vinger:0,klask:1,spark:.3},
    stang:0,ildPaa:0,spark:0,sparkNr:0,rumpe:0,laserVis:[],klask:0,drept:0,neste:0,storTid:55,kjempe:0,rist:0,pop:0,falne:[],frys:0,falt:0,stille:false};
  S.liv=fullt(); bygg(); part.length=0; for(const m of [...ringer,...klorene]) m.liv=0;
}
// Livet telles i kvarte hjerter, for steinhuden tar av for det meste
const fullt=()=>S.maksLiv*4;
const bygg=()=>monster.bygg(S.trinn,S.krefter,S.sup);
const trenger=()=>S.trinn>=SISTE?70:Math.round(4+S.niva*7+S.niva**2.3*1.8);
const kraftig=()=>(1+S.trinn*.1)*(S.kjempe>0?3:1), rekke=()=>.75+S.skala*.35;
const styr={x:0,z:0};

function lagFiende(type,x,z){ const v=VERDI[type], hp=v.hp*(1+S.t/75+(S.t/210)**2.2)*(S.modus==='lett'?.8:1); S.fiender.push({type,x,z,vx:0,vz:0,hp,r:v.r*v.s,v,fart:v.fart*1.2*rnd(1.15,.85)*(S.modus==='lett'?.82:1)*(1+S.t/1500),ret:0,slag:0,hvil:rnd(.4),vakler:0,skjot:0,lad:rnd(4,1.5),fase:rnd(TAU),flash:0,brann:0,treff:0}); }
const kant=()=>Math.hypot(kamB.b,kamB.h)*.92+1.5;
function fodsler(dt){
  const maal=Math.min(S.kjempe>0?380:330,(S.modus==='lett'?12:14)+S.t*.5+(S.t/60)**2*2.5+(S.kjempe>0?150:0));
  S.neste-=dt;
  if(S.neste<=0&&S.fiender.length<maal){ S.neste=clamp(.85-S.t/300,.11,.85); const n=1+Math.floor(S.t/50)+(S.kjempe>0?8:0), a0=rnd(TAU);
    for(let i=0;i<n&&S.fiender.length<MAKS-10;i++){ const a=a0+rnd(.9,-.9),R=kant()+rnd(2),u=Math.random(),T=naaTid(),type=T[3]&&u<.14?T[3]:S.t>25&&u<.45?T[2]:T[1]; lagFiende(type,S.x+Math.sin(a)*R,S.z+Math.cos(a)*R); } }
  S.storTid-=dt; if(S.storTid<=0){ S.storTid=S.kjempe>0?8:58; const a=rnd(TAU),n=S.t>260?2:1; for(let i=0;i<n;i++) lagFiende(naaTid()[4],S.x+Math.sin(a+i)*kant(),S.z+Math.cos(a+i)*kant()); lyd.spill('brol'); }
}
function skad(e,d,kx=0,kz=0){
  if(e.dod) return; e.hp-=d; e.flash=1; const m=e.v.sjef?.15:e.v.tung||1; e.vx+=kx*m; e.vz+=kz*m; if(Math.hypot(kx,kz)>2&&!e.v.sjef){ e.vakler=.22; e.slag=0; }
  // Tall som spretter opp, gnister og et lite dunk gjør at man kjenner treffet
  if(!S.stille){ if(e.tall&&e.tall.t<.12){ e.tall.v+=d; e.tall.t=0; } else if(S.tall.length<34) S.tall.push(e.tall={x:e.x,z:e.z,y:1.5*e.v.s,v:d,t:0,dx:rnd(.5,-.5)}); sprut(e.x,.8,e.z,'#fff3c0',2,4,.09,.22,3); lyd.spill('treff'); }
  if(e.hp>0) return; e.dod=true; S.drept++; lyd.spill('splatt'); sprut(e.x,.5,e.z,STOV[e.type],e.v.sjef?30:4);
  if(e.v.sjef){ ristes(.5); S.frys=.12; lyd.spill('brol'); for(let i=0;i<22;i++) flamme(e.x+rnd(1,-1),rnd(1.2),e.z+rnd(1,-1),rnd(3,-3),rnd(3,-3),.8,.5); }
  if(S.falne.length<110) S.falne.push({type:e.type,x:e.x,z:e.z,ret:e.ret,t:0,s:e.v.s,vx:e.vx*1.1,vz:e.vz*1.1,vy:e.v.sjef?0:Math.min(6,1.5+Math.hypot(e.vx,e.vz)*.35),y:0});
  if(S.xpk.length<380) S.xpk.push({x:e.x,z:e.z,v:e.v.xp,t:0,f:rnd(TAU)}); else S.xpk[S.xpk.length-1].v+=e.v.xp;
  if(S.hjerter.length<20&&(e.v.sjef||(S.liv<fullt()&&Math.random()<(S.modus==='lett'?.02:.009)))) S.hjerter.push({x:e.x+.4,z:e.z,t:0});
}
function naermest(x,z,maks,unnta){ let b=null,bd=maks*maks; for(const e of S.fiender){ if(e.dod||unnta&&unnta.has(e)) continue; const d=(e.x-x)**2+(e.z-z)**2; if(d<bd){ bd=d; b=e; } } return b; }
function rundt(x,z,r,d,kast,f){ for(const e of S.fiender){ const dx=e.x-x,dz=e.z-z,q=Math.hypot(dx,dz)||.01; if(q<r+e.r&&(!f||f(dx/q,dz/q))) skad(e,d,dx/q*kast,dz/q*kast); } }
function linje(x,z,a,L,b,d,kast=1){ const sx=Math.sin(a),sz=Math.cos(a); for(const e of S.fiender){ const dx=e.x-x,dz=e.z-z,l=dx*sx+dz*sz; if(l>0&&l<L&&Math.abs(dx*sz-dz*sx)<b+e.r) skad(e,d,sx*kast,sz*kast); } }
const ristes=v=>{ if(!rolig) S.rist=Math.max(S.rist,v); };

function hoppSteg(dt){
  const k=S.krefter, fart=(5.5+(S.trinn>=1?.35:0)+(S.trinn>=3?.7:0)+k.vinger*.22)*(S.kjempe>0?1.5:1), lett=Math.hypot(styr.x,styr.z);
  if(S.stang>0){ S.stang-=dt; S.x+=Math.sin(S.sikt)*dt*(20+S.skala*3); S.z+=Math.cos(S.sikt)*dt*(20+S.skala*3); S.h+=((k.vinger?.6:.15)-S.h)*Math.min(1,dt*12); S.trygg=Math.max(S.trygg,.25); S.ret=S.sikt;
    for(const e of S.fiender) if(!e.dod&&(e.treff-=dt)<=0&&Math.hypot(e.x-S.x,e.z-S.z)<.95*rekke()+e.r+(S.sup.ild?.5:0)){ e.treff=.3; const s=Math.sign((e.x-S.x)*Math.cos(S.sikt)-(e.z-S.z)*Math.sin(S.sikt))||1; skad(e,(15+k.horn*8)*kraftig()*(S.sup.ild?2:1),Math.sin(S.sikt)*9+Math.cos(S.sikt)*s*7,Math.cos(S.sikt)*9-Math.sin(S.sikt)*s*7); }
    if(S.sup.ild&&(S.sporTid=(S.sporTid||0)-dt)<=0){ S.sporTid=.045; S.spor.push({x:S.x,z:S.z,t:3.2,f:0}); if(S.spor.length>70) S.spor.shift(); }
    if(S.stang<=0){ S.bakke=true; S.hopp=0; if(!k.vinger) S.h=0; } return; }
  const m=Math.min(1,dt*13); S.vx+=(styr.x*fart*1.05-S.vx)*m; S.vz+=(styr.z*fart*1.05-S.vz)*m; S.x+=S.vx*dt; S.z+=S.vz*dt; if(lett>.12) S.ret=Math.atan2(styr.x,styr.z);
  // Med vinger flyr man. Uten går man i små hopp, og står stille når man ikke styrer.
  if(k.vinger){ S.bakke=false; S.hopp=.5; S.h+=(.62+S.skala*.12+Math.sin(S.t*4)*.14-S.h)*Math.min(1,dt*5); return; }
  if(S.bakke){ S.h=0; if(lett<.12){ S.hopp=0; return; } S.hopp+=dt/.06; if(S.hopp>=1){ S.bakke=false; S.hopp=0; S.gaar++; } }
  else { S.hopp+=dt/.27; S.h=Math.sin(Math.min(1,S.hopp)*Math.PI)*(S.trinn?.28:.45)*S.skala; if(S.hopp>=1){ S.bakke=true; S.hopp=0; S.h=0; lyd.spill('tramp',0); sprut(S.x,.08,S.z,'#8fcbb0',2,2.5,.1,.3,1.2); } }
}
// Sparket: av seg selv når noen er innenfor sirkelen, og det treffer alle rundt. Hvert fjerde er et rumpestuss med større sirkel.
const sparkR=()=>(1.6+S.trinn*.02)*rekke();
function spark(){
  const e=naermest(S.x,S.z,sparkR()+.45); if(!e) return; S.cd.spark=(S.trinn>=1?.62:.78)-(S.trinn>=3?.08:0); S.gaar+=S.bakke?1:0; S.sparkNr++; S.sikt=Math.atan2(e.x-S.x,e.z-S.z);
  const rumpe=S.trinn>=2&&S.sparkNr%4===0, r=sparkR()*(rumpe?1.65:1); if(rumpe) S.rumpe=1; else S.spark=1;
  S.frys=rumpe?.07:.045; rundt(S.x,S.z,r,(9+S.trinn*1.1)*(rumpe?2.2:1)*kraftig(),(rumpe?15:10)*(S.trinn>=4?1.25:1)); visEff(ringer,S.x,.08,S.z,r,rumpe?'#ffe69a':'#eaffc0',rumpe?.34:.22);
  if(rumpe||S.kjempe>0){ lyd.spill('rumpe'); ristes(S.kjempe>0?.4:.2); sprut(S.x,.1,S.z,'#d8c7a0',8,6,.16,.4,2); } else { lyd.spill('stang'); ristes(.12); }
}
// Vindstøtet fra vingene: gjør litt skade og blåser alle bakover
const vindR=n=>(2.7+n*.35)*rekke();
function vind(n,K){ const r=vindR(n); S.cd.vinger=2.6-n*.25; S.flaks=1; lyd.spill('vind'); rundt(S.x,S.z,r,(2+n*2)*K,11+n*2.5);
  for(let i=0;i<9;i++) S.vind.push({a:i/9*TAU+rnd(.2),r,t:0,x:S.x,z:S.z,b:rnd(1.2,.8)}); for(let i=0;i<14;i++){ const a=rnd(TAU); if(part.length<PMAKS&&!S.stille) part.push({x:S.x+Math.sin(a),y:.2,z:S.z+Math.cos(a),vx:Math.sin(a)*r*2,vy:.8,vz:Math.cos(a)*r*2,l:.45,t:0,s:.13,f:'#cfc7a8',g:1}); } }
function kreftSteg(dt){
  const k=S.krefter, c=S.cd, K=kraftig(), R=rekke(); for(const n in c) c[n]-=dt;
  if(c.spark<=0&&S.stang<=0) spark();
  if(k.vinger&&c.vinger<=0&&naermest(S.x,S.z,vindR(k.vinger))){ vind(k.vinger,K); }
  // Hender klasker til klørne kommer
  if(S.trinn>=5&&!k.klor&&c.klask<=0){ const e=naermest(S.x,S.z,2*R); if(e){ c.klask=S.trinn>=6?.65:1; S.klask=1; const a=Math.atan2(e.x-S.x,e.z-S.z); S.sikt=a; rundt(S.x,S.z,1.7*R,9*K,9,(x,z)=>x*Math.sin(a)+z*Math.cos(a)>.35); visEff(ringer,S.x+Math.sin(a)*R,.5,S.z+Math.cos(a)*R,.8,'#ffffff',.16); lyd.spill('stang'); } }
  if(k.klor&&!S.sup.klor&&c.klor<=0){ const e=naermest(S.x,S.z,2.5*R); if(e){ c.klor=1.05-k.klor*.1; S.klask=1; const a=Math.atan2(e.x-S.x,e.z-S.z), n=k.klor>=4?4:k.klor>=2?2:1, r=(1.7+k.klor*.13)*R;
      for(let i=0;i<n;i++){ const b=a+i*TAU/n; visEff(klorene,S.x,.55*S.skala,S.z,r,'#fff6d8',.22,b); }
      rundt(S.x,S.z,r,(9+k.klor*4)*K,4,(x,z)=>{ for(let i=0;i<n;i++) if(x*Math.sin(a+i*TAU/n)+z*Math.cos(a+i*TAU/n)>(n===4?.6:.42)) return true; return false; }); lyd.spill('klor'); } }
  // Laseren skyter på de nærmeste, én stråle til hver. Superlaseren tar ti på en gang.
  if(k.laser&&c.laser<=0){ const brukt=new Set(), n=S.sup.laser?10:k.laser, R2=S.sup.laser?14:7.5+R; let skjot=false;
    for(let i=0;i<n;i++){ const e=naermest(S.x,S.z,R2,brukt); if(!e) break; brukt.add(e); skjot=true; const a=Math.atan2(e.x-S.x,e.z-S.z),L=Math.hypot(e.x-S.x,e.z-S.z)+.5; if(!i&&S.ildPaa<=0) S.sikt=a; linje(S.x,S.z,a,L,.2+k.laser*.04,(11+k.laser*6)*K*(S.sup.laser?1.6:1),3); S.laserVis.push({a,L,t:.2}); sprut(e.x,.6,e.z,'#ffe0a0',2,3,.1,.25,2); }
    if(skjot){ c.laser=S.sup.laser?.42:1.5-k.laser*.16; lyd.spill('laser'); } else c.laser=.2; }
  if(k.ild){ if(S.ildPaa>0){ S.ildPaa-=dt; const e=naermest(S.x,S.z,5*R); if(e){ const a=Math.atan2(e.x-S.x,e.z-S.z); let d=a-S.sikt; d=Math.atan2(Math.sin(d),Math.cos(d)); S.sikt+=clamp(d,-dt*5,dt*5); }
      const L=(2.7+k.ild*.42)*R, sx=Math.sin(S.sikt),sz=Math.cos(S.sikt), y=monster.anker.front[1]*S.skala+S.h; for(let i=0;i<3;i++) flamme(S.x+sx*.5*S.skala,y,S.z+sz*.5*S.skala,(sx+rnd(.38,-.38))*L*2.3,(sz+rnd(.38,-.38))*L*2.3,.42,(.24+k.ild*.03)*S.skala);
      if((S.iTikk=(S.iTikk||0)-dt)<=0){ S.iTikk=.13; rundt(S.x,S.z,L,(3+k.ild*1.6)*K,1.2,(x,z)=>x*sx+z*sz>.8); for(const e of S.fiender) if(e.flash===1) e.brann=1.6; } }
    else if(c.ild<=0){ const e=naermest(S.x,S.z,4.5*R); if(e){ S.sikt=Math.atan2(e.x-S.x,e.z-S.z); S.ildPaa=.65+k.ild*.12; c.ild=2.7-k.ild*.18+S.ildPaa; lyd.spill('ild'); } } }
  if(k.horn&&c.horn<=0){ const e=naermest(S.x,S.z,7); if(e||S.sup.ild){ const st=Math.hypot(styr.x,styr.z)>.2; S.sikt=st?Math.atan2(styr.x,styr.z):e?Math.atan2(e.x-S.x,e.z-S.z):S.ret; S.stang=(S.sup.ild?.34:.17+k.horn*.02); c.horn=S.sup.ild?1.15:3.3-k.horn*.32; for(const f of S.fiender) f.treff=0; lyd.spill(S.sup.ild?'ild':'stang'); } }
  // Hodene biter hver for seg
  const brukt=new Set(), W=S.skala, co=Math.cos(S.visRet||0), si=Math.sin(S.visRet||0);
  for(const l of monster.halser){ l.cd=(l.cd??rnd(1))-dt; if(l.cd>0) continue; const rv=(S.sup.klor?4.4:2.5+k.hoder*.12)*R, e=naermest(S.x,S.z,rv,brukt); if(!e){ l.cd=.15; continue; } brukt.add(e);
    l.cd=S.sup.klor?.42:1.3-k.hoder*.11; l.bitt=1; const dx=(e.x-S.x)/W,dz=(e.z-S.z)/W; l.mal=l.mal||new THREE.Vector3(); l.mal.set(dx*co-dz*si,Math.max(.1,.4/W),dx*si+dz*co);
    if(S.sup.klor){ rundt(e.x,e.z,1.25,24*K,3); visEff(klorene,e.x-Math.sin(l.fase)*.8,.5,e.z-Math.cos(l.fase)*.8,1.5,HODEF[l.fase*10%4|0],.2,l.fase); lyd.spill('klor'); } else { skad(e,(10+k.hoder*4)*K,dx*2,dz*2); } lyd.spill('bitt'); }
  for(const s of S.spor){ s.t-=dt; if((s.f-=dt)<=0){ s.f=.3; rundt(s.x,s.z,.75,6*K,.4); } if(Math.random()<dt*9) flamme(s.x+rnd(.4,-.4),.1,s.z+rnd(.4,-.4),0,0,.5,.26); } S.spor=S.spor.filter(s=>s.t>0);
  for(const l of S.laserVis) l.t-=dt; S.laserVis=S.laserVis.filter(l=>l.t>0); S.klask=Math.max(0,S.klask-dt*4.5); S.spark=Math.max(0,S.spark-dt*4); S.rumpe=Math.max(0,S.rumpe-dt*2.8);
}
const HODEF=['#cfa8ff','#9ceaf0','#ffe69a','#ffb4d3'];
const k0=e=>!!e.v.skudd;
function fiendeSteg(dt){
  const F=S.fiender, far=kant()+7, br=Math.exp(-dt*6);
  for(let i=0;i<F.length;i++){ const e=F[i]; let dx=S.x-e.x,dz=S.z-e.z,q=Math.hypot(dx,dz)||.01;
    if(q>far){ if(e.v.sjef){ e.x+=dx*.4; e.z+=dz*.4; } else { const a=Math.atan2(styr.x,styr.z)+rnd(1.4,-1.4),R=kant()+1; e.x=S.x+Math.sin(a)*R; e.z=S.z+Math.cos(a)*R; } continue; }
    e.fase+=dt*(4+e.fart); e.flash=Math.max(0,e.flash-dt*7);
    if(e.brann>0){ e.brann-=dt; if((e.bt=(e.bt||0)-dt)<=0){ e.bt=.4; skad(e,(2+S.krefter.ild)*kraftig()); flamme(e.x,.5,e.z,0,0,.4,.2); if(e.dod) continue; } }
    if(e.vakler>0){ e.vakler-=dt; e.x+=e.vx*dt; e.z+=e.vz*dt; e.vx*=br; e.vz*=br; continue; }
    const naa=e.r+.34*S.skala+(k0(e)?.15:.5); // så langt rekker våpenet, også når monsteret flyr
    if(e.slag>0){ const for_=e.slag; e.slag-=dt; if(for_>.2&&e.slag<=.2&&q<naa+.25&&S.trygg<=0&&S.stang<=0&&S.kjempe<=0) au(e.v.sjef,-dx/q,-dz/q); } else { e.hvil-=dt; if(q<naa&&e.hvil<=0){ e.slag=.5; e.hvil=rnd(1.1,.7); } }
    const sv=e.type==='rytter'?Math.sin(e.fase*.25)*.6:0, k=e.v.skudd; let f=e.slag>0?e.fart*.15:q<naa*.8?0:e.fart; e.skjot=Math.max(0,e.skjot-dt);
    if(k){ if(q<k[0]) f*=q<k[0]*.55?.25:0; e.sikter=0; e.lad-=dt*(S.modus==='lett'?.65:1); if(q<k[0]+1.2&&e.lad<.55){ f=0; e.sikter=1; if(e.lad<=0){ e.lad=k[1]*rnd(1.3,.8); e.skjot=.25; if(S.kjempe<=0&&S.kuler.length<(S.modus==='lett'?5:9)){ const w=e.r+.3; S.kuler.push({stor:e.v.sjef,x:e.x+dx/q*w,z:e.z+dz/q*w,a:Math.atan2(dx,dz),v:k[2]*(S.modus==='lett'?.75:1),s:k[3],t:3.2}); sprut(e.x+dx/q*w,.7,e.z+dz/q*w,'#f4edff',5,1.5,.17,.45,1,0); lyd.spill('skudd',k[3]); } } } }
    e.x+=((dx/q)*f+(dz/q)*sv*f+e.vx)*dt; e.z+=((dz/q)*f-(dx/q)*sv*f+e.vz)*dt; e.vx*=br; e.vz*=br; e.ret=Math.atan2(dx,dz);
    for(let j=i+1;j<F.length;j++){ const o=F[j],ax=e.x-o.x; if(ax>1.8||ax<-1.8) continue; const az=e.z-o.z,m=(e.r+o.r)*.88,d2=ax*ax+az*az; if(d2<m*m&&d2>1e-6){ const d=Math.sqrt(d2),u=(m-d)*.5*Math.min(1,dt*14)/d,w=e.r/(e.r+o.r); e.x+=ax*u*2*(1-w); e.z+=az*u*2*(1-w); o.x-=ax*u*2*w; o.z-=az*u*2*w; } }
  }
  // Kulene går sakte, så man kan styre unna
  for(const k of S.kuler){ k.t-=dt; k.x+=Math.sin(k.a)*k.v*dt; k.z+=Math.cos(k.a)*k.v*dt; if(S.fase==='spill'&&S.trygg<=0&&S.kjempe<=0&&Math.hypot(k.x-S.x,k.z-S.z)<.3*S.skala+k.s){ k.t=0; au(k.stor,Math.sin(k.a),Math.cos(k.a)); } }
  S.kuler=S.kuler.filter(k=>k.t>0);
  S.fiender=F.filter(e=>!e.dod);
}
function au(stort,kx=0,kz=0){ // Steinhuden: et vanlig slag tar et kvart hjerte, et kjempestort tar et halvt
  S.liv-=stort?2:1; S.trygg=S.modus==='lett'?1.3:.9; S.rod=stort?2:1; ristes(stort?.6:.34); S.frys=stort?.1:.06; S.vx+=kx*(stort?22:13); S.vz+=kz*(stort?22:13); lyd.spill('klonk'); lyd.spill('au'); rodSkjerm(stort); S.tall.push({x:S.x,z:S.z,y:1.6*S.skala+S.h,v:stort?'½':'¼',t:0,dx:0,au:1}); sprut(S.x,.8*S.skala+S.h,S.z,'#ffd02e',stort?14:7,5,.12,.5,4); try{ navigator.vibrate&&navigator.vibrate(60); }catch(_){}
  for(const o of S.fiender){ const dx=o.x-S.x,dz=o.z-S.z,q=Math.hypot(dx,dz)||1; if(q<3.2){ o.vx+=dx/q*9; o.vz+=dz/q*9; } } hudLiv();
  if(S.liv>0) return;
  if(S.modus==='lett'){ S.falt++; S.liv=fullt(); S.trygg=4; rop('Opp igjen!'); rundt(S.x,S.z,7,60+S.t,16); visEff(ringer,S.x,.1,S.z,8,'#ff7a4d',.6); lyd.spill('hjerte'); hudLiv(); }
  else slutt(false);
}
function rodSkjerm(stort){ if(S.stille) return; for(const [id,k] of [['skade',stort?'stor':'vis'],['hjerter','rist']]){ const e=$(id); e.className=''; void e.offsetWidth; e.className=k; } }
function samle(dt){
  for(const o of S.xpk){ o.t+=dt; const dx=S.x-o.x,dz=S.z-o.z,q=Math.hypot(dx,dz)||.01; if(q<2.6+S.skala||o.t>1.6||o.sug){ o.sug=(o.sug||3)+dt*26; const l=Math.min(q,o.sug*dt); o.x+=dx/q*l; o.z+=dz/q*l; if(q<.55*S.skala+.2){ o.tatt=true; S.xp+=o.v; lyd.spill('xp',S.pl=((S.pl||0)+1)); } } }
  S.xpk=S.xpk.filter(o=>!o.tatt);
  for(const h of S.hjerter){ h.t+=dt; const q=Math.hypot(h.x-S.x,h.z-S.z); if(q<1.1*S.skala+.5&&h.t>.3){ h.tatt=true; S.liv=Math.min(fullt(),S.liv+4); hudLiv(); lyd.spill('hjerte'); sprut(h.x,.6,h.z,'#ff8fb0',8); } } S.hjerter=S.hjerter.filter(h=>!h.tatt&&h.t<30);
  if(!S.blomst&&S.xp>=trenger()&&!(S.kjempe>0)){ S.xp-=trenger(); const a=Math.hypot(styr.x,styr.z)>.2?Math.atan2(styr.x,styr.z)+rnd(.7,-.7):rnd(TAU), stor=S.trinn>=SISTE, d=stor?6:Math.min(kamB.b*.8,7); S.blomst={x:S.x+Math.sin(a)*d,z:S.z+Math.cos(a)*d,t:0,stor}; lyd.spill('blomst'); if(S.niva===0||stor) { rop(stor?'Kjempeblomst!':'Ta blomsten!'); } }
  if(S.blomst){ const b=S.blomst; b.t+=dt; if(b.t>.5&&Math.hypot(b.x-S.x,b.z-S.z)<(b.stor?1.7:.8)+.35*S.skala) blomstre(b); }
}
function blomstre(b){
  S.blomst=null; sprut(b.x,.7,b.z,'#e29bff',40,8,.2,.8,6); visEff(ringer,b.x,.1,b.z,6,'#c65cff',.6); ristes(.35);
  rundt(S.x,S.z,5,25*kraftig(),13);
  if(b.stor){ S.kjempe=S.kjempeStart=32; S.liv=fullt(); S.storTid=2; hudLiv(); rop('KJEMPEMONSTER!',true); lyd.spill('super'); lyd.spill('brol'); S.pop=1; S.fase='pop'; S.kortEtter=false; return; }
  S.trinn++; S.niva++; const n=S.trinn, k=S.krefter;
  if(n===4||n===11){ S.maksLiv++; S.liv+=4; } S.liv=Math.min(fullt(),S.liv+2);
  const gratis={7:'klor',9:'laser',10:'ild',12:'hoder'}[n]; if(gratis) k[gratis]=Math.min(MAKSNIVA,k[gratis]+1);
  bygg(); hudLiv(); hudKraft(); rop(DELER[n]+'!'); lyd.spill('del'); S.pop=1; S.fase='pop'; S.kortEtter=true;
}
function smelt(){ for(const n in SUPER) if(!S.sup[n]&&SUPER[n].par.every(p=>S.krefter[p]>=MAKSNIVA)){ S.sup[n]=true; bygg(); hudKraft(); rop(SUPER[n].navn+'!',true); lyd.spill('super'); S.pop=1.5; S.fase='pop'; S.kortEtter=false; ristes(.6); rundt(S.x,S.z,9,200,18); visEff(ringer,S.x,.1,S.z,10,'#ffd34d',.8); return true; } return false; }
function trekk(){ // Krefter man har, og makkeren deres, kommer oftere: da blir det kombinasjoner
  const v=Object.keys(KREFTER).filter(n=>S.krefter[n]<MAKSNIVA).map(n=>({n,w:1+(S.krefter[n]?4:0)+(S.krefter[KREFTER[n].par]?4:0)})), ut=[];
  while(v.length&&ut.length<3){ let r=rnd(v.reduce((s,a)=>s+a.w,0)),i=0; while(i<v.length-1&&(r-=v[i].w)>0) i++; ut.push(v.splice(i,1)[0].n); }
  if(ut.length<3) ut.push('liv'); return ut;
}
function velg(n){ if(n==='liv'){ S.maksLiv=Math.min(12,S.maksLiv+1); S.liv=fullt(); hudLiv(); } else { S.krefter[n]++; bygg(); hudKraft(); } S.fase='spill'; S.trygg=Math.max(S.trygg,1); if(!S.stille) lyd.spill('velg'); smelt(); }

function steg(dt){
  if(S.fase==='pop'){ S.pop-=dt; if(S.pop<=0){ if(S.kortEtter){ S.fase='kort'; visKort(); } else S.fase='spill'; } return; }
  if(S.fase!=='spill') return;
  if(S.frys>0){ S.frys-=dt; return; } // verden stopper et øyeblikk når noe treffer hardt
  S.t+=dt; S.trygg-=dt; fodsler(dt); hoppSteg(dt); if(S.fase==='spill') kreftSteg(dt); fiendeSteg(dt); if(S.fase==='spill') samle(dt);
  for(const f of S.falne){ f.t+=dt; f.x+=f.vx*dt; f.z+=f.vz*dt; f.vy-=20*dt; f.y=Math.max(0,f.y+f.vy*dt); const b=Math.exp(-dt*(f.y>0?1.5:7)); f.vx*=b; f.vz*=b; } S.falne=S.falne.filter(f=>f.t<1.5);
  if(S.kjempe>0&&S.fase==='spill'){ S.kjempe-=dt; if(S.kjempe<=0) slutt(true); }
  if(Math.hypot(styr.x,styr.z)>.1&&S.ildPaa<=0) S.sikt=S.ret;
}

// ---------- Kamera og tegning ----------
const kamB={b:5,h:9,x:0,z:0,rad:20}; let bredde=1,hoyde=1,tid=0;
function storrelse(){ bredde=innerWidth; hoyde=innerHeight; rend.setSize(bredde,hoyde,false); kam.aspect=bredde/hoyde; kam.updateProjectionMatrix(); }
addEventListener('resize',storrelse); storrelse();
function kamera(dt,b,hh,x,z,dy=0){
  const t=Math.tan(kam.fov*Math.PI/360), d=Math.max(b/(t*kam.aspect),hh/t); kamB.rad+=(d-kamB.rad)*Math.min(1,dt*2.5); const r=kamB.rad; kamB.b=r*t*kam.aspect; kamB.h=r*t;
  const m=Math.min(1,dt*9); kamB.x+=(x-kamB.x)*m; kamB.z+=(z-kamB.z)*m; const q=S.rist*.45; S.rist=Math.max(0,S.rist-dt*1.6);
  kam.position.set(kamB.x+RET.x*r+rnd(q,-q),RET.y*r+rnd(q,-q)+dy,kamB.z+RET.z*r); kam.lookAt(kamB.x+rnd(q,-q)*.5,dy,kamB.z);
}
function sett(m,i,x,y,z,ry,sx,sy,sz){ const a=m.instanceMatrix.array,o=i*16,c=Math.cos(ry),s=Math.sin(ry); a[o]=c*sx; a[o+1]=0; a[o+2]=-s*sx; a[o+3]=0; a[o+4]=0; a[o+5]=sy; a[o+6]=0; a[o+7]=0; a[o+8]=s*sz; a[o+9]=0; a[o+10]=c*sz; a[o+11]=0; a[o+12]=x; a[o+13]=y; a[o+14]=z; a[o+15]=1; }
function tegnVerden(dt){
  tid+=dt; bakke.position.set(Math.round(S.x),0,Math.round(S.z));
  for(const {m,p} of pynt){ p.forEach(([x,z,r,s],i)=>{ const w=(v,c)=>c+((v-c)%FELT+FELT*1.5)%FELT-FELT/2; sett(m,i,w(x,S.x),0,w(z,S.z),r,s,s,s); }); settAntall(m,p.length); }
  // Fiender og de flatklemte
  const n={}; for(const t of TYPER) n[t]=0; let sk=0;
  for(const e of S.fiender){ const m=fiendeM[e.type],i=n[e.type]; if(i>=m.instanceMatrix.count) continue; n[e.type]++; const s=e.v.s, q=1+(m.bilde?0:Math.sin(e.fase*3)*.025); const st=m.bilde?1.22:1; sett(m,i,e.x,0,e.z,e.ret,s*st*1.08,s*q*st,s*st*1.08);
    m.instanceColor.array[i*3]=Math.max(e.flash,e.sikter&&e.lad<.35?.4:0); if(sk<MAKS){ const r=e.r*1.05; sett(skygge,sk++,e.x,.03,e.z,0,r,1,r*.9); }
    if(m.bilde){ let a=0,b=0,u=0; if(e.vakler>0) a=b=9; else if(k0(e)&&(e.sikter||e.skjot>0)) a=b=e.skjot>0?7:6; else if(e.slag>0){ const p=(1-e.slag/.5)*2; a=6+Math.min(1,p|0); b=a+1; u=Math.min(1,p-(a-6)); } else { const p=(e.fase*1.15)%6; a=p|0; b=(a+1)%6; u=p-a; } m.bilde.setXYZ(i,a,b,u); } }
  for(const f of S.falne){ const m=fiendeM[f.type],i=n[f.type]; if(i>=m.instanceMatrix.count) continue; n[f.type]++; const ned=Math.max(0,f.t-1)*1.6; m.instanceColor.array[i*3]=f.t<.09?1:0;
    if(m.bilde){ const p=Math.min(3,f.t*6),a=10+Math.min(2,p|0); m.bilde.setXYZ(i,a,a+1,Math.min(1,p-(a-10))); sett(m,i,f.x,f.y-ned,f.z,f.ret,f.s*1.3,f.s*1.22,f.s*1.3); } else { const b=Math.max(.01,1-f.t*.8); sett(m,i,f.x,-f.t*.7,f.z,f.ret+f.t*.4,f.s*b,f.s*b,f.s*b); } }
  for(const t of TYPER) settAntall(fiendeM[t],n[t]);
  S.xpk.forEach((o,i)=>sett(xpM,i,o.x,.35+Math.sin(tid*5+o.f)*.08,o.z,tid*3+o.f,o.v>9?2:1,o.v>9?2.4:1.25,o.v>9?2:1)); settAntall(xpM,S.xpk.length);
  S.hjerter.forEach((h,i)=>{ const s=1.2+Math.sin(tid*6)*.12; sett(hjerteM,i,h.x,.1,h.z,Math.sin(tid*2)*.6,s,s,s); }); settAntall(hjerteM,S.hjerter.length);
  
  S.kuler.forEach((k,i)=>sett(kuleM,i,k.x,.6+S.h*clamp(1-Math.hypot(k.x-S.x,k.z-S.z)/4.5,0,1),k.z,k.a,k.s,k.s,k.s)); settAntall(kuleM,S.kuler.length);
  S.vind=S.vind.filter(v=>(v.t+=dt)<.42); S.vind.slice(0,64).forEach((v,i)=>{ const u=v.t/.42,q=v.r*(.25+.8*u**.6),b=(1-u)*v.b; sett(vindM,i,v.x,.5,v.z,v.a+u*.5,q,1,q*(.75+.25*b)); }); vindM.material.opacity=.8*(1-Math.min(1,(S.vind[0]?.t||0)/.42)**2); settAntall(vindM,Math.min(64,S.vind.length));
  // Blomsten
  blomst.visible=!!S.blomst; if(S.blomst){ const b=S.blomst,v=Math.min(1,b.t*2),s=(b.stor?2.6:1.15)*(v+Math.sin(v*Math.PI)*.35)*(1+Math.sin(tid*5)*.05); blomst.position.set(b.x,0,b.z); blomst.scale.setScalar(s); blomst.sol.rotation.y=tid*.5; }
  // Monsteret
  const mal=(1.15+S.trinn*.045)*(S.kjempe>0?2.1:1); S.skala+=(mal-S.skala)*Math.min(1,dt*6); const pop=S.fase==='pop'?1+Math.sin(clamp(S.pop,0,1)*Math.PI)*.35:1;
  const snu=S.ildPaa>0||S.klask>.3||S.spark>0?S.sikt:S.rumpe>0?S.sikt+Math.PI:S.ret; let d=snu-(S.visRet||0); d=Math.atan2(Math.sin(d),Math.cos(d)); S.visRet=(S.visRet||0)+d*Math.min(1,dt*(S.spark>0||S.rumpe>0?24:13));
  monster.g.position.set(S.x,S.h,S.z); monster.g.rotation.y=S.visRet; monster.g.scale.setScalar(S.skala*pop);
  monster.g.visible=S.fase!=='intro';
  S.rodT=Math.max(0,(S.rodT||0)-dt); if(S.rod){ S.rodT=S.rod>1?.5:.32; S.rod=0; } flash.value=S.fase==='pop'?.5+.5*Math.sin(S.pop*26):0; if(rolig) flash.value=0; treffarge.value.set(S.rodT>0?'#ff2a1a':'#ffffff'); if(S.rodT>0) flash.value=Math.min(1,S.rodT*3.4);
  monster.animer(tid,dt,{luft:S.hopp,bakke:S.bakke,gaar:S.gaar&1,klask:S.klask,rumpe:S.rumpe,spark:S.spark,fly:S.krefter.vinger>0&&S.fase!=='meny'}); if(S.stang>0) monster.kropp.rotation.x=.55;
  if(S.sup.ild&&S.fase==='spill'&&Math.random()<dt*40){ const t=monster.anker.topp,s=Math.random()<.5?-1:1; const lx=(t[0]+s*.45)*S.skala,lz=t[2]*S.skala,c=Math.cos(S.visRet),q=Math.sin(S.visRet); flamme(S.x+lx*c+lz*q,S.h+(t[1]+.75)*S.skala,S.z-lx*q+lz*c,0,0,.45,.2*S.skala); }
  { const r=(S.trinn<1?.5:.66)*S.skala*(1-S.h*.1); sett(skygge,sk++,S.x,.035,S.z,0,r,1,r); if(S.blomst) sett(skygge,sk++,S.blomst.x,.035,S.blomst.z,0,.8,1,.7); } settAntall(skygge,sk);
  sirkel.visible=S.fase==='spill'||S.fase==='pop'; { const r=sparkR(); sirkel.position.set(S.x,.05,S.z); sirkel.scale.setScalar(r); sirkel.material.opacity=.3+S.spark*.5; }
  // Stråler
  let si=0; const oy=(monster.anker.topp[1]+.1)*S.skala+S.h, vis=(a,L,b)=>{ const g=straaler[si++]; if(!g) return; g.visible=true; g.position.set(S.x+Math.sin(a)*.3*S.skala,oy,S.z+Math.cos(a)*.3*S.skala); g.lookAt(S.x+Math.sin(a)*L,.2,S.z+Math.cos(a)*L); g.scale.set(b,b,L); };
  for(const l of S.laserVis) vis(l.a,l.L,(.7+S.krefter.laser*.12)*Math.sin(clamp(l.t/.2,0,1)*2.6+.3));
  for(;si<straaler.length;si++) straaler[si].visible=false;
  for(const l of [ringer,klorene]) for(const m of l){ if(m.liv>0) m.liv-=dt; m.visible=m.liv>0; if(m.visible){ const u=1-m.liv/m.tid; m.scale.setScalar(m.r*(l===ringer?.35+.65*u**.5:.8+.3*u)); m.material.opacity=1-u*u; } }
  // Gnister, sprut og ild
  let j=0; for(let i=part.length-1;i>=0;i--){ const p=part[i]; p.t+=dt; if(p.t>=p.l){ part.splice(i,1); continue; } p.vy-=p.g*dt; p.x+=p.vx*dt; p.z+=p.vz*dt; p.y=Math.max(.05,p.y+p.vy*dt); const u=p.t/p.l,s=p.ild?p.s*(.35+Math.sin(u*2.4+.2)*.95)*(1-u*u*u):p.s*(1-u); sett(partM,j,p.x,p.y,p.z,0,s,s,s); partM.setColorAt(j++,FA.set(p.ild?ILDF[Math.min(4,u*5|0)]:p.f)); } settAntall(partM,j);
}
const v3=new THREE.Vector3(), tl=$('tall'), tk=tl.getContext('2d'); let tallRent=true;
function tegnTall(dt){
  if(!S.tall.length&&tallRent) return; const d=Math.min(2,devicePixelRatio||1); if(tl.width!==Math.round(bredde*d)||tl.height!==Math.round(hoyde*d)){ tl.width=Math.round(bredde*d); tl.height=Math.round(hoyde*d); }
  tk.setTransform(d,0,0,d,0,0); tk.clearRect(0,0,bredde,hoyde); tk.textAlign='center'; tk.lineJoin='round'; tk.strokeStyle='#1d1220';
  for(const n of S.tall){ n.t+=dt; const u=n.t/(n.au?.9:.6); v3.set(n.x+n.dx*u,n.y+u*1.3,n.z).project(kam); const st=n.au?30:Math.min(24,12+Math.sqrt(n.v)*.75), pop=u<.18?1.5-u*2.8:1; tk.globalAlpha=Math.min(1,(1-u)*2.5); tk.font=`800 ${st*pop}px "Baloo 2",sans-serif`; tk.lineWidth=4; tk.fillStyle=n.au?'#ff4a3a':n.v>150?'#ffcf3d':'#fff';
    const t=n.au?'−'+n.v:String(Math.max(1,Math.round(n.v))), x=(v3.x+1)/2*bredde, y=(1-v3.y)/2*hoyde; tk.strokeText(t,x,y); tk.fillText(t,x,y); }
  S.tall=S.tall.filter(n=>n.t<(n.au?.9:.6)); tk.globalAlpha=1; tallRent=!S.tall.length;
}
function pil(){
  const p=$('pil'), b=S.blomst; if(!b||S.fase!=='spill'){ p.hidden=true; return; }
  v3.set(b.x,.6,b.z).project(kam); const x=v3.x,y=v3.y; if(Math.abs(x)<.88&&Math.abs(y)<.8){ p.hidden=true; return; }
  const k=Math.max(Math.abs(x)/.8,Math.abs(y)/.72), sx=(x/k+1)/2*bredde, sy=(1-y/k)/2*hoyde; p.hidden=false; p.style.transform=`translate(${sx}px,${sy}px) rotate(${Math.atan2(x*bredde,y*hoyde)}rad)`;
}
// Små bilder av monsteret til kortene: man ser hvordan man blir
const foto=new THREE.Scene(), fotoM=new Monster(), fotoK=new THREE.PerspectiveCamera(28,1/1.12,.1,60); foto.add(fotoM.g);
function knips(obj,w,h,bg,sc=foto){
  const boks=new THREE.Box3(); obj.updateMatrixWorld(true); boks.setFromObject(obj); const m=boks.getCenter(new THREE.Vector3()), s=boks.getSize(new THREE.Vector3()), t=Math.tan(14*Math.PI/180), d=Math.max(s.y/2/t,s.x/2/t/(w/h))*1.12+s.z/2;
  fotoK.aspect=w/h; fotoK.position.set(m.x,m.y+d*.22,m.z+d); fotoK.lookAt(m); fotoK.updateProjectionMatrix();
  const pr=rend.getPixelRatio(), gammel=new THREE.Color(); rend.getClearColor(gammel); rend.setPixelRatio(1); rend.setSize(w,h,false); rend.setClearColor(bg||'#000',bg?1:0); rend.render(sc,fotoK);
  const c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(lerret,0,0); rend.setPixelRatio(pr); rend.setClearColor(gammel,1); rend.setSize(bredde,hoyde,false); return c.toDataURL('image/webp',.85);
}
flash.value=0;
function monsterBilde(n,k,sup,bg='#b9b48f',w=224,h=250){ flash.value=0; fotoM.bygg(n,k,sup); for(let i=0;i<2;i++) fotoM.animer(1,.1,{bakke:true,luft:0}); fotoM.g.rotation.y=.42; fotoM.g.scale.setScalar(1); return knips(fotoM.g,w,h,bg); }
const IKON={}; let blomstIkon;
function lagIkoner(){
  const tomt=new THREE.Scene(), g=new THREE.Group(); tomt.add(g);
  const ta=(n,k,velg)=>{ fotoM.bygg(n,k,{}); fotoM.animer(1,.1,{}); g.clear(); velg(fotoM).forEach(o=>g.add(o)); g.rotation.y=.25; const b=knips(g,96,96,null,tomt); g.clear(); return b; };
  const siste=m=>m.kropp.children.slice(-1);
  IKON.vinger=ta(4,{vinger:3},m=>m.vinger.map(v=>v.h)); IKON.horn=ta(4,{horn:3},siste); IKON.klor=ta(8,{},m=>[m.armer[0].h]);
  IKON.laser=ta(4,{laser:1},m=>[m.oyne]); IKON.ild=ta(4,{ild:1},siste); IKON.hoder=ta(4,{hoder:1},m=>[m.halser[0].m]);
  const b=new THREE.Mesh(BLOMST,FARGE); g.clear(); g.add(b); g.rotation.x=.7; blomstIkon=knips(g,96,96,null,tomt); $('xpBilde').src=blomstIkon;
}

// ---------- Skjermbilder ----------
const HJV='M12 21C3 14 1.5 9 4 5.8 6.5 3 10.3 3.7 12 7c1.7-3.3 5.500-4 8-1.200C22.500 9 21 14 12 21z', HJ=(d=1)=>`<svg viewBox="0 0 24 24"><path d="${HJV}" fill="#5a4a68"/><path d="${HJV}" fill="#ff3f6e" style="clip-path:inset(0 ${100-d*100}% 0 0)"/><path d="${HJV}" fill="none" stroke="#2a1638" stroke-width="2.400"/></svg>`, STJ='<svg viewBox="0 0 24 24"><path d="M12 2l3 6.600 7 .8-5.200 4.900L18.200 21.500 12 18l-6.200 3.500 1.400-7.200L2 9.400l7-.8z" fill="#ffd34d" stroke="#2a1638" stroke-width="2.200" stroke-linejoin="round"/></svg>';
function hudLiv(){ if(S.stille) return; $('hjerter').innerHTML=Array.from({length:S.maksLiv},(_,i)=>HJ(clamp(S.liv/4-i,0,1))).join(''); }
function hudKraft(){ if(S.stille) return; const s=new Set(); let h=''; for(const n in S.sup){ SUPER[n].par.forEach(p=>s.add(p)); h+=SUPER[n].par.map(p=>`<div class="super"><img src="${IKON[p]}" alt=""></div>`).join(''); } for(const n in KREFTER) if(S.krefter[n]&&!s.has(n)) h+=`<div><img src="${IKON[n]}" alt="${KREFTER[n].navn}"><b>${S.krefter[n]}</b></div>`; $('krefter').innerHTML=h; }
function rop(t,gull=false){ if(S.stille) return; const e=$('rop'); e.textContent=t; e.className=''; void e.offsetWidth; e.className='vis'+(gull?' gull':''); lyd.si(t); }
let kortValg=[],kortTid=0,kortFokus=1;
function visKort(){
  kortValg=trekk(); if(S.stille) return; kortTid=performance.now(); kortFokus=-1; slippSpak(); $('kortTittel').textContent='Velg en kraft!';
  $('kortRad').innerHTML=kortValg.map((n,i)=>{
    if(n==='liv') return `<button class="kraft" data-i="${i}"><img src="${monsterBilde(S.trinn,S.krefter,S.sup)}" alt=""><strong>Et hjerte til</strong><small>Tåler mer</small><span class="par">${HJ()}</span></button>`;
    const k={...S.krefter,[n]:S.krefter[n]+1}, p=KREFTER[n].par, klar=k[n]>=MAKSNIVA&&k[p]>=MAKSNIVA;
    return `<button class="kraft${klar?' gull':''}" data-i="${i}"><img src="${monsterBilde(S.trinn,k,S.sup)}" alt=""><strong>${KREFTER[n].navn}</strong><small>${klar?'Blir superkraft!':KREFTER[n].kort}</small><span class="prikker">${[1,2,3,4].map(j=>`<i class="${j<=k[n]?'pa':''}"></i>`).join('')}</span><span class="par"><img src="${IKON[n]}" alt="">+<img src="${IKON[p]}" alt="${KREFTER[p].navn}">${STJ}</span></button>`; }).join('');
  $('kort').hidden=false; $('rop').className=''; lyd.si(DELER[S.trinn]+'! Velg '+kortValg.map(n=>n==='liv'?'hjerte':KREFTER[n].navn).join(', ').replace(/, ([^,]*)$/,' eller $1'));
}
function taKort(i){ if(S.fase!=='kort'||!kortValg[i]||performance.now()-kortTid<450) return; $('kort').hidden=true; velg(kortValg[i]); }
$('kortRad').addEventListener('click',e=>{ const b=e.target.closest('.kraft'); if(b) taKort(+b.dataset.i); });
function start(modus){
  lyd.start(); nytt(modus); S.fase='intro'; S.intro=0; styr.x=styr.z=0; kamB.x=kamB.z=0; $('start').hidden=$('slutt').hidden=true; hudLiv(); hudKraft();
}
function introSteg(dt){ // Et menneske blir truffet av lyn og blir til én fot
  const f=S.intro; S.intro+=dt; const t=S.intro, var1=(x)=>f<x&&t>=x; { const p=t*7%6,a=p|0,q=t>1.3?1+Math.sin(t*70)*.12:1; sett(gutt,0,0,0,0,.25,q,1/q,q); gutt.bilde.setXYZ(0,a,(a+1)%6,p-a); gutt.instanceColor.array[0]=t>1.3?.5+.5*Math.sin(t*50):0; settAntall(gutt,t<1.9?1:0); }
  if(var1(1.3)){ lyd.spill('lyn'); ristes(.6); visEff(ringer,0,.1,0,5,'#c65cff',.5); }
  if(t>1.3&&t<1.9) sprut(0,rnd(1.8,.2),0,Math.random()<.5?'#c65cff':'#f3c4ff',3,5,.16,.5,3);
  if(var1(1.9)){ sprut(0,.8,0,'#f4edff',46,5,.34,.8,4,3); S.x=S.z=0; S.fase='pop'; S.pop=1.5; S.kortEtter=false; ferdigIntro(); rop('Å nei! En fot!'); lyd.spill('del'); }
}
function ferdigIntro(){ settAntall(gutt,0); $('hud').hidden=false; if(S.fase==='intro') S.fase='spill'; }
function slutt(vant){
  S.fase='slutt'; if(S.stille){ S.vant=vant; return; } slippSpak(); S.stang=S.h=0; S.bakke=true; S.laserVis=[]; lagret.best=Math.max(lagret.best||0,S.drept); lagre(); S.kjempeVar=vant; lyd.spill(vant?'super':'brol'); $('rop').className='';
  setTimeout(()=>{ $('hud').hidden=true; $('slutt').hidden=false; const t=vant?'Du ble et kjempemonster!':'Au! Prøv igjen!'; $('sluttTittel').textContent=t; lyd.si(t);
    $('sluttTekst').textContent=`Du vant over ${S.drept} mennesker på ${Math.floor(S.t/60)} min ${Math.floor(S.t%60)} s.`; },900);
}
document.querySelectorAll('[data-modus]').forEach(b=>b.onclick=()=>start(b.dataset.modus)); $('igjen').onclick=()=>start(S.modus);
const LYDP='<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/>'; function lydKnapp(){ $('kLyd').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round">${LYDP}${lagret.stum?'<path d="M16 9l6 6M22 9l-6 6"/>':'<path d="M16 9q2.500 3 0 6M19 6q5 6 0 12"/>'}</svg>`; lyd.settPaa(!lagret.stum); }
$('kLyd').onclick=()=>{ lagret.stum=!lagret.stum; lagre(); lydKnapp(); }; lydKnapp();
if(window.knutApp) $('kPause').onclick=()=>window.knutApp.pause(); else $('kPause').hidden=true;
document.addEventListener('visibilitychange',()=>lyd.dvale(document.hidden));

// ---------- Styring: én finger hvor som helst, taster eller Xbox-kontroll ----------
let finger=null; const taster=new Set(), spak={x:0,z:0,x0:0,y0:0};
function slippSpak(){ finger=null; spak.x=spak.z=0; $('spak').hidden=true; }
addEventListener('pointerdown',e=>{ if(e.target.closest('button')) return; if(S.fase==='intro'&&S.intro>.4){ S.intro=Math.max(S.intro,1.29); return; } if((S.fase!=='spill'&&S.fase!=='pop')||finger!==null) return; finger=e.pointerId; spak.x0=e.clientX; spak.y0=e.clientY; const s=$('spak'); s.hidden=false; s.style.left=e.clientX+'px'; s.style.top=e.clientY+'px'; s.firstElementChild.style.transform=''; });
addEventListener('pointermove',e=>{ if(e.pointerId!==finger) return; const dx=e.clientX-spak.x0,dy=e.clientY-spak.y0,q=Math.hypot(dx,dy)||1,m=Math.min(q,48); if(q>74){ spak.x0+=dx/q*(q-74); spak.y0+=dy/q*(q-74); $('spak').style.left=spak.x0+'px'; $('spak').style.top=spak.y0+'px'; } const l=q<9?0:Math.min(1,q/38); spak.x=dx/q*l; spak.z=dy/q*l; $('spak').firstElementChild.style.transform=`translate(${dx/q*m}px,${dy/q*m}px)`; });
for(const h of ['pointerup','pointercancel']) addEventListener(h,e=>{ if(e.pointerId===finger) slippSpak(); });
addEventListener('blur',()=>{ taster.clear(); slippSpak(); }); addEventListener('contextmenu',e=>e.preventDefault());
const fokus=(d)=>{ const b=[...document.querySelectorAll('.kraft')]; if(!b.length) return; kortFokus=kortFokus<0?(d>0?0:b.length-1):(kortFokus+d+b.length)%b.length; b[kortFokus].focus(); };
addEventListener('keydown',e=>{ if(e.repeat) return; taster.add(e.code); if(S.fase==='kort'){ const n=+e.key; if(n>=1&&n<=3) taKort(n-1); if(e.code==='ArrowLeft') fokus(-1); if(e.code==='ArrowRight') fokus(1); } if(/^Arrow|Space/.test(e.code)&&S.fase==='spill') e.preventDefault(); if(e.code==='Escape'&&window.knutApp&&S.fase==='spill') window.knutApp.pause(); });
addEventListener('keyup',e=>taster.delete(e.code));
let pf={};
function lesStyring(){
  let x=spak.x,z=spak.z; const t=(...k)=>k.some(c=>taster.has(c))?1:0; x+=t('ArrowRight','KeyD')-t('ArrowLeft','KeyA'); z+=t('ArrowDown','KeyS')-t('ArrowUp','KeyW');
  for(const g of navigator.getGamepads?navigator.getGamepads():[]) if(g){ const b=i=>!!g.buttons[i]?.pressed, ax=g.axes[0]||0, ay=g.axes[1]||0; if(Math.hypot(ax,ay)>.22){ x+=ax; z+=ay; } x+=b(15)-b(14); z+=b(13)-b(12);
    const n={a:b(0),v:b(14)||ax<-.6,h:b(15)||ax>.6,s:b(9)}, ny=k=>n[k]&&!pf[k];
    if(S.fase==='kort'){ if(ny('v')) fokus(-1); if(ny('h')) fokus(1); if(ny('a')&&kortFokus>=0) taKort(kortFokus); } else if(ny('a')&&!$('start').hidden) start('lett'); else if(ny('a')&&!$('slutt').hidden) start(S.modus); else if(ny('s')&&S.fase==='spill'&&window.knutApp) window.knutApp.pause(); pf=n; break; }
  const q=Math.hypot(x,z); if(q>1){ x/=q; z/=q; } styr.x=x; styr.z=z;
}

// ---------- Løkken ----------
let sistT=0, treg=0, ventT=0;
function bilde(dt){
  if(S.fase==='meny'){ S.hopp+=dt/(S.bakke?.12:.5); if(S.hopp>=1){ S.hopp=0; S.bakke=!S.bakke; if(!S.bakke) S.gaar++; else { sprut(0,.1,0,'#8fcbb0',4,4,.13,.4,2); visEff(ringer,0,.07,0,2.2,'#ffffff',.3); } } S.h=S.bakke?0:Math.sin(S.hopp*Math.PI)*.8; S.ret=Math.sin(tid*.5)*.5; }
  else if(S.fase==='intro') introSteg(dt); else { lesStyring(); steg(dt); }
  tegnVerden(dt);
  const b=S.fase==='meny'||S.fase==='slutt'?(S.kjempeVar?7:4.7):S.fase==='intro'?2.3:7+S.trinn*.15+(S.kjempe>0?3:0); kamera(dt,b,S.fase==='meny'||S.fase==='slutt'?b:Math.max(b*.95,7),S.x,S.z,S.fase==='meny'?1.7:S.fase==='slutt'?1.3*S.skala:S.fase==='intro'?.8:.5*S.skala);
  if(S.fase==='pop'||S.fase==='kort'||S.fase==='spill'){ const u=S.kjempe>0?S.kjempe/S.kjempeStart:clamp(S.blomst?1:S.xp/trenger(),0,1); $('xp').firstElementChild.style.transform=`scaleX(${u})`; $('xp').classList.toggle('klar',!!S.blomst); }
  pil(); rend.render(scene,kam); tegnTall(dt);
}
function lokke(t){
  requestAnimationFrame(lokke); const ms=t-sistT; sistT=t; if(window.monster.stopp) return; const dt=clamp(ms/1000,.001,.05); bilde(dt); lyd.steg(clamp(S.trinn/SISTE,0,1),S.fase==='spill'||S.fase==='pop'||S.fase==='kort');
  // Trege telefoner får litt lavere oppløsning
  if(ms<200&&S.fase==='spill'){ treg+=(ms-treg)*.03; if((ventT+=ms)>4000&&treg>25&&punkt>1){ punkt=Math.max(1,punkt-.4); rend.setPixelRatio(punkt); storrelse(); ventT=0; } }
}
lagIkoner();
nytt('lett'); S.trinn=SISTE; S.krefter={laser:2,vinger:4,ild:2,horn:3,klor:2,hoder:1}; S.skala=1; S.fase='meny'; S.liv=1; bygg(); S.trygg=0; kamB.rad=30;
window.monster={get S(){ return S; },steg,bilde,velg,start,nytt,styr,bygg,naermest,smelt,monsterBilde,ferdigIntro,get kortValg(){ return kortValg; },kamera,kamB,kam,scene,rend,IKON,stopp:false};
requestAnimationFrame(t=>{ sistT=t; lokke(t); });
