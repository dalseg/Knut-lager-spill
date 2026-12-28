// Alle figurene i spillet, bygget av enkle former. Hver figur blir én geometri med farger i hjørnene,
// og tegnes med trinnvis lys og en mørk strek rundt.
import * as THREE from './three.module.min.js';
export {THREE};
THREE.ColorManagement.enabled=false;

// ---------- Materialer ----------
const VERT=`
varying vec3 vC,vN; varying float vF; uniform float strek,flash;
void main(){
  mat4 M=modelMatrix; vF=flash; vC=color;
  #ifdef USE_INSTANCING
    M=modelMatrix*instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vF=max(vF,instanceColor.r);
  #endif
  vec3 s2=vec3(dot(M[0].xyz,M[0].xyz),dot(M[1].xyz,M[1].xyz),dot(M[2].xyz,M[2].xyz));
  vN=normalize(mat3(M)*(normal/s2));
  vec4 w=M*vec4(position,1.); w.xyz+=vN*strek;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FRAG=`
varying vec3 vC,vN; varying float vF;
void main(){
  #ifdef STREK
    gl_FragColor=vec4(.13,.07,.2,1.);
  #else
    vec3 n=normalize(vN); float l=dot(n,normalize(vec3(-.45,.8,.5)));
    float t=l>.72?1.1:l>.18?1.:l>-.25?.8:.64;
    vec3 c=vC*t; c=mix(c,c*vec3(.78,.74,1.16),step(l,.18));
    c+=vec3(.2,.1,.3)*smoothstep(.45,.9,-n.z)*.6;
    gl_FragColor=vec4(mix(c,vec3(1.),vF*.85),1.);
  #endif
}`;
export const flash={value:0};
const nyMat=(strek,f)=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,vertexColors:true,
  uniforms:{strek:{value:strek},flash:f||{value:0}},defines:strek?{STREK:1}:{},side:strek?THREE.BackSide:THREE.FrontSide});
export const FARGE=nyMat(0), STREK=nyMat(.045), M_FARGE=nyMat(0,flash), M_STREK=nyMat(.05);

// ---------- Former ----------
const kule=new THREE.SphereGeometry(1,18,12), liten=new THREE.SphereGeometry(1,10,7), syl=new THREE.CylinderGeometry(1,1,1,14), kon=new THREE.ConeGeometry(1,1,9),
  ring=new THREE.TorusGeometry(1,.28,8,18);
const G={kule,liten,syl,kon,ring}, tmp=new THREE.Object3D();
// deler: [form, farge, [x,y,z], [sx,sy,sz] eller tall, [rx,ry,rz]]
export function form(deler){
  const p=[],n=[],c=[],ix=[]; let start=0;
  for(const [f,farge,pos,str,rot] of deler){
    const g=G[f].clone(), k=new THREE.Color(farge);
    tmp.position.set(...pos); tmp.rotation.set(...(rot||[0,0,0])); typeof str==='number'?tmp.scale.setScalar(str):tmp.scale.set(...str);
    tmp.updateMatrix(); g.applyMatrix4(tmp.matrix);
    const a=g.attributes; p.push(...a.position.array); n.push(...a.normal.array);
    for(let i=0;i<a.position.count;i++) c.push(k.r,k.g,k.b);
    for(const i of g.index.array) ix.push(i+start);
    start+=a.position.count;
  }
  const u=new THREE.BufferGeometry();
  u.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); u.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  u.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); u.setIndex(ix); return u;
}
const HUD='#ff7a4d', LYS='#ffb079', MORK='#dd4f3c', NEGL='#fff1cf', LILLA='#b04dff', HVIT='#ffffff', SVART='#2a1638', SHORTS='#3f6bff', SHORTS2='#ffd34d';
const lager={}, hent=(navn,lag)=>lager[navn]||(lager[navn]=form(lag()));

const oye=(x,y,z,r,rod)=>[['liten',HVIT,[x,y,z],r],['liten',rod?'#ff2d4a':SVART,[x*1.02,y,z+r*.62],r*.55],['liten',rod?'#ffe0a0':HVIT,[x+r*.2,y+r*.3,z+r*1.02],r*.2]];
const gapet=(y,z,b)=>[['kule',SVART,[0,y,z],[b,b*.55,.12]],['kule','#ff5a7a',[0,y-b*.22,z+.05],[b*.55,b*.25,.1]],
  ...[-.6,-.2,.2,.6].map(x=>['kon',NEGL,[x*b,y+b*.36,z+.09],[b*.17,b*.42,b*.12],[Math.PI,0,0]]),...[-.4,.4].map(x=>['kon',NEGL,[x*b,y-b*.36,z+.09],[b*.15,b*.38,b*.12]])];
function fotDeler(klor,legg){
  const d=[['kule',HUD,[0,.24,-.26],[.29,.26,.33]],['kule',HUD,[0,.23,.1],[.34,.21,.46]],['kule',LYS,[0,.1,0],[.31,.1,.5]],['syl',HUD,[0,.62,-.27],[.2,.6,.2]],['liten',MORK,[-.16,.4,.12],[.08,.04,.09]],['liten',MORK,[.1,.42,-.02],[.06,.04,.06]]];
  if(!legg) d.push(['ring',LILLA,[0,.9,-.27],[.2,.2,.24],[Math.PI/2,0,0]],['kule','#f3c4ff',[0,.92,-.27],[.18,.09,.18]]);
  [[.25,.16],[.07,.125],[-.07,.115],[-.2,.105],[-.31,.09]].forEach(([x,r],i)=>{
    const z=.55-i*.035; d.push(['kule',HUD,[x,r*.95,z],[r,r,r*1.2]]);
    d.push(klor?['kon',NEGL,[x,r*1.1,z+r*2],[r*.55,r*3.2,r*.55],[Math.PI/2+.15,0,0]]:['liten',NEGL,[x,r*1.6,z+r*.6],[r*.62,r*.4,r*.62]]);
  });
  return d;
}
const armDeler=klor=>{
  const d=[['kule',HUD,[0,-.05,0],.24],['syl',HUD,[0,-.32,0],[.15,.6,.15]],['kule',HUD,[0,-.62,.02],.19],['syl',HUD,[0,-.75,.2],[.14,.5,.14],[1.1,0,0]],['kule',LYS,[0,-.9,.46],[.24,.17,.24]]];
  for(const x of [-.17,0,.17]) d.push(klor?['kon',NEGL,[x*1.25,-.95,.95],[.075,.78,.075],[Math.PI/2+.25,0,-x]]:['kule',HUD,[x,-.92,.7],[.08,.08,.19]]);
  d.push(klor?['kon',NEGL,[.3,-.88,.62],[.07,.45,.07],[Math.PI/2,0,-.8]]:['kule',HUD,[.25,-.88,.5],[.15,.08,.09]]);
  return d;
};
const HODEFARGER=[[HUD,LYS],['#9b5cff','#cfa8ff'],['#22b8c4','#9ceaf0'],['#ffc22e','#ffe69a'],['#ff5fa2','#ffb4d3']];
const hodeDeler=(v,laser)=>{ const [a,b]=HODEFARGER[v]; return [['kule',a,[0,0,0],[.54,.5,.5]],['kule',b,[0,-.17,.18],[.42,.27,.38]],...gapet(-.17,.47,.3),
  ...oye(-.2,.17,.4,.16,laser),...oye(.2,.17,.4,.16,laser),['kon',a,[-.5,.12,0],[.13,.4,.07],[0,0,1.25]],['kon',a,[.5,.12,0],[.13,.4,.07],[0,0,-1.25]],
  ...[-.12,0,.12].map(x=>['kon',LILLA,[x,.55,-.05],[.07,.3,.07],[0,0,-x*3]])]; };
const hornDeler=ild=>{ const d=[]; for(let i=0;i<7;i++){ const a=i*.24,r=.15*(1-i*.125); for(const s of [-1,1]) d.push(['liten',ild?(i%2?'#ff7a1f':'#ffd34d'):(i%2?'#e2c48a':NEGL),[s*(.02+Math.sin(a)*.42),.02+i*.12,.04+Math.sin(a*1.4)*.12],[r,r*.95,r]]); } return d; };
const vingeDeler=()=>{ const d=[['kule','#8f5cff',[.32,.1,0],[.4,.1,.09],[0,0,.35]]]; for(let i=0;i<6;i++) d.push(['kule',i%2?'#f4edff':'#cdb2ff',[.3+i*.17,.12+i*.075-.18,-.05-.01*i],[.11,.42-Math.abs(i-3)*.04,.045],[0,0,-.25+i*.24]]); return d; };

export const KREFTER={
  laser:{navn:'Laserøyne',kort:'Skyter stråler',par:'vinger'}, vinger:{navn:'Vinger',kort:'Hopper lenger, skyter fjær',par:'laser'},
  ild:{navn:'Ild',kort:'Spyr flammer',par:'horn'}, horn:{navn:'Horn',kort:'Stanger fremover',par:'ild'},
  klor:{navn:'Klør',kort:'Klorer rundt seg',par:'hoder'}, hoder:{navn:'Ekstra hoder',kort:'Biter av seg selv',par:'klor'}};
export const SUPER={laser:{navn:'Laserpropell',par:['laser','vinger']},ild:{navn:'Flammehorn',par:['ild','horn']},klor:{navn:'Klohoder',par:['klor','hoder']}};
// Kroppen i Knuts rekkefølge
export const DELER=['Fot','En fot til','Rumpe','Hofte','Mage','Hånd','En hånd til','Klør','To klør til','Laserøyne','Ild','Hode','Enda et hode','Enda et hode','Enda et hode','Enda et hode','Enda et hode','Enda et hode'];
export const SISTE=DELER.length-1;

function del(geo,strek=true){ const g=new THREE.Mesh(geo,M_FARGE); if(strek) g.add(new THREE.Mesh(geo,M_STREK)); return g; }
const opp=new THREE.Vector3(0,1,0), v1=new THREE.Vector3(), v2=new THREE.Vector3();

// ---------- Monsteret ----------
export class Monster{
  constructor(){ this.g=new THREE.Group(); this.kropp=new THREE.Group(); this.g.add(this.kropp); this.bygg(0,{},{}); }
  bygg(n,k,sup){
    const K=this.kropp; K.clear(); this.fotter=[]; this.armer=[]; this.vinger=[]; this.halser=[]; this.hode=null; this.n=n;
    const pa=(geo,x,y,z,s=1)=>{ const m=del(geo); m.position.set(x,y,z); m.scale.setScalar(s); K.add(m); return m; };
    const taklor=n<5&&k.klor>0, ben=n>=2;
    const fg=hent('fot'+taklor+ben,()=>fotDeler(taklor,ben));
    if(n===0) this.fotter.push(pa(fg,0,0,.05)); else { this.fotter.push(pa(fg,.4,0,0)); const v=pa(fg,-.4,0,0); v.scale.x=-1; v.children[0].material=M_STREK; this.fotter.push(v); }
    let topp=[n===1?.4:0,.92,-.22], front=[n===1?.4:0,.62,-.03], rygg=[n===1?.4:0,.66,-.4];
    if(n===2) pa(hent('rumpe',()=>[['kule',HUD,[.3,1.12,-.16],[.42,.42,.45]],['kule',HUD,[-.3,1.12,-.16],[.42,.42,.45]],['kule',HUD,[0,1.15,.08],[.5,.3,.3]],['liten',LYS,[.36,1.3,-.4],[.16,.13,.14]],['liten',LYS,[-.36,1.3,-.4],[.16,.13,.14]]]),0,0,0), topp=[0,1.46,0], front=[0,1.12,.36], rygg=[0,1.4,-.3];
    if(n>=3){ pa(hent('hofte',()=>[['kule',SHORTS,[.31,1.06,-.2],[.43,.4,.47]],['kule',SHORTS,[-.31,1.06,-.2],[.43,.4,.47]],['kule',SHORTS,[0,1.24,0],[.7,.36,.52]],['syl',SHORTS2,[0,1.42,0],[.66,.13,.5]],['kule',HUD,[0,1.48,0],[.62,.16,.46]],
      ...[[-.42,1.1,.33],[.3,1.12,.42],[.02,1.2,.5],[.55,1.2,.12],[-.4,1.2,-.55],[.35,1.05,-.62]].map(p=>['liten',SHORTS2,p,.075])]),0,0,0); topp=[0,1.6,0]; front=[0,1.3,.5]; rygg=[0,1.5,-.35]; }
    if(n>=4){ this.mage=pa(hent('mage',()=>[['kule',HUD,[0,0,0],[.8,.76,.74]],['kule',LYS,[0,-.06,.2],[.62,.6,.6]],['liten',MORK,[0,-.3,.75],[.07,.09,.05]],['liten',MORK,[-.6,.35,-.25],[.14,.12,.12]],['liten',MORK,[.52,.45,-.3],[.12,.1,.1]],['liten',MORK,[.2,.3,-.66],[.14,.12,.08]]]),0,2.05,.06); topp=[0,2.75,.02]; front=[0,2.05,.76]; rygg=[0,2.3,-.55]; }
    else this.mage=null;
    const klorHender=n>=7||k.klor>0, ag=hent('arm'+klorHender,()=>armDeler(klorHender));
    const arm=(s,y,z,st)=>{ const h=new THREE.Group(); h.position.set(s*.74,y,z); const m=del(ag); m.scale.set(s*st,st,st); h.add(m); K.add(h); this.armer.push({h,s}); };
    if(n>=5) arm(1,2.35,.02,1); if(n>=6) arm(-1,2.35,.02,1);
    if(n>=8){ arm(1,1.9,-.12,1); arm(-1,1.9,-.12,1); }
    const laser=n>=9||k.laser>0, ild=n>=10||k.ild>0;
    if(n>=11){ this.hode=pa(hent('hode'+laser,()=>hodeDeler(0,laser)),0,3.12,.12,1.12); this.toppY=3.12; topp=[0,3.6,.05]; front=[0,2.95,.7]; }
    else{
      if(laser) this.oyne=pa(hent('stilk',()=>[-1,1].flatMap(s=>[['syl',HUD,[s*.17,.12,.02],[.055,.42,.055],[.1,0,-s*.25]],...oye(s*.24,.38,.05,.2,true)])),...topp);
      if(ild) pa(hent('gap'+(n>=4),()=>gapet(0,0,n>=4?.38:.19)),front[0],front[1],front[2]+(n<2?.03:0));
    }
    this.anker={topp,front};
    if(k.vinger>0) for(const s of [-1,1]){ const h=new THREE.Group(); h.position.set(rygg[0]+s*(n>=4?.35:.1),rygg[1],rygg[2]); const st=.62+k.vinger*.09+n*.035+(sup.laser?.3:0); const m=del(hent('vinge',vingeDeler)); m.scale.set(s*st,st,st); h.add(m); K.add(h); this.vinger.push({h,s}); }
    if(k.horn>0){ const st=(n>=11?.95:.65+n*.03)*(1+k.horn*.09), h=pa(hent('horn'+!!sup.ild,()=>hornDeler(sup.ild)),topp[0],topp[1]-(n>=11?.1:.05),topp[2],st); h.scale.x=st*(n>=11?1.35:1.6); }
    // Ekstra hoder på lange halser
    const antall=this.antallHoder=Math.min(8,Math.max(0,n-11)+(k.hoder||0)), st=n>=4?.62:.36+n*.03, spenn=n>=4?1:.5;
    for(let i=0;i<antall;i++){
      const s=i%2?-1:1, r=Math.floor(i/2), v=1+i%4, m=del(hent('hode'+v+laser,()=>hodeDeler(v,laser))); m.scale.setScalar(st);
      const hals=del(hent('hals'+v,()=>[['syl',HODEFARGER[v][0],[0,.5,0],[.13,1,.13]]])); K.add(m,hals);
      this.halser.push({m,hals,st,bitt:0,mal:null,fra:new THREE.Vector3(topp[0]+s*.12,n>=11?2.62:topp[1]-.05,n>=11?-.12:topp[2]),
        hvile:new THREE.Vector3(topp[0]+s*(.62+r*.34)*spenn*(n>=4?1.15:1),(n>=11?2.75:topp[1])+(.95-r*.02+(r%2)*.42)*spenn,(n>=4?.1:.05)-r*.12),fase:i*1.7});
    }
  }
  // luft 0..1 = hvor i hoppet, h = høyde
  animer(t,dt,{luft=0,bakke=true,gaar=0,klask=0,snurr=false,rumpe=false}={}){
    const K=this.kropp, sq=bakke?1-.24*Math.sin(Math.min(1,luft)*Math.PI):1+.13*Math.sin(luft*Math.PI);
    K.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq)); K.rotation.x=bakke?0:rumpe?-.75*Math.sin(luft*Math.PI):.12*Math.cos(luft*Math.PI);
    const sp=bakke?0:Math.sin(luft*Math.PI);
    this.fotter.forEach((f,i)=>{ const s=(i^gaar)&1?1:-1; f.rotation.x=this.fotter.length>1?-sp*.35*s-.12*sp:-sp*.3+Math.sin(t*9)*.03; f.position.z=(this.n===0?.05:0)+(this.fotter.length>1?sp*.28*s:0); f.position.y=this.fotter.length>1?sp*.16*(s+1):0; });
    this.armer.forEach(({h,s},i)=>{ const nede=i<2?0:.35; h.rotation.x=-.55-nede-Math.sin(klask*Math.PI)*1.5+Math.sin(t*6+i*2)*.1; h.rotation.z=s*(.5+nede+Math.sin(klask*Math.PI)*.5+(snurr?.9:0)); });
    const f=Math.sin(t*(snurr?26:bakke?9:20))*.5; this.vinger.forEach(({h,s})=>{ h.rotation.z=s*(.15+f); h.rotation.y=s*.35; });
    if(this.mage){ const b=1+Math.sin(t*7)*.018+(bakke?.05*Math.sin(luft*Math.PI):0); this.mage.scale.set(b,1,b); }
    if(this.hode) this.hode.rotation.z=Math.sin(t*3)*.07;
    for(const l of this.halser){
      l.bitt=Math.max(0,l.bitt-dt*4.2); const b=l.mal?Math.sin(Math.min(1,l.bitt)*Math.PI):0;
      v1.copy(l.hvile); v1.x+=Math.sin(t*2.3+l.fase)*.1; v1.y+=Math.sin(t*3.1+l.fase)*.09; if(b) v1.lerp(l.mal,b);
      l.m.position.copy(v1); l.m.rotation.set(b*.5,Math.sin(t*1.7+l.fase)*.35*(1-b)+(b?Math.atan2(l.mal.x,l.mal.z)*b:0),Math.sin(t*2+l.fase)*.12);
      v2.copy(v1).sub(l.fra); const L=v2.length(); l.hals.position.copy(l.fra); l.hals.scale.set(l.st*1.25,L,l.st*1.25); l.hals.quaternion.setFromUnitVectors(opp,v2.divideScalar(L));
    }
  }
}

// ---------- Fiender, blomst, gutt og pynt ----------
export const FIENDER={
  klump:form([['kule','#a6e22e',[0,.32,0],[.44,.36,.42]],['kule','#d9f77a',[0,.2,.12],[.34,.2,.32]],['kon','#6fb51a',[0,.74,0],[.09,.24,.09]],...oye(-.15,.42,.32,.12),...oye(.15,.42,.32,.12),['liten',SVART,[0,.24,.42],[.1,.04,.03]]]),
  pigg:form([['kule','#ffe14a',[0,.3,0],.27],...Array.from({length:14},(_,i)=>{ const a=i*2.4,y=1-i/7.5,r=Math.sqrt(1-y*y),d=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r),e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(opp,d)); return d.z>.75?null:['kon','#e08a00',[d.x*.33,.3+d.y*.33,d.z*.33],[.08,.26,.08],[e.x,e.y,e.z]]; }).filter(Boolean),...oye(-.1,.36,.2,.1),...oye(.1,.36,.2,.1)]),
  oye:form([['kule',HVIT,[0,1.05,0],.34],['kule','#ff4fa0',[0,1.05,.2],[.2,.2,.18]],['liten',SVART,[0,1.05,.34],[.1,.1,.08]],['liten',HVIT,[.06,1.13,.42],.035],['kule','#d92f86',[0,1.24,-.06],[.35,.2,.34]],['kon','#d92f86',[.5,1.15,-.05],[.2,.55,.05],[0,0,-1.3]],['kon','#d92f86',[-.5,1.15,-.05],[.2,.55,.05],[0,0,1.3]]]),
  tjukk:form([['kule','#3aa0ff',[0,.6,0],[.68,.62,.6]],['kule','#a9dcff',[0,.48,.16],[.5,.42,.5]],['kon',NEGL,[-.4,1.2,0],[.12,.4,.12],[0,0,.4]],['kon',NEGL,[.4,1.2,0],[.12,.4,.12],[0,0,-.4]],...oye(-.2,.8,.46,.14),...oye(.2,.8,.46,.14),['kule',SVART,[0,.45,.6],[.24,.09,.06]],['kon',NEGL,[-.1,.44,.65],[.05,.12,.04]],['kon',NEGL,[.1,.44,.65],[.05,.12,.04]],['kule','#1f6fc4',[-.3,.12,.15],[.2,.14,.28]],['kule','#1f6fc4',[.3,.12,.15],[.2,.14,.28]]]),
  stor:form([['kule','#ff3f6e',[0,.72,0],[.72,.72,.66]],['kule','#ff9db4',[0,.55,.18],[.52,.48,.54]],...[0,1,2,3,4].map(i=>['kon','#ffd34d',[Math.sin(i*1.257)*.3,1.56,Math.cos(i*1.257)*.3],[.11,.32,.11]]),['syl','#ffd34d',[0,1.38,0],[.36,.2,.36]],['liten','#36d1ff',[0,1.4,.36],.08],...oye(-.24,.95,.5,.17),...oye(.24,.95,.5,.17),...gapet(.5,.68,.26),['kule','#c41f4e',[-.36,.12,.15],[.24,.15,.3]],['kule','#c41f4e',[.36,.12,.15],[.24,.15,.3]]])};
export const PYNT={
  gress:form([['kon','#5fc48a',[0,.2,0],[.06,.45,.06]],['kon','#4bb07c',[.13,.15,.03],[.05,.34,.05],[0,0,-.35]],['kon','#74d69a',[-.12,.15,.04],[.05,.34,.05],[0,0,.35]]]),
  stein:form([['liten','#7f8fb0',[0,.14,0],[.36,.24,.3]],['liten','#96a6c4',[.27,.08,.14],[.17,.13,.15]]]),
  sopp:form([['syl','#ffe9cf',[0,.17,0],[.08,.34,.08]],['kule','#ff5c5c',[0,.36,0],[.25,.16,.25]],['liten',HVIT,[.1,.49,.08],.05],['liten',HVIT,[-.11,.46,.1],.045],['liten',HVIT,[0,.45,-.15],.05]]),
  blom:form([['syl','#4bb07c',[0,.13,0],[.02,.26,.02]],...[0,1,2,3,4].map(i=>['liten','#e9f0ff',[Math.sin(i*1.257)*.09,.27,Math.cos(i*1.257)*.09],[.07,.035,.07]]),['liten','#ffd34d',[0,.29,0],.05]])};
export const BLOMST=form([['syl','#3e9c70',[0,.25,0],[.08,.5,.08]],['kule','#4bb07c',[.3,.1,0],[.32,.05,.14],[0,0,.3]],['kule','#4bb07c',[-.3,.1,0],[.32,.05,.14],[0,0,-.3]],
  ...Array.from({length:8},(_,i)=>{ const a=i*Math.PI/4; return ['kule',i%2?'#c65cff':'#a035ff',[Math.sin(a)*.42,.62,Math.cos(a)*.42],[.17,.08,.34],[0,a,0]]; }),
  ...Array.from({length:6},(_,i)=>{ const a=i*Math.PI/3+.3; return ['liten','#f0b3ff',[Math.sin(a)*.2,.72,Math.cos(a)*.2],[.12,.1,.12]]; }),['kule','#fff2a0',[0,.78,0],[.2,.15,.2]]]);
export const GUTT=form([['syl','#3f6bff',[-.14,.35,0],[.12,.6,.12]],['syl','#3f6bff',[.14,.35,0],[.12,.6,.12]],['kule','#ffffff',[-.14,.08,.06],[.14,.1,.22]],['kule','#ffffff',[.14,.08,.06],[.14,.1,.22]],['kule','#2fb574',[0,.92,0],[.34,.4,.26]],['kule','#ffcfa6',[0,1.6,0],[.38,.38,.36]],['kule','#8a5a35',[0,1.75,-.07],[.42,.33,.38]],['kule','#8a5a35',[.1,1.88,.18],[.27,.13,.18]],
  ['liten',SVART,[-.13,1.6,.34],[.045,.06,.03]],['liten',SVART,[.13,1.6,.34],[.045,.06,.03]],['liten','#d9604f',[0,1.45,.34],[.09,.04,.03]],['syl','#2fb574',[-.4,1.02,0],[.09,.45,.09],[0,0,-.7]],['liten','#ffcfa6',[-.56,.84,0],.1],['syl','#2fb574',[.42,1.22,0],[.09,.45,.09],[0,0,-2.4+Math.PI]],['liten','#ffcfa6',[.6,1.42,0],.1]]);
