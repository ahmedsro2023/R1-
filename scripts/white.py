"""The White studio of the G 63: five photographs in an empty white room, made one room.
   python3 scripts/white.py [view ...]      needs what desert.py needs. Raise "version" in scenes/white/<car>.json afterwards, then run scripts/colour-check.
   scripts/white/: black-<view> is the photograph, white-<view> the same car in white. Both are laid exactly on the desert photograph of that view: the same car stands in the same place, so its outline, masks, wheels, tips and the outlines drawn by hand in desert.py serve here too.
   photo(): every photograph gets the same ground and wall, drawn by room(), which goes on outside the photograph, so a screen of any shape is filled and shows no edge. Of the old floor only what the car does to it stays: its shadow and a soft reflection, without colour.
   The car loses the blue and orange of the old light (red lamps and calipers stay red), the tyres are black again, and the hard white lines along its edges are calmed."""
import json, os, sys, numpy as np, cv2, desert as D
from desert import W,H,X,Y,L,LW,S,E,N,bl,sm,poly,u8
HERE=D.HERE; SRC=HERE+'/white/'; WALL,WHITE,FLOOR=(243,244,246),(254,254,255),(236,237,240)
def room(x,y):      # one room for all views. x, y: from the middle of the car and from the lowest point of its tyres, in widths of the photograph. A bright wall, brightest behind the car; a floor one can only just tell from it; a pool of light on it
    f=lambda c:(np.float32(c)/255)**2.2; e=lambda a,b,cx,cy:np.exp(-.5*(((x-cx)/a)**2+((y-cy)/b)**2))[...,None]; g=sm(-.24,.10,y)[...,None]; wall=f(WALL)+(f(WHITE)-f(WALL))*e(.42,.26,0,-.24); floor=f(FLOOR)+(f(WHITE)-f(FLOOR))*.72*e(.46,.10,0,.015); return wall*(1-g)+floor*g

