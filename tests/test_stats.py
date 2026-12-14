import numpy as np,pytest
from experiments.stats import interval


def test_units():
    assert np.allclose(interval(np.full((3,8),.05)),[5,5,5])
    with pytest.raises(ValueError): interval(np.ones((3,480)))
