import sys;sys.path.insert(0,'.')
import numpy as np,body as B,trimesh
from PIL import Image
from lps import V,F,UV,G
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as gf,map_coordinates
K=859/1024
def L3(px,py):
    u=np.array([px/859,py/859]);t=UV[F];a,b,c=t[:,0],t[:,1],t[:,2];d=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1]);d=np.where(abs(d)<1e-12,1e-12,d)
    l0=((b[:,1]-c[:,1])*(u[0]-c[:,0])+(c[:,0]-b[:,0])*(u[1]-c[:,1]))/d;l1=((c[:,1]-a[:,1])*(u[0]-c[:,0])+(a[:,0]-c[:,0])*(u[1]-c[:,1]))/d;m=np.minimum(np.minimum(l0,l1),1-l0-l1);k=m.argmax();return l0[k]*V[F[k,0]]+l1[k]*V[F[k,1]]+(1-l0-l1)[k]*V[F[k,2]]
f=B.f;P0=B.P
from trimesh.ray.ray_pyembree import RayMeshIntersector
rm=RayMeshIntersector(trimesh.Trimesh(B.P,B.tri,process=False))
def hit(o,d): l,_,_=rm.intersects_location(np.array([o],float),np.array([d],float),multiple_hits=False);return l[0]
fr=lambda x,y:hit([x,y,2],[0,0,-1]); sd=lambda s,z,y:hit([s*2,y,z],[-s,0,0])
pairs=[((345,252),fr(-.047,.819)),((388,254),fr(-.0165,.8165)),((468,254),fr(.0165,.8165)),((510,252),fr(.047,.819)),((428,338),fr(0,.790)),((395,335),fr(-.0165,.781)),((461,335),fr(.0165,.781)),((428,358),fr(0,.7705)),((379,402),fr(-.024,.7495)),((474,402),fr(.024,.7495)),((428,385),fr(0,.7585)),((428,416),fr(0,.739)),((428,421),fr(0,.7345)),((428,252),fr(0,.825)),((238,330),sd(-1,.057,.799)),((618,330),sd(1,.057,.799)),((201,258),sd(-1,.050,.828)),((655,258),sd(1,.050,.828)),((221,405),sd(-1,.055,.7775)),((635,405),sd(1,.055,.7775)),((428,505),fr(0,.7125))]
S=np.array([p for _,p in pairs]);T=np.array([L3(*q) for q,_ in pairs])
# lps faces left/right check
M=np.c_[S,np.ones(len(S))];A,_,_,_=np.linalg.lstsq(M,T,rcond=None);r=T-M@A;print('affine res',np.linalg.norm(r,axis=1).round(2),'scale',np.linalg.svd(A[:3])[1])
rb=RBFInterpolator(S,r,smoothing=1e-3,kernel='thin_plate_spline')
hv=np.unique(B.tri[(B.P[B.tri][:,:,1].min(1)>.69)&(abs(B.P[B.tri][:,:,0]).max(1)<.1)]);Q=B.P[hv];W=np.c_[Q,np.ones(len(Q))]@A+rb(Q)
LM=trimesh.Trimesh(V,F,process=False);sp=trimesh.sample.sample_surface(LM,400000,seed=1);sn=LM.face_normals[sp[1]];tr=cKDTree(sp[0])
N=B.N[hv]@np.linalg.inv(A[:3]).T;N/=np.linalg.norm(N,axis=1,keepdims=True)
kt=cKDTree(W);d_,nb=kt.query(W,k=24)
for it in range(12):
    d,i=tr.query(W,k=6);ok=(sn[i]*N[:,None]).sum(-1)>.35;j=np.where(ok.any(1),ok.argmax(1),0);tg=sp[0][i[np.arange(len(W)),j]];dv=(tg-W)*ok.any(1)[:,None];w=ok.any(1).astype(float)
    sm=(dv[nb].sum(1)+0)/np.maximum(w[nb].sum(1),1)[:,None];W=W+sm
d,i=tr.query(W);print('fit',np.percentile(d,[50,90,99]))
full=np.full((len(B.P),3),np.nan);full[hv]=W
dis=np.asarray(Image.open(G+'Infinite-Level_02_Disp_NoSmoothUV-4096.jpg').convert('L')).astype(np.float32)/255;hp=dis-gf(dis,14)
col=np.asarray(Image.open(G+'Map-COL.jpg').convert('RGB')).astype(np.float32)/255
# rasterise the warped position into our uv, then look the scan up there
hm=np.isin(B.tri,hv).all(1);trs=B.tri;R=4096
from numpy import newaxis as nx
pm=np.zeros((R,R,3),np.float32);best=np.full((R,R),-9.,np.float32);U=B.uv*[R,R];U[:,1]=R-U[:,1]
for t in trs[hm]:
    p=U[t];x0,y0=np.floor(p.min(0)).astype(int)-1;x1,y1=np.ceil(p.max(0)).astype(int)+1;X,Y=np.meshgrid(np.arange(max(x0,0),min(x1,R-1)+1)+.5,np.arange(max(y0,0),min(y1,R-1)+1)+.5);a,b,c=p;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(den)<1e-9: continue
    l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den;l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;k=np.minimum(np.minimum(l0,l1),1-l0-l1);m=k>-.1;ys=(Y[m]-.5).astype(int);xs=(X[m]-.5).astype(int);k=k[m];z=k>best[ys,xs];ys,xs=ys[z],xs[z];best[ys,xs]=k[z];w=np.stack([l0[m][z],l1[m][z],1-l0[m][z]-l1[m][z]],1);pm[ys,xs]=w@full[t]
cv=best>-5;q=pm[cv];dd,ii=tr.query(q);fi=sp[1][ii];cp=q-((q-V[F[fi,0]])*LM.face_normals[fi]).sum(1,keepdims=True)*LM.face_normals[fi];bc=trimesh.triangles.points_to_barycentric(V[F[fi]],cp);bc=np.clip(bc,0,1);bc/=bc.sum(1,keepdims=True);uu=(UV[F[fi]]*bc[...,nx]).sum(1)
def samp(im,uu): h,w=im.shape[:2];return map_coordinates(im,[uu[:,1]*h-.5,uu[:,0]*w-.5],order=1,mode='nearest')
D=np.zeros((R,R),np.float32);D[cv]=samp(hp,uu);C=np.zeros((R,R,3),np.float32)
for k in range(3): C[cv,k]=samp(col[...,k],uu)
q_=np.zeros((R,R),np.float32);q_[cv]=dd;np.savez_compressed('face.npz',d=D,c=(C*255).astype(np.uint8),cv=cv,q=q_)
x0,x1,y0,y1=2550,4096,700,3500
o=np.concatenate([(C[y0:y1:3,x0:x1:3]*255).astype(np.uint8),np.repeat((np.clip(D[y0:y1:3,x0:x1:3]*9+.5,0,1)*255).astype(np.uint8)[...,None],3,2)],1);Image.fromarray(np.rot90(o)).save('face.jpg')
