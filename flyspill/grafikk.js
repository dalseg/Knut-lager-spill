// Grafikk: scenen tegnes først som farge, normal og dybde. Så males lys, skygger og omriss i et eget steg,
// og til slutt skaleres bildet mykt opp fra et fint pikselrutenett.
import * as THREE from './three.module.min.js';
export {THREE};
THREE.ColorManagement.enabled=false;
export const scene=new THREE.Scene(), luft=new THREE.Scene(); // luft = gjennomsiktige ting som tegnes etter malingen
export const U={tid:{value:0},natt:{value:0}};

const VERT=`
#ifdef HUS
attribute vec4 aV;
varying vec4 vV;
#endif
#ifdef FARGE
attribute vec3 color;
#endif
varying vec3 vW,vN,vC; varying vec2 vU; varying float vId;
uniform vec3 farge; uniform vec2 uvS; uniform vec2 uvO;
void main(){
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
    M=modelMatrix*instanceMatrix;
  #endif
  vC=farge;
  #ifdef USE_INSTANCING_COLOR
    vC*=instanceColor;
  #endif
  #ifdef TINT
    vC=min(color.r,min(color.g,color.b))>.99?vC:color; // bare helt hvite flater får bilens egen farge
  #elif defined(FARGE)
    vC*=color;
  #endif
  vU=uv*uvS+uvO; vec4 w;
  #ifdef BB
    vec3 c0=M[3].xyz; vec3 til=cameraPosition-c0; til.y=0.; til=normalize(til+vec3(.0001,0.,0.));
    vec3 hoy=normalize(cross(vec3(0.,1.,0.),til));
    w=vec4(c0+hoy*position.x*length(M[0].xyz)+vec3(0.,1.,0.)*position.y*length(M[1].xyz),1.); vN=til;
  #else
    w=M*vec4(position,1.); vN=normalize(mat3(M)*(normal/vec3(dot(M[0].xyz,M[0].xyz),dot(M[1].xyz,M[1].xyz),dot(M[2].xyz,M[2].xyz))));
  #endif
  vId=fract(dot(floor(M[3].xyz*3.),vec3(.1731,.3917,.2713))+.37);
  #ifdef HUS
    vV=aV; vId=.02+.96*fract(aV.z*7.31);
  #endif
  #ifdef KART
    vId=0.;
  #endif
  vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FRAG=`
