"""Five-act silent screening copy. Never interpolate between observations."""
import argparse,json,os
from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont

ROOT=Path('presentation')
D=json.loads(Path('demo/data.js').read_text().split('=',1)[1][:-1])
S=json.loads(Path('results/week1/summary.json').read_text())
gold='#f4ca85'; white='#f5f0e6'; dim='#bad0c5'; bg='#102623'


def cuts():
    return [('烘焙纹理',15),('法线反转',10),('只选一次',12),('遮挡与截面',13),('适用边界',10)]


@lru_cache(None)
def font(size,serif=False):
    return ImageFont.truetype('C:/Windows/Fonts/'+('simsun.ttc' if serif else 'msyh.ttc'),size)


@lru_cache(64)
def plate(name,size=660):
    im=Image.open(Path('demo')/name).convert('RGB')
    if name not in [D['side'],D['section']]:
        k=round(im.width*.05); im=im.crop((k,k,im.width-k,im.height-k))
    return im.resize((size,size),Image.Resampling.LANCZOS)


def keyframe(t):
    im=Image.new('RGB',(1920,1080),bg); draw=ImageDraw.Draw(im)
    def text(x,y,s,z=32,c=white,serif=False,anchor='lm'):
        f=font(z,serif); box=draw.textbbox((x,y),s,font=f,anchor=anchor)
        assert box[0]>=0 and box[2]<1920 and box[3]<1080,(s,box)
        draw.text((x,y),s,font=f,fill=c,anchor=anchor)
    def mid(y,s,z=32,c=white,serif=False): text(960,y,s,z,c,serif,'mm')
    def pair(a,b,left,right,caption):
        for x,p,label in [(248,a,left),(1012,b,right)]:
            im.paste(p,(x,196));text(x+330,902,label,34,gold,False,'mm')
        mid(1000,caption,36)
    def compare(i,r,left,right,caption,swap=False):
        a,b=plate(D['G'][i]),plate(D[r][i])
        if i==32: a=b=Image.blend(a,b,.5)
        pair(b if swap else a,a if swap else b,left,right,caption)
    act=sum(t>=k for k in [15,25,37,50])
    text(84,55,'渡 口   /   只许再开一盏灯',29,gold,True)
    source='Cycles 预渲染' if t<37 else ('解析对照' if t<45 else 'Cycles 斜视与高度截线' if t<50 else '解析实验 · 首周')
    text(1830,55,f'0{act+1}  /  05      {source}',25,dim,False,'rm')
    draw.line((85,103,1835,103),fill='#476159',width=2)
    if t<5:
        mid(146,'哪一幅山水真的有起伏？',48,white,True)
        compare(32,'B','A','B','只能再开一盏灯。两幅作品将同时接受同一束光。')
    elif t<15:
        mid(146,'从右上方，照向山脊',48,white,True)
        if t<10: compare(2,'B','A','B','方位 45°   /   仰角 15°      你选哪一幅？')
        else: compare(2,'B','A   ·   真实浮雕','B   ·   烘焙平面','右图把正光下的明暗印在了平面上。换灯后，山脊没有新的投影。')
    elif t<19:
        mid(146,'再猜一次，这回换一件平面作品',46,white,True)
        compare(32,'N','A','B','如果两幅画的明暗都会变呢？',True)
    elif t<25:
        mid(146,'明暗会动，表面也可能是平的',46,white,True)
        compare(6,'N','A   ·   法线平面','B   ·   真实浮雕','左图改变了每个点的着色方向。请看右图日轮下方的投影。',True)
    elif t<30:
        mid(146,'只看正面，怎样选出一盏灯？',46,white,True)
        front=Image.blend(plate(D['G'][32]),plate(D['N'][32]),.5)
        im.paste(front,(180,196))
        x,y=1348,524; scores=D['algorithm']['scores']; choice=D['algorithm']['lamp']
        for radius in [176,272]:
            draw.ellipse((x-radius,y-radius,x+radius,y+radius),outline='#56716a',width=2)
        for j,l in enumerate(D['lights']):
            r=(272 if j<16 else 176)/(l['x']**2+l['y']**2)**.5
            a,b=x+r*l['x'],y-r*l['y']; w=6+scores[j]/max(scores)*16
            draw.ellipse((a-w,b-w,a+w,b+w),fill=gold if j==choice else dim)
        text(x,y-30,'算法预选',32,white,False,'mm'); text(x,y+35,f'{choice:02} 号灯',44,gold,False,'mm')
        text(510,905,'共享正光参考',34,gold,False,'mm');text(x,905,'圆点大小表示预测分歧',31,dim,False,'mm')
        mid(1000,'从首帧构造八种可能的起伏，预测哪个方向最容易出现遮挡。',36)
    elif t<37:
        mid(146,'算法独立回放   /   只取一次补光',46,white,True)
        compare(D['algorithm']['lamp'],'N','A   ·   法线平面','B   ·   真实浮雕','同一灯位下，右图山谷损失了更多直射光。算法选择 B。',True)
    elif t<45:
        on=t>=41; e=D['evidence'][12]
        mid(146,'只改变光线能否到达表面',46,white,True)
        pair(plate(e['e1' if on else 'e0']),plate(e['e0']),'几何   /   '+('开启' if on else '关闭')+'投射阴影','法线平面',
             '开启遮挡后，山脊挡住了光。平均亮度损失为 2.77%。' if on else '两幅图的法线相同。关闭遮挡，逐像素差值为零。')
    elif t<50:
        mid(146,'换一个视角，看清真实截面',46,white,True)
        pair(plate(D['side']),plate(D['section']),'真实几何   /   斜视','山峰、山腰、水面   /   纵向放大 4 倍','金线记录高度，白线表示平面。这个视角只在揭晓后开放。')
    else:
        mid(209,'复杂的选灯方法，值得吗？',64,white,True)
        for j,(k,label) in enumerate([('fixed','固定灯'),('gradient','梯度法'),('mean','候选分歧')]):
            x=415+545*j; r=S['main'][k]
            text(x,386,label,42,dim,False,'mm')
            text(x,513,format(r['score'],'.2%'),85,gold,False,'mm')
            text(x,618,'选灯中位数  %.1f ms'%r['latency_ms'][0],30,white,False,'mm')
        mid(737,'24 张独立底图   /   1,440 次有噪观测   /   证据不足计半分',32,dim)
        mid(838,'候选分歧比固定灯高 1.25 个百分点，95% 区间为 [−0.035, 3.160]。',37)
        mid(958,'区间跨零，提升尚无定论。能否看到遮挡，取决于形状和灯位。',39,gold)
    return im


if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('--render',action='store_true'); args=parser.parse_args()
    starts=[0,5,10,15,19,25,30,37,41,45,50]
    contact=Image.new('RGB',(1440,1080),bg)
    for j,t in enumerate(starts):
        pic=keyframe(t); contact.paste(pic.resize((480,270)),(480*(j%3),270*(j//3)))
    contact.save(ROOT/'storyboard.png')
    if args.render:
        out=ROOT/'frames';out.mkdir()
        for a,b in zip(starts,starts[1:]+[60]):
            first=out/f'{a*30:05}.png';keyframe(a).save(first)
            for j in range(a*30+1,b*30): os.link(first,out/f'{j:05}.png')
