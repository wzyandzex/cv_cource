"""Read-only second implementation. Uses neither scorer nor policy to compute metrics."""
import json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

R=Path('results/week1')


def read(p): return [json.loads(x) for x in (R/p).read_text().splitlines()]


def verify(prefix):
    clean=bool(prefix); per=1 if clean else 20
    labels=read(prefix+'truth.jsonl'); predictions=read(prefix+'predictions.jsonl'); choices=read(prefix+'choices.jsonl')
    expected=['random','side','fixed','gradient','mean','positive']
    assert len(predictions)==len(choices)==6*len(labels)==6*72*per
    summary=json.loads((R/'summary.json').read_text())
    delta=[]; case=None
    for j,t in enumerate(labels):
        r=j%per; assert t['rep']==r and t['trial']==j and t['truth']=='AB'[r%2]
        if not r:
            a=np.load(R/'frames'/f"{t['origin']}-{t['depth']}.npy")
            assert a.shape==(33,2,256,256) and np.array_equal(a[32,0],a[32,1])
        def get(i):
            pair=a[i].copy()
            if not clean:
                for k in range(2):
                    prng=np.random.default_rng([20261213,t['seed'],t['depth'],r,i,k])
                    pair[k]+=prng.normal(0,.01,(256,256))
            return pair[::-1] if r%2 else pair
        raw=get(32); h=hashlib.sha256(raw.astype('<f8').tobytes()).hexdigest()
        score={}; saved={}
        for pos,m in enumerate(expected):
            p=predictions[6*j+pos]; c=choices[6*j+pos]
            assert p['input_hash']==h and p['method']==m and p['trial']==j and p['exposures']==1
            assert p==dict(c,exposures=1,s=p['s'],answer=p['answer'])
            i=p['lamp']; assert i in range(32) and (p['fallback'] or np.argmax(p['scores'])==i)
            if m=='fixed': assert i==12
            if i not in saved: saved[i]=get(i)
            aa,bb=saved[i][:,13:-13,13:-13]
            s=float(bb.mean()-aa.mean()); threshold=.000001 if clean else .03*2**.5/230
            answer='?' if abs(s)<=threshold else ('A' if s>0 else 'B')
            assert abs(s-p['s'])<1e-12 and answer==p['answer']
            score[m]=.5 if answer=='?' else int(answer==t['truth'])
            if m=='mean' and score[m]==0 and not clean:
                gt=(a[i,1]-a[i,0])[13:-13,13:-13]
                case=dict(**t,lamp=i,threshold=threshold,s=s,actual_loss=float(gt.mean()),predicted=p['scores'][i])
                illustrate(raw,gt,i,case)
        delta.append(score['mean']-score['fixed'])
    if not clean:
        grouped=np.array(delta).reshape(24,60).mean(axis=1)*100
        for j,v in enumerate(grouped): assert abs(v-summary['paired_pp'][labels[60*j]['origin']])<1e-6
        assert abs(grouped.mean()-summary['effect_pp'])<1e-6
        result=dict(first=labels[0]['origin'],first_sum=sum(delta[:60]),first_pp=grouped[0],effect_pp=grouped.mean(),case=case)
        (R/'recheck.json').write_text(json.dumps(result,indent=2));print(result)
    print('Recomputed',len(predictions),'judgments')


def illustrate(raw,gt,i,case):
    from src.policy import proxies
    from src.optics import pair
    from src.lights import crop
    fields=proxies(crop(raw.mean(0)))
    predicted=np.mean([n-g for g,n,_ in (pair(z,i) for z in fields)],axis=0)
    assert abs(predicted.mean()-case['predicted'])<1e-9
    case.update(predicted_peak=float(predicted.max()),actual_peak=float(gt.max()))
    board=Image.new('RGB',(1180,494),'#102623'); draw=ImageDraw.Draw(board)
    f=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',22)
    for j,(im,name) in enumerate([(crop(raw.mean(0)),'正光均值'),(predicted,'代理预测损失'),(gt,'真实无噪声损失')]):
        x=22+388*j
        board.paste(Image.fromarray(np.uint8(np.clip(im,0,1)*255)).resize((356,356),Image.Resampling.NEAREST),(x,68))
        draw.text((x,17),name,font=f,fill='#f4ca85')
    draw.text((22,444),'groove-2006   /   1%   /   #612   /   灯 01      亮度均按 0–1 显示，未逐图拉伸',font=f,fill='white')
    board.save(R/'failure.png')


if __name__=='__main__':
    verify('clean-');verify('')
