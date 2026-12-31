"""The spoken words. Every man has a voice of his own, blended from the Kokoro speech model (Apache 2.0), then given a chest, some grit and, when he shouts, some force.
   node speech.mjs > lines.json;  python3 speech.py lines.json <model folder> <work folder> <out folder> [part/parts]
   Writes one <voice>.mp3 and one <voice>.json for each man: where each line starts in the file and how many bytes it has, how long it lasts, and how his mouth moves 25 times a second."""
import json,sys,os,re,subprocess,zlib,numpy as np
from scipy.signal import butter,sosfilt,resample_poly,stft
SR=24000
# first voice, second voice, how much of the second, size (below 1 is a bigger man), pace
CAST={
 'sabinus':('am_liam','em_alex',.3,1.0,1.08),'philoktetes':('hm_psi','bm_daniel',.4,.97,1.05),'atticus':('am_adam','im_nicola',.4,.90,1.02),'oceanus':('am_onyx','bm_lewis',.35,.92,.94),
 'crescens':('em_alex','am_fenrir',.4,.99,1.10),'hilarus':('bm_lewis','jm_kumo',.4,.96,.96),'lraeciusfelix':('bm_george','bm_daniel',.35,.96,1.02),'celadus':('bm_fable','am_puck',.35,.98,.98),
 'pardus':('hm_omega','pm_alex',.35,1.0,1.06),'aiax':('zm_yunjian','am_adam',.4,.88,1.04),'glaucus':('am_eric','bm_fable',.45,.95,1.04),'invictus':('am_fenrir','am_onyx',.45,.90,.98),
 'vercatus':('bm_daniel','im_nicola',.4,.91,.96),'tigris':('hm_omega','am_fenrir',.5,.96,1.12),'danaus':('pm_alex','am_adam',.4,.95,1.06),'eponasson':('bm_george','bm_lewis',.5,.90,.95),
 'cunobarrus':('bm_lewis','am_michael',.45,.92,.98),'verica':('bm_fable','am_fenrir',.5,.99,1.08),'lupus':('am_echo','am_fenrir',.4,.96,1.06),'mordax':('jm_kumo','im_nicola',.45,.88,.92),
 'cassius':('am_michael','bm_george',.35,.96,1.0),'baeticus':('em_alex','im_nicola',.5,.93,.98),'mansuetus':('pm_alex','bm_george',.4,.94,.96),'ferox':('em_alex','am_onyx',.4,.92,1.08),
 'barcas':('hm_psi','am_echo',.45,.95,1.0),'garamas':('hm_omega','jm_kumo',.4,.93,1.02),'masinissa':('zm_yunyang','bm_fable',.45,.95,1.02),'mavortius':('im_nicola','am_adam',.35,.88,.94),
 'serapion':('zm_yunyang','hm_psi',.4,.98,.98),'ammonius':('am_echo','hm_omega',.45,.97,.96),'urbicus':('am_michael','am_liam',.5,.98,1.0),'ptolemaeus':('bm_daniel','bm_lewis',.35,.95,.92),
 'palumbus':('am_puck','em_alex',.4,1.0,1.06),'nikostratos':('am_onyx','zm_yunyang',.45,.97,.96),'dexiphanes':('bm_fable','im_nicola',.4,.92,1.0),'euxenius':('bm_george','bm_fable',.45,1.0,.98),
 'carpus':('jm_kumo','am_michael',.45,.95,.98),'triumphus':('zm_yunjian','bm_george',.4,.92,1.02),'priscus':('bm_lewis','am_adam',.45,.89,.96),'verus':('am_adam','zm_yunjian',.45,.92,1.02),
 'x-attilius':('am_liam','bm_daniel',.4,.99,1.06),'x-ostorius':('bm_lewis','bm_george',.3,.93,.94),'x-petraites':('am_eric','am_onyx',.45,.94,1.0),'x-columbus':('am_echo','jm_kumo',.4,.91,.94),
 'x-spiculus':('am_fenrir','bm_daniel',.45,.89,.98),'x-carpophorus':('zm_yunjian','em_alex',.45,.90,1.0),'x-asteropaeus':('hm_psi','im_nicola',.4,.92,.98),'x-hermes':('am_michael','bm_daniel',.5,.95,.96),
 'x-pacideianus':('jm_kumo','bm_daniel',.45,.96,.98),'x-verus':('am_adam','zm_yunjian',.45,.91,1.02),'x-priscus':('bm_lewis','am_adam',.45,.88,.96),'x-crixus':('am_adam','am_fenrir',.45,.88,1.04),
 'x-flamma':('hm_omega','am_onyx',.45,.91,.98),'x-commodus':('bm_fable','bm_george',.4,.95,1.02),'x-bato':('im_nicola','bm_lewis',.5,.90,.92),'x-spartacus':('bm_george','am_onyx',.45,.90,.96),
 'v0':('am_fenrir','em_alex',.4,1.0,1.10),'v1':('am_adam','bm_george',.4,.95,1.04),'v2':('am_onyx','im_nicola',.4,.89,.98),'v3':('bm_daniel','am_michael',.4,.95,1.0),
 'v4':('am_liam','am_puck',.4,1.03,1.06),'v5':('bm_fable','zm_yunjian',.4,.94,1.06),'v6':('jm_kumo','am_echo',.4,.91,.98),'v7':('hm_psi','pm_alex',.4,.97,1.06),
 't-naso':('bm_fable','bm_george',.55,1.02,1.02),'t-ursio':('bm_lewis','jm_kumo',.4,.86,.92),'t-vitalis':('am_puck','bm_daniel',.35,1.05,1.06),'t-melitta':('bf_emma','bf_isabella',.4,1.0,.98),'t-titus':('bm_daniel','am_onyx',.35,.96,.92),
 'g0':('pm_alex','am_liam',.4,.98,1.06),'g1':('am_adam','am_echo',.4,.94,1.02),'g2':('im_nicola','zm_yunjian',.4,.90,.98),'g3':('am_michael','jm_kumo',.4,.95,.98)}
