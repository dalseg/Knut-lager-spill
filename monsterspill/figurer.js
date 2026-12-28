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
// Vingen er helt flat: en stor del oppe og en mindre nede. Den gule er litt større og tynnere, så den blir en kant.
const flate=(tykk,...deler)=>{ const l=deler.map(([a,...k])=>{ const f=new THREE.Shape(); f.moveTo(...a); for(const p of k) f.bezierCurveTo(...p); return f; }); return new THREE.ExtrudeGeometry(l,{depth:tykk,bevelEnabled:false,curveSegments:9}).translate(0,0,-tykk/2); };
const vinge=flate(.09,[[0,0],[.1,.75,.75,1.3,1.6,1.22],[1.72,.8,1.62,.3,1.3,.04],[.9,-.1,.4,-.1,0,0]],[[0,.06],[.4,.02,.9,.02,1.22,-.06],[1.36,-.5,1.05,-.92,.74,-.9],[.4,-.88,.08,-.5,0,.06]]),
  kant=flate(.06,[[-.03,.0],[.02,.92,.75,1.5,1.74,1.37],[1.9,.85,1.78,.25,1.36,.0],[.9,-.08,.4,-.08,-.03,0]],[[0,.06],[.4,.04,.95,.06,1.33,-.02],[1.5,-.52,1.15,-.98,.8,-.93],[.4,-.86,.08,-.5,0,.06]]);
const plate=new THREE.CylinderGeometry(.82,1.08,1,6);
const G={kule,liten,syl,kon,ring,vinge,kant,plate}, tmp=new THREE.Object3D();
// deler: [form, farge, [x,y,z], [sx,sy,sz] eller tall, [rx,ry,rz]]
export function form(deler){
  const p=[],n=[],c=[],ix=[]; let start=0;
  for(const [f,farge,pos,str,rot] of deler){
    const g=G[f].clone(), k=new THREE.Color(farge);
    tmp.position.set(...pos); tmp.rotation.set(...(rot||[0,0,0])); typeof str==='number'?tmp.scale.setScalar(str):tmp.scale.set(...str);
    tmp.updateMatrix(); g.applyMatrix4(tmp.matrix);
    const a=g.attributes; p.push(...a.position.array); n.push(...a.normal.array);
    for(let i=0;i<a.position.count;i++) c.push(k.r,k.g,k.b);
    if(g.index) for(const i of g.index.array) ix.push(i+start); else for(let i=0;i<a.position.count;i++) ix.push(i+start);
    start+=a.position.count;
  }
  const u=new THREE.BufferGeometry();
  u.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); u.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  u.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); u.setIndex(ix); return u;
}
const HUD='#7fd12e', LYS='#c6f07a', MORK='#4c9a1f', STEIN='#ffd02e', STEIN2='#f2b01e', NEGL='#fff1cf', LILLA='#b04dff', HVIT='#ffffff', SVART='#2a1638', SHORTS='#3f6bff', SHORTS2='#ffd34d';
// Flate, gule steiner som sitter fast i huden. midt og r er kroppsdelen de sitter på, retn peker ut dit steinen skal.
const steiner=(midt,r,liste)=>liste.map(([x,y,z,st],i)=>{ const L=Math.hypot(x,y,z), p=[x/L*r[0],y/L*r[1],z/L*r[2]], n=new THREE.Vector3(p[0]/r[0]**2,p[1]/r[1]**2,p[2]/r[2]**2).normalize(), e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),n)); return ['plate',i%2?STEIN2:STEIN,[midt[0]+p[0],midt[1]+p[1],midt[2]+p[2]],[st,.09,st*.88],[e.x,e.y,e.z]]; });
const lager={}, hent=(navn,lag)=>lager[navn]||(lager[navn]=form(lag()));

const oye=(x,y,z,r,rod)=>[['liten',HVIT,[x,y,z],r],['liten',rod?'#ff2d4a':SVART,[x*1.02,y,z+r*.62],r*.55],['liten',rod?'#ffe0a0':HVIT,[x+r*.2,y+r*.3,z+r*1.02],r*.2]];
const gapet=(y,z,b)=>[['kule',SVART,[0,y,z],[b,b*.55,.12]],['kule','#ff5a7a',[0,y-b*.22,z+.05],[b*.55,b*.25,.1]],
  ...[-.6,-.2,.2,.6].map(x=>['kon',NEGL,[x*b,y+b*.36,z+.09],[b*.17,b*.42,b*.12],[Math.PI,0,0]]),...[-.4,.4].map(x=>['kon',NEGL,[x*b,y-b*.36,z+.09],[b*.15,b*.38,b*.12]])];
