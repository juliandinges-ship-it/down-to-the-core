import json, numpy as np
R='../../assets/character/'
g=json.load(open(R+'worker.gltf')); B=open(R+'worker.bin','rb').read()
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; n=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0) or n*np.dtype(t).itemsize
    r=np.stack([np.frombuffer(B,t,n,o+k*st) for k in range(a['count'])]); 
    if a.get('normalized'): r=r/np.iinfo(t).max
    return r
def quat(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def local(n):
    M=np.eye(4)
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    M[:3,:3]=quat(n.get('rotation',[0,0,0,1]))@np.diag(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0]); return M
par={c:i for i,n in enumerate(g['nodes']) for c in n.get('children',[])}
name={n.get('name'):i for i,n in enumerate(g['nodes'])}
sk=g['skins'][0]; J=sk['joints']; IB=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
bind={j:np.linalg.inv(IB[k]) for k,j in enumerate(J)}
p=[m for m in g['meshes'] if m['name'].startswith('Sphere')][0]['primitives'][0]; A=p['attributes']
P=acc(A['POSITION']).astype(float); N=acc(A['NORMAL']).astype(float); UV=acc(A['TEXCOORD_0']).astype(float); JI=acc(A['JOINTS_0']).astype(int); W=acc(A['WEIGHTS_0']).astype(float); I=acc(p['indices']).reshape(-1,3).astype(int)
