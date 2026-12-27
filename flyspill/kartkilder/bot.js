window.bot=(sek,til)=>{ const f=fly,P=f.P; let log=[],sO=null,n=0;
 for(;n<sek*30;n++){ if(til&&til()) break;
  if(f.pause){ f.A(n%2); f.stegAlt(1/30); if(n%2===0) continue; }
  const s=f.steg(),m=f.maal(),heli=P.fly==='heli'; if(f.O!==sO){ sO=f.O; if(sO) log.push(Math.round(n/30)+'s '+sO.type+' m'+f.S.mynter); }
  if(s&&(s.gj==='loft'||s.gj==='slipp')&&!heli&&f.fase==='fly'&&!f.Q) f.byttFly('heli');
  if(f.fase==='gaa'){ const d=Math.hypot(m.x-P.pos.x,m.z-P.pos.z)||1; f.inn({x:(m.x-P.pos.x)/d,y:(m.z-P.pos.z)/d}); f.A(0); f.stegAlt(1/30); continue; } let x=0,y=0,a=0; const h=f.handling();
  if(m){ const dx=m.x-P.pos.x,dz=m.z-P.pos.z,d=Math.hypot(dx,dz); let v=Math.atan2(dx,-dz)-P.yaw; v=Math.atan2(Math.sin(v),Math.cos(v)); if(!heli&&Math.abs(v)>1.4&&d<60) x=0; else x=Math.max(-1,Math.min(1,v*2)); if(heli) y=d<9?0:-Math.min(1,d/25)*(Math.abs(v)<.8?1:0); else { const my=(s&&s.gj==='ring')?m.y:30; y=-Math.max(-1,Math.min(1,(my-P.pos.y)*.06)); }
    if(h&&n%6===0&&(!(s&&s.gj==='slipp'&&!f.Q)||s.ok()&&d<30)) a=1; if(s&&s.gj==='loft'&&!f.Q&&a) a=(f.loft||Math.hypot(s.obj.x-P.pos.x,s.obj.z-P.pos.z)<14)?1:0; if(s&&s.gj==='triks'&&d<60) f.tast.KeyR=n%2; else f.tast.KeyR=0; }
  else if(s&&s.gj==='slipp'){ y=-1; if(s.ok()&&n%6===0&&h) a=1; }
  if(heli&&!f.loft&&s&&s.gj!=='loft'&&!f.Q&&h&&h.t.startsWith('Løft')) a=0;
  f.inn({x,y}); f.A(a); f.stegAlt(1/30); }
 f.inn({x:0,y:0}); f.A(0); return {n:Math.round(n/30),log,opp:f.S.oppdrag,m:f.S.mynter,skadet:f.S.skadet,trinn:f.O&&f.O.type+f.O.i,pos:[P.pos.x|0,P.pos.y|0,P.pos.z|0],Q:!!f.Q}; }

window.opp=()=>bot(60,()=>fly.fase==='fly');window.ledig=()=>{let k=0;while((fly.O||fly.Q)&&k++<8)bot(60,()=>!fly.O&&!fly.Q);return k};