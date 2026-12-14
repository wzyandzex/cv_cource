"""Generate a set of depth-separated mountain ranges for moonlit parallax."""
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import gaussian_filter,gaussian_filter1d,map_coordinates
import base64,json,io
from pathlib import Path

rng=np.random.default_rng(2754)
def encode(im,kind="WEBP"):
    buf=io.BytesIO()
    im.save(buf,format=kind,quality=94,method=4)
    return "data:image/"+kind.lower()+";base64,"+base64.b64encode(buf.getvalue()).decode()

def fbm(n,h,rough=.65):
    a=np.zeros(n)
    for s in [512,256,128,64,32,16,8,4,2,1]:
        v=gaussian_filter1d(rng.normal(size=n),s,mode='wrap')
        a+=v/v.std()*s**rough
    return a/a.std()*h

def range_image(i):
    w,h=4096,960
    x=np.arange(w)
    u=(x-w*.5)/w*3.38
    # Outcrops carved by vertical striations and continuous depth erosion.
    a=np.zeros(w)
    for _ in range(57):
        location=rng.uniform(-1.76,1.76)
        r=rng.uniform(.024,.19)
        a=np.maximum(a,rng.uniform(.27,.91)*np.maximum(0,1-((u-location)/r)**2)**.76)
    a+=fbm(w,.077,.53)
    a*=1-.77*np.exp(-((u-.305)/.16)**2)
    a*=1-.3*np.exp(-((u+.31)/.109)**2)
    a=np.clip(a,.062,.94)
    height=np.minimum(.96,a+.012)
    z=np.arange(h)[:,None]/h
    q=np.zeros((h,w),'f')
    for s in [96,44,19,9,4,2,1]:
        f=rng.normal(size=(int(h/(s*2.6))+2,w//s+2)).astype('f')
        q+=map_coordinates(f,np.broadcast_arrays(z*(f.shape[0]-2),x/s),order=1)*s**.36
    q/=q.std()
    t=np.maximum(0,height-z)
    xx=x+z*83*np.sin(x*.0068+i)+q*13+6*np.sin(z*36+q)
    flutes=fbm(w,1,.25)[xx.astype(int)%w]
    depth=(.24+.15*q+.089*flutes+.09*np.sin(x*.01))*np.minimum(1,t*4)+t**.52
    light=np.gradient(depth,axis=1)
    shade=np.clip(.27+np.clip(-light*19,-.24,.6)+.18*q+.09*flutes,.0,1)
    shadow=np.maximum.accumulate(depth[:,::-1]-.0025*x,axis=1)[:,::-1]-.0025*x[::-1]-depth
    shade*=np.exp(-np.maximum(shadow,0)*13)
    haze=np.clip(.83-z*1.31+q*.062+.14*np.sin(x*.007+z*22),0,1)
    base=np.array([(61,105,134),(27,65,92),(9,34,50)])[i]
    tint=base+shade[:,:,None]*np.array([30,47,50])
    tint=tint*(1-haze[:,:,None])+np.array([(143,193,205),(109,173,191),(70,129,152)])[i]*haze[:,:,None]
    rgba=np.empty((h,w,4),dtype='uint8')
    rgba[:,:,:3]=tint
    rgba[:,:,3]=np.clip((height-z)*h,0,1)*255
    im=Image.fromarray(rgba[::-1])
    brush=ImageDraw.Draw(im)
    for _ in range((850,1500,1950)[i]):
        k=int(rng.integers(0,w))
        y=int(h-h*height[k])+2
        ht=int(rng.uniform(5,17+i*9))
        if k>8 and abs(height[k]-height[k-7])>.029:continue
        col=tuple(map(int,tint[h-y,k]))+(255,)
        brush.line((k,y+3,k,y-ht),col,width=1)
        for j in range(6):
            b=y-ht+int(ht*(.12+.125*j))
            r=ht*(.063+.025*j)*rng.uniform(.62,1.13)
            brush.polygon([(k,b-3),(int(k-r),b+1),(k,b),(int(k+r),b+1)],col)
    return encode(im)

def surface():
    n=1024
    def noise(s,a=1):
        f=gaussian_filter(rng.normal(size=(n,n)),(s*a,s),mode='wrap')
        return f/f.std()
    grain=noise(.1)
    f=noise(45)+.4*noise(12)+.24*noise(4)+.13*noise(1)
    patina=np.clip(.34+.28*f+.16*grain,0,1)
    veins=np.exp(-abs(f+noise(36)*.26)*18)
    tool=noise(.45,17)*.19+.1*grain
    return encode(Image.fromarray(np.clip(np.stack([patina,.46+.14*f+.31*veins+.083*grain,.5+tool],-1)*255,0,255).astype('uint8')),'PNG')

if __name__=='__main__':
    out={'cliffs':[range_image(i) for i in range(3)],'patina':surface()}
    Path('demo/court/vista.js').write_text('window.VISTA='+json.dumps(out)+';')