D.FLANK=.85; D.SCENE='white'; D.SRC=SRC; D.OUT=D.ROOT+'scenes/white/'+D.SLUG+'/'; D.TONE=dict(cap=(.97,.97,.98),trim=(1,1,1),low=(1,1,1),wheel=(.96,.96,.97),up=(1.12,1.12,1.14),down=(.92,.92,.93),tips=(.97,.97,.98),light=[[1,1,1.005],[1,1,1]])
D.SHADE=[.01,.5,0]; D.ROUND=dict(desktop=dict(src='room.webp',at=[-3,-3,4,4]),phone=dict(src='room.webp',at=[-3,-3,4,4])); RX=3.5; D.REACH=lambda v:[round(MID[v]-RX,4),round((FOOT[v]/W-RX)*W/H,4),round(MID[v]+RX,4),round((FOOT[v]/W+RX)*W/H,4)]
GROUND=dict(front=1150,nose=1245,side=1235,rear=1160,back=1240)      # from here down there is floor beside and under the car
FOOT=dict(front=1478,nose=1424,side=1404,rear=1513,back=1413)      # the lowest point of the tyres
MID={q['k']:(q['box'][0]+q['box'][1])/2 for q in json.load(open(D.ROOT+f'scenes/desert/{D.SLUG}.json'))['views']}
backdrop=lambda v:room((X-2)/(W-4)-MID[v],(Y-FOOT[v])/W)
# where the tyres stand: middle, half width of the foot, height. Between them runs the ground line, for the reflection
STAND=dict(front=[(800,100,1342),(1590,110,1474),(2300,62,1210)],nose=[(880,105,1421),(1948,105,1421)],side=[(668,92,1402),(2205,92,1400)],rear=[(850,105,1384),(1615,110,1510),(2280,62,1260)],back=[(930,105,1410),(1915,105,1411)])
# tyres, without the rim: outer edge
TYRE=dict(
front=[[(1560,930),(1640,905),(1730,920),(1790,1010),(1800,1160),(1770,1330),(1725,1440),(1600,1480),(1500,1470),(1420,1420),(1385,1290),(1480,1280),(1500,1100)],[(560,1230),(900,1270),(880,1330),(780,1350),(650,1345),(590,1290)],[(2225,880),(2310,845),(2365,920),(2370,1060),(2345,1190),(2290,1212),(2190,1200),(2135,1140),(2220,1060)]],
nose=[[(762,1170),(1020,1290),(1010,1380),(980,1422),(800,1424),(765,1330)],[(1805,1290),(2065,1170),(2065,1340),(2030,1424),(1860,1424),(1810,1370)]],
rear=[[(1560,970),(1660,940),(1745,965),(1800,1080),(1805,1230),(1770,1400),(1705,1500),(1620,1514),(1500,1500),(1420,1420),(1390,1280),(1500,1180)],[(655,1195),(1060,1240),(1020,1320),(920,1385),(760,1380),(690,1300)],[(2220,930),(2290,905),(2345,960),(2355,1090),(2330,1230),(2290,1262),(2180,1250),(2125,1200),(2200,1100)]],
back=[[(815,1160),(1060,1250),(1050,1380),(1020,1412),(840,1412),(820,1330)],[(1780,1250),(2030,1160),(2030,1330),(2000,1413),(1820,1413),(1785,1330)]])
WHEEL=dict(side=[(668,1198,222,214),(2210,1196,222,214)])
# glass one can see the room through: as light as the room. Lamps, grille and stars keep their sparkle
SEE=dict(side=[[(1380,520),(1700,520),(1720,725),(1380,725)]],front=[[(1135,375),(1352,375),(1352,572),(1135,572)]],rear=[[(1915,440),(2085,440),(2085,670),(1915,670)]],back=[[(1085,450),(1690,450),(1690,600),(1085,600)]],nose=[[(1250,480),(1610,480),(1610,605),(1250,605)]]); LIFT=dict(front=(.30,.55),rear=(.30,.55),back=(.16,.34),nose=(.07,.14),side=(.45,.75))
# side glass: the white floor in it, held back
GLASS=dict(side=[[(395,440),(860,440),(850,735),(395,735)],[(905,440),(1290,440),(1290,735),(905,735)]])
KEEP=dict(front=[[(1090,700),(1420,640),(1430,960),(1090,970)],[(515,700),(620,700),(610,940),(515,930)],[(590,720),(1075,740),(1065,980),(590,960)]],nose=[[(860,690),(1970,690),(1970,970),(860,970)]],rear=[[(585,930),(680,930),(680,1010),(585,1010)],[(1190,930),(1380,930),(1380,1030),(1190,1030)],[(690,670),(785,670),(785,775),(690,775)],[(840,190),(1090,170),(1090,260),(840,280)]],back=[[(860,950),(1060,950),(1060,1150),(860,1150)],[(1780,950),(1990,950),(1990,1150),(1780,1150)],[(1262,712),(1360,712),(1360,810),(1262,810)],[(1200,220),(1680,220),(1680,280),(1200,280)]],side=[[(2330,770),(2440,770),(2440,850),(2330,850)],[(280,960),(330,960),(330,1030),(280,1030)]])
def curve(p,n=12):      # a smooth line through the points
    from scipy.interpolate import CubicSpline; p=np.float64(p); u=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; return [tuple(q) for q in CubicSpline(u,p)(np.linspace(0,u[-1],len(p)*n))]
