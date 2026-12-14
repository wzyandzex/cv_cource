"""Post-run E0 and assertion checks for every cached condition."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from src.assets import manifest,original
from src.observe import judge
from src.optics import pair
from src.lights import crop
from experiments.run import frozen,sha


def main():
    root=Path('results/week1'); frozen(root)
    report={'zero':0.,'identity':0.,'e0_unknown':0,'base_frames':0,'hero':0,'mask_delta':0.}
    for r in manifest():
        if r['split']!='test':continue
        for d in (1,3,6):
            h=original(r)*(d/100); bank=np.load(root/'frames'/f"{r['origin']}-{d}.npy")
            for i,(g,n) in enumerate(bank):
                a,b,_=pair(h,i,False); g2,n2,v=pair(h,i)
                if not np.array_equal(g,g2) or not np.array_equal(n,n2):raise ValueError('cache mismatch')
                report['base_frames']+=2
                report['zero']=max(report['zero'],float(abs(a-b).max()))
                report['identity']=max(report['identity'],float(abs(n-g-n*(~v)).max()))
                report['e0_unknown']+=int(judge(a,b,0)[0]=='?')
                if r['audit'] and d==3:
                    report['mask_delta']=max(report['mask_delta'],float(crop(v!=pair(h,i,step=.25)[2]).mean()))
    assert report['base_frames']==4752 and report['zero']<=1e-6 and report['identity']<=1e-6
    assert report['e0_unknown']==2376 and report['mask_delta']<=.01
    hero=Path('renders/hero'); m=json.loads((hero/'manifest.json').read_text())
    assert max(m['mae'].values())<=.01
    for key,rec in m['frames'].items():
        for ext,digest in zip(['.exr','.png','.npy'],rec['sha256']): assert sha(hero/(key+ext))==digest
        report['hero']+=int(key[:2] in ['G/','N/','B/'])
    assert report['hero']==99
    data=json.loads(Path('demo/data.js').read_text().split('=',1)[1][:-1])
    paths=sum([data[k] for k in 'GNB'],[])+[data['side'],data['section']]
    paths.extend(e[k] for e in data['evidence'] for k in ['e0','e1','diffN','diffB'])
    assert len(paths)==len(set(paths))==229
    for p in paths:
        with Image.open(Path('demo')/p) as im: im.load()
    report['offline_images']=len(paths)
    (root/'verification.json').write_text(json.dumps(report,indent=2)); print(report)


if __name__=='__main__': main()