function fotDeler(klor,legg){
  const d=[['kule',HUD,[0,.24,-.26],[.29,.26,.33]],['kule',HUD,[0,.23,.1],[.34,.21,.46]],['kule',LYS,[0,.1,0],[.31,.1,.5]],['syl',HUD,[0,.62,-.27],[.2,.6,.2]],...steiner([0,.23,.1],[.34,.21,.46],[[-.35,.8,.1,.12],[.4,.8,.35,.11],[.05,.9,.75,.1]]),...steiner([0,.6,-.27],[.2,.42,.2],[[1,.1,.25,.12],[-1,-.4,.3,.11],[.2,.9,-1,.12],[-.2,-1.5,-1,.1]])];
  if(!legg) d.push(['ring',LILLA,[0,.9,-.27],[.2,.2,.24],[Math.PI/2,0,0]],['kule','#f3c4ff',[0,.92,-.27],[.18,.09,.18]]);
  [[.25,.16],[.07,.125],[-.07,.115],[-.2,.105],[-.31,.09]].forEach(([x,r],i)=>{
    const z=.55-i*.035; d.push(['kule',HUD,[x,r*.95,z],[r,r,r*1.2]]);
    d.push(klor?['kon',NEGL,[x,r*1.1,z+r*2],[r*.55,r*3.2,r*.55],[Math.PI/2+.15,0,0]]:['liten',NEGL,[x,r*1.6,z+r*.6],[r*.62,r*.4,r*.62]]);
  });
  return d;
}
const armDeler=klor=>{
  const d=[['kule',HUD,[0,-.05,0],.24],...steiner([0,-.05,0],[.24,.24,.24],[[.6,.8,0,.13],[.2,.5,-.8,.11]]),...steiner([0,-.62,.02],[.19,.19,.19],[[.5,.1,-.8,.1]]),...steiner([0,-.9,.46],[.24,.17,.24],[[0,1,.1,.11]]),['syl',HUD,[0,-.32,0],[.15,.6,.15]],['kule',HUD,[0,-.62,.02],.19],['syl',HUD,[0,-.75,.2],[.14,.5,.14],[1.1,0,0]],['kule',LYS,[0,-.9,.46],[.24,.17,.24]]];
  for(const x of [-.17,0,.17]) d.push(klor?['kon',NEGL,[x*1.25,-.95,.95],[.075,.78,.075],[Math.PI/2+.25,0,-x]]:['kule',HUD,[x,-.92,.7],[.08,.08,.19]]);
  d.push(klor?['kon',NEGL,[.3,-.88,.62],[.07,.45,.07],[Math.PI/2,0,-.8]]:['kule',HUD,[.25,-.88,.5],[.15,.08,.09]]);
  return d;
};
const HODEFARGER=[[HUD,LYS],['#9b5cff','#cfa8ff'],['#22b8c4','#9ceaf0'],['#ffc22e','#ffe69a'],['#ff5fa2','#ffb4d3']];
const hodeDeler=(v,laser)=>{ const [a,b]=HODEFARGER[v]; return [['kule',a,[0,0,0],[.54,.5,.5]],['kule',b,[0,-.17,.18],[.42,.27,.38]],...gapet(-.17,.47,.3),
  ...oye(-.2,.17,.4,.16,laser),...oye(.2,.17,.4,.16,laser),['kon',a,[-.5,.12,0],[.13,.4,.07],[0,0,1.25]],['kon',a,[.5,.12,0],[.13,.4,.07],[0,0,-1.25]],
  ...(v?[]:steiner([0,0,0],[.54,.5,.5],[[-.45,.75,.1,.13],[.4,.8,-.1,.14],[0,.6,-.8,.15],[.7,.3,-.5,.12],[-.7,.3,-.5,.12]])),...[-.12,0,.12].map(x=>['kon',LILLA,[x,.55,-.05],[.07,.3,.07],[0,0,-x*3]])]; };
