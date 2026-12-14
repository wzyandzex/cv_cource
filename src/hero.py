"""Mist over the ferry. Coordinates in a 1024-unit engraving plate."""
import numpy as np
from pathlib import Path
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as blur, distance_transform_edt as distance
from src.optics import pair

ROOT=Path('assets/hero'); ROOT.mkdir(exist_ok=True,parents=True)
y,x=np.mgrid[:1024,:1024].astype(float)
rng=np.random.default_rng(971)
svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="#efebdd" stroke="#232725">']
layers={}


def poly(points):
    canvas=Image.new('L',(1024,1024)); ImageDraw.Draw(canvas).polygon(points,fill=1)
    svg.append('<polygon points="'+' '.join(f'{a:.1f},{b:.1f}' for a,b in points)+'"/>')
    return np.asarray(canvas)>0


def stroke(points,width=3):
    canvas=Image.new('L',(1024,1024)); ImageDraw.Draw(canvas).line(points,fill=1,width=width,joint='curve')
    svg.append('<polyline fill="none" points="'+' '.join(f'{a:.1f},{b:.1f}' for a,b in points)+f'" stroke-width="{width}"/>')
    return np.asarray(canvas,dtype=float)


def smooth(q):
    a=np.clip(q,0,1); return a*a*(3-2*a)


def mountain(name,points,base,depth,frets):
    # Broken rooflines, slanted chisel facets, smooth fade into valley mist.
    xp,yp=map(np.array,zip(*points)); axis=np.arange(xp[0],xp[-1]+1)
    top=np.interp(axis,xp,yp)
    for spacing,amp in [(19,6),(7,3),(3,1.2)]:
        top+=np.interp(axis,axis[::spacing],rng.normal(size=len(axis[::spacing]))*amp)
    shape=poly(list(zip(axis.tolist(),top.tolist()))+[(int(xp[-1]),base),(int(xp[0]),base)])
    z=np.maximum(y-np.interp(x,axis,top),0)
    phase=x+.39*y+12*np.sin(.025*y+x*.008)+4*np.cos(.044*y-.015*x)
    phase+=blur(rng.normal(size=x.shape),10)*90
    ridges=np.zeros_like(x)
    for scale,weight in [(74,.23),(30,.10),(13,.035)]:
        knots=np.arange(-200,1800,scale); profile=rng.uniform(-1,1,len(knots))
        ridges+=weight*np.interp(phase,knots,profile)
    d=distance(shape)
    face=(.32+.62*np.tanh(d/38)+frets*ridges)*smooth(d/17)
    for w,amp in [(4,.28),(9,.76),(24,1.52)]:
        # Carved washes at three scales, attenuated in distant strata.
        face*=1+frets*amp*blur(rng.normal(size=x.shape),(w*1.5,w*.57))
    face*=smooth((base-y)/max(52,(base-yp.min())*.45))
    face*=.78+.22*smooth((base-y)/(base-yp.min()))
    layers[name]=depth*blur(np.maximum(face,0),1.8)


