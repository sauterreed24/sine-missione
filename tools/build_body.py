"""Builds assets/body.bin + body.json + skin mask textures from the CC0 MakeHuman base mesh.
usage: python3 build_body.py <makehuman checkout> <mpfb2 checkout> <out dir>"""
import sys, json, gzip, os
import numpy as np
from PIL import Image, ImageFilter
MH, MP, OUT = sys.argv[1:4]
D = MH + '/makehuman/data/'
T = D + 'targets/'
V=[];VT=[];groups={};cur=None;ALLF=[]
for line in open(D+'3dobjs/base.obj'):
    p=line.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g': cur=p[1]; groups.setdefault(cur,[])
    elif p[0]=='f': groups[cur].append([[int(a)-1 if a else -1 for a in q.split('/')[:2]] for q in p[1:]]); ALLF.append(groups[cur][-1])
V=np.array(V);VT=np.array(VT);NV=len(V)
def target(path):
    d=np.zeros((NV,3))
    for l in open(T+path):
        if l.startswith('#') or not l.strip(): continue
        a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
mac='macrodetails/'
def uni(s,m,w): return target(f'{mac}universal-{s}-young-{m}muscle-{w}weight.target')
def prop(s,m,w): return target(f'{mac}proportions/{s}-young-{m}muscle-{w}weight-idealproportions.target')
abs_={}
for s in ('male','female'):
    base=V+target(f'{mac}caucasian-{s}-young.target')+uni(s,'average','average')+0.6*prop(s,'average','average')
    if s=='female':
        base+=target('breast/female-young-maxmuscle-averageweight-mincup-maxfirmness.target')
    M={'base':base}
    M['muscle']=uni(s,'max','average')+0.6*prop(s,'max','average')-uni(s,'average','average')-0.6*prop(s,'average','average')
    M['heavy']=uni(s,'max','max')-uni(s,'max','average')
    M['lean']=uni(s,'max','min')-uni(s,'max','average')
    M['african']=target(f'{mac}african-{s}-young.target')-target(f'{mac}caucasian-{s}-young.target')
    M['asian']=target(f'{mac}asian-{s}-young.target')-target(f'{mac}caucasian-{s}-young.target')
    M['old']=(uni(s,'max','average')*0+target(f'{mac}caucasian-{s}-old.target')-target(f'{mac}caucasian-{s}-young.target'))
    abs_[s]=M
# 'ripped': sharpen the muscular surface along its normals, leaving head, hands and feet alone
import scipy.sparse as sp
bf=np.array([[a[0] for a in (f if len(f)==4 else f+[f[-1]])] for f in groups['body']])
e=np.concatenate([bf[:,[0,1]],bf[:,[1,2]],bf[:,[2,3]],bf[:,[3,0]]]);e=np.concatenate([e,e[:,::-1]])
Ad=sp.csr_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(NV,NV));Ad.data[:]=1;dg=np.maximum(np.asarray(Ad.sum(1)).ravel(),1);Lm=sp.diags(1/dg)@Ad
for s in abs_:
    P=abs_[s]['base']+abs_[s]['muscle'];sm=P.copy()
    for _ in range(14): sm=np.where(dg[:,None]>1,Lm@sm,sm)
    fn=np.cross(P[bf[:,2]]-P[bf[:,0]],P[bf[:,3]]-P[bf[:,1]]);N=np.zeros((NV,3))
    for k in range(4): np.add.at(N,bf[:,k],fn)
    N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    d=((P-sm)*N).sum(1);d=Lm@d;d=np.clip(d,-.16,.10)
    x,y=np.abs(P[:,0]),P[:,1];m=np.clip((6.6-y)/.7,0,1)*np.clip((y+7.3)/.8,0,1)*np.clip((4.35-x)/.4,0,1)
    m*=1-np.clip((1.3-x)/.4,0,1)*np.clip((y-(-.6))/.5,0,1)*np.clip((.9-y)/.4,0,1)
    if s=='female': m*=.6*(1-.8*((y>2.6)&(y<4.6)&(P[:,2]>.2)))
    abs_[s]['ripped']=N*(d*m)[:,None]*1.25
