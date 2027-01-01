"""Makes every picture of the G 63's straight front view (view "nose" in car.json, files real/g63/head-*).
   python3 scripts/front-view.py      needs numpy, scipy, pillow, opencv. Running it again gives the same result; raise "version" in car.json afterwards, then run scripts/colour-check.
   front-view/black, white, matte.webp are one and the same car from straight ahead in three paints, already laid on each other. Black is the picture itself; white only tells how much light each panel returns, matte how soft paint shines.
   The outlines below are drawn by hand on the 1920 x 1080 picture, so every edge of the paint is exact: no holes, nothing on grille, lamps, mesh, rubber or black trim.
   The metal frames of the grille are the ones of the three-quarter view (chrome, nickel, gunmetal, black), turned to face the camera: the same grille in every view."""
import importlib.util, os, sys, numpy as np, cv2
from scipy import ndimage as N
HERE=os.path.dirname(os.path.abspath(__file__)); sp=importlib.util.spec_from_file_location('pm',HERE+'/paint-maps.py'); pm=importlib.util.module_from_spec(sp); sp.loader.exec_module(pm)
W,H,D,L,S,g,sm,mean,LW,yy,xx=pm.W,pm.H,pm.D,pm.L,pm.S,pm.g,pm.sm,pm.mean,pm.LW,pm.yy,pm.xx
rd=lambda p:cv2.imread(p)[...,::-1].astype(float); P='head'

def curve(p,n=6):      # a smooth closed line through the points
    p=np.array(p,float); a,b,c,d=np.roll(p,1,0),p,np.roll(p,-1,0),np.roll(p,-2,0); t=(np.arange(n)/n)[:,None,None]
    q=.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3); return q.transpose(1,0,2).reshape(-1,2)
def fill(p,f=.55,smooth=True,k=8):
    p=curve(p) if smooth else np.array(p,float); m=np.zeros((H*4,W*4),np.uint8); cv2.fillPoly(m,[np.round((p+.5)*4*16-8).astype(np.int32)],255,cv2.LINE_AA,4); return np.clip(g(cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA).astype(float)/255,f),0,1)

CAR=[(680,163),(692,158),(699,153),(712,150),(740,147),(800,141),(840,137.5),(880,134.5),(910,133),(940,131.5),(1000,130.5),(1040,131),(1060,133),(1110,135.5),(1160,139.5),(1220,141),(1240,143.5),(1255,148),(1262,153),(1268,155),(1273,165),(1279,185),(1286,210),(1297,245),(1308,290),(1316,320),
 (1326,358),(1328,348),(1327,335),(1325,322),(1331,315),(1350,315),(1375,320),(1395,330),(1402,338),(1406,350),(1405,365),(1402,377),(1394,383),(1370,385),(1334,385),(1336,405),(1339,417),(1349,420),(1354,432),(1362,441),(1371,448),(1376,462),(1380,475),(1382,490),(1387,497),(1396,496),(1401,502),(1396,512),(1391,522),(1392,530),(1400,528),(1420,533),(1442,541),(1450,555),(1454,580),(1455,640),(1455,700),(1453,740),(1454,770),(1453.5,800),(1452,850),(1449,890),(1443,920),(1436,942),(1425,958),(1405,965),(1370,967),(1330,967),(1300,962),(1290,952),(1283,935),(1277,905),(1270,878),
 (1240,879.5),(1200,880),(1100,879),(950,879),(800,880),(700,881),(668,881),(665,900),(658,925),(648,945),(640,957),(625,964),(560,966),(520,963),(500,956),(488,943),(478,923),(470,893),(467,860),(464.5,800),(462.5,760),(460,700),(458.5,645),(461,638),(461,580),(463,560),(470,547),(485,539),(505,534),(519,530.5),(517,522),(512,514),(511,505),(516,499),(527,499),(531,492),(534,482),(533,470),(540,462),(546,456),(556,438),(562,424),(568,421),(603,420),(613,417),(611,409),(618,385),
 (600,382),(580,385),(563,382),(552,372),(548,358),(549,345),(555,336),(570,326),(590,320),(610,318),(620,319),(622,330),(621,350),(622,366),(628,345),(640,300),(655,250),(668,205),(676,175)]