def build():
    r=np.hypot(x-687,y-242); svg.append('<circle cx="687" cy="242" r="81"/>')
    layers['sun']=10*smooth((81-r)/15)+3*np.exp(-((r-89)/3)**2)+3*np.clip(1-(r/81)**2,0,1)
    mountain('horizon',[(49,434),(174,343),(239,391),(423,296),(512,361),(575,309),(637,344),(707,319),(764,355),(854,292),(888,322),(985,270)],556,12,.35)
    mountain('spine',[(30,432),(112,348),(158,365),(228,261),(254,280),(288,211),(317,217),(358,140),(380,151),(417,240),(438,234),(460,284),(474,353),(512,334),(577,422),(618,448),(702,531)],673,35,1)
    mountain('cape',[(398,612),(524,529),(566,540),(624,440),(668,414),(689,428),(741,391),(800,466),(860,393),(903,363),(995,407)],712,24,.85)
    mountain('cliff',[(25,442),(105,404),(130,427),(159,413),(197,492),(231,478),(263,539),(301,559),(353,533),(388,585),(432,602),(504,726)],777,25,1)
    mountain('shore',[(647,795),(701,734),(762,729),(790,697),(847,686),(891,615),(944,611),(990,562)],870,22,.7)
    waves=np.zeros_like(x)
    for j in range(18):
        b=654+j*11+.23*j*j
        a=b+5*np.sin(.013*x+j*.38)+2*np.cos(.033*x-.42*j)
        w=np.maximum(0,np.sin(.017*x+2*j)*.45+.54)**.55
        w*=smooth((x-440+2*(b-654))/90)*smooth((735-x+.7*(b-654))/65)
        waves+=w*np.exp(-((y-a)/(2.3+j*.052))**2)
        svg.append('<polyline fill="none" points="'+' '.join(f'{k},{a[0,k]:.1f}' for k in range(80,950,8))+'"/>')
    layers['river']=waves*4.7
    # A single junk under sail and two gulls.
    sail=poly([(538,699),(583,613),(583,694)])|poly([(591,629),(622,690),(591,693)])
    boat=poly([(517,703),(572,708),(643,697),(625,713),(543,719)])
    ink=stroke([(587,608),(587,708)],3)+stroke([(543,714),(496,688)],3)
    for a,b,k in [(527,244,18),(571,213,11),(593,250,9)]:
        ink+=stroke([(a-k,b-7),(a-4,b-4),(a,b),(a+4,b-6),(a+k,b-11)],4)
    layers['ferry']=blur(8*smooth(distance(sail)/7)+10*boat+6*ink,1.65)
    pine=np.zeros_like(x)
    for a,b,k in [(824,696,1.0),(891,646,.69),(776,733,.56),(146,440,.60)]:
        def pts(p): return [(int(a+k*u),int(b+k*v)) for u,v in p]
        pine+=stroke(pts([(0,0),(5,-33),(-13,-62),(-7,-87),(-28,-108)]),max(3,int(9*k)))
        for dx,dy in [(-30,-107),(13,-87),(-53,-77),(37,-55),(-31,-43)]:
            pine+=stroke(pts([(-7,dy+23),(dx,dy+13),(dx,dy)]),max(2,int(5*k)))
            for offset in [-16,0,13]:
                m=dx+offset; n=dy+abs(offset)*.4+rng.uniform(-4,4)
                pine+=poly(pts([(m-17,n+4),(m-6,n-8),(m+5,n-9),(m+18,n+3)]))
    layers['pines']=blur(np.clip(pine,0,1)*9,1.65)
    # Raised circular inner moulding, flat outside margin.
    R=np.hypot(x-512,y-512)
    h=(sum(layers[k] for k in ["horizon","spine","cape","cliff","shore"])**.92)*1.42*smooth((430-R)/155)+(layers["sun"]+layers["pines"]+layers["ferry"]+layers["river"])*smooth((430-R)/18)+3.7*np.exp(-((R-438)/4)**2)+2*np.exp(-((R-451)/2.8)**2)
    svg.extend(['<circle fill="none" cx="512" cy="512" r="438"/>','</svg>'])
    h=blur(h,1.25); h=.05*h/h.max()
    np.save(ROOT/'relief.npy',h); np.savez_compressed(ROOT/'layers.npz',**layers)
    (ROOT/'layers.svg').write_text(''.join(svg))
    Image.fromarray((h*5100).astype('uint8')).save(ROOT/'height.png')
    view=Image.new('L',(1440,480))
    for j,i in enumerate([32,0,8]):
        a=pair(h,i)[0]; im=Image.fromarray((np.clip(a*.9,0,1)**(1/2.2)*255).astype('uint8'))
        view.paste(im.resize((480,480)),(480*j,0))
    view.save(ROOT/'proof.png')


if __name__=='__main__': build()
