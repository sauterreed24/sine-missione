"""The spoken words, acted. Nobody real was recorded. For every man:
   1. Kokoro (Apache 2.0) speaks a few lines in a voice blended for him alone.
   2. act() pushes that the way a throat is pushed: a man who shouts goes up in pitch, swings wider, holds his vowels, gets brighter and rougher. That makes six samples of him: talking, threatening, snarling, in pain, hard, shouting, roaring.
   3. Pocket TTS (Kyutai, CC BY 4.0) says every line of the script the way the matching sample sounds.
   Each line is said several times. A listener (SenseVoice) writes down what it heard, the pitch is measured, and a judge of natural speech (DNSMOS) gives a mark. The best take is kept.
   node speech.mjs > lines.json;  python3 speech.py lines.json <model folder> <work folder> <out folder> [part/parts]
   The model folder holds k.onnx and v.bin (kokoro-onnx), pocket/ and sense/ (from sherpa-onnx's releases) and dnsmos.onnx (from Microsoft's DNS-Challenge).
   Writes one <voice>.mp3 and one <voice>.json for each man: where each line starts in the file and how many bytes it has, how long it lasts, and how his mouth moves 25 times a second."""
import json,sys,os,re,subprocess,zlib,difflib,time,numpy as np,pyworld as pw
from scipy.signal import butter,sosfilt,resample_poly,stft
from scipy.ndimage import gaussian_filter1d as gf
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
# the deliveries. what he says for the sample, his pace, how hard the voice is pushed | then: where the pitch should lie next to his speaking voice, how lively it has to be (semitones), how loud, how much grit
STY={
 'talk':("Sit down. No, sit. You know what I like about you? You listen. Most of them never do! So tell me, what did he say to you, and why on earth did you believe him?",1.02,dict(up=.6,wide=1.5,force=.15,rasp=0,stretch=1.03,fall=-1),(.85,1.5),3.6,.15,0),
 'threat':("Look at me. I said, look at me! Do you know how many men have stood there? Every one of them is dead. And you, you will be the slowest of them all.",.95,dict(up=.6,wide=1.75,force=.42,rasp=.16,stretch=1.1,fall=-3),(.85,1.7),3.7,.165,.15),
 'snarl':("You! Look at me when I talk to you! You think you can walk in here and take this from me? From me? I will break you in half, you little bastard!",1.03,dict(up=3,wide=1.75,force=.7,rasp=.28,stretch=1.1,fall=-3),(1.0,2.0),3.8,.19,.4),
 'pain':("No. No, please! I can't. I can't feel my hand! Oh, gods, it hurts. Just do it. Do it quickly, please!",.96,dict(up=3,wide=1.6,force=.35,rasp=.2,stretch=1.14,fall=-4,shake=.55,air=.3),(.9,1.9),3.8,.155,.1),
 'bark':("Come on! Is that all? I am still standing! Hit me again! Harder than that! You will pay for that one!",1.06,dict(up=4,wide=1.65,force=.75,rasp=.25,stretch=1.1,fall=-3),(1.1,2.2),3.5,.2,.5),
 'shout':("Get up! Get up and fight me! You are finished, do you hear me? Finished! Come here! Come here and die!",1.05,dict(up=6.5,wide=1.8,force=1.,rasp=.34,stretch=1.2,fall=-3),(1.4,2.5),3.6,.225,.8),
 'roar':("Rome! Look at me! Who else? Who else wants to die? I am still here! I am still here!",1.0,dict(up=8.5,wide=1.8,force=1.2,rasp=.45,stretch=1.38,fall=-2),(1.5,2.7),3.8,.245,1.)}
