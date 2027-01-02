"""The White studio of the G 63: five photographs in an empty white room, made one room.
   python3 scripts/white.py [view ...]      needs what desert.py needs. Raise "version" in scenes/white/<car>.json afterwards, then run scripts/colour-check.
   scripts/white/: black-<view> is the photograph, white-<view> the same car in white. Both are laid exactly on the desert photograph of that view: the same car stands in the same place, so its outline, masks, wheels, tips and the outlines drawn by hand in desert.py serve here too.
   photo(): every photograph gets the same ground and wall, one even tone (ROOM), so a screen of any shape can be filled with that tone and shows no edge. Of the old floor only what the car does to it stays: its shadow and a soft reflection, without colour.
   The car loses the blue and orange of the old light (red lamps and calipers stay red), the tyres are black again, and the hard white lines along its edges are calmed."""
import json, os, sys, numpy as np, cv2, desert as D
from desert import W,H,X,Y,L,LW,S,E,N,bl,sm,poly,u8
HERE=D.HERE; SRC=HERE+'/white/'; ROOM=(223,225,227); BG=(np.float32(ROOM)/255)**2.2
D.FLANK=.87; D.SCENE='white'; D.SRC=SRC; D.OUT=D.ROOT+'scenes/white/'+D.SLUG+'/'; D.TONE=dict(cap=(.97,.97,.98),trim=(1,1,1),low=(1,1,1),wheel=(.96,.96,.97),up=(1.12,1.12,1.14),down=(.92,.92,.93),tips=(.97,.97,.98),light=[[1,1,1.005],[1,1,1]])
D.SHADE=[.01,.5,0]; D.ROUND=dict(desktop=dict(src='room.webp',at=[-12,-12,13,13]),phone=dict(src='room.webp',at=[-12,-12,13,13])); D.REACH=lambda v:[-12,-12,13,13]
GROUND=dict(front=1150,nose=1245,side=1235,rear=1160,back=1240)      # from here down there is floor beside and under the car
FOOT=dict(front=1478,nose=1424,side=1404,rear=1513,back=1413)      # the lowest point of the tyres
# tyres, without the rim: outer edge
TYRE=dict(
front=[[(1560,930),(1640,905),(1730,920),(1790,1010),(1800,1160),(1770,1330),(1725,1440),(1600,1480),(1500,1470),(1420,1420),(1385,1290),(1480,1280),(1500,1100)],[(560,1230),(900,1270),(880,1330),(780,1350),(650,1345),(590,1290)],[(2225,880),(2310,845),(2365,920),(2370,1060),(2345,1190),(2290,1212),(2190,1200),(2135,1140),(2220,1060)]],
nose=[[(762,1170),(1020,1290),(1010,1380),(980,1422),(800,1424),(765,1330)],[(1805,1290),(2065,1170),(2065,1340),(2030,1424),(1860,1424),(1810,1370)]],
rear=[[(1560,970),(1660,940),(1745,965),(1800,1080),(1805,1230),(1770,1400),(1705,1500),(1620,1514),(1500,1500),(1420,1420),(1390,1280),(1500,1180)],[(655,1195),(1060,1240),(1020,1320),(920,1385),(760,1380),(690,1300)],[(2220,930),(2290,905),(2345,960),(2355,1090),(2330,1230),(2290,1262),(2180,1250),(2125,1200),(2200,1100)]],
back=[[(815,1160),(1060,1250),(1050,1380),(1020,1412),(840,1412),(820,1330)],[(1780,1250),(2030,1160),(2030,1330),(2000,1413),(1820,1413),(1785,1330)]])
WHEEL=dict(side=[(668,1198,222,214),(2210,1196,222,214)])
# glass one can see the room through: as light as the room. Lamps, grille and stars keep their sparkle
SEE=dict(side=[[(1380,520),(1700,520),(1720,725),(1380,725)]])
# side glass: the white floor in it, held back
GLASS=dict(side=[[(395,440),(860,440),(850,735),(395,735)],[(905,440),(1290,440),(1290,735),(905,735)]])
KEEP=dict(front=[[(1090,700),(1420,640),(1430,960),(1090,970)],[(515,700),(620,700),(610,940),(515,930)],[(590,720),(1075,740),(1065,980),(590,960)]],nose=[[(860,690),(1970,690),(1970,970),(860,970)]],rear=[[(585,930),(680,930),(680,1010),(585,1010)],[(1190,930),(1380,930),(1380,1030),(1190,1030)],[(690,670),(785,670),(785,775),(690,775)],[(840,190),(1090,170),(1090,260),(840,280)]],back=[[(860,950),(1060,950),(1060,1150),(860,1150)],[(1780,950),(1990,950),(1990,1150),(1780,1150)],[(1262,712),(1360,712),(1360,810),(1262,810)],[(1200,220),(1680,220),(1680,280),(1200,280)]],side=[[(2330,770),(2440,770),(2440,850),(2330,850)],[(280,960),(330,960),(330,1030),(280,1030)]])
SPARE=[(222,700),(236,645),(262,612),(302,597),(357,590),(350,690),(333,780),(318,870),(318,948),(286,934),(254,900),(234,850),(224,780)]      # the cover of the spare wheel from the side stayed black on the white car
D.PLATE['side']=[SPARE]
# the roof stayed black on the white car in two views: it is paint where it is paint in the desert
ROOF=dict(front=[(1150,380),(1150,330),(1420,240),(1800,205),(1812,262),(1798,279),(1424,322),(1190,368)],side=[(370,345),(1775,345),(1775,416),(1500,409),(900,406),(430,404),(370,412)])
def roof(v): m=cv2.imread(D.ROOT+f'scenes/desert/{D.SLUG}/{v}-maps.webp')[...,1]; m=cv2.copyMakeBorder(cv2.resize(m,(W-4,H),interpolation=cv2.INTER_CUBIC),0,0,2,2,cv2.BORDER_REPLICATE); return m.astype(np.float32)/255*poly(ROOF[v],2)
D.MORE={v:roof for v in ROOF}
def photo(v):
    k=L(cv2.imread(SRC+f'black-{v}.webp')); w=L(cv2.imread(SRC+f'white-{v}.webp')); car=cv2.resize(cv2.imread(D.LAY+f'car-{v}.png',0),(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; car=np.clip(car,0,1); lum=k@LW
    zone=np.clip(sum([poly(q,2) for q in TYRE.get(v,[])]+[sm(1.04,1.0,np.hypot((X-cx)/a,(Y-cy)/b)) for cx,cy,a,b in WHEEL.get(v,[])]),0,1)
    gap=((lum>.42)&(car>.02)&(k.max(-1)-k.min(-1)<.25)&(Y>GROUND[v]-130)).astype(np.uint8); n,l,z,_=cv2.connectedComponentsWithStats(np.maximum(gap,(car<.3).astype(np.uint8))); gap=gap*np.isin(l,np.unique(l[car<.02])[np.unique(l[car<.02])>0]); gap=cv2.morphologyEx(gap.astype(np.uint8),cv2.MORPH_OPEN,E(3)); car=car*(1-bl(cv2.dilate(gap,E(2)),1.2))      # floor and wall that show between the wheels
    rand=(lum>.5)&(car>.3)&(Y<GROUND[v]-130)&(cv2.distanceTransform((car>.5).astype(np.uint8),cv2.DIST_L2,5)<20); n,l=cv2.connectedComponents((rand|(car<=.3)).astype(np.uint8)); rand=rand&np.isin(l,np.unique(l[car<.02])); out_=rand&(roof(v)<.4) if v=='front' else rand&False; car=car*(1-np.clip(bl(cv2.dilate(out_.astype(np.uint8),E(2)),1),0,1)); rand=rand&~out_; k=np.where(bl(rand,.8)[...,None]>.35,np.minimum(k,.012),k); lum=k@LW      # a breath of wall inside the outline
    img=cv2.imread(SRC+f'black-{v}.webp'); own=np.zeros((H,W),np.float32)      # the whole tyre: in the desert its foot stands in the sand
    for q in TYRE.get(v,[])+[[(cx-236,cy-20),(cx+236,cy-20),(cx+200,cy+150),(cx+100,cy+212),(cx-100,cy+212),(cx-200,cy+150)] for cx,cy,a,b in WHEEL.get(v,[])]:
        q=np.int32(q); x0,y0=q.min(0)-60; x1,y1=q.max(0)+[60,40]; y1=min(y1,H); c=(slice(y0,y1),slice(x0,x1)); z=np.zeros((H,W),np.uint8); cv2.fillPoly(z,[q],1); z=cv2.dilate(z,E(16))[c]; m=np.where(z>0,3,0).astype(np.uint8); m[(car[c]>.9)&(z==0)]=1; m[cv2.erode((car[c]>.9).astype(np.uint8),E(8))>0]=1; m[(lum[c]>.42)&(car[c]<.5)]=0; m[(Y[c]>FOOT[v]+1)]=0
        cv2.grabCut(np.ascontiguousarray(img[c]),m,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK); z=((m==1)|(m==3)).astype(np.uint8); z=cv2.morphologyEx(cv2.morphologyEx(z,cv2.MORPH_OPEN,E(5)),cv2.MORPH_CLOSE,E(5)); n,l,st,_=cv2.connectedComponentsWithStats(z); z=(l==1+st[1:,4].argmax()).astype(np.float32); own[c]=np.maximum(own[c],sm(.3,.7,bl(z,2.5)))
    foot=sm(FOOT[v]-150,FOOT[v]-130,Y) if v in('nose','back','side') else 0; car=np.maximum(car,own)*(1-foot)+own*foot; zone=np.maximum(zone*(car>.02),bl(own,1)*(zone>.001))
    near=cv2.distanceTransform((car<.5).astype(np.uint8),cv2.DIST_L2,5); body=car
    # no blue, no orange: red stays
    mx,mn=k.max(-1),k.min(-1); red=sm(.42,.68,(k[...,0]-np.maximum(k[...,1],k[...,2]))/(k[...,0]+.01))*sm(.02,.05,k[...,0]); lamp=np.clip(sum((poly(q,4) for q in KEEP.get(v,[])),np.zeros((H,W),np.float32)),0,1) if v in('rear','back') else 0; red=np.maximum(red,lamp*sm(.10,.3,(k[...,0]-np.maximum(k[...,1],k[...,2]))/(k[...,0]+.01))*(k[...,1]<k[...,2]*1.25)); red=bl(red if v!='nose' else red*0,1)[...,None]; k=lum[...,None]*(1-red)+k*red
    def white(a): g=a@LW; r=sm(.42,.68,(a[...,0]-np.maximum(a[...,1],a[...,2]))/(a[...,0]+.01))[...,None]; return g[...,None]*(1-r)+a*r
    w=white(w)
    # the hard white lines
    paint=sm(.12,.35,bl((w@LW)-lum,1.5))*car; keep=np.clip(sum((poly(q,4) for q in KEEP.get(v,[])),np.zeros((H,W),np.float32)),0,1)*(1-paint); rim=np.zeros((H,W),np.float32)
    for cx,cy,a,b in D.RIM.get(v,[]): rim=np.maximum(rim,sm(1.06,1.02,np.hypot((X-cx)/a,(Y-cy)/b)))
    g=k@LW; flat=cv2.morphologyEx(g,cv2.MORPH_OPEN,E(6)); flat=np.minimum(bl(flat,2),g); stay=np.where(paint>.5,.07,.13); stay=np.maximum(np.maximum(stay,keep),rim*.62); g2=flat+(g-flat)*stay; line=(g2/np.maximum(g,1e-4))[...,None]; inside=sm(.5,1,car)[...,None]; k=k*(1-inside+inside*np.clip(line,0,1))
    g=k@LW; lim=np.where(g>.14,.14+.3*(g-.14),g); k=k*(1-paint[...,None]*(1-(lim/np.maximum(g,1e-4))[...,None]))      # and the wide ones on the paint
    for q in GLASS.get(v,[]): z=poly(q,2)[...,None]; g=k@LW; k=k*(1-z)+(g/(1+5.5*g))[...,None]*z
    # rubber
    t=np.zeros((H,W),np.float32)
    for q in TYRE.get(v,[]): t=np.maximum(t,np.clip(bl(cv2.dilate(u8(poly(q,1)),E(14))/255.,3),0,1))
    for cx,cy,a,b in WHEEL.get(v,[]): t=np.maximum(t,sm(1.03,.99,np.hypot((X-cx)/a,(Y-cy)/b)))
    t=t*(1-rim)*(1-paint)*body; g=k@LW; k=k*(1-t[...,None])+(.0035+.30*np.minimum(g,.25)**1.05)[...,None]*t[...,None]
    for q in SEE.get(v,[]): z=poly(q,1)*sm(.45,.75,k@LW); k=k*(1-z[...,None])+np.minimum(k@LW/.96,1)[...,None]*BG*z[...,None]
    # the floor: how much darker the car makes it
    r=np.clip(lum/.90,0,1); out=(1-np.clip(body,0,1))*(near>2); soft=bl(r*out,20)/(bl(out,20)+1e-3); mid=bl(r*out,5)/(bl(out,5)+1e-3); far=near.copy(); f=sm(8,90,far); r=mid*(1-f)+soft*f; foot=cv2.distanceTransform(((body<.5)|(Y<GROUND[v])).astype(np.uint8),cv2.DIST_L2,5)
    r=1-(1-r)*sm(430,30,foot)*sm(GROUND[v]-60,GROUND[v]+40,Y)*sm(H-6,H-150,Y); floor=BG*r[...,None]
    a=np.clip(body,0,1)[...,None]; o=floor*(1-a)+k*a; w=floor*(1-a)+w*a; return np.clip(o,0,1),np.clip(w,0,1)
def build(v):
    o,w=photo(v); cv2.imwrite(SRC+f'photo-{v}.webp',S(o)[...,::-1],[64,95]); old=D.View.__init__
    def init(s,v_):      # the exact picture, not the packed one, so that the room keeps its tone
        old(s,v_); s.k=o.copy(); s.w=np.where(s.car[...,None]>.02,w,o)
    D.View.__init__=init; s,box=D.build(v); D.View.__init__=old; box[3]=round(FOOT[v]/H,4); return s,box
if __name__=='__main__':
    os.makedirs(D.OUT,exist_ok=True); cv2.imwrite(D.OUT+'room.webp',np.full((8,8,3),ROOM[::-1],np.uint8),[64,101]); R={}
    for v in sys.argv[1:] or D.VIEWS: R[v]=build(v); print('   box',R[v][1]); R[v][0].w=R[v][0].k=None
    f=D.ROOT+f'scenes/white/{D.SLUG}.json'
    if not os.path.exists(f): json.dump(dict(version='1',closeups=[],views=json.load(open(D.ROOT+f'scenes/desert/{D.SLUG}.json'))['views']),open(f,'w'))
    D.write(R)
