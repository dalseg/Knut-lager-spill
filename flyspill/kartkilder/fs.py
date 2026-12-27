from t1b import *
with sync_playwright() as p:
  b,g=side(p,412,860,True); U=f'http://127.0.0.1:{srv.server_port}/'
  T="(()=>{const h=e=>!document.getElementById(e).hidden;return {full:!!document.fullscreenElement,tilbake:h('tilbake'),fase:fly.fase,pause:fly.pause}})()"
  g.touchscreen.tap(206,5); g.locator('.modus[data-m=lett]').tap(); g.add_script_tag(path='bot.js'); g.evaluate("opp();for(let i=0;i<900&&!fly.O;i++)fly.stegAlt(1/30);fly.S.eier.heli=1;fly.byttFly('heli')"); g.evaluate(KJOR,60); print('start',g.evaluate(T),g.evaluate("[fly.O?.type,fly.P.pos.x|0,history.length]")); bilde(g,'w0.jpg')
  g.touchscreen.tap(206,300); g.wait_for_timeout(100); g.evaluate("history.back()"); g.wait_for_timeout(400); print('etter tilbake',g.evaluate(T)); g.screenshot(path='w1.jpg',type='jpeg')
  g.locator('#kVidere').tap(); g.wait_for_timeout(300); print('videre',g.evaluate(T))
  g.evaluate("document.exitFullscreen()"); g.wait_for_timeout(300); print('ut av full',g.evaluate(T)); g.locator('#kVidere').tap(); g.wait_for_timeout(300); print('igjen',g.evaluate(T))
  g.reload(); g.wait_for_function('window.fly'); g.evaluate('fly.stopp=true'); g.wait_for_timeout(300); g.screenshot(path='w2.jpg',type='jpeg'); g.locator('#fortsett').tap(); g.evaluate(KJOR,10); print('fortsett',g.evaluate(T),g.evaluate("[fly.O?.type,fly.P.pos.x|0,fly.P.fly]"),g.feil); bilde(g,'w3.jpg')
  # i ramme, slik artifacten vises
  g.goto(U+'ramme.html'); f=g.frames[1]; f.wait_for_function('window.fly'); f.evaluate('fly.stopp=true'); f.locator('#fortsett').tap(); g.wait_for_timeout(300); g.touchscreen.tap(206,300); g.wait_for_timeout(100); print('ramme',f.evaluate(T)); g.evaluate("history.back()"); g.wait_for_timeout(500); print('ramme tilbake',g.url[-11:],g.frames[1].evaluate(T))
  # nektet fullskjerm
  g.goto(U+'index.html'); g.wait_for_function('window.fly'); g.evaluate("fly.stopp=true;Element.prototype.requestFullscreen=()=>Promise.reject(new Error('nei'));void 0"); g.locator('#fortsett').tap(); g.locator('#kFull').tap(); g.wait_for_timeout(200); print('nektet',g.inner_text('#sFull') if 0 else '',g.inner_text('#meldning'),g.feil); b.close()