const hornDeler=ild=>{ const d=[]; for(let i=0;i<7;i++){ const a=i*.24,r=.15*(1-i*.125); for(const s of [-1,1]) d.push(['liten',ild?(i%2?'#ff7a1f':'#ffd34d'):(i%2?'#e2c48a':NEGL),[s*(.02+Math.sin(a)*.42),.02+i*.12,.04+Math.sin(a*1.4)*.12],[r,r*.95,r]]); } return d; };
const vingeDeler=()=>[['kant',STEIN,[0,0,0],1],['vinge','#3fae2a',[0,0,0],1],['syl','#2c7f22',[.62,.5,0],[.035,1.45,.075],[0,0,-.9]],['syl','#2c7f22',[.45,-.33,0],[.03,.85,.07],[0,0,.75]],
  ...[[.55,-.8,.1],[.92,-.78,.32]].flatMap(([x,y,v])=>[['syl','#3fae2a',[x+Math.sin(v)*.32,y-Math.cos(v)*.32,0],[.05,.68,.05],[0,0,v]],['kule','#8df03c',[x+Math.sin(v)*.7,y-Math.cos(v)*.7,0],.13]])];

export const KREFTER={
  laser:{navn:'Laserøyne',kort:'Skyter de nærmeste',par:'vinger'}, vinger:{navn:'Vinger',kort:'Flyr og skyter kuler',par:'laser'},
  ild:{navn:'Ild',kort:'Spyr flammer',par:'horn'}, horn:{navn:'Horn',kort:'Stanger fremover',par:'ild'},
  klor:{navn:'Klør',kort:'Klorer rundt seg',par:'hoder'}, hoder:{navn:'Ekstra hoder',kort:'Biter av seg selv',par:'klor'}};
