"""Adds the face movements to an existing body.bin without rebuilding the body: python3 build_faces.py <makehuman checkout> <assets folder>
The units are MakeHuman's CC0 expression units. Safe to run again: anything it added before is replaced."""
import sys,json,base64,numpy as np
MH,OUT=sys.argv[1:3]; D=MH+'/makehuman/data/'; S=.1
V=[];groups={};cur=None
for line in open(D+'3dobjs/base.obj'):
    p=line.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='g': cur=p[1]; groups.setdefault(cur,[])
    elif p[0]=='f': groups[cur].append([int(q.split('/')[0])-1 for q in p[1:]])
V=np.array(V); used=np.array(sorted({a for g in ('body','helper-l-eye','helper-r-eye','helper-upper-teeth','helper-lower-teeth') for f in groups[g] for a in f}))
def U(n):
    d=np.zeros((len(V),3))
    for l in open(D+'targets/expression/units/caucasian/'+n+'.target'):
        if l[0]!='#' and l.strip(): a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
def B(n): return U(n.replace('*','left'))+U(n.replace('*','right'))
left=np.clip(.5+V[:,0]/.5,0,1)[:,None]                                     # 1 on his left side, easing to 0 on the right
EX={
 'jaw':.85*U('mouth-open')+.12*U('neck-platysma'),
 'fear':.95*B('eyebrows-*-inner-up')+.35*B('eyebrows-*-up')+.95*B('eye-*-opened-up')+.40*U('mouth-retraction')+.30*U('mouth-depression')+.25*U('neck-platysma'),
 'pain':.75*B('eyebrows-*-down')+.55*B('eyebrows-*-inner-up')+.80*B('eye-*-slit')+.30*B('eye-*-closure')+.75*U('nose-compression')+.45*B('nose-*-elevation')+.75*U('mouth-depression-retraction')+.35*U('mouth-upward-retraction')+.45*U('neck-platysma'),
 'grin':1.0*U('mouth-corner-puller')+.45*U('mouth-part-later')+.40*B('eye-*-slit')+.15*B('nose-*-dilatation'),
 'sad':.90*B('eyebrows-*-inner-up')+.45*B('eye-*-slit')+.85*U('mouth-depression')+.35*U('mouth-elevation'),
 'press':.70*U('mouth-compression')+.45*U('mouth-elevation')+.60*U('mouth-depression')+.55*B('eyebrows-*-down')+.35*B('eye-*-slit')+.70*B('nose-*-dilatation'),
 'round':.80*U('mouth-protusion')+.55*U('mouth-pursing')+.15*U('mouth-open'),
 'smirk':(.95*U('mouth-corner-puller')+.5*U('mouth-upward-retraction'))*left+.75*U('eyebrows-left-up')+.35*U('eyebrows-left-extern-up')+.35*U('eyebrows-right-down')+.25*B('eye-*-slit'),
}
blob=bytearray(open(OUT+'/body.bin','rb').read()); head=json.load(open(OUT+'/body.json')); C=head['chunks']
c=C['expr.blink']; ix=np.frombuffer(bytes(blob),np.uint16,C['expr.blink.i']['n'],C['expr.blink.i']['o']); old=np.frombuffer(bytes(blob),np.int16,c['n'],c['o']).reshape(-1,3)/32767*c['s']
new=B('eye-*-closure')[used]*S; err=np.abs(new[ix]-old).max(); print('order check: worst difference %.6f m'%err); assert err<1e-5
mine=[k for k in C if k.startswith('expr.') and k.split('.')[1] not in ('blink','snarl','shout')]
if mine: cut=min(C[k]['o'] for k in mine); blob=blob[:cut]; [C.pop(k) for k in mine]
def put(name,arr,**k):
    while len(blob)%4: blob.append(0)
    C[name]=dict(o=len(blob),n=int(arr.size),t=str(arr.dtype),**k); blob.extend(arr.tobytes())
for k,d in EX.items():
    d=d[used]*S; nz=np.nonzero(np.abs(d).max(1)>4e-5)[0]; m=float(np.abs(d).max()); put(f'expr.{k}.i',nz.astype(np.uint16)); put(f'expr.{k}',np.round(d[nz]/m*32767).astype(np.int16),s=m); head['joints'][f'expr.{k}']=None; print(k,len(nz),'%.1f mm'%(m*1000))
head['exprKeys']=['blink','snarl','shout']+list(EX)
open(OUT+'/body.bin','wb').write(bytes(blob)); json.dump(head,open(OUT+'/body.json','w'),separators=(',',':'))
b=base64.b64encode(bytes(blob)).decode(); open(OUT+'/body.data.js','w').write('// The body mesh (assets/body.bin) as base64, made by tools/build_body.py and tools/build_faces.py. Do not edit by hand.\nexport default `'+'\n'.join(b[i:i+4000] for i in range(0,len(b),4000))+'`;\n')