precision highp float; precision highp int;
layout(location=0) out vec4 g0; layout(location=1) out vec4 g1;
varying vec3 vW,vN,vC; varying vec2 vU; varying float vId;
#ifdef HUS
varying vec4 vV;
#endif
#ifdef BILDE
uniform sampler2D map;
#endif
uniform float tid,natt,flagg,skade,lys; uniform float gid;
float ha(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float st(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 c=vC,n=normalize(vN); if(!gl_FrontFacing) n=-n; float fl=flagg, id=gid>=0.?gid:vId;
  #ifdef BILDE
    vec4 t=texture(map,vU); 
    #ifdef BB
    if(t.a<.5) discard;
    #endif
    c*=t.rgb;
  #endif
  #ifdef KART
    { vec2 k=min(vU,1.-vU); float ute=smoothstep(.018,-.004,min(k.x,k.y)+.012*(st(vW.xz*.09)-.5)); c=mix(c,vec3(.45,.66,.36)*(.9+.2*st(vW.xz*.03)),ute); }
    float gr=c.g-max(c.r,c.b), bl=c.b-c.r;
    float f1=st(vW.xz*.55),f2=st(vW.xz*2.1);
    if(bl>.35){ float b=st(vW.xz*vec2(.35,.5)+vec2(tid*.5,tid*.3)); float g=st(vW.xz*1.3-vec2(tid*.7,0.)); c=mix(c,vec3(.62,.84,.93),step(.72,b*.6+g*.4)*.75); c*=.92+.1*b; fl=.5; }
    else if(gr>.03){ c*=.9+.14*floor(f1*3.)/2.+.06*step(.62,f2); c.r+=.03*step(.7,f1); }
    else c*=.96+.06*floor(f1*3.)/2.;
  #endif
  #ifdef LOV
    float grn=c.g-max(c.r,c.b);
    if(grn>.02){ float q=st(vW.xz*1.5+vW.y*1.1),q2=st(vW.zx*3.1+vW.y*2.3+9.); n=normalize(n+(vec3(q,q2,st(vW.xy*1.9))-.5)*1.25); c*=.88+.2*q2; }
  #endif
  #ifdef HUS
    float u=vU.x,v=vU.y,L=vV.x,H=vV.y,s=vV.z,ty=vV.w; float px=max(fwidth(u),fwidth(v));
    if(ty<9.){ // vegg
      float et=ty>.5&&ty<1.5?2.1:2.36, na=floor(max(1.,L/(ty>1.5&&ty<2.5?1.5:1.85))), bw=L/na; vec2 k=vec2(floor(u/bw),floor(v/et)), p=vec2(fract(u/bw),fract(v/et));
      float etg=max(1.,floor((H+.35)/et)); bool vin=k.y<etg&&k.y>=0.&&L>1.3&&ty!=3.; float d=1.-smoothstep(.35,1.1,px);
      vec2 a=vec2(.27,.24),b=vec2(.73,.8); float r=ha(k+s*17.);
      if(ty>1.5&&ty<2.5&&s>.5){ a=vec2(.06,.2); b=vec2(.94,.82); }
      if(ty>3.5){ a=vec2(.36,.1); b=vec2(.64,.95); vin=vin&&k.y<2.; }
      bool butikk=ty<.5&&k.y==0.&&s<.5; if(butikk){ a=vec2(.1,.08); b=vec2(.9,.78); }
      c*=1.-.05*step(.5,fract(v*1.9))*d*step(.5,ty)*step(ty,1.5);
      vec3 vegg=c; if(ty<.5&&v<et) vegg=mix(c,vec3(.72,.68,.62),.45); if(v<.35) vegg=vec3(.5,.48,.46); if(ty<2.5&&v>H-.4) vegg=min(c*1.22,1.); if(ty<.5&&abs(v-et)<.12) vegg=min(c*1.2,1.);
      c=vegg;
      if(skade>0.){ float q=abs(st(vec2(u*.5+s*50.,v*.35))-.5); c=mix(c,vec3(.17,.13,.12),step(q,.022+.02*px)*skade); c*=1.-.3*step(.62,st(vec2(u,v)*.7+s*9.))*skade; }
      if(vin){
        vec2 rm=vec2(.05*1.85/bw,.045); vec2 i1=step(a-rm,p)*step(p,b+rm), i2=step(a,p)*step(p,b); float ramme=i1.x*i1.y,gl=i2.x*i2.y; bool dor=k.y==0.&&(ty<2.5)&&floor(na*.5)==k.x&&!butikk;
        vec3 glass=mix(vec3(.24,.33,.42),vec3(.55,.72,.82),step(.5,fract(p.x*.9+p.y*.7+r*.6))*.75); float paa=lys>.5?1.:lys<-.5?0.:step(r,.42)*natt;
        if(lys<-.5) glass=vec3(.09,.11,.16);
        if(skade>0.&&r<.6) glass=vec3(.1,.1,.13);
        glass=mix(glass,vec3(1.,.82,.42)*(.85+.25*r),paa); if(dor){ glass=vec3(.42,.25,.16); if(p.y<.1) gl=i2.x; }
        float kryss=(ty<1.5&&!butikk)?step(abs(p.x-.5),.025):0.; vec3 w=mix(glass,vec3(.94,.92,.87),max(kryss,1.-gl));
        c=mix(c,w,ramme*d); if(ramme*gl*paa*d>.5&&!dor) fl=.25;
        c=mix(c,mix(c,mix(vegg,glass,.42),1.),1.-d); if(paa>.5&&d<.4&&r<.3*natt) { c=mix(c,vec3(1.,.8,.45),.6); }
      }
    } else { // tak
      float d=1.-smoothstep(.12,.4,px); if(ty<10.5) c*=1.-.13*step(.55,fract(vW.y*2.4))*d; c*=.94+.1*step(.5,st(vW.xz*.8));
      if(skade>0.) c=mix(c,vec3(.2,.15,.13),step(.58,st(vW.xz*.6+s*30.))*skade);
    }
  #endif
  g0=vec4(clamp(c,0.,1.),id); g1=vec4(n*.5+.5,fl);
}`;
const lager={};
export function mat(o={}){ // o: farge, map, bb, kart, lov, hus, vfarge, ulyst, gid, egen
  const nk=o.egen?null:JSON.stringify({...o,map:o.map?.uuid}); if(nk&&lager[nk]) return lager[nk];
  const D={}; if(o.map) D.BILDE=''; if(o.bb) D.BB=''; if(o.kart) D.KART=''; if(o.lov) D.LOV=''; if(o.hus) D.HUS=''; if(o.vfarge) D.FARGE=''; if(o.tint) D.TINT='';
  const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VERT,fragmentShader:FRAG,defines:D,side:o.enkel?THREE.FrontSide:THREE.DoubleSide,uniforms:{farge:{value:new THREE.Color(o.farge??0xffffff)},uvS:{value:o.uvS||new THREE.Vector2(1,1)},uvO:{value:o.uvO||new THREE.Vector2()},map:{value:o.map||null},tid:U.tid,natt:U.natt,flagg:{value:o.lyser?.25:o.ulyst?0:.6},skade:{value:0},lys:{value:0},gid:{value:o.gid??-1}}});
  if(nk) lager[nk]=m; return m; }

// ---------- Tid på døgnet ----------
const TIDER={morgen:{sol:[.8,.42,.35],lys:'#ffe0b8',skygge:'#7d86b8',himmel:['#7fb6e0','#ffd9b8'],taake:'#f3d8c4',natt:0,k:.95},dag:{sol:[-.5,.85,.45],lys:'#fff6e2',skygge:'#8391bd',himmel:['#5fa8de','#c4e6f5'],taake:'#c0def0',natt:0,k:1},kveld:{sol:[-.85,.32,.1],lys:'#ffc58a',skygge:'#6f6aa3',himmel:['#5a6fb0','#ffb27a'],taake:'#eebc9c',natt:.45,k:.9},natt:{sol:[.4,.7,-.45],lys:'#9fb4ea',skygge:'#3f4a80',himmel:['#141c40','#37477c'],taake:'#35446f',natt:1,k:.72}};
export const TIDNAVN={morgen:'Morgen',dag:'Dag',kveld:'Kveld',natt:'Natt'};
let T=TIDER.dag; const sol=new THREE.Vector3();
export function settTid(k){ T=TIDER[k]||TIDER.dag; sol.set(...T.sol).normalize(); U.natt.value=T.natt; for(const[n,v] of [['lysF',T.lys],['skF',T.skygge],['h0',T.himmel[0]],['h1',T.himmel[1]],['taake',T.taake]]) mal.uniforms[n].value.set(v); mal.uniforms.solR.value.copy(sol); mal.uniforms.natt.value=T.natt; skyFarge.set(T.natt>.9?0x5a6796:T.natt>.2?0xf6c9b4:0xffffff); }
export const skyFarge=new THREE.Color(0xffffff);

// ---------- Tegneflater ----------
export const R=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'}); R.outputColorSpace=THREE.LinearSRGBColorSpace; R.autoClear=false; R.info.autoReset=false;
export const kam=new THREE.PerspectiveCamera(62,1,.8,1500); kam.rotation.order='YXZ'; kam.layers.enable(1);
const FS=`varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const fsG=new THREE.PlaneGeometry(2,2), fsK=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const fs=(frag,un,ekstra={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:FS,fragmentShader:'precision highp float; precision highp sampler2D;\nout vec4 ut; varying vec2 vU;\n'+frag,uniforms:un,depthTest:false,depthWrite:false,...ekstra});
const V2=()=>({value:new THREE.Vector2()}), N=()=>({value:null}), C3=()=>({value:new THREE.Color()});
const mal=fs(`
uniform sampler2D g0,g1,dyb,skM; uniform mat4 invPV,solPV; uniform vec3 kamP,solR,lysF,skF,h0,h1,taake; uniform vec2 px,nf; uniform float steg,natt,skPaa,aoPaa,strek,tid;
float lin(float d){ return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); }
vec3 verden(vec2 uv,float d){ vec4 p=invPV*vec4(vec3(uv,d)*2.-1.,1.); return p.xyz/p.w; }
float ha(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float bayer(vec2 p){ ivec2 i=ivec2(p)&3; int a=i.x^i.y; int v=((a&1)<<3)|((i.y&1)<<2)|((a&2))|((i.y&2)>>1); return (float(v)+.5)/16.-.5; }
void main(){
  float d=texture(dyb,vU).r; vec3 W=verden(vU,d); vec3 st=normalize(verden(vU,1.)-kamP); gl_FragDepth=d;
  float hh=clamp(st.y*1.9+.08,0.,1.); vec3 him=mix(h1,h0,floor(hh*14.+bayer(gl_FragCoord.xy/steg))/14.);
  float sd=dot(st,solR); him=mix(him,vec3(1.,.96,.82),smoothstep(.9975,.9982,sd)*(natt>.9?.9:.85)); him+=vec3(.12,.08,.03)*pow(max(sd,0.),12.);
  if(natt>.9&&st.y>.02){ vec2 q=floor(st.xz/(st.y+.35)*150.); if(ha(q)>.9965) him=vec3(.85,.88,1.); }
  if(d>=.99999){ ut=vec4(him,1.); return; }
  vec4 a=texture(g0,vU),b=texture(g1,vU); vec3 n=normalize(b.xyz*2.-1.); float ld=lin(d); vec3 c=a.rgb;
  // omriss
  float o=0.,kn=0.; vec2 e=px*strek; vec2 ret[4]=vec2[4](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1));
  for(int i=0;i<4;i++){ vec2 q=vU+ret[i]*e; float dd=lin(texture(dyb,q).r); vec4 aa=texture(g0,q); if(abs(aa.a-a.a)>.003&&dd>ld+.25+ld*.004) o=1.; else if(dd>ld*1.06+5.) o=1.; if(abs(aa.a-a.a)<.003&&dot(texture(g1,q).xyz*2.-1.,n)<.55&&b.a>.55) kn=1.; }
  float t=1.-exp(-pow(max(0.,ld-90.)/520.,1.6)*2.2);
  if(b.a<.12){ c*=mix(vec3(1.),skF*1.25,natt*.45); }
  else if(b.a>.4){
    float nl=dot(n,solR), sk=1.;
    if(skPaa>.5){ vec4 sp=solPV*vec4(W+n*.45,1.); vec3 s=sp.xyz*.5+.5; if(all(greaterThan(s.xy,vec2(.01)))&&all(lessThan(s.xy,vec2(.99)))&&s.z<1.){ sk=0.; float r=1./1536.; for(int i=0;i<4;i++) sk+=step(s.z-.0012,texture(skM,s.xy+ret[i]*r).r)*.25; vec2 kant=min(s.xy,1.-s.xy); sk=mix(1.,sk,smoothstep(.01,.08,min(kant.x,kant.y))); } }
    float ao=1.; if(aoPaa>.5){ float s=0.; float rot=ha(floor(gl_FragCoord.xy/steg))*6.28; for(int i=0;i<8;i++){ float f=(float(i)+.5)/8.; float v=rot+float(i)*2.4; vec2 q=vU+vec2(cos(v),sin(v)*px.y/px.x)*f*min(.05,3.2/ld); float dd=texture(dyb,q).r; vec3 D=verden(q,dd)-W; float l=length(D); s+=max(0.,dot(D/max(l,.01),n)-.12)*smoothstep(6.5,1.,l); } ao=clamp(1.-s/8.*1.9,.35,1.); }
    float l=smoothstep(-.05,.75,nl)*sk; float v=(.3+.24*max(n.y,0.)+.62*l)*mix(1.,ao,.85);
    v=floor(v*6.+.5+bayer(gl_FragCoord.xy/steg)*.55)/6.; // få faste toner per materiale
    vec3 mk=c*skF*(.75+.25*c), ls=min(c*lysF*1.13+.02,1.); c=mix(mk,ls,clamp((v-.2)/.8,0.,1.1));
    if(natt>.3&&n.y>.6) c+=vec3(.10,.065,.02)*natt*exp(-ld*.004);
  }
  c=mix(c,c*vec3(.36,.33,.42),o*(1.-t*.9)*(b.a<.12?.35:.9)); c*=1.-.2*kn*(1.-o)*(1.-t);
  c=mix(c,mix(taake,him,.35),t); ut=vec4(c,1.);
}`,{g0:N(),g1:N(),dyb:N(),skM:N(),invPV:{value:new THREE.Matrix4()},solPV:{value:new THREE.Matrix4()},kamP:{value:new THREE.Vector3()},solR:{value:new THREE.Vector3()},lysF:C3(),skF:C3(),h0:C3(),h1:C3(),taake:C3(),px:V2(),nf:V2(),steg:{value:1},natt:{value:0},skPaa:{value:1},aoPaa:{value:1},strek:{value:1},tid:U.tid},{depthTest:true,depthWrite:true,depthFunc:THREE.AlwaysDepth});
const ned=fs(`uniform sampler2D t; void main(){ ut=texture(t,vU); }`,{t:N()});
const opp=fs(`uniform sampler2D t; uniform vec2 s; uniform float k; void main(){ vec2 p=vU*s; vec2 f=fract(p-.5),i=floor(p-.5)+.5; f=clamp((f-.5)*k+.5,0.,1.); vec3 c=texture(t,(i+f)/s).rgb; ut=vec4(c,1.); }`,{t:N(),s:V2(),k:{value:1}});
const skyggeMat=new THREE.ShaderMaterial({vertexShader:`void main(){ mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=modelMatrix*instanceMatrix;
#endif
gl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.); }`,fragmentShader:'void main(){ gl_FragColor=vec4(1.); }',side:THREE.DoubleSide});
const kvad=new THREE.Mesh(fsG,ned); kvad.frustumCulled=false; const kvS=new THREE.Scene(); kvS.add(kvad);
const SK=1536, skRT=new THREE.WebGLRenderTarget(SK,SK,{depthTexture:new THREE.DepthTexture(SK,SK,THREE.UnsignedIntType),minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
const solK=new THREE.OrthographicCamera(-190,190,190,-190,1,900);
let G=null,C=null,Dn=null,ss=2,gw=1,gh=1;
export let detalj='auto', nivaa=2; // 2 = høy, 1 = middels, 0 = lav
const nyRT=(w,h,o)=>new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,...o});
export function str(){
  const w=innerWidth,h=innerHeight,m=Math.min(w,h),p=nivaa===0?m/330:Math.min(1.7,Math.max(.9,m/420)); gw=Math.round(w/p); gh=Math.round(h/p); ss=nivaa===2?2:1; const dpr=Math.min(devicePixelRatio||1,nivaa?2:1.25);
  R.setPixelRatio(dpr); R.setSize(w,h); for(const t of [G,C,Dn]) t?.dispose(); G?.depthTexture?.dispose(); C?.depthTexture?.dispose();
  const a=gw*ss,b=gh*ss; G=nyRT(a,b,{count:2,depthTexture:new THREE.DepthTexture(a,b,THREE.UnsignedIntType)}); C=nyRT(a,b,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthTexture:new THREE.DepthTexture(a,b,THREE.UnsignedIntType)}); Dn=nyRT(gw,gh,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});
  const u=mal.uniforms; u.g0.value=G.textures[0]; u.g1.value=G.textures[1]; u.dyb.value=G.depthTexture; u.skM.value=skRT.depthTexture; u.px.value.set(1/a,1/b); u.steg.value=ss; u.strek.value=ss===2?1.5:1; u.skPaa.value=nivaa>0?1:0; u.aoPaa.value=nivaa>0?1:0; ned.uniforms.t.value=C.texture; opp.uniforms.t.value=Dn.texture; opp.uniforms.s.value.set(gw,gh); opp.uniforms.k.value=Math.max(1,p*dpr*.75);
  kam.aspect=w/h; kam.fov=kam.aspect<1?76:60; kam.updateProjectionMatrix(); }
