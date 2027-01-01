"""Prepares the Cullinan's pictures (paint method "twin"). The six cars were filmed one after the other, so they do not lie exactly on each other.
   Every film is moved onto the white one (a whole move, then a small local one); then only the paint is taken from it. Wheels, lamps, chrome, plate, glass and tyres are always the white car's own pixels.
   python3 scripts/twin.py      needs numpy, opencv, scipy, pillow. Reads /studio/cullinan/f, writes /studio/cars/rolls-royce-cullinan/film. Raise "version" in car.json afterwards."""
import os, numpy as np, cv2; from PIL import Image; from scipy import ndimage as N
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/studio/'); C=ROOT+'cullinan/f/'; CU=ROOT+'cars/rolls-royce-cullinan/'
V=dict(front=0,nose=8,side=24,rear=36,back=41); FILMS=['black','silver','tungsten','blue','red']
def load(c,v): return np.asarray(Image.open(C+f'{c}_{V[v]:02d}.webp').convert('RGB')).astype(np.float32)
def feat(a):      # edge energy, the same for a light and a dark car
    g=cv2.cvtColor(a.astype(np.uint8),cv2.COLOR_RGB2GRAY).astype(np.float32); g=np.log(g+6); g=cv2.GaussianBlur(g,(0,0),1.0); m=np.hypot(cv2.Sobel(g,cv2.CV_32F,1,0),cv2.Sobel(g,cv2.CV_32F,0,1)); s=cv2.GaussianBlur(m,(0,0),25)+.03; return np.clip(m/s/5,0,1)
cutof=lambda v:np.asarray(Image.open(CU+'cut/'+v+'.webp').convert('RGBA'))[...,3]
yy,xx=np.mgrid[0:1080,0:1920].astype(np.float32)
def register(a,w,v):
    fa,fw=feat(a),feat(w); M=np.eye(2,3,dtype=np.float32); c=(cv2.dilate((cutof(v)>40).astype(np.uint8),np.ones((15,15)))).astype(np.uint8)
    for s in(6,2): _,M=cv2.findTransformECC(cv2.GaussianBlur(fw,(0,0),s),cv2.GaussianBlur(fa,(0,0),s),M,cv2.MOTION_AFFINE,(3,200,1e-7),c,5)
    return M
warp=lambda a,M:cv2.warpAffine(a,M,(1920,1080),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
L=lambda a:np.power(np.clip(a,0,255)/255.,2.2); S=lambda a:(np.clip(a,0,1)**(1/2.2)*255).round().astype('uint8')
DIS=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); DIS.setVariationalRefinementAlpha(60)
def local(b,ref,v,lim=5,sm=14):
    """a smooth rest movement, trusted only where both pictures have real edges"""
    fr,fb=feat(ref),feat(b); f=DIS.calc((fr*255).astype('uint8'),(fb*255).astype('uint8'),None); bk=DIS.calc((fb*255).astype('uint8'),(fr*255).astype('uint8'),None)
    g=cv2.remap(bk,xx+f[...,0],yy+f[...,1],cv2.INTER_LINEAR); e=np.hypot(*(np.moveaxis(f+g,-1,0))); w=(fr*fb)*(e<1.)*(np.hypot(f[...,0],f[...,1])<lim*1.6)*(cutof(v)>40)+1e-5; W=cv2.GaussianBlur(w.astype(np.float32),(0,0),sm); f=np.dstack([cv2.GaussianBlur((f[...,i]*w).astype(np.float32),(0,0),sm)/W for i in(0,1)])
    return np.clip(f*np.clip(W/.004,0,1)[...,None],-lim,lim).astype(np.float32)
def align(a,w,v,ref=None):
    M=register(a,w,v); b=warp(a,M)
    f=local(b,w if ref is None else ref,v); X=xx+f[...,0]; Y=yy+f[...,1]
    return cv2.remap(a,M[0,0]*X+M[0,1]*Y+M[0,2],M[1,0]*X+M[1,1]*Y+M[1,2],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),f

O=CU+'film/'; os.makedirs(O,exist_ok=True); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); disk=lambda r:(np.hypot(*np.mgrid[-r:r+1,-r:r+1])<=r); Y=np.array([.2126,.7152,.0722])
def save(im,n,q): im.save(n+'.webp',quality=q,method=6); im.resize((1024,576),Image.LANCZOS).save(n+'-m.webp',quality=q,method=6)
def mask(v,A,W):
    r,b=L(A['red']),L(A['blue']); m=np.minimum((r[...,0]-np.maximum(r[...,1],r[...,2]))/(r.max(-1)+.004),(b[...,2]-np.maximum(b[...,0],b[...,1]))/(b.max(-1)+.004)); dif=cv2.GaussianBlur((W-L(A['black']))@Y,(0,0),.6); cut=cutof(v)>40
    k=sm(.15,.36,m); core=k>.6; lit=dif>.07
    hole=N.binary_dilation(N.binary_opening(k<.3,disk(4)),disk(2)); k=np.maximum(k,N.grey_closing(k,footprint=disk(3))*~hole)
    k=np.maximum(k,N.binary_dilation(core,disk(3))&lit)                       # the last pixels up to a lamp, a vent or the plate
    w8=S(W).astype(float); neutral=(w8.max(-1)-w8.min(-1))<34; sure=(dif>.16)&neutral&((W@Y)>.2)&cut; k=np.maximum(k,N.binary_dilation(N.binary_opening(sure,disk(2)),disk(1)))      # bright and grey on the white car, dark on the black one: that is paint, whatever the red and the blue one say
    band=cut&~N.binary_erosion(cut,disk(5)); k=np.maximum(k,band&lit&N.binary_dilation(core,disk(6)))
    k=np.maximum(k,N.binary_closing(k>.5,disk(2))&(np.abs(dif)>.03)); q,n=N.label(k>.05); z=N.sum(k>.05,q,range(1,n+1)); k=np.where(np.isin(q,[i+1 for i,x in enumerate(z) if x<400]),0,k); k=np.where(cut,k,N.maximum_filter(k,9)); return cv2.GaussianBlur(k.astype(np.float32),(0,0),.6)[...,None]
def bake(v):
    w=load('white',v); W=L(w); A={n:align(load(n,v),w,v)[0].clip(0,255) for n in FILMS}; k=mask(v,A,W); save(Image.fromarray(w.astype('uint8')),O+'white-'+v,92)
    ring=(N.binary_dilation(k[...,0]>.5,disk(3))&(k[...,0]<.99)&(cutof(v)>40))[...,None]      # the seam: a pixel that is half white paint, half black sill must not stay light on a dark car
    if v=='back':      # a stray reflection left of the plate in the blue photograph
        q=A['blue'].clip(0,255).astype('uint8'); z=np.zeros((1080,1920),np.uint8); z[480:512,810:850]=((q[480:512,810:850].max(-1).astype(int)-q[480:512,810:850].min(-1)<45)&(q[480:512,810:850].max(-1)>50)); A['blue']=cv2.inpaint(q,cv2.dilate(z,np.ones((7,7),np.uint8)),5,cv2.INPAINT_TELEA).astype(np.float32)
    for n in FILMS:
        a=L(A[n]); a=(a@Y)[...,None]*np.array([.99,.995,1.02]) if n=='black' else a; o=W*(1-k)+a*k; o=np.where(ring&((a@Y)<(o@Y))[...,None],a,o); save(Image.fromarray(S(o)),O+n+'-'+v,92)
if __name__=='__main__':
    for v in V: bake(v); print(v)