ROOF=[(697,159),(712,149),(740,143),(840,130),(960,124),(1060,126),(1220,136),(1245,142),(1259,151.5),(1238,153.5),(1100,152.5),(1020,153),(960,154),(900,155),(800,157.5),(720,160.5)]
BODY=[(703,172.5),(720,171),(800,167.8),(900,165),(1000,163.5),(1100,163),(1230,166),(1246,168.5),(1257,176),(1264,187),(1269,203),(1280,241),(1290,279),(1300,321),(1307,352),(1313,377),(1321,396),(1327,411),(1336,418),(1350,414),(1366,436),(1385,470),(1388,497),(1384,510),(1386,526),(1420,520),(1475,540),(1475,705),(1455,715),(1449,750),(1441,780),(1430,812),(1419,832),(1400,849.5),(1380,855.5),(1340,865),(1300,873),(1272,877.5),(1262,874),(1250,864),(1236,852),(1222,845),(1205,842.5),(1100,842.5),(950,843.5),(800,844),(690,844),(670,845),(655,852),(643,861),(632,870),(620,871.5),(580,863.5),(540,857.5),(518,852),(503,842),(490,827),(479,808),(470,788),(465,760),(461,715),(440,700),(440,540),(480,525),(516,527),(526,524),(524,500),(520,470),(535,450),(560,415),(600,417),(613,419),(616,411),(621,397),(631,386),(638,358),(645,331),(654,300),(661,276),(669,245),(677,218),(684,195),(688,184),(693,176.5)]
SCREEN=[(720,176.5),(706,179.5),(698,187),(692,201),(682,239),(671,279),(664.5,302),(660.5,321),(658,335),(660.5,345),(668,350.5),(682,352),(780,352),(892,351.5),(905,357),(914,361),(915,369),(926,374),(932,375),(937,366),(934.5,357),(930,352),(1060,352),(1156,352.5),(1178,360.5),(1180,372),(1189,380),(1197,377.5),(1203.5,362),(1202,352),(1262,352),(1274,348),(1282,340),(1286,328),(1284,312),(1278,281),(1270,241),(1260,201),(1254,187),(1247,176.5),(1236,171.5),(1220,170.5),(1100,168),(1000,168.5),(900,169.7),(800,172.3)]
GRILLE=[(741,495.5),(728,498),(722,505),(717,520),(711,550),(706.5,590),(705.5,612),(709,623),(717,630.5),(735,635.5),(800,640),(900,643),(1000,643),(1100,641),(1160,637),(1181,631),(1193,623),(1198,612),(1196.5,590),(1192,558),(1186,525),(1181,508),(1174,498),(1160,494.5),(1080,492.5),(1000,492),(900,492),(800,493.5)]
SLOT=[(727,670),(733,663),(741,658.5),(760,657.5),(950,658),(1155,658),(1165,659.5),(1172,664),(1176,669.5),(1150,670.5),(950,671),(760,671)]
MESH=[(736,748),(740,739),(748,733),(760,731),(950,730.5),(1130,731),(1143,734),(1152,742),(1156,752),(1156,812),(1152,823),(1142,828),(950,828),(750,827),(741,821),(736,812)]
MESHL=[(488,722),(492,713),(501,709),(540,713),(600,720),(640,726),(654,732),(660,743),(661,760),(661,804),(656,815),(631,830),(621,835),(600,834.5),(560,827),(513,818),(503,811),(495,799),(489,784),(486.5,750)]
MESHR=[(1237,744),(1241,734),(1250,727),(1300,718.5),(1350,712.5),(1400,709.5),(1410,711.5),(1416,720),(1418,745),(1414,784),(1407,800),(1395,814),(1380,820),(1330,829.5),(1288,837),(1274,835.5),(1258,826),(1243,813),(1237,803)]
BARL=[(683,680.5),(731,681),(729,690),(722,704),(720,720),(719.5,818),(715,828),(684,828.5),(678.5,821),(678,720),(679,704),(680.5,690)]
BARR=[(1169,680.5),(1216,680.5),(1219.5,690),(1220,704),(1220,820),(1215,829),(1184,829.5),(1178,821),(1178,720),(1177,706),(1173,692)]
LAMPL=[(577,494),(600,491.5),(640,492),(661,498),(673,512),(680,530),(684,552),(682,580),(678,611),(668,621),(655,626),(635,623),(600,617),(572,613),(557,603),(556,577),(555,550),(560,525),(568,507)]
LAMPR=[(1232,496),(1262,491),(1310,490),(1330,496),(1342,512),(1349,535),(1350,560),(1347,588),(1345,604),(1335,610),(1300,617),(1265,624),(1240,623.5),(1228,617),(1225,604),(1220,588),(1216,565),(1215,540),(1215.5,520),(1223,507)]
TURNL=[(563,421),(604,419.5),(613,426),(621,441),(623,452),(622,462),(616,466.5),(580,469),(548,470),(543,466),(548,456),(556,439)]
TURNR=[(1300,421),(1308,419),(1348,419.5),(1352,430),(1359,451),(1363.5,463),(1358,467),(1320,467),(1291,464.5),(1283,461),(1288,448),(1295,432)]
CAPL=[(550,338),(565,328),(580,321),(600,317),(614,317),(612,340),(610,358),(575,357),(545,355),(545,345)]; CAPLS=[(557,341),(575,342),(589,351),(578,353),(563,349)]
CAPR=[(1330,313),(1345,312),(1370,317),(1392,328),(1404,338),(1409,350),(1402,357),(1370,358.5),(1336,359),(1333,340)]; CAPRS=[(1357,351),(1378,344),(1398,341),(1399,347),(1376,351.5)]
BADGE=(950,414,17,8.5)
FRAME=[(706,471.5),(800,471),(950,470),(1100,468),(1200,463),(1204,500),(1209,570),(1216,640),(1218,662.5),(1176,663.5),(1165,658.5),(950,657.5),(742,658),(732,663.5),(685,663),(688,620),(697,550),(704,495)]
STARC=(949.5,569.3,60.2,57.2)

