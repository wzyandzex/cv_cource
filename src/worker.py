import base64,json,sys,time
import numpy as np
from .policy import choose


def decode(value):
    return np.frombuffer(base64.b64decode(value,validate=True),dtype='<f8').reshape(256,256)


def respond(q):
    if set(q)!={'a','b','method','fixed','draw'}: raise ValueError('fields')
    a,b=decode(q['a']),decode(q['b']); start=time.perf_counter()
    i,s,f=choose(a,b,q['method'],q['fixed'],q['draw'])
    return dict(lamp=i,scores=s.tolist(),fallback=f,elapsed_ms=1000*(time.perf_counter()-start))


if __name__=='__main__':
    for line in sys.stdin:
        print(json.dumps(respond(json.loads(line)),allow_nan=False),flush=True)
