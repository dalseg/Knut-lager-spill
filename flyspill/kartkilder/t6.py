from t1 import *
D=sys.argv[1]
ALT="for(const k of ['heli','klo','magnet','royk','motor','propell','blaa'])fly.S.eier[k]=1"
with sync_playwright() as p:
  t=D in('p','l'); b,g=side(p,*((390,800,True) if D=='p' else (844,390,True) if D=='l' else (1280,720))); g.add_script_tag(path='bot.js')
  if t: g.touchscreen.tap(5,5)
  if D=='p':
    g.screenshot(path='c0.jpg',type='jpeg'); g.evaluate("fly.start('lett')"); g.evaluate(KJOR,30); bilde(g,'c1.jpg'); g.evaluate("opp();"+ALT+";bot(9,()=>fly.O)"); g.evaluate(KJOR,20); bilde(g,'c2.jpg'); g.evaluate("fly.byttSyn()"); g.evaluate(KJOR,150); bilde(g,'c3.jpg'); g.evaluate("fly.tast.KeyM=1"); g.evaluate(KJOR,2); g.screenshot(path='c4.jpg',type='jpeg')
  elif D=='l':
    g.evaluate("fly.start('vansk');opp();"+ALT+";bot(9,()=>fly.O)"); g.evaluate(KJOR,20); bilde(g,'d0.jpg'); g.evaluate("fly.byttSyn()"); g.evaluate(KJOR,150); bilde(g,'d1.jpg')
  elif D=='h':
    g.evaluate("fly.start('lett');opp();"+ALT+";fly.S.oppdrag=5;fly.S.sisteSkjelv=99")
    for m in ['trespor','plante','bil']:
      g.evaluate("t=>{ledig();fly.nyttOppdrag(t)}",m); print(m,g.evaluate("(()=>{const o=fly.O,a=fly.S.oppdrag;const r=bot(200,()=>fly.O!==o);return [r.n,fly.S.oppdrag-a,r.trinn,r.pos]})()"),flush=True)
    g.evaluate("ledig();fly.S.sisteSkjelv=0;fly.S.oppdrag=9;fly.startSkjelv();for(let i=0;i<3000&&fly.Q;i++)fly.stegAlt(1/30);ledig();fly.nyttOppdrag('grus')"); print('grus',g.evaluate("(()=>{const o=fly.O;return bot(200,()=>fly.O!==o)})()"))
    g.evaluate("fly.S.sisteSkjelv=99;fly.S.oppdrag=12;fly.S.eier.gull=1;fly.byttFly('gull');ledig();fly.nyttOppdrag('strom');(()=>{const o=fly.O;bot(90,()=>fly.O!==o)})()"); 
    for i in range(6): g.evaluate("fly.pause||fly.stegAlt(1)")
    g.screenshot(path='e0.jpg',type='jpeg'); s=g.evaluate("JSON.stringify(fly.S)"); print(s)
    g.reload(); g.wait_for_function('window.fly'); g.evaluate('fly.stopp=true'); g.evaluate("fly.start('lett')"); print(g.evaluate("[fly.fase,fly.P.fly,fly.S.oppdrag]"))
    g.evaluate("fly.tast.KeyF=1"); g.evaluate(KJOR,200); g.evaluate("fly.tast.KeyR=1"); g.evaluate(KJOR,14); bilde(g,'e1.jpg')
  else:
    g.evaluate("fly.start('kose');opp();fly.byttFly('heli')"); g.evaluate(KJOR,60)
    g.evaluate("()=>{const h=fly.hus.filter(b=>b&&b.h>8&&b.h<16&&b.w<20&&b.d<20&&b.w>8&&Math.hypot(b.x,b.z)<350).sort((a,b)=>Math.hypot(a.x-90,a.z+80)-Math.hypot(b.x-90,b.z+80))[0];fly.P.pos.set(h.x,fly.gy(h.x,h.z)+h.h+16,h.z)}"); g.evaluate(KJOR,30); print(g.evaluate("fly.handling()?.t")); g.evaluate("fly.A(1)"); g.evaluate(KJOR,1); g.evaluate("fly.A(0)"); g.evaluate(KJOR,90); bilde(g,'f0.jpg')
    g.evaluate("fly.A(1)"); g.evaluate(KJOR,1); g.evaluate("fly.A(0)"); g.evaluate("fly.inn({x:0,y:-1})"); g.evaluate(KJOR,150); g.evaluate("fly.velgKloss('skyskraper')"); g.evaluate(KJOR,60); g.evaluate("fly.A(1)"); g.evaluate(KJOR,1); g.evaluate("fly.A(0)"); g.evaluate(KJOR,20); bilde(g,'f1.jpg'); print(g.evaluate("[fly.S.satt,fly.pause]"))
    g.evaluate("fly.startSkjelv()"); g.evaluate(KJOR,500); print(g.evaluate("[!!fly.Q,fly.S.oppdrag]"))
  print(D,g.feil); b.close()
