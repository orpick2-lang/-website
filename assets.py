from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.parse import quote
import io,json
from PIL import Image,ImageOps
from content import PROJECTS,GUIDES
base='https://www.by-p.com/wp-content/uploads/'
jobs={'logo':base+'2023/11/Logo-BY_new_V23-1.png','lilly-logo':base+'2025/12/ALL-LOGO-03-1-300x237.png','monday-logo':base+'2026/07/LOGO-MONDAY-300x116.png','ups-logo':base+'2026/09/BY_2026_UPS-LOGO-300x171.png','te va-logo':base+'2026/09/BY_2026_TEVA-LOGO-300x131.png','roche-logo':base+'2026/09/BY_2026_ROCHE-LOGO-300x134.png','sap-logo':base+'2026/09/BY_2026_SAP-LOGO-300x150.png'}
for fn,keys in [('/tmp/by-projects.json',PROJECTS),('/tmp/by-posts-all.json',GUIDES)]:
 for item in json.load(open(fn)):
  if item['slug'] in keys:
   media=item.get('_embedded',{}).get('wp:featuredmedia',[{}])[0]
   jobs[item['slug']]=media['source_url']
def download(task):
 key,url=task
 for _ in range(2):
  try:
   req=Request(quote(url,safe=":/%?=&+"),headers={'User-Agent':'Mozilla/5.0'})
   with urlopen(req,timeout=12) as r: data=r.read()
   im=ImageOps.exif_transpose(Image.open(io.BytesIO(data)))
   im.thumbnail((1440,1040) if not key.endswith('logo') else (290,140))
   im.save(Path('dist/assets',key.replace(' ','')+'.webp'),quality=84,method=4)
   return key, im.size
  except Exception as error: failure=error
 return key,str(failure)
with ThreadPoolExecutor(max_workers=12) as pool:
 for i in pool.map(download,jobs.items()):print(*i,flush=True)
