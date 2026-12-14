"""Seeded families, with one immutable lineage per original."""
import hashlib,json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter

FAMILIES=('rock','groove','noise')


def digest(a): return hashlib.sha256(a.astype('<f8').tobytes()).hexdigest()


def generate(family,seed,n):
    rng=np.random.default_rng(seed); y,x=np.mgrid[0:n,0:n]/n-.5
    angle=rng.uniform(0,np.pi); c,s=np.cos(angle),np.sin(angle)
    u,v=x*c+y*s,y*c-x*s
    meta=dict(rotation=float(angle))
    if family=='rock':
        h=np.zeros_like(x); meta['ridges']=[]
        for pos in np.linspace(-.35,.33,5):
            a,b,w,f,p,t=rng.uniform([-.04,-.3,.012,8,0,.3],[.04,.3,.061,24,6.28,1])
            ridge=pos+a+.045*np.sin(u*f+p)-.12*np.exp(-((u-b)/.12)**2)
            h+=t*np.exp(-((v-ridge)/w)**2)
            meta['ridges'].append([pos+a,b,w,f,p,t])
        freq=rng.uniform(95,180); meta['waves']=freq
        h+=.067*(1+np.sin(freq*v+1.5*np.cos(12*u)))*np.exp(-((v-.36)/.13)**2)
    elif family=='groove':
        f,g,fan,p=rng.uniform([21,14,-.65,0],[73,52,.65,6.28]); meta['frequencies']=[f,g,fan,p]
        h=np.sin(f*(u+fan*v*v)+p)+.35*np.cos(g*(.6*u+v))
    elif family=='noise':
        scale=rng.uniform(2.6,9); meta['sigma256']=scale
        h=gaussian_filter(rng.normal(size=(n,n)),scale*n/256)
    else: raise ValueError(family)
    meta['peak_rc']=list(map(int,np.unravel_index(np.argmax(h),h.shape)))
    return (h-h.min())/np.ptp(h),meta


def surface(family,seed,n): return generate(family,seed,n)[0]


def validate(rows):
    for key in ('origin','sha256'):
        vals=[r.get(key) for r in rows]
        if not all(vals) or len(set(vals))!=len(vals): raise ValueError(key)
    for r in rows:
        if r['family'] not in FAMILIES or r['origin']!=f"{r['family']}-{r['seed']}" or len(r['sha256'])!=64:
            raise ValueError('lineage')


def manifest():
    rows=json.loads(Path('experiments/split.json').read_text()); validate(rows)
    expected=[(family,1000*f+j,'dev' if j<4 else 'test',j==4) for f,family in enumerate(FAMILIES,1) for j in range(12)]
    if [(r['family'],r['seed'],r['split'],r['audit']) for r in rows]!=expected: raise ValueError('split')
    return rows


def original(row):
    h=surface(row['family'],row['seed'],256)
    if digest(h)!=row['sha256']: raise ValueError('original changed')
    return h


if __name__=='__main__':
    rows=[]
    for f,family in enumerate(FAMILIES,1):
        for j in range(12):
            seed=1000*f+j; h,m=generate(family,seed,256)
            rows.append(dict(origin=f'{family}-{seed}',family=family,seed=seed,split='dev' if j<4 else 'test',audit=j==4,sha256=digest(h),params=m))
    validate(rows)
    with open('experiments/split.json','x') as out: json.dump(rows,out,indent=2)
    print(len(manifest()),'originals')
