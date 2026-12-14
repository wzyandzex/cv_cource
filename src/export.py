import argparse,json
from pathlib import Path
import numpy as np
from src.assets import manifest,original,digest
from src.lights import lights
from src.optics import pair


def encode(h):
    dr,dc=np.gradient(h,1/len(h)); v=np.stack([-dc,dr,np.ones_like(h)],-1)
    return .5+.5*v/np.linalg.norm(v,axis=-1,keepdims=True),pair(h,32)[0]


def export(name):
    root=Path('scenes/jobs'); root.mkdir(exist_ok=True)
    jobs=[]
    if name=='hero': data=[('hero',np.load('assets/hero/relief.npy'))]
    else: data=[(r['origin'],original(r)*.03) for r in manifest() if r['audit']]
    for origin,h in data:
        normal,bake=encode(h); path=root/(origin+'.npz')
        np.savez(path,h=h,normal=normal,bake=bake)
        jobs.append(dict(origin=origin,source=str(path),sha256=digest(h)))
    (root/(name+'.json')).write_text(json.dumps(dict(name=name,jobs=jobs,lights=lights().tolist()),indent=2))


if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('--set',choices=['hero','audit'],required=True)
    export(parser.parse_args().set)
