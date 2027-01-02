"""Prepares what the paint needs, for both cars and all five views. One method for every car (js/studio/driver-webgl.js).
     base   the black car; everything that is not paint is final here (lamps, glass, chrome star, rubber ring, plate recess)
     maps   R = how much light the paint returns (square root), G = paint mask, B = the same as R for matte and satin
     flop   how far a place turns towards the light: metallic colours are bright where it is white and deep where it is black
   python3 scripts/paint-maps.py [g63] [cullinan]      needs numpy, scipy, pillow, opencv and git.
   The G 63 starts from its first pictures (commit SRC); its straight front view has its own script, front-view.py, the Cullinan from cars/rolls-royce-cullinan/film. Running it again gives the same result. Raise "version" in car.json afterwards, then run scripts/colour-check."""
import io, os, subprocess, sys, json, numpy as np, cv2; from PIL import Image, ImageDraw; from scipy import ndimage as N
SRC='81008b8'; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.join(HERE,'../public/studio/'); D=ROOT+'real/g63/'; CU=ROOT+'cars/rolls-royce-cullinan/'
LW=np.array([.2126,.7152,.0722]); L=lambda a:np.power(np.clip(a,0,255)/255.,2.2); S=lambda a:(np.clip(a,0,1)**(1/2.2)*255).round().astype('uint8')
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); g=N.gaussian_filter; W,H=1920,1080; yy,xx=np.mgrid[0:H,0:W].astype(float)
def old(path): return Image.open(io.BytesIO(subprocess.run(['git','-C',HERE,'show',f'{SRC}:public/studio/{path}'],capture_output=True,check=True).stdout))
rgb=lambda i:np.asarray(i.convert('RGB').resize((W,H)) if i.size!=(W,H) else i.convert('RGB')).astype(float)
def save(a,name,q=92):
    i=Image.fromarray(a); i.save(name+'.webp',quality=q,method=6); i.resize((1024,576),Image.LANCZOS).save(name+'-m.webp',quality=q,method=6)
def poly(p,f=.6,k=4):
    m=Image.new('L',(W*k,H*k)); ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in p],fill=255); return np.clip(g(np.asarray(m.resize((W,H),Image.BOX)).astype(float)/255,f),0,1)
disk=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); close=lambda a,r:cv2.morphologyEx(a.astype(np.float32),cv2.MORPH_CLOSE,disk(r)).astype(float)
mean=lambda a,m,s:g(a*m,s)/(g(m,s)+1e-4)
LEVEL=.72      # what a flank returns in every view: the same colour must look the same from every side
def level(d,m,p=.74,s=52):
    """takes most of the large differences in brightness out, keeps every line and every small shape"""
    core=(m>.9)&(d>.12); w=core.astype(float); low=mean(np.where(core,d,0),w,s); k=np.where(low>.02,(LEVEL/np.maximum(low,.08))**p,1); k=g(np.clip(k,.55,2.0),8); return np.clip(d*k,0,1.0)
def even(f,core,to=.12):      # the same share of light and deep metal in every view
    q=float(np.median(f[core])); return np.clip(f,0,1)**(np.log(to)/np.log(np.clip(q,.02,.9)))
def write(out,v,b,m,d,dm,f,M=None):
    save(S(b),out+'base-'+v,93); t=np.stack([np.sqrt(np.clip(d,0,1)),m,np.sqrt(np.clip(dm,0,1))],-1); save((np.clip(t,0,1)*255).round().astype('uint8'),out+'maps-'+v,95); save((np.clip(np.stack([f]*3,-1),0,1)*255).round().astype('uint8'),out+'flop-'+v,88)
    if M is not None: save(S(M),out+'matte-'+v,92)

