"""The three front seats of the G 63 (interior view "seats"): one cabin, three pairs of seats.
   python3 scripts/seats.py      needs numpy, scipy, pillow, opencv. Raise "version" in car.json afterwards.
   Starts from scripts/seats/*.webp (same camera, ivory leather). Cleans them, lays sport and bucket into the cabin of the factory picture so that nothing but the seats changes, and writes for each
     seat-<k>.webp        the picture in ivory
     seat-<k>-maps.jpg    R = light on the leather (square root), G = where there is leather, B = the sheen of the leather
   Outlines are in half pixels of the 2848 x 1600 picture."""
import os, numpy as np, cv2; from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); D=HERE+'/../public/studio/real/g63/'; W,H=2848,1600
rd=lambda n:cv2.imread(f'{HERE}/seats/{n}.webp').astype(np.float32); g=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
def poly(p,f=1.,k=2.,o=(0,0)):
    m=np.zeros((H,W),np.float32); q=np.int32(np.round((np.float32(p)*k+np.float32(o))*16)); cv2.fillPoly(m,[q],1,cv2.LINE_AA,4); return np.clip(g(m,f),0,1) if f else m

def sport():      # a plain plate instead of the lettering on the badge
    B=rd('sport'); q=np.float32([(1021.5,647),(1132.5,630.5),(1136,649.5),(1026,667.5)]); c=q.mean(0); Y,X=np.mgrid[0:H,0:W].astype(np.float32); u=(X-1022)/112; v=(Y-(650-u*17))/19
    plate=(132+70*np.exp(-((v-.25)/.35)**2)+26*np.exp(-((u-.3)/.18)**2)+10*np.sin(u*5))[...,None]*np.float32([1.02,1.0,.985]); a=poly(c+(q-c)*np.float32([.97,.80]),.7,1)[...,None]; return B*(1-a)+plate*a
def bucket():      # the far seat gets the same one-piece carbon head as the near one
    K=rd('bucket'); O=(780,0); near=np.float32([(115,445),(425,455),(130,685),(475,640),(592,565),(240,762),(500,745),(160,73),(365,132),(62,300)]); far=np.float32([(811,450),(946,460),(846,592),(975,586),(1036,530),(880,652),(1003,645),(872,228),(950,262),(786,330)])
    M,_=cv2.findHomography(near+np.float32(O),far+np.float32(O),0); rng=np.random.default_rng(1)
    old=poly([(762,420),(762,380),(775,300),(795,255),(840,222),(885,215),(960,240),(978,290),(976,400),(960,455),(940,470),(820,455)],4,1,O)[...,None]; w=K[300:420,1760:1775].mean((0,1)); out=K*(1-old)+(np.minimum(w,6)+rng.normal(0,.8,(H,W,1)).astype(np.float32))*old
    m=poly([(98,110),(112,90),(135,76),(160,71),(190,76),(300,105),(345,125),(362,145),(376,180),(395,270),(415,360),(440,430),(458,465),(520,500),(570,530),(596,560),(602,600),(600,700),(560,735),(545,760),(520,770),(505,750),(470,733),(420,729),(370,731),(300,742),(250,755),(215,778),(200,800),(140,800),(90,700),(40,560),(20,500),(40,450),(28,395),(40,340),(60,240),(80,160)],1.2,1,O)
    N=K.copy(); hole=poly([(330,574),(362,574),(364,632),(336,628)],3,1,O)[...,None]; N=N*(1-hole)+4*hole      # what shows through its openings on the far side is dark
    Wp=g(cv2.warpPerspective(N,M,(W,H),flags=cv2.INTER_AREA),.9)*.86+1; m=cv2.warpPerspective(m,M,(W,H),flags=cv2.INTER_AREA)*np.clip((668-np.arange(H,dtype=np.float32)[:,None])/36,0,1); return out*(1-m[...,None])+Wp*m[...,None]

