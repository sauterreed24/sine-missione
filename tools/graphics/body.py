import json,numpy as np
A='../../assets/'
h=json.load(open(A+'body.json')); buf=open(A+'body.bin','rb').read()
def ch(k):
    c=h['chunks'][k]; return np.frombuffer(buf,dtype=c['t'],count=c['n'],offset=c['o']).astype(np.float64 if 's' in c else np.int64)*(c.get('s',1*32767)/32767)
src=ch('src').astype(int);idx=ch('idx').astype(int);uv=ch('uv').reshape(-1,2)/65535.
def shape(sex='male',**w):
    P=ch(sex+'.base').copy()
    for k,v in w.items(): P+=ch(f'{sex}.{k}')*v
    return P.reshape(-1,3)
def nrm(Pb,t):
    N=np.zeros_like(Pb); a,b,c=Pb[t[:,0]],Pb[t[:,1]],Pb[t[:,2]]; f=np.cross(b-a,c-a)
    for k in range(3): np.add.at(N,t[:,k],f)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
nbt=h['ranges']['body'][1]; tri=idx[:nbt].reshape(-1,3)
PB=shape(muscle=.95,ripped=.9); NB=nrm(PB,src[tri]); P=PB[src]; N=NB[src]
z=np.load('../../.bake.npz'); R=z['pos'].shape[0]; cov=z['cov']; ref=z['pos']
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
P0=shape(muscle=1.0); J={n:np.array(j) for n,j in zip(h['bones']+h['extra'],[None]*99)}
def joints(sex,**w):
    j=np.array(h['joints'][sex+'.base'],float)
    for k,v in w.items(): j=j+np.array(h['joints'][f'{sex}.{k}'],float)*v
    return {n:j[i] for i,n in enumerate(h['bones']+h['extra'])}
J=joints('male',muscle=1.0)
_m=trimesh.Trimesh(P0,src[tri],process=False); _r=RayMeshIntersector(_m)
def cast(o,d):
    o=np.asarray(o,float);d=np.asarray(d,float);loc,i,_=_r.intersects_location(o[None],d[None],multiple_hits=False)
    return loc[0] if len(loc) else None
def view(az,hh,y):
    a=np.radians(az);f=np.array([np.sin(a),0,np.cos(a)]);r=np.array([np.cos(a),0,-np.sin(a)])
    for k in range(60):
        for dh,dy in((0,0),(-1,0),(1,0),(0,-1),(0,1)):
            p=cast(r*(hh+dh*k*.002)+np.array([0,y+dy*k*.002,0])+f*2,-f)
            if p is not None: return p
    raise Exception((az,hh,y))
f=lambda x,y:view(0,x,y); b=lambda x,y:view(180,-x,y)
def limb(js,t,th):
    i=int(np.clip(np.floor(t),0,len(js)-2)); a,c=js[i],js[i+1]; ax=c+(0)-a; q=a+ax*(t-i); ax=ax/np.linalg.norm(ax)
    F=np.array([0,0,1.]);F=F-ax*(F@ax);F/=np.linalg.norm(F);S=np.cross(ax,F); S*=np.sign(S[0]) or 1
    r=np.radians(th);d=F*np.cos(r)+S*np.sin(r); 
    # inside out: find last skin hit nearest the axis
    loc,_,_=_r.intersects_location((q)[None],d[None],multiple_hits=True)
    if len(loc)==0: raise Exception((t,th))
    k=np.linalg.norm(loc-q,axis=1); return loc[k.argmin()]
A=lambda t,th:limb([J['upperarm_l'],J['lowerarm_l'],J['hand_l']],t,th)
L=lambda t,th:limb([J['thigh_l'],J['calf_l'],J['foot_l']],t,th)
def normals(H):
    """object-space normals of the surface displaced by H (metres), from the uv position map of the shown body"""
    global _pm
    try: _pm
    except NameError: _pm=posmap(P,N)
    p,n=_pm; du=np.gradient(p,axis=1);dv=np.gradient(p,axis=0); hu=np.gradient(H,axis=1)[...,None];hv=np.gradient(H,axis=0)[...,None]
    c1=np.cross(dv,n);c2=np.cross(n,du);det=(du*c1).sum(-1,keepdims=True); s=np.sign(det); g=s*(hu*c1+hv*c2); m=np.abs(det)*n-g
    l=np.linalg.norm(m,axis=-1,keepdims=True); return np.where(l>1e-14,m/np.maximum(l,1e-14),n)
def posmap(Pv,Nv,R=R):
    out=np.zeros((R,R,3));on=np.zeros((R,R,3));U=uv*[R,R];U[:,1]=R-U[:,1];ins=np.full((R,R),-9.)
    for t in tri:
        p=U[t];x0,y0=np.floor(p.min(0)).astype(int)-1;x1,y1=np.ceil(p.max(0)).astype(int)+1;x0=max(x0,0);y0=max(y0,0);x1=min(x1,R-1);y1=min(y1,R-1)
        if x1<=x0 or y1<=y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);a,b_,c=p;den=(b_[1]-c[1])*(a[0]-c[0])+(c[0]-b_[0])*(a[1]-c[1])
        if abs(den)<1e-9: continue
        l0=((b_[1]-c[1])*(X-c[0])+(c[0]-b_[0])*(Y-c[1]))/den;l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;l2=1-l0-l1
        m=(l0>-.12)&(l1>-.12)&(l2>-.12)
        if not m.any(): continue
        W=np.stack([l0[m],l1[m],l2[m]],1);ys=(Y[m]-.5).astype(int);xs=(X[m]-.5).astype(int);k=W.min(1);z=k>ins[ys,xs];W=W[z];ys=ys[z];xs=xs[z];ins[ys,xs]=k[z];out[ys,xs]=W@Pv[t];on[ys,xs]=W@Nv[t]
    on/=np.maximum(np.linalg.norm(on,axis=-1,keepdims=True),1e-9);return out,on