export const SUPER={laser:{navn:'Superlaser',par:['laser','vinger']},ild:{navn:'Flammehorn',par:['ild','horn']},klor:{navn:'Klohoder',par:['klor','hoder']}};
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
    if(n===2) pa(hent('rumpe',()=>[['kule',HUD,[.3,1.12,-.16],[.42,.42,.45]],['kule',HUD,[-.3,1.12,-.16],[.42,.42,.45]],['kule',HUD,[0,1.15,.08],[.5,.3,.3]],...steiner([.3,1.12,-.16],[.42,.42,.45],[[.6,.7,-.4,.15],[.1,.6,-.9,.12],[.9,-.1,.1,.12]]),...steiner([-.3,1.12,-.16],[.42,.42,.45],[[-.6,.7,-.4,.15],[-.1,.1,-1,.13],[-.9,.1,.2,.12]])]),0,0,0), topp=[0,1.46,0], front=[0,1.12,.36], rygg=[0,1.4,-.3];
    if(n>=3){ pa(hent('hofte',()=>[['kule',SHORTS,[.31,1.06,-.2],[.43,.4,.47]],['kule',SHORTS,[-.31,1.06,-.2],[.43,.4,.47]],['kule',SHORTS,[0,1.24,0],[.7,.36,.52]],['syl',SHORTS2,[0,1.42,0],[.66,.13,.5]],['kule',HUD,[0,1.48,0],[.62,.16,.46]],
      ...[[-.42,1.1,.33],[.3,1.12,.42],[.02,1.2,.5],[.55,1.2,.12],[-.4,1.2,-.55],[.35,1.05,-.62]].map(p=>['liten',SHORTS2,p,.075])]),0,0,0); topp=[0,1.6,0]; front=[0,1.3,.5]; rygg=[0,1.5,-.35]; }
    if(n>=4){ this.mage=pa(hent('mage',()=>[['kule',HUD,[0,0,0],[.8,.76,.74]],['kule',LYS,[0,-.06,.2],[.62,.6,.6]],['liten',MORK,[0,-.3,.75],[.07,.09,.05]],...steiner([0,0,0],[.8,.76,.74],[[.62,.75,.25,.2],[-.6,.75,.3,.18],[0,.7,-.6,.21],[.55,.35,-.75,.18],[-.55,.3,-.75,.2],[0,-.1,-1,.19],[.95,.1,0,.16],[-.95,.05,.05,.17],[.45,-.35,-.8,.15],[-.5,-.4,-.75,.14]])]),0,2.05,.06); topp=[0,2.75,.02]; front=[0,2.05,.76]; rygg=[0,2.3,-.55]; }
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
    if(k.vinger>0) for(const s of [-1,1]){ const h=new THREE.Group(); h.position.set(rygg[0]+s*(n>=4?.35:.1),rygg[1],rygg[2]); const st=.95+k.vinger*.13+n*.045+(sup.laser?.25:0); const m=del(hent('vinge',vingeDeler)); m.scale.set(s*st,st,st); h.add(m); K.add(h); this.vinger.push({h,s}); }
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
  animer(t,dt,{luft=0,bakke=true,gaar=0,klask=0,snurr=false,rumpe=0,spark=0,fly=false}={}){
    const K=this.kropp, sq=bakke?1-.24*Math.sin(Math.min(1,luft)*Math.PI):1+.13*Math.sin(luft*Math.PI);
    K.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq)); K.rotation.x=rumpe?-.9*Math.sin(rumpe*Math.PI):fly?.22:bakke?0:.12*Math.cos(luft*Math.PI); K.rotation.x-=Math.sin(spark*Math.PI)*.28;
    const sp=bakke?0:Math.sin(luft*Math.PI);
    this.fotter.forEach((f,i)=>{ const s=(i^gaar)&1?1:-1; f.rotation.x=this.fotter.length>1?-sp*.35*s-.12*sp:-sp*.3+Math.sin(t*9)*.03; f.position.z=(this.n===0?.05:0)+(this.fotter.length>1?sp*.28*s:0); f.position.y=this.fotter.length>1?sp*.16*(s+1):0; if(fly){ f.rotation.x=.35+Math.sin(t*5+i)*.12; f.position.z=-.08; f.position.y=0; }
      if(spark&&(i===(gaar&1)||this.fotter.length<2)){ const q=Math.sin(spark*Math.PI); f.rotation.x-=q*1.15; f.position.z+=q*.75; f.position.y+=q*.5; } });
    this.armer.forEach(({h,s},i)=>{ const nede=i<2?0:.35; h.rotation.x=-.55-nede-Math.sin(klask*Math.PI)*1.5+Math.sin(t*6+i*2)*.1; h.rotation.z=s*(.5+nede+Math.sin(klask*Math.PI)*.5+(snurr?.9:0)); });
    const f=Math.sin(t*(snurr?26:fly?11:9))*.5; this.vinger.forEach(({h,s})=>{ h.rotation.x=-.62; h.rotation.z=s*(.1+f*.55); h.rotation.y=s*(.2-f*.5); });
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
// Folk: stort hode og tydelig hatt, for man ser dem ovenfra. Hendene holder noe foran kroppen.
const BRUN='#7a4a2a', TRE='#a86f3e', JERN='#8f9bb3', GULL='#ffd34d';
function folk({hud='#ffcfa6',troye,bukse,sko='#3b2a30',har=BRUN,s=1,armer=true}){
  return [['syl',bukse,[-.13,.2,0],[.1,.34,.1]],['syl',bukse,[.13,.2,0],[.1,.34,.1]],['liten',sko,[-.13,.06,.05],[.12,.08,.18]],['liten',sko,[.13,.06,.05],[.12,.08,.18]],
    ['kule',troye,[0,.55,0],[.28*s,.29,.23*s]],['kule',hud,[0,1,0],[.3,.29,.28]],['kule',har,[0,1.06,-.07],[.315,.27,.27]],
    ['liten',SVART,[-.11,1,.265],[.042,.06,.03]],['liten',SVART,[.11,1,.265],[.042,.06,.03]],['liten',SVART,[0,.87,.25],[.075,.05,.03]],['liten',hud,[0,.95,.29],[.045,.04,.04]],
    ...(armer?[-1,1].flatMap(x=>[['syl',troye,[x*.29,.6,.12],[.075,.32,.075],[1.1,0,0]],['liten',hud,[x*.27,.55,.3],.095]]):[])];
}
const hest=[['kule','#9c5f38',[0,.62,-.05],[.3,.32,.62]],['syl','#9c5f38',[0,.92,.5],[.15,.55,.17],[.6,0,0]],['kule','#9c5f38',[0,1.16,.76],[.16,.17,.3]],['kule','#e9c8a0',[0,1.1,.98],[.12,.11,.12]],['liten',SVART,[-.13,1.22,.82],.045],['liten',SVART,[.13,1.22,.82],.045],['kule','#4a2c1d',[0,1.12,.42],[.06,.3,.13],[.6,0,0]],['kule','#4a2c1d',[0,.6,-.72],[.08,.28,.1],[-.5,0,0]],
  ...[[-.17,.35],[.17,.35],[-.17,-.4],[.17,-.4]].flatMap(([x,z])=>[['syl','#9c5f38',[x,.24,z],[.075,.45,.075]],['liten','#3b2a30',[x,.06,z],[.1,.08,.12]]])];
