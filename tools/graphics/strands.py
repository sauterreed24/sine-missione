# hair atlas: four cards side by side, roots at the bottom. Alpha = coverage, red = brightness of each strand, green = depth in the lock
import numpy as np,cv2
from PIL import Image
S=4;W=256;H=1024;rg=np.random.default_rng(11);out=np.zeros((H,W*4,4),np.float32)
def card(n,wave,clump,taper,thick,flare):
    a=np.zeros((H*S//2,W*S),np.float32);c=np.zeros_like(a);d=np.zeros_like(a);h,w=a.shape
    cl=rg.uniform(.12,.88,6);ph=rg.uniform(0,6.3,6)
    for k in np.argsort(rg.random(n)):
        g=rg.integers(6);x0=rg.uniform(.05,.95);L=rg.uniform(taper,1.);t=np.linspace(0,1,40);dep=k/n
        x=x0+(cl[g]-x0)*clump*t**1.4+(rg.uniform(-1,1)*flare)*t**2+wave*np.sin(t*rg.uniform(7,10)+ph[g]+rg.uniform(-.4,.4))*t+rg.uniform(-.012,.012)*np.sin(t*rg.uniform(3,9)+rg.uniform(0,6))
        x=np.clip(x,.012,.988);y=1-t*L*.985;p=np.stack([x*w,y*h],1);br=rg.uniform(.45,1.)*(.45+.55*dep)
        for i in range(39):
            th=thick*S*(1-.75*max(0,(t[i]-.35)/.65));q0=tuple(int(v*16) for v in p[i]);q1=tuple(int(v*16) for v in p[i+1]);tw=max(1,int(round(th)))
            cv2.line(a,q0,q1,1.,tw,cv2.LINE_AA,4);cv2.line(c,q0,q1,float(br),tw,cv2.LINE_8,4);cv2.line(d,q0,q1,float(dep),tw,cv2.LINE_8,4)
    # spread colour outward so mipmaps do not pick up black
    m=(a>.3).astype(np.float32);cc,dd=c*m,d*m;ww=m.copy()
    for r in(5,17,61):
        k=(r,r);bw=cv2.blur(ww,k);cc=np.where(ww>.01,cc,cv2.blur(cc,k)/np.maximum(bw,1e-4)*(bw>1e-3));dd=np.where(ww>.01,dd,cv2.blur(dd,k)/np.maximum(bw,1e-4)*(bw>1e-3));ww=np.maximum(ww,(bw>1e-3)*1.)
    cc[ww<.01]=.6;rs=lambda q:cv2.resize(q,(W,H),interpolation=cv2.INTER_AREA);return np.stack([rs(cc),rs(dd),np.zeros((H,W)),rs(a)],-1)
for i,(p) in enumerate([(72,.0,.16,.74,3.7,.03),(58,.018,.62,.62,3.7,.05),(26,.02,.35,.45,3.3,.10),(64,.075,.5,.7,3.8,.04)]): out[:,i*W:(i+1)*W]=card(*p)
im=Image.fromarray((out*255).clip(0,255).astype(np.uint8),'RGBA');im.save('../../assets/hair.webp',quality=86,method=6,exact=True)
b=Image.new('RGB',im.size,(120,90,70));b.paste(im,(0,0),im);b.save('hair.jpg')
