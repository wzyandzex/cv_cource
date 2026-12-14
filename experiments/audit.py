import argparse,json
from pathlib import Path
import numpy as np
from src.assets import manifest,original
from src.lights import crop
from src.optics import pair
from experiments.run import sha


def overlap(a,b):
    x=a>.02; y=b>.02; union=np.count_nonzero(x|y)
    return float(np.count_nonzero(x&y)/union) if union else None


def main(path):
    seen=set(); records=[]
    lines=['# E4 独立抽检','','三张预定底图各取 3% 高度。Cycles 的 EXR 解码为线性数组，以同场白板归一化，四周各剪 5%。两条路径均以 N−G > 0.02 标记遮挡证据。空并集不定义 IoU。','','|来源|灯号|首帧 MAE 或侧光 MAE|交并比|解析像素|Cycles 像素|','|---|---:|---:|---:|---:|---:|']
    for row in manifest():
        if not row['audit']: continue
        origin=row['origin']; folder=Path('renders/audit')/origin; h=original(row)*.03
        m=json.loads((folder/'manifest.json').read_text()); assert m['config']['origin']==origin
        def load(key):
            for ext,code in zip(['.exr','.png','.npy'],m['frames'][key]['sha256']):
                p=(folder/key).with_suffix(ext); assert p.stat().st_size>0 and sha(p)==code
            a=np.load(folder/(key+'.npy')); assert a.shape==(256,256) and np.isfinite(a).all()
            return crop(a)
        white=load('white').mean(); assert abs(white-.9)<.001
        for i in [32,0,4,8,12,16,20,24,28]:
            a,b=[load(f'{rep}/{i:02}')/white for rep in 'GN']; g,n,_=pair(h,i)
            seen.update((origin,rep,i) for rep in 'GN'); x=crop(n-g); y=b-a; j=overlap(x,y)
            err=float(abs(y).mean()); nx=int((x>.02).sum()); ny=int((y>.02).sum())
            records.append(dict(origin=origin,lamp=i,mae=err,iou=j,analytic=nx,cycles=ny))
            value='不适用' if j is None else f'{j:.4f}'
            lines.append(f'|{origin}|{i}|{err:.6f}|{value}|{nx}|{ny}|')
    assert len(seen)==54
    lines+=['','侧光 MAE 指 Cycles 两种表示的差值。阴影轮廓还受几何插值、像素过滤和着色法线处理影响。抽检不进入主表。']
    (path/'audit.md').write_text(chr(10).join(lines),encoding='utf8'); (path/'audit.json').write_text(json.dumps(records,indent=2))
    print(*lines,sep=chr(10))


if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--run',required=True); main(Path('results')/p.parse_args().run)