# ---------------------------------------------------------------- the star on the spare-wheel cover: one drawing, turned into each view
def star(cx,cy,ax,ay,rot=0):
    """returns how much of each pixel the star covers, and its light. Drawn eight times finer than the picture"""
    k=8; x0,y0,x1,y1=int(cx-ax-6),int(cy-ay-6),int(cx+ax+7),int(cy+ay+7); Y,X=np.mgrid[0:(y1-y0)*k,0:(x1-x0)*k]; u=((X+.5)/k+x0-cx-.5)/ax; v=((Y+.5)/k+y0-cy-.5)/ay; r=np.hypot(u,v); c=np.zeros_like(r); l=np.zeros_like(r)
    sky=lambda nx,ny:.045+.95*np.clip(-.62*nx-.70*ny,0,1)**1.3+.10*np.clip(.5*nx+.8*ny,0,1)**3      # a bright ceiling, a dark wall, a little of the floor
    for a in(-90,30,150):
        t=np.deg2rad(a); al=u*np.cos(t)+v*np.sin(t); ac=-u*np.sin(t)+v*np.cos(t); w=np.interp(al,[-.08,0,.95],[.135,.135,.022]); on=(al>-.07)&(al<.95)&(np.abs(ac)<w); s=np.sign(ac); nx,ny=-np.sin(t)*s,np.cos(t)*s; q=sky(nx,ny)*(1-.18*np.clip(al,0,1)); q=q+.25*np.exp(-(ac/.016)**2)
        l=np.where(on&((c<1)|(np.abs(ac)<np.abs(w)*.5)),q,l); c=np.where(on,1,c)
    ring=(r>.905)&(r<1); e=(r-.9525)/.0475; n=np.sqrt(np.clip(1-e*e,0,1)); q=.07+.80*np.clip(n*.50+(-.5*u-.8*v)/np.maximum(r,.01)*e*.8,0,1)**1.2+.16*np.clip(-.5*u-.8*v,0,1); l=np.where(ring,q,l); c=np.where(ring,1,c)
    bx=lambda a:a.reshape(y1-y0,k,x1-x0,k).mean((1,3)); A=np.zeros((H,W)); I=np.zeros((H,W)); ca=bx(c.astype(float)); A[y0:y1,x0:x1]=ca; I[y0:y1,x0:x1]=bx(l*c)/np.maximum(ca,1e-3); return A,I
# the cover: outline of its ring, the star's place and half axes. ang turns the outline
COVER=dict(rear=dict(c=(425.5,467.3),a=(106.3,167.2),rot=-.045,star=(401.3,467.9,16.7,27.1)),back=dict(c=(882.6,496.5),a=(196,196),rot=0,star=(879.4,500.3,28.9,28.9)))
def cover(v,b,M,m,d,dm):
    o=COVER[v]; (cx,cy),(ax,ay),t=o['c'],o['a'],o['rot']; X,Y=xx-cx,yy-cy; u=(X*np.cos(t)+Y*np.sin(t))/ax; w=(-X*np.sin(t)+Y*np.cos(t))/ay; r=np.hypot(u,w); px=np.hypot(u/ax,w/ay)/np.maximum(r,1e-3); soft=lambda e:np.clip((e-r)/np.maximum(px,1e-4)+.5,0,1)
    whole,inner=soft(1.),soft(.945); near=(r<1.03)&(r>.88); un=(r<.9)|(r>1.05)
    for a in(d,dm): z=mean(np.where(un&(a>.15),a,0),(un&(a>.15)).astype(float),6); k=np.clip(soft(.965)-soft(.885),0,1); a[:]=a*(1-k)+np.maximum(a,z)*k; 
    m[:]=np.maximum(m,inner); ring=whole-inner
    lit=np.clip(-.5*u-.85*w,0,1); e=(r-.972)/.02; rub=.0085+.05*lit**2*np.exp(-(e+.1)**2*1.6)+.012*np.exp(-(e+.1)**2*2)      # satin rubber: near black, a soft line of light along its top
    for a in(b,M): a[:]=a*(1-ring[...,None])+rub[...,None]*np.array([1,1.,1.03])*ring[...,None]
    m[:]=m*(1-ring)
    sx,sy,sa,sb=o['star']; rs=np.hypot((xx-sx)/sa,(yy-sy)/sb); A,I=star(sx,sy,sa,sb); hole=sm(1.5,1.24,rs)
    for a in(b,M):      # the black photograph without its star
        out=(rs>1.3)&(rs<2.1)&(a@LW<.03); fill=np.stack([mean(np.where(out,a[...,i],0),out.astype(float),9) for i in range(3)],-1); a[:]=a*(1-hole[...,None])+fill*hole[...,None]
    for a in(d,dm): out=(rs>1.75)&(rs<3)&(a>.3); fill=mean(np.where(out,a,0),out.astype(float),12); h2=sm(1.95,1.6,rs); a[:]=a*(1-h2)+fill*h2; a*=1-np.clip(.55*N.shift(g(A,1.4),(1.6,.9),order=1)+.75*g(A,.8),0,.78)*(1-A)
    m[:]=np.maximum(m,sm(1.9,1.5,rs))*(1-A); col=I[...,None]*np.array([.975,.985,1.])
    for a in(b,M): a[:]=a*(1-A[...,None])+col*A[...,None]