def both(p): return target(p.replace('*','l'))+target(p.replace('*','r'))
face={
 'noseW':('nose/nose-scale-horiz-decr','nose/nose-scale-horiz-incr'),
 'noseL':('nose/nose-scale-depth-decr','nose/nose-scale-depth-incr'),
 'noseHump':('nose/nose-hump-decr','nose/nose-hump-incr'),
 'noseV':('nose/nose-scale-vert-decr','nose/nose-scale-vert-incr'),
 'jawW':('chin/chin-width-decr','chin/chin-width-incr'),
 'jawB':('chin/chin-bones-decr','chin/chin-bones-incr'),
 'chinH':('chin/chin-height-decr','chin/chin-height-incr'),
 'chinP':('chin/chin-prominent-decr','chin/chin-prominent-incr'),
 'cheek':('cheek/*-cheek-bones-decr','cheek/*-cheek-bones-incr'),
 'cheekV':('cheek/*-cheek-volume-decr','cheek/*-cheek-volume-incr'),
 'brow':('eyebrows/eyebrows-trans-up','eyebrows/eyebrows-trans-down'),
 'browD':('forehead/forehead-nubian-decr','forehead/forehead-nubian-incr'),
 'eyeS':('eyes/*-eye-scale-decr','eyes/*-eye-scale-incr'),
 'eyeT':('eyes/*-eye-corner2-down','eyes/*-eye-corner2-up'),
 'lips':('mouth/mouth-scale-vert-decr','mouth/mouth-scale-vert-incr'),
 'mouthW':('mouth/mouth-scale-horiz-decr','mouth/mouth-scale-horiz-incr'),
 'headW':('head/head-scale-horiz-decr','head/head-scale-horiz-incr'),
 'headSq':('head/head-oval','head/head-square'),
 'neckW':('neck/neck-scale-horiz-decr','neck/neck-scale-horiz-incr'),
 'age':('head/head-age-decr','head/head-age-incr'),
}
FM={k:(both(a+'.target'),both(b+'.target')) if '*' in a else (target(a+'.target'),target(b+'.target')) for k,(a,b) in face.items()}
u='expression/units/caucasian/'
def U(n): return target(u+n+'.target')
EX={
 'blink':U('eye-left-closure')+U('eye-right-closure'),
 'snarl':0.9*(U('eyebrows-left-down')+U('eyebrows-right-down'))+0.8*U('nose-compression')+0.7*U('mouth-upward-retraction')+0.5*(U('eye-left-slit')+U('eye-right-slit'))+0.35*(U('nose-left-elevation')+U('nose-right-elevation')),
 'shout':1.0*U('mouth-open')+0.5*U('mouth-retraction')+0.4*U('neck-platysma')+0.5*(U('eyebrows-left-down')+U('eyebrows-right-down')),
}
# ---- skeleton
rig=json.load(open(MP+'/src/mpfb/data/rigs/standard/rig.game_engine.json')); rig=rig.get('bones',rig)
W=json.load(open(MP+'/src/mpfb/data/rigs/standard/weights.game_engine.json'))['weights']
order=['pelvis','spine_01','spine_02','spine_03','neck_01','head']
for s in 'lr': order+=[f'clavicle_{s}',f'upperarm_{s}',f'lowerarm_{s}',f'hand_{s}']
for s in 'lr': order+=[f'thigh_{s}',f'calf_{s}',f'foot_{s}',f'ball_{s}']
for s in 'lr':
    for f in ('thumb','index','middle','ring','pinky'):
        for i in (1,2,3): order.append(f'{f}_0{i}_{s}')
tw=[f'{b}_tw_{s}' for s in 'lr' for b in ('upperarm','lowerarm','thigh')]
bones=order+tw
cube={b:sorted({a[0] for f in groups[rig[b]['head']['cube_name']] for a in f}) for b in order}
def joint(P,b): return P[cube[b]].mean(0)
parent=[]
for b in order:
    p=rig[b]['parent']; parent.append(order.index(p) if p in order else -1)
for b in tw: parent.append(order.index(b.replace('_tw','')))
extra={'crown':sorted({a[0] for f in groups['joint-head-2'] for a in f}) if 'joint-head-2' in groups else cube['head'],
 'tip_middle_l':sorted({a[0] for f in groups['joint-l-finger-3-4'] for a in f}),'tip_middle_r':sorted({a[0] for f in groups['joint-r-finger-3-4'] for a in f}),
 'eye_l':sorted({a[0] for f in groups['helper-l-eye'] for a in f}),'eye_r':sorted({a[0] for f in groups['helper-r-eye'] for a in f}),
 'ground':sorted({a[0] for f in groups['joint-ground'] for a in f})}
