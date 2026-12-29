#!/usr/bin/env python3
"""What stands and floats at the river's edge, from as near as he passes it (some 100 m), at the size of his phone, for tools/areareal.chrome.mjs:
   VW=844 VH=390 DPR=2 AREA=delta node tools/areareal.chrome.mjs shots/near.jpg "$(python3 tools/deltanear.py [names])" 2"""
import json, sys
STEP="const K=G.areas.up.kit, D=G.scenery, STEP=n=>{for(let i=0;i<n;i++)for(const f of K.every)f(G.camera,12+i*0.1,0.1);}; D.fires.clear(); D.boats.clear(); D.watch.gone(); D.ropes.gone(); D.herons.gone(); K.list.forEach(q=>{q.o.visible=true;}); "
def P(name,sky,at,js="",n=2,**k): return dict(name=name,sky=sky,at=at,cam="nose",sea=0,js=STEP+js+f"STEP({n});",frames=16,**k)
def B(l): return "for (const [k,x,z,h,v,deep,o] of "+json.dumps(l)+") D.boats.put(k,{x,z,h:h*Math.PI/180,v,deep,...o});"
SMALL=[['fisher',5222,9225,-60,3,0.3,{'wave':1}],['longboat',5238,9262,-20,9,0.5,{'load':'people','nets':0}],['dugout',5210,9246,-100,1,0.3,{}],['fisher',5262,9240,160,3,0.4,{'paint':0.8}],['longboat',5255,9290,120,8,0.6,{'load':'crates','paint':0.4}]]
BIG=[['barge',5250,9262,-30,5,0.9,{}],['tug',5262,9225,-160,5,0.5,{}],['gunboat',5310,9275,-60,9,0.6,{}],['ferry',5340,9240,-20,6,0.4,{}]]
L=[
P('small boats','noon',[5150,26,9225,-105,-10,0],B(SMALL),8),
P('large boats','dawn',[5150,30,9225,-105,-8,0],B(BIG),8),
P('boats by night','night',[5150,30,9225,-105,-8,0],B([[*q[:6],{**q[6],'lamp':1}] for q in SMALL+BIG[1:2]]),8),
P('market','noon',[2560,30,9010,-20,-6,0],"D.market.people(1);",40),
P('market by night','night',[2560,30,9010,-20,-6,0],"D.market.people(1);",40),
P('landing','noon',[-1453,26,169,-151,-8,0],"",4),
P('landing 2','overcast',[4313,26,13622,-76,-8,0],"",4),
P('herons','noon',[1061,22,7786,-53,-8,0],"",4),
P('herons up','noon',[1061,22,7786,-53,-4,0],"D.herons.flocks.forEach((f,i)=>{ if (Math.hypot(f.x-1141,f.z-7726)<80) { D.herons.rise(i,{x:1061,z:7786}); } });",35),
P('camp','noon',[270,66,-500,-32,-10,0],"D.camp.people?.(1);",60),
P('bridge','noon',[2350,15,9042,-90,0,0],"D.market.people(1);",20),
P('bridge 2','noon',[2440,17,9080,-52,-3,0],"D.market.people(1);",30),
P('steps','noon',[-9160,60,4420,28,-2,0],"D.temple.people(1);",30),
P('steps from 700 m','dusk',[-9010,70,4840,24,0,0],"D.temple.people(1);",30),
P('market from 300 m','storm',[2250,34,9100,-65,-3,0],"D.market.people(1);",30),
P('camp by night','night',[640,34,-690,20,-9,0],"",30),
P('camp from 2 km','night',[-300,60,900,-22,0,0],"",30),
P('landing by night','night',[-1500,26,120,-140,-3,0],"",4),
P('herons near','noon',[-1470,16,170,-150,-8,0],"",4),
P('steps by day','rainbow',[-9010,70,4840,24,0,0],"D.temple.people(1);",30),
P('steps near','dusk',[-9120,66,4560,25,-2,0],"D.temple.people(1);",30),
P('wake near','moonless',[4040,16,13560,6,-6,0],B([['barge',4010,13420,10,5,0.95,{}],['tug',4060,13470,10,7,0.5,{}]]),60),
P('camp yard','night',[470,40,-700,-10,-14,0],"D.camp.people(1);",60),
P('landing 3','dawn',[-3315,24,2965,-99,-6,0],"",4),
]
want=sys.argv[1].split(',') if len(sys.argv)>1 else None
print(json.dumps([x for x in L if (not want or x['name'] in want)]))
