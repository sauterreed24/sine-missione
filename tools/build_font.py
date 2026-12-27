"""Rustica: a display face made for this game. Broad-nib strokes laid over hand-plotted skeletons,
after the rustic capitals sign-painters used for the edicta munerum on Pompeii's walls.
usage: build_font.py <out.woff2>"""
import sys,math
from shapely.geometry import MultiPoint
from shapely.ops import unary_union
from shapely import affinity
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
H=700
def curve(p,n=14):
    q=[p[0]]+p+[p[-1]];o=[]
    for i in range(1,len(q)-2):
        a,b,c,d=q[i-1],q[i],q[i+1],q[i+2]
        for k in range(n):
            t=k/n;o.append(tuple(.5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(-a[j]+3*b[j]-3*c[j]+d[j])*t**3) for j in(0,1)))
    return o+[p[-1]]
def pen(path,ang=62,w=118,t=26):
    a=math.radians(ang);ux,uy=math.cos(a)*w/2,math.sin(a)*w/2;vx,vy=-math.sin(a)*t/2,math.cos(a)*t/2
    nib=[(ux+vx,uy+vy),(ux-vx,uy-vy),(-ux-vx,-uy-vy),(-ux+vx,-uy+vy)]
    pts=[(x,y) for x,y in path];hs=[]
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]) : hs.append(MultiPoint([(x0+a,y0+b) for a,b in nib]+[(x1+a,y1+b) for a,b in nib]).convex_hull)
    return unary_union(hs)
