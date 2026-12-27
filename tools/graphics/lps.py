import trimesh,numpy as np
from PIL import Image
G='sources/lps/'
s=trimesh.load(G+'LeePerrySmith.glb',process=False); m=s.to_geometry() if hasattr(s,'to_geometry') else s.dump(concatenate=True)
V=np.array(m.vertices);F=np.array(m.faces);UV=np.array(m.visual.uv)
if __name__=='__main__':
    print(V.shape,F.shape,V.min(0),V.max(0),UV.min(0),UV.max(0))
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    col=np.asarray(Image.open(G+'Map-COL.jpg').convert('RGB'))/255.;dis=np.asarray(Image.open(G+'Infinite-Level_02_Disp_NoSmoothUV-4096.jpg').convert('L'))/255.;print(col.shape,dis.shape,dis.mean(),dis.std())
    c=(V.max(0)+V.min(0))/2;h=(V.max(0)-V.min(0)).max()*.55
    out=[]
    for tex in(col,np.repeat(dis[...,None],3,2)):
      for az in(0,90):
        n=900;X,Y=np.meshgrid(np.linspace(-h,h,n),np.linspace(h,-h,n));a=np.radians(az);f=np.array([np.sin(a),0,np.cos(a)]);r=np.array([np.cos(a),0,-np.sin(a)])
        o=(c+r*X[...,None]+np.array([0,1,0])*Y[...,None]+f*h*4).reshape(-1,3);R_=RayMeshIntersector(trimesh.Trimesh(V,F,process=False));loc,i,t=R_.intersects_location(o,np.tile(-f,(len(o),1)),multiple_hits=False)
        b=trimesh.triangles.points_to_barycentric(V[F[t]],loc);u=(UV[F[t]]*b[...,None]).sum(1);H,W=tex.shape[:2];im=np.zeros((n*n,3));im[i]=tex[np.clip((u[:,1]%1*H),0,H-1).astype(int) if 0 else np.clip(((1-u[:,1])*H),0,H-1).astype(int),np.clip(u[:,0]*W,0,W-1).astype(int)];im=im.reshape(n,n,3)
        for g in np.arange(-10,10,.5):
            k=int((g-(c[1]-h))/(2*h)*n)
            if 0<k<n: im[n-1-k]=im[n-1-k]*.6+[.1,.3,.4]
            k=int((g-(c@r-h))/(2*h)*n)
            if 0<k<n: im[:,k]=im[:,k]*.6+[.1,.3,.4]
        out.append(im)
    Image.fromarray((np.concatenate(out,1)*255).astype(np.uint8)).save('lps.jpg',quality=85)
