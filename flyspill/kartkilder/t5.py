from t1 import *
D=sys.argv[1]
ALT="for(const k of ['heli','klo','magnet','royk','motor','propell','blaa'])fly.S.eier[k]=1"
with sync_playwright() as p:
  b,g=side(p); g.add_script_tag(path='bot.js'); m='vansk' if D=='v' else 'lett'; E=lambda s:print(D,g.evaluate(s),flush=True)
  g.evaluate(f"fly.start('{m}');opp()")
  if D=='a':
    E("bot(60,()=>fly.O&&fly.O.i===1)"); g.evaluate(KJOR,8); bilde(g,'b0.jpg')
    E("bot(300,()=>fly.S.oppdrag>=1&&fly.O)"); g.evaluate(KJOR,140); bilde(g,'b1.jpg')
    E("bot(300,()=>fly.Q)"); g.evaluate(KJOR,60); bilde(g,'b2.jpg')
    E("(()=>{for(let i=0;i<4000&&fly.Q;i++){fly.P.pos.set(66,75,60);fly.P.yaw=0;if(fly.Q.st==='rist'&&fly.Q.t<1.5)return 1;fly.stegAlt(1/30)}})()"); bilde(g,'b3.jpg')
    E("bot(600,()=>fly.S.oppdrag>=6)")
    g.evaluate("fly.tast.KeyM=1"); g.evaluate(KJOR,2); g.screenshot(path='b4.jpg',type='jpeg')
  if D=='b':
    g.evaluate(ALT); g.evaluate("fly.S.oppdrag=5;fly.S.sisteSkjelv=99")
    for t in ['strom','post','lege','gave','vann','tog','verktoy','bensin','ringer','triks','trespor','plante','bil']:
      g.evaluate("t=>{ledig();fly.nyttOppdrag(t)}",t); print(t,g.evaluate("(()=>{const o=fly.O,a=fly.S.oppdrag;const r=bot(200,()=>fly.O!==o);return [r.n,fly.S.oppdrag-a,r.trinn,r.pos]})()"),flush=True)
    g.evaluate("ledig();fly.nyttOppdrag('trespor');bot(200,()=>fly.loft)"); g.evaluate(KJOR,50); bilde(g,'b5.jpg'); g.evaluate('fly.byttSyn()'); g.evaluate(KJOR,50); bilde(g,'b6.jpg')
  if D=='v':
    E("bot(900,()=>fly.S.oppdrag>=8)"); bilde(g,'b7.jpg')
  print(D,g.feil); b.close()