# the back of the car from the side. The cover of the spare wheel stayed black on the white car; it and the corner of the bumper get a clean outline of their own
COVER=curve([(359,594),(322,596),(293,603),(270,618),(254,644),(243,680),(236,722),(232,770),(234,815),(241,856),(253,893),(269,917),(288,931),(314,938)]); SPARE=COVER+[(317,860),(322,780),(340,690),(359,594)]
BACK=COVER+[(313,944),(293,970),(292,978),(295,1008),(302,1019),(264,1041)]+curve([(254,1049),(249,1062),(249,1092),(253,1122),(263,1143),(281,1160),(305,1172),(346,1185),(392,1195),(414,1198)])+[(414,560),(372,560)]
D.PLATE['side']=[SPARE]; D.THIN=dict(side=[[(249,1054),(282,1066),(289,1120),(302,1172),(262,1146),(249,1122)]])
# the roof stayed black on the white car in two views: it is paint where it is paint in the desert
ROOF=dict(front=[(1150,380),(1150,330),(1420,240),(1800,205),(1812,262),(1798,279),(1424,322),(1190,368)],side=[(370,345),(1775,345),(1775,416),(1500,409),(900,406),(430,404),(370,412)])
def roof(v): m=cv2.imread(D.ROOT+f'scenes/desert/{D.SLUG}/{v}-maps.webp')[...,1]; m=cv2.copyMakeBorder(cv2.resize(m,(W-4,H),interpolation=cv2.INTER_CUBIC),0,0,2,2,cv2.BORDER_REPLICATE); return m.astype(np.float32)/255*poly(ROOF[v],2)
D.MORE={v:roof for v in ROOF}
KNOT=([0,.08,.33,.47,.60,.80,1],[1.07,1.04,.97,1.13,.97,.78,.62]); SIDE=dict(front=[(1400,640),(1800,300),(2500,300),(2500,1500),(1480,1500)],rear=[(300,100),(1290,100),(1390,800),(1390,1400),(300,1400)])      # the side of the car that is turned away from the light
def star(v):      # drawn: a ring and three arms that taper to it
    cx,cy,a,b=D.STAR[v]; x,y=(X-cx)/a,(Y-cy)/b; q=np.hypot(x,y); e=1.1/a; f=sm(1+e,1-e,q)*sm(.86-e,.86+e,q)
    for w_ in(-90,30,150): c_,s_=np.cos(np.radians(w_)),np.sin(np.radians(w_)); u,p_=x*c_+y*s_,np.abs(-x*s_+y*c_); g_=.135-.095*np.clip(u,0,1); f=np.maximum(f,sm(g_+e,g_-e,p_)*sm(-.13-e,-.13+e,u)*sm(.95+e,.95-e,u))
    return f.astype(np.float32),sm(1.20,1.12,q)
def high(v): q=BOX[v]; return (Y/H-q[2])/(q[3]-q[2])
def shape(v):
    f=np.interp(high(v),*KNOT).astype(np.float32); f=1+(f-1)*(1 if v=='side' else .8)
    if v in SIDE: f=f*(1-.13*poly(SIDE[v],26))
    if v=='side':      # the cover is round: it turns away at its edge and under the body
        c=np.float32(COVER); i=np.argsort(c[:,1]); l=np.interp(Y[:,0],c[i,1],c[i,0])[:,None]; u=np.clip((X-l)/np.maximum(np.interp(Y[:,0],[594,780,940],[359,322,314])[:,None]-l,8),0,1); z=poly(SPARE,1); f=f*(1-z)+f*z*(.60+.46*sm(0,.5,u)-.34*sm(.72,1,u)); f=f*(1+.05*(X/W-.5))
    return f