def manner(how,t,tm,who):
    """the delivery a line gets: what it is for, whether it is shouted on the page, and his temper (0 rage, 1 ice, 2 pride, 3 grim)"""
    caps=bool(re.search('[A-Z]{4}',t)); bang='!' in t
    if caps: return 'roar'
    if how=='win': return 'roar' if bang else 'bark'
    if how in ('roar','shout'): return how if bang or tm in (0,2) else 'bark'
    if how=='threat': return ('shout' if tm in (0,2) else 'bark') if bang else 'snarl' if tm in (0,2) else 'threat'
    if how=='talk': return 'talk' if not bang or who=='t-melitta' else 'bark' if len(t)<46 else 'snarl' if who[0]!='v' else 'talk'
    return how
st=lambda a: 12*np.log2(a)
def act(x,up=5,wide=1.6,force=.8,rasp=.3,stretch=1.2,fall=-2,seed=1,shake=0,air=0,top=420):
    x=x.astype(np.float64); f0,t=pw.harvest(x,SR,f0_floor=60,f0_ceil=420,frame_period=5); f0=pw.stonemask(x,f0,t,SR); sp=pw.cheaptrick(x,f0,t,SR); ap=pw.d4c(x,f0,t,SR); n=len(f0); v=f0>0
    if v.sum()<10: return x
    e=gf(10*np.log10(sp.sum(1)+1e-12),3); es=np.clip((e-np.percentile(e[v],20))/(np.percentile(e[v],95)-np.percentile(e[v],20)+1e-9),0,1.2); ph=gf(es*v,8); ph=ph/(ph.max()+1e-9); rg=np.random.default_rng(seed)
    lf=gf(np.interp(np.arange(n),np.nonzero(v)[0],st(f0[v])),2 if force else .6); md=np.median(lf[v]); d=(lf-md)*wide+(ph-.45)*4*force+up      # wider, higher, and leaning on the stressed syllables
    last=np.nonzero(v)[0][-1]; d+=fall*np.clip((np.arange(n)-(last-45))/45,0,1)**2*2                                                          # the end of the breath drops
    d+=gf(rg.normal(0,1,n),1.2)*.45*force+gf(rg.normal(0,1,n),14)*1.2*force+shake*np.sin(np.arange(n)*.005*2*np.pi*7+1)*v+gf(rg.normal(0,1,n),3)*shake*1.6
    F=np.clip(np.where(v,2**((md+d)/12),0),0,top); k=sp.shape[1]; hz=np.linspace(0,SR/2,k); w=(ph*.5+.5)[:,None]*force
    S=sp*10**((np.interp(hz,[0,200,700,1500,3200,5000,9000,12000],[-3,-3,2,8,11,8,3,0])[None]*w)/10); wf=1+.07*force; bl=np.clip((hz-900)/900,0,1); ix=(hz/wf*(1-bl)+hz*bl)/(SR/2)*(k-1)   # effort is bright, and the jaw is open
    if force: S=np.stack([np.interp(ix,np.arange(k),q) for q in S])
    A=np.clip(ap+(rasp*.22+air*.5)*np.clip((hz-1200)/3000,0,1)[None]*v[:,None],0,1)
    pos=np.cumsum(np.where(v,1+(stretch-1)*np.clip(es*1.3,0,1.3),.95 if stretch>1 else 1)); m=int(pos[-1]); i=np.clip(np.round(np.interp(np.arange(m),pos,np.arange(n))).astype(int),0,n-1)     # vowels are held, consonants are not
    y=pw.synthesize(F[i].copy(order='C'),S[i].copy(order='C'),A[i].copy(order='C'),SR,frame_period=5)
    if rasp: q=np.cumsum(np.repeat(np.maximum(F[i],1),120)[:len(y)])/SR*np.pi; a=gf(np.repeat((ph[i]>.55)*1.,120)[:len(y)],240); y=y[:len(q)]*(1-rasp*a*(.5+.5*np.cos(q)))     # the false cords join in at half the pitch
    return y/np.abs(y).max()*.8
