// Verden: ekte Oslo fra kartdata (St. Hanshaugen og Bislett), pluss figurer, trikk, biler og fly
import {THREE,scene,luft,mat,U,skyFarge} from './grafikk.js';
export {THREE,scene,luft};
const B=window.BILDER, F=window.FORH, K0=window.OSLO, [X0,Z0,X1,Z1]=K0.omr;
let fro=7; export const rnd=()=>{ fro=(fro*16807)%2147483647; return fro/2147483647; };
export const sted=(lo,la)=>({x:(lo-10.738)*33464.6,z:-(la-59.926)*66792});
const P2=Math.PI/2;
export const leggTil=m=>{ (m.userData.o?.gj||m.userData.luft?luft:scene).add(m); return m; }, taBort=m=>{ m.parent?.remove(m); };

// ---------- Terreng ----------
const [NX,NZ,tb]=K0.terr, bin=atob(tb), T=new Float32Array(NX*NZ); for(let i=0;i<NX*NZ;i++) T[i]=(bin.charCodeAt(i*2)+bin.charCodeAt(i*2+1)*256)/10;
const DX=(X1-X0)/(NX-1), DZ=(Z1-Z0)/(NZ-1);
export function gy(x,z){ let u=(x-X0)/DX,v=(z-Z0)/DZ; u=Math.max(0,Math.min(NX-1.001,u)); v=Math.max(0,Math.min(NZ-1.001,v)); const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,k=j*NX+i; return (T[k]*(1-f)+T[k+1]*f)*(1-g)+(T[k+NX]*(1-f)+T[k+NX+1]*f)*g; }
export const kart=document.createElement('canvas'); // brukes også av radaren
const kartT=new THREE.CanvasTexture(kart); kartT.anisotropy=8; kartT.flipY=false; kart.width=kart.height=4;
export const kartKlar=new Promise(ok=>{ const im=new Image(); im.onload=()=>{ const mob=matchMedia('(pointer:coarse)').matches, s=mob?.6:1; kart.width=Math.round(im.width*s); kart.height=Math.round(im.height*s); kart.getContext('2d').drawImage(im,0,0,kart.width,kart.height); kartT.dispose(); kartT.needsUpdate=true; ok(); }; im.onerror=ok; im.src=B.kart; });
{ const E=1100, nx=NX+2, nz=NZ+2, p=new Float32Array(nx*nz*3), u=new Float32Array(nx*nz*2), n=new Float32Array(nx*nz*3), ix=[]; // én ekstra rad rundt som strekker seg ut i disen
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ const a=Math.max(0,Math.min(NX-1,i-1)),b=Math.max(0,Math.min(NZ-1,j-1)),k=j*nx+i; const x=X0+a*DX+(i===0?-E:i===nx-1?E:0),z=Z0+b*DZ+(j===0?-E:j===nz-1?E:0); p.set([x,T[b*NX+a],z],k*3); u.set([a/(NX-1),b/(NZ-1)],k*2); const h=(q,r)=>T[Math.max(0,Math.min(NZ-1,r))*NX+Math.max(0,Math.min(NX-1,q))]; const v=new THREE.Vector3((h(a-1,b)-h(a+1,b))/(2*DX),1,(h(a,b-1)-h(a,b+1))/(2*DZ)).normalize(); n.set([v.x,v.y,v.z],k*3); if(i<nx-1&&j<nz-1) ix.push(k,k+nx,k+1,k+1,k+nx,k+nx+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('uv',new THREE.BufferAttribute(u,2)); g.setAttribute('normal',new THREE.BufferAttribute(n,3)); g.setIndex(ix); const m=new THREE.Mesh(g,mat({map:kartT,kart:true,egen:true})); m.frustumCulled=false; scene.add(m); }

// ---------- Teksturer og figurer ----------
const laster=new THREE.TextureLoader(), tc={};
export function tex(k){ if(tc[k]) return tc[k]; const t=laster.load(B[k]); t.anisotropy=4; return tc[k]=t; }
const pg=new THREE.PlaneGeometry(1,1); pg.translate(0,.5,0);
function luftMat(k,o){ const m=new THREE.MeshBasicMaterial({map:tex(k),color:o.farge??0xffffff,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  m.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`vec3 c0=modelMatrix[3].xyz; vec3 til=cameraPosition-c0; til.y=0.; til=normalize(til+vec3(.0001,0.,0.)); vec3 hoy=normalize(cross(vec3(0.,1.,0.),til));
    vec4 mvPosition=viewMatrix*vec4(c0+hoy*position.x*length(modelMatrix[0].xyz)+vec3(0.,1.,0.)*position.y*length(modelMatrix[1].xyz),1.); gl_Position=projectionMatrix*mvPosition;`); }; return m; }
const mc={}; const bmat=(k,o={})=>o.gj?mc['l'+k+(o.farge??'')]??=luftMat(k,o):mat({map:tex(k),bb:true,ulyst:true,farge:o.farge,...(o.snu?{uvS:new THREE.Vector2(-1,1),uvO:new THREE.Vector2(1,0)}:{})});
export function bilde(k,h,o={}){ const m=new THREE.Mesh(pg,bmat(k,o)); m.scale.set(h*(F[k]||1),h,1); m.userData={k,h,o}; if(!o.gj) m.layers.set(1); return m; }
export function byttBilde(m,k,snu=false){ const u=m.userData; if(u.k===k&&!!u.o.snu===snu) return; u.k=k; u.o={...u.o,snu}; m.material=bmat(k,u.o); m.scale.set(u.h*(F[k]||1),u.h,1); }

// ---------- Tegnede fasader ----------
const K='#2c1c14';
function lerret(w,h,f){ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.lineJoin='round'; f(g,w,h); const t=new THREE.CanvasTexture(c); t.anisotropy=4; return mat({map:t,egen:true}); }
const fc={}; const farge=c=>fc[c]??=mat({farge:c});
function boks(g,x,y,w,h,f,l=5){ g.fillStyle=f; g.fillRect(x,y,w,h); if(l){ g.strokeStyle=K; g.lineWidth=l; g.strokeRect(x,y,w,h); } }
function vindu(g,x,y,w,h,s,ramme='#fff',glass='#8fd0ee'){
  boks(g,x-4,y-4,w+8,h+8,ramme,3); boks(g,x,y,w,h,s?'#33404a':glass,3);
  if(s){ g.strokeStyle='#cfe8f3'; g.lineWidth=2; g.beginPath(); g.moveTo(x+w*.3,y); g.lineTo(x+w*.55,y+h*.5); g.lineTo(x+w*.2,y+h); g.moveTo(x+w*.55,y+h*.5); g.lineTo(x+w,y+h*.6); g.stroke(); }
  else { g.fillStyle='#ffffff88'; g.beginPath(); g.moveTo(x+3,y+h*.6); g.lineTo(x+w*.6,y+3); g.lineTo(x+w*.85,y+3); g.lineTo(x+3,y+h*.9); g.fill(); g.strokeStyle=ramme; g.lineWidth=3; g.beginPath(); g.moveTo(x+w/2,y); g.lineTo(x+w/2,y+h); g.stroke(); }
}
function sprekker(g,w,h,n){ for(let i=0;i<n;i++){ let x=rnd()*w,y=rnd()*h*.6; g.strokeStyle=K; g.lineWidth=5; g.beginPath(); g.moveTo(x,y); for(let j=0;j<6;j++){ x+=(rnd()-.5)*w*.18; y+=h*.08; g.lineTo(x,y); } g.stroke(); } }
function panel(g,w,h,f){ boks(g,0,0,w,h,f,10); g.strokeStyle='#0002'; g.lineWidth=3; for(let y=20;y<h;y+=20){ g.beginPath(); g.moveTo(5,y); g.lineTo(w-5,y); g.stroke(); } }
function dor(g,x,y,w,h,f){ boks(g,x-5,y-5,w+10,h+5,'#fff',4); boks(g,x,y,w,h,f,4); g.fillStyle='#ffd21f'; g.beginPath(); g.arc(x+w*.8,y+h*.55,5,0,7); g.fill(); }
const takm={}; function takMat(f,s){ return takm[f+s]??=lerret(256,256,(g,w,h)=>{ g.fillStyle=f; g.fillRect(0,0,w,h); g.lineWidth=3; for(let y=0,r=0;y<h;y+=32,r++) for(let x=-(r%2)*24;x<w;x+=48){ g.strokeStyle='#0006'; g.strokeRect(x,y,48,32); if(rnd()<.15){ g.fillStyle='#ffffff18'; g.fillRect(x,y,48,32); } if(s&&rnd()<.2){ g.fillStyle='#4a3226'; g.fillRect(x,y,48,32); } } g.strokeStyle=K; g.lineWidth=10; g.strokeRect(0,0,w,h); }); }
const gb=new THREE.BoxGeometry(1,1,1);
function kloss(w,h,d,m,x=0,y=0,z=0){ const o=new THREE.Mesh(gb,typeof m==='number'?farge(m):m); o.scale.set(w,h,d); o.position.set(x,y+h/2,z); return o; }
// Modeller fra Blender (modeller.js): hele tall for plass, normal og farge
const modG={}; export function modell(navn,vri=0){ const k=navn+vri; if(modG[k]) return modG[k]; const m=window.MODELLER[navn], b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer; const g=new THREE.BufferGeometry(), P=Float32Array.from(new Int16Array(b(m.p)),v=>v/500), N=Float32Array.from(new Int8Array(b(m.n)),v=>v/126), C=Float32Array.from(new Uint8Array(b(m.c)),v=>v/255);
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(N,3)); g.setAttribute('color',new THREE.BufferAttribute(C,3)); g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(P.length/3*2),2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b(m.i)),1)); if(vri) g.rotateY(vri); return modG[k]=g; }
const mod=(navn,vri=0,farge)=>new THREE.Mesh(modell(navn,vri),farge===undefined?mat({vfarge:true}):mat({vfarge:true,tint:true,farge}));
function gr(...a){ const g=new THREE.Group(); g.add(...a); return g; }
function saltak(g,w,d,y,h,tak,vegg){ // møne langs z, gavl mot ±z
  const l=Math.hypot(w/2,h)+1.4, v=Math.atan2(h,w/2);
  for(const s of [-1,1]){ const p=new THREE.Mesh(gb,tak); p.scale.set(l,.7,d+2.4); p.position.set(s*(w/4+.5),y+h/2+.1,0); p.rotation.z=-s*v; g.add(p); }
  const t=new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(0,h)]);
  for(const s of [-1,1]){ const m=new THREE.Mesh(new THREE.ShapeGeometry(t),vegg); m.position.set(0,y,s*d/2); g.add(m); }
}
const fas={}; const F2=(k,f)=>fas[k]??=f();
const sider=(front,side,topp)=>[side,side,topp,topp,front,front];
function lagHus(vf,tf,s,o={}){ const w=o.w||14,d=o.d||16,h=o.h||9,et=o.et||1,id=vf+s+et+(o.glass||'');
  const front=F2('f'+id,()=>lerret(256,192*et,(g,W,H)=>{ panel(g,W,H,vf); dor(g,104,H-104,48,100,s?'#5a3f2c':'#9a6236'); for(let e=0;e<et;e++) for(const x of e?[30,108,186]:[28,188]) vindu(g,x,H-130-e*150,40,56,s,'#fff',o.glass); if(s) sprekker(g,W,H,4); }));
  const side=F2('s'+id,()=>lerret(256,192*et,(g,W,H)=>{ panel(g,W,H,vf); for(let e=0;e<et;e++) for(const x of [36,108,180]) vindu(g,x,H-130-e*150,40,56,s,'#fff',o.glass); if(s) sprekker(g,W,H,3); }));
  const g=gr(new THREE.Mesh(gb,sider(front,side,farge(0x777777)))); g.children[0].scale.set(w,h,d); g.children[0].position.y=h/2;
  saltak(g,w,d,h,w*.42,takMat(tf,s),farge(vf)); g.add(kloss(w+1,.8,d+1,0xcfc4b2));
  const pipe=kloss(2,5,2,s?0x7a4034:0x9c4a3a,w*.25,h+w*.2,-d*.2); if(s) pipe.rotation.z=.4; g.add(pipe,kloss(5,.9,2.4,0xcfc4b2,0,0,d/2+1.4));
  return g; }