S=lambda *p:('s',list(p))
C=lambda *p:('c',list(p))
def foot(x,w=70,y=40): return C((x-w,y-14),(x-w*.3,y+12),(x+w*.35,y-10),(x+w,y+14))
def cap(x,w=62,y=660): return C((x-w,y-12),(x-w*.2,y+10),(x+w,y+8))
G={
'A':(400,[S((210,672),(60,50)),S((180,690),(345,40)),foot(62,52)]),
'B':(350,[S((95,650),(95,50)),C((60,650),(170,672),(262,610),(235,480),(110,392)),C((110,392),(250,372),(300,220),(230,70),(60,42))]),
'C':(350,[C((300,618),(215,668),(110,560),(72,350),(110,140),(210,42),(318,96))]),
'D':(390,[S((95,650),(95,50)),C((50,655),(190,660),(312,540),(330,340),(270,130),(150,40),(50,46))]),
'E':(320,[S((95,655),(95,48)),C((60,655),(150,668),(255,650)),C((95,372),(160,384),(222,368)),C((60,42),(160,34),(275,62))]),
'F':(310,[S((95,690),(95,50)),C((60,690),(150,704),(275,690)),C((95,400),(160,412),(230,396)),foot(98,58)]),
'G':(370,[C((305,618),(215,668),(110,560),(72,350),(110,140),(210,42),(290,70)),S((300,290),(300,40)),C((230,300),(290,312),(345,300))]),
'H':(400,[S((90,655),(90,50)),S((310,655),(310,50)),C((90,365),(200,380),(310,362)),foot(92,52),foot(312,52),cap(88,44),cap(308,44)]),
'I':(190,[S((95,655),(95,50)),foot(96,60),cap(92,56)]),
'K':(370,[S((90,655),(90,50)),S((285,668),(105,365)),S((130,400),(330,36)),foot(92,52),cap(88,44)]),
'L':(310,[S((90,690),(90,50)),cap(88,50,692),C((55,42),(160,32),(285,66))]),
'M':(520,[S((130,660),(62,50)),S((130,672),(255,130)),S((385,672),(255,130)),S((385,672),(452,46)),foot(64,46),foot(452,46)]),
'N':(420,[S((90,655),(90,50)),S((86,672),(326,44)),S((328,668),(328,60)),foot(90,48),cap(326,48)]),
'O':(390,[C((190,662),(95,560),(66,350),(95,140),(195,40)),C((190,662),(300,560),(325,350),(295,140),(195,40))]),
'P':(330,[S((95,650),(95,50)),C((55,652),(180,668),(275,590),(255,440),(120,350)),foot(98,60)]),
'Q':(400,[C((190,662),(95,560),(66,350),(95,140),(195,40)),C((190,662),(300,560),(325,350),(295,140),(195,40)),C((190,70),(270,-10),(390,-50))]),
'R':(370,[S((95,650),(95,50)),C((55,652),(180,668),(272,600),(250,460),(120,372)),S((135,390),(330,36)),foot(98,48)]),
'S':(310,[C((262,628),(170,672),(80,590),(100,460),(200,340),(248,210),(190,60),(62,58))]),
'T':(340,[S((170,650),(170,50)),C((30,640),(120,672),(210,652),(315,676)),foot(172,64)]),
'V':(390,[S((62,668),(205,50)),S((335,672),(205,40)),cap(62,44),cap(336,36)]),
'X':(380,[S((62,668),(325,40)),S((318,672),(58,42)),foot(60,40)]),
'Y':(370,[S((58,672),(190,340)),S((320,680),(185,330)),S((185,345),(185,50)),foot(188,60)]),
'Z':(350,[C((55,648),(170,664),(300,654)),S((292,650),(60,48)),C((52,42),(170,32),(310,60))]),
'Θ':(400,[C((190,662),(95,560),(66,350),(95,140),(195,40)),C((190,662),(300,560),(325,350),(295,140),(195,40)),C((90,350),(200,362),(300,346))]),
'·':(200,[S((85,360),(112,330))]),
'-':(260,[C((50,350),(130,362),(210,346))]),
'.':(160,[S((70,70),(88,50))]),
',':(160,[S((85,70),(62,-20))]),
"'":(140,[S((78,690),(62,590))]),
'!':(180,[S((100,690),(88,250)),S((78,70),(96,50))]),
'?':(320,[C((60,600),(160,672),(252,570),(200,430),(150,330),(150,240)),S((140,70),(158,50))]),
':':(170,[S((75,430),(93,410)),S((75,90),(93,70))]),
}
cp={};glyphs={};adv={}
names=['.notdef','space'];pn=TTGlyphPen(None);glyphs['.notdef']=pn.glyph();glyphs['space']=TTGlyphPen(None).glyph();adv={'.notdef':(300,0),'space':(190,0)};cp[32]='space';cp[160]='space'
for ch,(w,st) in G.items():
    geo=unary_union([pen(p if k=='s' else curve(p)) for k,p in st]).buffer(5,join_style=1).buffer(-3).simplify(1.2)
    x0=geo.bounds[0];geo=affinity.translate(geo,24-x0,0);w=geo.bounds[2]+24
    p=TTGlyphPen(None)
    for poly in (geo.geoms if hasattr(geo,'geoms') else [geo]):
        for ring,rev in [(poly.exterior,False)]+[(i,True) for i in poly.interiors]:
            c=list(ring.coords)[:-1]
            if ring.is_ccw!=rev: c=c[::-1]
            p.moveTo(tuple(map(round,c[0])));[p.lineTo(tuple(map(round,q))) for q in c[1:]];p.closePath()
    n='u%04X'%ord(ch);names.append(n);glyphs[n]=p.glyph();adv[n]=(round(w),24);cp[ord(ch)]=n
    if ch.isalpha() and ch!='Θ': cp[ord(ch.lower())]=n
cp[ord('U')]=cp[ord('u')]=cp[ord('V')];cp[ord('J')]=cp[ord('j')]=cp[ord('I')]
cp[0x2019]=cp[ord("'")];cp[0x2013]=cp[0x2014]=cp[ord('-')]
fb=FontBuilder(1000,isTTF=True);fb.setupGlyphOrder(names);fb.setupCharacterMap(cp);fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics(adv);fb.setupHorizontalHeader(ascent=820,descent=-180)
fb.setupNameTable({'familyName':'Rustica','styleName':'Regular'});fb.setupOS2(sTypoAscender=820,sTypoDescender=-180,usWinAscent=820,usWinDescent=180,sCapHeight=700);fb.setupPost()
fb.font.flavor='woff2';fb.save(sys.argv[1])