def tune(x):
    x=x.astype(np.float64); f,t=pw.dio(x,SR,f0_floor=65,f0_ceil=460,frame_period=10); f=pw.stonemask(x,f,t,SR); v=f>0
    if v.sum()<8: return 0.,0.
    l=st(f[v]); return float(np.median(f[v])),float(l[(l>np.percentile(l,3))&(l<np.percentile(l,97))].std()*1.15)
def biq(kind,f,x,g=1,q=.8):
    if kind=='lo': return x+(g-1)*sosfilt(butter(1,f,'low',fs=SR,output='sos'),x)
    if kind=='hi': return x+(g-1)*sosfilt(butter(1,f,'high',fs=SR,output='sos'),x)
    if kind=='band': return x+(g-1)*sosfilt(butter(1,[f/(1+q/2),f*(1+q/2)],'band',fs=SR,output='sos'),x)
def level(x,th,ratio,att,rel):
    e=np.abs(x);env=np.zeros_like(e);a=np.exp(-1/(att*SR));r=np.exp(-1/(rel*SR));v=0.
    for i,s in enumerate(e): v=(a if s>v else r)*v+(1-(a if s>v else r))*s; env[i]=v
    g=np.where(env>th,(np.maximum(env,1e-6)/th)**(1/ratio-1),1.); return x*g
def treat(x,loud,grit):
    """on tape: a little chest, the bite that carries over a crowd, and only as much squeezing as a shout needs, so that the loud words stay louder than the soft ones"""
    x=sosfilt(butter(2,70,'high',fs=SR,output='sos'),x); x=x/max(1e-6,np.abs(x).max())*.7
    x=biq('lo',210,x,1.2); x=biq('band',380,x,.88); x=biq('band',1500,x,1+.25*grit); x=biq('band',2900,x,1.2+.25*grit); x=level(x,.22,1.8+grit*.7,.006,.11)
    k=1+1.1*grit; y=np.tanh(x*k*1.3+.06*grit)-np.tanh(.06*grit); y=sosfilt(butter(2,9200,'low',fs=SR,output='sos'),y)
    q=np.abs(y)>.03; rms=np.sqrt(np.mean(y[q]**2)) if q.any() else 1; y*=loud/rms; return np.tanh(y*1.05)*.95
def trim(x,th=.012):
    i=np.nonzero(np.abs(x)>th)[0]; 
    if not len(i): return x
    a,b=max(0,i[0]-int(.02*SR)),min(len(x),i[-1]+int(.07*SR)); y=x[a:b].copy(); n=int(.012*SR); y[:n]*=np.linspace(0,1,n); y[-3*n:]*=np.linspace(1,0,3*n); return y
def mouth(x):
    """two digits for each 25th of a second: how far the jaw is open, and how wide the lips are"""
    f,t,Z=stft(x,SR,nperseg=960,noverlap=0,boundary=None,padded=True); P=np.abs(Z)**2; b=lambda a,c:P[(f>=a)&(f<c)].sum(0)
    v=np.sqrt(b(250,1100)); v=v/(np.percentile(v,95)+1e-9); s=b(3500,9000)/(b(100,9000)+1e-12); o=np.clip(v**.7*(1-np.clip(s*1.6,0,.9)),0,1); w=np.clip(.5+.28*np.log10((b(1700,3000)+1e-9)/(b(500,1100)+1e-9))+.32,0,1)
    return ''.join(f'{int(round(9*a))}{int(round(9*c))}' for a,c in zip(o,w))
def words(t): return re.sub(r"\b[A-Z]{2,}\b",lambda m:m[0].lower(),t[0]+t[1:]) if not re.search('[A-Z]{4}',t) else re.sub(r'(^|[.!?] +)([a-z])',lambda m:m[1]+m[2].upper(),t.lower()).replace(' i ',' I ')
plain=lambda t:re.sub(' +',' ',re.sub("[^a-z ]",'',t.lower().replace('-',' '))).strip()
def heard(a,b):
    """how much of the line arrived, and whether its first and last word did"""
    a,b=plain(a),plain(b); A,B=a.split(),b.split()
    if not A: return 0.
    near=lambda p,q:difflib.SequenceMatcher(None,p,q).ratio()>.6; return difflib.SequenceMatcher(None,a,b,autojunk=False).ratio()-(0 if any(near(B[0],w) for w in A[:2]) else .18)-(0 if any(near(B[-1],w) for w in A[-2:]) else .12)