export function settDetalj(k){ detalj=k; nivaa=k==='lav'?0:k==='middels'?1:k==='hoy'?2:(matchMedia('(pointer:coarse)').matches?1:2); str(); }
addEventListener('resize',str);
let tregT=0,maalt=0; export function maalFart(dt){ if(detalj!=='auto') return; maalt+=1; if(maalt<40) return; tregT=tregT*.97+dt*.03; if(tregT>.036&&nivaa>0){ nivaa--; maalt=0; tregT=.02; str(); } }
const kopi=(m,mal_)=>{ kvad.material=m; R.setRenderTarget(mal_); R.render(kvS,fsK); };
const PVm=new THREE.Matrix4();
export function tegn(fokus){
  R.info.reset(); kam.updateMatrixWorld();
  if(nivaa>0){ const t=380/SK,f=fokus.clone(); solK.up.set(0,1,0); solK.position.copy(sol); solK.lookAt(0,0,0); solK.updateMatrixWorld(); f.applyMatrix4(solK.matrixWorldInverse.copy(solK.matrixWorld).invert()); f.x=Math.round(f.x/t)*t; f.y=Math.round(f.y/t)*t; f.applyMatrix4(solK.matrixWorld); solK.position.copy(f).addScaledVector(sol,420); solK.updateMatrixWorld(); solK.updateProjectionMatrix();
    scene.overrideMaterial=skyggeMat; R.setRenderTarget(skRT); R.clear(); R.render(scene,solK); scene.overrideMaterial=null; mal.uniforms.solPV.value.multiplyMatrices(solK.projectionMatrix,solK.matrixWorldInverse); }
  R.setRenderTarget(G); R.setClearColor(0x000000,0); R.clear(); R.render(scene,kam);
  mal.uniforms.invPV.value.copy(PVm.multiplyMatrices(kam.projectionMatrix,kam.matrixWorldInverse)).invert(); mal.uniforms.kamP.value.copy(kam.position); mal.uniforms.nf.value.set(kam.near,kam.far);
  kopi(mal,C); R.setRenderTarget(C); R.render(luft,kam); kopi(ned,Dn); kopi(opp,null);
}
settTid('dag'); settDetalj('auto');
document.getElementById('spill').prepend(R.domElement);
