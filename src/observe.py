import base64,json,os,shutil,subprocess,sys,tempfile,threading
from pathlib import Path
import numpy as np
from .lights import crop


class Shot:
    def __init__(self,fetch):
        self._fetch=fetch; self.used=False; self._lock=threading.Lock()

    def take(self,i):
        with self._lock:
            if self.used: raise RuntimeError('spent')
            if type(i)!=int or i not in range(32): raise ValueError('lamp')
            self.used=True
        return self._fetch(i)


def judge(a,b,sigma):
    if a.shape!=b.shape or a.ndim!=2 or not a.size or not np.isfinite([a,b]).all() or not np.isfinite(sigma) or sigma<0:
        raise ValueError('invalid observation')
    d=crop(b-a); s=float(d.mean()); tau=max(1e-6,3*sigma*np.sqrt(2/d.size))
    return ('?' if abs(s)<=tau else ('A' if s>0 else 'B')),s


def encode(a): return base64.b64encode(a.astype('<f8',copy=False).tobytes()).decode('ascii')


class Worker:
    def __enter__(self):
        self.temp=tempfile.TemporaryDirectory(dir=Path('.tools').resolve()); root=Path(self.temp.name)
        (root/'src').mkdir()
        for name in ('__init__','lights','optics','policy','worker'):
            shutil.copyfile(Path(__file__).with_name(name+'.py'),root/'src'/(name+'.py'))
        env={k:v for k,v in os.environ.items() if k.upper() not in ['PYTHONPATH','PYTHONHOME','NUMBA_CACHE_DIR']}
        self.p=subprocess.Popen([sys.executable,'-s','-m','src.worker'],cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE,env=env)
        return self

    def ask(self,a,b,method,fixed,draw):
        q=dict(a=encode(a),b=encode(b),method=method,fixed=fixed,draw=draw)
        self.p.stdin.write((json.dumps(q)+chr(10)).encode()); self.p.stdin.flush()
        r=json.loads(self.p.stdout.readline())
        if set(r)!={'lamp','scores','fallback','elapsed_ms'} or len(r['scores'])!=32 or not np.isfinite(r['scores']).all():
            raise ValueError('invalid response')
        return r

    def __exit__(self,*args):
        self.p.stdin.close(); code=self.p.wait(); self.p.stdout.close(); self.temp.cleanup()
        if code and not args[0]: raise RuntimeError('worker failed')
