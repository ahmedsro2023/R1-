"""The front seats of the G 63 (interior view "seats"): one cabin with closed doors, three pairs of seats.
   python3 scripts/seats.py      needs numpy, scipy, pillow, opencv. Raise "version" in car.json afterwards.
   Starts from scripts/seats/*.webp: factory, sport and bucket from one camera in ivory leather, pano = the same cabin further out. The cabin is factory inside pano; sport and bucket are laid into it, so nothing but the seats changes. Writes
     seat-<k>.webp, seat-<k>-maps.jpg    R = light on the leather (square root), G = where there is leather, B = its sheen
     seat-icon-<k>.webp                  the small pictures for the menus
   All places are pixels of the factory picture (2848 x 1600); the finished picture reaches from X0 to X1 and Y0 to Y1 and is drawn out a little towards its left and right end, as a wide lens does."""
import os, numpy as np, cv2; from PIL import Image; from scipy.interpolate import PchipInterpolator, RBFInterpolator
HERE=os.path.dirname(os.path.abspath(__file__)); D=HERE+'/../public/studio/real/g63/'; W,H=2848,1600; X0,X1,Y0,Y1=-690,3470,-30,1670; CW,CH=X1-X0,Y1-Y0; SEATS=(440,270,2410,1535)      # left, top, right, bottom of both seats
rd=lambda n:cv2.imread(f'{HERE}/seats/{n}.webp').astype(np.float32); bl=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s); ramp=lambda x,a,b:np.clip((x-a)/(b-a),0,1)
Y,X=np.mgrid[Y0:Y1,X0:X1].astype(np.float32)
def poly(p,f=1.):
    m=np.zeros((CH,CW),np.float32); cv2.fillPoly(m,[np.int32(np.round((np.float32(p)-np.float32([X0,Y0]))*16))],1,cv2.LINE_AA,4); return np.clip(bl(m,f),0,1) if f else m
L=lambda p:[(x+400,y+220) for x,y in p]; R=lambda p:[(x+640,y+220) for x,y in p]
# the outlines of the seats
SPORT=[L([(497,75),(515,54),(560,50),(640,48),(693,49),(714,60),(738,110),(768,185),(803,270),(828,330),(841,400),(848,460),(861,520),(871,600),(877,680),(871,780),(853,842),(818,882),(788,905),(808,924),(828,960),(838,1000),(828,1060),(803,1130),(763,1195),(703,1260),(665,1312),(600,1345),(480,1360),(200,1350),(20,1318),(5,1270),(5,1235),(20,1193),(50,1136),(100,1080),(150,1046),(200,1012),(250,976),(330,941),(400,925),(430,922),(383,907),(347,872),(322,812),(312,740),(322,668),(347,598),(377,528),(402,478),(407,420),(412,350),(437,298),(462,250),(477,190),(487,120)]),
 R([(1057,75),(1078,54),(1130,50),(1240,50),(1271,60),(1288,90),(1309,170),(1328,250),(1355,310),(1378,360),(1388,420),(1391,465),(1413,520),(1438,570),(1463,640),(1481,720),(1483,790),(1468,852),(1438,892),(1400,917),(1420,922),(1500,942),(1562,972),(1622,1017),(1683,1078),(1743,1148),(1783,1220),(1793,1280),(1775,1318),(1600,1350),(1400,1360),(1200,1348),(1137,1314),(1078,1272),(1017,1202),(982,1120),(962,1050),(955,990),(967,938),(1000,905),(988,882),(943,852),(917,802),(905,740),(905,650),(912,560),(922,480),(937,440),(947,380),(952,320),(982,260),(1007,200),(1032,130)])]
