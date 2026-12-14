"""All methods see only the two frontal frames and calibration."""
import numpy as np
from scipy.ndimage import gaussian_filter,zoom
from .lights import crop,lights
from .optics import pair

METHODS=('random','side','fixed','gradient','mean','positive')


def proxies(x,positive=False):
    result=[]
    for scale in (2,6):
        z=gaussian_filter(x,scale); lo,hi=np.percentile(z,[5,95])
        if hi-lo<.001: return []
        u=zoom(np.clip((z-lo)/(hi-lo),0,1),64/len(x),order=1)
        for v in ([u] if positive else [u,1-u]):
            result.extend([v*.02,v*.05])
    return result


def choose(a,b,method,fixed,draw):
    if a.shape!=(256,256) or b.shape!=a.shape or not np.isfinite([a,b]).all(): raise ValueError('frame')
    if any(type(i)!=int or i not in range(32) for i in [fixed,draw]): raise ValueError('lamp')
    static={'side':0,'fixed':fixed,'random':draw}
    if method in static:
        i=static[method]; return i,np.eye(32)[i],False
    if method not in METHODS: raise ValueError('method')
    x=crop((a+b)/2); fields=proxies(x,method=='positive')
    if not fields: return fixed,np.zeros(32),True
    if method=='gradient':
        dy,dx=np.gradient(x); d=np.stack([dx.ravel(),-dy.ravel()]); axis=np.linalg.eigh(d@d.T)[1][:,-1]
        scores=np.r_[np.round(abs(lights()[:16,:2]@axis),12),np.zeros(16)]
    else:
        scores=np.zeros(32)
        for h in fields:
            for i in range(32):
                g,n,_=pair(h,i); scores[i]+=np.mean(abs(n-g))/len(fields)
    return int(np.argmax(scores)),scores,False
