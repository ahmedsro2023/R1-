"""The surroundings of each desert photograph: a wider photograph of the same place, laid on the first one and joined to it round the car.
   python3 scripts/desert-plates.py [view ...]      run before desert.py, which takes its pictures from here. Writes
     scripts/desert/photo-<view>.webp     the photograph itself, with the car, its shadow and the near sand of black-<view> and everything else from wide-<view>
     <view>-wide.webp, <view>-tall.webp   the surroundings for wide and for upright screens; inside the photograph's frame they are the same picture, so no edge can show
   Nothing is ever turned over. Past the edge of the wide photograph the picture is drawn out, more and more towards its end, as a wide lens does; below it lies more sand from the five photographs."""
import json, os, sys, numpy as np, cv2; from scipy.interpolate import RBFInterpolator; from scipy import ndimage
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=HERE+'/desert/'; OUT=HERE+'/../public/studio/scenes/desert/mercedes-amg-g63/'; W,H=2848,1600; V='front nose side rear back'.split()
SLUG='mercedes-amg-g63'; BOX={q['k']:q['box'] for q in json.load(open(HERE+'/../public/studio/scenes/desert/'+SLUG+'.json'))['views']}
# how far each picture reaches, in photographs: enough for a screen of 2.4 : 1 with the car at its height; the car's own zone (+- .055) is never drawn out
def reach(v): b=BOX[v]; c,n=(b[0]+b[2-1])/2,(2.53 if v=='nose' else 2.44)*(b[3]-b[2])/2+.02; return (round(c-n,4),-.10,round(c+n,4),1.75)
TALL=(0,-.95,1,2.95); L0,R0,T0,B0=-460,3330,-20,1590      # the part of the wide photograph that is used, in pixels of the first one
# a photograph without a wider one of its own: both sides come from another wide photograph of the same place. Which one, its scale, and a point of it (x, y) that lies on a point of the photograph; they meet it within JOIN, clear of both cars
SIDES=dict(nose=dict(left=('front',1.3,(724,604),(10,600)),right=('front',1.21,(2876,604),(2530,600)))); JOIN=(300,2400); FAR=(345,2365)
rd=lambda n:cv2.imread(SRC+n+'.webp'); bl=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def far(a,s):      # a very wide blur, done small
    z=max(1,int(s/8)); h,w=a.shape[:2]; q=cv2.resize(a.astype(np.float32),(max(2,w//z),max(2,h//z)),interpolation=cv2.INTER_AREA); return cv2.resize(cv2.GaussianBlur(q,(0,0),s/z,borderType=cv2.BORDER_REPLICATE),(w,h),interpolation=cv2.INTER_CUBIC)
def feat(i): g=np.log(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY).astype(np.float32)+14); g=bl(g,1.5); g=g-bl(g,12); return g
def lay(v,k,w,car):
    """the wide photograph on the first one: one move for all, then a small local one, carried on beyond the edge"""
    sf=cv2.SIFT_create(12000,contrastThreshold=.01); a,da=sf.detectAndCompute(w,None); b,db=sf.detectAndCompute(k,None); m=[x for x,y in cv2.BFMatcher().knnMatch(da,db,k=2) if x.distance<.72*y.distance]; M,i=cv2.estimateAffinePartial2D(np.float32([a[x.queryIdx].pt for x in m]),np.float32([b[x.trainIdx].pt for x in m]),ransacReprojThreshold=5,maxIters=8000)
    X0,Y0,X1,Y1=L0,T0,R0,B0; n,m_=Y1-Y0,X1-X0; Y,X=np.mgrid[Y0:Y1,X0:X1].astype(np.float32); I=cv2.invertAffineTransform(M).astype(np.float32); px,py=I[0,0]*X+I[0,1]*Y+I[0,2],I[1,0]*X+I[1,1]*Y+I[1,2]; dx=np.zeros((n,m_),np.float32); dy=dx.copy(); fk=feat(k); free=cv2.distanceTransform((car<.05).astype(np.uint8),cv2.DIST_L2,5)>40
    for R,P,st in((30,60,60),(12,44,44)):
        u=cv2.remap(w,px+I[0,0]*dx+I[0,1]*dy,py+I[1,0]*dx+I[1,1]*dy,1,borderMode=cv2.BORDER_REPLICATE); fw=feat(u); pts=[];dv=[]
        for y in range(P+R+20,H-P-R-20,st):
            for x in range(P+R+10,W-P-R-10,st):
                if not free[y,x]: continue
                t=fk[y-P:y+P,x-P:x+P]
                if t.std()<.02: continue
                r=cv2.matchTemplate(fw[y-Y0-P-R:y-Y0+P+R,x-X0-P-R:x-X0+P+R],t,cv2.TM_CCOEFF_NORMED); _,q,_,l=cv2.minMaxLoc(r)
                if q>.45 and 0<l[0]<2*R and 0<l[1]<2*R: pts.append((x,y)); dv.append((l[0]-R,l[1]-R))
        pts=np.array(pts,float); dv=np.array(dv,float)
        for _ in range(3): D=np.hypot(*(pts[:,None]-pts[None]).transpose(2,0,1)); med=np.array([np.median(dv[D[i]<st*3.5],0) for i in range(len(pts))]); ok=np.hypot(*(dv-med).T)<max(3,R*.25); pts,dv=pts[ok],dv[ok]
        q=RBFInterpolator(pts,dv,smoothing=400,kernel='thin_plate_spline',neighbors=60); lo,hi=pts.min(0),pts.max(0); gy,gx=np.mgrid[Y0:Y1+32:32,X0:X1+32:32]; f=q(np.c_[np.clip(gx.ravel(),lo[0],hi[0]),np.clip(gy.ravel(),lo[1],hi[1])].astype(float)).reshape(*gx.shape,2).astype(np.float32); f=cv2.warpAffine(f,np.float32([[32,0,0],[0,32,0]]),(m_,n),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); f=bl(f,20); dx+=f[...,0]; dy+=f[...,1]; print('  ',v,'laid on',int(i.sum()),len(pts),'points, moved',np.abs(dv).mean(0).round(1))
    return cv2.remap(w,px+I[0,0]*dx+I[0,1]*dy,py+I[1,0]*dx+I[1,1]*dy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
def sides(v,k):
    yy,xx=np.mgrid[T0:B0,L0:R0].astype(np.float32); u=np.zeros(xx.shape+(3,),np.float32)
    for a,m in(('left',xx<FAR[0]),('right',xx>=FAR[1])): n,z,(px,py),(qx,qy)=SIDES[v][a]; w=cv2.remap(cv2.GaussianBlur(rd('wide-'+n),(0,0),.3),(xx-qx+px)/z,(yy-qy+py)/z,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); u[m]=w[m]
    m=(xx>=FAR[0])&(xx<FAR[1]); u[m]=k[np.clip(yy[m].astype(int),0,H-1),xx[m].astype(int)]; return u.clip(0,255)
def seams(diff,ox,a,b,oy):      # on each side the easiest way from top to bottom, through the meeting of the dunes
    n,m=diff.shape; keep=np.ones((n,m),np.float32); D=bl(diff,4)
    for lo,hi,x,left in((ox+36,ox+JOIN[0]-20,a,1),(ox+JOIN[1]+20,ox+W-36,b,0)):
        C=(D[:,lo:hi]+4).astype(np.float64); d=np.abs(np.arange(lo,hi)-x); C[oy+560:oy+800]+=np.minimum(d,90)[None]*.5; w=C.shape[1]; A=C.copy(); P=np.zeros((n,w),int); J=range(-3,4)
        for y in range(1,n): q=np.stack([np.pad(A[y-1],3,constant_values=1e12)[3+j:3+j+w]+abs(j)*1.5 for j in J]); i=q.argmin(0); P[y]=i-3; A[y]+=q.min(0)
        s=np.zeros(n,int); s[-1]=A[-1].argmin()
        for y in range(n-1,0,-1): s[y-1]=s[y]+P[y,s[y]]
        xs=np.arange(m)[None]; c=(s+lo)[:,None]; keep*=(xs>=c) if left else (xs<=c)
    return keep
def build(v,src):
    k=rd('black-'+v); own=v not in SIDES; car=cv2.resize(cv2.imread(SRC+f'car-{v}.png',0),(W,H)).astype(np.float32)/255; u=lay(v,k,rd('wide-'+v),car) if own else sides(v,k); ox,oy=-L0,-T0; n,m=u.shape[:2]; B=np.minimum(H,B0); K=u.copy(); K[oy:oy+B,ox:ox+W]=k[:B]
    rng=np.random.default_rng(7); noise=far(rng.normal(0,1,(n,m)).astype(np.float32),70); noise/=noise.std(); fine=far(rng.normal(0,1,(n,m)).astype(np.float32),22); fine/=fine.std()
    C=np.zeros((n,m),np.float32); C[oy:oy+B,ox:ox+W]=car[:B]; d=cv2.distanceTransform((C<.05).astype(np.uint8),cv2.DIST_L2,5); Y=np.arange(n)[:,None]-oy; inside=np.zeros((n,m),np.float32); inside[oy:oy+B,ox:ox+W]=1; edge=cv2.distanceTransform(cv2.copyMakeBorder(inside,1,1,1,1,cv2.BORDER_CONSTANT).astype(np.uint8),cv2.DIST_L2,5)[1:-1,1:-1]; edge=np.where(Y>B-400,np.minimum(ox+W-np.arange(m)[None],np.arange(m)[None]-ox),edge).clip(0)
    # the line of the dunes: on each side the place where both pictures agree best, and how much higher or lower the wide one lies there
    sy=slice(oy+500,oy+860); cols=np.where(C[sy].max(0)>.05)[0]; lo,hi=cols.min(),cols.max(); gk,gu=[bl(cv2.cvtColor(q.clip(0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY),2.5) for q in(K,u)]; cross=[]
    for rng_ in((range(ox+130,max(ox+131,lo-110),12),range(min(hi+110,ox+W-131),ox+W-130,12)) if own else (range(ox+80,ox+JOIN[0]-76,8),range(ox+JOIN[1]+76,ox+W-80,8))):
        best=(-9,)
        for x in rng_:
            s_=cv2.matchTemplate(gu[sy.start-60:sy.stop+60,x-70:x+70],gk[sy,x-70:x+70],cv2.TM_CCOEFF_NORMED)[:,0]; j=int(s_.argmax()); best=max(best,(float(s_[j]),x,j-60))
        cross.append(best)
    a,b=cross[0][1],cross[1][1]; yy,xx=np.mgrid[0:n,0:m].astype(np.float32); side=sm(a+150,a+40,xx)*cross[0][2]+sm(b-150,b-40,xx)*cross[1][2]; side*=sm(oy+250,oy+480,yy)*sm(oy+1120,oy+880,yy); u=cv2.remap(u,xx,yy+side,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); print('  ',v,'dunes meet at',[(round(q[0],2),q[1]-ox,q[2]) for q in cross]); dark=cv2.dilate(cv2.morphologyEx((u.max(-1)<45).astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8)),np.ones((61,61),np.uint8))>0
    # tone of the wide photograph: made the same as the first one where both lie, carried on outside
    ok=inside*(d>50)*(~dark)*(1 if own else (np.arange(m)<ox+JOIN[0])|(np.arange(m)>ox+JOIN[1])); g=np.log(K+6)-np.log(u.clip(0,255)+6); s=110; gain=np.stack([far(g[...,i]*ok,s)/(far(ok,s)+1e-3) for i in range(3)],-1); wide=np.stack([far(g[...,i]*ok,420)/(far(ok,420)+1e-4) for i in range(3)],-1); t=np.clip(far(ok,s)*3,0,1)[...,None]; u=(np.exp(np.log(u.clip(0,255)+6)+gain*t+wide*(1-t))-6).clip(0,255)
    diff=bl(np.abs(bl(K,2)-bl(u,2)).sum(-1),5); cost=(255-np.clip(diff*1.6+6*np.abs(noise),0,250)).astype(np.uint8); seed=np.zeros((n,m),np.int16); seed[((d<70)|(dark&(d<260)))&(edge>0)]=1; seed[(d>400)|(edge<26)]=2; roof=np.where(C.max(1)>.05)[0].min(); seed[oy+70:roof,lo-40:hi+40]=1; 
    seed[:,ox+JOIN[0]-20:ox+JOIN[1]+20]=seed[:,ox+JOIN[0]-20:ox+JOIN[1]+20] if own else 1; seed[sy]=0; seed[sy][:,:a-16]=2; seed[sy][:,b+16:]=2; seed[sy][:,a+16:b-16]=1; z=4; keep=ndimage.watershed_ift(cost[::z,::z],seed[::z,::z]); keep=cv2.resize((keep==1).astype(np.float32),(m,n),interpolation=cv2.INTER_LINEAR)      # the seam runs where both pictures agree
    if not own: keep=seams(diff,ox,a,b,oy)
    wide_,thin=sm(.1,.9,bl(keep,16 if own else 34))[...,None],sm(.2,.8,bl(keep,7 if own else 13))[...,None]; wide_=np.where((d<40)[...,None],1,wide_); thin=np.where((d<40)[...,None],1,thin); lk,lu=far(K,26),far(u,26); c=lk*wide_+lu*(1-wide_)+(K-lk)*thin+(u-lu)*(1-thin)
    photo=k.astype(np.float32); photo[:B]=c[oy:oy+B,ox:ox+W]; low=sm(B-60,B-4,np.arange(H)[:,None])[...,None]; photo=photo*(1-low)+k*low if B>=H else photo; cv2.imwrite(SRC+f'photo-{v}.webp',photo.clip(0,255).astype(np.uint8),[64,93])
    return c
def sand(row,need,seed,src):      # more ground towards the viewer: pieces of the same sand, never turned over, larger as they come closer
    rng=np.random.default_rng(seed); n=200; ov=76; wd=row.shape[1]; y=row.shape[0]; out=np.concatenate([row,np.zeros((need+n,wd,3),np.float32)]); edge=cv2.GaussianBlur(row[-45:].mean(0,keepdims=True),(0,0),170)[0]; mean=row[-55:].mean((0,1)); yy=y-ov
    def way(c):
        C=c.copy(); a,b=C.shape; P=np.zeros((a,b),int)
        for j in range(1,a): q=np.stack([np.r_[1e9,C[j-1,:-1]],C[j-1],np.r_[C[j-1,1:],1e9]]); i=q.argmin(0); P[j]=i-1; C[j]+=q.min(0)
        x=np.zeros(a,int); x[-1]=C[-1].argmin()
        for j in range(a-1,0,-1): x[j-1]=x[j]+P[j,x[j]]
        return x
    while yy<y+need:
        zoom=1+1.2*max(0,yy-y)/max(need,1); x=0
        while x<wd:
            best=None
            for _ in range(70):
                S=src[rng.integers(len(src))]; p=int(n/zoom)+1; sy,sx=rng.integers(0,S.shape[0]-p),rng.integers(0,S.shape[1]-p); q=cv2.resize(S[sy:sy+p,sx:sx+p],(n,n),interpolation=cv2.INTER_CUBIC); f=np.clip((yy-y+ov)/300,0,1); q=q-far(q,70)+edge[min(x+n//2,wd-1)]*(1-f)+mean*f; ww=min(n,wd-x); e=((out[yy:yy+ov,x:x+ww]-q[:ov,:ww])**2).mean()+(((out[yy:yy+n,x:x+ov]-q[:,:ov])**2).mean() if x and ww>=ov else 0)
                if best is None or e<best[0]: best=(e,q)
            q=best[1][:,:ww]; old=out[yy:yy+n,x:x+ww]; M=np.ones((n,ww),np.float32); M[:ov]=sm(0,ov,np.arange(ov))[:,None]
            if x and ww>=ov: t=way(bl(((old[:,:ov]-q[:,:ov])**2).sum(-1),3)); M[:,:ov]=np.minimum(M[:,:ov],np.clip((np.arange(ov)[None]-t[:,None])/34+.5,0,1))
            out[yy:yy+n,x:x+ww]=old*(1-M[...,None])+q*M[...,None]; x+=n-ov if wd-x-n>ov else max(1,wd-n-x) if wd-x>n else n
        yy+=n-ov
    return out[:y+need]
def sky(c,need):      # the fall of colour goes on upwards, slower and slower
    q=far(c[:170],20); a=cv2.GaussianBlur(q[60:61],(0,0),150)[0]; s=(cv2.GaussianBlur(q[30:31],(0,0),220)[0]-cv2.GaussianBlur(q[115:116],(0,0),220)[0])/85; s=.5*s+.5*s.mean(0); y=np.arange(need+60,-60,-1,dtype=np.float32)[:,None,None]; up=a[None]+s[None]*np.where(y>0,330*(1-np.exp(-np.maximum(y,0)/330)),y); up=up*(1-.16*(1-np.exp(-np.maximum(y,0)/900))); up=up.clip(0,255)+np.random.default_rng(5).normal(0,1.,up.shape[:2]+(1,)).astype(np.float32); f=sm(0,120,np.arange(120))[:,None,None]; c=c.copy(); c[:120]=up[need:need+120]*(1-f)+c[:120]*f; return np.concatenate([up[:need],c])
def draw_out(c,l,r,box):      # sideways: the outer part of the wide photograph grows steadily towards the edge
    m=c.shape[1]; lo,hi=int(l*W),int(r*W); xs=np.arange(lo,hi,dtype=np.float32); a0,b0=(box[0]-.055)*W,(box[1]+.055)*W
    def side(need,have):      # out position need (from where the pull starts) -> have
        a=(need-have)/have**2; return lambda o:np.where(o<=0,o,(np.sqrt(1+4*a*np.maximum(o,0))-1)/(2*a))
    x=np.where(xs<a0,a0-side(a0-lo,a0-L0-4)(a0-xs),np.where(xs>b0,b0+side(hi-b0,R0-b0-4)(xs-b0),xs))-L0; n=c.shape[0]; return cv2.remap(c,np.repeat(x[None].astype(np.float32),n,0),np.repeat(np.arange(n,dtype=np.float32)[:,None],len(xs),1),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
if __name__=='__main__':
    src=[]
    for v in('front','nose','back'):
        w=rd('wide-'+v).astype(np.float32); w=cv2.resize(w,None,fx=.64,fy=.64,interpolation=cv2.INTER_CUBIC); h,m=w.shape[:2]; src+=[w[int(.74*h):int(.985*h),int(.80*m):]]
    for v in sys.argv[1:] or V:
        c=build(v,src)
        for name,(l,t,r,b) in dict(wide=reach(v),tall=TALL).items():
            o=draw_out(c,l,r,BOX[v]) if name=='wide' else c[:,-L0:-L0+W]; o=sky(o,int(-t*H)+T0); z=3600/o.shape[1] if name=='wide' else 1300/W; a=o.shape[0]; half=cv2.resize(o,(o.shape[1]//2,a//2),interpolation=cv2.INTER_AREA); need=int(b*H)-B0; low=cv2.resize(sand(half,need//2,3,src),None,fx=2*z,fy=2*z,interpolation=cv2.INTER_CUBIC); o=cv2.resize(o,None,fx=z,fy=z,interpolation=cv2.INTER_AREA); cut=o.shape[0]-int(190*z); m_=min(o.shape[1],low.shape[1]); o,low=o[:,:m_],low[:,:m_].copy(); f=np.clip((np.arange(cut)-(cut-30))/30,0,1)[:,None,None]; low[:cut]=o[:cut]*(1-f)+low[:cut]*f
            o=low.clip(0,255).astype(np.uint8); f=OUT+f'{v}-{name}.webp'; cv2.imwrite(f,o,[64,80]); print('  ',v,name,(l,t,r,b),o.shape,os.path.getsize(f)//1024,'KB',flush=True)
