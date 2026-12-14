import numpy as np


def lights():
    phi = np.deg2rad(np.arange(32) % 16 * 22.5)
    alt = np.deg2rad(np.repeat([15, 35], 16))
    v = np.column_stack((np.cos(alt)*np.cos(phi), np.cos(alt)*np.sin(phi), np.sin(alt)))
    v[np.abs(v) < 1e-14] = 0
    return np.vstack((v, [0., 0., 1.]))


def crop(a):
    if a.ndim < 2 or a.shape[0] != a.shape[1]:
        raise ValueError('square frame required')
    k = round(len(a)*.05)
    return a[k:-k,k:-k] if k else a