def star(c=STARC,k=8):
    """the star in its ring, straight on, in the light of the showroom. Gives cover and light"""
    cx,cy,ax,ay=c; r0=int(ax+8); x0,y0=int(cx)-r0,int(cy)-r0; n=2*r0+1; Y,X=np.mgrid[0:n*k,0:n*k]; u=((X+.5)/k+x0-cx-.5)/ax; v=((Y+.5)/k+y0-cy-.5)/ay; r=np.hypot(u,v); c_=np.zeros_like(r); l=np.zeros_like(r)
    for a in(-90,30,150):
        t=np.deg2rad(a); al=u*np.cos(t)+v*np.sin(t); ac=-u*np.sin(t)+v*np.cos(t); w=np.interp(al,[-.1,.0,.12,.93],[.10,.118,.112,.018]); on=(al>-.07*1)&(al<.935)&(np.abs(ac)<w)&(np.abs(ac)<(al*1.732+.0)+1e-9*0+.0+(al<=0)*9)
        s=np.sign(ac); nx,ny=-np.sin(t)*s,np.cos(t)*s; f=np.clip(-.55*nx-.72*ny,-1,1); q=np.where(f>0,.20+.50*np.maximum(f,0)**1.1,.030+.075*(1+f)); q=q*(.62+.62*np.clip(al,0,1)); q=q+.75*np.exp(-(ac/.010)**2)*(al>.03)+.45*np.exp(-((np.abs(ac)-w+.008)/.009)**2)*(f>-.45); l=np.where(on,q,l); c_=np.where(on,1,c_)
    ring=(r>.895)&(r<1); e=(r-.9475)/.0525; rad=np.stack([u,v],-1)/np.maximum(r,.01)[...,None]; th=np.arctan2(v,u); up_=np.clip(.5-.5*(rad[...,1]*.85+rad[...,0]*.4),0,1)
    glint=sum(a*np.exp(-((np.angle(np.exp(1j*(th-np.deg2rad(d)))))/w_)**2) for d,a,w_ in((-118,.95,.16),(-42,.75,.13),(-160,.35,.10),(24,.25,.08),(52,.45,.10),(122,.60,.12),(88,.35,.16)))
    line=lambda c0,w_:np.exp(-((e-c0)/w_)**2); env=.045+.10*up_+line(-.62,.20)*(.34+.50*(1-up_)+.5*glint)+line(.48,.24)*(.16+.62*up_+.7*glint)+line(-.05,.35)*glint*.55; env=env*np.where(np.abs(e)>.90,.35,1); l=np.where(ring,env,l); c_=np.where(ring,1,c_)
    bx=lambda a:a.reshape(n,k,n,k).mean((1,3)); A=np.zeros((H,W)); I=A.copy(); ca=bx(c_.astype(float)); A[y0:y0+n,x0:x0+n]=ca; I[y0:y0+n,x0:x0+n]=bx(l*c_)/np.maximum(ca,1e-3); return A,I

