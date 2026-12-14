"""Offline only. Uses the sealed trial files, never returns data to the worker."""
import argparse,json
from pathlib import Path
import numpy as np
from src.lights import crop
from src.assets import manifest,FAMILIES
from src.policy import METHODS
from experiments.run import frozen,sha,credit,all_lamps


def interval(d):
    if d.shape!=(3,8) or not np.isfinite(d).all(): raise ValueError('24 originals required')
    idx=np.random.default_rng(20261213).integers(0,8,(2000,3,8))
    b=d[np.arange(3)[None,:,None],idx].mean(axis=(1,2))
    return (100*d.mean(),*np.percentile(100*b,[2.5,97.5]))


def summarize(rows):
    yes=[r for r in rows if r['answer']!='?']; n=len(rows)
    return dict(n=n,score=np.mean([r['credit'] for r in rows]),unsupported_rate=1-len(yes)/n,
                decisive_n=len(yes),wrong=sum(r['credit']==0 for r in rows),
                decisive_accuracy=np.mean([r['credit'] for r in yes]) if yes else None,
                latency_ms=np.percentile([r['elapsed_ms'] for r in rows],[50,95]).tolist(),
                fallback_rate=np.mean([r['fallback'] for r in rows]),regret=np.mean([r['regret'] for r in rows]))


def table(rows): return {m:summarize([r for r in rows if r['method']==m]) for m in METHODS}


def tally(root,prefix,gaps,n):
    def read(key): return [json.loads(x) for x in (root/(prefix+key+'.jsonl')).read_text().splitlines()]
    preds=read('predictions'); truth=read('truth'); choices=read('choices')
    assert len(truth)==n and len(preds)==len(choices)==n*6
    assert len(set((r['trial'],r['method']) for r in preds))==n*6
    hashes={}
    for r,choice in zip(preds,choices):
        assert all(r[k]==v for k,v in choice.items()) and r['exposures']==1
        t=truth[r['trial']]; assert t['trial']==r['trial']
        assert hashes.setdefault(t['trial'],r['input_hash'])==r['input_hash']
        r.update(t); r['credit']=credit(r['answer'],t['truth'])
        v=gaps[t['origin'],t['depth']]; r['regret']=max(v)-v[r['lamp']]
    return preds


def scatter(root,by):
    svg=['<svg xmlns="http://www.w3.org/2000/svg" width="840" height="700" font-family="monospace" font-size="15" fill="#162d30"><rect width="100%" height="100%" fill="#faf8f0"/><text x="30" y="32">E2    mean − fixed    /    percentage points</text>']
    for t in range(-30,31,10):
        x=450+8*t
        svg.append(f'<path d="M{x} 68v604" stroke="{("#243734" if t==0 else "#dadad2")}"/><text x="{x-8}" y="60">{t}</text>')
    for j,(key,z) in enumerate(by.items()):
        y=85+25*j; x=450+8*z; color='#a03b24' if z<0 else '#006962'
        svg.append(f'<text x="30" y="{y+5}">{key}</text><path d="M450 {y}H{x}" stroke="{color}" stroke-width="2"/><circle cx="{x}" cy="{y}" r="5" fill="{color}"/><text x="745" y="{y+5}">{z:+.2f}</text>')
    (root/'paired.svg').write_text(''.join(svg)+'</svg>',encoding='utf8')


def main(root):
    cfg=frozen(root); complete=json.loads((root/'complete.json').read_text())
    for k,v in complete['sha256'].items():
        assert sha((root/'frames' if k.endswith('.npy') else root)/k)==v
    tests=[r for r in manifest() if r['split']=='test']; gaps={}; refs=[]
    for row in tests:
        key=row['origin']
        for d in (1,3,6):
            bank=np.load(root/'frames'/f'{key}-{d}.npy'); assert bank.shape==(33,2,256,256) and np.isfinite(bank).all()
            gaps[key,d]=[np.mean(abs(crop(n-g))) for g,n in bank[:32]]
            scores=all_lamps(bank,row['seed'],d)
            refs.append(dict(origin=key,depth=d,expected_random=scores.mean(),best=scores.max(),gap=gaps[key,d],scores=scores.tolist()))
    assert len(gaps)*66==4752
    (root/'oracle.json').write_text(json.dumps(refs,indent=2))
    clean=table(tally(root,'clean-',gaps,72)); rows=tally(root,'',gaps,1440); main=table(rows)
    def grouped(key,values): return {v:table([r for r in rows if r[key]==v]) for v in values}
    by=grouped('origin',[r['origin'] for r in tests]); fam=grouped('family',FAMILIES); dep=grouped('depth',[1,3,6])
    def compare(m):
        return interval(np.array([t['mean']['score']-t[m]['score'] for t in by.values()]).reshape(3,8))
    effect,*ci=compare('fixed'); diffs={k:(v['mean']['score']-v['fixed']['score'])*100 for k,v in by.items()}
    scatter(root,diffs); order=sorted(diffs,key=lambda k:(diffs[k],k)); cases=[order[j] for j in [0,11,23]]
    result=dict(effect_pp=effect,ci95_pp=ci,fixed=cfg['fixed'],clean=clean,main=main,by_family=fam,by_depth=dep,by_origin=by,paired_pp=diffs,cases=cases,
                ablation=compare('positive'),vs_random=compare('random'),random_expectation=np.mean([r['expected_random'] for r in refs]),best_reference=np.mean([r['best'] for r in refs]))
    (root/'summary.json').write_text(json.dumps(result,indent=2,allow_nan=False))
    print(effect,ci,cases,compare('positive'));print(json.dumps(main,indent=2))
    for name,t in [*fam.items(),*dep.items(),*((k,by[k]) for k in cases)]: print(name,[round(t[m]['score'],5) for m in METHODS])


if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('--run',required=True); main(Path('results')/parser.parse_args().run)