const flytt=(d,y,z=0)=>d.map(([f,c,p,...r])=>[f,c,[p[0],p[1]+y,p[2]+z],...r]);
const hjul=(x,y,z,r,b=.12,f='#2f2a3a',n=JERN)=>[['syl',f,[x,y,z],[r,b,r],[0,0,Math.PI/2]],['syl',n,[x*1.02,y,z],[r*.45,b*1.25,r*.45],[0,0,Math.PI/2]]];
const gevaer=(f=TRE)=>[['syl',f,[.12,.62,.42],[.05,.5,.06],[Math.PI/2,0,0]],['syl',JERN,[.12,.65,.82],[.032,.55,.032],[Math.PI/2,0,0]]];
const RODT='#d8374a', BLATT='#2f55c8', GRONT='#6d8a3c', MGRONT='#4d662c';
export const FIENDER={
  // Bønder
  bonde:form([...folk({troye:'#e8574a',bukse:'#3f6fb5',har:'#d99a3d'}),['kule','#3f6fb5',[0,.48,.06],[.25,.2,.2]],['syl','#f0c75a',[0,1.2,0],[.5,.05,.5]],['kule','#f0c75a',[0,1.24,0],[.27,.22,.27]],['syl','#c0543f',[0,1.24,0],[.28,.06,.28]],
    ['syl',TRE,[.28,.6,.35],[.035,1.1,.035],[Math.PI/2,0,0]],['syl',JERN,[.28,.6,.9],[.03,.32,.03],[0,0,Math.PI/2]],...[-.14,0,.14].map(x=>['kon',JERN,[.28+x,.6,1.06],[.035,.34,.035],[Math.PI/2,0,0]])]),
  kone:form([...folk({hud:'#e8a878',troye:'#8f5fd0',bukse:'#8f5fd0',har:'#4a2c1d',s:.92}),['kon','#8f5fd0',[0,.36,0],[.38,.6,.36]],['kule',HVIT,[0,.42,.17],[.2,.24,.15]],['kule','#ff8fb0',[0,1.12,-.06],[.345,.27,.32]],['liten','#ff8fb0',[0,.95,-.36],[.14,.09,.08]],
    ['syl',TRE,[.3,.62,.42],[.04,.3,.04],[Math.PI/2,0,0]],['syl','#3a3a4c',[.3,.62,.74],[.24,.07,.24]],['syl','#5a5a70',[.3,.66,.74],[.18,.03,.18]]]),
  // 1800-tallet
  musket:form([...folk({troye:BLATT,bukse:'#f3ead8',har:'#e0b25a'}),['syl','#f3ead8',[.02,.62,.2],[.045,.42,.04],[0,0,.7]],['syl','#f3ead8',[-.02,.62,.2],[.045,.42,.04],[0,0,-.7]],['liten',GULL,[-.27,.78,0],[.13,.06,.13]],['liten',GULL,[.27,.78,0],[.13,.06,.13]],
    ['syl','#2a2440',[0,1.4,0],[.24,.46,.24]],['syl',GULL,[0,1.22,.02],[.26,.06,.26]],['liten',GULL,[0,1.42,.23],[.09,.11,.04]],['kule',RODT,[0,1.75,0],[.09,.18,.09]],...gevaer(),['kon',JERN,[.12,.65,1.2],[.03,.3,.03],[Math.PI/2,0,0]]]),
  rytter:form([...hest,['kule',RODT,[0,.86,-.08],[.32,.12,.3]],...flytt(folk({hud:'#d99a6c',troye:RODT,bukse:'#f3ead8'}).filter(d=>d[2][1]>.3),.55,-.1),['syl','#2a2440',[0,1.82,-.1],[.42,.1,.2]],['kule','#2a2440',[0,1.86,-.1],[.27,.2,.24]],['kule',GULL,[0,1.9,.1],[.06,.09,.04]],
    ['syl',GULL,[.34,1.12,.24],[.09,.04,.09],[Math.PI/2,0,0]],['kon','#e6edf7',[.34,1.2,.7],[.05,.9,.025],[Math.PI/2-.12,0,0]]]),
  // Moderne
  soldat:form([...folk({hud:'#c98a5e',troye:GRONT,bukse:MGRONT,har:'#3b2a30'}),['kule',MGRONT,[0,.58,.04],[.27,.21,.23]],['kule','#5f7a35',[0,1.14,-.01],[.36,.27,.36]],['syl','#5f7a35',[0,1.1,.02],[.385,.05,.4]],['liten',MGRONT,[-.16,1.33,.08],[.12,.05,.1]],['liten',MGRONT,[.14,1.3,-.14],[.12,.06,.1]],['kule',MGRONT,[0,.6,-.27],[.22,.24,.14]],...gevaer('#30343f')]),
  skjold:form([...folk({troye:'#39435e',bukse:'#2b3348',har:'#3b2a30',s:1.2}),['kule','#39435e',[0,1.1,-.02],[.37,.34,.36]],['kule','#9fd8ff',[0,1.02,.2],[.26,.15,.17]],['kule','#5fa8e0',[0,.6,.5],[.46,.58,.09]],['kule','#c4ecff',[0,.72,.55],[.32,.2,.07]],['syl',HVIT,[0,.38,.575],[.24,.07,.03]]]),
  // Sjefene: én for hver tid
  traktor:form([['kule',RODT,[0,.72,.5],[.4,.36,.65]],['kule','#b02638',[0,.62,-.4],[.5,.32,.45]],['liten','#fff2a0',[-.2,.76,1.06],.11],['liten','#fff2a0',[.2,.76,1.06],.11],['syl','#3a3a4c',[.22,1.25,.55],[.05,.55,.05]],...hjul(-.58,.55,-.4,.55,.28),...hjul(.58,.55,-.4,.55,.28),...hjul(-.45,.3,.75,.3,.2),...hjul(.45,.3,.75,.3,.2),
    ...flytt(folk({troye:'#e8a03a',bukse:'#3f6fb5',har:'#e6e6e6'}).filter(d=>d[2][1]>.3),.5,-.4),['syl','#f0c75a',[0,1.7,-.4],[.5,.05,.5]],['kule','#f0c75a',[0,1.74,-.4],[.27,.22,.27]]]),
  kanon:form([['syl','#4a4a5e',[0,.78,.35],[.27,1.5,.27],[Math.PI/2-.12,0,0]],['ring','#6a6a82',[0,.87,1.08],[.27,.27,.3]],['kule','#4a4a5e',[0,.69,-.4],.3],['kule',TRE,[0,.5,-.3],[.24,.16,.75]],...hjul(-.45,.52,.15,.52,.16,TRE,GULL),...hjul(.45,.52,.15,.52,.16,TRE,GULL),
    ...flytt(folk({troye:BLATT,bukse:'#f3ead8'}),0,-1),['syl','#2a2440',[0,1.4,-1],[.24,.46,.24]],['kule',RODT,[0,1.75,-1],[.09,.18,.09]]]),
  tanks:form([['kule','#5f7a35',[0,.55,0],[.72,.38,1]],['kule',MGRONT,[0,.42,0],[.8,.22,.95]],...[-1,1].flatMap(x=>[['kule','#2f2a3a',[x*.72,.36,0],[.23,.35,1.08]],...[-.6,-.2,.2,.6].map(z=>['syl',JERN,[x*.88,.33,z],[.15,.16,.15],[0,0,Math.PI/2]])]),['kule','#76934a',[0,.95,-.1],[.5,.32,.52]],['syl','#4d662c',[0,1,.75],[.11,1.1,.11],[Math.PI/2,0,0]],['syl','#30343f',[0,1,1.3],[.15,.2,.15],[Math.PI/2,0,0]],
    ...flytt(folk({troye:GRONT,bukse:GRONT}).filter(d=>d[2][1]>.8),.3,-.2),['kule','#3a3a4c',[0,1.42,-.24],[.34,.24,.33]],['kule',GULL,[.2,1.03,.36],[.1,.1,.04]]])};
export const KULE=form([['liten','#3a3a4c',[0,0,0],1],['liten','#ffb03a',[0,.1,-.5],[.7,.7,.8]]]);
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
