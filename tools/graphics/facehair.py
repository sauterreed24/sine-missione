import gzip,json,numpy as np
from PIL import Image
from scipy.spatial import cKDTree
A='sources/npm/ara3d-data/package/assets/';OUT='../../assets/'
def pack(p):
    d=gzip.decompress(open(A+p,'rb').read());n=int.from_bytes(d[4:8],'little');h=json.loads(d[8:8+n].decode());o=8+n;o=(o+3)//4*4;T=dict(Uint32Array='<u4',Float32Array='<f4',Uint8Array='u1',Int16Array='<i2',Uint16Array='<u2',Int32Array='<i4')
    return h['meta'],{a['name']:np.frombuffer(d,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
m,b=pack('base.pack');print(m if len(str(m))<600 else list(m),{k:(v.shape,v.dtype) for k,v in b.items()})
key=[k for k in b if 'pos' in k.lower() or 'vert' in k.lower()][0];V=b[key].reshape(-1,3).astype(float);print(key,V.shape,V.min(0),V.max(0))
body=V[:13380];
# the lids and brows only: never bind to the inside of the mouth or the eyeball
kt=cKDTree(body)
out={};atlas=Image.new('L',(1024,1024))
def ld(n): return Image.open(A+'textures/'+n+'.png').convert('RGBA').split()[3]
cells={'browM':('eyebrows_eyebrow012',0,0,.5),'browF':('eyebrows_eyebrow001',512,0,.5),'lash':('eyelashes_eyelashes02',0,512,.5),'brow2':('eyebrows_eyebrow004',512,512,.5)}
for k,(n,x,y,s) in cells.items():
    atlas.paste(ld(n),(x,y));m,a=pack(f'proxies/{n}.pack');R=a['refs'].reshape(-1,3);W=a['weights'].reshape(-1,3);O=a['offsets'].reshape(-1,3).astype(float)
    sc=[]
    for ax,(i,j,den) in enumerate(m['scale']): sc.append(abs(V[i][ax]-V[j][ax])/den)
    P=(V[R]*W[...,None]).sum(1)+O*np.array(sc);d,i=kt.query(P);print(k,len(P),'dist',d.max().round(3),sc)
    f=a['faceVerts'].reshape(-1,4);u=a['faceUVs'].reshape(-1,4);uv=a['uvs'].reshape(-1,2);vm={};vs=[];ix=[]
    for fv,fu in zip(f,u):
        q=[]
        for v,t in zip(fv,fu):
            if (v,t) not in vm: vm[(v,t)]=len(vs);vs.append((v,t))
            q.append(vm[(v,t)])
        ix+=[q[0],q[1],q[2],q[0],q[2],q[3]]
    vi=np.array([v for v,_ in vs]);ti=np.array([t for _,t in vs]);U=uv[ti]*.5+np.array([x/1024,(1024-512-y)/1024]);off=(P-body[i])[vi]*.1
    out[k]=dict(b=i[vi].tolist(),o=np.round(off,5).ravel().tolist(),uv=np.round(U,4).ravel().tolist(),i=ix)
atlas.save(OUT+'facehair.webp',quality=88,method=6);json.dump(out,open(OUT+'facehair.json','w'),separators=(',',':'))
im=Image.open(A+'textures/eyes_grey.png').convert('RGB');s=1024/500;c=im.crop((int(145*s-145*s),int(352*s-147*s),int(145*s+147*s),int(352*s+147*s)));
# centre on the pupil
g=np.asarray(im.convert('L')).astype(float);yy,xx=np.mgrid[0:1024,0:1024];w=(g<45)&(xx<512)&(yy>512);cx,cy=xx[w].mean(),yy[w].mean();print('pupil',cx,cy)
r=int(min(cx,1024-cy)-2);c=im.crop((int(cx-r),int(cy-r),int(cx+r),int(cy+r))).resize((512,512),Image.LANCZOS);c.save(OUT+'eye.webp',quality=88,method=6);c.save('eyec.png');print(r, r and 118/r)
