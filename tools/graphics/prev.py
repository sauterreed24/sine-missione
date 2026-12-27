"""ray-traced preview of the reference body with a height map. usage: prev.py height.npy out.jpg [mode] [views]"""
import sys,numpy as np,trimesh
from PIL import Image
from trimesh.ray.ray_pyembree import RayMeshIntersector
sys.path.insert(0,'.')
import body as B
def shade(H,views,out,W=760,Hh=1000,grid=False,box=None,col=None,amp=1.0):
    P,N,tri,uv=B.P,B.N,B.tri,B.uv; m=trimesh.Trimesh(P,tri,process=False); r=RayMeshIntersector(m); ims=[]
    nm=B.normals(H*amp) if H is not None else None
    for az in views:
        x0,x1,y0,y1=box or (-.5,.5,-.86,.92); asp=(x1-x0)/(y1-y0); w=int(Hh*asp)
        X,Y=np.meshgrid(np.linspace(x0,x1,w),np.linspace(y1,y0,Hh)); a=np.radians(az); f=np.array([np.sin(a),0,np.cos(a)]); rt=np.array([np.cos(a),0,-np.sin(a)])
        o=rt*X[...,None]+np.array([0,1,0])*Y[...,None]+f*2; o=o.reshape(-1,3); d=np.tile(-f,(len(o),1))
        loc,ir,it=r.intersects_location(o,d,multiple_hits=False); img=np.full((Hh*w,3),.16)
        t=tri[it]; bc=trimesh.triangles.points_to_barycentric(P[t],loc); u=(uv[t]*bc[...,None]).sum(1); n=(N[t]*bc[...,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True)
        px=np.clip((u[:,0]*B.R),0,B.R-1).astype(int);py=np.clip(((1-u[:,1])*B.R),0,B.R-1).astype(int)
        if nm is not None: n=nm[py,px]
        L=rt*-.55+np.array([0,.62,0])+f*.45; L/=np.linalg.norm(L); L2=rt*.8+f*.1+np.array([0,.1,0]);L2/=np.linalg.norm(L2)
        dif=np.clip(n@L,0,1)*.95+np.clip(n@L2,0,1)*.18+.10; hv=L+f; hv/=np.linalg.norm(hv); sp=np.clip(n@hv,0,1)**40*.25
        c=np.array([.80,.58,.46]) if col is None else (col[py,px]/255.)**2.2
        img[ir]=(dif[:,None]*c+sp[:,None])**(1/2.2)
        img=img.reshape(Hh,w,3)
        if grid:
            for g in np.arange(-1,1,.1):
                for q,ax,lo,hi,sz in((g,1,x0,x1,w),(g,0,y0,y1,Hh)):
                    if lo<g<hi:
                        k=int((g-lo)/(hi-lo)*(sz-1)); k=k if ax==1 else Hh-1-k; c=(1,.2,.2) if abs(g)<1e-6 else (.2,.6,1)
                        if ax==1: img[:,k]=img[:,k]*.5+np.array(c)*.5
                        else: img[k]=img[k]*.5+np.array(c)*.5
        ims.append(img)
    Image.fromarray((np.clip(np.concatenate(ims,1),0,1)*255).astype(np.uint8)).save(out,quality=90)
