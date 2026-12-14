"""Freeze before any test frame is generated. Each run has a fresh directory."""
import argparse,hashlib,json,time,os
from pathlib import Path
from contextlib import ExitStack
import numpy as np
from src.assets import manifest,original
from src.lights import lights,crop
from src.optics import pair
from src.policy import METHODS
from src.observe import Shot,Worker,judge
from experiments.controls import check


def schedule(rows,split):
    for row in rows:
        if row['split']==split:
            for depth in (1,3,6):
                for rep in range(20): yield row['origin'],depth,rep,'AB'[rep%2]


def credit(answer,truth):
    if truth not in ('A','B') or answer not in ('A','B','?'): raise ValueError('label')
    return .5 if answer=='?' else float(answer==truth)


def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def sources():
    files=[Path('src')/(f+'.py') for f in ['__init__','lights','optics','assets','observe','policy','worker']]
    files+=list(map(Path,['experiments/run.py','experiments/controls.py','experiments/split.json','experiments/protocol.json','results/controls.json','results/requirements-lock.txt']))
    return {p.as_posix():sha(p) for p in files}


def dump(path,obj):
    with path.open('x',encoding='utf8') as out: json.dump(obj,out,allow_nan=False,indent=2)


def write(file,obj):
    data=json.dumps(obj,allow_nan=False)+chr(10)
    if file.write(data)!=len(data): raise IOError('short write')
    file.flush()


def frames(row,depth):
    h=original(row)*(depth/100)
    bank=np.stack([pair(h,i)[:2] for i in range(33)])
    if not np.array_equal(*bank[32]): raise ValueError('front leakage')
    return bank


def observe(bank,seed,d,r,lamp,truth,clean=False):
    images=bank[lamp]
    if not clean:
        images=[a+np.random.default_rng([20261213,seed,d,r,lamp,j]).normal(0,.01,a.shape) for j,a in enumerate(images)]
    return images if truth=='A' else images[::-1]


def all_lamps(bank,seed,d):
    scores=np.zeros(32)
    for i in range(32):
        for r in range(20):
            truth='AB'[r%2]; images=observe(bank,seed,d,r,i,truth)
            scores[i]+=credit(judge(*images,.01)[0],truth)
    return scores/20


def dev(path):
    path.mkdir(); hashes=sources(); controls=json.load(open('results/controls.json'))['maxima']
    if max(controls['e0'],controls['e1'])>1e-6 or controls['delta']>.01: raise ValueError('controls')
    devrows=[r for r in manifest() if r['split']=='dev']; scores=[]; checks={}
    for row in devrows:
        print('dev',row['origin'],flush=True)
        if row['seed']%1000==0:
            checks[row['origin']]=check(original(row)*.03)
            if max(v['delta'] for v in checks[row['origin']])>.01: raise ValueError('step')
        for d in (1,3,6): scores.append(all_lamps(frames(row,d),row['seed'],d))
    fixed=int(np.argmax(np.round(np.mean(scores,axis=0),12)))
    if hashes!=sources(): raise ValueError('source drift')
    dump(path/'dev-checks.json',checks); dump(path/'dev-scores.json',np.array(scores).tolist())
    config=dict(sources=hashes,fixed=fixed,calibration=lights().tolist(),scores=np.mean(scores,axis=0).tolist(),protocol=json.load(open('experiments/protocol.json')))
    dump(path/'freeze.json',config); (path/'freeze.sha256').write_text(sha(path/'freeze.json'))
    print('frozen',fixed,flush=True)
    pilot=path/'pilot'; pilot.mkdir(); batch(pilot,devrows[:1],fixed,False)


def frozen(path):
    if sha(path/'freeze.json')!=(path/'freeze.sha256').read_text(): raise ValueError('freeze')
    cfg=json.loads((path/'freeze.json').read_text())
    if cfg['sources']!=sources() or cfg['protocol']['methods']!=list(METHODS): raise ValueError('source')
    return cfg


def batch(path,rows,fixed,save_cache):
    hashes=sources(); cache=path/'frames'; cache.mkdir(); artifacts={}; counts=[0,0]
    with ExitStack() as stack:
        files={(c,k):stack.enter_context((path/(p+k+'.jsonl')).open('x',encoding='ascii')) for c,p in enumerate(['','clean-']) for k in ['predictions','choices','truth']}
        worker=stack.enter_context(Worker()); warm=np.random.default_rng(4).random((256,256))
        for method in METHODS: worker.ask(warm,warm,method,fixed,0)
        start=time.perf_counter()
        for j,row in enumerate(rows):
            seed=row['seed']; origin=row['origin']
            for d in (1,3,6):
                bank=frames(row,d)
                if save_cache:
                    p=cache/f'{origin}-{d}.npy'; np.save(p,bank); artifacts[p.name]=sha(p)
                for clean in [1,0]:
                    for r in range(1 if clean else 20):
                        truth='AB'[r%2]; trial=counts[clean]; counts[clean]+=1
                        def fetch(i): return observe(bank,seed,d,r,i,truth,clean)
                        a,b=fetch(32); input_hash=hashlib.sha256(a.tobytes()+b.tobytes()).hexdigest()
                        draw=int(np.random.default_rng([1701,seed,d,r,clean]).integers(32))
                        for method in METHODS:
                            result=worker.ask(a,b,method,fixed,draw)
                            rowout=dict(trial=trial,method=method,input_hash=input_hash,**result)
                            shot=Shot(fetch); write(files[clean,'choices'],rowout)
                            answer,s=judge(*shot.take(result['lamp']),0 if clean else .01)
                            write(files[clean,'predictions'],dict(**rowout,exposures=int(shot.used),answer=answer,s=s))
                        write(files[clean,'truth'],dict(trial=trial,origin=origin,family=row['family'],depth=d,rep=r,truth=truth,seed=seed))
            print(j+1,'/',len(rows),round(time.perf_counter()-start,2),'seconds',flush=True)
    seconds=time.perf_counter()-start
    if hashes!=sources() or counts!=[60*len(rows),3*len(rows)]: raise ValueError('batch')
    for (c,k),file in files.items():
        p=Path(file.name); entries=[json.loads(x) for x in p.read_text().splitlines()]
        if k=='truth':
            if [i['trial'] for i in entries]!=list(range(counts[c])): raise ValueError(k)
        else:
            if [(i['trial'],i['method']) for i in entries]!=[(t,m) for t in range(counts[c]) for m in METHODS]: raise ValueError(k)
            if k=='predictions' and any(i['exposures']!=1 or i['lamp'] not in range(32) for i in entries): raise ValueError('budget')
        artifacts[p.name]=sha(p)
    dump(path/'complete.json',dict(trials=counts,seconds=seconds,sha256=artifacts))


if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('--run',required=True); parser.add_argument('--stage',choices=['dev','test'],required=True)
    a=parser.parse_args(); path=Path('results')/a.run
    if a.stage=='dev': dev(path)
    else:
        cfg=frozen(path)
        if not (path/'pilot/complete.json').exists(): raise ValueError('no pilot')
        batch(path,[r for r in manifest() if r['split']=='test'],cfg['fixed'],True)