def out(a,n,m=(1024,576),q=92):
    i=a[...,::-1] if a.ndim==3 and a.shape[2]==3 else a
    for s,z in(('',None),('-m',m)):
        j=i if z is None else cv2.resize(i,z,interpolation=cv2.INTER_AREA); f=D+n.replace('~',s); cv2.imwrite(f,j,[64,q] if f.endswith('webp') else [16,9])
u8=lambda a:(np.clip(a,0,1)*255).round().astype(np.uint8)

def snap(pts,img,R=2.5):
    """moves the outline of the car onto the strongest edge near it"""
    q=curve(pts,10); d=np.r_[0,np.cumsum(np.hypot(*np.diff(np.vstack([q,q[:1]]),axis=0).T))]; n=int(d[-1]/2); t=np.linspace(0,d[-1],n,endpoint=False); qq=np.vstack([q,q[:1]]); c=np.stack([np.interp(t,d,qq[:,i]) for i in(0,1)],1)
    tg=np.roll(c,-2,0)-np.roll(c,2,0); tg/=np.hypot(*tg.T)[:,None]+1e-6; no=np.stack([tg[:,1],-tg[:,0]],1); o=np.arange(-R,R+.01,.5); I=g(np.log(img@LW+.004),.8); s=N.map_coordinates(I,[(c[:,1,None]+no[:,1,None]*(o)[None]),(c[:,0,None]+no[:,0,None]*o[None])],order=1); e=np.abs(np.gradient(s,axis=1)); e=e/(e.max(1,keepdims=True)+.05)-.05*np.abs(o)[None]
    C=np.zeros_like(e); B=np.zeros(e.shape,int); C[0]=e[0]
    for i in range(1,n):
        M=C[i-1][None]-.35*np.abs(o[:,None]-o[None]); B[i]=M.argmax(1); C[i]=e[i]+M.max(1)
    j=np.zeros(n,int); j[-1]=C[-1].argmax()
    for i in range(n-1,0,-1): j[i-1]=B[i,j[i]]
    off=N.gaussian_filter1d(N.median_filter(o[j],9,mode='wrap'),3.5,mode='wrap'); off[c[:,1]<163]=0; off[(c[:,1]>876.5)&(c[:,1]<884)&(c[:,0]>670)&(c[:,0]<1268)]=0; return c+no*off[:,None]

