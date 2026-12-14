"""Offline material maps and carvings. Run with python -m studio.assets."""
from pathlib import Path
from io import BytesIO
from base64 import b64encode
import json
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as blur, zoom, distance_transform_edt as edt
from src.policy import choose
from src.optics import pair
from src.lights import lights

rng=np.random.default_rng(403)
out=Path("demo/court")
data={}
def pack(im):
    b=BytesIO()
    im.save(b,format="PNG",compress_level=6)
    return 'data:image/png;base64,'+b64encode(b.getvalue()).decode()
def img(arr):
    return Image.fromarray(np.uint8(np.clip(np.rint(arr),0,255)))
def noise(n,a=1,b=1):
    f=blur(rng.normal(size=(n,n)),(a,b),mode='wrap')
    return f/f.std()

def textures():
    n=768
    y,x=np.mgrid[:n,:n]
    q=sum(noise(n,i,i)*i**.16 for i in [0,1,3,8,20,60])
    v=noise(n,24,19)+.12*q+.1*noise(n,4,3)
    grain=12*q-44*np.exp(-abs(v)*30)+rng.normal(0,13,x.shape)
    data['rock']=pack(img(184+grain*.75))
    data['wood']=pack(img(158+24*noise(n,86,1)+17*noise(n,17,2)+14*np.sin(x*1.17+.4*q)+7*noise(n,0,0)))
    data['waves']=pack(img(np.stack([128+33*noise(n,i,i) for i in [2,4,12]],axis=-1)))
    data['cloud']=pack(img(128+18*sum(noise(n,s,s) *s**.13 for s in [1,3,6,15,35,70])))

def carvings():
    n=1024
    y,x=(np.mgrid[:n,:n]-511.5)/512
    y=-y
    r=np.hypot(x,y)
    a=np.arctan2(y,x)
    ring=0.045*np.exp(-((r-.855)*120)**2)+.03*np.exp(-((r-.89)*220)**2)
    lotus=np.zeros_like(x)
    for i,(count,tip,base,h) in enumerate([(16,.82,.32,.31),(12,.64,.19,.56),(9,.45,.08,.79)]):
        da=(a*count/(2*np.pi)+.5+i*.49)%1-.5
        t=(r-base)/(tip-base)
        inside=np.sin(np.pi*np.clip(t,0,1))**.84
        w=da/np.maximum(.0001,inside*.55)
        shape=np.sqrt(np.clip(1-w*w,0,1))*inside**.43
        face=h*(.52+.49*np.sqrt(np.clip(t,0,1))-.20*np.abs(w)+.115*np.exp(-abs(w)*15)+.025*np.cos(19*w))
        lotus=np.maximum(lotus,face*np.clip(shape*4.4,0,1)**.6)
    lotus=np.maximum(lotus,.86*np.sqrt(np.clip(1-(r/.177)**4,0,1)))
    for i in range(12):
        d=np.hypot(x-.113*np.cos(i*np.pi/6),y-.113*np.sin(i*np.pi/6))
        lotus+=.12*np.exp(-(d/.019)**2)
    pag=Image.new("L",(n,n))
    d=ImageDraw.Draw(pag)
    def line(points,k,w):
        d.line(points,fill=k,width=w,joint='curve')
    for j in range(5):
        cy=291+j*103; m=103+29*j
        d.rectangle((512-m*.62,cy,512+m*.62,cy+106),fill=64)
        for i in range(-2,3):
            px=512+i*m*.278
            d.rectangle((px-5,cy,px+5,cy+104),fill=178)
            if i<2: d.arc((px+5,cy+20,px+m*.278-5,cy+84),180,360,106,4)
        for k in [75,101]:line([(512-m*.76,cy+k),(512+m*.76,cy+k)],155,9)
        for i in range(-9,10):line([(512+i*m*.08,cy+72),(512+i*m*.08,cy+99)],155,5)
        for i in range(-m,m+1):
            u=abs(i/m); end=int(cy+21-30*u**4)
            line([(512+i,int(cy-58+71*u**.6-29*u**6)),(512+i,end)],int(177+38*np.cos(i*.53)-22*u),1)
            line([(512+i,end),(512+i,end+10)],250,1)
        for s in [-1,1]:
            line([(512+s*(m-10),cy),(512+s*(m-10),cy+29)],116,4)
            d.ellipse((505+s*(m-10),cy+23,519+s*(m-10),cy+38),fill=146)
    line([(512,122),(512,241)],159,8)
    for cy in range(161,231,14):d.ellipse((490,cy-4,534,cy+4),fill=195)
    for i in range(4):line([(300-i*14,816+i*17),(724+i*14,816+i*17)],198-19*i,11)
    pag=np.asarray(pag)/255
    for xx,yy,w in [(-.45,.33,.22),(.52,.2,.24),(-.62,-.16,.17),(.32,.53,.12)]:
        u=x-xx
        for j in range(3):
            pag=np.maximum(pag,.22*np.exp(-((y-yy-j*.025-.05*np.cos(u*17+j*.4))/.012)**2-(u/w)**6))
    pag=blur(pag,1.65)*(r<.817)
    hero=np.load("assets/hero/relief.npy")
    data['works']=[]
    for arr,h in [(hero,.099),(blur(lotus,1.8)+ring,.093),(pag+ring,.068),(hero,.004)]:
        f=np.asarray(Image.fromarray(arr.astype('f')).resize((512,512),Image.Resampling.LANCZOS),float)
        f=np.maximum(f,0); f=h*f/f.max()
        f=np.rint(f/h*65535)/65535*h
        initial=pair(f,32)[0].reshape(256,2,256,2).mean((1,3))
        lamp=choose(initial,initial,'mean',12,0)[0]
        # Each bit records actual occlusion at one of the calibrated angles.
        bits=np.zeros((512,512,4),np.uint8)
        for k in range(32):
            v=pair(f,k,shadows=h>.005)[2]
            bits[:,:,k//8]|=(~v).astype(np.uint8)<<(k%8)
        dy,dx=np.gradient(f,1/512)
        normal=np.stack([-dx,dy,np.ones_like(f)],-1)
        normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
        data['works'].append(dict(depth=h,lamp=lamp,height=b64encode(np.uint16(f/h*65535+.5).tobytes()).decode(),normal=pack(img(127.5+127.5*normal)),shadow=b64encode(bits.tobytes()).decode()))
        print("relief",h,lamp,flush=True)
    data['lights']=lights().tolist()

if __name__=='__main__':
    carvings()
    textures()
    (out/'assets.js').write_text('window.COURT='+json.dumps(data,separators=(',',':'))+';\n')