const LAG={
  hus:s=>[lagHus('#c23a30','#3b4552',s),14,16,15],
  gult:s=>[lagHus('#f3cf63','#3d78b4',s,{w:15,d:16,h:16,et:2}),15,16,22],
  natt:s=>[lagHus('#7e2626','#26303e',s,{glass:'#1c2733'}),14,16,15],
  lys:s=>[lagHus('#a53028','#2c3847',s,{glass:'#ffd95a'}),14,16,15],
  blokk:s=>{ const f=(n)=>F2('b'+n+s,()=>lerret(320,512,(g,W,H)=>{ boks(g,0,0,W,H,s?'#d8c2ae':'#efd3bf',10); for(let e=0;e<5;e++) for(let i=0;i<4;i++){ if(n===0&&e===0&&i===1) dor(g,120,H-88,62,86,'#8d6f8f'); else if(!(n===0&&e===0&&i===2)) vindu(g,26+i*74,H-84-e*96,40,52,s); } if(s) sprekker(g,W,H,6); }));
    const m=new THREE.Mesh(gb,sider(f(0),f(1),farge(0xb9a899))); m.scale.set(22,36,20); m.position.y=18; const g=gr(m,kloss(23.4,1.6,21.4,0xcdbba9,0,35),kloss(6,4,5,0xd8c4b2,5,36,-4));
    [0xe07a5f,0x5cb8a7,0xf2c14e,0xe07a5f,0x5cb8a7,0xf2c14e].forEach((c,i)=>{ if(s&&i%3===1) return; const b=kloss(5,2.4,2.2,c,i%2?7.6:-7.6,8+Math.floor(i/2)*9,11); if(s) b.rotation.z=.2; g.add(b); }); return [g,22,20,40]; },
  skyskraper:s=>{ const f=F2('g'+s,()=>lerret(256,640,(g,W,H)=>{ boks(g,0,0,W,H,'#4f9bd0',10); for(let y=0;y<16;y++) for(let x=0;x<6;x++) boks(g,10+x*40,10+y*39,36,35,s&&rnd()<.25?'#2f4250':['#7cc1ea','#69b2e0','#8fd0f2'][Math.floor(rnd()*3)],3); g.fillStyle='#ffffff30'; g.beginPath(); g.moveTo(0,200); g.lineTo(256,40); g.lineTo(256,110); g.lineTo(0,270); g.fill(); boks(g,86,H-62,84,60,'#d6eefa',5); if(s) sprekker(g,W,H,8); }));
    const m=new THREE.Mesh(gb,sider(f,f,farge(0x9fc9e2))); m.scale.set(22,62,22); m.position.y=31; const g=gr(m,kloss(23,1.5,23,0xbfe0f0,0,61),kloss(15,6,15,0x7cc1ea,0,62),kloss(.6,9,.6,0x8899a5,-3,68),kloss(.6,s?4:12,.6,0x8899a5,3,68)); if(s) g.rotation.z=.09; return [g,22,22,69]; },
  stasjon:s=>{ const f=F2('st'+s,()=>lerret(320,320,(g,W,H)=>{ boks(g,0,0,W,H,s?'#c9b093':'#c9734a',10); g.strokeStyle='#0003'; g.lineWidth=2; for(let y=0,r=0;y<H;y+=20,r++) for(let x=(r%2)*20;x<W;x+=40) g.strokeRect(x,y,40,20); g.fillStyle='#4a2f22'; g.strokeStyle='#efd9a9'; g.lineWidth=16; g.beginPath(); g.moveTo(100,H); g.lineTo(100,H-90); g.arc(160,H-90,60,Math.PI,0); g.lineTo(220,H); g.fill(); g.stroke(); g.fillStyle='#fff'; g.strokeStyle=K; g.lineWidth=8; g.beginPath(); g.arc(160,82,48,0,7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(160,48); g.lineTo(160,82); g.lineTo(186,92); g.stroke(); if(s) sprekker(g,W,H,5); }));
    const m=new THREE.Mesh(gb,f); m.scale.set(18,17,20); m.position.y=8.5; const t=new THREE.Mesh(new THREE.CylinderGeometry(9.6,9.6,22,18,1,false,-Math.PI/2,Math.PI),takMat('#8a5136',s)); t.rotation.x=-Math.PI/2; t.position.y=16.5; t.scale.z=.75;
    const g=gr(kloss(46,1,28,0xc7bba8),m,t); for(const x of [-16,16]){ const k=kloss(13,1,16,0x7a4a34,x,s&&x>0?6:8); if(s&&x>0) k.rotation.z=.25; g.add(k); for(const z of [-6,6]) g.add(kloss(.9,8,.9,0x6b4630,x*1.28,0,z)); } return [g,30,24,25]; },
  sykehus:s=>{ const f=n=>F2('sy'+n+s,()=>lerret(320,256,(g,W,H)=>{ boks(g,0,0,W,H,s?'#dfe3e4':'#f7fbfc',10); boks(g,0,0,W,24,'#63bfc4',6); for(const y of [54,130]) for(let i=0;i<5;i++) if(!(n===0&&i===2)) vindu(g,22+i*60,y,36,48,s,'#dff'); if(n===0){ boks(g,118,H-86,84,84,'#8fd0ee',5); boks(g,96,H-108,128,18,'#63bfc4',4); g.fillStyle='#e2382c'; g.strokeStyle=K; g.lineWidth=5; g.beginPath(); g.moveTo(160,112); g.bezierCurveTo(90,66,130,26,160,56); g.bezierCurveTo(190,26,230,66,160,112); g.fill(); g.stroke(); } if(s) sprekker(g,W,H,6); }));
    const a=new THREE.Mesh(gb,sider(f(0),f(1),farge(0xdbe9ea))); a.scale.set(24,24,22); a.position.y=12; const b=new THREE.Mesh(gb,sider(f(2),f(1),farge(0xdbe9ea))); b.scale.set(46,15,18); b.position.set(0,7.5,-1); return [gr(a,b,kloss(25,1.4,23,0x63bfc4,0,24),kloss(47,1.2,19,0x63bfc4,0,15,-1)),46,24,26]; },
  laave:s=>{ const f=F2('l'+s,()=>lerret(256,192,(g,W,H)=>{ boks(g,0,0,W,H,s?'#97382c':'#d0402f',10); g.strokeStyle='#0002'; for(let x=20;x<W;x+=20){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,H); g.stroke(); } for(const x of [48,132]){ boks(g,x,60,76,128,'#b93426',8); g.strokeStyle='#fff'; g.lineWidth=9; g.strokeRect(x+4,64,68,120); g.beginPath(); g.moveTo(x+4,64); g.lineTo(x+72,184); if(!s){ g.moveTo(x+72,64); g.lineTo(x+4,184); } g.stroke(); } if(s) sprekker(g,W,H,5); }));
    const m=new THREE.Mesh(gb,f); m.scale.set(20,13,26); m.position.y=6.5; const g=gr(m); saltak(g,20,26,13,9,takMat('#c8382c',s),farge('#d0402f')); if(s) g.rotation.z=.05; return [g,20,26,23]; },
  taarn:()=>[gr(kloss(24,8,14,0xf1ece0),kloss(25,1,15,0x4f86b0,0,8),kloss(8,26,8,0xf1ece0),kloss(13,6,13,0x8fd0ee,0,26),kloss(14.5,1.5,14.5,0xd8412f,0,32),kloss(.7,7,.7,0xd8412f,0,33)),24,14,36],
  hangar:()=>{ const c=new THREE.Mesh(new THREE.CylinderGeometry(19,19,30,24,1,true,-Math.PI/2,Math.PI),farge(0x5f7f99)); c.rotation.x=-Math.PI/2; c.scale.z=.85; const e=new THREE.Mesh(new THREE.CircleGeometry(19,24,0,Math.PI),farge(0xf1ece0)); e.scale.y=.85; e.position.z=14.9; const b=e.clone(); b.position.z=-14.9; const port=kloss(24,10,.4,0x39434d,0,0,15.1); return [gr(c,e,b,port,kloss(11,2.4,.6,0x8fd0ee,0,11.6,15)),38,30,17]; },
};


