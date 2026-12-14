import numpy as np, pytest
from src import policy


def test_policy(monkeypatch):
    a=np.ones((256,256)); b=a.copy(); b[:,:128]=.6
    assert policy.choose(a,a,'mean',7,8)[::2]==(7,True)
    assert policy.choose(a,b,'gradient',7,8)[0]==0
    with pytest.raises(ValueError): policy.choose(a*np.nan,b,'side',7,8)
    calls=[]; f=policy.pair
    def count(h,i):
        calls.append(i); return f(h,i)
    monkeypatch.setattr(policy,'pair',count)
    for name,num in [('mean',256),('positive',128)]:
        calls.clear(); x=policy.choose(a,b,name,7,8)
        assert len(calls)==num
        y=policy.choose(b,a,name,7,8)
        assert x[0]==y[0] and np.array_equal(x[1],y[1])
