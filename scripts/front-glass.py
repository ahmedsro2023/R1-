"""The windscreen of the showroom's front view. The photograph has it black, with two broad white lamps across it; in every other view one sees into the car.
   python3 scripts/front-glass.py      run after front-view.py (whose pictures of this view are kept in scripts/front-glass/), before the colour check
   The cabin comes from the front photograph of the other scenes (scripts/desert/black-nose.webp), laid on the glass by its four corners; the lamps stay as two thin, soft lines."""
import os, numpy as np, cv2
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; G=HERE+'../public/studio/real/g63/'; W,H=2848,1600; Y,X=np.mgrid[0:H,0:W].astype(np.float32); LW=np.float32([.0722,.7152,.2126])
bl=lambda a,s,t=0:cv2.GaussianBlur(a.astype(np.float32),(0,0),s,sigmaY=t or s); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); L=lambda i:(i.astype(np.float32)/255)**2.2; S=lambda a:(np.clip(a,0,1)**(1/2.2)*255).round().astype(np.uint8)
HERE_=[(1040,260),(1850,253),(1905,508),(980,510)]; THERE=[(1020,368),(1805,364),(1855,605),(978,605)]      # the corners of the glass, here and in the photograph
PANE=[(1046,272),(1062,262),(1450,256),(1832,253),(1846,262),(1862,330),(1898,490),(1892,506),(1870,512),(1010,514),(992,506),(988,490),(1012,390)]
WIPER=470      # from here down the wipers of this photograph lie on the glass
def poly(p,s): m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.int32(np.float32(p)*16)],255,cv2.LINE_AA,4); return bl(m/255.,s)
M=cv2.getPerspectiveTransform(np.float32(HERE_),np.float32(THERE)); there=L(cv2.warpPerspective(cv2.imread(HERE+'desert/black-nose.webp'),M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)); g=there@LW
g=.009+1.5*np.minimum(g,.05)+.55*np.clip(g-.05,0,.25); cabin=g[...,None]*np.float32([1.04,1.02,.96])*(1+.5*sm(400,262,Y))[...,None]      # neutral, a little cool, lighter towards the top as in the other views
pane=np.clip(poly(PANE,1.6)*1.04-.02,0,1)
def glass(i):
    h,w=i.shape[:2]; a=L(cv2.resize(i,(W,H),interpolation=cv2.INTER_CUBIC)); l=a@LW; lamp=sm(.10,.35,bl(l,1.2))*pane; lamp=cv2.morphologyEx(lamp.astype(np.float32),cv2.MORPH_OPEN,np.ones((11,11),np.uint8)); wide=cv2.dilate(lamp,np.ones((9,15),np.uint8)); wide=np.clip(bl(wide,2)*1.3,0,1)
    low=sm(WIPER-26,WIPER+10,Y); up=pane*(1-low); quiet=np.stack([bl(a[...,c]*(1-wide)*pane,16)/(bl((1-wide)*pane,16)+1e-3) for c in range(3)],-1)      # what the lamps hide, from beside them
    o=a*(1-wide[...,None])+quiet*wide[...,None]; o=o+(.012*np.float32([1.04,1.02,.96]))*(1-o); o=o*(1-up[...,None])+np.maximum(cabin,0)*up[...,None]; thin=cv2.erode(lamp,np.ones((1,25),np.uint8)); thin=np.clip(bl(thin,2.2)*1.1,0,1)*(1-.25*low)
    o=o+(1-o)*(.34*thin+.035*bl(lamp,14))[...,None]*pane[...,None]; k=pane[...,None]; return cv2.resize(S(a*(1-k)+o*k),(w,h),interpolation=cv2.INTER_AREA)
for n,f in(('base','paint/base-head'),('matte','paint/matte-head'),('glass','head-glass')):
    i=cv2.imread(HERE+f'front-glass/{n}.webp',-1); o=glass(i[...,:3]); z=cv2.resize(pane,(i.shape[1],i.shape[0]))>.004; r=i.copy(); r[...,:3][z]=o[z]
    m=cv2.imread(G+f+'-m.webp',-1).shape[:2][::-1]; cv2.imwrite(G+f+'.webp',r,[64,92]); cv2.imwrite(G+f+'-m.webp',cv2.resize(r,m,interpolation=cv2.INTER_AREA),[64,90]); print(f,r.shape,m)
