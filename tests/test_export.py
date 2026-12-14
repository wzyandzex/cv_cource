import numpy as np
from src.export import encode
from src.optics import pair


def test_encode():
    h=np.indices((32,32))[0]/3200
    rgb,b=encode(h)
    assert (rgb[...,1]>.5).all() and np.allclose(b,pair(h,32)[0])
    assert np.allclose(np.linalg.norm(rgb*2-1,axis=-1),1)
