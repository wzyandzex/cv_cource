import json
from pathlib import Path
import numpy as np
from src.optics import pair
from src.lights import crop


def check(h):
    rows=[]
    for i in range(33):
        a,b,_=pair(h,i,False)
        g,n,v=pair(h,i)
        u=pair(h,i,step=.25)[2]
        rows.append(dict(lamp=i,e0=float(abs(a-b).max()),e1=float(abs(n-g-n*(~v)).max()),
                         delta=float(crop(v!=u).mean()),blocked=int(crop(~v).sum())))
    return rows


if __name__=='__main__':
    h=np.zeros((64,64)); h[32,:]=.05
    result={k:check(h*x) for k,x in [('flat',0),('ridge',1),('shallow',1e-5)]}
    for i,sign in [(4,1),(12,-1)]:
        v=pair(h,i)[2]
        assert v[32-sign*4,30] and not v[32+sign*4,30]
    top={key:max(r[key] for rows in result.values() for r in rows) for key in ['e0','e1','delta']}
    print(top)
    Path('results/controls.json').write_text(json.dumps(dict(maxima=top,rows=result),indent=2))
    assert top['delta']<=.01 and max(top['e0'],top['e1'])<=1e-6
