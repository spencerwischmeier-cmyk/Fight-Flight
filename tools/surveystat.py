# surveystat.py <folder>: brightness, contrast, fine detail, repetition of the ground in each picture of tools/survey.chrome.mjs (without his aircraft)
import glob, os, sys, numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter

for f in sorted(glob.glob((sys.argv[1] if len(sys.argv) > 1 else 'shots/survey') + '/*.jpg')):
    a=np.asarray(Image.open(f).convert('RGB').resize((844,390),Image.LANCZOS)).astype(float); y=a@[.2126,.7152,.0722]; H,W=y.shape
    m=np.ones((H,W),bool); m[:int(H*.52)]=0; m[int(H*.42):int(H*.76),int(W*.34):int(W*.67)]=0     # the ground before him, without his aircraft
    d=np.abs(y-uniform_filter(y,5)); sat=(a.max(2)-a.min(2))/np.maximum(a.max(2),1)
    # how much the same comes again: the highest side peak of the picture's own likeness with itself (left lower part)
    p=y[int(H*.6):,:int(W*.34)]; p=(p-uniform_filter(p,41)); F=np.fft.fft2(p,(256,512)); c=np.real(np.fft.ifft2(np.abs(F)**2)); c/=c[0,0]; c[:9,:9]=c[-9:,:9]=c[:9,-9:]=c[-9:,-9:]=0; rep=c[:70,:140].max()
    n=os.path.basename(f)[:-4]; print(f'{n:32s} mean {y[m].mean():5.0f} spread {y[m].std():4.0f} fine {d[m].mean():4.1f} dark% {100*(y[m]<22).mean():3.0f} colour {sat[m].mean():.2f} again {rep:.2f}')
