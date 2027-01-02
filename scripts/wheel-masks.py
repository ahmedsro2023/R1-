"""The masks of the G 63's wheels: what a wheel photograph covers, what of it is metal, where the brake caliper is.
   python3 scripts/wheel-masks.py      needs numpy, pillow, opencv. Raise "version" in car.json afterwards; run scripts/desert.py too, it takes these masks over.
   red = the wheel photograph is shown here: the rim and a few pixels of tyre, never the body, the sill or the floor. blue = metal, takes the finish. green = the caliper, takes the caliper colour.
   RIM: the rims in the 1920 x 1080 photographs (middle, half axes, lean), fitted to the bright ring of the factory wheel. CAL: a box round each caliper."""
import json, os, numpy as np, cv2
D=os.path.dirname(os.path.abspath(__file__))+'/../public/studio/real/g63/'; W,H=1920,1080; Y,X=np.mgrid[0:H,0:W].astype(np.float32)
RIM=dict(front=[(1129.1,798.8,66.8,141.9,-4.6),(1551.5,692.8,27.0,89.3,0)],side=[(1541.3,820.6,111.8,112.7,-1.1),(425.4,821.7,111.1,111.9,-.4)],rear=[(1088.0,797.8,78.0,136.2,-6.7),(1588.8,699.6,32.8,89.0,-1.2)])
CAL=dict(front=[(1115,700,1180,880),(1540,640,1575,760)],side=[(1440,735,1545,905),(440,745,535,900)],rear=[(1085,700,1160,880),(1555,625,1595,770)])
# the exhaust tips: the two mouths of the factory pipes (middle, half axes, thickness of the edge), and an outline round pipes and tips, so a finish never reaches the running board or the floor
MOUTH=dict(front=[(1453,749,11,15),(1471,744,10,14)],side=[(701,849,20,15),(756,851,20,15)],rear=[(1246,805,18,15),(1279,799,17,14)],back=[])
PIPE=dict(front=[(1379,752),(1419,742),(1466,727),(1484,728),(1484,748),(1460,770),(1383,768)],side=[(660,832),(800,832),(812,846),(790,874),(690,876),(662,856)],rear=[(1200,800),(1225,784),(1290,776),(1306,786),(1304,808),(1262,828),(1226,826),(1202,812)])
PRE=dict(front='',side='side-',rear='r-'); lin=lambda i:(i[...,::-1].astype(np.float32)/255)**2.2; sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); bl=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s); E=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
def radius(r):      # 1 on the rim
    cx,cy,a,b,l=r; v=(Y-cy)/b; return np.hypot((X-cx-l*v)/a,v)
def build(v):
    px=[1/min(r[2],r[3]) for r in RIM[v]]; cover=np.clip(sum(sm(1.10+1.6*p,1.10-1.6*p,radius(r)) for r,p in zip(RIM[v],px)),0,1); inside=np.clip(sum(sm(1.085+p,1.085-p,radius(r)) for r,p in zip(RIM[v],px)),0,1); box=np.zeros((H,W),np.float32)
    for x0,y0,x1,y1 in CAL[v]: box[y0:y1,x0:x1]=1
    box=bl(box,2)*inside
    for n in(0,1,2,3,4,5,6,7,8):
        I=lin(cv2.imread(D+(f'{PRE[v]}wheel{n}.webp' if n else f'paint/base-{v}.webp'))); r,g,b=I[...,0],I[...,1],I[...,2]; ex=np.maximum(r-np.maximum(g,b),0); red=sm(.35,.6,ex/(r+.004))*sm(.010,.030,r)*box
        k,lab,st,_=cv2.connectedComponentsWithStats((red>.3).astype(np.uint8)); tops=[np.percentile(r[lab==i],90) if st[i,4]>12 else 0 for i in range(1,k)]      # the red glow on the inside of the rim is not the caliper
        keep=np.isin(lab,[i+1 for i,q in enumerate(tops) if q>.30*max(tops+[0])]).astype(np.uint8); red=red*bl(cv2.dilate(keep,E(2)),.6); core=red; red=bl(cv2.dilate(red,E(2)),.8); l=I@np.float32([.2126,.7152,.0722]); metal=sm(.030,.075,bl(l,.5))*inside*(1-sm(.35,.8,core)) if n else np.zeros((H,W),np.float32)
        m=np.stack([cover if n else np.maximum(red,0)*0+box,np.minimum(red,cover),np.minimum(metal,cover)],-1); m=(np.clip(m,0,1)*255).round().astype(np.uint8)[...,::-1]
        for s,z in(('',None),('-m',(1024,576))): cv2.imwrite(D+f'{PRE[v]}wheel{n}-mask{s}.png',m if z is None else cv2.resize(m,z,interpolation=cv2.INTER_AREA),[16,9])
def tips(v):
    o=np.zeros((H,W),np.uint8); cv2.fillPoly(o,[np.int32(PIPE[v])],255,cv2.LINE_AA); o=bl(o/255.,1)
    e=np.clip(sum((sm(1.12,1.0,np.hypot((X-x)/a,(Y-y)/b)) for x,y,a,b in MOUTH[v]),np.zeros((H,W),np.float32)),0,1)
    for n in(0,1,2):
        f=D+f'{PRE[v]}exhaust{n}-mask.png'; m=cv2.imread(f)[...,::-1].astype(np.float32)/255
        if n==0: m=np.stack([e,e,e*0],-1)
        else: m=m*o[...,None]; m[...,:2]=np.maximum(m[...,:2],e[...,None]*(v=='side'))
        m=(np.clip(m,0,1)*255).round().astype(np.uint8)[...,::-1]
        for s,z in(('',None),('-m',(1024,576))): cv2.imwrite(D+f'{PRE[v]}exhaust{n}-mask{s}.png',m if z is None else cv2.resize(m,z,interpolation=cv2.INTER_AREA),[16,9])
if __name__=='__main__':
    for v in RIM: build(v); tips(v)
