# Malt den Stoff des Montagehandschuhs (Rücken links, Innenseite rechts) und des Hemdärmels: Farbe und Relief
import numpy as np, cv2
S=2; W,H=1024*S,512*S; rng=np.random.default_rng(3)
def px(x,z,side): return (int(((x+.1)/.2*.5+side*.5)*W),int((1-(z+.11)/.29)*H))
def noise(sc,o=4):
    a=np.zeros((H,W),np.float32); f=1
    for i in range(o): 
        n=rng.random((max(2,int(H/sc*2**i)),max(2,int(W/sc*2**i)))).astype(np.float32); a+=cv2.resize(n,(W,H),interpolation=cv2.INTER_CUBIC)*f; f*=.55
    a-=a.min(); return a/a.max()
def col(h): return np.array([int(h[i:i+2],16) for i in (5,3,1)],np.float32)
FX=[-.037,-.0115,.0155,.0395]; KZ=[.058,.060,.055,.043]; TZ=[.143,.155,.148,.121]; J2=[.092,.094,.089,.075]
def poly(im,pts,side,c): cv2.fillPoly(im,[np.array([px(x,z,side) for x,z in pts],np.int32)],c,cv2.LINE_AA)
def line(im,pts,side,c,t): cv2.polylines(im,[np.array([px(x,z,side) for x,z in pts],np.int32)],False,c,t,cv2.LINE_AA)
def stitch(im,hg,pts,side,c,gap=.0035):
    line(hg,pts,side,.25,5); P=np.array(pts,float); seg=np.linalg.norm(np.diff(P,axis=0),axis=1); L=np.concatenate([[0],np.cumsum(seg)])
    for off in (-.0022,.0022):
        for d in np.arange(0,L[-1]-gap*.6,gap):
            a=[np.interp(q,L,P[:,k]) for q in (d,) for k in (0,1)]; b=[np.interp(d+gap*.6,L,P[:,k]) for k in (0,1)]; t=np.array(b)-a; t/=np.linalg.norm(t)+1e-9; n=np.array([-t[1],t[0]])*off
            cv2.line(im,px(*(a+n),side),px(*(b+n),side),c,3,cv2.LINE_AA); cv2.line(hg,px(*(a+n),side),px(*(b+n),side),.95,3,cv2.LINE_AA)
OUT='../../assets/hands/'
def save(n,im,h,ns,w=1024,hh=512):
    h=cv2.GaussianBlur(h,(0,0),1.2); gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)*ns; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)*ns; N=np.dstack([np.ones_like(h),gy,-gx]); N/=np.linalg.norm(N,axis=2,keepdims=True)
    cv2.imwrite(f'{OUT}{n}.jpg',cv2.resize(np.clip(im,0,255).astype(np.uint8),(w,hh),interpolation=cv2.INTER_AREA),[1,92]); cv2.imwrite(f'{OUT}{n}_n.jpg',cv2.resize(((N*.5+.5)*255).astype(np.uint8),(w,hh),interpolation=cv2.INTER_AREA),[1,94])
def grime(im,a,c='#2b2118'):
    m=np.clip((noise(260)-.45)*2.2,0,1)[...,None]*a; return im*(1-m)+col(c)*m
hw=W//2
hw=W//2
# B  Montagehandschuh
y,x=np.mgrid[0:H,0:W]; mesh=(np.sin(x*2*np.pi/14)*np.sin(y*2*np.pi/14)*.5+.5).astype(np.float32); b=noise(300)
im=(col('#3c4249')*(.75+.25*mesh+.25*b)[...,None]).astype(np.float32); lea=noise(22,4); im[:,hw:]=(col('#26282b')*(.8+.35*lea)[...,None])[:,hw:]; h=(.4+.25*mesh).astype(np.float32); h[:,hw:]=(.4+.3*lea)[:,hw:]
OR=tuple(float(v) for v in col('#cc6a14')); DO=tuple(float(v) for v in col('#1c1e21'))
def pad(x,z,w,l,c=OR):
    for k,(cc,hh,e) in enumerate([(DO,.2,.0016),(c,1.,0)]):
        pts=[(x-w-e,z-l*.6),(x-w*.6-e,z-l-e),(x+w*.6+e,z-l-e),(x+w+e,z-l*.6),(x+w+e,z+l*.6),(x+w*.6+e,z+l+e),(x-w*.6-e,z+l+e),(x-w-e,z+l*.6)]; poly(im,pts,0,cc); poly(h,pts,0,hh)
    for q in (-.35,.35): line(im,[(x-w*.7,z+l*q),(x+w*.7,z+l*q)],0,DO,5); line(h,[(x-w*.7,z+l*q),(x+w*.7,z+l*q)],0,.4,5)
for i in range(4): pad(FX[i],KZ[i]-.004,.0105,.012); pad(FX[i],J2[i]-.012+.002,.0075,.0085); pad(FX[i],(J2[i]+TZ[i])/2,.007,.009,tuple(float(v) for v in col('#585f66')))
poly(im,[(-.03,.03),(.036,.022),(.026,-.02),(-.018,-.02)],0,tuple(float(v) for v in col('#585f66'))); poly(h,[(-.03,.03),(.036,.022),(.026,-.02),(-.018,-.02)],0,.75); line(im,[(-.022,.012),(.028,.008)],0,OR,14)
for c in [(.02,-.005,.022),(-.02,.03,.016),(.03,.03,.014)]:
    cv2.circle(im,px(c[0],c[1],1),int(c[2]/.2*hw),tuple(float(v) for v in col('#4a4f55')),-1,cv2.LINE_AA); cv2.circle(h,px(c[0],c[1],1),int(c[2]/.2*hw),.8,-1,cv2.LINE_AA)
save('handschuh',grime(im,.3,'#6b5a45'),h,1.8)
# Ärmel: Köper, Falten quer zum Arm, Naht
b=noise(260); y,x=np.mgrid[0:H,0:W]; tw=(np.sin((x+y)*2*np.pi/16)*.5+.5).astype(np.float32)
f=np.zeros((H,W),np.float32)
for i in range(26):
    cy=rng.random()*H; cx=rng.random()*W; l=(.12+.25*rng.random())*W; t=(9+16*rng.random())*S; sl=(rng.random()-.5)*.5
    for o in (-W,0,W): f+=np.exp(-((y-cy-(x-cx-o)*sl)/t)**2-((x-cx-o)/l)**2).astype(np.float32)*(.6+.6*rng.random())
f/=f.max(); im=col('#7b2f2a')*(.72+.12*tw+.22*b+.22*f)[...,None]; im=im.astype(np.float32).copy(); h=(.12*tw+.9*f).astype(np.float32)
for o in (-10,10): cv2.line(im,(W//2+o,0),(W//2+o,H),(60,60,150),3); 
cv2.line(h,(W//2,0),(W//2,H),0.,6)
save('aermel',grime(im,.35),h,2.2,512,256)
