import sys;sys.path.insert(0,'.')
import numpy as np,body as B
from PIL import Image
from scipy.ndimage import gaussian_filter as gf,distance_transform_edt,zoom
T='sources/npm/ara3d-data/package/assets/textures/';OUT='../../assets/';R=2048
rd=lambda n:np.asarray(Image.open(T+n+'.jpg').convert('RGB')).astype(np.float64)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
cov=B.cov;x,y,z=np.abs(B.ref[...,0]),B.ref[...,1],B.ref[...,2]
inear=distance_transform_edt(~cov,return_distances=False,return_indices=True)
ext=lambda a:a[inear[0],inear[1]]
ss=lambda a,b,t:(lambda k:k*k*(3-2*k))(np.clip((t-a)/(b-a),0,1))
groin=ss(.135,.105,x)*ss(-.05,-.02,y)*ss(.175,.14,y)*cov
fz=np.load('face.npz');half=lambda a:a.reshape(R,2,R,2,*a.shape[2:]).mean((1,3))
fc=half(fz['c'].astype(np.float64)/255);fm=(half(fz['cv'].astype(np.float64))>.99)
A=np.asarray(Image.open(OUT+'skinA.webp').convert('RGB')).astype(float)/255;Bm=np.asarray(Image.open(OUT+'skinB.webp').convert('RGB')).astype(float)/255
def masked(a,m,s): 
    w=gf(m.astype(float),s);return np.stack([gf(a[...,k]*m,s)/np.maximum(w,1e-4) for k in range(3)],-1)
def build(name,keep,out,ka):
    c=lin(rd(name)); g=groin[...,None]
    m=cov&(groin<.02); ii=distance_transform_edt(~m,return_distances=False,return_indices=True); fl_=c[ii[0],ii[1]]; fl_=np.stack([gf(fl_[...,k],22) for k in range(3)],-1); c=c*(1-g)+fl_*g
    tor=cov&(y>.2)&(y<.6)&(x<.17); med=np.median(c[tor],0); rel=c/med; print(name,med)
    return rel
L=build('skin_young_caucasian_male_bare',None,'skinC',.42);Dk=build('skin_young_african_male_bare',None,'skinD',.22);M=build('skin_middleage_caucasian_male_bare',None,'',.4)
L=L*.6+M*.4
# scan colour detail: local contrast of the scanned head, without brows, lips, eyes or beard shadow
fl=lin(np.clip(fc,0,1));ok=fm.astype(float);low=masked(fl,fm,14);hi=np.where(fm[...,None],fl/np.maximum(low,1e-3),1);vlow=masked(fl,fm,80);mid=np.where(fm[...,None],low/np.maximum(vlow,1e-3),1)
brow=gf(np.maximum(Bm[...,2],0),7);eye=np.exp(-(((x-.031)/.026)**2+((y-.822)/.016)**2)**2)*(z>.08)*cov;lip=np.exp(-((x/.032)**2+((y-.749)/.014)**2)**2)*(z>.08)*cov
w=np.clip(1-np.clip(brow*3,0,1)-eye-lip,0,1)*gf(ok,8)*ss(.70,.725,y);beard=np.clip(gf(Bm[...,1],4),0,1);w1=w*(1-.75*beard)
L=L*(1+(hi-1)*(w1*1.1)[...,None])*(1+(mid-1)*(w1*.55)[...,None])
Dk=Dk*(1+(hi-1)*(w1*.6)[...,None])
L*=1-.55*np.clip(lip,0,1)[...,None]*np.array([.0,.45,.42])*(A[...,2:3]>.3)
# body photo detail is soft: give freckles, blotches
rg=np.random.default_rng(3);n=lambda s:(lambda a:a/a.std())(gf(rg.normal(size=(R,R)),s))
mel=n(2.2);sp=np.clip(mel-2.5,0,1.4);sun=ss(.38,.6,y)*ss(.02,.2,x)*.8+ss(.45,.65,y)*.4;L*=1-(sp*sun*.32)[...,None]*np.array([.6,1.,1.15]);L*=1+(n(7)*.020+n(24)*.030)[...,None]*np.array([.4,1.,1.1]);Dk*=1+(n(7)*.03+n(24)*.04)[...,None]
def save(rel,k,out,q=90): 
    a=ext(np.clip(rel*k,0,1));Image.fromarray((srgb(a)*255+.5).clip(0,255).astype(np.uint8)).save(OUT+out,quality=q,method=6)
