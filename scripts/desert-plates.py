"""The wide and the tall picture round each desert photograph: more sky, more dunes, more sand, so that the photograph fills every screen and the car stays as far away as in the showrooms.
   python3 scripts/desert-plates.py [view ...]      run after desert.py. Only what lies outside the photograph is made here, from pieces of the five photographs; the page lays the photograph itself over the middle."""
import os, sys, numpy as np, cv2
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=HERE+'/desert/'; OUT=HERE+'/../public/studio/scenes/desert/mercedes-amg-g63/'; W,H=2844,1600; V='front nose side rear back'.split(); Z=.5; w,h=int(W*Z),int(H*Z)
WIDE=dict(l=.5,r=.5,t=.12,b=.75); TALL=dict(l=0,r=0,t=.95,b=1.95)
P={v:cv2.resize(cv2.imread(SRC+f'black-{v}.webp')[:,2:-2],(w,h),interpolation=cv2.INTER_AREA).astype(np.float32) for v in V}
FREE=dict(front=(.145,.155),nose=(.235,.235),rear=(.165,.15),back=(.268,.268),side=(.0,.0)); bl=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
def strips():      # car-free margins, each also turned over; the joining edge is on the left
    o=[]
    for v in V:
        l,r=[int(q*w) for q in FREE[v]]
        if l: a=P[v][:,:l]; o+=[(v+'L',a),(v+'L~',a[:,::-1])]
        if r: a=P[v][:,w-r:]; o+=[(v+'R',a),(v+'R~',a[:,::-1])]
    return o
LIB=strips()
def shift(a,d): return cv2.warpAffine(a,np.float32([[1,0,0],[0,1,d]]),(a.shape[1],a.shape[0]),borderMode=cv2.BORDER_REPLICATE)
def cut(c):      # cheapest way down through the overlap
    C=c.copy(); n,m=C.shape; B=np.zeros((n,m),int)
    for y in range(1,n):
        q=np.stack([np.r_[1e9,C[y-1,:-1]],C[y-1],np.r_[C[y-1,1:],1e9]]); k=q.argmin(0); B[y]=k-1; C[y]+=q.min(0)
    x=np.zeros(n,int); x[-1]=C[-1].argmin()
    for y in range(n-1,0,-1): x[y-1]=x[y]+B[y,x[y]]
    return x
def join(base,new,ov,soft=5):      # new goes to the right of base and overlaps it by ov
    a,b=base[:,-ov:],new[:,:ov]; e=bl(((a-b)**2).sum(-1),2); x=cut(e); m=np.clip((np.arange(ov)[None]-x[:,None])/soft+.5,0,1)[...,None]; return np.concatenate([base[:,:-ov],a*(1-m)+b*m,new[:,ov:]],1)
def right(img,need,used):
    out=img
    while out.shape[1]-img.shape[1]<need:
        ov=46; edge=bl(out[:,-ov:],1.5); best=None
        for n,s in LIB:
            if n.strip('~') in used[-2:]: continue
            for d in range(-64,65,4):
                q=shift(s[:,:ov],d); k=q.mean((1,),keepdims=True)-edge.mean((1,),keepdims=True); e=np.abs(bl(q,1.5)-edge-bl(k,20)*.9); cost=e[int(.33*h):int(.62*h)].mean()*3+e.mean()+abs(d)*.03-s.shape[1]*.006+(6 if n[-1]=='~' else 0)
                if best is None or cost<best[0]: best=(cost,n,s,d)
        _,n,s,d=best; s=shift(s,d); off=bl((edge.mean(1,keepdims=True)-s[:,:ov].mean(1,keepdims=True)),24); s=s+off*np.linspace(1,.55,s.shape[1])[None,:,None]; out=join(out,s,ov); used.append(n.strip('~')); print('   ',n,d,round(float(best[0]),1))
    return out[:,:img.shape[1]+need]
