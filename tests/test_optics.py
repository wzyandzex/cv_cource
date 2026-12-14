import numpy as np
import pytest
from src.optics import pair, visible
from src.lights import lights


def test_ridge():
    h=np.zeros((64,64)); h[32,:]=.05
    for i in range(33):
        g,n,_=pair(h,i,False)
        assert np.max(abs(g-n))<=1e-6
    g,n,v=pair(h,4)
    assert not v[36,30] and v[28,30] and g[36,30]<n[36,30]
    assert not pair(h,12)[2][28,30]
    assert pair(h*0,0)[2].all() and pair(h*1e-5,4)[2].all()
    assert pair(h,32)[2].all()


def test_ref():
    h=np.random.default_rng(12).random((16,16))*.09
    for i,l in enumerate(lights()):
        expected=[[visible(h,r,c,l,.5) for c in range(16)] for r in range(16)]
        np.testing.assert_array_equal(pair(h,i)[2],expected)


def test_reject():
    h=np.zeros((8,8))
    for x,i,t in [(h,33,.5),(h,True,.5),(h,3,0),(h,0,np.nan),(h[:3],0,.5),(h+np.inf,2,.5)]:
        with pytest.raises(ValueError): pair(x,i,step=t)
