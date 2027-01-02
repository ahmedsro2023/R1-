"""The Desert scene of the G 63: one photograph for each view, the car part of the picture.
   python3 scripts/desert.py [view ...]      needs numpy, scipy, pillow, opencv. Raise "version" in scenes/desert/<car>.json afterwards, then run scripts/colour-check.
   scripts/desert/: black-<view> is the photograph itself, white-<view> the same car in white, laid exactly on it: it tells how much light each panel returns. car-<view> is the outline of the car.
   lay-<view> says where each pixel of the desert picture is in the studio's own picture of that view. With it the studio's masks, wheels, trim and tips come over: the same parts are paint and the same parts stay black as in the showrooms.
   The masks are then set to the edges of this photograph, and where the two cars differ an outline is drawn by hand (FIX, 2848 x 1600)."""
import importlib.util, json, math, os, sys, numpy as np, cv2
from scipy import ndimage as N
HERE=os.path.dirname(os.path.abspath(__file__)); sp=importlib.util.spec_from_file_location('pm',HERE+'/paint-maps.py'); pm=importlib.util.module_from_spec(sp); sp.loader.exec_module(pm)
ROOT=HERE+'/../public/studio/'; G=ROOT+'real/g63/'; SRC=LAY=HERE+'/desert/'; SLUG='mercedes-amg-g63'; SCENE='desert'; OUT=ROOT+'scenes/desert/'+SLUG+'/'; W,H=2848,1600; OW,OH=2400,1350; MW,MH=1200,675; Y,X=np.mgrid[0:H,0:W].astype(np.float32); VIEWS='front nose side rear back'.split(); WHEELS=(1,2,3,4,5,6,7,8)
CFG=json.load(open(ROOT+f'cars/{SLUG}/car.json')); CV={v['k']:v for v in CFG['views']}; sp=importlib.util.spec_from_file_location('pl',HERE+'/desert-plates.py'); PL=importlib.util.module_from_spec(sp); sp.loader.exec_module(PL)
L=lambda i:(i[...,::-1].astype(np.float32)/255)**2.2; LW=np.float32([.2126,.7152,.0722]); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); u8=lambda a:(np.clip(a,0,1)*255).round().astype(np.uint8)
E=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); bl=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s); mean=lambda a,m,s:bl(a*m,s)/(bl(m,s)+1e-4)
def poly(p,f=.8):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.int32(np.round(np.float32(p)*16))],255,cv2.LINE_AA,4); return np.clip(bl(m/255.,f),0,1)
class View:
    def __init__(s,v):
        s.v=v; z=np.load(LAY+f'lay-{v}.npz'); up=lambda a:cv2.warpAffine(a.astype(np.float32),np.float32([[16,0,0],[0,16,0]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); s.mx,s.my=X+up(z['x']),Y+up(z['y'])
        s.k=L(cv2.imread(SRC+f'photo-{v}.webp')); s.w=L(cv2.imread(SRC+f'white-{v}.webp')); s.car=cv2.resize(cv2.imread(LAY+f'car-{v}.png',0),(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; s.f=CV[v]['files']
    def warp(s,a): return cv2.remap(cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC),s.mx,s.my,cv2.INTER_LINEAR,borderValue=0)
    def studio(s,key,flag=cv2.IMREAD_COLOR,**o):      # a studio picture of this view, laid on the desert one
        n=s.f[key].replace('{m}','')
        for a,b in o.items(): n=n.replace('{'+a+'}',str(b))
        return s.warp(cv2.imread(G+n,flag))
def save(a,n,q=90,rgb=True):      # a: whole working picture, linear light or 0..255
    i=a[:,2:-2]; i=i[...,::-1] if rgb and i.ndim==3 and i.shape[2]==3 else i
    for s,z in(('',(OW,OH)),('-m',(MW,MH))): cv2.imwrite(OUT+n+s+'.webp',cv2.resize(i,z,interpolation=cv2.INTER_AREA),[64,q])
S=lambda a:u8(np.clip(a,0,1)**(1/2.2))
# the colour of the light on what comes over from the studio's pictures (white.py sets its own)
TONE=dict(cap=(1.05,.97,.90),trim=(1.04,.985,.95),low=(1,.6,.2),wheel=(1.0355,.9215,.8265),up=(1,1,1.08),down=(1.35,.98,.70),tips=(1.007,.931,.874),light=[[1.02,.99,.99],[1.09,.98,.90]]); SHADE=[.01,.5,.62]; ROUND=dict(desktop=dict(src='{view}-wide.webp',at=[-.5,-.12,1.5,1.75]),phone=dict(src='{view}-tall.webp',at=[0,-.95,1,2.95])); REACH=lambda v:PL.reach(v)
# the rims in the photographs: middle, half axes. A new wheel fills its rim; the tyre stays the one that stands in the sand
RIM=dict(front=[(1673,1195,109,221),(2307,1032,43.5,139)],side=[(668,1202,166,167),(2210,1203,160,167)],rear=[(1687,1236,104,215),(2299,1087,50,134)])
# the calipers of the car as it came: left, top, right, bottom. Only the red in there changes colour
CAL=dict(front=[(1618,1050,1722,1242)],side=[(742,1128,812,1284),(2080,1088,2168,1292)],rear=[(1655,1098,1735,1284),(2242,1030,2282,1104)])
# new tips: their outline in the photograph, and how they are moved to cover the old ones (middle, scale, right, down)
TIPS=dict(front=None,side=([[(1018,1232),(1040,1222),(1078,1224),(1097,1240),(1094,1260),(1076,1276),(1046,1276),(1022,1262)],[(1098,1236),(1112,1228),(1158,1226),(1170,1240),(1168,1262),(1150,1282),(1120,1284),(1100,1268)]],(1095,1252,1.06,0,0)),
 rear=([[(1826,1238),(1846,1222),(1900,1212),(1935,1209),(1956,1224),(1957,1252),(1940,1272),(1904,1287),(1868,1283),(1832,1258)]],(1903,1247,1.12,4,0)))
OLD=dict(front=[(2158,1124,27,28),(2187,1113,24,26)],side=[(1058,1247,40,30),(1131,1248,42,32)],rear=[(1882,1251,26,31),(1926,1241,26,31)],back=[(1831,1287,38,30)])      # the tips of the car as it came
FLANK=.78      # a flank at dusk, against bright sand: a little lighter than in the showrooms (.715), so that it reads as the same colour
HINGE=lambda x,y0,y1:[(x-9,y0),(x+9,y0),(x+9,y1),(x-9,y1)]
RING=[(1312.5+r*math.cos(a/40*math.pi),764+(r+(8 if r>250 and a<40 else 0))*math.sin(a/40*math.pi)) for r,q in((265,range(81)),(248,range(80,-1,-1))) for a in q]      # the rubber ring round the spare-wheel cover, from behind
FIX=dict(
side=dict(no=[[(386,852),(838,852),(838,883),(386,883)],[(874,852),(1000,852),(1000,882),(874,882)],[(1006,851),(1294,851),(1294,881),(1006,881)],[(1362,852),(1487,852),(1487,882),(1362,882)],[(1502,851),(1821,851),(1821,881),(1502,881)],[(1858,857),(1918,857),(1918,878),(1858,878)],[(1966,852),(2424,860),(2424,887),(1966,880)]]),
rear=dict(paint=[[(738,312),(742,480),(715,505),(655,525),(683,460),(705,390),(718,330)],[(594,868),(612,868),(640,905),(684,942),(650,938),(600,936),(590,925)]],
 no=[[(690,345),(700,330),(733,316),(765,302),(800,292),(1250,213),(1280,211),(1345,205),(1372,212),(1405,230),(1440,245),(1560,280),(1700,318),(1900,366),(2008,395),(2030,405),(2060,440),(2200,560),(2200,100),(690,100)],[(1397,302),(1424,304),(1416,470),(1407,592),(1378,594),(1383,520),(1395,430)],[(1440,787),(1736,784),(1738,812),(1445,814)],[(2203,802),(2310,806),(2312,824),(2205,820)],[(1845,788),(1960,793),(1962,815),(1846,813)],[(2048,795),(2150,801),(2152,820),(2050,817)]]),
front=dict(paint=[[(2100,330),(2190,352),(2190,345),(2100,322)]],
 no=[[(1150,325),(1185,327),(1223,316),(1332,303),(1457,283),(1569,267),(1600,262),(1600,200),(1150,200)],[(1806,258),(1870,262),(1874,280),(1855,284),(1846,300),(1838,330),(1834,400),(1818,520),(1801,640),(1785,645),(1783,600),(1800,480),(1812,400),(1820,330),(1818,300),(1803,276)],[(1870,270),(1990,312),(2120,345),(2270,388),(2288,385),(2290,398),(2270,402),(2120,362),(1990,330),(1870,290)],
  [(2037,380),(2130,408),(2143,425),(2166,616),(2070,607)],[(2178,408),(2290,440),(2308,620),(2305,634),(2226,628),(2200,540)],[(586,1058),(610,1056),(930,1084),(950,1100),(952,1200),(940,1212),(600,1175),(586,1165)],[(606,1205),(655,1210),(655,1230),(606,1226)],[(612,768),(1005,772),(1046,780),(1048,950),(1030,957),(860,955),(700,938),(620,928),(606,915),(600,850)],[(1427,787),(1600,776),(1768,766),(1770,788),(1600,800),(1430,810)]]),
back=dict(no=[RING]),nose=dict(no=[[(1118,1004),(1300,1008),(1450,1009.5),(1600,1006),(1725,1005.5),(1737,1020),(1740,1022),(1600,1024.5),(1450,1026.5),(1300,1028),(1180,1025),(1106,1022)]]))
# the star on the spare wheel: middle and half axes. fill: the black plate beside it, painted over
STAR=dict(rear=(737,722,30.5,44.5),back=(1311,761,43,43)); LETTERS=dict(side=[(1858,893),(1950,893),(1950,942),(1858,942)],front=[(1783,806),(1833,806),(1833,858),(1781,858)],rear=[(2159,838),(2188,838),(2188,870),(2159,870)])      # the lettering on the wing read wrong: plain panel
NUMBER=dict(rear=[(786,1060),(1002,1079),(1001,1161),(785,1143)])      # the number plate: plain black, as in every scene
# the caps of the factory wheels come from the studio's picture, which shows the star right: there, here (middle, half axes)
CAPS=dict(front=[((1117.5,797.5,7.5,15.5),(1651,1191,12,25))],side=[((429,820,13,13.5),(673,1199,20.5,21)),((1537,820,13,13.5),(2202,1198,21.5,22))],rear=[((1078,796,9,15.5),(1668,1235,13,25))])
ROOF=[(990,368),(1002,350),(1048,331),(1150,325),(1420,318),(1650,322),(1782,332),(1832,350),(1846,368),(1838,377),(1812,364),(1780,359),(1600,350),(1420,346.5),(1200,349),(1060,357),(1020,364),(1000,379)]      # head on: the front of the roof, black on the white car
PLATE=dict(nose=[ROOF,[(1100,358.5),(1330,356.5),(1500,357),(1670,359.5),(1760,362),(1760,367.5),(1670,365),(1500,362.5),(1330,362),(1100,364.5)]],back=[[(1265,700),(1520,705),(1522,800),(1515,820),(1265,826)]],rear=[[(1396,189),(1500,206),(1640,246),(1800,296),(1900,326),(1960,346),(1990,361),(2004,374),(1996,378),(1900,349),(1800,317),(1700,288),(1600,257),(1500,231),(1450,216),(1422,199)],HINGE(1966,725,775),HINGE(1969,929,973),HINGE(2156,745,795),HINGE(2155,923,967)],front=[HINGE(2064,674,731),HINGE(1836,888,964),HINGE(2066,857,920)])      # the back plate of the star and the door hinges: body colour

star_edge=lambda metal:np.clip(bl(cv2.dilate(metal.astype(np.float32),E(2)),.7)-bl(metal,.7),0,1)      # a thin dark line round the star, so that it stands out on a white car
MORE={}; SHAPE=STARS=None; THIN={}      # for white.py: more body colour in a view; the light over the body; places where the white car tells best what is paint
def paint_mask(s):
    """where there is paint: the studio's mask says which parts, the white car says where they end"""
    v,fx=s.v,FIX.get(s.v,{}); g=s.studio('maps')[...,1].astype(np.float32)/255; kl,wl=s.k@LW,s.w@LW; d=wl-kl; sat=(s.w.max(-1)-s.w.min(-1))/(s.w.max(-1)+.02)
    white=(sm(.05,.16,bl(d,.7))>.5)&(sat<.75); g5=(g>.5).astype(np.uint8); near=cv2.dilate(g5,E(11))>0; core=cv2.erode(g5,E(9))>0
    other=cv2.morphologyEx((white&~near).astype(np.uint8),cv2.MORPH_OPEN,E(3))>0; far=cv2.distanceTransform(1-other.astype(np.uint8),cv2.DIST_L2,5)      # white here, but never paint in the studio: bumper guards, sill, lip
    m=core|(white&((g5>0)|(near&(far>20)))); m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,E(2)); n,l,z,_=cv2.connectedComponentsWithStats(m); m=np.isin(l,[i for i in range(1,n) if z[i,4]>2500]); n,l,z,_=cv2.connectedComponentsWithStats((~m).astype(np.uint8)); m|=np.isin(l,[i for i in range(1,n) if z[i,4]<160]); m=m.astype(np.float32)
    for p in fx.get('paint',[]): m=np.maximum(m,poly(p,.3))
    for p in fx.get('no',[]): m=np.minimum(m,1-poly(p,.3)*((1-sm(.25,.5,wl)) if v in THIN else 1))
    for p in THIN.get(v,[]): m=np.minimum(m,1-poly(p,.6))
    full=np.zeros((H,W),np.float32)      # paint the white car shows dark: its light is taken from around it
    for p in PLATE.get(v,[]): full=np.maximum(full,poly(p,.5))
    if v in MORE: full=np.maximum(full,MORE[v](v))
    m=np.maximum(m,full); m=np.clip(bl(m,1.2),0,1)
    if v in STAR:      # body colour between the arms, metal stays metal
        cx,cy,a,b=STAR[v]; r=np.hypot((X-cx)/a,(Y-cy)/b); ins=sm(1.10,1.04,r); metal=sm(.10,.30,kl-bl(kl,9)*.35)*sm(1.12,1.06,r); metal=metal if STARS is None else STARS(v)[0]; ins=ins if STARS is None else np.maximum(ins,sm(1.2,1.12,r)); m=np.maximum(m,ins)*(1-np.clip(bl(metal,.6)*1.1,0,1)); m=m if SHAPE is None else m*(1-.9*star_edge(metal)); full=np.maximum(full,ins)
    return m*s.car,full,d
def light(s,m,full,d):
    """how much light the paint returns, 0 to 1. Dark seams stay, reflections are filled in, and a flank is as bright as in the showrooms"""
    kl,wl=s.k@LW,s.w@LW; on=(m>.6).astype(np.float32); lit=np.clip((wl-.6*kl)/.88,0,1.05)*on; up=cv2.morphologyEx(lit,cv2.MORPH_CLOSE,E(8)); lit=np.maximum(lit,up*sm(.03,.12,kl))
    good=on*(1-sm(.3,.6,full)); deep=N.distance_transform_edt(on>0); rim=sm(5,1.5,deep); strip=mean(N.grey_dilation(lit,footprint=E(4)[::1])*good,good,8)*.95; far_=lambda z:bl(z,30)+.04*bl(z,130); wide=far_(lit*good)/(far_(good)+1e-4); f=np.clip(full,0,1); top=np.maximum(poly(ROOF,2),poly([(1040,350),(1800,350),(1800,372),(1040,372)],2)) if s.v=='nose' else MORE[s.v](s.v) if s.v in MORE else 0; wide=wide*(1-top)+np.median(lit[good>.9])*top; lit=lit*(1-f)+wide*f; lit=np.maximum(lit,strip*rim)
    d=mean(lit,on,.8); d=np.where(m>0,d,0); core=(m>.9)&(s.car>.9); low=mean(np.where(core,d,0),core.astype(np.float32),75); k=np.where(low>.02,(.72/np.maximum(low,.08))**.66,1); d=np.clip(d*bl(np.clip(k,.55,2.2),12),0,1); return np.clip(d*FLANK/np.median(d[core]),0,1),core
def build(v):
    s=View(v); k=s.k
    if v in LETTERS:
        q=poly(LETTERS[v],1.5); u=(1-sm(0,.02,q)); u=u*sm(0,1,bl(q,30)*6)
        for a in(s.k,s.w): a[:]=a*(1-q[...,None])+np.stack([mean(a[...,i]*1.,u,18) for i in range(3)],-1)*q[...,None]
    if v in NUMBER: q=poly(NUMBER[v],1.)[...,None]; s.k[:]=s.k*(1-q)+np.minimum(s.k*.03+.0035,.02)*q
    for (a,b,c,d),(x,y,p,q) in CAPS.get(v,[]):
        st=L(cv2.imread(G+f'paint/base-{v}.webp')); u=cv2.remap(st,(a+(X-x)*c/p).astype(np.float32),(b+(Y-y)*d/q).astype(np.float32),cv2.INTER_CUBIC); r=np.hypot((X-x)/p,(Y-y)/q); z=sm(1.24,1.12,r)[...,None]; s.k[:]=s.k*(1-z)+np.clip(u,0,1)*np.float32(TONE['cap'])*z
    k=s.k; kl=k@LW; m,full,d0=paint_mask(s); d,core=light(s,m,full,d0); d=d if SHAPE is None else np.clip(d*SHAPE(v),0,1); c=core.astype(np.float32)
    # soft paint: the sky and the sand as a wide, weak shine, a little more where the panel bulges
    wideref=np.stack([mean(np.minimum(k[...,i],.35)*c,c,26) for i in range(3)],-1); lo=mean(d*c,c,55); hp=np.clip(bl(mean(d*c,c,3)/np.maximum(lo,.1)-1,2),-.5,.6); she=(.0045+.62*wideref)*(1+.5*hp[...,None])+.05*np.clip(hp,0,1)[...,None]**1.3; q=(she@LW); q=q/np.median(q[core]); q=np.where(q>1,q**.72,np.maximum(q,.3)); hue=she/np.maximum(she@LW,1e-5)[...,None]; she=.0085*q[...,None]*(1+.2*(hue-1)); M=k*(1-m[...,None])+she*m[...,None]
    fl=mean(np.minimum(kl,.25)*c,c,7); fl=fl/np.percentile(fl[core],96.5); fl=np.clip(fl,0,1)**.55; fl=np.clip((fl-np.percentile(fl[core],12))/(1-np.percentile(fl[core],12)),0,1); fl=np.where(core,pm.even(fl,core),0); fl=mean(fl*c,c,2)*(m>.02); fl=fl*(1-.38*sm(.25,.9,fl)); fl=np.maximum(fl,N.grey_dilation(fl,7)*(m<.5))
    print(v,'light %.3f flop %.3f sheen %.4f'%(np.median(d[core]),np.median(fl[core]),np.median((she@LW)[core])))
    # a black star plate: even under paint
    near=cv2.dilate((s.car>.02).astype(np.uint8),E(30)).astype(np.float32); keep=np.clip(bl(near,8),0,1)[...,None]
    save(S(k),f'{v}-base',91); save(S(M*keep),f'{v}-matte',88); # matt paint shows no picture of the sand: the dark patches go, the seams stay
    q=cv2.resize(mean(d*(m>.6),(m>.6).astype(np.float32),3),(W//4,H//4),interpolation=cv2.INTER_AREA); even=cv2.resize(bl(cv2.morphologyEx(q.astype(np.float32),cv2.MORPH_CLOSE,E(17)),6),(W,H)); thin=np.clip(d/np.maximum(cv2.morphologyEx(d.astype(np.float32),cv2.MORPH_CLOSE,E(5)),.03),0,1); dm=np.clip(d*.15+.85*np.maximum(even,.01)*thin,0,1); dm=np.where(m>0,dm*np.median(d[core])/np.median(dm[core]),0)
    t=np.stack([np.sqrt(d),m,np.sqrt(np.clip(dm,0,1))],-1); save(u8(t),f'{v}-maps',93); save(u8(np.stack([fl]*3,-1)),f'{v}-flop',86)
    parts(s,m); ys,xs=np.where(s.car>.5); return s,[round(float(q),4) for q in((xs.min()-2)/(W-4),(xs.max()-1)/(W-4),ys.min()/H,(ys.max()+1)/H)]

def gain(s,a,b,w):      # what the light of the desert does to a part: colour and strength, from the part as it is in both pictures
    q=[(a[...,i]*w).sum()/max((b[...,i]*w).sum(),1e-6) for i in range(3)]; return np.float32(q)
# the surround of the grille head on: its four corners in the studio's picture and here. The surround comes over as one flat piece; the bars and the star are the photograph's own, in the tone of the trim
GRILLE=dict(nose=([(1046.5,700),(1780,686.5),(1805.5,970),(1017,971)],[(1096,757),(1729,757),(1750,996),(1078,996)]))
def parts(s,m):
    v=s.v; k=s.k
    if v in GRILLE:
        a,b=GRILLE[v]; M=cv2.getPerspectiveTransform(np.float32(b),np.float32(a)); rd_=lambda key,**o:cv2.resize(cv2.imread(G+(lambda n:[n:=n.replace('{'+x+'}',str(y)) for x,y in o.items()][-1] if o else n)(s.f[key].replace('{m}',''))),(W,H),interpolation=cv2.INTER_CUBIC); q=poly(b,.8); save(u8(np.stack([q,q*0,q*0],-1)),f'{v}-trim-mask',93)
        inn=rd_('maps')[...,1]>200; zone=np.zeros((H,W),np.uint8); cv2.fillPoly(zone,[np.int32(a)],1); fr=(cv2.erode((inn&(zone>0)).astype(np.uint8),E(4))>0); idx=N.distance_transform_edt(~fr,return_distances=False,return_indices=True); hole=(zone>0)&~(cv2.dilate(inn.astype(np.uint8),E(2))>0); base=L(rd_('base')); near=bl(cv2.dilate((q>0).astype(np.uint8),E(20)).astype(np.float32),4)[...,None]; mm=np.clip(m,0,1)[...,None]
        for n in('blackpack','chrome','nickel','gun'):
            T=L(rd_('trim',src=n)); lit=hole&(base@LW>.12); g=np.median(T[lit]/np.maximum(base[lit],.02),0); F=T[idx[0],idx[1]]; F=np.where(fr[...,None],F,bl(F,11)); F=cv2.warpPerspective(F,M,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP); F=F*np.float32(TONE['trim']); print('   trim',n,np.round(g,2)); save(S((k*np.clip(g,0,1.25)*(1-mm)+F*mm)*near),f'{v}-{n}',88)
        return
    tm=s.studio('trimMask')[...,::-1].astype(np.float32)/255; no=np.stack([tm[...,0],tm[...,1],tm[...,2]],-1); no[...,:2]*=s.car[...,None]; save(u8(no),f'{v}-trim-mask',93)
    base=L(s.studio('base'))
    for n in('blackpack','chrome','nickel','gun'):
        T=L(s.studio('trim',src=n)); w=((tm[...,0]+tm[...,1])>.9).astype(np.float32); tone=np.float32(TONE['trim'])*(.92+.10*sm(.35,.8,Y/H)[...,None]*np.float32(TONE['low'])); ref=np.clip(k-.02,0,1)*(np.float32(dict(blackpack=(.10,.10,.10),chrome=(.45,.45,.46),nickel=(.40,.36,.32),gun=(.25,.25,.27))[n])); near=bl((cv2.dilate((w>0).astype(np.uint8),E(20))>0).astype(np.float32),4)[...,None]; save(S((T*tone+ref)*near),f'{v}-{n}',88)
    if 'wheel' in s.f:
        rim=np.clip(sum(sm(1.03,1.0,np.hypot((X-cx)/a,(Y-cy)/b)) for cx,cy,a,b in RIM[v]),0,1); box=np.clip(sum(poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],3) for x0,y0,x1,y1 in CAL[v]),0,1)*rim; fm=u8(np.stack([box,box,box*0],-1)); save(fm,f'{v}-wheel0-mask',93); tone=None
        for n in WHEELS:
            I=L(s.studio('wheel',n=n)); wm=s.studio('wheelMask',n=n)[...,::-1]; wm=wm.astype(np.float32)/255; wm[...,0]=1; wm=u8(wm*rim[...,None]); a=rim; tone=np.float32(TONE['wheel'])
            near=bl((cv2.dilate((a>.02).astype(np.uint8),E(14))>0).astype(np.float32),4)[...,None]; save(S(I*tone*near),f'{v}-wheel{n}',88); save(wm,f'{v}-wheel{n}-mask',93)
    if 'tipsFactoryMask' in s.f:
        o=np.clip(sum(sm(1.08,.96,np.hypot((X-cx)/a,(Y-cy)/b)) for cx,cy,a,b in OLD[v]),0,1); o=o if SHAPE is None else o*s.car; save(u8(np.stack([o,o,o*0],-1)),f'{v}-tips0-mask',93)
    if 'tips' in s.f:
        out,mv=TIPS[v] or (None,None); M=np.float32([[mv[2],0,mv[0]*(1-mv[2])+mv[3]],[0,mv[2],mv[1]*(1-mv[2])+mv[4]]]) if mv else np.float32([[1,0,0],[0,1,0]]); put=lambda a:cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_LINEAR); only=np.clip(sum(poly(q,1.2) for q in out),0,1)[...,None] if out else 1
        for n in(1,2):
            I=put(L(s.studio('tips',n=n))); wm=put(s.studio('tipsMask',n=n))[...,::-1]/255.*only
            if out: y0,y1=min(y for q in out for _,y in q),max(y for q in out for _,y in q); u=np.clip((Y-y0)/(y1-y0),0,1)[...,None]; I=np.clip(I*1.9,0,1)**1.12*(np.float32(TONE['up'])*(1-u)+np.float32(TONE['down'])*u)      # the sky above, lit sand below
            save(S(I*np.float32(TONE['tips'])),f'{v}-tips{n}',88); save(u8(wm),f'{v}-tips{n}-mask',93)
def place(s,u,v):      # a point of the studio's picture, found in the photograph
    d=(s.mx-u*W)**2+(s.my-v*H)**2; y,x=np.unravel_index(d.argmin(),d.shape); return [round((x-2)/(W-4),4),round(y/H,4)]
def write(R):
    f=ROOT+f'scenes/{SCENE}/{SLUG}.json'; old=json.load(open(f)) if os.path.exists(f) else {}; old_={v['k']:v for v in old.get('views',[])}; out=[]
    for v in VIEWS:
        if v not in R: out.append(old_[v]); continue
        s,box=R[v]; n=lambda a:f'{v}-{a}{{m}}.webp'; q=dict(k=v,box=box,dmax=1,light=TONE['light'],files=dict(base=n('base'),matte=n('matte'),maps=n('maps'),flop=n('flop'),trimMask=n('trim-mask'),trim=n('{src}')))
        if v in RIM: q['hubs']=[[round((cx-2)/(W-4),4),round(cy/H,4),round(a*1.05/(W-4),4),round(b*1.05/H,4)] for cx,cy,a,b in (RIM[v] if v!='side' else RIM[v][::-1])]; q['files'].update(factoryMask=n('wheel0-mask'),wheel=n('wheel{n}'),wheelMask=n('wheel{n}-mask'),tips=n('tips{n}'),tipsMask=n('tips{n}-mask'))
        if 'tipsFactoryMask' in s.f: q['files']['tipsFactoryMask']=n('tips0-mask')
        q['at']=dict(desktop=REACH(v)); q['at'].update(dict(phone=REACH(v)) if SCENE=='white' else {}); q['spot']={k:place(s,*p) for k,p in CV[v].get('spot',{}).items()}; out.append(q)
        if v=='front': old['closeups']=[[a,*place(s,x,y),k] for a,x,y,k in CFG['closeups']]
    j=dict(assets=f'/studio/scenes/{SCENE}/{SLUG}/',version=old.get('version','1'),round=ROUND,shade=SHADE,closeups=old['closeups'],views=out)
    t=json.dumps(j); t=t.replace('"views": [{','"views": [\n{').replace('}, {"k"','},\n{"k"').replace('}]}','}\n]}'); open(f,'w').write(t+'\n')
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); R={}
    for v in sys.argv[1:] or VIEWS: R[v]=build(v); print('   box',R[v][1]); R[v][0].w=R[v][0].k=None
    write(R)