def sand(row,need,seed,src):      # more ground towards the viewer: patches of the same sand, larger as they come closer
    rng=np.random.default_rng(seed); out=row; n=150; ov=44; Wd=row.shape[1]; y=row.shape[0]; out=np.concatenate([row,np.zeros((need+n,Wd,3),np.float32)]); edge=cv2.GaussianBlur(row[-50:].mean(0,keepdims=True),(0,0),50)[0]; far=row[-60:].mean((0,1)); yy0=y; yy=y-ov
    while yy<y+need:
        zoom=1+.9*(yy-y)/max(need,1); x=0
        while x<Wd:
            best=None
            for _ in range(60):
                S=src[rng.integers(len(src))]; m=int(n/zoom)+1; sy,sx=rng.integers(0,S.shape[0]-m),rng.integers(0,S.shape[1]-m); q=cv2.resize(S[sy:sy+m,sx:sx+m],(n,n),interpolation=cv2.INTER_CUBIC); f=np.clip((yy-yy0+ov)/(.35*h),0,1); q=q-bl(q,40)+edge[min(x+n//2,Wd-1)]*(1-f)+far*f
                ww=min(n,Wd-x); e=((out[yy:yy+ov,x:x+ww]-q[:ov,:ww])**2).mean()+(((out[yy:yy+n,x:x+ov]-q[:,:ov])**2).mean() if x and ww>=ov else 0)
                if best is None or e<best[0]: best=(e,q)
            q=best[1][:,:ww]; old=out[yy:yy+n,x:x+ww]; M=np.ones((n,ww),np.float32); t=cut(bl(((old[:ov]-q[:ov])**2).sum(-1),1.5).T); M[:ov]=np.clip((np.arange(ov)[:,None]-t[None])/5+.5,0,1)
            if x and ww>=ov: t=cut(bl(((old[:,:ov]-q[:,:ov])**2).sum(-1),1.5)); M[:,:ov]=np.minimum(M[:,:ov],np.clip((np.arange(ov)[None]-t[:,None])/5+.5,0,1))
            out[yy:yy+n,x:x+ww]=old*(1-M[...,None])+q*M[...,None]; x+=n-ov
        yy+=n-ov
    return out[:y+need]
def sky(img,need,x0,x1):
    # beside the photograph the sky is one even fall of colour, without cloud edges repeating
    a=img.copy(); y1=int(.36*h); s=cv2.GaussianBlur(a[:y1+80],(0,0),sigmaX=190,sigmaY=5)[:y1]; x=np.arange(a.shape[1]); k=np.clip(np.maximum(x0-x,x-x1)/(.05*w),0,1)[None,:,None]*np.clip((y1-np.arange(y1))/(.10*h),0,1)[:,None,None]; a[:y1]=a[:y1]*(1-k)+s*k
    top=bl(a[:70],12).mean(0,keepdims=True); top=cv2.GaussianBlur(top,(0,0),60); y=np.arange(need,0,-1)[:,None,None].astype(np.float32); u=1-np.exp(-y/(.5*h)); up=top*(1-.34*u); up=up+np.random.default_rng(5).normal(0,1.0,(need,a.shape[1],1)).astype(np.float32); f=np.linspace(0,1,60)[:,None,None]; a[:60]=top*(1-f)+a[:60]*f; return np.concatenate([up,a])
def build(v):
    im=P[v]; print(v); src=[]
    for u,(l,r) in FREE.items():
        for a in((P[u][int(.70*h):,:int(l*w)],P[u][int(.70*h):,w-int(r*w):])):
            if a.shape[1]>160: src.append(a)
    for name,E in(('wide',WIDE),('tall',TALL)):
        L,R,T,B=[int(q*z) for q,z in((E['l'],w),(E['r'],w),(E['t'],h),(E['b'],h))]; o=im
        if R: o=right(o,R,[v+'R']); o=right(o[:,::-1],L,[v+'L'])[:,::-1]
        o=sky(o,T,L,L+w); o=sand(o,B,3,src); y=np.arange(o.shape[0])-T-h; blur=np.clip(y/(h*.5),0,1)[:,None,None]; o=o*(1-blur)+bl(o,2.2)*blur; o=np.clip(o,0,255).astype(np.uint8)
        z=(2700 if name=='wide' else 1100)/o.shape[1]; cv2.imwrite(OUT+f'{v}-{name}.webp',cv2.resize(o,None,fx=z,fy=z,interpolation=cv2.INTER_AREA if z<1 else cv2.INTER_CUBIC),[64,82]); print('  ',name,o.shape,os.path.getsize(OUT+f'{v}-{name}.webp')//1024,'KB')
if __name__=='__main__':
    for v in sys.argv[1:] or V: build(v)
