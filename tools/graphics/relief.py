# the sculpted muscles again, as heights, so that the body itself bulges and not only its shading. Run after sculpt.py, in the same folder.
import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf,distance_transform_edt
import body as B
z=np.load('relief.npz');H=z['u']+z['g']*.8;cov=B.cov;y=B.ref[...,1]
t=np.clip((.74-y)/.06,0,1);H=H*(t*t*(3-2*t))
i=distance_transform_edt(~cov,return_distances=False,return_indices=True);H=H[i[0],i[1]];H=gf(H,1.6)[::2,::2]
o=np.clip((H+.006)/.020,0,1);Image.fromarray((o*255+.5).astype(np.uint8)).save(sys.argv[1],quality=92,method=6)
print(H.min(),H.max())