def warp(src,dst):
    M=cv2.getPerspectiveTransform(np.float32(src),np.float32(dst)); return lambda a:cv2.warpPerspective(a.astype(np.float32),M,(W,H),flags=cv2.INTER_CUBIC).astype(float)

# ---------------------------------------------------------------- G 63
GV=dict(front=('black-on','matte-on','maps',1.0775090456008911),side=('side-on','side-matte','side-maps',1.0691637992858887),rear=('rear-on','rear-matte','rear-maps',1.0602368116378784),back=('back-on','back-matte','back-maps',1.021376609802246))
CUT=dict(front='a_black-on',side='a_side-on',rear='a_rear-on',back='a_back-on')
BADGE=dict(front=[(1195,525,1240,575)],side=[(1275,575,1350,650)],rear=[(735,500,805,535),(1465,530,1500,560)],back=[])
# body colour that the first masks left out: a light on the bonnet corner, one over the rear door, the roof as it is in every other view; on the side the lettering that read wrong
PAINT=dict(front=[[(1164,433),(1206,433),(1208,451),(1162,451)]],rear=[[(1120,202),(1164,202),(1164,234),(1120,234)],[(842,102),(900,110),(1000,127),(1100,153),(1200,175),(1300,206),(1326,215),(1380,238),(1396,246),(1300,221),(1200,195),(1100,173),(1000,150),(920,135),(896,129),(870,115)]],back=[[(824,318),(848,318),(848,350),(824,350)],[(1002,372),(1024,372),(1024,394),(1002,394)]],side=[[(1288,606),(1346,606),(1346,645),(1288,645)]])
# lettering that the photographs show garbled: off the panel, and off the small black plates on the side strip. No view carries it, so no two views differ
LETTERS=dict(front=[[(1206,546),(1237,546),(1237,576),(1204,576)]],rear=[[(1491,540),(1512,540),(1512,563),(1491,563)],[(737,511),(811,511),(811,535),(737,535)]])
PLATES=dict(front=[[(1218,514),(1239,514),(1239,529),(1218,529)]],side=[[(1293,586),(1333,586),(1333,598),(1293,598)]])
SHEEN=.0085      # matt black has one tone in every view
PRE=dict(front='',side='side-',rear='r-',back='back-')
def g63():
    out=D+'paint/'; os.makedirs(out,exist_ok=True); R={}
    for v,(x0,y0,x1,y1) in dict(front=(1210,508,1242,533),side=(1282,578,1342,604)).items():      # the small plate stays black in every trim, as from behind
        m=np.asarray(Image.open(D+PRE[v]+'trim-mask.png').convert('RGB')).copy(); m[y0:y1,x0:x1,0]=0; i=Image.fromarray(m); i.save(D+PRE[v]+'trim-mask.png',optimize=True); i.resize((1024,576),Image.LANCZOS).save(D+PRE[v]+'trim-mask-m.png',optimize=True)
    for v,(fb,fm,fp,dx) in GV.items():
        b=L(rgb(old('real/g63/'+fb+'.webp'))); M=L(rgb(old('real/g63/'+fm+'.webp'))); mp=rgb(old('real/g63/'+fp+'.webp'))/255; al=np.asarray(old('real/g63/bay/'+CUT[v]+'.webp').convert('RGBA').resize((W,H)))[...,3]/255.; R[v]=[b,M,mp[...,1].copy(),mp[...,0]**2*dx,al]
    for v,(b,M,m0,d,al) in R.items():
        lb=b@LW; bad=np.zeros((H,W)); 
        for x0,y0,x1,y1 in BADGE[v]: bad[y0:y1,x0:x1]=1
        bad=g(bad,2)
        # a reflection is light that lies on the paint, not a hole in it: where the photograph is bright, the paint under it is filled in
        part=np.asarray(old('real/g63/'+PRE[v]+'trim-mask.png').convert('RGB'))[...,:2].max(-1)>40; part|=cv2.morphologyEx((d<.13).astype(np.uint8),cv2.MORPH_OPEN,disk(4))>0; part=1-g(N.binary_dilation(part,iterations=3).astype(float),1); r=close(d,11); d=d+(np.maximum(r-d,0))*sm(.02,.10,lb)*(1-bad)*(m0>.5)*part; d=np.clip(d,0,1.05)
        if v=='side': k=poly([(125,776),(285,776),(285,830),(125,830)],3); d=d*(1-k)+g(close(d,6),1)*k      # dust on the rear bumper
        m=m0.copy()
        if v=='back':      # the plate stands in a black recess, as in the view beside it
            p=poly([(836,741),(1085,741),(1088,744),(1088,801),(1085,804),(836,804),(833,801),(833,744)],.7); glow=b*.5+.004; 
            for a in(b,M): a[:]=a*(1-p[...,None])+np.minimum(a,glow)*p[...,None]
            d*=1-p; m*=1-p
        for p in PLATES.get(v,[]):
            k=poly(p,.8)[...,None]
            for a in(b,M): a[:]=a*(1-k)+np.minimum(a,.010)*k
        for p in PAINT.get(v,[])+LETTERS.get(v,[]):
            off=v in('side','back') or p in LETTERS.get(v,[]); k=poly(p,1.2); far=(m>.9)&(k<.02)&(d>.3); w=far.astype(float)
            if off:      # the metal of the letters goes, the panel around it stays
                for a in(b,M): a[:]=a*(1-k[...,None])+np.stack([mean(a[...,i]*w,w,16) for i in range(3)],-1)*k[...,None]
            d=d*(1-k)+np.maximum(d*(not off),np.minimum(mean(d*w,w,22),.9))*k; m=np.maximum(m,k)
            near=g(k,1)[...,None]; M=M*(1-near)+np.minimum(M,np.stack([mean(a_*w,w,22) for a_ in np.moveaxis(M,-1,0)],-1)*1.3)*near
        m0=np.maximum(m0,m)
        dm=d.copy()
        if v in COVER: cover(v,b,M,m,d,dm)
        lit=sm(.03,.16,g(d,.6)); m=np.minimum(m,np.maximum(lit,bad*lit)); edge=al>.5
        if v=='side': m*=1-poly([(1742.5,586),(1746,588),(1750,600),(1752.5,622),(1750.5,640),(1746,655),(1742.5,656)],.6)      # the lamp, seen from the side
        star_=np.hypot((xx-COVER[v]['star'][0])/COVER[v]['star'][2],(yy-COVER[v]['star'][1])/COVER[v]['star'][3])<1.3 if v in COVER else np.zeros((H,W),bool)      # the body colour between the arms of the star is no crumb
        l,n=N.label(m>.05); z=N.sum(m>.05,l,range(1,n+1)); m=np.where(np.isin(l,[i+1 for i,q in enumerate(z) if q<1500])&~star_,0,m)      # crumbs of paint on lamps, mirrors and boards
        core=(m>.5)&edge; w=core.astype(float)
        if v=='rear':      # this view has no matte photograph of its own: its sheen is made from the shape the light shows, at the strength of the other views
            lo=mean(np.where(core,d,0),w,38); hp=np.clip(g(mean(np.where(core,d,0),w,2.2)/np.maximum(lo,.1)-1,1.5),-.5,.6); rf=mean(np.minimum(lb,.5)*w,w,10); rf/=np.percentile(rf[core],95)
            she=.55*(.014*(1+.5*hp)+.16*np.clip(hp,0,1)**1.3+.030*np.clip(g(rf,7),0,1.)**1.3+.030*sm(560,300,yy)); she=mean(np.where(core,she,0),w,2.5); M=M*(1-m[...,None])+(she[...,None]*np.array([.98,1.,1.03]))*m[...,None]
        q=np.where(core,M@LW,0); wide=mean(np.where(core,cv2.morphologyEx(np.where(core,q,mean(q,w,12)).astype(np.float32),cv2.MORPH_OPEN,disk(14)),0),w,9); q=np.where(core,np.minimum(q,wide*1.35+.003),0)      # small hard lights do not belong on matt paint
        q=mean(q,w,1.2)/np.median(q[core]); q=np.where(q>1,q**.72,q); M=M*(1-m[...,None])+(SHEEN*np.where(m>0,np.maximum(q,.2),0))[...,None]*np.array([.98,1.,1.03])*m[...,None]
        s=mean(np.where(core,M@LW,0),w,3.5); s=s/np.percentile(s[core],96.5); f=np.clip(s,0,1)**.55; f=np.clip((f-np.percentile(f[core],12))/(1-np.percentile(f[core],12)),0,1)
        f=even(f,core); f=f*(1-.42*sm(.2,.8,f)) if v=='rear' else f; d=level(d,m*edge); dm=level(dm,m*edge); f=np.where(m>.02,f,0); f=np.maximum(f,N.grey_dilation(f,5)*(m<.5)); med=[float(np.median(q[core])) for q in(d,f)]; print('g63',v,'light %.3f flop %.3f'%tuple(med)); write(out,v,b,m,d,dm,f,M)

