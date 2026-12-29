#!/usr/bin/env python3
"""The photographs behind the pages of act four (after tools/desertpics.py): what stands before the lens for each mission, as the list that tools/areareal.chrome.mjs takes.
   /home/claude/run/shot.sh 290 env VW=1600 VH=800 AREA=delta node tools/areareal.chrome.mjs shots/pics.jpg "$(python3 tools/deltapics.py [brown-water,cutgrass,...])" 2
   Then /tmp/area-<n>-<name>.jpg is the picture:   python3 tools/deltapics.py save <that .jpg> <the mission's id>      writes art/pic2-<id>.webp (1600 x 800) and art/pic-<id>.webp (1040 x 520); both stand in ART (src/shell.js).
   (`act` is saved as act-delta.) What moves by itself stands still in a staged picture: STEP(n) goes n tenths of a second on with all of it (boats, fires, nets, lights)."""
import json, sys
if len(sys.argv) > 3 and sys.argv[1] == 'save':
    from PIL import Image
    im = Image.open(sys.argv[2]).convert('RGB'); im.save(f'art/pic2-{sys.argv[3]}.webp', quality=76, method=6); im.resize((1040, 520), Image.LANCZOS).save(f'art/pic-{sys.argv[3]}.webp', quality=74, method=6); sys.exit()
# (a camera of its own beside his aircraft: metres behind it, to its side, up; the way it looks, degrees off his heading; how wide)
HOOK="const F=window.__flight; if(!F.rig.__own){const up=F.rig.update; F.rig.__own=1; F.rig.update=function(...a){const r=up.apply(this,a), C=window.__cam; if(C){const M=F.camera,p=F.flight.pos,h=F.flight.heading,V=M.position.constructor; const fw=[-Math.sin(h),-Math.cos(h)], rt=[Math.cos(h),-Math.sin(h)]; M.position.set(p.x-fw[0]*C.back+rt[0]*C.side,p.y+C.up,p.z-fw[1]*C.back+rt[1]*C.side); const y=h+(C.yaw||0)*Math.PI/180, q=(C.pitch||0)*Math.PI/180; M.up.set(0,1,0); M.fov=C.fov||50; M.updateProjectionMatrix(); M.lookAt(M.position.x-Math.sin(y)*Math.cos(q)*100,M.position.y+Math.sin(q)*100,M.position.z-Math.cos(y)*Math.cos(q)*100); M.updateMatrixWorld();} return r;};} "
STEP="const K=G.areas.up.kit, D=G.scenery, STEP=n=>{for(let i=0;i<n;i++)for(const f of K.every)f(G.camera,12+i*0.1,0.1);}; D.fires.clear(); D.boats.clear(); D.watch.gone(); D.ropes.gone(); D.herons.gone(); D.cutgrass.open(0); G.combat.enemies.forEach(e=>{e.alive=false;}); K.list.forEach(q=>{q.o.visible=true;}); "
def P(name,sky,at,cam,js="",**k):
    return dict(name=name,sky=sky,at=at,cam="chase",sea=k.pop('sea',0),o=k.pop("o",{}),js=HOOK+"window.__cam="+json.dumps(cam)+";"+STEP+js+"STEP(%d);"%k.pop('n',2),frames=16,t=k.pop('t',20),**k)
# boats: [kind, x, z, h (degrees), speed, deep, more]
def B(l,extra=""):
    return "for (const [k,x,z,h,v,deep,o] of "+json.dumps(l)+") D.boats.put(k,{x,z,h:h*Math.PI/180,v,deep,...o});"