// ---------- Ekte hus fra kartet ----------
const CEL=130, NCX=Math.ceil((X1-X0)/CEL), biter=[], fcol=K0.farger.map(c=>new THREE.Color(c));
export const hus=K0.info.map(([navn,x,z,kjent],id)=>({id,navn,x:x/10,z:z/10,y:0,h:0,w:0,d:0,kjent:!!kjent,bygning:true,deler:[]}));
const RC=4, RNX=Math.ceil((X1-X0)/RC), RNZ=Math.ceil((Z1-Z0)/RC), rH=new Float32Array(RNX*RNZ), rId=new Int32Array(RNX*RNZ).fill(-1);
const rk=(x,z)=>{ const i=Math.floor((x-X0)/RC),j=Math.floor((z-Z0)/RC); return i<0||j<0||i>=RNX||j>=RNZ?-1:j*RNX+i; };
export function topp(x,z){ const k=rk(x,z); return k<0?gy(x,z):Math.max(gy(x,z),rH[k]); }
export function husVed(x,z){ let best=null,d=16; for(let dx=-12;dx<=12;dx+=4) for(let dz=-12;dz<=12;dz+=4){ const k=rk(x+dx,z+dz); if(k<0||rId[k]<0) continue; const l=Math.hypot(dx,dz); if(l<d){ d=l; best=hus[rId[k]]; } } return best; }
const les=a=>{ const o=[]; let x=0,z=0; for(let i=0;i<a.length;i+=2){ x+=a[i]; z+=a[i+1]; o.push([x/10,z/10]); } return o; };
{ // samler alle husene i ruter, så det går raskt å tegne dem
  const lagBit=()=>({p:[],n:[],u:[],c:[],v:[],ix:[]});
  const flate=(b,P,n,uv,c,v,hint)=>{ // P = hjørner i en konveks flate
    const s=b.p.length/3; for(let i=0;i<P.length;i++){ b.p.push(...P[i]); b.n.push(...n); b.u.push(...(uv?uv[i]:[0,0])); b.c.push(c.r,c.g,c.b); b.v.push(...v); } for(let i=1;i<P.length-1;i++) b.ix.push(s,s+i,s+i+1); };
  const nrm=(a,b,c)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]]; let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; const l=Math.hypot(...n)||1; n=n.map(x=>x/l); return n[1]<-.001?n.map(x=>-x):n; };
  const lokk=(b,ring,hull,y,c,v)=>{ const s=b.p.length/3, V=r=>r.map(q=>new THREE.Vector2(q[0],q[1])); const alle=[...ring,...hull.flat()]; for(const q of alle){ b.p.push(q[0],y,q[1]); b.n.push(0,1,0); b.u.push(0,0); b.c.push(c.r,c.g,c.b); b.v.push(...v); } for(const f of THREE.ShapeUtils.triangulateShape(V(ring),hull.map(V))) b.ix.push(s+f[0],s+f[1],s+f[2]); };
  const inni=(x,z,r)=>{ let o=false; for(let i=0,j=r.length-1;i<r.length;j=i++) if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0]) o=!o; return o; };
  for(const [id,ty,h10,b10,vf,tf,e,hl,tak] of K0.hus){
    const H=hus[id], ring=les(e), hull=hl.map(les), h=h10/10, bunn=b10/10, s=((id*.61803)%1); if(!H.grunn){ let lo=1e9,hi=-1e9; for(const q of ring){ const y=gy(q[0],q[1]); lo=Math.min(lo,y); hi=Math.max(hi,y); } H.grunn=lo; H.gulv=lo+(hi-lo)*.45; }
    const g=H.gulv, y1=g+h, bi=Math.floor((H.z-Z0)/CEL)*NCX+Math.floor((H.x-X0)/CEL), b=biter[bi]??=lagBit(), v0=b.p.length/3, i0=b.ix.length, vc=fcol[vf], tc=fcol[tf]; let ytopp=y1;
    for(const r of [ring,...hull]) for(let i=0;i<r.length;i++){ const a=r[i],c=r[(i+1)%r.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]); if(L<.05) continue; const n=[(c[1]-a[1])/L,0,-(c[0]-a[0])/L], y0=bunn?g+bunn:H.grunn-.6; flate(b,[[a[0],y0,a[1]],[c[0],y0,c[1]],[c[0],y1,c[1]],[a[0],y1,a[1]]],n,[[0,y0-g],[L,y0-g],[L,h],[0,h]],vc,[L,h,s,ty]); }
    const tv=[0,0,s,10], pipe=(x,z,y)=>{ const w=.55,t=y+1.5,c=fcol[tf],q=[[x-w,z-w],[x+w,z-w],[x+w,z+w],[x-w,z+w]]; for(let i=0;i<4;i++){ const a=q[i],d=q[(i+1)%4]; flate(b,[[a[0],y-1.5,a[1]],[d[0],y-1.5,d[1]],[d[0],t,d[1]],[a[0],t,a[1]]],[(a[0]+d[0])/2-x,0,(a[1]+d[1])/2-z].map(k=>k/w),null,c,[0,0,s,11]); } flate(b,q.map(k=>[k[0],t,k[1]]),[0,1,0],null,c,[0,0,s,11]); };
    if(tak[0]===1){ const r=tak[1]/10, c=les(tak[2]), [m0,m1]=les(tak[3]), yt=y1+r, P=(q,y)=>[q[0],y,q[1]]; const A=P(c[0],y1),Bb=P(c[1],y1),Cc=P(c[2],y1),D=P(c[3],y1),M0=P(m0,yt),M1=P(m1,yt); for(const f of [[A,Bb,M1,M0],[Cc,D,M0,M1]]) flate(b,f,nrm(...f),null,tc,tv); for(const f of [[Bb,Cc,M1],[D,A,M0]]){ const n=nrm(...f), gavl=Math.abs(n[1])<.15; flate(b,f,n,null,gavl?vc:tc,gavl?[0,0,s,11]:tv); } ytopp=yt; if(ty<2&&s<.6) pipe(m0[0]*.75+m1[0]*.25,m0[1]*.75+m1[1]*.25,yt); }
    else if(tak[0]===2){ const r=tak[1]/10, yt=y1+r, R0=[ring,...hull], R1=tak.slice(2).map(les); R0.forEach((o,k)=>{ const q=R1[k]; for(let i=0;i<o.length;i++){ const j=(i+1)%o.length, f=[[o[i][0],y1,o[i][1]],[o[j][0],y1,o[j][1]],[q[j][0],yt,q[j][1]],[q[i][0],yt,q[i][1]]]; flate(b,f,nrm(...f),null,tc,tv); } }); lokk(b,R1[0],R1.slice(1),yt,tc,tv); ytopp=yt; R1[0].forEach((q,i)=>{ if((i*7+id)%5===0) pipe(q[0],q[1],yt); }); }
    else if(tak[0]===3){ const r=tak[1]/10; let cx=0,cz=0; for(const q of ring){ cx+=q[0]/ring.length; cz+=q[1]/ring.length; } for(let i=0;i<ring.length;i++){ const a=ring[i],c=ring[(i+1)%ring.length],f=[[a[0],y1,a[1]],[c[0],y1,c[1]],[cx,y1+r,cz]]; flate(b,f,nrm(...f),null,tc,tv); } ytopp=y1+r; }
    else lokk(b,ring,hull,y1,ty===3?tc:tc.clone().lerp(new THREE.Color(0x8d8a86),.5),[0,0,s,11]);
    H.deler.push([bi,v0,b.p.length/3-v0,i0,b.ix.length-i0]); H.h=Math.max(H.h,ytopp-H.gulv);
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const q of ring){ x0=Math.min(x0,q[0]); x1=Math.max(x1,q[0]); z0=Math.min(z0,q[1]); z1=Math.max(z1,q[1]); } H.w=Math.max(H.w,x1-x0); H.d=Math.max(H.d,z1-z0);
    for(let x=x0;x<x1+RC;x+=RC) for(let z=z0;z<z1+RC;z+=RC){ const cx=Math.min(x,x1),cz=Math.min(z,z1); if(!inni(cx,cz,ring)&&!(x1-x0<RC*1.5)) continue; const k=rk(cx,cz); if(k>=0&&rH[k]<ytopp){ rH[k]=ytopp; rId[k]=id; } }
  }
}
const husM=mat({hus:true,vfarge:true,gid:-1}), bitM=[];
const geo=b=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3)); g.setAttribute('aV',new THREE.Float32BufferAttribute(b.v,4)); g.setIndex(b.ix); return g; };
biter.forEach((b,i)=>{ if(!b) return; const m=new THREE.Mesh(geo(b),husM); scene.add(m); bitM[i]=m; biter[i]=null; });
export function losne(H){ // gjør et hus fra kartet til en egen ting som kan løftes, rystes og ødelegges
  if(H.g) return H; const o={p:[],n:[],u:[],c:[],v:[],ix:[]};
  for(const [bi,v0,vn,i0,inn] of H.deler){ const g=bitM[bi].geometry, A=g.attributes, s=o.p.length/3; for(let i=v0;i<v0+vn;i++){ o.p.push(A.position.getX(i)-H.x,A.position.getY(i)-H.gulv,A.position.getZ(i)-H.z); o.n.push(A.normal.getX(i),A.normal.getY(i),A.normal.getZ(i)); o.u.push(A.uv.getX(i),A.uv.getY(i)); o.c.push(A.color.getX(i),A.color.getY(i),A.color.getZ(i)); o.v.push(A.aV.getX(i),A.aV.getY(i),A.aV.getZ(i),A.aV.getW(i)); } for(let i=i0;i<i0+inn;i++){ o.ix.push(g.index.getX(i)-v0+s); g.index.setX(i,v0); } g.index.needsUpdate=true; }
  const M=mat({hus:true,vfarge:true,egen:true}); H.g=new THREE.Group(); H.hel=new THREE.Mesh(geo(o),M); H.g.add(H.hel); H.g.position.set(H.x,H.gulv,H.z); H.y0=H.gulv-gy(H.x,H.z); H.M=M; scene.add(H.g); return H; }
