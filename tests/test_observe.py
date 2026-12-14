import numpy as np, pytest
from src.observe import Shot,judge,Worker
from src.worker import respond


def test_once():
    x=np.ones((32,32)); y=x*.8; shot=Shot(lambda i:(x,y))
    for i in (False,32,-1,.2):
        with pytest.raises(ValueError): shot.take(i)
    shot.take(0)
    with pytest.raises(RuntimeError): shot.take(1)
    assert [judge(a,b,.01)[0] for a,b in [(x,y),(y,x),(x,x)]]==['B','A','?']
    shot=Shot(lambda i:1/0)
    with pytest.raises(ZeroDivisionError): shot.take(1)
    with pytest.raises(RuntimeError): shot.take(2)


def test_isolation():
    with pytest.raises(ValueError): respond(dict(a='',b='',method='fixed',draw=0,fixed=1,label='A'))
    a=np.random.default_rng(52).random((256,256)); bank={i:a for i in range(32)}; labels=['A','B']
    with Worker() as worker:
        first=worker.ask(a,a,'mean',7,8)
        bank[(first['lamp']+1)%32]=a*0; labels.reverse()
        again=worker.ask(a,a,'mean',7,8)
        for field in ('lamp','scores','fallback'): assert first[field]==again[field]
