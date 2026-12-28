#!/usr/bin/env python3
"""The photographs behind the pages of act three: what stands before the lens for each mission, as the list that tools/areareal.chrome.mjs takes.
   /home/claude/run/shot.sh 290 env VW=1600 VH=800 AREA=desert node tools/areareal.chrome.mjs shots/pics.jpg "$(python3 tools/desertpics.py [landfall,caravan,...])" 2
   Then /tmp/area-<n>-<name>.jpg is the picture:   python3 tools/desertpics.py save <that .jpg> <the mission's id>      writes art/pic2-<id>.webp (1600 x 800) and art/pic-<id>.webp (1040 x 520); both stand in ART (src/shell.js).
   (`act` is saved as act-desert. Old Patience's is "bow" of   ONLY=30 node tools/sandsreal.chrome.mjs 1600 800)"""
import json, sys
if len(sys.argv) > 3 and sys.argv[1] == 'save':
    from PIL import Image
    im = Image.open(sys.argv[2]).convert('RGB'); im.save(f'art/pic2-{sys.argv[3]}.webp', quality=76, method=6); im.resize((1040, 520), Image.LANCZOS).save(f'art/pic-{sys.argv[3]}.webp', quality=74, method=6); sys.exit()
# (a camera of its own beside his aircraft: metres behind it, to its side, up; the way it looks, degrees off his heading; how wide)
HOOK="const F=window.__flight; if(!F.rig.__own){const up=F.rig.update; F.rig.__own=1; F.rig.update=function(...a){const r=up.apply(this,a), C=window.__cam; if(C){const M=F.camera,p=F.flight.pos,h=F.flight.heading,V=M.position.constructor; const fw=[-Math.sin(h),-Math.cos(h)], rt=[Math.cos(h),-Math.sin(h)]; M.position.set(p.x-fw[0]*C.back+rt[0]*C.side,p.y+C.up,p.z-fw[1]*C.back+rt[1]*C.side); const y=h+(C.yaw||0)*Math.PI/180, q=(C.pitch||0)*Math.PI/180; M.up.set(0,1,0); M.fov=C.fov||50; M.updateProjectionMatrix(); M.lookAt(M.position.x-Math.sin(y)*Math.cos(q)*100,M.position.y+Math.sin(q)*100,M.position.z-Math.cos(y)*Math.cos(q)*100); M.updateMatrixWorld();} return r;};} "
def P(name,sky,at,cam,js="",**k):
    return dict(name=name,sky=sky,at=at,cam="chase",o=k.pop("o",{}),js=HOOK+"window.__cam="+json.dumps(cam)+";"+js,frames=16,t=k.pop('t',20),**k)
wall="const D=G.scenery.dust; D.wall({x:32768-5200,z:32768-13400,dx:0.98,dz:-0.2,half:1500,long:5200,high:1300}); D.since=-99; D.was.set(0,0,0);"
off="G.scenery.dust.off(); G.scenery.dust.share=0; "
conv="const K=G.areas.up.kit; { const q=K.list.find(q=>/lorr/.test(q.o.name)); q.x=12800; q.z=-10100; } if(!window.__conv){window.__conv=1; K.each(()=>{const A=[11900,-10440],B=[14000,-9700],l=Math.hypot(B[0]-A[0],B[1]-A[1]),d=[(B[0]-A[0])/l,(B[1]-A[1])/l]; for(let i=0;i<7;i++){const s=1150-i*85,x=A[0]+d[0]*s,z=A[1]+d[1]*s; K.cars[15+i].set(x+32768,G.scenery.heightAt(x+32768,z+32768)+0.2,z+32768,Math.atan2(d[1],d[0]));}});} "
none="G.combat.enemies.forEach(e=>{e.alive=false;}); "
L=[
P('landfall','dawn',[-15350,95,15150,308,2,-14],dict(back=33,side=-9,up=2.5,yaw=3,pitch=-1,fov=46),none),
P('ninewells','noon',[-2190,120,11760,118,0,16],dict(back=30,side=9,up=5,yaw=6,pitch=-5,fov=50),none),
P('dust-devil','dust',[-7900,330,-9300,330,2,-10],dict(back=32,side=-11,up=2,yaw=0,pitch=6,fov=52),none+wall),
P('red-stair','overcast',[-1705,120,-1360,306,1,-22],dict(back=28,side=-7,up=4,yaw=2,pitch=3,fov=58),none+off),
P('salt-and-glass','noon',[8600,45,7700,84,1,-8],dict(back=34,side=-9,up=1.6,yaw=2,pitch=1,fov=46),none,o=dict(enemies=[[60,30,420,170],[-160,75,700,150]])),
P('caravan','dusk',[12610,62,-9700,326,1,-12],dict(back=32,side=-10,up=5,yaw=-4,pitch=-6,fov=46),none+conv),
P('the-organ','dawn',[1650,150,-13650,283,1,-30],dict(back=28,side=-8,up=2,yaw=2,pitch=3,fov=52),none),
P('tamar-by-night','night',[-11385,72,-9290,33,1,14],dict(back=36,side=-10,up=-1,yaw=2,pitch=-9,fov=54),none),
P('the-quartermaster','dusk',[9290,42,3570,320,2,-8],dict(back=33,side=-9,up=2,yaw=2,pitch=0,fov=46),none),
P('act','noon',[-5300,130,2620,303,1,-26],dict(back=30,side=-9,up=4,yaw=2,pitch=0,fov=56),none),
]
want=sys.argv[1].split(',') if len(sys.argv)>1 else None
print(json.dumps([x for x in L if not want or x['name'] in want]))