export function glemTak(H){ for(let k=0;k<rId.length;k++) if(rId[k]===H.id){ rId[k]=-1; rH[k]=0; } }
export function settSkadet(H,s){ losne(H); H.skadet=s; H.M.uniforms.skade.value=s?1:0; H.hel.rotation.set(s?.035:0,0,s?.05:0); H.hel.scale.y=s?.9:1; }
export const egne=[]; // hus fra byggeboksen
export function nyttBygg(type,x,z,rot=0,o={}){ const [hel,w,d,h]=LAG[type](false),S=.72; const g=new THREE.Group(); g.add(hel); hel.scale.setScalar(S); g.position.set(x,gy(x,z),z); g.rotation.y=rot; scene.add(g); const b={type,x,z,y:0,y0:0,w:w*S,d:d*S,h:h*S,g,navn:'huset',bygning:true,egen:true,id:-1,...o}; egne.push(b); return b; }

// ---------- Trær ----------
export const ting=[];
{ const lag=(gran)=>{ const o={p:[],n:[],c:[],ix:[]}; const inn=(g,c)=>{ g=g.index?g.toNonIndexed():g; const s=o.p.length/3,P=g.attributes.position; g.computeVertexNormals(); const N=g.attributes.normal; for(let i=0;i<P.count;i++){ o.p.push(P.getX(i),P.getY(i),P.getZ(i)); o.n.push(N.getX(i),N.getY(i),N.getZ(i)); o.c.push(...c); o.ix.push(s+i); } };
    const st=new THREE.CylinderGeometry(.35,.5,3.2,5,1,true); st.translate(0,1.4,0); inn(st,[.42,.3,.22]);
    if(gran) for(const [r,h,y] of [[2.6,4.4,1.4],[2,3.8,4],[1.3,3.4,6.6]]){ const k=new THREE.ConeGeometry(r,h,7,1,true); k.translate(0,y+h/2,0); inn(k,[.2,.42,.33]); }
    else { const k=new THREE.IcosahedronGeometry(1,1),P=k.attributes.position; for(let i=0;i<P.count;i++){ const x=P.getX(i),y=P.getY(i),z=P.getZ(i),q=1+.16*Math.sin(x*7+y*5)+.13*Math.cos(z*8-x*4); P.setXYZ(i,x*3*q,y*3.3*q+6,z*3*q); } inn(k,[1,1,1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(o.p.length/3*2),2)); return g; };
  const geoer=[lag(0),lag(1)], M=mat({lov:true,vfarge:true}), rute={}, t=K0.traer; const toner=['#5f9446','#73a64c','#4f8646','#86ad52','#5b8f52'].map(c=>new THREE.Color(c)), hvit=new THREE.Color(1,1,1);
  for(let i=0;i<t.length;i+=3){ const x=t[i]/10,z=t[i+1]/10,gr=(i*7919)%100<11?1:0,k=gr+'_'+Math.floor((x-X0)/CEL)+'_'+Math.floor((z-Z0)/CEL); (rute[k]??=[]).push([x,z,t[i+2]/100,i]); }
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), Y=new THREE.Vector3(0,1,0);
  for(const k in rute){ const l=rute[k], im=new THREE.InstancedMesh(geoer[+k[0]],M,l.length); l.forEach(([x,z,s,i],n)=>{ const rot=i%6.28, h=(k[0]==='1'?10:9.6)*s; const o={type:k[0]==='1'?'gran':'tre',tre:true,x,z,y:0,h,krav:'krok',nr:i/3}; o.sett=(x,y,z)=>{ o.x=x; o.y=y; o.z=z; m4.compose(new THREE.Vector3(x,gy(x,z)+y,z),q.setFromAxisAngle(Y,rot),new THREE.Vector3(s,s,s)); im.setMatrixAt(n,m4); im.instanceMatrix.needsUpdate=true; }; o.sett(x,0,z); o.flyttet=()=>im.computeBoundingSphere(); im.setColorAt(n,k[0]==='1'?hvit:toner[i%5]); ting.push(o); }); im.computeBoundingSphere(); scene.add(im); }
}
ting.sort((a,b)=>a.nr-b.nr); export const antallFaste=ting.length;
const RT=30, tr=new Map(); const tk=(x,z)=>Math.floor(x/RT)*1000+Math.floor(z/RT); ting.forEach(t=>{ const k=tk(t.x,t.z); (tr.get(k)||tr.set(k,[]).get(k)).push(t); });
export const fritt=[]; // ting som ikke står på sin opprinnelige plass, eller er laget underveis
export function tingVed(x,z){ let b=null,d=13; const se=t=>{ const a=Math.hypot(t.x-x,t.z-z); if(t.y<1&&a<d&&!t.borte){ d=a; b=t; } }; for(let i=-1;i<2;i++) for(let j=-1;j<2;j++) tr.get(tk(x+i*RT,z+j*RT))?.forEach(se); fritt.forEach(se); return b; }