NEAR=[(385,10),(380,150),(350,260),(350,440),(405,530),(425,640),(440,720),(474,760),(500,800),(1164,800),(1162,684),(1100,633),(1030,601),(900,601),(850,617),(812,633),(829,600),(832,540),(822,480),(800,447),(705,345),(703,280),(645,180),(640,10)]
FAR=[(750,108),(897,104),(905,200),(925,290),(1000,400),(1003,452),(1060,449),(1130,450),(1190,468),(1217,494),(1217,511),(1112,511),(1108,491),(1060,480),(1020,486),(985,478),(950,471),(795,450),(765,400),(740,260),(745,130)]
def lay(I,F):      # the cabin of the factory picture, the seats of this one
    ex=(poly(NEAR,0)+poly(FAR,0)<.5).astype(np.uint8)*255; sf=cv2.SIFT_create(12000,contrastThreshold=.012); u=lambda a:a.clip(0,255).astype(np.uint8); a,da=sf.detectAndCompute(u(F),ex); b,db=sf.detectAndCompute(u(I),None); m=[x for x,y in cv2.BFMatcher().knnMatch(db,da,k=2) if x.distance<.72*y.distance]
    M,i=cv2.findHomography(np.float32([b[x.queryIdx].pt for x in m]),np.float32([a[x.trainIdx].pt for x in m]),cv2.RANSAC,3.5); print('  laid on',int(i.sum()),'points'); w=cv2.warpPerspective(I,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); k=np.clip(np.maximum(poly(NEAR,2.5),poly(FAR,2.)),0,1)[...,None]; return F*(1-k)+w*k

# never leather
NOT=[[(185,0),(360,0),(345,260),(350,440),(425,560),(430,800),(212,800),(200,700),(185,420),(158,362),(130,340)],[(0,0),(152,0),(140,355),(0,362)],[(40,345),(64,345),(64,371),(76,374),(74,386),(28,386),(27,376),(42,371)],[(0,660),(128,612),(156,612),(163,640),(163,712),(150,728),(0,784)],[(134,577),(149,582),(158,612),(142,614)],[(833,627),(844,587),(897,598),(893,609),(856,606),(840,628)],[(930,80),(1060,78),(1190,80),(1268,285),(930,286)],[(1000,0),(1424,0),(1424,420),(1300,300),(1260,250),(1100,70),(1000,60)],[(1245,292),(1290,280),(1424,385),(1424,520),(1310,440),(1290,490),(1264,562),(1235,545),(1225,470)],[(950,470),(1060,478),(1112,490),(1118,512),(1216,512),(1260,565),(1424,614),(1424,628),(1200,578),(968,538)],[(985,377),(1220,384),(1228,408),(985,402)],[(930,270),(1100,270),(1100,290.5),(930,290.5)],[(1070,385),(1160,388),(1160,420),(1070,418)],[(1073,372),(1079,330),(1100,326),(1103,334),(1092,374)],[(380,205),(480,190),(480,215),(380,222)],[(640,210),(750,210),(750,286),(640,286)]]
WHEEL=[(1176,206),(1196,204),(1206,212),(1208,232),(1198,280),(1182,330),(1160,378),(1142,394),(1120,398),(1104,388),(1100,372),(1108,350),(1128,300),(1146,258),(1160,222)]
# always leather, also where the light makes it almost white
YES=[[(0,366),(128,368),(150,385),(160,440),(0,440)],[(0,440),(160,440),(172,800),(160,800),(150,600),(130,600),(0,650)],[(930,293),(1120,297),(1115,320),(930,318)],[(795,452),(950,473),(965,495),(968,535),(820,515)],[(1140,210),(1204,206),(1200,290),(1150,300)]]
# the leather of the seats themselves: loosely round it (dark is dark in every colour), then what lies on it and is not leather. bucket: only its pads, never the carbon
Q=1424/1900; z=lambda p:[(x*Q,y*Q) for x,y in p]
SHELL=[z([(474,395),(495,300),(534,110),(565,58),(640,44),(765,70),(815,150),(830,290),(945,480),(1075,600),(1114,700),(1095,800),(1060,870),(1150,812),(1260,802),(1420,830),(1500,870),(1545,950),(1545,1067),(640,1067),(615,960),(545,665),(500,560)]),z([(980,360),(1012,200),(1060,146),(1130,152),(1185,200),(1188,290),(1250,430),(1325,540),(1325,600),(1305,636),(1060,606),(1040,560),(1000,420)]),z([(1310,640),(1400,606),(1520,612),(1600,636),(1625,682),(1490,682),(1470,652),(1400,640),(1370,650)])]
PADS=[z([(643,575),(651,530),(700,503),(760,495),(825,494),(858,508),(885,550),(915,620),(960,740),(1005,870),(1010,895),(985,920),(900,990),(840,1048),(815,1067),(812,960),(781,860),(727,740),(674,650)]),z([(815,1067),(920,985),(1015,915),(1440,876),(1480,870),(1520,892),(1548,950),(1548,1067)]),z([(1098,450),(1115,436),(1150,430),(1182,437),(1200,465),(1235,560),(1266,625),(1262,634),(1206,612),(1160,530)]),z([(1470,652),(1540,636),(1600,640),(1622,682),(1480,682)]),z([(748,388),(768,388),(768,428),(748,428)])]
SEAT=dict(factory=(SHELL,[z(p) for p in([(735,464),(794,455),(798,474),(740,484)],[(1126,398),(1152,396),(1152,410),(1128,412)],[(585,290),(612,290),(612,343),(594,343)],[(722,310),(744,310),(744,342),(720,342)],[(1048,290),(1064,290),(1064,324),(1050,324)],[(1095,305),(1134,305),(1134,324),(1096,324)])]),
 sport=(SHELL,[z(p) for p in([(632,318),(700,312),(765,314),(768,330),(760,380),(745,387),(640,390),(632,380)],[(682,431),(760,422),(763,440),(686,450)],[(1084,303),(1136,302),(1136,346),(1084,348)],[(1100,370),(1134,369),(1134,378),(1102,381)])]),
 bucket=(PADS,[]))
