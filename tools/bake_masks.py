"""Paints AO / definition / flush and hair / beard / brow masks into the body UV layout.
usage: python3 bake_masks.py <mpfb2 checkout> <out dir>   (run after build_body.py)"""
import sys,numpy as np
from PIL import Image,ImageFilter
MP,OUT=sys.argv[1:3]
z=np.load(OUT+'/../.bake.npz');pos,att,cov,sat=[z[k].astype(np.float32) if k!='cov' else z[k] for k in('pos','att','cov','satt')]
R=pos.shape[0]
def load(n): return np.asarray(Image.open(f'{MP}/src/mpfb/data/textures/mpfb_{n}.jpg').convert('L').resize((R,R)),np.float32)/255
lips,ears,lids,nails,toen,aur=[load(n) for n in('lips','ears','eyelids','fingernails','toenails','aureolae')]
x,y,zz=np.abs(pos[...,0]),pos[...,1],pos[...,2]
head=cov&(y>.67)&(np.abs(pos[...,0])<.12)
phi=np.degrees(np.arctan2(x,zz-.045))
ss=lambda a,b,t:(lambda k:k*k*(3-2*k))(np.clip((t-a)/(b-a),0,1))
line=np.interp(phi,[0,14,30,45,60,72,82,90,180],[.892,.893,.902,.893,.868,.826,.79,.775,.70])
hair=ss(-.003,.004,y-line)*np.where(phi>88,ss(.35,.6,sat),1)*(1-ss(.1,.4,ears))*head
up=np.interp(phi,[0,14,19,24,32,45,60,72,82,90],[.7685,.7685,.764,.757,.755,.765,.782,.797,.80,.78])
lo=np.interp(phi,[0,20,45,70,85,100,125],[.688,.690,.698,.712,.735,.76,.80])
beard=ss(-.002,.004,up-y)*ss(-.006,.006,y-lo)*(phi<100)*(1-ss(.05,.35,lips))*head*(1-ss(.1,.4,ears))
by=np.interp(x,[.010,.022,.038,.056],[.8425,.8455,.8495,.841]);bt=np.interp(x,[.010,.02,.04,.056],[.0036,.0044,.0034,.0010])
brow=np.clip(1-np.abs(y-by)/bt,0,1)**.6*ss(.008,.013,x)*(1-ss(.054,.059,x))*(zz>.08)*head
ao=np.clip(1-(1-att[...,0])*1.9,0,1); cav=np.clip(att[...,1]*.5+.5,0,1)
flush=np.clip(lips*1.0+ears*.25+aur*.75+(nails+toen)*.4+lids*.2,0,1)
def dil(im,n=14):
    im=im.copy();c=cov.copy()
    for _ in range(n):
        for ax,sh in((0,1),(0,-1),(1,1),(1,-1)):
            c2=np.roll(c,sh,ax);m=c2&~c;im[m]=np.roll(im,sh,ax)[m];c|=m
    return im
def save(n,chs,q):
    a=dil(np.stack(chs,-1)); im=Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)); im.save(f'{OUT}/{n}.webp',quality=q,method=6)
save('skinA',[ao,cav,flush],88);save('skinB',[hair,beard,brow],88)
