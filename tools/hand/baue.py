# Formt aus der Hand der Spielfigur (Quaternius, CC0) den Handschuh der Ich-Ansicht: zwei Haltungen, eine Datei assets/hands/hand.bin
# Aufruf: cd tools/hand && python3 baue.py && python3 stoff.py (braucht numpy, opencv)
ROOT='../../'
from lade import *
import cv2, sys
T=np.array([[0,0,-1],[0,1,0],[-1,0,0]],float); O=np.array([-0.765,1.4500,-0.062])
to=lambda p:(p-O)@T.T
jn=[g['nodes'][j]['name'] for j in J]; k_=lambda n:jn.index(n)
FN=['index','middle','ring','pinky']
hand=[i for i,n in enumerate(jn) if n.endswith('_r') and any(s in n for s in ['hand','index','middle','ring','pinky','thumb'])]
X=to(P); Nn=N@T.T; w=np.where(np.isin(JI,hand),W,0).sum(1)
keep=((w>.3)&(X[:,2]>-.082))|((np.abs(X[:,0])<.07)&(X[:,2]>-.082)&(X[:,2]<0)&(np.abs(X[:,1])<.07)&(np.isin(JI[:,0],[k_('lowerarm_r'),k_('hand_r')])))
tri=I[keep[I].all(1)]; used=np.unique(tri); mp=-np.ones(len(P),int); mp[used]=np.arange(len(used)); tri=mp[tri]
V=X[used]; JI=JI[used]; W=W[used]
# gleiche Punkte verschweißen (UV-Nähte)
key=np.round(V*20000).astype(int); _,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); V=V[fi]; JI=JI[fi]; W=W[fi]; tri=inv[tri]; tri=tri[(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2])]
def normals(V,tri):
    n=np.cross(V[tri[:,1]]-V[tri[:,0]],V[tri[:,2]]-V[tri[:,0]]); r=np.zeros_like(V)
    for i in range(3): np.add.at(r,tri[:,i],n)
    return r/np.maximum(1e-12,np.linalg.norm(r,axis=1))[:,None]
if (normals(V,tri)*Nn[used][fi]).sum()<0: tri=tri[:,::-1]
def nb(tri,n):
    e=np.concatenate([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]); return np.unique(np.concatenate([e,e[:,::-1]]),axis=0)
def smooth(V,tri,k,a):
    E=nb(tri,len(V)); c=np.bincount(E[:,0],minlength=len(V))[:,None]
    for _ in range(k):
        for f in (a,-a*1.04): # Taubin: glättet ohne zu schrumpfen
            s=np.zeros_like(V); np.add.at(s,E[:,0],V[E[:,1]]); V=V+f*(s/np.maximum(c,1)-V)
    return V
def subdiv(tri,arrs):
    e=np.sort(np.concatenate([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]),1); u,ix=np.unique(e,axis=0,return_inverse=True); ix=ix.ravel(); n=len(arrs[0]); m=len(tri); a,b,c=n+ix[:m],n+ix[m:2*m],n+ix[2*m:]
    out=[np.concatenate([q,(q[u[:,0]]+q[u[:,1]])/2]) for q in arrs]
    t=np.concatenate([np.stack(x,1) for x in [(tri[:,0],a,c),(a,tri[:,1],b),(c,b,tri[:,2]),(a,b,c)]]); return t,out
jp=np.array([to(bind[j][:3,3]) for j in J])
def rotx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def roty(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def align(a,b):
    a=a/np.linalg.norm(a); b=np.array(b,float); b/=np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
full=np.zeros((len(V),len(J))); np.add.at(full,(np.repeat(np.arange(len(V)),4),JI.ravel()),W.ravel()); full/=full.sum(1,keepdims=True)
def pose(V,full,ang,thumb,spread):
    M={i:(np.eye(3),np.zeros(3)) for i in range(len(J))}
    for f,n in enumerate(FN):
        R=np.eye(3); 
        base=None
        for s in range(3):
            i=k_(f'{n}_0{s+1}_r'); a=np.radians(ang[f][s]); p=jp[i]; pp=p if s==0 else R@p+t
            L=roty(np.radians(spread[f]))@rotx(a) if s==0 else rotx(a)
            R=(R@L) if s else L; t=pp-R@p; M[i]=(R,t)
        M[k_(f'{n}_04_leaf_r')]=(R,t)
    R=np.eye(3); t=np.zeros(3); c=[k_(f'thumb_0{s}_r') for s in (1,2,3)]+[k_('thumb_04_leaf_r')]
    for s in range(3):
        d=jp[c[s+1]]-jp[c[s]]; pp=R@jp[c[s]]+t; R=align(R@d,thumb[s])@R; t=pp-R@jp[c[s]]; M[c[s]]=(R,t)
    M[c[3]]=(R,t)
    out=np.zeros_like(V)
    for i in range(len(J)):
        wi=full[:,i]
        if wi.max()>0: out+=wi[:,None]*(V@M[i][0].T+M[i][1])
    return out
POSES={
 'griff':dict(ang=[[46,60,42],[50,62,42],[52,62,44],[54,60,47]],thumb=[(-.25,-.62,.72),(.25,-.62,.72),(.75,-.35,.5)],spread=[0,0,0,0]),
 'locker':dict(ang=[[10,20,10],[16,26,14],[23,31,17],[30,36,20]],thumb=[(-.72,-.42,.55),(-.55,-.3,.78),(-.38,-.18,.9)],spread=[-5,0,3,8]),
}
V=smooth(V,tri,2,.5); tri,(V,full)=subdiv(tri,[V,full]); V=smooth(V,tri,4,.5)
rest=V.copy(); rn=normals(rest,tri)
out={}
for name,q in POSES.items():
    Q=pose(V,full,**q); Q=smooth(Q,tri,3,.5); n=normals(Q,tri); out[name]=(Q,n)
# Vorder- und Rückseite als getrennte Texturhälften
fn=rn[tri].mean(1); palm=fn[:,1]<-.12
ids={}; idx=[]; src=[]; side=[]
for t,pf in zip(tri,palm):
    for v in t:
        kk=(v,bool(pf))
        if kk not in ids: ids[kk]=len(src); src.append(v); side.append(pf)
        idx.append(ids[kk])
src=np.array(src); side=np.array(side); r=rest[src]
uv=np.stack([np.clip((r[:,0]+.1)/.2,0.002,.998)*.5+side*.5,(r[:,2]+.11)/.29],1)
nv=len(src); q16=lambda a,s:np.clip(np.round(a/s*32767),-32767,32767).astype('<i2').tobytes()
bin_=np.array([0x4448,nv,len(idx)],'<u4').tobytes()
for name in ('griff','locker'): Q,n=out[name]; bin_+=q16(Q[src],.25)+q16(n[src],1.)
bin_+=np.round(uv*65535).astype('<u2').tobytes()+np.array(idx,'<u2').tobytes()
open(ROOT+'assets/hands/hand.bin','wb').write(bin_); print('Punkte',nv,'Dreiecke',len(tri),'Bytes',len(bin_))
