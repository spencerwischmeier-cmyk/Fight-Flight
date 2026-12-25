# Draws what tools/weaponfirelook.mjs wrote (see there).
import json, os, sys
old='old' in sys.argv          # (fire as it was before round 13's second half, to compare)
import numpy as np
from PIL import Image, ImageDraw
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots'))
Z=np.fromfile('noise.bin',np.uint8).reshape(256,256,4)[...,:2]/255.          # (the game's own noise, and smaller and smaller copies of it, as the card has them)
M=[Z]
while len(M[-1])>8: q=M[-1]; M.append((q[::2,::2]+q[1::2,::2]+q[::2,1::2]+q[1::2,1::2])/4)
def tx(ch,u,v,px):          # px: points of the noise to one of the picture
    T=M[int(np.clip(np.log2(max(px,1))+.5,0,len(M)-1))][...,ch]; n=len(T); x=u*n-.5; y=v*n-.5; i=np.floor(x).astype(int); j=np.floor(y).astype(int); a=x-i; b=y-j
    return (T[j%n,i%n]*(1-a)+T[j%n,(i+1)%n]*a)*(1-b)+(T[(j+1)%n,i%n]*(1-a)+T[(j+1)%n,(i+1)%n]*a)*b
W,H=700,330; f=H/2/np.tan(np.radians(25)); D=json.load(open('dump.json')); ims=[]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for s in D:
    im=np.zeros((H,W,3)); hz=H/2+np.tan(s['pitch'])*f; yy=np.arange(H)[:,None]
    sky=np.array([.28,.42,.62]); low=np.array([.10,.13,.05]) if s['land'] else np.array([.02,.09,.15]); im[:]=np.where((yy<hz)[...,None],sky,low)
    for x,y,z,w,r,g,b,sm,seed,rag,sh,dx,dy in s['L']:
        k=f/-z; cx,cy=W/2+x*k,H/2-y*k; L=np.hypot(dx,dy); R=max(w*k,.7); e=(w+L)*k+1
        x0,x1,y0,y1=int(max(0,cx-e)),int(min(W,cx+e+1)),int(max(0,cy-e)),int(min(H,cy+e+1))
        if x1<=x0 or y1<=y0: continue
        Y,X=np.mgrid[y0:y1,x0:x1]; px,py=(X+.5-cx),-(Y+.5-cy)
        if L>1e-4: ux,uy=dx/L,dy/L; v=(px*ux+py*uy)/((w+L)*k); u=(px*uy-py*ux)/R
        else: u,v=px/R,py/R
        q=np.hypot(u,v)
        n1=tx(0,u*.27+seed,v*.27+seed,69/R); n2=tx(1,u*.5-seed*1.7,v*.5-seed*1.7,128/R)
        if not old: n1=n1*2.3-.65; n2=n2*2-.5
        S=(1-ss(.2,1,q+((n1-.5)*1.1+(n2-.5)*.5)*rag)); S=np.where(q>1,0,S)*(1-ss(.84,1,q)); a=sm*S
        nz=np.sqrt(np.maximum(0,1-q*q)); lam=u*s['sun'][0]+v*s['sun'][1]+nz*s['sun'][2]; smoke=1.6*sh*(.62+.5*lam)*(.55+.8*n2)
        gl=(np.exp(-q*q*5)*np.maximum(0,1-q*q))*(1-rag); gl=np.where(q>1,0,gl)[...,None]*np.ones(3); heat=S*np.maximum(0,.1+.95*n1+.55*n2); fire=heat[...,None]**2*np.stack([np.ones_like(heat),.46+.54*heat,heat],-1)
        if old: fire=(S*S*(.35+1.3*n1))[...,None]*np.ones(3)
        gl=gl+fire*rag
        p=im[y0:y1,x0:x1]; hide=np.maximum(a,rag*np.minimum(1,gl[...,0]*r*.6)) if not old else a; p[:]=p*(1-hide[...,None])+(smoke*a)[...,None]+gl*np.array([r,g,b])
    m=im@np.array([[.59719,.076,.0284],[.35458,.90834,.13383],[.04823,.01566,.83777]])*.9; m=(m*(m+.0245786)-.000090537)/(m*(.983729*m+.432951)+.238081)
    o=m@np.array([[1.60475,-.10208,-.00327],[-.53108,1.10813,-.07276],[-.07367,-.00605,1.07602]]); o=np.clip(o,0,1)**(1/2.2); I=Image.fromarray((o*255).astype('uint8')); ImageDraw.Draw(I).text((8,6),f"{s['name']}  {s['sprites']} sprites",fill='white'); ims.append(I)
Sh=Image.new('RGB',(W*2,H*4))
for i,I in enumerate(ims): Sh.paste(I,((i%2)*W,(i//2)*H))
Sh.save('firelook-old.png' if old else 'firelook.png')
