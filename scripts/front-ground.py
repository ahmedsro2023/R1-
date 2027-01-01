"""The shadow of the G 63 in its straight front view, for every scene and for the plain contact layer.
   python3 scripts/front-ground.py
   Front and back stand on the floor in the same way, so the shadow starts from the one of the back view in the same scene; the dark between the tyres and the contact line are made from the car's own outline."""
import os, json, numpy as np, cv2; from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/studio/'); C='mercedes-amg-g63'; W,H,P=1920,1080,.15
cfg=json.load(open(R+f'cars/{C}/car.json')); V={v['k']:v for v in cfg['views']}; n,b=V['nose'],V['back']
bl=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
al=np.asarray(Image.open(R+'real/g63/'+n['files']['cut'].replace('{m}','')).convert('RGBA'))[...,3].astype(np.float32)/255; PX,PY=int(W*P),int(H*P); car=(cv2.copyMakeBorder(al,PY,PY,PX,PX,cv2.BORDER_CONSTANT)>.5).astype(np.uint8); FH,FW=car.shape; Y,X=np.mgrid[0:FH,0:FW].astype(np.float32)
at=lambda q:np.array([q[0]*W+PX,q[1]*H+PY]); nl,nr=[at(q) for q in n['stand']]; kl,kr=[at(q) for q in b['stand']]
# tyres on tyres; the depth of the shadow grows with the height of the car
nw=(n['box'][1]-n['box'][0])*W; bw=(b['box'][1]-b['box'][0])*W; sx=nw/bw; cn=(n['box'][0]+n['box'][1])/2*W+PX; cb=(b['box'][0]+b['box'][1])/2*W+PX; sy=(n['box'][3]-n['box'][2])/(b['box'][3]-b['box'][2]); M=np.float32([[sx,0,cn-cb*sx],[0,sy,(n['box'][3]-b['box'][3]*sy)*H+PY*(1-sy)]])
h=(n['box'][3]-n['box'][2])*H; bot=n['box'][3]*H+PY
yb=FH-1-np.argmax(car[::-1],0); cols=np.where(car.any(0))[0]; low=bot-.10*h; edge=np.zeros((FH,FW),np.float32)
for x in cols:
    if yb[x]>bot-.022*h: edge[yb[x]-1:yb[x]+3,x]=1
pts=np.float32([(x,yb[x]) for x in cols if yb[x]>bot-.03*h]); x0,x1=pts[:,0].min(),pts[:,0].max()
hull=np.zeros((FH,FW),np.uint8); cv2.fillConvexPoly(hull,np.int32([(x0+22,bot-4),(x1-22,bot-4),(x1-60,bot-.13*h),(x0+60,bot-.13*h)]),1)
under=np.clip(bl(hull,.012*h)*.95,0,1); contact=np.clip(bl(edge,.007*h)*4,0,1)*.9
def save(A,f,sizes):
    A=A+(np.random.default_rng(2).random(A.shape)-.5)/170*(A>.01); q=np.zeros((FH,FW,4),np.uint8); q[...,:3]=(7,6,6); q[...,3]=(A*255).clip(0,255)
    for s,w in sizes: z=w/FW; cv2.imwrite(R+f.replace('~',s),cv2.resize(q,(w,round(FH*z)),interpolation=cv2.INTER_AREA),[64,92])
for s in('noir','skyline','travertine'):
    a=cv2.imread(R+f'scenes/{s}/ground/{C}-back.webp',-1)[...,3].astype(np.float32)/255; a=cv2.warpAffine(cv2.resize(a,(FW,FH),interpolation=cv2.INTER_CUBIC),M,(FW,FH),flags=cv2.INTER_LINEAR)
    soft=bl(a,10); far=np.clip((cv2.distanceTransform(1-hull,cv2.DIST_L2,5)-6)/40,0,1); a=a*far+soft*(1-far); A=1-(1-np.clip(a,0,1))*(1-np.clip(under-a*.5,0,1))*(1-np.clip(contact-a*.5,0,1)); A=np.minimum(A,.95); save(A,f'scenes/{s}/ground/{C}-head~.webp',(('',1900),('-m',1000)))
wide=bl(hull,.05*h)*.55; A=1-(1-under)*(1-contact)*(1-wide); save(np.minimum(A,.95),f'cars/{C}/contact/head~.webp',(('',1440),('-m',720)))
