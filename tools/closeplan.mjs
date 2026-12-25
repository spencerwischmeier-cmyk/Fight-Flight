// Close pictures in the real game of what the DETAIL bot made: it prints the plan that tools/shot.mjs takes, no more.
//   flock -w 300 /tmp/chrome.lock node tools/shot.mjs '' "$(node tools/closeplan.mjs)"        all ten, or name some: closeplan.mjs cat1 left
// The picture is enlarged about a point of the aircraft (`at`: metres right, up, astern of its middle; `k` times).
const HEAD = `const G=__flight.game,J=G.jet,F=__flight.flight,C=__flight.combat,R=__flight.rig,M=__flight.camera;F.gear=0;F.hook=0;F.squat=F.bar=0;G.scenery?.setSky?.('noon');
if(!window.__zo){window.__zo=1;const ru=R.update.bind(R);R.update=(...a)=>{const r=ru(...a),z=window.__zoom;M.clearViewOffset();if(z){M.updateMatrixWorld();
const v=F.pos.clone().set(...z.at).applyQuaternion(F.quat).add(F.pos).project(M),W=1000,H=620,k=z.k;M.setViewOffset(W*k,H*k,(v.x+1)/2*W*k-W/2,(1-v.y)/2*H*k-H/2,W,H);}return r;};}`;
const NOSE = 'const g=J.model.anchors.gear.reduce((a,b)=>b.z<a.z?b:a);window.__zoom={k:4,at:[g.x,g.y+0.7,g.z]};', MAIN = 'const m=J.model.anchors.gear.reduce((a,b)=>b.z>a.z?b:a);window.__zoom={k:5,at:[0,m.y+0.55,m.z]};', LEFT = 'C.hitFrom.copy(F.right).negate();';
const shot = (name, ev, zoom, o) => ({ w: 1000, h: 620, cam: 'orbit', out: `shots/m-${name}.png`, eval: `(()=>{${HEAD}window.__zoom=${JSON.stringify(zoom)};${ev}J.inputs.fresh=true;})()`, ...o });
const PLAN = {
  cat0: ['F.gear=1;' + NOSE, null, { orbit: 2.2, dist: 15, height: -0.4, speed: 1 }],                                                 // the nose leg as it stands
  cat1: ['F.gear=1;F.squat=F.bar=1;' + NOSE, null, { orbit: 2.2, dist: 15, height: -0.4, speed: 1 }],                                       // pulled down on the catapult, its bar out
  hook: ['F.gear=1;F.hook=1;', { k: 3, at: [0, -1.2, 6.8] }, { orbit: 5.6, dist: 16, height: -1, speed: 80, pitch: 7 }],
  visor: ['', { k: 5, at: [0, 0.9, -4.6] }, { orbit: 2.4, dist: 15, height: 3, advance: true, skip: 50, frames: 1, enemies: [[900, 250, 300, 0]] }],      // the head turned to the target
  left: [LEFT, null, { orbit: 5.4, dist: 19, height: 7, damage: 85, advance: true, skip: 12, frames: 1 }],                            // hit from the left: the left wing is the open one
  hole: [LEFT, { k: 5, at: [-3.82, 0.095, 2.868] }, { orbit: 5.4, dist: 17, height: 8, damage: 85, advance: true, skip: 2, frames: 1 }],
  bay: ['C.hitFrom.set(0,0,0);', { k: 2.2, at: [0, -0.6, 0] }, { orbit: 2, dist: 17, height: 3, bank: 120, advance: true, skip: 14, frames: 1, fire: true, fireAt: 1, enemies: [[0, 0, 1800, 0]], lock: 1 }],
  legs: ['F.gear=1;J.touch.rest();' + MAIN, null, { orbit: 1.35, dist: 15, height: -0.6, speed: 1 }],                                   // the main legs as they stand
  give: ['F.gear=1;J.touch.main.x=0.17;J.touch.a=0.6;' + MAIN, null, { orbit: 1.35, dist: 15, height: -0.6, speed: 1 }],               // ...pressed right in, the wheels a little round
  hot: ["G.scenery?.setSky?.('night');F.gear=1;J.touch.main.x=0;J.touch.heat=1;J.dark=1;" + MAIN, null, { orbit: 1.35, dist: 15, height: -3.2, speed: 1 }],      // the brakes after a hard stop at night
};
const want = process.argv.slice(2);
console.log(JSON.stringify(Object.entries(PLAN).filter(([n]) => !want.length || want.includes(n)).map(([n, a]) => shot(n, ...a))));