FACT=[L([(545,300),(740,288),(805,293),(832,320),(844,360),(854,450),(866,560),(876,650),(876,725),(844,785),(804,820),(800,823),(830,850),(842,890),(830,980),(770,1090),(690,1150),(655,1165),(560,1198),(400,1190),(250,1170),(62,1140),(46,1090),(56,1040),(96,968),(146,922),(218,876),(300,846),(380,838),(430,840),(398,828),(366,793),(346,732),(336,670),(344,610),(366,538),(406,468),(446,398),(471,348),(492,310),(540,255),(543,150),(560,65),(740,65),(778,240),(740,265)]),
 R([(1060,293),(1220,288),(1280,300),(1320,345),(1352,400),(1392,470),(1430,540),(1452,610),(1458,670),(1450,735),(1428,795),(1395,830),(1420,838),(1500,846),(1580,876),(1652,922),(1706,968),(1746,1040),(1762,1090),(1750,1145),(1500,1195),(1290,1190),(1200,1172),(1150,1165),(1080,1120),(1000,1010),(950,890),(960,840),(992,805),(950,780),(912,715),(905,650),(920,520),(930,380),(945,320),(985,294),(1050,290),(1005,240),(1040,70),(1230,62),(1242,240),(1230,290)])]
BUCK=[L([(540,60),(560,45),(680,35),(715,50),(790,160),(800,265),(850,300),(868,370),(862,480),(872,640),(860,800),(800,830),(835,850),(842,900),(820,985),(760,1085),(700,1150),(650,1180),(655,1252),(560,1262),(400,1256),(200,1235),(95,1205),(50,1130),(45,1080),(60,1010),(110,940),(180,893),(270,858),(390,846),(420,845),(370,790),(335,700),(325,640),(345,570),(400,470),(425,400),(395,350),(415,310),(490,270),(520,160)]),
 R([(1060,50),(1100,35),(1220,42),(1245,70),(1280,260),(1365,310),(1392,360),(1380,410),(1400,480),(1440,580),(1462,680),(1450,750),(1420,800),(1385,830),(1480,832),(1580,862),(1660,920),(1720,990),(1755,1060),(1765,1115),(1740,1190),(1600,1240),(1400,1262),(1180,1262),(1150,1250),(1170,1175),(1100,1130),(1030,1040),(975,950),(952,880),(965,840),(1005,815),(930,770),(905,660),(912,480),(915,380),(925,310),(995,265),(1000,160),(1030,90)])]
# the front edge of the cushion, its lower line: in the factory and in the sport picture
EDGE_F=[[(470,1362),(550,1385),(650,1408),(750,1420),(850,1425),(930,1422),(1010,1405),(1055,1383),(1100,1362),(1160,1310),(1200,1240),(1230,1160),(1240,1100)],[(1580,1100),(1590,1160),(1620,1240),(1660,1310),(1710,1362),(1752,1385),(1800,1405),(1880,1420),(1960,1424),(2060,1420),(2160,1410),(2270,1390),(2375,1366)]]
EDGE_S=[[(422,1533),(500,1553),(600,1568),(700,1573),(800,1573),(900,1573),(1000,1555),(1060,1535),(1100,1505),(1150,1450),(1200,1355),(1225,1280),(1238,1215)],[(1595,1215),(1605,1280),(1625,1345),(1670,1430),(1720,1495),(1752,1527),(1810,1555),(1900,1570),(2000,1572),(2100,1570),(2200,1562),(2300,1545),(2402,1530)]]
MID=[(845,820,.955),(1992,2015,.975)]      # middle of a cushion here, in the sport picture, and how much narrower it becomes

