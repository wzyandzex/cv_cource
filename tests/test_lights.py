import numpy as np

def test_lights():
    from src.lights import lights,crop
    v=lights()
    assert v.shape==(33,3) and len(np.unique(v,axis=0))==33
    assert np.allclose(np.linalg.norm(v,axis=1),1)
    assert np.allclose(v[32],[0,0,1]) and v[4,1]>0 and v[16,2]>v[0,2]
    assert crop(np.zeros((256,256))).shape==(230,230)