def build():
    b,w,t=[L(rd(f'{HERE}/front-view/{n}.webp')) for n in('black','white','matte')]; lb,lw,lt=b@LW,w@LW,t@LW
    al=fill(snap(CAR,b),.5,False); al=np.where(al>.97,1,al)
    # a stray light inside the left tyre
    k=fill([(624,880),(655,882),(654,905),(645,915),(630,912),(622,898)],3); b=b*(1-k[...,None])+np.minimum(b,.0035)*k[...,None]
    # the star: the old one out, one exact star in
    A,I=star(); cx,cy,ax,ay=STARC; rs=np.hypot((xx-cx)/ax,(yy-cy)/ay); hole=sm(1.075,1.045,rs); plate=(.0014+.0035*np.clip(1-np.hypot((xx-cx+22)/48,(yy-cy+26)/40),0,1)+.002*np.clip(1-np.hypot((xx-cx-26)/30,(yy-cy+6)/46),0,1))*(rs<1)+.0016*(rs>=1); grain=np.random.default_rng(4).normal(0,1,(H,W)); plate=plate*(1+.10*g(grain,.8)*1.6)
    b=b*(1-hole[...,None])+plate[...,None]*np.array([.98,1.,1.04])*hole[...,None]; b=b*(1-A[...,None])+I[...,None]*np.array([1.,.995,.985])*A[...,None]
    # slats and star as bright as in the three-quarter view
    dimmed=fill(GRILLE); b=b*(1-dimmed[...,None]*.40)
    # the grain and the softness of the photograph on it
    near=sm(1.12,1.06,rs)[...,None]; b=b*(1-near)+np.stack([g(b[...,i],.45) for i in range(3)],-1)*near
    lb=b@LW
    holes=[SCREEN,GRILLE,SLOT,MESH,MESHL,MESHR,BARL,BARR,LAMPL,LAMPR,TURNL,TURNR]
    m=np.maximum(fill(BODY),fill(ROOF)); 
    for h in holes: m=m*(1-fill(h))
    bd=np.hypot((xx-BADGE[0])/BADGE[2],(yy-BADGE[1])/BADGE[3]); m=m*(1-sm(1.08,.96,bd)); m=m*al
    # light: what white paint returns more than black. Thin reflections out, seams in
    d=np.clip(lw-lb,0,1)/.80; on=(m>.6).astype(float); deep=N.distance_transform_edt(on>0); lit=np.where(on>0,np.clip(lw,0,.9)/.80,0); up=N.grey_dilation(lit,footprint=pm.disk(4)); strip=np.minimum(mean(up*on,on,7)*.93,1.05); k=sm(3,10,deep); d=d*k+strip*(1-k)
    around=np.where(on>0,lit,mean(lit,on,5)); thin=cv2.morphologyEx(np.minimum(around,1.).astype(np.float32),cv2.MORPH_OPEN,pm.disk(9)).astype(float); thin=thin*k+strip*(1-k)
    d=np.where(lb>.05,np.maximum(d,thin*.97),d); d=np.minimum(d,thin*1.10); d=np.where(m>0,mean(np.where(m>.02,d,0),(m>.02).astype(float),.8),0)
    # the lamps light the black paint around them: on paint that is a soft glow, no more
    core=m>.9
    # matte: the sheen of soft paint, from the matte car; strength as in the other views
    lo=mean(np.where(core,d,0),core.astype(float),38); hp=np.clip(g(mean(np.where(core,d,0),core.astype(float),2.2)/np.maximum(lo,.1)-1,1.5),-.5,.6); mt=np.where(core,np.minimum(lt,.5),0); mt=mean(mt,core.astype(float),5); mt/=np.percentile(mt[core],97)
    she=.0042*(1+.5*hp)+.055*np.clip(hp,0,1)**1.3+.115*np.clip(mt,0,1.1)**2.6; she=mean(np.where(core,she,0),core.astype(float),2); she*=pm.SHEEN/np.median(she[core]); M=b*(1-m[...,None])+she[...,None]*np.array([.98,1.,1.03])*m[...,None]
    s=mean(np.where(core,she,0),core.astype(float),3.5); s=s/np.percentile(s[core],96.5); f=np.clip(s,0,1)**.55; f=np.clip((f-np.percentile(f[core],12))/(1-np.percentile(f[core],12)),0,1); f=pm.even(f,core); f=np.where(m>.02,f,0); f=np.maximum(f,N.grey_dilation(f,5)*(m<.5)); d=pm.level(d,m); d=np.clip(d*.715/np.median(d[core]),0,1); print('light %.3f flop %.3f sheen %.4f'%(np.median(d[core]),np.median(f[core]),np.median(she[core])))
    pm.write(D+'paint/',P,b,m,d,d,f,M)
    # cut-out and see-through screen
    sc=fill(SCREEN,1.0); z=np.full((H,W,4),255,np.uint8); z[...,3]=u8(al); out(z,'bay/a_'+P+'-on~.webp',(960,540),95); z=np.zeros((H,W,4),np.uint8); z[...,3]=u8(sc); cv2.imwrite(D+'bay/g_'+P+'-on.webp',cv2.resize(z,(960,540),interpolation=cv2.INTER_AREA),[64,95])
    # the cabin behind the windscreen, a little lighter than in the black picture
    gl=b*(1+1.1*sm(.10,.01,lb)[...,None])+.0022*np.array([.9,1.05,1.05]); out(S(gl*sc[...,None]+b*(1-sc[...,None])),P+'-glass~.webp')
    # trim
    fr=fill(FRAME,.5,False)*(1-fill(SLOT)); tm=np.zeros((H,W,3),np.uint8); tm[...,0]=u8(np.maximum(fr,0)); tm[...,2]=np.round(sc*140).astype(np.uint8); out(tm,P+'-trim-mask~.png')
    # the metal: the frame of the three-quarter view, unrolled round its opening and laid round this one, so chrome, nickel and gunmetal show the same bright and dark lines in both views
    op=fill(GRILLE); Mx=cv2.getPerspectiveTransform(np.float32([(414,499),(731,505),(740,670),(403,643)]),np.float32([(706,471),(1201,465),(1218,662),(685,662)])); Mi=np.linalg.inv(Mx)
    IN=np.array([(430,540),(433,524),(442,515),(470,513),(560,514),(705,516),(716,524),(721,545),(725,590),(724,630),(720,643),(708,645),(600,637),(500,629),(432,622),(419,612),(419,585),(424,560)],float); OUT_=np.array([(414,499),(560,501),(731,505),(737,590),(740,670),(570,658),(403,643),(407,570)],float)
    def rays(p,c,n=720):      # how far an outline is from the middle, in every direction
        q=np.vstack([p,p[:1]]); t_=np.linspace(0,1,60,endpoint=False)[:,None]; q=np.vstack([q[i]*(1-t_)+q[i+1]*t_ for i in range(len(p))])-c; a=np.arctan2(q[:,1],q[:,0]); o=np.argsort(a); th=np.linspace(-np.pi,np.pi,n); return th,np.interp(th,a[o],np.hypot(*q.T)[o],period=2*np.pi)
    hp=lambda p:cv2.perspectiveTransform(np.float32(p)[None],Mx)[0].astype(float); c0=np.array([952.,567.]); th,ri=rays(np.array(GRILLE,float),c0); _,ro=rays(np.array(FRAME,float),c0); _,si=rays(hp(IN),c0); _,so=rays(hp(OUT_),c0)
    a=np.arctan2(yy-c0[1],xx-c0[0]); r=np.hypot(xx-c0[0],yy-c0[1]); at=lambda q:np.interp(a,th,q,period=2*np.pi); u=np.clip((r-at(ri))/np.maximum(at(ro)-at(ri),4),.06,.94); R_=at(si)+u*(at(so)-at(si)); px,py=c0[0]+np.cos(a)*R_,c0[1]+np.sin(a)*R_; w_=Mi[2,0]*px+Mi[2,1]*py+Mi[2,2]; sx,sy=((Mi[0,0]*px+Mi[0,1]*py+Mi[0,2])/w_).astype(np.float32),((Mi[1,0]*px+Mi[1,1]*py+Mi[1,2])/w_).astype(np.float32)
    lip=np.clip(lb-.05,0,1)[...,None]
    for n,k_ in dict(blackpack=(.10,.099,.103),chrome=(1.45,1.43,1.46),nickel=(1.22,1.13,1.0),gun=(.64,.645,.69)).items():
        k_=np.array(k_); T=L(rd(D+n+'.webp')).astype(np.float32); F=np.stack([cv2.remap(T[...,i],sx,sy,cv2.INTER_CUBIC) for i in range(3)],-1).astype(float); F=np.stack([g(F[...,i],.7) for i in range(3)],-1); F=np.clip(F+lip*np.minimum(k_,1.)*.25,0,1); F*=(1-.45*sm(5,0,N.distance_transform_edt(fr>.5))*(yy>650))[...,None]; G=np.clip(b*k_,0,1); out(S(F*(1-op[...,None])+G*op[...,None]),P+'-'+n+'~.webp')
    return al,m
if __name__=='__main__':
    al,m=build(); ys,xs=np.where(al>.5); print('box',[round(v,4) for v in(xs.min()/W,(xs.max()+1)/W,ys.min()/H,(ys.max()+1)/H)])
