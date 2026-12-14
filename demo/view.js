'use strict';
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const canvases=all('canvas'), labels=[$('#aLabel'),$('#bLabel')], dial=$('#dial');
const guide=$('#guide'), confirmBtn=$('#confirm');
let phase='loading',round=0,order,frames,selected=2,userLamp,kind,mode,serial=0,correct;
const angle=i=>SHOW.lights[i].phi+'° / '+SHOW.lights[i].alt+'°';
const put=(sel,text)=>$(sel).textContent=text;
function panel(name){
  for(const id of ['controls','answers','review','retry']) $('#'+id).hidden=id!==name;
}
function clear(){
  canvases.forEach(c=>c.getContext('2d').clearRect(0,0,1024,1024));
  labels.forEach(t=>t.textContent='');
}
function fail(){
  phase='error'; serial++; clear(); panel('retry'); confirmBtn.disabled=true;
  put('#title','本轮已停止'); put('#hint','图片缺失或无法解码。请检查演示文件夹后重新载入。');
}
function image(path){const i=new Image(); i.src=path; return i}
function draw(images,region=[.05,.05,.90]){
  const [x,y,w]=region;
  for(let j=0;j<2;j++){
    const ctx=canvases[j].getContext('2d'), im=images[j], n=im.naturalWidth||im.width;
    ctx.clearRect(0,0,1024,1024);
    ctx.drawImage(im,n*x,n*y,n*w,n*w,0,0,1024,1024);
  }
}
function setLamp(i){
  if(!['pick','explore','loading'].includes(phase))return;
  selected=i; const l=SHOW.lights[i];
  all('.lamp').forEach((b,j)=>{b.setAttribute('aria-pressed',j===i);b.tabIndex=j===i?0:-1});
  put('#number','灯号 '+String(i).padStart(2,'0'));
  put('#phi',l.phi+'°');put('#alt',l.alt+'°');
  $('.hand').style.cssText='width:'+(i<16?44:30)+'%;transform:rotate('+(-l.phi)+'deg)';
  if(phase==='explore'){draw(frames.map(g=>g[i]));put('#source','Cycles · 自由换灯　'+angle(i))}
}
function initDial(){
  SHOW.lights.forEach((l,i)=>{
    const b=document.createElement('button'), k=(i<16?44:30)/Math.hypot(l.x,l.y);
    b.className=i<16?'lamp low':'lamp'; b.style.left=50+l.x*k+'%'; b.style.top=50-l.y*k+'%';
    b.title='灯 '+i+' · '+angle(i); b.setAttribute('aria-label',b.title);
    b.onclick=()=>setLamp(i);
    b.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();confirmBtn.click();return}
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();
      const next=e.key==='ArrowUp'?16+i%16:e.key==='ArrowDown'?i%16:i-i%16+(i+(e.key==='ArrowLeft'?1:15))%16;
      setLamp(next);all('.lamp')[next].focus();
    };
    dial.append(b);
  });
  function point(e){
    const buttons=all('.lamp');
    const distances=buttons.map(b=>{const r=b.getBoundingClientRect();return Math.hypot(r.x+r.width/2-e.clientX,r.y+r.height/2-e.clientY)});
    const d=Math.min(...distances); if(d<dial.clientWidth*.19)setLamp(distances.indexOf(d));
  }
  dial.onpointerdown=e=>{if(e.button===0){dial.setPointerCapture(e.pointerId);point(e)}};
  dial.onpointermove=e=>{if(dial.hasPointerCapture(e.pointerId))point(e)};
}
async function begin(){
  phase='loading';serial++;round++; frames=null;clear();panel('controls');
  confirmBtn.disabled=true; confirmBtn.innerHTML='确认开灯　→';
  put('#meta','第 '+String(round).padStart(2,'0')+' 轮　 /　 选择光源');
  put('#title','哪一幅山水真的有起伏？'); put('#hint','正在准备两幅作品…');
  put('#source','正面光　·　两幅同步曝光');
  kind=round===1?'B':'N';
  order=crypto.getRandomValues(new Uint8Array(1))[0]%2?['G',kind]:[kind,'G'];
  correct=order[0]==='G'?'A':'B';
  setLamp(round===1?2:6);
  try{
    frames=order.map(r=>SHOW[r].map(image));
    if(!await ready(frames.flat()))return fail();
    // Hide subpixel differences in the initial proof. Keep separate source renders for calibration.
    const shared=document.createElement('canvas');shared.width=shared.height=1024;
    const context=shared.getContext('2d');
    context.drawImage(frames[0][32],0,0);
    context.globalAlpha=.5;context.drawImage(frames[1][32],0,0);
    const front=shared;
    frames[0][32]=frames[1][32]=front;
    draw(frames.map(g=>g[32]));phase='pick';confirmBtn.disabled=false;
    put('#hint','先选一个灯位，再同时照亮两幅作品。只有一次机会。');
  }catch{fail()}
}
function expose(){
  if(phase==='explore'){phase='review'; panel('review');put('#meta','第 '+round+' 轮　 /　 复盘 · 不计成绩');review('full');return}
  if(phase!=='pick')return;
  phase=transition(phase,'confirm');confirmBtn.disabled=true;userLamp=selected;
  const start=performance.now();
  requestAnimationFrame(()=>{
    try{draw(frames.map(g=>g[userLamp]))}catch{return fail()}
    requestAnimationFrame(()=>{
      phase=transition(phase,'shown'); document.body.dataset.ms=(performance.now()-start).toFixed(2);
      panel('answers');put('#locked',angle(userLamp));put('#meta','第 '+round+' 轮　 /　 同步曝光完成');
      put('#hint','观察山脊和水面。哪一幅的阴影让你信服？');
      put('#source','Cycles · 同一灯位　'+angle(userLamp)); 
    });
  });
}
function answer(value){
  if(phase!=='answer')return;
  phase=transition(phase,value);panel('review');
  put('#meta','第 '+round+' 轮　 /　 '+(value==='uncertain'?'你选择了证据不足':value===correct?'判断正确':'你选择了 '+value));
  put('#title',correct+' 是真浮雕');
  put('#hint',kind==='B'?'另一幅只把正面光影印在平面上。':'另一幅用法线贴图改变了明暗，表面依然平坦。');
  put('#next',kind==='B'?'挑战第二轮　→':'再来一轮　→');
  const recap=$('#recap');recap.replaceChildren();
  const options=[['你的灯位',userLamp],...(kind==='N'?[['算法独立回放',SHOW.algorithm.lamp]]:[])];
  if(kind==='B')options.push(['正面原图',32]);
  options.forEach(([name,i])=>{
    const b=document.createElement('button');b.textContent=name;
    const val=document.createElement('strong');val.textContent=i===32?'90°':angle(i);b.append(val);
    b.onclick=()=>{selected=i;review('full')};b.dataset.light=i;recap.append(b);
  });
  review('full');
}
async function review(which){
  if(phase!=='review')return;
  const id=++serial;mode=which;
  if(selected===32&&['off','on','diff'].includes(which))selected=userLamp;
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  all('[data-light]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.light===selected));
  const e=SHOW.evidence[selected], names=order.map(r=>({G:'真实几何',N:'法线平面',B:'烘焙平面'})[r]);
  let source='Cycles · '+(selected===32?'正面光':angle(selected)), pics=frames.map(g=>g[selected]);
  let note=kind==='B'?'开场仅用于熟悉规则。下一轮，两件作品的明暗都会随光线变化。':'算法只看正面图选灯。可切换两次独立回放，对比投影位置。';
  if(kind==='N'&&selected===SHOW.algorithm.lamp)note='算法只看正面图，独立选灯后判为 '+(e.decision==='?'?'证据不足':e.decision==='A'?correct:correct==='A'?'B':'A')+'。这是另一轮回放。';
  let paths;
  if(mode==='side'){
    paths=[SHOW.side,SHOW.section];names.splice(0,2,'浮雕斜视','三处截面');
    source='Cycles 斜视 · 原稿截线';note='从上到下切过山峰、山腰和水面。金线为真实起伏，白线为平面，纵向放大 4 倍。';
  }else if(mode==='diff'){
    paths=[SHOW.G[selected],e['diff'+kind]];names.splice(0,2,'真实几何','绝对差值');
    source+=' · 线性差值 0–1';note='越亮表示两件作品的亮度相差越大。所有灯位都使用同一尺度。';
  }else if(mode==='off'||mode==='on'){
    paths=[mode==='off'?e.e0:e.e1,e.e0];names.splice(0,2,mode==='off'?'几何 · 关阴影':'几何 · 开阴影','匹配法线平面');
    source='解析对照 · '+angle(selected);note=mode==='off'?'两幅图共用法线。关闭遮挡后，最大绝对差为 0。':'只有真实山脊会挡光。中央区域的平均亮度损失为 '+(e.loss*100).toFixed(2)+'%。';
  }
  if(paths){
    clear();pics=paths.map(image);
    try{await Promise.all(pics.map(p=>p.decode()))}catch{if(id===serial)fail();return}
    if(id!==serial)return;
  }
  const zone=mode==='side'?[0,0,1]:{ridge:[.19,.12,.38],river:[.42,.59,.31]}[mode];
  draw(pics,zone);
  labels.forEach((t,i)=>{t.textContent=names[i]; t.previousElementSibling.hidden=!!paths});
  put('#source',source);put('#explain',note);
}
$('#explore').onclick=()=>{
  if(phase!=='review')return;
  serial++; phase='explore'; panel('controls');confirmBtn.disabled=false;put('#confirm','返回复盘');
  put('#meta','自由换灯　 /　 复盘 · 不计成绩');
  labels.forEach((t,i)=>{t.previousElementSibling.hidden=false;t.textContent=order[i]==='G'?'真实几何':kind==='N'?'法线平面':'烘焙平面'});
  setLamp(selected===32?userLamp:selected);
};
$('#next').onclick=()=>{
  if(phase!=='review')return;
  transition(phase,'reset');labels.forEach(t=>t.previousElementSibling.hidden=false);begin();
};
all('[data-answer]').forEach(b=>b.onclick=()=>answer(b.dataset.answer));
all('[data-mode]').forEach(b=>b.onclick=()=>review(b.dataset.mode));
confirmBtn.onclick=expose;
$('#help').onclick=()=>guide.showModal();
$('#start').onclick=$('#close').onclick=()=>guide.close();
$('#retry').onclick=()=>location.reload();
$('#full').onclick=async()=>{try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{put('#hint','浏览器未允许全屏，可按 F11。')}};
document.addEventListener('keydown',e=>{
  if(e.repeat||guide.open)return;
  const key=e.key.toLowerCase();
  if(phase==='answer'&&['a','b',' '].includes(key)&&!(key===' '&&e.target.matches('button:not(:disabled)'))){
    e.preventDefault();answer(key===' '?'uncertain':key.toUpperCase());
  }
});
if(window.SHOW){initDial();begin()}else fail();
