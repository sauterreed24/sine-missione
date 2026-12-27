# packs scanned materials: R,G = surface normal, B = tone (0.5 = average)
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
I=sys.argv[1]+'/'; O=sys.argv[2]+'/'
L=lambda f:np.asarray(Image.open(I+f).convert('RGB').resize((1024,1024),Image.LANCZOS),float)/255
lum=lambda a:a@np.array([.3,.59,.11])
def nor(f,k=1): n=L(f)*2-1; n[...,:2]*=k; return n[...,:2]
def fromh(h,k): return np.stack([-(np.roll(h,-1,1)-np.roll(h,1,1))*k,(np.roll(h,-1,0)-np.roll(h,1,0))*k],-1)
def tone(a,k=1,flat=60,lo=-.45,hi=.45): # high-pass so that a tile never shows its own large blotches
    a=a-gf(a,flat,mode='wrap'); return .5+np.clip(a/ (a.std()+1e-6)*.13*k,lo,hi)
def seam(a,m=96): # wrap-blend for sources that do not tile
    b=np.roll(a,(512,512),(0,1)); y,x=np.mgrid[0:1024,0:1024]; d=np.minimum(np.minimum(x,1023-x),np.minimum(y,1023-y)); w=np.clip(d/m,0,1); w=w*w*(3-2*w)
    return a*w[...,None]+b*(1-w[...,None]) if a.ndim==3 else a*w+b*(1-w)
rng=np.random.default_rng(4)
def save(n,xy,b,q=84):
    r=np.hypot(xy[...,0],xy[...,1]); s=np.minimum(1,.95/np.maximum(r,1e-6)); xy=xy*s[...,None]
    im=np.stack([xy[...,0]*.5+.5,xy[...,1]*.5+.5,np.clip(b,0,1)],-1); Image.fromarray((im*255+.5).astype('uint8')).save(O+n+'.jpg',quality=q,subsampling=0); print(n,np.abs(xy).mean().round(3),b.std().round(3))
save('m0',nor('playground_sand_nor_gl.jpg',1.0),tone(np.clip(lum(L('playground_sand_diff.jpg')),.28,.6),1.0,80))
save('m1',nor('gravelly_sand_nor_gl.jpg',1.5),tone(lum(L('gravelly_sand_diff.jpg')),1.0,40))
# beaten metal: shallow hammer facets, scratches and handling wear
h=np.full((1024,1024),9.); y,x=np.mgrid[0:1024,0:1024]
for cx,cy in rng.random((420,2))*1024:
    dx=(x-cx+512)%1024-512; dy=(y-cy+512)%1024-512; h=np.minimum(h,(dx*dx+dy*dy)/2600.)
h=gf(h,3,mode='wrap'); r24=lum(L('Metal024_Roughness.jpg')); r8=lum(L('Metal008_Roughness.jpg'))
sc=r8-gf(r8,6,mode='wrap')
save('m2',fromh(h,3.2)+nor('Metal024_NormalGL.jpg',2)+fromh(gf(sc,.7,mode='wrap'),1.4),np.clip(.5+(r24-r24.mean())*.75+sc*1.6,0.03,.97))
save('m3',nor('brown_leather_nor_gl.jpg',1.5),tone(lum(L('brown_leather_disp.jpg')),.8,40)*.5+tone(lum(L('brown_leather_rough.jpg')),1,30)*.5)
save('m4',nor('rough_linen_nor_gl.jpg',1.6),tone(lum(L('rough_linen_diff.jpg')),1.1,60))
w=np.rot90(lum(L('dark_wood_diff.jpg'))).copy(); w=seam(w); save('m5',fromh(gf(w,.8,mode='wrap'),2.2),tone(w,1.25,90))
s=seam(lum(L('SurfaceImperfections014_Color.jpg'))); c=nor('clay_plaster_nor_gl.jpg',2.2); pits=np.clip(gf(rng.random((1024,1024)),2.2,mode='wrap')-.5-.022,0,1)*16; pits=np.clip(pits,0,1)
save('m6',c+fromh(gf(s,1.2,mode='wrap'),1.4)-fromh(gf(pits,1.,mode='wrap'),1.6),tone(s,.9,90)-pits*.28)
save('m7',nor('cracked_concrete_nor_gl.jpg',1.3),tone(lum(L('cracked_concrete_diff.jpg')),1.1,70))
