import sys,time
from playwright.sync_api import sync_playwright
import threading,http.server,functools
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='/home/user/oslo/ut')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def side(p,w=1280,h=720,touch=False):
  b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':w,'height':h},has_touch=touch); g=c.new_page(); g.feil=[]
  g.on('pageerror',lambda e:(g.feil.append(str(e)),print('FEIL',(e.stack or str(e))[:700],flush=True))); g.on('console',lambda m:print('K',m.text[:300]) if m.type=='error' and 'ERR_' not in m.text else None)
  import threading as _t
  g.route('**/fonts.g*',lambda r:r.abort()); g.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); g.wait_for_function('window.fly',timeout=15000); g.evaluate('fly.stopp=true'); return b,g
KJOR='''(n)=>{for(let i=0;i<n;i++)fly.stegAlt(1/30)}'''
def bilde(g,n): g.evaluate('fly.render()'); g.wait_for_timeout(500); g.evaluate('fly.render()'); g.screenshot(path=n,type='jpeg',quality=80)