DEEP=[z([(1325,556),(1650,562),(1640,650),(1600,632),(1500,604),(1400,602),(1335,628)]),z([(868,384),(1012,384),(1045,600),(1030,606),(945,500),(915,470)])]      # door leather in deep shade
CARBON=[z([(490,300),(560,60),(780,60),(840,310),(915,360),(918,470),(1085,640),(1085,760),(1020,880),(640,1067),(520,700)]),z([(1015,300),(1050,150),(1160,180),(1212,360),(1225,440),(1310,540),(1300,620),(1050,600)]),z([(1030,905),(1100,862),(1180,832),(1340,832),(1450,864),(1440,876)]),z([(1340,632),(1420,610),(1560,622),(1480,650),(1460,640)])]
CUT=1546      # the lowest rows are missing in one of the pictures
def maps(n,I):
    G=g(I,1.); L=G.max(-1); rb=(G[...,2]+2)/(G[...,0]+2); ramp=lambda x,a,b:np.clip((x-a)/(b-a),0,1); lit=ramp(L,34,62); m=ramp(rb,1.05,1.10)*lit; seat=np.clip(poly(NEAR,2)+poly(FAR,2),0,1)
    if n=='bucket': m=m*(1-seat)+seat*ramp(cv2.GaussianBlur(rb,(0,0),2),1.07,1.12)*ramp(L,52,78)*(1-np.clip(sum(poly(p,2) for p in CARBON),0,1))
    for p in DEEP: m=np.maximum(m,poly(p,1.5)*ramp(g(rb,1.5),1.08,1.16)*ramp(L,14,30))
    for p in YES: m=np.maximum(m,lit*poly(p,1.5)*((1-seat) if n=='bucket' else 1))
    for p in NOT: m=m*(1-poly(p,.8))
    wh=poly(WHEEL,1.); m=m*(1-wh)+lit*wh*ramp(L,60,90)
    yes,no=SEAT[n]; s=np.zeros((H,W),np.float32)
    for p in yes: s=np.maximum(s,poly(p,1.2))
    s=s*lit
    for p in no: k=poly(p,1.2)*(1-ramp(rb,1.13,1.19)); s=s*(1-k); m=m*(1-k)
    m=np.maximum(m,s); m=np.clip(g(m,.6),0,1)
    lin=np.power(np.clip(I,0,255)/255.,2.2); ivory=np.float32([.66,.76,.84])*.82; d=(lin/ivory).mean(-1); d=np.clip(d,0,1.15)/1.15      # light on the leather, 1 = fully lit
    wide=g(d*m,14)/(g(m,14)+1e-3); gloss=np.clip(d-wide*1.02,0,1); sheen=np.clip(.20*d**1.5+1.3*gloss,0,1)
    return m,d,sheen
def out(n,I):
    m,d,sh=maps(n,I); z=(np.stack([np.sqrt(d),m,np.sqrt(sh)],-1)*255).round().clip(0,255).astype(np.uint8); I=I.clip(0,255).astype(np.uint8)
    for s,w in(('',W),('-m',1424)):
        h=round(CUT*w/W); f=lambda a:cv2.resize(a[:CUT],(w,h),interpolation=cv2.INTER_AREA) if w!=W else a[:CUT]; cv2.imwrite(D+f'seat-{n}{s}.webp',f(I),[64,88]); Image.fromarray(f(z)).save(D+f'seat-{n}-maps{s}.jpg',quality=88,subsampling=0,optimize=True)
    return m
if __name__=='__main__':
    F=rd('factory'); 
    for n,I in(('factory',F),('sport',lay(sport(),F)),('bucket',lay(bucket(),F))): out(n,I); print(n,[os.path.getsize(D+f'seat-{n}{x}')//1024 for x in('.webp','-maps.jpg','-m.webp','-maps-m.jpg')],'KB')