def feat(i): g=np.log(cv2.cvtColor(i.clip(0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)+14); g=bl(g,1.4); return cv2.GaussianBlur(np.minimum(np.hypot(cv2.Sobel(g,5,1,0),cv2.Sobel(g,5,0,1)),.7),(0,0),1.8)
def move(I,F,away):      # one picture onto the cabin: only what is not a seat is compared
    u=lambda a:a.clip(0,255).astype(np.uint8); sf=cv2.SIFT_create(14000,contrastThreshold=.01); a,da=sf.detectAndCompute(u(I),None); b,db=sf.detectAndCompute(u(F),away); m=[x for x,y in cv2.BFMatcher().knnMatch(da,db,k=2) if x.distance<.72*y.distance]; M,i=cv2.findHomography(np.float32([a[x.queryIdx].pt for x in m]),np.float32([b[x.trainIdx].pt for x in m]),cv2.RANSAC,4); print('  laid on',int(i.sum()),'points'); return M
def cabin(F):
    """factory in the middle, pano around it"""
    P=rd('pano'); M=np.linalg.inv(move(P,F,None)); w=M[2,0]*X+M[2,1]*Y+M[2,2]; px,py=((M[0,0]*X+M[0,1]*Y+M[0,2])/w).astype(np.float32),((M[1,0]*X+M[1,1]*Y+M[1,2])/w).astype(np.float32); big=np.zeros((CH,CW,3),np.float32); big[-Y0:-Y0+H,-X0:-X0+W]=F; fb=feat(big); dx=np.zeros((CH,CW),np.float32); dy=dx.copy(); at=lambda:cv2.remap(P,px+dx/M_,py+dy/M_,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT); M_=1.36
    for RR,Q,st in((34,70,56),(14,48,44),(7,34,34)):
        fw=feat(at()); pts=[];dv=[]
        for y in range(Q+RR+5,H-Q-RR-5,st):
            for x in range(Q+RR+5,W-Q-RR-5,st):
                cy,cx=y-Y0,x-X0; t=fb[cy-Q:cy+Q,cx-Q:cx+Q]
                if t.std()<.03: continue
                r=cv2.matchTemplate(fw[cy-Q-RR:cy+Q+RR,cx-Q-RR:cx+Q+RR],t,cv2.TM_CCOEFF_NORMED); _,v,_,l=cv2.minMaxLoc(r)
                if v>.5 and 0<l[0]<2*RR and 0<l[1]<2*RR: pts.append((x,y)); dv.append((l[0]-RR,l[1]-RR))
        pts=np.array(pts,float); dv=np.array(dv,float)
        for _ in range(3): d=np.hypot(*(pts[:,None]-pts[None]).transpose(2,0,1)); med=np.array([np.median(dv[d[i]<st*3],0) for i in range(len(pts))]); ok=np.hypot(*(dv-med).T)<max(2,RR*.25); pts,dv=pts[ok],dv[ok]
        q=RBFInterpolator(pts,dv,smoothing=120,kernel='thin_plate_spline',neighbors=70); lo,hi=pts.min(0),pts.max(0); gy,gx=np.mgrid[Y0:Y1+32:32,X0:X1+32:32]; f=q(np.c_[np.clip(gx.ravel(),*(lo[0],hi[0])),np.clip(gy.ravel(),*(lo[1],hi[1]))].astype(float)).reshape(*gx.shape,2).astype(np.float32); f=cv2.warpAffine(f,np.float32([[32,0,0],[0,32,0]]),(CW,CH),flags=1,borderMode=1); dx+=f[...,0]; dy+=f[...,1]; print('   cabin moved',np.abs(dv).mean(0).round(1))
    b=at(); k=ramp(X,90,330)*ramp(X,W-90,W-330)*ramp(Y,H-40,H-150)*ramp(Y,0,40); k=k*k*(3-2*k)
    return b*(1-k[...,None])+big*k[...,None]
def cutout(I,ps):      # a hand-drawn outline, settled on the real edge
    m=sum(poly(p,0) for p in ps)>.5; E=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); q=np.full((CH,CW),2,np.uint8); m8=m.astype(np.uint8); q[m]=3; q[cv2.erode(m8,E(11))>0]=1; q[cv2.dilate(m8,E(3))==0]=0; g=(255*(I.clip(0,255)/255)**.6).astype(np.uint8); cv2.grabCut(g,q,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); c=np.isin(q,(1,3)).astype(np.uint8); c=cv2.morphologyEx(cv2.morphologyEx(c,cv2.MORPH_OPEN,E(3)),cv2.MORPH_CLOSE,E(4)); return np.clip((bl(c,1.3)-.25)/.6,0,1)
