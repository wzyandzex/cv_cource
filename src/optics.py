"""World units are image widths. Rays travel in pixel steps in the XY plane."""
import numpy as np
from numba import njit
from .lights import lights

L=lights()


def visible(h,r,c,l,step):
    n=len(h); q=np.hypot(*l[:2]); t=step
    if q<1e-12: return True
    # Include every cell boundary so a narrow crest cannot fall between steps.
    sx,sy=[q/abs(x) if x else np.inf for x in l[:2]]
    tx,ty,regular=sx,sy,step
    while True:
        t=min(tx,ty,regular)
        if tx<=t: tx+=sx
        if ty<=t: ty+=sy
        if regular<=t: regular+=step
        y=r-t*l[1]/q; x=c+t*l[0]/q
        if not (0<=x<n-1 and 0<=y<n-1): return True
        j=int(y); k=int(x); a=y-j; b=x-k
        z=(1-a)*((1-b)*h[j,k]+b*h[j,k+1])+a*((1-b)*h[j+1,k]+b*h[j+1,k+1])
        if z>h[r,c]+t*l[2]/(n*q)+1e-8: return False


@njit(cache=True)
def mask(h,l,step):
    n=len(h); q=np.hypot(l[0],l[1]); v=np.ones(h.shape,np.bool_)
    if q<1e-12: return v
    cap=h.max(); dx=l[0]/q; dy=-l[1]/q; dz=l[2]/(n*q)
    sx=1/abs(dx) if dx else np.inf
    sy=1/abs(dy) if dy else np.inf
    for r in range(n):
        for c in range(n):
            tx,ty,regular=sx,sy,step
            while True:
                t=min(tx,ty,regular)
                if h[r,c]+t*dz>=cap: break
                if tx<=t: tx+=sx
                if ty<=t: ty+=sy
                if regular<=t: regular+=step
                y=r+t*dy; x=c+t*dx
                if not (0<=x<n-1 and 0<=y<n-1): break
                j=int(y); k=int(x); a=y-j; b=x-k
                z=(1-a)*((1-b)*h[j,k]+b*h[j,k+1])+a*((1-b)*h[j+1,k]+b*h[j+1,k+1])
                if z>h[r,c]+t*dz+1e-8:
                    v[r,c]=False
                    break

    return v


def pair(h,i,shadows=True,step=.5):
    h=np.asarray(h,dtype=np.float64)
    if (h.ndim!=2 or len(h)<3 or h.shape[1]!=len(h) or not np.isfinite(h).all()
        or not np.isfinite(step) or step<=0 or type(i)!=int or i not in range(33)):
        raise ValueError('invalid surface, lamp or step')
    dr,dc=np.gradient(h,1/len(h)); l=L[i]
    n=np.maximum(0,(-dc*l[0]+dr*l[1]+l[2])/np.sqrt(1+dc*dc+dr*dr))
    v=mask(h,l,float(step)) if shadows else np.ones_like(h,bool)
    return n*v,n,v