// ---------- Trikk, biler og lykter ----------
const linje=a=>{ const p=les(a),L=[0]; for(let i=1;i<p.length;i++) L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])); return {L:L[L.length-1],pkt(s){ s=Math.max(0,Math.min(this.L-.01,s)); let i=1; while(L[i]<s&&i<L.length-1) i++; const f=(s-L[i-1])/((L[i]-L[i-1])||1),a=p[i-1],b=p[i]; return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,rot:Math.atan2(-(b[1]-a[1]),b[0]-a[0])}; }}; };
export const spor=linje(K0.trikk);
const hjul=(x,z,r,c=0x2b2b30)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.8,14),farge(c)); m.rotation.x=P2; m.position.set(x,r,z); return m; };
export function lagBil(c=0xf4c430,type='bil1'){ return gr(mod(type,-P2,c)); }
const vogn=(n,v)=>gr(mod(n,v));
export const tog={s:60,v:13,ret:1,fart:0,stopp:false,deler:[vogn('trikkF',P2),vogn('trikkM',-P2),vogn('trikkF',-P2)],pos:new THREE.Vector3()}; tog.deler.forEach(d=>scene.add(d));
export function oppdaterTog(dt){ tog.stopp=false; for(let a=6;a<34;a+=6){ const p=spor.pkt(tog.s+a*tog.ret); if(fritt.some(t=>t.sperrer&&t.y<2&&Math.hypot(t.x-p.x,t.z-p.z)<8)) tog.stopp=true; }
  tog.fart+=((tog.stopp?0:tog.v)-tog.fart)*Math.min(1,dt*2); tog.s+=tog.fart*dt*tog.ret; if(tog.s>spor.L-20) tog.ret=-1; if(tog.s<20) tog.ret=1;
  tog.deler.forEach((d,i)=>{ const p=spor.pkt(tog.s+(i-1)*10.6); d.position.set(p.x,gy(p.x,p.z)+.1,p.z); d.rotation.y=p.rot; }); tog.pos.copy(tog.deler[1].position); }
