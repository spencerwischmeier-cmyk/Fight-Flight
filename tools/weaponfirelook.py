# Draws what tools/weaponfirelook.mjs wrote (see there).
import json, os
import numpy as np
from PIL import Image, ImageDraw
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots'))
rng=np.random.default_rng(4)
def tile(n=256):
    out=np.zeros((n,n))
    amp=1;tot=0
    for o in (8,16,32,64):
        g=rng.random((o,o)); x=np.arange(n)*o/n; i=x.astype(int); f=x-i; f=f*f*(3-2*f); i1=(i+1)%o
        a=g[np.ix_(i,i)]; b=g[np.ix_(i,i1)]; c=g[np.ix_(i1,i)]; d=g[np.ix_(i1,i1)]
        out+=amp*((a*(1-f)[None]+b*f[None])*(1-f)[:,None]+(c*(1-f)[None]+d*f[None])*f[:,None]); tot+=amp; amp*=.55
    out/=tot; return np.clip((out-.5)*1.7+.5,0,1)
R,G=tile(),tile()
def tx(T,u,v): n=256; return T[(np.floor(v*n).astype(int))%n,(np.floor(u*n).astype(int))%n]
T1,T2=R,G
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
        n1=tx(T1,u*.27+seed,v*.27+seed); n2=tx(T2,u*.5-seed*1.7,v*.5-seed*1.7); S=(1-ss(.2,1,q+((n1-.5)*1.1+(n2-.5)*.5)*rag)); S=np.where(q>1,0,S)*(1-ss(.84,1,q)); a=sm*S
        nz=np.sqrt(np.maximum(0,1-q*q)); lam=u*s['sun'][0]+v*s['sun'][1]+nz*s['sun'][2]; smoke=1.6*sh*(.62+.5*lam)*(.55+.8*n2)
        gl=(np.exp(-q*q*5)*np.maximum(0,1-q*q))*(1-rag)+S*S*(.35+1.3*n1)*rag; gl=np.where(q>1,0,gl)
        p=im[y0:y1,x0:x1]; p[:]=p*(1-a[...,None])+(smoke*a)[...,None]+gl[...,None]*np.array([r,g,b])
    o=1-np.exp(-im*1.3); o=np.clip(o,0,1)**(1/2.2); I=Image.fromarray((o*255).astype('uint8')); ImageDraw.Draw(I).text((8,6),f"{s['name']}  {s['sprites']} sprites",fill='white'); ims.append(I)
Sh=Image.new('RGB',(W*2,H*4))
for i,I in enumerate(ims): Sh.paste(I,((i%2)*W,(i//2)*H))
Sh.save('firelook.png')
