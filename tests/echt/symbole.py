# Symbole aus den 3D-Modellen rendern (assets/icons/*.webp): erst tests/echt/aufbau.sh und Server 8790, dann python3 tests/echt/symbole.py
import sys, os, base64; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pw import S
SETUP="""() => { const d=window.__dttc, S=d.state; let st=document.getElementById('hidehud'); if(!st){ st=document.createElement('style'); st.id='hidehud'; st.textContent='#hud{visibility:hidden}'; document.head.appendChild(st);} S.minute=700; S.weather&&0; d.ctrl.setPos(4,d.grid.heightAt(4,4)+0.05,4); d.camera.yaw=0.6; d.camera.pitch=0.75; T.frame(10); }"""
from PIL import Image
def crop(f):
    i=Image.open(f).convert('RGBA'); b=i.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); print(f,b); i=i.crop(b); w=max(i.size)+16; q=Image.new('RGBA',(w,w)); q.paste(i,((w-i.width)//2,(w-i.height)//2)); q.save(f)
IC="""async ([id,tilt,diag,yaw,W,px]) => { const sc=BABYLON.EngineStore.LastCreatedScene, A=await import(new URL('src/render/models.js', location.href).href), L=0x20000000, r=A.buildTool(id,sc,'stud'), hack=id.startsWith('spitz'), Q=BABYLON.Quaternion, X=BABYLON.Axis;
 r.rotationQuaternion=Q.RotationAxis(X.Z,diag).multiply(Q.RotationAxis(X.X,tilt)).multiply(Q.RotationAxis(X.Y,Math.PI+yaw)); r.position.set(0,300,0); const ms=r.getChildMeshes(false), ya=hack?-0.05:-0.17, yb=hack?-0.6:(id==='schaufel'?-0.93:-0.775)+0.17+(id==='spaten'?0.19:0), f=hack?0.45:id==='spaten'?0.06:0.3, cutl=(ya-yb)*(1-f);
 for(const m of ms){ const p=m.getVerticesData('position'); for(let i=1;i<p.length;i+=3){ const y=p[i]; p[i]=y>ya?y:y<yb?y+cutl:ya+(y-ya)*f; } m.setVerticesData('position',p); m.refreshBoundingInfo(); } r.computeWorldMatrix(true); for(const m of ms){m.layerMask=L;m.alwaysSelectAsActiveMesh=true;m.computeWorldMatrix(true);}
 const eye=new BABYLON.Vector3(0,300,-1.5), T=[]; for(const m of ms){ const p=m.getVerticesData('position'), w=m.getWorldMatrix(); for(let i=0;i<p.length;i+=9) T.push(BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(p[i],p[i+1],p[i+2]),w)); }
 // Kamera: Abstand vor dem vordersten Punkt, Bildausschnitt genau um das Werkzeug
 let zn=1e9; for(const p of T) zn=Math.min(zn,p.z); let c0=[0,0]; const D=0.75, cz=zn-D; let x0=9,x1=-9,y0=9,y1=-9; const cx0=T.reduce((a,p)=>a+(p.z<zn+0.25?p.x:0),0)/Math.max(1,T.filter(p=>p.z<zn+0.25).length), cy0=T.reduce((a,p)=>a+(p.z<zn+0.25?p.y:0),0)/Math.max(1,T.filter(p=>p.z<zn+0.25).length);
 for(const p of T){ const a=(p.x-cx0)/(p.z-cz), b=(p.y-cy0)/(p.z-cz); x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b);} const h=Math.max(x1-x0,y1-y0)/2*1.05, mx=(x0+x1)/2, my=(y0+y1)/2;
 const c=new BABYLON.FreeCamera('stud',new BABYLON.Vector3(cx0,cy0,cz),sc); c.setTarget(new BABYLON.Vector3(cx0,cy0,cz+1)); c.layerMask=L; c.minZ=0.05; c.fov=2*Math.atan(Math.max(Math.abs(x0),Math.abs(x1),Math.abs(y0),Math.abs(y1))*1.04);
 const l1=new BABYLON.DirectionalLight('sl',new BABYLON.Vector3(0.45,-0.6,0.75),sc); l1.intensity=3.4; l1.includedOnlyMeshes=ms; const l2=new BABYLON.HemisphericLight('sh',new BABYLON.Vector3(-0.3,1,-0.6),sc); l2.intensity=1.5; l2.includedOnlyMeshes=ms;
 const mm=[...new Set(ms.map(m=>m.material))], keep=mm.map(m=>[m.metallic,m.environmentIntensity,m.directIntensity]); for(const m of mm){ m.metallic=m.metallic>0.1?0.3:m.metallic; m.environmentIntensity=1.2; m.directIntensity=1.2; } const fog=sc.fogMode; sc.fogMode=0; const rt=new BABYLON.RenderTargetTexture('i',{width:W,height:W},sc,false,true,1); rt.samples=4; rt.activeCamera=c; rt.renderList=ms; rt.clearColor=new BABYLON.Color4(0,0,0,0); rt.ignoreCameraViewport=true; for(let q=0;q<40;q++){ rt.render(); if(q>4&&ms.every(m=>m.isReady(true)))break; await new Promise(z=>setTimeout(z,150)); } rt.render(); const d=await rt.readPixels(), cv=document.createElement('canvas'); cv.width=cv.height=W; const g=cv.getContext('2d'), im=g.createImageData(W,W); for(let y=0;y<W;y++)for(let x=0;x<W*4;x++){const v=Math.max(0,d[y*W*4+x]); im.data[(W-1-y)*W*4+x]=x%4===3?Math.min(1,v)*255:Math.pow(Math.min(1,1.9*v/(1+0.6*v)),1/2.2)*255;} g.putImageData(im,0,0); mm.forEach((m,k)=>{[m.metallic,m.environmentIntensity,m.directIntensity]=keep[k];}); rt.dispose();c.dispose();l1.dispose();l2.dispose();r.dispose();sc.fogMode=fog; return [cv.toDataURL('image/png')]; }"""
with S() as s:
    s.new(); s.js(SETUP); s.pg.set_default_timeout(60000)
    for id in(sys.argv[1:] or ['schaufel','spaten','spitzhacke','spitzhacke_plus']):
        for n,a in enumerate([(0.15,2.1,1.25) if id.startswith('spitz') else (0.1,2.2,0.2)]):
            u=s.js(IC,[id,a[0],a[1],a[2],1600]); open(f'/tmp/bilder/i_{id}_{n}.png','wb').write(base64.b64decode(u[0].split(',')[1]))
            f=f'/tmp/bilder/i_{id}_{n}.png'; crop(f)
            from PIL import ImageEnhance
            i=Image.open(f); al=i.getchannel('A'); q=ImageEnhance.Contrast(ImageEnhance.Brightness(i.convert('RGB')).enhance(1.42)).enhance(1.12).convert('RGBA'); q.putalpha(al); q.resize((192,192),Image.LANCZOS).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/icons', id + '.webp'),quality=90) 
    