FORCE=[1,.25,.6,.5]                                                        # how hard each temper pushes a shouted line
def biq(kind,f,x,g=1,q=.8):
    if kind=='lo': return x+(g-1)*sosfilt(butter(1,f,'low',fs=SR,output='sos'),x)
    if kind=='hi': return x+(g-1)*sosfilt(butter(1,f,'high',fs=SR,output='sos'),x)
    if kind=='band': return x+(g-1)*sosfilt(butter(1,[f/(1+q/2),f*(1+q/2)],'band',fs=SR,output='sos'),x)
def level(x,th,ratio,att,rel):
    e=np.abs(x);env=np.zeros_like(e);a=np.exp(-1/(att*SR));r=np.exp(-1/(rel*SR));v=0.
    for i,s in enumerate(e): v=(a if s>v else r)*v+(1-(a if s>v else r))*s; env[i]=v
    g=np.where(env>th,(np.maximum(env,1e-6)/th)**(1/ratio-1),1.); return x*g
def treat(x,size,force):
    if abs(size-1)>.004: n=1000; x=resample_poly(x,n,int(round(n*size)))    # a longer throat
    x=sosfilt(butter(2,70,'high',fs=SR,output='sos'),x); x=x/max(1e-6,np.abs(x).max())*.7
    x=biq('lo',210,x,1.25); x=biq('band',380,x,.86); x=biq('band',1500,x,1+.55*force); x=biq('band',2900,x,1.32+.5*force); x=level(x,.16,3,.004,.09)
    d=1.5+1.9*force; y=np.tanh(x*d*1.6+.10)-np.tanh(.10); y=sosfilt(butter(2,8800,'low',fs=SR,output='sos'),y); y=biq('lo',150,y,1-.18*force)
    rms=np.sqrt(np.mean(y[np.abs(y)>.02]**2)) if (np.abs(y)>.02).any() else 1; y*=(.17+.05*force)/rms; return np.tanh(y*1.05)*.95