const ruter=K0.ruter.map(r=>linje(r[1])), SB=.62; export const trafikk=[]; ruter.forEach((r,k)=>{ const n=Math.max(1,Math.round(r.L/95)); for(let i=0;i<n;i++){ const g=lagBil([0xe2382c,0x3f8fd8,0xffffff,0xf08a24,0x2f4a63,0xc9ccd1,0xf4c430][(i+k*3)%7],(i*5+k)%11===3?'buss':['bil1','bil2','bil1','varebil'][(i+k)%4]); g.scale.setScalar(SB); scene.add(g); trafikk.push({g,r,s:r.L*(i+.4)/n,v:(i%2?1:-1)*(8+rnd()*4)}); } });
export function oppdaterTrafikk(dt){ for(const b of trafikk){ b.s+=b.v*dt; if(b.s>b.r.L) b.s=0; if(b.s<0) b.s=b.r.L; const p=b.r.pkt(b.s),s=Math.sign(b.v)*1.5; b.g.position.set(p.x+Math.sin(p.rot)*s,gy(p.x,p.z)+.05,p.z+Math.cos(p.rot)*s); b.g.rotation.y=p.rot+(b.v>0?0:Math.PI); } }
{ // parkerte biler og gatelykter, samlet per rute
  const vf=(deler)=>{ const o={p:[],n:[],c:[]}; for(const [w,h,d,x,y,c,z=0] of deler){ const g=new THREE.BoxGeometry(w,h,d).toNonIndexed(); g.translate(x,y+h/2,z); const P=g.attributes.position.array; o.p.push(...P); o.n.push(...g.attributes.normal.array); for(let i=0;i<P.length/3;i++) o.c.push(...c); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(o.p.length/3*2),2)); return g; };
  const bg=modell('bilP',-P2).clone(); bg.scale(.31,.36,.29); const M=mat({vfarge:true}), rute={}, a=K0.park; for(let i=0;i<a.length;i+=3){ const x=a[i]/10,z=a[i+1]/10,k=Math.floor((x-X0)/200)+'_'+Math.floor((z-Z0)/200); (rute[k]??=[]).push([x,z,a[i+2]/100]); }
  const cs=['#c8433a','#3f7fb8','#e9e6df','#2f3440','#9aa1a8','#d9a53a','#5f7f6a'].map(c=>new THREE.Color(c)),m4=new THREE.Matrix4(); for(const k in rute){ const im=new THREE.InstancedMesh(bg,mat({vfarge:true,tint:true}),rute[k].length); rute[k].forEach(([x,z,r],i)=>{ m4.makeRotationY(r); m4.setPosition(x,gy(x,z),z); im.setMatrixAt(i,m4); im.setColorAt(i,cs[Math.floor(rnd()*7)]); }); im.computeBoundingSphere(); scene.add(im); }
  const lg=vf([[.18,4.6,.18,0,0,[.25,.27,.3]],[1,.18,.18,.4,4.5,[.25,.27,.3]]]), l=K0.lys, im=new THREE.InstancedMesh(lg,M,l.length/2), lm=mat({farge:0xffe9a8,lyser:true}), kg=new THREE.BoxGeometry(.6,.3,.4), im2=new THREE.InstancedMesh(kg,lm,l.length/2); for(let i=0;i<l.length;i+=2){ const x=l[i]/10,z=l[i+1]/10; m4.makeTranslation(x,gy(x,z),z); im.setMatrixAt(i/2,m4); m4.makeTranslation(x+.8,gy(x,z)+4.35,z); im2.setMatrixAt(i/2,m4); } im.frustumCulled=im2.frustumCulled=false; scene.add(im,im2); }

