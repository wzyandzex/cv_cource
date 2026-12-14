import {V} from './art.js'
import {MathUtils} from 'three'
import {$} from './ui.js'
export function walker(camera){
 const keys=new Set(),pos=new V(),forward=new V(),velocity=new V()
 const {clamp}=MathUtils
 let guide=false,across=false,destination=null,studying=false
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let heading=0,tilt=0,active=false,dx=0,dy=0
 const stick=$('stick'),dot=stick.firstElementChild
 function release(){
  keys.clear();dx=dy=0;dot.style.transform=''
 }
 window.addEventListener('blur',release)
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('keydown',e=>{
  if(!active||studying||$('info').open)return
  if(e.code==='Escape')$('walk').click()
  else keys.add(e.code)
 })
 function steer(e){
  const r=stick.getBoundingClientRect()
  const x=(e.clientX-r.x-r.width/2)/30,y=(e.clientY-r.y-r.height/2)/30
  const norm=Math.max(1,Math.hypot(x,y))
  dx=x/norm;dy=-y/norm;dot.style.transform='translate('+dx*27+'px,'+(-dy*27)+'px)'
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
 stick.onlostpointercapture=release
 return {
  get active(){return active},
  get position(){return pos},
  get guided(){return guide},
  get traveling(){return !!destination},
  study(on){studying=on;release();velocity.set(0,0,0)},
  visit(point,arrive){
   guide=false;release();velocity.set(0,0,0)
   const lane=[]
   if(pos.z<.74)lane.push([2.2,1.94])
   if(pos.z<1.9)lane.push([pos.z<.74?2.2:pos.x,2.1])
   if(pos.z<7.4)lane.push([0,Math.min(6.5,Math.max(3,pos.z+1.2))])
   lane.push([0,point.z])
   destination={point,lane,arrive}
  },
  follow(on){destination=null;guide=on;across=pos.z<.7||pos.x>1.82},
  set(activeNow){
   active=activeNow;destination=null;studying=false;guide=false;release()
   document.body.classList.toggle('walking',active)
   $('walk').textContent=active?'返回石刻':'漫游庭院'
   $('stroll').hidden=!active
   pos.set(.65,1.61,4.68);velocity.set(0,0,0);heading=.13;tilt=0
   camera.fov=active?62:43;camera.updateProjectionMatrix()
  },
  look(x,y){destination=null;guide=false;heading+=x*.004;tilt=clamp(tilt+y*.004,-.74,.9)},
  frame(dt,aim){
   if($('info').open)release()
   const right=dx+keys.has('KeyD')-keys.has('KeyA'),f=dy+keys.has('KeyW')-keys.has('KeyS')
   if(right||f){guide=false;destination=null}
   if(destination&&!$('info').open){
    const {point,lane,arrive}=destination
    const [x,z]=lane[0],dist=Math.hypot(x-pos.x,z-pos.z)
    const delta=reduce?1:Math.min(1,dt*2.7/Math.max(.001,dist))
    pos.x+=(x-pos.x)*delta;pos.z+=(z-pos.z)*delta
    const facing=Math.atan2(-point.x,-(point.z-pos.z))
    const target=Math.abs(point.z-pos.z)>2.65?(point.z>pos.z?Math.PI:0):facing
    const diff=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))
    heading+=diff*(reduce?1:1-Math.exp(-dt*6));tilt*=reduce?0:Math.exp(-dt*6)
    if(delta===1&&(lane.length>1||reduce||Math.abs(diff)<.05)){
     lane.shift()
     if(!lane.length){destination=null;arrive()}
    }
   }
   const co=Math.cos(heading),si=Math.sin(heading)
   forward.set(co*right-si*f,0,-si*right-co*f).clampLength(0,1).multiplyScalar(2.15)
   velocity.lerp(forward,1-Math.exp(-dt*13))
   if(guide&&!$('info').open){
    velocity.set(0,0,0)
    if(!across&&pos.z>2.21&&pos.z<6.4)across=true
    const x=pos.z>=6.4?0:across?2.2:pos.x,z=pos.z>=6.4?5.9:across?(Math.abs(pos.x-2.2)>.12?Math.max(1.27,pos.z): -4.08):2.33
    const d=Math.hypot(pos.x-x,pos.z-z)
    const a=Math.min(1,dt*1.86/Math.max(.001,d))
    pos.x+=(x-pos.x)*a;pos.z+=(z-pos.z)*a
    heading-=Math.atan2(Math.sin(heading),Math.cos(heading))*(1-Math.exp(-dt*3))
    tilt+=((.07+.29*clamp((-pos.z-2.4)/1.6,0,1))-tilt)*(1-Math.exp(-dt*4))
    if(pos.z<=-4.079)guide=false
   }
   const old=pos.z
   pos.addScaledVector(velocity,dt)
   if(old<.74){
    pos.x=clamp(pos.x,1.72,2.68);pos.z=Math.max(-4.38,pos.z)
   }else{
    const limit=old>7.06?1.29:old>5.4?2.32:2.93
    pos.x=clamp(pos.x,-limit,limit)
    const end=Math.abs(pos.x)>2.32?5.4:Math.abs(pos.x)>1.29?7.06:19.05
    pos.z=clamp(pos.z,pos.x>=1.72&&pos.x<=2.68?-4.38:.74,end)
   }
   const radius=Math.hypot(pos.x,pos.z)
   if(radius<1.57){pos.x*=1.57/radius;pos.z*=1.57/radius}
   camera.position.copy(pos)
   aim.set(-si*Math.cos(tilt),-Math.sin(tilt),-co*Math.cos(tilt)).add(pos)
  }
 }
}