L=[
P('brown-water','dawn',[5150,17,9225,-109,1,-16],dict(back=30,side=10,up=4,yaw=6,pitch=-3,fov=44),B([['fisher',5205,9216,-112,5,0.3,{'wave':1}],['longboat',5262,9226,-108,9,0.5,{'load':'crates'}],['barge',5318,9292,-111,5,0.9,{}],['fisher',5390,9240,-104,4,0.3,{}],['tug',5362,9318,-111,5,0.5,{}],['ferry',5560,9340,-108,6,0.4,{}]]),n=16),
P('under-the-edge','noon',[2948,18,-3630,3,1,-24],dict(back=30,side=8,up=4,yaw=-2,pitch=3,fov=54),"D.watch.put([{x:3150,z:-3900,h:2.6}]); D.ropes.put([{ax:2752,az:-3850,bx:3112,bz:-3870,y:101}]); D.herons.sit([{x:2800,z:-3790,n:60}]); D.herons.rise(0); D.herons.flocks[0].up=5; D.herons.flocks[0].dx=0.7; D.herons.flocks[0].dz=-0.7;"),
P('cutgrass','rain',[12330,50,4390,-161,-4,-14],dict(back=31,side=-10,up=5,yaw=-6,pitch=-6,fov=52),"D.cutgrass.open(1); [[12408,4832],[12603,4999]].forEach(([x,z])=>{D.fires.put({x,z,wide:16,high:26,smoke:2}).k=1;});",n=90),
P('the-teeth','overcast',[10130,120,-2560,-2,2,-38],dict(back=29,side=-9,up=3,yaw=2,pitch=6,fov=58),o=dict(enemies=[[-34,16,300,8],[60,40,520,-14]])),
P('the-teeth-b','overcast',[11170,120,-4180,-5,2,-34],dict(back=29,side=-8,up=3,yaw=0,pitch=5,fov=58),o=dict(enemies=[[-30,20,320,10]])),
P('sea-fire','night',[4090,64,13760,6,-3,10],dict(back=33,side=-10,up=9,yaw=4,pitch=-10,fov=50),B([['barge',3990,13420,10,5,0.95,{}],['barge',4080,13330,10,5,0.9,{}],['tug',4035,13290,10,5,0.5,{}],['barge',4000,13180,12,5,0.9,{}],['barge',4110,13120,10,5,0.25,{}],['gunboat',4180,13420,4,9,0.6,{}]]),n=60),
P('stiltmarket','storm',[2210,34,9064,-74,1,16],dict(back=31,side=9,up=7,yaw=5,pitch=-4,fov=50),"D.market.people(1); [[2436,8895,1],[2532,8941,.8],[2350,8849,1],[2738,8895,.7]].forEach(([x,z,k])=>{D.fires.put({x,z,y:27,wide:9,high:14,smoke:1.2}).k=k;});"+B([['ferry',2390,9046,95,8,0.7,{'lamp':1}],['longboat',2480,9050,92,12,0.5,{'lamp':1,'load':'people','nets':0}],['fisher',2350,9020,100,6,0.5,{'lamp':1}]]),n=130),
P('lantern-island','night',[190,96,-500,-38,-4,-14],dict(back=33,side=-11,up=8,yaw=2,pitch=-12,fov=54),"D.camp.people?.(1); for(let i=0;i<6;i++) D.camp.tower?.(i,{on:1});",n=70),
P('lantern-island-b','night',[830,90,-1230,132,-4,14],dict(back=33,side=10,up=8,yaw=-2,pitch=-12,fov=54),"",n=70),
P('the-long-veil','dawn',[-5160,40,-10700,3,5,-10],dict(back=32,side=-9,up=0,yaw=2,pitch=12,fov=62)),
P('the-long-veil-b','noon',[-5120,46,-10480,4,3,-10],dict(back=32,side=-9,up=1,yaw=2,pitch=6,fov=56)),
P('the-long-veil-c','dawn',[-5215,172,-11520,2,0,-12],dict(back=31,side=-9,up=4,yaw=-3,pitch=-4,fov=62),"D.works?.lamps?.(1); D.works?.sparks?.(1);",sea=1,n=30),
P('the-long-veil-d','dawn',[-5190,170,-11900,182,0,12],dict(back=31,side=9,up=4,yaw=2,pitch=-2,fov=62),"D.works?.lamps?.(1); D.works?.sparks?.(1);",sea=1,n=30),
P('firebreak','dusk',[-9090,78,4680,24,2,-16],dict(back=31,side=-9,up=4,yaw=6,pitch=4,fov=54),"D.temple.people(1); for (const f of D.fires.line([[-10300,3050],[-9900,3420],[-9500,3560],[-8900,3480],[-8400,3300]],{every:62,wide:48,high:46,smoke:3})) f.k=1;",n=190),
P('act','noon',[-4650,120,-9250,14,0,-22],dict(back=31,side=-10,up=5,yaw=2,pitch=1,fov=56)),
P('act-b','dawn',[-4920,60,-9900,10,0,-22],dict(back=31,side=-10,up=5,yaw=2,pitch=3,fov=58)),
P('act-c','noon',[-4920,60,-9900,10,0,-22],dict(back=31,side=-10,up=5,yaw=2,pitch=3,fov=58)),
]
want=sys.argv[1].split(',') if len(sys.argv)>1 else None
print(json.dumps([x for x in L if not want or x['name'] in want]))