wm=np.zeros((NV,len(bones)))
for b in order:
    for i,x in W[b]: wm[i,bones.index(b)]=x
for g,b in (('helper-l-eye','head'),('helper-r-eye','head'),('helper-upper-teeth','head'),('helper-lower-teeth','head')):
    for f in groups[g]:
        for a in f: wm[a[0]]=0; wm[a[0],bones.index('head')]=1
B0=abs_['male']['base']+abs_['male']['muscle']
def split(b,child,tb,near):
    """move weight to a twist bone; near=True puts it at the proximal end"""
    a,c=joint(B0,b),joint(B0,child); d=c-a; t=((B0-a)@d)/(d@d); t=np.clip(t,0,1)
    k=np.clip(1-t/0.75,0,1) if near else np.clip((t-0.15)/0.8,0,1)
    k=k*k*(3-2*k); i,j=bones.index(b),bones.index(tb)
    wm[:,j]=wm[:,i]*k; wm[:,i]*=1-k
for s in 'lr':
    split(f'upperarm_{s}',f'lowerarm_{s}',f'upperarm_tw_{s}',True)
    split(f'lowerarm_{s}',f'hand_{s}',f'lowerarm_tw_{s}',False)
    split(f'thigh_{s}',f'calf_{s}',f'thigh_tw_{s}',True)
# ---- geometry
parts=[('body',groups['body']),('eye',groups['helper-l-eye']+groups['helper-r-eye']),('teeth',groups['helper-upper-teeth']+groups['helper-lower-teeth'])]
used=sorted({a[0] for _,fs in parts for f in fs for a in f}); remap={o:i for i,o in enumerate(used)}; U_=np.array(used); NB=len(used)
key={};src=[];uv=[];idx=[];ranges={}
for name,fs in parts:
    st=len(idx)
    for f in fs:
        q=[]
        for vi,ti in f:
            k=(vi,ti)
            if k not in key: key[k]=len(src);src.append(remap[vi]);uv.append(VT[ti])
            q.append(key[k])
        idx+= [q[0],q[1],q[2]]
        if len(q)==4: idx+=[q[0],q[2],q[3]]
    ranges[name]=[st,len(idx)-st]
src=np.array(src,np.uint16);uv=np.array(uv);idx=np.array(idx,np.uint32)
print('base verts',NB,'render verts',len(src),'tris',len(idx)//3,ranges)
w=wm[U_]; o=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,o,1); ww/=np.maximum(ww.sum(1,keepdims=True),1e-9)
wq=np.round(ww*255).astype(int); wq[:,0]+=255-wq.sum(1)
S=0.1
blob=bytearray();head={'bones':bones,'parent':parent,'nb':NB,'nr':len(src),'ranges':ranges,'chunks':{},'joints':{}}
def put(name,arr,**k):
    while len(blob)%4: blob.append(0)
    head['chunks'][name]=dict(o=len(blob),n=int(arr.size),t=str(arr.dtype),**k); blob.extend(arr.tobytes())
put('src',src);put('idx',idx.astype(np.uint16) if len(src)<65536 else idx);put('uv',np.round(np.clip(uv,0,1)*65535).astype(np.uint16))
put('si',o.astype(np.uint8));put('sw',wq.astype(np.uint8))
def q16(a): m=max(np.abs(a).max(),1e-6); return np.round(a/m*32767).astype(np.int16),float(m)
ground=lambda P: joint_ground(P)
def jset(P): return [ (P[cube[b]].mean(0)*S).round(5).tolist() for b in order]+[(P[cube[b.replace('_tw','')]].mean(0)*S).round(5).tolist() for b in tw]+[(P[extra[e]].mean(0)*S).round(5).tolist() for e in extra]
head['extra']=list(extra)
for s,M in abs_.items():
    for k,d in M.items():
        a,m=q16(d[U_]*S); put(f'{s}.{k}',a,s=m); head['joints'][f'{s}.{k}']=jset(d)
for k,(a,b) in list(FM.items())+[(k,(v,None)) for k,v in EX.items()]:
    for sg,d in (('-',a),('+',b)):
        if d is None: continue
        dd=d[U_]*S; nz=np.nonzero(np.abs(dd).max(1)>2e-5)[0]; q,m=q16(dd[nz])
        nm=f'face.{k}{sg}' if b is not None else f'expr.{k}'
        put(nm+'.i',nz.astype(np.uint16));put(nm,q,s=m); head['joints'][nm]=jset(d) if b is not None else None