save(L,.42,'skinC.webp');save(Dk,.22,'skinD.webp',88)
# ---- relief -> tangent space normals
r=np.load('relief.npz');H=r['u']+r['g']+r['v'];H=H*ss(.80,.74,y)
ph=lambda n:(lambda l:l-gf(l,9))(np.log(np.maximum(lin(rd(n)).mean(-1),1e-3)))
crease=ext(np.where(cov,.5*ph('skin_middleage_caucasian_male_bare')+.5*ph('skin_young_caucasian_male_bare'),0));hf=ss(.72,.69,y)
H=H+np.clip(crease,-.35,.25)*.0011*hf*(1-gf(groin,6))
fd=half(np.asarray(fz['d'],float));H=H+np.where(fm,fd,0)*.0034*ss(.69,.72,y)*(1-ss(.055,.075,x)*ss(.835,.80,y)*ss(.02,.0,abs(z-.05)-.03))*(y<.93)
H=ext(H);p,nn=B.posmap(B.P,B.N);e=lambda a:ext(a)
def tan(H,p,n,amp=1):
    du=np.gradient(p,axis=1);dv=np.gradient(p,axis=0);hu=np.gradient(H,axis=1);hv=np.gradient(H,axis=0);lu=np.linalg.norm(du,axis=-1);T=du-n*(du*n).sum(-1,keepdims=True);tl=np.linalg.norm(T,axis=-1,keepdims=True);T=T/np.maximum(tl,1e-12);Bt=np.cross(n,T);s=np.sign((dv*Bt).sum(-1));a=np.maximum((du*T).sum(-1),1e-9);b=(dv*T).sum(-1);c=(dv*Bt).sum(-1);c=np.where(abs(c)<1e-9,1e-9,c);gx=hu/a;gy=(hv-gx*b)/c
    nx=-gx*amp;ny=-gy*amp;l=np.hypot(nx,ny);k=np.minimum(1,1.6/np.maximum(l,1e-6));return nx*k,ny*k,s
nx,ny,s=tan(H,p,nn);print('hand',np.unique(s[cov],return_counts=True),'slope pct',np.percentile(np.hypot(nx,ny)[cov],[50,90,99]))
nz=1/np.sqrt(1+nx*nx+ny*ny);nx*=nz;ny*=nz
bad=~cov;nx[bad]=0;ny[bad]=0;nx,ny=ext(nx),ext(ny);cv=np.clip(.5+ (gf(H,.8)-gf(H,7))/.0032,0,1)
Image.fromarray((np.stack([nx*.5+.5,ny*.5+.5,cv],-1)*255+.5).clip(0,255).astype(np.uint8)).save(OUT+'skinN.jpg',quality=91,subsampling=0,optimize=True)
# ---- the face at full scan resolution: window x 3072..4096, y 1088..3136 of a 4096 map
D=fz['d'].astype(np.float64)[1088:3136,3072:4096];cvv=fz['cv'][1088:3136,3072:4096];P4,N4=B.posmap(B.P,B.N,R=4096);P4=P4[1088:3136,3072:4096];N4=N4[1088:3136,3072:4096]
i4=distance_transform_edt(~cvv,return_distances=False,return_indices=True);x4,y4=np.abs(P4[...,0]),P4[...,1];ear=ss(.062,.072,x4)*ss(.845,.83,y4)
H4=np.where(cvv,D,0)*.0044*(1-ear);H4=H4[i4[0],i4[1]];ax,ay,_=tan(H4,P4,N4);ax[~cvv]=0;ay[~cvv]=0;q=1/np.sqrt(1+ax*ax+ay*ay);ax*=q;ay*=q;ax=ax[i4[0],i4[1]];ay=ay[i4[0],i4[1]]
print('face slopes',np.percentile(np.hypot(ax,ay)[cvv],[50,90,99]))
pore=np.clip(.5+(H4-gf(H4,5))/.00055,0,1)
Image.fromarray((np.stack([ax*.5+.5,ay*.5+.5,pore],-1)*255+.5).clip(0,255).astype(np.uint8)).save(OUT+'faceN.jpg',quality=88,subsampling=0,optimize=True)
# ---- a tile of plain skin for the rest of the body
dis=np.asarray(Image.open('sources/lps/Infinite-Level_02_Disp_NoSmoothUV-4096.jpg').convert('L')).astype(float)/255;hp=dis-gf(dis,7);n_=640;bestp=None
for yy in range(300,3600,160):
    for xx in range(150,3400,160):
        w=hp[yy:yy+n_,xx:xx+n_];k=np.abs(w).max()/w.std()
        if .004<w.std() and (bestp is None or k<bestp[0]): bestp=(k,yy,xx,w.std())
print('tile',bestp);_,yy,xx,_=bestp;w=hp[yy:yy+n_,xx:xx+n_];m=128;t=w[:512,:512].copy();a=np.linspace(0,1,m);a=np.sqrt(a)
t[:,:m]=t[:,:m]*a+w[:512,512:640]*np.sqrt(1-a**2);w2=w[512:640,:512].copy();w2[:,:m]=w2[:,:m]*a+w[512:640,512:640]*np.sqrt(1-a**2);t[:m]=t[:m]*a[:,None]+w2*np.sqrt(1-a**2)[:,None]
t=t/t.std();dx=(np.roll(t,-1,1)-np.roll(t,1,1))/2;dy=(np.roll(t,-1,0)-np.roll(t,1,0))/2;sc=.30/np.percentile(np.hypot(dx,dy),90);o=np.stack([.5-dx*sc*.5,.5-dy*sc*.5,.5+t*.16],-1);Image.fromarray((o*255).clip(0,255).astype(np.uint8)).save(OUT+'poreN.jpg',quality=90,subsampling=0)
np.save('H.npy',H)
