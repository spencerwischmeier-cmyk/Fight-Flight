// What flashes in low flight? Films a run at 60 m, a sixtieth of a second a frame, with the game's own land, sea and last pass (tools/sceneryview.mjs, no browser, no clouds, no aircraft),
// and counts the points that jump: brighter or darker, by more than 8 grey levels of 255, than everything within a point of their place in the frame before AND in the frame after. Where a place was a frame ago is
// taken from the pictures themselves (OpenCV's flow), so what merely moves does not count. In bands of the picture from the horizon down.
//   node tools/lowflicker.mjs <name> '{"sky":"noon","at":[x, y, z],"heading":40,"pitch":-3}' [frames] [more views' settings as json: {"sharp":0} ...]
// Writes shots/flick-<name>.png: the middle frame, and beside it where it flashed. Says for each band: points in a thousand that flash, and how hard.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const [name = 'a', text = '{}', n = '8', more = '{}'] = process.argv.slice(2), here = import.meta.dirname, v = JSON.parse(text), N = +n, W = +(process.env.W ?? 844), H = +(process.env.H ?? 390), h = (v.heading ?? 40) * Math.PI / 180, step = 250 / 60, [x, y, z] = v.at ?? [25600, 60, 38400], views = [];
for (let i = 0; i < N; i++) views.push({ ...v, ...JSON.parse(more), at: [x + Math.sin(h) * step * i, y, z - Math.cos(h) * step * i], time: 20 + i / 60 });
const film = path.join(here, `../shots/flickfilm-${name}.png`), r = spawnSync('node', [path.join(here, 'sceneryview.mjs'), film, JSON.stringify(views), W, H, 4], { encoding: 'utf8' }); if (r.status) { console.log((r.stdout + r.stderr).slice(-1500)); process.exit(1); }
const p = spawnSync('python3', ['-c', `
import sys, numpy as np
from PIL import Image
f,out,W,H,N=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
im=np.asarray(Image.open(f).convert('RGB')).astype(np.float32)@np.array([.2126,.7152,.0722],np.float32)
L=[im[i//4*(H+4):i//4*(H+4)+H,i%4*(W+4):i%4*(W+4)+W] for i in range(N)]
import cv2
D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); u8=[np.clip(a,0,255).astype(np.uint8) for a in L]; gy,gx=np.mgrid[0:H,0:W].astype(np.float32)
def moved(i,k):      # frame k as it would look from where frame i was taken; the brightest and the darkest round each place
  w=cv2.GaussianBlur(D.calc(u8[i],u8[k],None),(0,0),6); m=lambda a: cv2.remap(a,gx+w[...,0],gy+w[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); q=np.ones((3,3),np.uint8); return m(cv2.dilate(L[k],q)),m(cv2.erode(L[k],q))
hot=np.zeros((H,W),np.float32); hits=np.zeros((H,W),np.float32)
for i in range(1,N-1):
  (pu,pl),(nu,nl)=moved(i,i-1),moved(i,i+1); j=np.maximum(np.maximum(L[i]-np.maximum(pu,nu),np.minimum(pl,nl)-L[i]),0); j[:6]=j[-6:]=0; j[:,:20]=j[:,-20:]=0; hot=np.maximum(hot,j); hits+=j>8
for a,b in [(0.30,0.45),(0.45,0.55),(0.55,0.65),(0.65,0.8)]:
  s=slice(int(a*H),int(b*H)); print('%d to %d %% down: %.2f in a thousand flash, the hardest %.0f, mean step of those %.0f, contrast %.1f'%(a*100,b*100,1000*hits[s].mean()/(N-2),hot[s].max(),hot[s][hot[s]>8].mean() if (hot[s]>8).any() else 0,np.abs(np.diff(L[N//2][s],axis=1)).mean()))
o=Image.new('L',(W*2+4,H)); o.paste(Image.fromarray(L[N//2].astype(np.uint8)),(0,0)); o.paste(Image.fromarray(np.clip(hot*8,0,255).astype(np.uint8)),(W+4,0)); o.save(out)
`, film, path.join(here, `../shots/flick-${name}.png`), W, H, N], { encoding: 'utf8' }); console.log(name, '\n' + p.stdout + p.stderr);
