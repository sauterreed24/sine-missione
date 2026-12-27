"""Heightmap for the tour map from AWS Terrain Tiles (terrarium) + Natural Earth rivers.
R,G: elevation 16 bit (metres+11000), B: rivers. usage: build_map.py <cache> <out>"""
import sys,os,math,json,subprocess,io
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from concurrent.futures import ThreadPoolExecutor
C,OUT=sys.argv[1:3];os.makedirs(C,exist_ok=True)
Z=6;W=E=None
LON0,LON1,LAT0,LAT1=-13.5,43.5,25.5,57.5
n=2**Z
tx=lambda lo:(lo+180)/360*n
ty=lambda la:(1-math.log(math.tan(math.radians(la))+1/math.cos(math.radians(la)))/math.pi)/2*n
X0,X1,Y0,Y1=tx(LON0),tx(LON1),ty(LAT1),ty(LAT0)
def get(a):
    x,y=a;f=f'{C}/{Z}_{x}_{y}.png'
    if not os.path.exists(f): subprocess.run(['curl','-sf','--retry','3','-o',f,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png'],check=True)
    return a,np.asarray(Image.open(f).convert('RGB'),np.float32)
xs=range(int(X0),int(X1)+1);ys=range(int(Y0),int(Y1)+1)
big=np.zeros((len(ys)*256,len(xs)*256),np.float32)
with ThreadPoolExecutor(12) as ex:
    for (x,y),a in ex.map(get,[(x,y) for x in xs for y in ys]):
        big[(y-ys[0])*256:(y-ys[0]+1)*256,(x-xs[0])*256:(x-xs[0]+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
px=lambda lo,la:((tx(lo)-xs[0])*256,(ty(la)-ys[0])*256)
a,b=px(LON0,LAT1);c,d=px(LON1,LAT0)
Wd=1792;Hd=round(Wd*(d-b)/(c-a))
crop=Image.fromarray(big).crop((int(a),int(b),int(c),int(d))).resize((Wd,Hd),Image.LANCZOS)
h=np.asarray(crop)
h=h.copy()
# dry basins that lie under sea level but are not sea: Qattara, the Tunisian chotts, Faiyum
def dry(lo0,lo1,la0,la1):
    x0,y0=px(lo0,la1);x1,y1=px(lo1,la0);k=Wd/(c-a);sl=np.s_[int((y0-b)*k):int((y1-b)*k),int((x0-a)*k):int((x1-a)*k)];h[sl]=np.maximum(h[sl],6)
dry(24.5,30.3,28.0,30.65);dry(6.2,9.4,33.2,34.9);dry(19,24,28,30.0);dry(30.2,31.2,29,29.8)
rv=Image.new('L',(Wd*2,Hd*2));dr=ImageDraw.Draw(rv)
f=C+'/rivers.json'
if not os.path.exists(f): subprocess.run(['curl','-sfL','-o',f,'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_rivers_lake_centerlines.geojson'],check=True)
for ft in json.load(open(f))['features']:
    g=ft['geometry'];r=ft['properties'].get('scalerank',5)
    if not g: continue
    for ln in (g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]):
        p=[((px(lo,la)[0]-a)/(c-a)*Wd*2,(px(lo,la)[1]-b)/(d-b)*Hd*2) for lo,la in ln if -80<la<80]
        if len(p)>1: dr.line(p,fill=255,width=max(1,int(5-r*.6)),joint='curve')
rv=np.asarray(rv.resize((Wd,Hd),Image.LANCZOS))
e=np.clip(np.round((h+11000)*4),0,65535).astype(np.uint32)
Image.fromarray(np.stack([e>>8,e&255,rv],-1).astype(np.uint8)).save(OUT+'/dem.png',optimize=True)
json.dump(dict(lon0=LON0,lon1=LON1,lat0=LAT0,lat1=LAT1,w=Wd,h=Hd),open(OUT+'/dem.json','w'))
print(Wd,Hd,h.min(),h.max())
s=np.clip(np.where(h>0,.35+h/3500*.6,.25+h/12000),0,1);Image.fromarray((s*255).astype(np.uint8)).resize((Wd//2,Hd//2)).save(C+'/pv.png')