BOX={q['k']:q['box'] for q in json.load(open(D.ROOT+f'scenes/desert/{D.SLUG}.json'))['views']}; D.SHAPE=shape; D.STARS=star
SPARE_REAR=[(600,560),(700,490),(860,490),(960,620),(960,860),(860,980),(700,980),(600,860)]      # half of the cover mirrored the white wall
# the star plate on the spare wheel, black in this photograph: body colour, with the star of the desert photograph, which stands on the same place. FACE: the face of the cover, which mirrored the white wall on one half
PATCH=[(700,690),(722,668),(756,664),(884,654),(894,662),(892,772),(884,780),(740,786),(712,776),(698,740)]
FACE=[(611,700),(617,640),(636,580),(668,530),(706,500),(750,492),(800,512),(842,556),(870,620),(884,700),(881,770),(863,835),(831,890),(787,926),(745,937),(704,926),(664,890),(634,835),(617,770)]
DOTS=dict(rear=[[(900,540),(990,560),(1012,700),(1002,860),(960,970),(860,1016),(700,1010),(636,976),(760,984),(850,956),(918,850),(946,700)],[(1100,1022),(1420,1022),(1420,1078),(1100,1078)],[(960,560),(1180,700),(1180,900),(1000,900)]])      # specks of light, and their dark counterparts on the white car
CALM=dict(rear=[[(655,1040),(760,1036),(1000,1052),(1045,1056),(1110,1058),(1107,1204),(1010,1200),(780,1166),(655,1146)],[(590,1142),(780,1164),(1010,1198),(1180,1212),(1232,1248),(1232,1275),(590,1262)]])      # black parts of the bumper with a drawn white line along every edge
D.THIN['rear']=CALM['rear']
PIPE=dict(side=[(1050,1247,29,23),(1131,1249,29,25)],rear=[(1877,1246,24,25),(1922,1238,23,25)]); D.OLD={**D.OLD,**{k:[(x,y,a*.95,b*.95) for x,y,a,b in q] for k,q in PIPE.items()}}
# the tyres from the side, as they stand: what the photograph shows beside them is shadow
ROUND_=[curve([(452,1200),(459,1262),(478,1306),(508,1350),(552,1382),(606,1400)],8)+[(744,1402)]+curve([(744,1402),(790,1378),(826,1340),(852,1298),(872,1250),(884,1200)],8),curve([(1952,1200),(1966,1250),(1992,1300),(2030,1345),(2070,1377),(2112,1397)],8)+[(2276,1400)]+curve([(2276,1400),(2318,1380),(2356,1342),(2388,1298),(2408,1250),(2418,1200)],8)]
# the inner edge of both tyres, head on and from behind: height, left tyre, right tyre
INNER=dict(nose=([1288,1330,1370,1403,1416,1425],[1017,1015,1008,998,990,978],[1808,1810,1817,1829,1838,1850]),back=([1318,1343,1378,1392,1404,1414],[1046,1042,1034,1029,1023,1012],[1792,1794,1800,1805,1811,1822]))
def specks(a,v,dark):
    g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY); z=np.zeros((H,W),np.uint8)
    for q in DOTS[v]: cv2.fillPoly(z,[np.int32(q)],1)
    b=((cv2.morphologyEx(g,cv2.MORPH_CLOSE if dark else cv2.MORPH_OPEN,E(15)).astype(int)-g)*(1 if dark else -1)>45).astype(np.uint8); n,l,s,_=cv2.connectedComponentsWithStats(b); b=np.isin(l,[i for i in range(1,n) if s[i,4]<520 and max(s[i,2],s[i,3])<48]); b=cv2.dilate((b&(z>0)).astype(np.uint8),E(4)); return cv2.inpaint(a,b,5,cv2.INPAINT_TELEA)
