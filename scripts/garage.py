"""Second half of garage.mjs: one size, one floor line, one light for every car, on transparent ground. python3 garage.py <folder with the live cars>"""
import glob, os, sys, numpy as np; from PIL import Image; from scipy import ndimage as N
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/studio/cars/'); OUT=ROOT+'garage/'; TMP=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
W,H=720,450; FLOOR=.735*H; LIGHT=.13      # size of a picture, where the tyres stand, how bright the middle tone of a car is
LW=np.array([.2126,.7152,.0722]); L=lambda a:np.power(np.clip(a,0,1),2.2); S=lambda a:np.power(np.clip(a,0,1),1/2.2); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); sess=None
def matte(im,keep):
    """the outline of the car. Cut once, then kept beside this script, so a second run is quick and the same"""
    global sess
    if os.path.exists(keep): return np.asarray(Image.open(keep)).astype(float)/255
    import rembg; sess=sess or rembg.new_session('isnet-general-use'); m=rembg.remove(im,session=sess,only_mask=True).convert('L'); m.save(keep); return np.asarray(m).astype(float)/255
def place(rgb,m,ground,out,live=False):
    """rgb 0..1, m = the car, ground = how much of the floor picture shows before the fade"""
    h,w=m.shape; l,n=N.label(m>.5); big=1+np.argmax(N.sum(m>.5,l,range(1,n+1))); m=m*N.binary_dilation(l==big,iterations=4); m=np.maximum(m,N.gaussian_filter(N.binary_erosion(N.binary_fill_holes(m>.5),iterations=2).astype(float),1)); ys,xs=np.where(m>.5); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); a=(x1-x0)/(y1-y0)
    cw=np.clip(.735*W*(a/2.25)**.42,.66*W,.80*W); k=cw/(x1-x0); cx=(x0+x1)/2; inv=(k,0,W/2-cx*k,0,k,FLOOR-y1*k)
    def t(a): i=Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')); return np.asarray(i.transform((W*2,H*2),Image.AFFINE,(1/(2*k),0,cx-W/2/k,0,1/(2*k),y1-FLOOR/k),Image.BICUBIC).resize((W,H),Image.BOX)).astype(float)/255
    pre=N.gaussian_filter(np.zeros(1),0); c=t(rgb); q=t(m); g=t(ground); lin=L(c); mid=np.median((lin@LW)[q>.9]); lin=lin*np.clip(LIGHT/mid,.6,1.9); hi=lin@LW; lin=lin/(1+np.maximum(hi-.75,0)[...,None]*.5)
    raw=t(rgb).min(-1); rows,cols=np.where(q>.5); top,low,lft,rgt=rows.min(),rows.max(),cols.min(),cols.max(); done=False      # the blank white number plate becomes a dark blank
    for cut in(.97,.94,.90,.86,.80,.74,.68,.62):
        l,n=N.label(raw*(q>.9)>cut)
        for i,sl in enumerate(N.find_objects(l)):
            hh,ww=sl[0].stop-sl[0].start,sl[1].stop-sl[1].start; part=l[sl]==i+1
            if done or live or not(34<ww<120 and 11<hh<46 and 1.1<ww/hh<6 and part.mean()>.66 and raw[sl][part].std()<.06 and sl[0].start>top+(low-top)*.42 and sl[1].stop<lft+(rgt-lft)*.52): continue
            z=N.binary_dilation(N.binary_fill_holes(l==i+1),iterations=2); z=N.binary_closing(z,iterations=5)|z; k2=np.clip(N.gaussian_filter(z.astype(float),.7),0,1)[...,None]; lin=lin*(1-k2)+.012*k2; done=True
    # of the studio floor only the shadow stays: no disc, no stage under the car
    yy,xx=np.mgrid[0:H,0:W]; fl=lin@LW; near=(q<.05)&(yy>FLOOR-10)&(yy<FLOOR+60)&(np.abs(xx-W/2)<W*.42); ref=np.percentile(fl[near],75); sh=N.gaussian_filter(np.clip(1-fl/max(ref,1e-4),0,1)*(q<.5),1.2)/np.maximum(N.gaussian_filter((q<.5).astype(float),1.2),.05)
    if live: sh=g; lin=lin*np.array([.95,1.,1.07])
    fade=sm(0,.6,np.clip(1-np.hypot((xx-W/2)/(W*.47),(yy-FLOOR+6)/np.where(yy<FLOOR,H*.2,H*.13)),0,1)); al=q+(1-q)*np.clip(sh*fade*.95,0,1); lin=np.where(q[...,None]>.02,(lin-.002*(1-q[...,None]))/1,.0015); lin=np.where((q[...,None]<.5),lin*np.minimum(1,q[...,None]*2),lin)
    o=np.dstack([S(lin),al]); Image.fromarray((np.clip(o,0,1)*255).round().astype('uint8'),'RGBA').save(OUT+out+'.webp',quality=86,method=6,alpha_quality=90); print(out,'%.2f wide for its height, light x%.2f, %s, %d KB'%(a,LIGHT/mid,'plate dark' if done else 'no plate found',os.path.getsize(OUT+out+'.webp')//1024))
KEEP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'garage-cut/'); os.makedirs(KEEP,exist_ok=True)
for f in sorted(glob.glob(ROOT+'soon/*.webp')):
    n=os.path.basename(f)[:-5]; im=Image.open(f).convert('RGB'); m=matte(im,KEEP+n+'.png'); place(np.asarray(im).astype(float)/255,m,np.ones(m.shape),n)
for f in sorted(glob.glob(TMP+'/*-cut.png')):
    n=os.path.basename(f)[:-8]; c=np.asarray(Image.open(f)).astype(float)/255; a=np.asarray(Image.open(f'{TMP}/{n}.png')).astype(float)/255; place(a[...,:3]*a[...,3:]+(1-a[...,3:])*.06,c[...,3],a[...,3],n,True)
