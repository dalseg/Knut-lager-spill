# Lager pub/ (filer til artifacten) og alt/index.html (alt i én fil) fra ut/. Trenger esbuild.
import base64,json,os,re,shutil,subprocess
U='ut/'; r=lambda f:open(U+f,encoding='utf8').read(); b64=lambda f:base64.b64encode(open(U+f,'rb').read()).decode()
os.makedirs('pub/bilder',exist_ok=True); os.makedirs('alt',exist_ok=True)
for f in 'index.html stil.css kartdata.js modeller.js grafikk.js lyd.js verden.js spill.js three.module.min.js bilder/tittel.jpg'.split(): shutil.copy(U+f,'pub/'+f)
B={os.path.splitext(f)[0]:'data:image/%s;base64,'%('jpeg' if f.endswith('jpg') else f.split('.')[-1])+b64('bilder/'+f) for f in sorted(os.listdir(U+'bilder'))}
B['kart']='data:image/png;base64,'+b64('kart.png')
bil=re.search(r'window\.FORH=.*?;',r('bilder.js')).group(0)+'window.BILDER='+json.dumps(B)+';'; open('pub/bilder.js','w').write(bil)
subprocess.run([os.environ.get('ESBUILD','/home/user/fly/b/node_modules/.bin/esbuild'),U+'spill.js','--bundle','--format=iife','--minify','--outfile=ut.js','--log-level=error'],check=True)
h=r('index.html'); css=r('stil.css').replace('bilder/tittel.jpg',B['tittel']); ren=lambda s:s.replace('</script','<\\/script')
for a,b in [('<link rel="stylesheet" href="stil.css">','<style>'+css+'</style>'),('<script src="bilder.js"></script>','<script>'+bil+'</script>'),('<script src="kartdata.js"></script>','<script>'+ren(r('kartdata.js'))+'</script>'),('<script src="modeller.js"></script>','<script>'+r('modeller.js')+'</script>'),('<script type="module" src="spill.js"></script>','<script>'+ren(open('ut.js').read())+'</script>')]:
  assert h.count(a)==1,a; h=h.replace(a,b)
open('alt/index.html','w').write(h)
