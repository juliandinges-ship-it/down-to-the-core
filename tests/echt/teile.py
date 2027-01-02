# 0.5.350: Bilder der Bauteile fürs Tablet, aus den echten 3D-Modellen gerendert -> assets/teile/<id>.webp (300 x 300, durchsichtig)
# 0.5.370: Die Bilder kommen heute heller heraus als die vom Dezember; die Kiespresse ist deshalb mit 0.34 belichtet, damit sie zu den anderen passt.
# Aufruf: sh tests/echt/aufbau.sh, Server auf /tmp/site (Port 8790), dann python3 tests/echt/teile.py [id ...]
import sys,os,base64,io; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pw import S, fab
from PIL import Image,ImageEnhance
SET="""() => { const d=window.__dttc,S=d.state; const st=document.createElement('style'); st.textContent='#hud{visibility:hidden}'; document.head.appendChild(st); S.minute=700; d.ctrl.setPos(4,d.grid.heightAt(4,4)+0.05,4); T.frame(10); }"""
IC="""async ([id,W,E]) => { const sc=BABYLON.EngineStore.LastCreatedScene, A=await import(new URL('src/render/models.js', location.href).href), V=BABYLON.Vector3, L=0x20000000;
 let r; const own=/^srad/.test(id);
 if(id==='gleis'){ const G=await import(new URL('src/render/bahn.js', location.href).href); r=new BABYLON.TransformNode('x',sc); for(const m of G.buildTrackMeshes(sc,[{t:'gleis',x:0,y:0,z:-1.5,yaw:0,h:0,len:3}],null,'bild')) m.parent=r; r.position.set(0,300,0); }
 else if(own){ const g=window.__dttc, k=F.place(id,0,0,{yaw:0}); T.frame(20); const o=g.builder.objs.find(q=>q.p&&q.p.t===id); r=o.node.getChildren().find(n=>n.getChildMeshes().length>3)||o.node; }
 else { r=A.buildPlaceable(sc,id,{h:id==='becherwerk'?5:0,len:id==='becherwerk'?5:id==='band'?3:2,n:1}); r.position.set(0,300,0); if(id==='kiespresse') (await import(new URL('src/render/maschinen.js', location.href).href)).makeMover(sc,id).root.parent=r; /* (the ram is a moving part) */ }
 r.computeWorldMatrix(true); const ms=r.getChildMeshes(false).filter(m=>m.isVisible&&m.isEnabled()&&m.getTotalVertices()>0); for(const m of ms){m.layerMask=L;m.alwaysSelectAsActiveMesh=true;m.computeWorldMatrix(true);}
 const pts=[]; for(const m of ms){ const p=m.getVerticesData('position'); if(!p)continue; const w=m.getWorldMatrix(), st=Math.max(3,Math.floor(p.length/3/400)*3); for(let i=0;i<p.length;i+=st) pts.push(V.TransformCoordinates(new V(p[i],p[i+1],p[i+2]),w)); }
 let a=new V(1e9,1e9,1e9),b=new V(-1e9,-1e9,-1e9); for(const p of pts){a=V.Minimize(a,p);b=V.Maximize(b,p);} const c0=a.add(b).scale(0.5), R=b.subtract(a).length()/2, dir=new V(0.75,-0.5,-0.95).normalize().scale(-1); dir.y=-Math.abs(dir.y);
 const eye=c0.subtract(new V(-0.72,-0.5,0.9).normalize().scale(1).multiplyByFloats(1,1,1)); const D=new V(-0.7,0.5,-0.9).normalize(); const pos=c0.add(D.scale(R*4.2));
 const c=new BABYLON.FreeCamera('stud',pos,sc); c.setTarget(c0); c.layerMask=L; c.minZ=0.05; c.maxZ=R*12+50; const f=D.scale(-1), rt0=V.Cross(V.Up(),f).normalize(), up=V.Cross(f,rt0); let k=0; for(const p of pts){const q=p.subtract(pos),z=V.Dot(q,f); k=Math.max(k,Math.abs(V.Dot(q,rt0)/z),Math.abs(V.Dot(q,up)/z));} c.fov=2*Math.atan(k*1.04); c.freezeProjectionMatrix(BABYLON.Matrix.PerspectiveFovLH(c.fov,1,0.05,R*12+50));
 const l1=new BABYLON.DirectionalLight('sl',new V(0.75,-0.8,0.55),sc); l1.intensity=3.6; l1.includedOnlyMeshes=ms; const l2=new BABYLON.HemisphericLight('sh',new V(-0.3,1,-0.6),sc); l2.intensity=1.5; l2.includedOnlyMeshes=ms;
 const mm=[...new Set(ms.map(m=>m.material).filter(Boolean))], keep=mm.map(m=>[m.metallic,m.environmentIntensity,m.directIntensity]); for(const m of mm){ if(m.metallic>0.1)m.metallic=0.3; m.environmentIntensity=1.2; m.directIntensity=1.2; } const fog=sc.fogMode; sc.fogMode=0;
 const rt=new BABYLON.RenderTargetTexture('i',{width:W,height:W},sc,false,true,1); rt.samples=4; rt.activeCamera=c; rt.renderList=ms; rt.clearColor=new BABYLON.Color4(0,0,0,0); rt.ignoreCameraViewport=true;
 for(let q=0;q<40;q++){ rt.render(); if(q>4&&ms.every(m=>m.isReady(true)))break; await new Promise(z=>setTimeout(z,120)); } rt.render(); const d=await rt.readPixels(), cv=document.createElement('canvas'); cv.width=cv.height=W; const g=cv.getContext('2d'), im=g.createImageData(W,W);
 for(let y=0;y<W;y++)for(let x=0;x<W*4;x++){const v=Math.max(0,d[y*W*4+x]); im.data[(W-1-y)*W*4+x]=x%4===3?Math.min(1,v)*255:Math.pow(Math.min(1,1.9*v*E/(1+0.6*v*E)),1/2.2)*255;} g.putImageData(im,0,0);
 mm.forEach((m,k)=>{[m.metallic,m.environmentIntensity,m.directIntensity]=keep[k];}); rt.dispose();c.dispose();l1.dispose();l2.dispose();if(!own)r.dispose();else F.clear();sc.fogMode=fog; return [cv.toDataURL('image/png'),ms.length]; }"""
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/teile/'); os.makedirs(OUT,exist_ok=True)
ids="band steilband becherwerk trichter teiler zusammen raeumer lager sieb kiespresse brecher sortierer2 sortierer3 ofen1 ofen2 ofen3 leiter eimerzug elektrokran aufzug gleis lore lok lore_gross generator verteiler strommast windrad solar akku bleispeicher geothermie bagger srad_a srad_b tbm baustrahler grubenlampe pumpe luefter".split()
with S() as s:
    s.new(); fab(s); s.js(SET); s.pg.set_default_timeout(90000)
    for id in (sys.argv[1:] or ids):
        try:
            u=s.js(IC,[id,900,0.2 if id.startswith('srad') else 0.34 if id=='kiespresse' else 1]); i=Image.open(io.BytesIO(base64.b64decode(u[0].split(',')[1]))).convert('RGBA'); b=i.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); print(id,u[1],b)
            i=i.crop(b); w=max(i.size)+20; q=Image.new('RGBA',(w,w)); q.paste(i,((w-i.width)//2,(w-i.height)//2)); al=q.getchannel('A'); p=ImageEnhance.Contrast(ImageEnhance.Brightness(q.convert('RGB')).enhance(1.3)).enhance(1.08).convert('RGBA'); p.putalpha(al); p.resize((300,300),Image.LANCZOS).save(OUT+id+'.webp',quality=82)
        except Exception as e: print('FEHLER',id,str(e)[:160])
