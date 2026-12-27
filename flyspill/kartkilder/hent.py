import os,sys,time
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, pyarrow.parquet as pq
from urllib.parse import urlparse
P=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=P,**({'tls_ca_file_path':os.path.expanduser('~/.ccr/ca-bundle.crt')} if P else {}))
X0,X1,Y0,Y1=10.7205,10.7575,59.9145,59.9375
th,ty=sys.argv[1].split('/'); t=time.time()
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}/',filesystem=s3,format='parquet')
f=(pc.field('bbox','xmin')<X1)&(pc.field('bbox','xmax')>X0)&(pc.field('bbox','ymin')<Y1)&(pc.field('bbox','ymax')>Y0)
T=d.to_table(filter=f); pq.write_table(T,f'{ty}.parquet'); print(ty,T.num_rows,round(time.time()-t),T.column_names)