def trim(x,th=.012):
    i=np.nonzero(np.abs(x)>th)[0]; 
    if not len(i): return x
    a,b=max(0,i[0]-int(.02*SR)),min(len(x),i[-1]+int(.07*SR)); y=x[a:b].copy(); n=int(.012*SR); y[:n]*=np.linspace(0,1,n); y[-3*n:]*=np.linspace(1,0,3*n); return y
def mouth(x):
    """two digits for each 25th of a second: how far the jaw is open, and how wide the lips are"""
    f,t,Z=stft(x,SR,nperseg=960,noverlap=0,boundary=None,padded=True); P=np.abs(Z)**2; b=lambda a,c:P[(f>=a)&(f<c)].sum(0)
    v=np.sqrt(b(250,1100)); v=v/(np.percentile(v,95)+1e-9); s=b(3500,9000)/(b(100,9000)+1e-12); o=np.clip(v**.7*(1-np.clip(s*1.6,0,.9)),0,1); w=np.clip(.5+.28*np.log10((b(1700,3000)+1e-9)/(b(500,1100)+1e-9))+.32,0,1)
    return ''.join(f'{int(round(9*a))}{int(round(9*c))}' for a,c in zip(o,w))
def words(t):
    if re.search('[A-Z]{4}',t): t='. '.join(re.sub(r'\b[A-Z]{2,}\b',lambda m:m[0].lower(),p)[:1].upper()+re.sub(r'\b[A-Z]{2,}\b',lambda m:m[0].lower(),p)[1:] for p in t.split('. '))
    return t
def main():
    from kokoro_onnx import Kokoro
    import onnxruntime as ort
    src,model,work,out=sys.argv[1:5]; part,parts=map(int,(sys.argv[5] if len(sys.argv)>5 else '0/1').split('/')); os.makedirs(work,exist_ok=True); os.makedirs(out,exist_ok=True)
    o=ort.SessionOptions(); o.intra_op_num_threads=int(os.environ.get('TH','2')); K=Kokoro.from_session(ort.InferenceSession(model+'/k.onnx',o,providers=['CPUExecutionProvider']),model+'/v.bin'); V=np.load(model+'/v.bin')
    D=json.load(open(src)); names=os.environ['ONLY'].split(',') if 'ONLY' in os.environ else sorted(D,key=lambda k:-sum(map(len,D[k]['L'].values())))[part::parts]
    for n in names:
        a,b,w,size,pace=CAST[n]; voice=V[a]*(1-w)+V[b]*w; tm=D[n]['tm']; sheet=b''; at=0.; tab={}
        for key,t in D[n]['L'].items():
            loud=bool(re.search('[A-Z]{4}|!',t)); caps=bool(re.search('[A-Z]{4}',t)); fc=1. if caps else FORCE[tm] if loud else .12 if tm==0 else 0.
            cache=f"{work}/{n}_{key}_{zlib.crc32(repr((a,b,w,size,pace,t)).encode()):x}.npy"
            if os.path.exists(cache): x=np.load(cache).astype(float)
            else: x,_=K.create(words(t),voice=voice.astype(np.float32),speed=float(np.clip(pace/size*(1.05 if loud else 1),.7,1.5)),lang='en-gb'); np.save(cache,x.astype(np.float16)); x=x.astype(float)
            y=trim(treat(trim(x),size*(1+.05*fc),fc)); d=len(y)/SR; q=f'{work}/{n}.{os.getpid()}.mp3'
            subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','40k','-id3v2_version','0',q],input=(np.clip(y,-1,1)*32767).astype('<i2').tobytes(),check=True); z=open(q,'rb').read(); os.remove(q)
            tab[key]=[len(sheet),len(z),round(d,2),mouth(y)]; sheet+=z; at+=d     # every line is a small mp3 of its own, one after another in the file
        open(f'{out}/{n}.mp3','wb').write(sheet); json.dump(tab,open(f'{out}/{n}.json','w'),separators=(',',':')); print(n,len(tab),'%.0f s'%at,flush=True)
if __name__=='__main__': main()