export function nyTing(type,x,z,o={}){ const Hh={tre:10,gran:11,treFalt:7,grus:4.5}; const t={type,x,z,y:0,h:Hh[type]||4,krav:type==='grus'?'klo':type==='bil'?'magnet':'krok',...o};
  if(type==='bil'){ t.m=lagBil(o.farge); t.m.scale.setScalar(.8); if(o.rot) t.m.rotation.y=o.rot; } else { t.m=bilde(type,t.h); if(type==='treFalt') t.sperrer=true; }
  scene.add(t.m); t.sett=(x,y,z)=>{ t.x=x;t.y=y;t.z=z; t.m.position.set(x,gy(x,z)+y,z); }; t.sett(x,0,z); t.fjern=()=>{ t.borte=true; scene.remove(t.m); const i=fritt.indexOf(t); if(i>=0) fritt.splice(i,1); }; fritt.push(t); return t; }

// ---------- Folk og steder ----------
export const folk={}; export const STED={bislett:{x:-152,z:62},kiellands:sted(10.7501,59.92795),svanedammen:sted(10.74015,59.92512),haugen:sted(10.7412,59.9273),stensparken:sted(10.7306,59.9284),adamstuen:sted(10.7350,59.9326),lovisenberg:sted(10.7461,59.9327),parsell:sted(10.74935,59.92415),kuba:sted(10.7522,59.9248),idioten:sted(10.7371,59.9310)};
export function nyFolk(k,p,dx=0,dz=0,h=5.6){ const m=bilde(k,h),x=p.x+dx,z=p.z+dz; m.position.set(x,gy(x,z),z); scene.add(m); return folk[k]={k,x,z,m,g:gy(x,z)}; }
nyFolk('mekaniker',{x:-160,z:50}); nyFolk('bonde',STED.parsell); nyFolk('lokforer',STED.adamstuen,5,4); nyFolk('jente',STED.haugen); nyFolk('bygger',STED.kuba); nyFolk('doktor',STED.lovisenberg); nyFolk('gutt',STED.stensparken);
export const mormorHus=losne(hus.filter(h=>h.navn==='huset i Telthusbakken'&&h.h<12&&h.w*h.d>45).sort((a,b)=>b.x-a.x)[1]||hus[0]); mormorHus.navn='huset til mormor'; mormorHus.M.uniforms.lys.value=-1; { let p={x:mormorHus.x,z:mormorHus.z},a=0; for(let r=5;r<18;r++) for(a=0;a<6.2;a+=.5){ const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r; if(topp(x,z)-gy(x,z)<1&&topp(x+2,z)-gy(x,z)<1.5&&topp(x-2,z)-gy(x,z)<1.5){ nyFolk('mormor',{x,z},0,0,5); r=99; break; } } if(!folk.mormor) nyFolk('mormor',p,9,0,5); }
export function lysPaa(){ mormorHus.M.uniforms.lys.value=1; byttBilde(folk.mormor.m,'mormorGlad'); }
const pynt=(k,h,x,z)=>{ const m=bilde(k,h); m.position.set(x,gy(x,z),z); scene.add(m); return m; };
{ const s=STED.kiellands; for(const [a,b] of [[-7,-5],[8,4]]) pynt('stolpe',13,s.x+a,s.z+b); for(let i=0;i<3;i++) pynt('batteri',4.5,s.x-4+i*4.5,s.z+1); pynt('planker',4,STED.kuba.x-7,STED.kuba.z+3); pynt('planker',4,STED.kuba.x+7,STED.kuba.z+1); }
// Bislett stadion er Knuts flyplass: hangar på banen og lysmaster rundt
export const BANE={x0:-181,z0:26,x1:-131,z1:109}; { const [h]=LAG.hangar(); h.scale.setScalar(.5); h.position.set(-187,gy(-180,24),17); h.rotation.y=.54; scene.add(h); pynt('vindpolse',9,-140,36);
  for(const [lo,la] of [[10.73331,59.92592],[10.73372,59.92591],[10.7348,59.92445],[10.73459,59.92519],[10.73382,59.924],[10.73458,59.92417],[10.73326,59.9241],[10.73204,59.92565],[10.73182,59.92548]]){ const p=sted(lo,la),g=kloss(.7,24,.7,0xc9cdd2); g.position.set(p.x,gy(p.x,p.z)+12,p.z); const l=new THREE.Mesh(gb,mat({farge:0xfff4c8,lyser:true})); l.scale.set(4,2.2,1); l.position.set(p.x,gy(p.x,p.z)+24.5,p.z); l.rotation.y=Math.atan2(-152-p.x,68-p.z); scene.add(g,l); } }
