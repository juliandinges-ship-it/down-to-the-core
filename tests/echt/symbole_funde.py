# Symbole der Funde und der Blechdose aus den 3D-Modellen (assets/icons/fund_*.webp, eimer_start.webp): erst tests/echt/aufbau.sh und Server 8790
import sys, os, base64, io; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pw import S
from PIL import Image, ImageEnhance
SET = """() => { const d=window.__dttc; d.state.minute=700; d.ctrl.setPos(4,d.grid.heightAt(4,4)+0.05,4); T.frame(10); }"""
IC = """async ([id,W]) => { const sc=BABYLON.EngineStore.LastCreatedScene, V=BABYLON.Vector3, L=0x20000000, imp=(p)=>import(new URL(p, location.href).href);
 const r=id==='eimer_start'?(await imp('src/render/models.js')).buildCarry(sc,id).root:(await imp('src/render/fundmodelle.js')).buildFund(id,sc,false); r.position.set(0,300,0);
 const coin=['cent','mess','euro','silber'].includes(id); r.rotation.set(0,id==='hufeisen'||coin?0:-0.75,0); r.computeWorldMatrix(true);
 const ms=r.getChildMeshes(false).filter(m=>m.isVisible&&m.getTotalVertices()>0); for(const m of ms){m.layerMask=L;m.alwaysSelectAsActiveMesh=true;m.computeWorldMatrix(true);}
 const pts=[]; for(const m of ms){const p=m.getVerticesData('position'),w=m.getWorldMatrix();for(let i=0;i<p.length;i+=9)pts.push(V.TransformCoordinates(new V(p[i],p[i+1],p[i+2]),w));}
 let a=new V(1e9,1e9,1e9),b=a.scale(-1); for(const p of pts){a=V.Minimize(a,p);b=V.Maximize(b,p);} const c0=a.add(b).scale(0.5),R=b.subtract(a).length()/2,D=(id==='eimer_start'?new V(0.1,0.45,-1):coin?new V(0.05,1,-0.3):new V(0,1,-0.45)).normalize(),pos=c0.add(D.scale(R*5));
 const c=new BABYLON.FreeCamera('stud',pos,sc); c.setTarget(c0); c.layerMask=L; const f=D.scale(-1),rt0=V.Cross(V.Up(),f).normalize(),up=V.Cross(f,rt0); let k=0; for(const p of pts){const q=p.subtract(pos),z=V.Dot(q,f);k=Math.max(k,Math.abs(V.Dot(q,rt0)/z),Math.abs(V.Dot(q,up)/z));} c.fov=2*Math.atan(k*1.05); c.minZ=R*0.5; c.maxZ=R*12; c.freezeProjectionMatrix(BABYLON.Matrix.PerspectiveFovLH(c.fov,1,R*0.5,R*12));
 const l1=new BABYLON.DirectionalLight('sl',new V(0.5,-0.9,0.5),sc); l1.intensity=3.6; l1.includedOnlyMeshes=ms; const l2=new BABYLON.HemisphericLight('sh',new V(-0.3,1,-0.6),sc); l2.intensity=1.6; l2.includedOnlyMeshes=ms; const fog=sc.fogMode; sc.fogMode=0; const mm=[...new Set(ms.map(m=>m.material))],keep=mm.map(m=>[m.metallic,m.environmentIntensity,m.directIntensity]); for(const m of mm){m.metallic=Math.min(0.25,m.metallic||0);m.environmentIntensity=1.2;m.directIntensity=1.2;}
 const rt=new BABYLON.RenderTargetTexture('i',{width:W,height:W},sc,false,true,1); rt.samples=4; rt.activeCamera=c; rt.renderList=ms; rt.clearColor=new BABYLON.Color4(0,0,0,0); rt.ignoreCameraViewport=true; for(let q=0;q<40;q++){rt.render();if(q>4&&ms.every(m=>m.isReady(true)))break;await new Promise(z=>setTimeout(z,120));} rt.render();
 const d=await rt.readPixels(),cv=document.createElement('canvas'); cv.width=cv.height=W; const g=cv.getContext('2d'),im=g.createImageData(W,W); for(let y=0;y<W;y++)for(let x=0;x<W*4;x++){const v=Math.max(0,d[y*W*4+x]);im.data[(W-1-y)*W*4+x]=x%4===3?Math.min(1,v)*255:Math.pow(Math.min(1,1.9*v/(1+0.6*v)),1/2.2)*255;} g.putImageData(im,0,0);
 mm.forEach((m,i)=>{[m.metallic,m.environmentIntensity,m.directIntensity]=keep[i];}); sc.fogMode=fog; rt.dispose();c.dispose();l1.dispose();l2.dispose();r.dispose(); return cv.toDataURL('image/png'); }"""
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/icons/')
with S() as s:
    s.new(); s.js(SET); s.pg.set_default_timeout(90000)
    for id in (sys.argv[1:] or 'eimer_start cent mess euro silber flasche flascheG dose hammer schraubenschluessel axt schluessel hufeisen'.split()):
        i = Image.open(io.BytesIO(base64.b64decode(s.js(IC, [id, 800]).split(',')[1]))).convert('RGBA'); i = i.crop(i.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
        w = max(i.size) + 24; q = Image.new('RGBA', (w, w)); q.paste(i, ((w - i.width) // 2, (w - i.height) // 2)); al = q.getchannel('A'); p = ImageEnhance.Contrast(ImageEnhance.Brightness(q.convert('RGB')).enhance(1.3)).enhance(1.1).convert('RGBA'); p.putalpha(al)
        p.resize((128, 128), Image.LANCZOS).save(OUT + (id if id == 'eimer_start' else 'fund_' + id) + '.webp', quality=86); print(id)