def photo(v):
    k8,w8=cv2.imread(SRC+f'black-{v}.webp'),cv2.imread(SRC+f'white-{v}.webp')
    if v in DOTS: k8,w8=specks(k8,v,False),specks(w8,v,True)
    k,w=L(k8),L(w8)
    if v=='rear': z=poly(PATCH,1.5)[...,None]; w=w*(1-z)+.94*z; face=poly(FACE,5)[...,None]; k=k*(1-face)+(.006+.014*sm(900,500,Y))[...,None]*face; z=z*(1-face); k=k*(1-z)+.012*z; z=poly([(597,938),(601,912),(609,902),(641,901),(656,921),(678,942),(655,941),(618,936)],1.2)[...,None]; k=k*(1-z)+.010*z      # and the wall mirrored above the left lamp
    if v=='back':      # the black plate beside the star: filled from the paint above and below it
        z=poly([(1318,704),(1524,708),(1526,824),(1318,824)],2)[...,None]; x_=np.clip(np.arange(W),0,1496); a_,b_=[cv2.GaussianBlur(k[y-4:y+4].mean(0)[x_][None],(0,0),14) for y in(694,838)]; u_=sm(700,828,Y)[...,None]; k=k*(1-z)+(a_*(1-u_)+b_*u_)*z; w=w*(1-z)+.94*z
    car=cv2.resize(cv2.imread(D.LAY+f'car-{v}.png',0),(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; car=np.clip(car,0,1); lum=k@LW; BG=backdrop(v)
    if v=='side': z=sm(412,404,X)*sm(590,596,Y)*sm(1214,1206,Y); car=car*(1-z)+poly(BACK,.7)*z
    zone=np.clip(sum([poly(q,2) for q in TYRE.get(v,[])]+[sm(1.04,1.0,np.hypot((X-cx)/a,(Y-cy)/b)) for cx,cy,a,b in WHEEL.get(v,[])]),0,1)
    gap=((lum>.42)&(car>.02)&(k.max(-1)-k.min(-1)<.25)&(Y>GROUND[v]-130)).astype(np.uint8); n,l,z,_=cv2.connectedComponentsWithStats(np.maximum(gap,(car<.3).astype(np.uint8))); gap=gap*np.isin(l,np.unique(l[car<.02])[np.unique(l[car<.02])>0]); gap=cv2.morphologyEx(gap.astype(np.uint8),cv2.MORPH_OPEN,E(3)); car=car*(1-bl(cv2.dilate(gap,E(2)),1.2))      # floor and wall that show between the wheels
    up=Y<GROUND[v]-130; b=(car>.5).astype(np.uint8); din,dout=[cv2.distanceTransform(q,cv2.DIST_L2,5) for q in(b,1-b)]; free=(dout>=7)|((lum>.60)&(din<9)); n,l=cv2.connectedComponents(free.astype(np.uint8)); free=np.isin(l,np.unique(l[dout>40])[np.unique(l[dout>40])>0]); edge=1-bl(free,1.0); near_=up&((din<11)|(dout<9)) if v!='side' else up&((din<11)|(dout<9))&(X>420); mix=bl(near_,1.5); car=car*(1-mix)+np.minimum(edge,1)*mix      # the outline against the wall, read from the photograph itself: a clean edge
    rim_=(cv2.distanceTransform((car>.5).astype(np.uint8),cv2.DIST_L2,5)<4)&up; k=np.where(bl(rim_,.8)[...,None]>.4,cv2.erode(k,E(3)),k); lum=k@LW
    img=cv2.imread(SRC+f'black-{v}.webp'); own=np.zeros((H,W),np.float32)      # the whole tyre: in the desert its foot stands in the sand
    for q in TYRE.get(v,[])+[[(cx-236,cy-20),(cx+236,cy-20),(cx+200,cy+150),(cx+100,cy+212),(cx-100,cy+212),(cx-200,cy+150)] for cx,cy,a,b in WHEEL.get(v,[])]:
        q=np.int32(q); x0,y0=q.min(0)-60; x1,y1=q.max(0)+[60,40]; y1=min(y1,H); c=(slice(y0,y1),slice(x0,x1)); z=np.zeros((H,W),np.uint8); cv2.fillPoly(z,[q],1); z=cv2.dilate(z,E(16))[c]; m=np.where(z>0,3,0).astype(np.uint8); m[(car[c]>.9)&(z==0)]=1; m[cv2.erode((car[c]>.9).astype(np.uint8),E(8))>0]=1; m[(lum[c]>.42)&(car[c]<.5)]=0; m[(Y[c]>FOOT[v]+1)]=0
        cv2.grabCut(np.ascontiguousarray(img[c]),m,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK); z=((m==1)|(m==3)).astype(np.uint8); z=cv2.morphologyEx(cv2.morphologyEx(z,cv2.MORPH_OPEN,E(5)),cv2.MORPH_CLOSE,E(5)); n,l,st,_=cv2.connectedComponentsWithStats(z); z=(l==1+st[1:,4].argmax()).astype(np.float32); own[c]=np.maximum(own[c],sm(.3,.7,bl(z,2.5)))
    if v=='side': own=np.maximum(poly(ROUND_[0],.9),poly(ROUND_[1],.9))
    foot=sm(FOOT[v]-150,FOOT[v]-130,Y) if v in('nose','back','side') else 0; car=np.maximum(car,own)*(1-foot)+own*foot
    if v in INNER:
        h_,a_,b_=INNER[v]; l_,r_=[np.interp(Y[:,0],h_,q)[:,None] for q in(a_,b_)]; z=sm(h_[0]-2,h_[0]+6,Y)*(np.abs(X-(l_+r_)/2)<(r_-l_)/2+70); car=car*(1-z)+np.maximum(sm(l_+1.2,l_-1.2,X),sm(r_-1.2,r_+1.2,X))*sm(FOOT[v]+1,FOOT[v]-1,Y)*z
    zone=np.maximum(zone*(car>.02),bl(own,1)*(zone>.001))
    for cx,cy,a,b in PIPE.get(v,[]): car=np.maximum(car,sm(1.03,.99,np.hypot((X-cx)/a,(Y-cy)/b)))
    near=cv2.distanceTransform((car<.5).astype(np.uint8),cv2.DIST_L2,5); body=car
    # no blue, no orange: red stays
    mx,mn=k.max(-1),k.min(-1); red=sm(.42,.68,(k[...,0]-np.maximum(k[...,1],k[...,2]))/(k[...,0]+.01))*sm(.02,.05,k[...,0]); lamp=np.clip(sum((poly(q,4) for q in KEEP.get(v,[])),np.zeros((H,W),np.float32)),0,1) if v in('rear','back') else 0; red=np.maximum(red,lamp*sm(.10,.3,(k[...,0]-np.maximum(k[...,1],k[...,2]))/(k[...,0]+.01))*(k[...,1]<k[...,2]*1.25)); only=np.zeros((H,W),np.float32)
    for cx,cy,a,b in D.RIM.get(v,[]): only=np.maximum(only,sm(1.06,1.02,np.hypot((X-cx)/a,(Y-cy)/b)))
    for x0,y0,x1,y1 in D.CAL.get(v,[]): only=only*(1-poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],3))
    k=k*(1-only*red*.8)[...,None]; lum=k@LW; red=bl(red*(1-only) if v!='nose' else red*0,1)[...,None];      # no second caliper mirrored in the rim
    k=lum[...,None]*(1-red)+k*red
    if v=='rear':      # the lit tail lamps, red as in the showrooms
        z=np.maximum(poly([(590,936),(680,943),(680,1008),(590,1008)],2),poly([(1196,938),(1378,930),(1382,1022),(1196,1026)],2))*sm(.18,.5,lum); k=k*(1-z[...,None])+lum[...,None]*np.float32([1,.20,.14])*z[...,None]
    def white(a): g=a@LW; r=sm(.42,.68,(a[...,0]-np.maximum(a[...,1],a[...,2]))/(a[...,0]+.01))[...,None]; return g[...,None]*(1-r)+a*r
    w=white(w)
    # the hard white lines
    paint=sm(.12,.35,bl((w@LW)-lum,1.5))*car; keep=np.clip(sum((poly(q,4) for q in KEEP.get(v,[])),np.zeros((H,W),np.float32)),0,1)*(1-paint); rim=np.zeros((H,W),np.float32)
    for cx,cy,a,b in D.RIM.get(v,[]): rim=np.maximum(rim,sm(1.06,1.02,np.hypot((X-cx)/a,(Y-cy)/b)))
    calm=np.clip(sum((poly(q,2) for q in CALM.get(v,[])),np.zeros((H,W),np.float32)),0,1)*(1-poly([(725,1060),(765,1060),(765,1135),(725,1135)],4)); g=k@LW; flat=cv2.morphologyEx(g,cv2.MORPH_OPEN,E(6)); flat=np.minimum(bl(flat,2),g); stay=np.where(paint>.5,.07,.13); stay=np.maximum(np.maximum(stay,keep),rim*.62)*(1-.93*calm); g2=flat+(g-flat)*stay; line=(g2/np.maximum(g,1e-4))[...,None]; inside=sm(.5,1,car)[...,None]; k=k*(1-inside+inside*np.clip(line,0,1))
    g=k@LW; dull=.34-(.26*poly(SPARE_REAR,8) if v=='rear' else 0); lim=np.where(g>.02,.02+dull*(g-.02),g); k=k*(1-paint[...,None]*(1-(lim/np.maximum(g,1e-4))[...,None]))      # and the wide ones on the paint
    for q in GLASS.get(v,[]): z=poly(q,2)[...,None]; g=k@LW; k=k*(1-z)+(g/(1+5.5*g))[...,None]*z
    # rubber
    t=np.zeros((H,W),np.float32)
    for q in TYRE.get(v,[]): t=np.maximum(t,np.clip(bl(cv2.dilate(u8(poly(q,1)),E(14))/255.,3),0,1))
    for cx,cy,a,b in WHEEL.get(v,[]): t=np.maximum(t,sm(1.03,.99,np.hypot((X-cx)/a,(Y-cy)/b)))
    t=t*(1-rim)*(1-paint)*body; g=k@LW; k=k*(1-t[...,None])+(.0035+.30*np.minimum(g,.25)**1.05)[...,None]*t[...,None]
    h=high(v); glow=.008*np.exp(-.5*((h-.455)/.05)**2)+.0025*sm(.75,.40,h); k=k+(glow*paint*(1 if v=='side' else .7))[...,None]      # the long soft lamps of the room, in the paint
    for q in SEE.get(v,[]): a,b=LIFT[v]; z=poly(q,1)*sm(a,b,lum)*(1-paint); k=k*(1-z[...,None])+.965*BG*z[...,None]
    for cx,cy,a,b in PIPE.get(v,[]): q=np.hypot((X-cx)/a,(Y-cy)/b); z=sm(1.03,.99,q)[...,None]; ring=sm(.74,.80,q); u=(Y-cy)/b; k=k*(1-z)+((.10+.42*np.exp(-((u+.75)/.35)**2)+.16*np.exp(-((u-.9)/.25)**2))*ring+.004*(1-ring))[...,None]*z      # two round pipes of steel
    if v=='side': b=L(cv2.imread(D.G+D.CV[v]['files']['base'].replace('{m}',''))); m_=np.load(D.LAY+'lay-side.npz'); up_=lambda a:cv2.warpAffine(a.astype(np.float32),np.float32([[16,0,0],[0,16,0]]),(W,H),borderMode=cv2.BORDER_REPLICATE); b=cv2.remap(cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC),X+up_(m_['x']),Y+up_(m_['y']),cv2.INTER_LINEAR); z=poly([(936,1162),(1920,1162),(1908,1214),(950,1214)],1.5)[...,None]; k=k*(1-z)+np.clip((b@LW)[...,None]*1.5,0,.9)*z; car=np.maximum(car,z[...,0]); body=car      # the running board: the metal one sees from the front
    if v in D.STAR:      # the star: chrome with a darker foot and a thin dark line round it
        metal,z=star(v); cx,cy,a,b=D.STAR[v]; ed=D.star_edge(metal); s_=np.clip(.62-.30*sm(-.9,.9,(Y-cy)/b)+.12*sm(.3,-.8,(X-cx)/a),0,.8)*metal+.012*(1-metal); k=k*(1-z[...,None])+(s_*(1-.9*ed))[...,None]*z[...,None]
    # the floor: how much darker the car makes it, wide and soft; then tight and dark where a tyre stands; then the tyres and the bumper again, mirrored and faint
    r=np.clip(lum/.90,0,1); out=(1-np.clip(body,0,1))*(near>2); soft=bl(r*out,26)/(bl(out,26)+1e-3); foot=cv2.distanceTransform(((body<.5)|(Y<GROUND[v])).astype(np.uint8),cv2.DIST_L2,5)
    r=1-.92*(1-soft)*sm(430,20,foot)*sm(GROUND[v]-60,GROUND[v]+40,Y)*sm(H-6,H-150,Y); xs,_,ys=zip(*STAND[v]); line=np.interp(X[0],xs,ys)
    if v in('front','rear'): i=-1; line=np.where(X[0]<xs[0],ys[0]-.10*(xs[0]-X[0]),np.where(X[0]>xs[-1],ys[-1]-.16*(X[0]-xs[-1]),line))
    line=line.astype(np.float32)[None]; under=Y-line; core=np.zeros((H,W),np.float32); mid_=core.copy()
    for cx,hw,y in STAND[v]: core=np.maximum(core,sm(1.25,.75,np.abs(X-cx)/hw)*np.exp(-.5*((Y-y)/5.5)**2)); mid_=np.maximum(mid_,np.exp(-.5*(((X-cx)/(hw*1.35))**2+((Y-y+4)/17)**2)))
    r=r*(1-.34*np.exp(-.5*((Y-line+34)/26)**2)*sm(xs[0]-60,xs[0]+60,X)*sm(xs[-1]+60,xs[-1]-60,X)); r=r*(1-.55*mid_)*(1-.80*core); flip=cv2.remap((k*body[...,None]).astype(np.float32),X,2*line-Y-3,cv2.INTER_LINEAR,borderValue=0); fa=cv2.remap(body.astype(np.float32),X,2*line-Y-3,cv2.INTER_LINEAR,borderValue=0); near_=np.clip(under/130,0,1)[...,None]; flip=bl(flip,2)*(1-near_)+bl(flip,9)*near_; fa=(bl(fa,2)[...,None]*(1-near_)+bl(fa,9)[...,None]*near_)*((under>-2)*np.exp(-np.maximum(under,0)/95)*.34*sm(H-4,H-90,Y))[...,None]
    floor=BG*r[...,None]; floor=floor*(1-fa)+(flip+.05)*fa*r[...,None]+floor*0
    a=np.clip(body,0,1)[...,None]; o=floor*(1-a)+k*a; w=floor*(1-a)+w*a; return np.clip(o,0,1),np.clip(w,0,1),car
