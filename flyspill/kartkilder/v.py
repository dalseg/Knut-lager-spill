from t1 import *
with sync_playwright() as p:
  b,g=side(p,960,540); g.click('.modus[data-m=lett]'); g.add_script_tag(path='bot.js'); g.evaluate("for(const k of ['motor','propell','royk','gull','heli'])fly.S.eier[k]=1;opp();fly.S.sisteSkjelv=99;fly.S.oppdrag=5;fly.P.pos.set(-60,75,200);fly.P.yaw=.3")
  g.evaluate(KJOR,60); bilde(g,'v0.jpg'); g.evaluate("fly.tast.KeyF=1"); g.evaluate(KJOR,12); bilde(g,'v1.jpg'); g.evaluate(KJOR,40); bilde(g,'v2.jpg')
  g.evaluate("fly.byttFly('gull');fly.tast.KeyF=0;fly.inn({x:1,y:0})"); g.evaluate(KJOR,45); bilde(g,'v3.jpg'); g.evaluate("fly.inn({x:0,y:0});fly.tast.KeyF=1;fly.byttSyn()"); g.evaluate(KJOR,50); bilde(g,'v4.jpg'); g.evaluate("fly.byttSyn();fly.tast.KeyF=0;fly.tast.KeyR=1"); g.evaluate(KJOR,18); bilde(g,'v5.jpg')
  g.evaluate("fly.stopp=false"); g.wait_for_timeout(1500); print(g.evaluate("[fly.lyd().state,fly.lyd().currentTime]"),g.feil); b.close()