def whole(I,M): return cv2.warpPerspective(I,np.float64([[1,0,-X0],[0,1,-Y0],[0,0,1]])@M,(CW,CH),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def sport(C,F,away,B):
    S=whole(rd('sport'),move(rd('sport'),F,away)); out=C.copy(); seat=cutout(S,SPORT); allm=np.zeros((CH,CW),np.float32)
    for (c,s,k),ef,es in zip(MID,EDGE_F,EDGE_S):      # the sport cushion reaches below its picture: it takes the length and the front of the factory one
        ef,es=np.float32(ef),np.float32(es); on=(X>c-560)&(X<c+560)&((X<1410) if c<1400 else (X>1410)); kx=1-(1-k)*ramp(Y,950,1250); sx=s+(X-c)/kx; yf=np.interp(X,ef[:,0],ef[:,1]).astype(np.float32); ys=np.interp(sx,es[:,0],es[:,1]).astype(np.float32); n=yf-16; top,join,sj=272.,1070.,1150.; t=np.clip((Y-top)/(join-top),0,1); u=np.clip((Y-join)/(n-join),0,1.2); sl=(sj-top)/(join-top); a=ys-16-sj; b=n-join
        sy=np.where(Y<top,Y,np.where(Y<join,top+(sj-top)*t,sj+sl*b*u+(a-sl*b)*u*u)); w=cv2.remap(S,(sx-X0).astype(np.float32),(sy-Y0).astype(np.float32),cv2.INTER_CUBIC,borderMode=1); m=cv2.remap(seat,(sx-X0).astype(np.float32),(sy-Y0).astype(np.float32),1)*ramp(n+2,Y-2,Y+2)*on
        allm=np.maximum(allm,m); out=out*(1-m[...,None])+w*m[...,None]
    left=(sum(poly(p,0) for p in FACT)>.5)&(allm<.6)&(Y<1330); ef=[np.float32(e) for e in EDGE_F]; yf=np.where(X<1410,np.interp(X,ef[0][:,0],ef[0][:,1]),np.interp(X,ef[1][:,0],ef[1][:,1])); left&=Y<yf-22; left=cv2.dilate(left.astype(np.uint8),np.ones((21,21),np.uint8))*(Y<yf-16); z=slice(200,1420); q=out[z].clip(0,255).astype(np.uint8); hole=((left[z]>0)&(allm[z]<.02)).astype(np.uint8); src=q.copy(); away_=sum(poly(p,0) for p in BUCK)[z]>.5; src=np.where((hole>0)[...,None]&~away_[...,None],B[z].clip(0,255).astype(np.uint8),src); src[allm[z]>.02]=8; rest=((hole>0)&away_).astype(np.uint8); r=np.where(((Y[z]>1165)&(hole>0))[...,None],5,np.where(away_[...,None]&(hole>0)[...,None],cv2.inpaint(src,np.maximum(rest,(allm[z]>.02).astype(np.uint8)),4,cv2.INPAINT_TELEA),src)); a=np.clip(bl(hole,3.)*1.6,0,1)[...,None]*(1-allm[z][...,None]); out[z]=out[z]*(1-a)+r*a; return out      # what is left of the factory seat beside it
def bucket(C,B):
    m=np.clip(sum(poly(p,5) for p in BUCK),0,1); under=np.clip(sum(poly(p,1) for p in FACT),0,1); m=np.maximum(m,bl(cv2.dilate(under,np.ones((9,9),np.uint8)),2))
    for p in([(420,1330),(1250,1280),(1180,1540),(1060,1552),(470,1500)],[(1600,1280),(2420,1330),(2390,1500),(1830,1552),(1690,1540)]): m=np.maximum(m,poly(p,4))
    return C*(1-m[...,None])+B*m[...,None]

# never leather: the windows with their lights, the metal pins on the door, the wood
NOT=[[(-700,-40),(760,-40),(760,600),(690,640),(300,676),(-600,770),(-700,770)],[(2060,-40),(3480,-40),(3480,770),(2800,690),(2120,640),(2060,600)],[(2490,1010),(2650,1065),(2650,1185),(2490,1130)]]
LAMP={'factory':945,'sport':884,'bucket':915}      # light strips behind the left headrest, up to here
# the leather pads of the bucket seats; round them only what is clearly warm is leather, the rest is light on carbon
PADS=[L([(503,505),(513,458),(550,438),(600,434),(700,434),(747,446),(772,480),(774,540),(767,700),(759,874),(488,874),(495,700)]),L([(75,1130),(110,1060),(200,985),(330,940),(470,885),(490,873),(762,870),(722,960),(692,1030),(674,1060),(662,1130),(654,1148),(640,1162),(614,1174),(657,1270),(400,1264),(200,1248),(92,1212),(44,1145),(56,1100)]),R([(1013,505),(1018,470),(1050,443),(1100,435),(1200,435),(1242,443),(1272,480),(1283,600),(1305,872),(1028,872),(1020,700)]),R([(1038,873),(1302,870),(1390,920),(1560,980),(1680,1030),(1730,1130),(1768,1110),(1758,1172),(1712,1218),(1600,1254),(1400,1278),(1158,1278),(1188,1180),(1148,1152),(1126,1060),(1093,980)])]
IVORY=np.float32([1.,.885,.775])      # the ivory of the 360 degree picture: every leather part gets it, so doors and seats agree
def maps(n,I):
    G=bl(I,1.); Lm=G.max(-1); rb=(G[...,2]+2)/(G[...,0]+2); rg=(G[...,2]+2)/(G[...,1]+2); body=np.clip(sum(poly(p,6) for p in (PADS if n=='bucket' else SPORT if n=='sport' else FACT)),0,1); lo=1.11-.085*ramp(Lm,110,200)-.06*body*ramp(Lm,150,215); lo=lo+(.09*ramp(Lm,70,130)*np.clip(sum(poly(p,3) for p in BUCK),0,1)*(1-body) if n=='bucket' else 0); m=ramp(rb-lo,-.015,.035)*ramp(Lm,26,50)*(1-ramp(rg,1.55,1.8)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    for p in NOT+[[(850,330),(LAMP[n],330),(LAMP[n],470),(850,470)]]: m=m*(1-poly(p,1.))
    k,l,st,_=cv2.connectedComponentsWithStats((m>.4).astype(np.uint8)); m=m*np.isin(cv2.dilate(l.astype(np.int16).astype(np.float32),np.ones((3,3),np.uint8)).astype(int),[i for i in range(1,k) if st[i,4]>500])
    m=np.clip(bl(m,.6),0,1); lin=(I.clip(0,255)/255)**2.2; y=lin[...,::-1]@np.float32([.2126,.7152,.0722]); own=lin[...,::-1]/np.maximum(y,1e-4)[...,None]; ivory=IVORY/(IVORY@np.float32([.2126,.7152,.0722])); tone=y[...,None]*(own*.12+ivory*.88); lin=lin*(1-m[...,None])+tone[...,::-1]*m[...,None]; J=255*lin.clip(0,1)**(1/2.2)
    d=np.clip(y/(IVORY@np.float32([.2126,.7152,.0722])*.86),0,1.15)/1.15; wide=bl(d*m,16)/(bl(m,16)+1e-3); sheen=np.clip(.20*d**1.5+1.3*np.clip(d-wide*1.02,0,1),0,1); return J,m,d,sheen
def reach():      # out: position in the finished picture -> in the cabin. The seats are never drawn out
    a,b=SEATS[0]-120,SEATS[2]+120; out=420; f=lambda o,have:np.where(o<=0,o,(lambda k:(np.sqrt(1+4*k*np.maximum(o,0))-1)/(2*k))((out)/have**2)); x=np.arange(X0-out,X1+out,dtype=np.float32); ha,hb=a-X0,X1-b; return np.where(x<a,a-f(a-x,ha),np.where(x>b,b+f(x-b,hb),x))-X0
def icon(n,J,m):
    o={'factory':FACT,'sport':FACT,'bucket':BUCK}[n][0] if n!='sport' else SPORT[0]; low=[(452,1330),(700,1330),(1100,1300),(1245,1120),(1235,1250),(1150,1455),(1060,1522),(900,1522),(560,1478),(480,1420)] if n!='bucket' else [(452,1330),(700,1330),(1100,1380),(1130,1480),(1045,1485),(820,1490),(560,1460),(480,1410)]
    a=poly(o,0) if n!='sport' else poly([(x+18,272+(y-272)*.909 if y<1150 else 1070+(y-1150)*.838) for x,y in o],0); u=np.maximum(a,poly(low,0))>.5; E=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); q=np.full((CH,CW),2,np.uint8); u8=u.astype(np.uint8); q[u]=3; q[cv2.erode(u8,E(22))>0]=1; q[cv2.dilate(u8,E(4))==0]=0; g=(255*(J.clip(0,255)/255)**.5).astype(np.uint8); z=(slice(200,1620),slice(1000,2060)); qq=q[z].copy(); cv2.grabCut(g[z].copy(),qq,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK); q[z]=qq; b=(np.isin(q,(1,3)) if n=='bucket' else u&((cv2.erode(u8,E(14))>0)|(J.max(-1)>34))).astype(np.uint8); b=cv2.morphologyEx(cv2.morphologyEx(b,cv2.MORPH_OPEN,E(7)),cv2.MORPH_CLOSE,E(7)); k,l,st,_=cv2.connectedComponentsWithStats(b); b=np.isin(l,[i for i in range(1,k) if st[i,4]>20000]); s=np.clip((bl(b,2)-.35)/.5,0,1)
    cx,cy,r=845,900,690; x0,y0=cx-r-X0,cy-r-Y0; J=J[max(0,y0):y0+2*r,x0:x0+2*r]; s=s[max(0,y0):y0+2*r,x0:x0+2*r]; h,w=s.shape; yy,xx=np.mgrid[0:h,0:w]; back=(26+34*np.exp(-(((xx-w*.5)/(w*.42))**2+((yy-h*.42)/(h*.5))**2)))[...,None]*np.float32([1.04,1.,.98]); floor=np.exp(-(((xx-w*.45)/(w*.42))**2+((yy-h*.93)/(h*.05))**2))[...,None]; back=back*(1-.8*floor); o=back*(1-s[...,None])+J*s[...,None]; cv2.imwrite(D+f'seat-icon-{n}.webp',cv2.resize(o.clip(0,255).astype(np.uint8),(240,240),interpolation=cv2.INTER_AREA),[64,90])
def out(n,I):
    J,m,d,sh=maps(n,I); z=np.stack([np.sqrt(d),m,np.sqrt(sh)],-1)*255; xs=reach(); mx,my=np.repeat(xs[None].astype(np.float32),CH,0),np.repeat(np.arange(CH,dtype=np.float32)[:,None],len(xs),1); f=lambda a:cv2.remap(a.astype(np.float32),mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255).round().astype(np.uint8); P,Z=f(J),f(z); ih,iw=P.shape[:2]
    for s,w in(('',3840),('-m',1920)): q=(w,round(ih*w/iw)); cv2.imwrite(D+f'seat-{n}{s}.webp',cv2.resize(P,q,interpolation=cv2.INTER_AREA),[64,86]); Image.fromarray(cv2.resize(Z,q,interpolation=cv2.INTER_AREA)).save(D+f'seat-{n}-maps{s}.jpg',quality=86,subsampling=0,optimize=True)
    icon(n,J,m); x0=X0-420; print(n,'aspect %.5f'%(iw/ih),'seats',[round(v,4) for v in((SEATS[0]-x0)/iw,(SEATS[1]-Y0)/ih,(SEATS[2]-x0)/iw,(SEATS[3]-Y0)/ih)],[os.path.getsize(D+f'seat-{n}{x}')//1024 for x in('.webp','-maps.jpg','-m.webp','-maps-m.jpg')],'KB')
if __name__=='__main__':
    F=rd('factory'); away=np.full((H,W),255,np.uint8)
    for p in FACT+SPORT+BUCK: cv2.fillPoly(away,[cv2.convexHull(np.int32(p))],0)
    C=cabin(F); B=whole(rd('bucket'),move(rd('bucket'),F,away))
    for n,I in(('factory',C),('sport',sport(C,F,away,B)),('bucket',bucket(C,B))): out(n,I)
