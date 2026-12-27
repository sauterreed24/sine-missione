import sys;sys.path.insert(0,'.')
import numpy as np,body as B,prev
z=np.load('relief.npz');H=z['u']+z['g']+z['v']
def ext(H):
    from scipy.ndimage import distance_transform_edt
    i=distance_transform_edt(~B.cov,return_distances=False,return_indices=True);return H[i[0],i[1]]
H=ext(H); prev.shade(H,[0,180,70],'s2.jpg',Hh=1500,box=(-.62,.62,-.86,.92),amp=float(sys.argv[1]) if len(sys.argv)>1 else 1)