head['faceKeys']=list(FM);head['exprKeys']=list(EX)
open(OUT+'/body.bin','wb').write(bytes(blob)); json.dump(head,open(OUT+'/body.json','w'),separators=(',',':'))
print('blob',len(blob)/1e6,'MB')
# ---- texture bake
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
R=2048
bi=idx[:ranges['body'][1]].reshape(-1,3)
P=(B0[U_]*S); tri=src[bi]
mesh=trimesh.Trimesh(P,tri,process=False); N=np.array(mesh.vertex_normals)
rmi=RayMeshIntersector(mesh); rng=np.random.default_rng(1); hits=np.zeros(NB);nr=160
used_b=np.unique(tri)
for r in range(nr):
    d=rng.normal(size=(NB,3));d/=np.linalg.norm(d,axis=1,keepdims=True);d+=N*1.0;d/=np.linalg.norm(d,axis=1,keepdims=True)
    loc,ir,_=rmi.intersects_location(P[used_b]+N[used_b]*0.002,d[used_b],multiple_hits=False)
    dist=np.linalg.norm(loc-P[used_b][ir],axis=1); hits[used_b[ir]]+=np.exp(-dist/0.09)
ao=1-hits/nr
# cavity from laplacian of the muscular mesh, minus smoothed
nbr=mesh.vertex_neighbors
def lap(x): 
    out=x.copy()
    for i in used_b: 
        n=nbr[i]
        if n: out[i]=x[n].mean(0)
    return out
sm=P
for _ in range(3): sm=lap(sm)
cav=((P-sm)*N).sum(1); cav=np.clip(cav/0.0035,-1,1)
pos=np.zeros((R,R,3),np.float32);att=np.zeros((R,R,2),np.float32);nn=np.zeros((R,R,3),np.float32);cov=np.zeros((R,R),bool)
UVp=uv*[R,R]; UVp[:,1]=R-UVp[:,1]
A2=np.stack([ao,cav],1)
scalp=json.load(gzip.open(MP+'/src/mpfb/data/uv_layers/scalp_solid.json.gz')); sv=np.zeros(NV); 
for f in scalp:
    for v,_ in ALLF[int(f)]: sv[v]=1
sc=sv[U_]
sc2=sc.copy()
sm_=sc.copy()
satt=np.zeros((R,R),np.float32)
for t in bi:
    p=UVp[t]; x0,y0=np.floor(p.min(0)).astype(int)-1; x1,y1=np.ceil(p.max(0)).astype(int)+1
    x0=max(x0,0);y0=max(y0,0);x1=min(x1,R-1);y1=min(y1,R-1)
    if x1<=x0 or y1<=y0: continue
    X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
    a,b,c=p; den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(den)<1e-9: continue
    l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den; l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den; l2=1-l0-l1
    m=(l0>-.12)&(l1>-.12)&(l2>-.12)
    if not m.any(): continue
    L=np.stack([l0[m],l1[m],l2[m]],1); s_=src[t]; ys=(Y[m]-.5).astype(int); xs=(X[m]-.5).astype(int)
    pos[ys,xs]=L@P[s_]; att[ys,xs]=L@A2[s_]; nn[ys,xs]=L@N[s_]; satt[ys,xs]=L@sc[s_]; cov[ys,xs]=True
def dil(img,cv,n=12):
    img=img.copy();cv=cv.copy()
    for _ in range(n):
        for ax,sh in ((0,1),(0,-1),(1,1),(1,-1)):
            c2=np.roll(cv,sh,ax);m=c2&~cv; img[m]=np.roll(img,sh,ax)[m]; cv|=m
    return img
np.savez_compressed(OUT+'/../.bake.npz',pos=pos,att=att,cov=cov,nn=nn,satt=satt)
print('head joint',(joint(B0,'head')*S),'eye',B0[extra['eye_l']].mean(0)*S,'crown',B0[extra['crown']].mean(0)*S, 'ground',B0[extra['ground']].mean(0)*S)
# the page loads this copy: a script loads on public links, a .bin does not
import base64; _b=base64.b64encode(bytes(blob)).decode(); open(OUT+'/body.data.js','w').write('// The body mesh (assets/body.bin) as base64, made by tools/build_body.py. Do not edit by hand.\nexport default `'+'\n'.join(_b[i:i+4000] for i in range(0,len(_b),4000))+'`;\n')
