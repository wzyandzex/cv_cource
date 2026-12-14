import numpy as np
import pytest
from src.assets import validate, surface


def test_origin_leak():
    row=dict(origin='rock-1',family='rock',seed=1,split='dev',sha256='a'*64)
    for other in [dict(row,split='test',sha256='b'*64),dict(row,split='test',origin=''),dict(row,split='test',origin='x')]:
        with pytest.raises(ValueError): validate([row,other])


def test_repeat():
    for family in ('rock','groove','noise'):
        h=surface(family,42,128)
        assert h.min()==0 and h.max()==1 and np.array_equal(h,surface(family,42,128))
