import * as T from 'three'
import {textures,palette,lamp,V,pi} from './art.js'
import {vista} from './atmosphere.js'
import {finish} from './finish.js'
import {lake} from './lake.js'
import {details} from './details.js'
import {court,stand} from './court.js'
import {prepare,carving} from './carving.js'
import {Game} from './game.js'
import {hud,focusHud,$} from './ui.js'
import {FocusView} from './evidence.js'
import {pier} from './pier.js'
import {gallery} from './gallery.js'
import {walker} from './walk.js'
import {sound} from './sound.js'

const clamp=T.MathUtils.clamp
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const canvas=$('view')
function fail(message){
 $('loading').hidden=false
 $('loadtext').textContent=message
}
async function start(){
 const low=location.search.includes('lite')||(innerWidth<700&&!location.search.includes('full'))
 if(!canvas.getContext('webgl2',{antialias:!low,powerPreference:'high-performance'})){
  fail('当前浏览器无法启用 WebGL 2，仍可体验离线实验。');return
 }
 const renderer=new T.WebGLRenderer({canvas,antialias:!low,alpha:false,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),time={value:0}
 scene.fog=new T.FogExp2(0x24506b,.041)
 const cam=new T.PerspectiveCamera(43,innerWidth/innerHeight,.05,230)
 const walk=walker(cam)
 const game=new Game(),note=sound($('music'))
 const [,works]=await Promise.all([textures(),Promise.all(COURT.works.map((_,i)=>prepare(i,low)))])
 const leaves=await vista(scene,time,low),post=finish(renderer,scene,cam,low)
 const p=palette(),animate=lake(scene,time,low)
 const stageSet=court(scene,p,low)
 const sail=details(scene,p)
 const dock=pier(scene,p,walk,note)
 const trail=await gallery(scene,p,works[1],walk,cam,note,reduce,()=>{walk.set(false);game.round();update()})
 const stands=[stand(scene,p),stand(scene,p)]
 const focus=new FocusView(),focusAmount={value:0}
 const plates=stands.map(s=>carving(s,works[0],focusAmount))
 const moving=lamp(scene,p,0,0,0,.88)
 const light=new T.PointLight(0xffac51,4.6,4.7)
 scene.add(light)
 const aim=new V(),lens=new V(),lampGoal=new V()
 let yaw=0,pitch=.07,zoom=1,side=false,drag=false,span=0,prev=0
 let portrait,centerY,dist,scale,phase,first=true
 const pointers=new Map()
 const screen=v=>{
  const q=v.clone().project(cam)
  return {x:(1+q.x)*innerWidth/2,y:(1-q.y)*innerHeight/2}
 }
 function place(el,pt){
  el.style.left=pt.x+'px';el.style.top=pt.y+'px'
 }
 function reset(){
  zoom=1;yaw=0;pitch=game.phase==='learn'?.07:0;side=false
 }
 function update(){
  const {phase:stage,level,real,light:k,lit,mode}=game
  const learn=stage==='learn',review=stage==='review'
  if(stage!==phase){
   phase=stage;reset()
   if(review){side=true;yaw=1.18}
   pointers.clear();drag=false
  }
  if(mode===4)focus.select(works[level],lit)
  else if(focus.work){
   focus.clear();pointers.clear()
   delete document.body.dataset.focus
   delete document.body.dataset.marked
  }
  portrait=innerWidth/innerHeight<.87
  const short=innerHeight<610
  const narrow=innerWidth/innerHeight
  const stacked=portrait&&!learn
  const halfWidth=learn?1.92:stacked?1.44:2.87
  scale=stacked?.647:learn?1:.965
  dist=Math.max(short?(learn?6.8:7.3):learn?6.12:5.91,2.54*halfWidth/narrow)
  if(stacked)dist=Math.max(dist,8.05,8.3*802/innerHeight)
  stageSet.plinth.visible=learn
  stageSet.pair.visible=!learn&&!stacked
  stageSet.shelf.visible=stacked
  stageSet.moon.shadow.needsUpdate=true
  centerY=1.665-dist*(stacked?(review?.068:.056):short?.079:review?.055:learn?.033:.043)
  const direction=COURT.lights[k]
  for(let i=0;i<2;i++){
   const s=stands[i],isReal=i===real
   s.visible=!learn||i===0
   s.position.set(learn||stacked?0:(i?1:-1)*1.24,1.665+(stacked?.07+(i?-1:1)*.814:0),0)
   s.scale.setScalar(scale)
   plates[i].update(works[level],isReal,game.free,lit,isReal?0:level===0?2:1,mode,focus.point)
   plates[i].o.scale.z=review&&level===3?16:1
  }
  for(let i=0;i<2;i++){
   const beam=$('beam'+i)
   beam.hidden=stage!=='choose'
   beam.style.transform='translate(-50%,-50%) rotate('+(-k*22.5+180)+'deg)'
  }
  lampGoal.set(direction[0]*1.45,1.665+direction[1]*1.42,direction[2]*1.63+.08)
  moving.visible=learn
  light.intensity=learn?4.6:0
  if(learn&&!game.touched)moving.position.copy(lampGoal)
  $('walk').hidden=!learn
  hud(game,side,focus)
  document.body.dataset.light=lit
  document.body.dataset.level=level
  document.body.dataset.selected=k
  if(!game.free){cam.position.set(0,centerY,dist);aim.set(0,centerY,0)}
 }
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.5,Math.sqrt((low?1100000:2100000)/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false);post.resize()
  update()
 }
 function turn(k){
  if(game.phase==='answer'||game.light===k)return
  game.turn(k);update();note(296+k*7,.24,.017)
 }
 function cycle(d){turn((game.light+16+d)%16+(game.light&16))}
 function height(up){turn(game.light%16+(up?16:0))}
 function submit(i){
  game.submit(i);update();note(game.win?523:220);note(game.win?784:294,1,.04,.17)
 }
 function look(){
  if(!game.free)return
  if(game.mode===4)game.mode=0
  side=!side;yaw=side?1.18:0;pitch=0;zoom=1;update()
 }
 $('quality').textContent=low?'切换高清画质（重新开始）':'切换流畅画质（重新开始）'
 $('quality').onclick=()=>location.search=low?'full':'lite'
 function release(){pointers.clear();drag=false;focus.keyHeld=false}
 window.addEventListener('blur',release)
 $('help').onclick=()=>{release();$('info').showModal()}
 $('reset').onclick=()=>{if(trail.active)trail.close();if(game.mode===4)game.mode=0;reset();if(walk.active)walk.set(true);update()}
 $('walk').onclick=()=>{if(trail.active){trail.close();return}walk.set(!walk.active);reset();update()}
 $('home').onclick=()=>{game.reset();update()}
 $('try').onclick=()=>cycle(8)
 $('left').onclick=()=>cycle(1);$('right').onclick=()=>cycle(-1)
 $('high').onclick=()=>height(game.light<16)
 $('play').onclick=$('next').onclick=()=>{game.round();update();note(330)}
 $('confirm').onclick=()=>{game.expose();update();note(392,1.5);note(587,1.5,.04,.09)}
 for(let button of document.querySelectorAll('[data-answer]'))button.onclick=()=>submit(+button.dataset.answer)
 $('side').onclick=look
 $('compare').onclick=()=>{
  game.source=game.source==='ai'?'self':'ai'
  game.light=game.source==='ai'?COURT.works[game.level].lamp:game.spent
  reset();update();note(440)
 }
 for(const [i,id] of ['','normal','proof','wire','focus'].entries())if(i)$(id).onclick=()=>{
  release();game.mode=game.mode===i?0:i;reset();update()
 }
 window.addEventListener('keyup',e=>{if(e.code==='KeyF')focus.keyHeld=false})
 window.addEventListener('keydown',e=>{
  if($('info').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(walk.active)return
  if(e.key.startsWith('Arrow')){
   e.preventDefault()
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')cycle(e.key==='ArrowLeft'?1:-1)
   else height(e.key==='ArrowUp')
  }
  if(e.repeat)return
  if(game.mode===4&&e.code==='KeyF'){focus.keyHeld=true;return}
  if(game.mode===4&&e.code==='Escape'){$('focus').click();return}
  if(game.phase==='answer'&&['KeyA','KeyB','Space'].includes(e.code)&&!(e.code==='Space'&&e.target.matches('button:not([hidden])'))){
   e.preventDefault();submit(['KeyA','KeyB','Space'].indexOf(e.code))
  }else if(e.code==='KeyR'&&game.free)$('reset').click()
 })
 const pinch=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
 function zoomBy(factor){
  if(game.free&&!walk.active&&game.mode!==4)zoom=clamp(zoom*factor,game.phase==='learn'?.45:.68,1.28)
 }
 canvas.onpointerdown=e=>{
  if(trail.active||e.button!==0||game.phase==='answer')return
  canvas.setPointerCapture(e.pointerId)
  const l=screen(moving.position)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  drag=moving.visible&&game.phase==='learn'&&Math.hypot(e.clientX-l.x,e.clientY-l.y)<Math.max(48,innerHeight*.085/zoom)
  if(pointers.size===2)span=pinch()
 }
 canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId)
  if(!old)return
  const x=e.clientX,y=e.clientY,dx=x-old.x,dy=y-old.y
  pointers.set(e.pointerId,{x,y})
  if(game.mode===4)return
  if(walk.active){walk.look(dx,dy);return}
  if(pointers.size>1){
   const width=pinch();zoomBy(span/Math.max(1,width));span=width;return
  }
  if(drag||game.phase==='choose'){
   const c=screen(new V(0,1.665,0))
   if(Math.hypot(c.x-x,c.y-y)>15)turn((Math.round(Math.atan2(c.y-y,x-c.x)*8/pi)+16)%16+(game.light&16))
  }else if(game.free){
   yaw=clamp(yaw+dx*.007,-1.39,1.39);pitch=clamp(pitch+dy*.005,Math.max(-.11,Math.asin(clamp((.33-centerY)/(dist*zoom),-.9,.9))),.66)
   side=Math.abs(yaw)>.6
   if(game.phase==='review')$('side').textContent=side?'转回正面':'看侧面'
  }
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);drag=false}
 canvas.oncontextmenu=e=>{if(game.mode===4)e.preventDefault()}
 canvas.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(e.deltaY*.00092))}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('图形设备已暂停，请刷新重试。')})
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
 window.addEventListener('resize',resize);resize()
 function frame(ms){
  let dt=Math.min(.09,(ms-prev)*.001);prev=ms
  const t=reduce?0:ms*.001,step=first||reduce?1:1-Math.exp(-dt*8.5)
  time.value=t;animate(t);sail(t,walk.active)
  if(game.mode===4){
   focusAmount.value=focus.advance($('info').open?0:dt,pointers.size>0,reduce)
   if(document.body.dataset.focus!==focus.stage)focusHud(game,focus)
  }
  const learn=game.phase==='learn'
  moving.position.lerp(lampGoal,step)
  moving.position.y+=Math.sin(t*1.63)*.02*step
  light.position.copy(moving.position);light.intensity=learn?4.6+.26*Math.sin(t*4):0
  const theta=learn?yaw:0,d=dist*zoom
  const targetY=1.665+(centerY-1.665)*zoom
  lens.set(Math.sin(theta)*Math.cos(pitch)*d,Math.max(.38,targetY+Math.sin(pitch)*d),Math.cos(theta)*Math.cos(pitch)*d)
  aim.lerp(new V(0,targetY,0),step)
  cam.position.lerp(lens,step)
  if(walk.active)walk.frame(dt,aim)
  dock(dt,t,learn)
  trail.frame($('info').open?0:dt,aim)
  cam.lookAt(aim);cam.updateMatrixWorld();trail.mark()
  stands.forEach((s,i)=>{
   const y=game.phase==='review'?(i===0?yaw:-yaw):0
   s.rotation.y=game.free?T.MathUtils.lerp(s.rotation.y,y,step):0
   if(!learn){
    const v=COURT.lights[game.light],r=scale*1.04/Math.hypot(v[0],v[1])
    const stacked=portrait&&!learn
    place($('label'+i),screen(s.position.clone().add(stacked?new V(-1.014,0,0):new V(0,scale*1.276,0))))
    place($('beam'+i),screen(s.position.clone().add(new V(v[0]*r,v[1]*r,.08))))
   }
  })
  if(learn&&!game.touched)place($('drag'),screen(moving.position))
  moving.visible=learn&&!walk.active&&Math.abs(yaw)<.65&&zoom>.62
  $('drag').hidden=!moving.visible||game.touched
  for(const lantern of stageSet.posts)lantern.visible=walk.active||!learn||cam.position.distanceTo(lantern.position)>2.45
  leaves(t,game.phase==='learn')
  post.draw(!game.free||game.mode===4)
  if(first){
   $('loading').hidden=true;document.body.dataset.ready='1'
   first=false
  }
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
start().catch(e=>{console.error(e);fail('庭院加载失败。请保留完整的 court 文件夹，或打开原版实验室。')})