def build(v):
    o,w,car=photo(v); cv2.imwrite(SRC+f'photo-{v}.webp',S(o)[...,::-1],[64,95]); old=D.View.__init__
    def init(s,v_):      # the exact picture, not the packed one, so that the room keeps its tone
        old(s,v_); s.k=o.copy(); s.car=car.astype(np.float32); s.w=np.where(s.car[...,None]>.02,w,o)
    D.View.__init__=init; s,box=D.build(v); D.View.__init__=old; box[3]=round(FOOT[v]/H,4); return s,box
if __name__=='__main__':
    os.makedirs(D.OUT,exist_ok=True); y,x=(np.mgrid[0:1400,0:1400]+.5)/1400*2*RX-RX; cv2.imwrite(D.OUT+'room.webp',S(room(x.astype(np.float32),y.astype(np.float32)))[...,::-1],[64,96]); R={}
    for v in sys.argv[1:] or D.VIEWS: R[v]=build(v); print('   box',R[v][1]); R[v][0].w=R[v][0].k=None
    f=D.ROOT+f'scenes/white/{D.SLUG}.json'
    if not os.path.exists(f): json.dump(dict(version='1',closeups=[],views=json.load(open(D.ROOT+f'scenes/desert/{D.SLUG}.json'))['views']),open(f,'w'))
    D.write(R)