def main():
    from kokoro_onnx import Kokoro
    import onnxruntime as ort, sherpa_onnx as so
    src,model,work,out=sys.argv[1:5]; part,parts=map(int,(sys.argv[5] if len(sys.argv)>5 else '0/1').split('/')); os.makedirs(work,exist_ok=True); os.makedirs(out,exist_ok=True); th=int(os.environ.get('TH','1'))
    ses=lambda f,n: ort.InferenceSession(f,(lambda o:(setattr(o,'intra_op_num_threads',n),o)[1])(ort.SessionOptions()),providers=['CPUExecutionProvider'])
    K=Kokoro.from_session(ses(model+'/k.onnx',th),model+'/v.bin'); V=np.load(model+'/v.bin'); P=model+'/pocket/'; S=model+'/sense/'
    T=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(pocket=so.OfflineTtsPocketModelConfig(lm_flow=P+'lm_flow.int8.onnx',lm_main=P+'lm_main.int8.onnx',encoder=P+'encoder.onnx',decoder=P+'decoder.int8.onnx',text_conditioner=P+'text_conditioner.onnx',vocab_json=P+'vocab.json',token_scores_json=P+'token_scores.json'),num_threads=th)))
    R=so.OfflineRecognizer.from_sense_voice(model=S+'model.int8.onnx',tokens=S+'tokens.txt',num_threads=1,language='en'); J=ses(model+'/dnsmos.onnx',1)
    def say(t,ref,temp,seed):
        g=so.GenerationConfig(); g.reference_audio=ref; g.reference_sample_rate=SR; g.num_steps=5; g.extra={'temperature':str(temp),'seed':str(seed)}; return np.array(T.generate(t,g).samples,dtype=np.float64)
    def ear(x): q=R.create_stream(); q.accept_waveform(16000,resample_poly(x,2,3).astype(np.float32)); R.decode_stream(q); return q.result.text
    def mark(x):
        a=resample_poly(x,2,3); a=a/max(1e-6,np.abs(a).max())*.5
        while len(a)<144160: a=np.append(a,a)
        return float(J.run(None,{'input_1':a[:144160].astype(np.float32)[None]})[0][0][2])
    D=json.load(open(src)); names=os.environ['ONLY'].split(',') if 'ONLY' in os.environ else sorted(D,key=lambda k:-sum(map(len,D[k]['L'].values())))[part::parts]; some=int(os.environ.get('SOME','0'))
    for n in names:
        t0=time.time(); a,b,w,size,pace=CAST[n]; voice=(V[a]*(1-w)+V[b]*w).astype(np.float32); tm=D[n]['tm']; top=420 if n=='t-melitta' else 300; ref={}; base=0
        def sample(q):
            if q not in ref:
                c=f"{work}/{n}_ref_{q}_{zlib.crc32(repr((CAST[n],STY[q][:3])).encode()):x}.npy"
                if os.path.exists(c): ref[q]=np.load(c)
                else:
                    x,_=K.create(STY[q][0],voice=voice,speed=float(np.clip(STY[q][1]*pace/size,.7,1.5)),lang='en-gb'); x=x.astype(np.float64)
                    if abs(size-1)>.004: x=resample_poly(x,1000,int(round(1000*size)))       # a longer throat
                    ref[q]=act(x,**STY[q][2]).astype(np.float32); np.save(c,ref[q])
            return ref[q]
        base=tune(sample('talk'))[0]; sheet=b''; at=0.; tab={}; book=[]
        for key,t in list(D[n]['L'].items())[::some or 1]:
            q=manner(D[n]['K'][key],t,tm,n); txt=words(t); lo,hi=STY[q][3]; want,loud,grit=STY[q][4:7]; cache=f"{work}/{n}_{key}_{zlib.crc32(repr((CAST[n],t,q,STY[q][:5])).encode()):x}"
            if os.path.exists(cache+'.npy') and os.path.exists(cache+'.json'): x=np.load(cache+'.npy').astype(float); B=json.load(open(cache+'.json'))
            else:
                best=None
                for k in range(4):
                    direct=k==3                                                              # the model will not say it: the sample's own way, straight from the first voice
                    if direct and best[0]>1.2: break
                    if direct: x,_=K.create(txt,voice=voice,speed=float(np.clip(STY[q][1]*pace/size,.7,1.5)),lang='en-gb'); x=x.astype(np.float64); x=act(resample_poly(x,1000,int(round(1000*size))) if abs(size-1)>.004 else x,**STY[q][2])
                    else: x=say(txt,sample(q),(.75,.9,.65)[k],7+k*13)
                    x=trim(x)
                    if len(x)<.25*SR: continue
                    h=heard(ear(x),t); f,sd=tune(x); r=f/base; m=mark(x); sec=len(x)/SR; cps=len(plain(t))/sec
                    s=3*min(h,.95)+.5*min(m,3.9)+.35*min(sd/want,1.15)-2.2*max(0,lo-r,r-hi)-2*max(0,f/top-1)-.12*max(0,sd-8)-(3 if sec>2.2+.125*len(t) else 0)-(.5 if cps>25 or cps<4.5 and sec>1.6 else 0)-3.2
                    if best is None or s>best[0]: best=(s,x,dict(q=q,h=round(h,2),f=round(f),r=round(r,2),sd=round(sd,1),m=round(m,2),sec=round(sec,2),k=k))
                    if h>.88 and sec<=2.2+.125*len(t) and lo*.95<=r<=hi*1.05 and f<top and sd>want*.55 and m>3: break
                s,x,B=best; g=want/max(B['sd'],.8)
                if g>1.1 and len(x)>.5*SR: x=act(x,up=0,wide=min(1.65,g),force=0,rasp=0,stretch=1,fall=0,top=top*1.3); B['sd2']=round(tune(x)[1],1)        # still too flat: the same words, the same breath, a wider tune
                B['s']=round(s,2); np.save(cache+'.npy',x.astype(np.float16)); json.dump(B,open(cache+'.json','w'))
            if B['f']>top*.88: x=act(x,up=12*np.log2(top*.84/B['f']),wide=1,force=0,rasp=0,stretch=1,fall=0,top=top*1.5)       # a big man's roar cracks before it squeals
            y=trim(treat(trim(x),loud,grit)); d=len(y)/SR; f=f'{work}/{n}.{os.getpid()}.mp3'
            subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','40k','-id3v2_version','0',f],input=(np.clip(y,-1,1)*32767).astype('<i2').tobytes(),check=True); z=open(f,'rb').read(); os.remove(f)
            tab[key]=[len(sheet),len(z),round(d,2),mouth(y)]; sheet+=z; at+=d; book.append({**B,'t':t})     # every line is a small mp3 of its own, one after another in the file
        open(f'{out}/{n}.mp3','wb').write(sheet); json.dump(tab,open(f'{out}/{n}.json','w'),separators=(',',':')); json.dump(book,open(f'{work}/{n}.book.json','w')); print(n,len(tab),'%.0f s said in %.0f s'%(at,time.time()-t0),'takes %.1f'%(1+np.mean([z['k'] for z in book])),'heard %.2f'%np.mean([z['h'] for z in book]),'natural %.2f'%np.mean([z['m'] for z in book]),flush=True)
if __name__=='__main__': main()
