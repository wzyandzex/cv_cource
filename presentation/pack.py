"""Build a self-contained file:// bundle from calibrated display frames."""
import json,shutil
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from src.policy import choose
from src.observe import judge
from src.optics import pair
from src.lights import crop,lights
from experiments.run import frozen,sha

base=Path('renders/hero'); demo=Path('demo'); out=demo/'plates'; out.mkdir(exist_ok=True)
m=json.loads((base/'manifest.json').read_text()); white=m['white']


def linear(key):
    path=base/(key+'.npy')
    assert sha(path)==m['frames'][key]['sha256'][2]
    return np.load(path).astype(float)/white


def down(a): return a.reshape(256,4,256,4).mean((1,3))


def copy(key):
    src=base/(key+'.png'); assert sha(src)==m['frames'][key]['sha256'][1]
    target=out/(sha(src)[:24]+'.png'); shutil.copyfile(src,target)
    with Image.open(target) as im:
        assert im.size==(1024,1024); im.load()
    return target.relative_to(demo).as_posix()


def pic(key,a):
    target=out/(key+'.png')
    Image.fromarray(np.rint(np.clip(a,0,1)*255).astype('uint8')).resize((640,640),Image.Resampling.LANCZOS).save(target)
    return target.relative_to(demo).as_posix()


def section(h):
    img=Image.new('RGB',(1024,1024),'#132b2a'); draw=ImageDraw.Draw(img)
    for j,y in enumerate([320,522,767]):
        z=h[y]; top=235+290*j
        draw.line((60,top,964,top),fill='#67847c',width=2)
        pts=[(60+i*904/1024,top-4*904*t) for i,t in enumerate(z)]
        draw.polygon([(60,top),*pts,(964,top)],fill='#446059')
        draw.line(pts,fill='#f7d794',width=5)
        draw.line((60,top+38,964,top+38),fill='#f1ede3',width=4)
    img.save(out/'section.png')


def main():
    h=np.load('assets/hero/relief.npy'); section(h)
    data={r:[copy(f'{r}/{i:02}') for i in range(33)] for r in 'GNB'}
    for r in 'GNB': assert len(set(data[r]))==33
    data['side']=copy('side'); data['section']='plates/section.png'
    data['lights']=[dict(phi=round(float(np.degrees(np.arctan2(y,x))%360),1),alt=round(float(np.degrees(np.arcsin(z)))),x=float(x),y=float(y)) for x,y,z in lights()[:32]]
    fixed=frozen(Path('results/week1'))['fixed']
    a,b=[down(linear(r+'/32')) for r in 'GN']
    lamp,scores,fallback=choose(a,b,'mean',fixed,0)
    data['algorithm']=dict(lamp=lamp,scores=scores.tolist(),fallback=fallback)
    data['evidence']=[]
    for i in range(32):
        g,n,_=pair(h,i); pg,pn,pb=[linear(f'{r}/{i:02}') for r in 'GNB']
        tag=f'{i:02}'; v=judge(down(pg),down(pn),0)
        data['evidence'].append(dict(e0=pic('off'+tag,np.maximum(0,n*.9)**(1/2.2)),
            e1=pic('on'+tag,np.maximum(0,g*.9)**(1/2.2)),loss=float(crop(n-g).mean()),
            diffN=pic('dn'+tag,abs(pg-pn)),diffB=pic('db'+tag,abs(pg-pb)),decision=v[0],s=v[1]))
    (demo/'data.js').write_text('window.SHOW='+json.dumps(data,allow_nan=False)+';',encoding='utf8')
    print(lamp, data['evidence'][lamp])


if __name__=='__main__': main()