// åser rundt byen
{ const f=[0x6f9f68,0x5f9164,0x7dab74]; for(let i=0;i<30;i++){ const a=i/30*Math.PI*2,r=1010+rnd()*140,o=new THREE.Mesh(new THREE.SphereGeometry(1,16,8),farge(f[i%3])),n=Math.sin(a)<0; o.scale.set(170+rnd()*90,(n?110:40)+rnd()*60,120); o.position.set(Math.cos(a)*r,n?40:0,Math.sin(a)*r); o.rotation.y=-a+P2; scene.add(o); } }
export const skyer=[]; for(let i=0;i<26;i++){ const s=bilde('skyen',26+rnd()*30,{gj:true}); s.material.color=skyFarge; s.position.set((rnd()-.5)*1400,175+rnd()*80,(rnd()-.5)*1400); luft.add(s); skyer.push(s); }
const skyggeM=new THREE.MeshBasicMaterial({color:0x1a1a3a,transparent:true,opacity:.3,depthWrite:false,depthTest:false}); const skyggeG=new THREE.CircleGeometry(1,20); skyggeG.rotateX(-P2);
export function skygge(r){ const m=new THREE.Mesh(skyggeG,skyggeM); m.scale.set(r,1,r); m.userData.luft=true; return m; }

// ---------- Fly i 3D ----------
const flyKropp=n=>gr(mod(n)); function propell(g,n,x,y,z){ const p=mod(n); p.position.set(x,y,z); p.rotation.z=x; g.add(p); (g.userData.rot??=[]).push(p); }
export const FLY={ // nesa peker mot -z
  rod:()=>{ const g=flyKropp('rod'); propell(g,'rodP',0,0,-4.95); return g; },
  blaa:()=>{ const g=flyKropp('blaa'); for(const x of [-3.9,3.9]) propell(g,'blaaP',x,-.3,-3.1); return g; },
  gull:()=>{ const g=flyKropp('gull'); for(const x of [-2.25,2.25]){ const f=new THREE.Mesh(new THREE.ConeGeometry(.42,2.4,10).translate(0,1.2,0),mat({farge:0xff9a2a,lyser:true})); f.rotation.x=P2; f.position.set(x,.3,3.95); g.add(f); (g.userData.ild??=[]).push(f); } return g; },
  heli:()=>{ const g=flyKropp('heli'), p=mod('heliP'); p.position.set(0,3.85,.2); g.add(p); g.userData.rotor=p; return g; } };

// ---------- Folk og hunder som går tur i parkene (modeller fra Blender, veier fra kartet) ----------
// Hver figur har seks stillbilder: 0-3 er gange, 4-5 er vinking (hundene hopper). Alle som viser samme bilde, tegnes samlet.
const TUR={mann:.56,dame:.55,eldre:.53,barn:.43,hundA:.5,hundB:.45}, turIm={}; export const turfolk=[];
{ const typer=['mann','dame','barn','eldre','dame','mann','barn'], klaer=[0xd9483b,0x3f8fd8,0xf4c430,0x4fa860,0xf08a24,0x9a62b8,0xf2ede0,0x2f6f86].map(c=>new THREE.Color(c)), pels=new THREE.Color(1,1,1);
  let n=0; for(const a of window.OSLO.gang||[]){ const r=linje(a); for(let s=rnd()*35;s<r.L;s+=55+rnd()*70,n++){ const f={type:typer[n%7],r,s,ret:rnd()<.5?-1:1,v:1.7+rnd()*.9,side:(rnd()-.5)*1.2,farge:klaer[Math.floor(rnd()*8)],fase:rnd()*4,vink:0,x:0,z:0,rot:0}; if(f.type==='eldre') f.v*=.65; turfolk.push(f); if(f.type!=='barn'&&n%3===0) turfolk.push({type:n%2?'hundA':'hundB',eier:f,farge:pels,fase:rnd()*4,vink:0,x:0,z:0,rot:0}); } }
  const antall={}; for(const f of turfolk) antall[f.type]=(antall[f.type]||0)+1;
  for(const k in antall) for(let i=0;i<6;i++){ const im=new THREE.InstancedMesh(modell(k+i),mat({vfarge:true,tint:true}),antall[k]); im.setColorAt(0,pels); im.count=0; im.visible=false; im.frustumCulled=false; scene.add(im); turIm[k+i]=im; } }
const turM=new THREE.Matrix4(), turQ=new THREE.Quaternion(), turP=new THREE.Vector3(), turS=new THREE.Vector3(), turY=new THREE.Vector3(0,1,0);
export function oppdaterFolk(dt,pos,skjelv=false){ for(const k in turIm) turIm[k].count=0;
  for(const f of turfolk){ const e=f.eier; let gaar=true;
    if(e){ const a=e.rot, d=e.vink>0?1.4:2.2; f.x=e.x+Math.cos(a)*1.9-Math.sin(a)*d; f.z=e.z-Math.sin(a)*1.9-Math.cos(a)*d; f.vink=e.vink; f.rot=e.rot; gaar=!(e.vink>0); }
    else { gaar=!(f.vink>0)||skjelv; if(gaar){ f.s+=f.v*(skjelv?2.6:1)*f.ret*dt; if(f.s>f.r.L){ f.s=f.r.L; f.ret=-1; } if(f.s<0){ f.s=0; f.ret=1; } } }
    if(!e){ const p=f.r.pkt(f.s); f.x=p.x+Math.sin(p.rot)*f.side; f.z=p.z+Math.cos(p.rot)*f.side; const nx=pos.x-f.x,nz=pos.z-f.z, avs=Math.hypot(nx,nz); if(avs>240){ f.borte=true; continue; } f.borte=false;
      f.vink=avs<48&&pos.y-gy(f.x,f.z)<50&&!skjelv?1.2:f.vink-dt; const maal=f.vink>0&&!skjelv?Math.atan2(-nx,-nz):p.rot-P2+(f.ret<0?Math.PI:0); let v=(maal-f.rot)%(2*Math.PI); if(v>Math.PI) v-=2*Math.PI; if(v<-Math.PI) v+=2*Math.PI; f.rot+=v*Math.min(1,dt*7); }
    else if(e.borte) continue;
    f.fase+=dt*(gaar?(e||f).v*(skjelv?2.6:1)*(e?2.6:1.9):5); const n=gaar?Math.floor(f.fase)%4:4+Math.floor(f.fase)%2, im=turIm[f.type+n], s=TUR[f.type];
    turM.compose(turP.set(f.x,gy(f.x,f.z)+.05,f.z),turQ.setFromAxisAngle(turY,f.rot),turS.setScalar(s)); im.setMatrixAt(im.count,turM); im.setColorAt(im.count,f.farge); im.count++; }
  for(const k in turIm){ const im=turIm[k]; if(im.visible=im.count>0){ im.instanceMatrix.needsUpdate=true; im.instanceColor.needsUpdate=true; } } }