# ---------------------------------------------------------------- Cullinan
# chrome that lies on the paint: strips, handles, badges. Inside these outlines what is darker than the paint around it on the white car is metal
CHROME=dict(front=[[(1112,611),(1278,578),(1278,602),(1112,636)],[(1193,466),(1246,466),(1246,488),(1193,488)],[(1106,538),(1120,538),(1120,574),(1106,574)]],nose=[],
 side=[[(697,598),(1164,610),(1164,630),(697,616)],[(832,462),(966,462),(966,486),(832,486)],[(1180,533),(1204,533),(1204,577),(1180,577)]],
 rear=[[(1026,614),(1232,594),(1232,610),(1026,632)],[(1092,466),(1164,466),(1164,488),(1092,488)],[(1236,526),(1252,526),(1252,564),(1236,564)],[(480,443),(644,443),(644,459),(480,459)],[(542,416),(564,416),(564,444),(542,444)]],
 back=[[(796,443.5),(905,441.5),(1029,445),(1029,452.5),(915,457.5),(796,455)]])
MIRROR=dict(front=[(1122,398,1192,462)],nose=[(780,400,826,452),(1198,402,1252,456)],side=[(1030,396,1086,458)],rear=[],back=[])
def cullinan():
    out=CU+'paint/'; os.makedirs(out,exist_ok=True); F=CU+'film/'
    for v in('front','nose','side','rear','back'):
        w,b,si=[L(rgb(Image.open(F+c+'-'+v+'.webp'))) for c in('white','black','silver')]; cut=np.asarray(Image.open(CU+'cut/'+v+'.webp').convert('RGBA'))[...,3]>40
        if v=='back':      # the plate is the white car's; the glass of the mirror shows a little light, so it reads as glass in every colour
            p=poly([(835,465.5),(989,465.5),(989,499),(835,499)],.8)[...,None]; b=b*(1-p)+w*p; si=si*(1-p)+w*p
            gl=poly([(1161,420),(1182,419),(1186,424),(1185,441),(1180,446),(1163,444),(1159,437)],1.2)[...,None]; sky=(.035+.10*sm(1160,1188,xx)*sm(446,420,yy))[...,None]*np.array([.94,1.,1.06])
            for a in(w,b,si): a[:]=np.maximum(a,sky*gl)
        d=np.maximum((w-b)@LW,0); bl=b@LW; m=sm(.02,.1,g(d,.5))*cut; l,n=N.label(m>.3); z=N.sum(m>.3,l,range(1,n+1)); m=np.where(np.isin(l,[i+1 for i,q in enumerate(z) if q<60]),0,m)      # crumbs
        wl=w@LW; rel=wl/np.maximum(close(g(wl,.6),13),.05); al=np.zeros((H,W))
        for q in CHROME[v]: k=poly(q,.8); al=np.maximum(al,k*np.clip(close(np.where(k>.3,sm(.84,.58,rel),0),3),0,1))
        al=np.clip(g(al,.5),0,1); m=m*(1-al); d=d*(1-al); b=b*(1-al[...,None])+w*al[...,None]
        d=d*np.where(m>0,1,0); b=b*(1-m[...,None])+(bl[...,None]*np.array([.985,1.,1.03]))*m[...,None]
        r=np.maximum(si@LW-.55*bl,0); core=(d>.12)&cut; q=mean(np.where(core,r,0),core.astype(float),2)/np.maximum(mean(np.where(core,d,0),core.astype(float),2),.05); lo,hi=np.percentile(q[core],[14,96]); f=np.clip((q-lo)/(hi-lo),0,1)**1.15; f=np.where(core,f,0); f=np.maximum(f,N.grey_dilation(f,5)*(~core))
        f=np.where(core,even(f,core,.14),f); d=level(d,m,.58)
        for x0,y0,x1,y1 in MIRROR[v]:      # the mirrors are small: they take the tone of the doors
            bx=np.zeros((H,W),bool); bx[y0:y1,x0:x1]=1; bx&=core; d=np.where(bx,np.clip(d*LEVEL*.93/np.median(d[bx]),0,1),d); f=np.where(bx,.24+.35*(f-np.median(f[bx])),f)
        print('cullinan',v,'light %.3f flop %.3f'%(np.median(d[core]),np.median(f[core]))); write(out,v,b,m,d,d,f)
if __name__=='__main__':
    a=sys.argv[1:] or ['g63','cullinan']; 'g63' in a and g63(); 'cullinan' in a and cullinan()
