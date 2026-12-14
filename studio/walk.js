import {V} from './art.js'
import {MathUtils} from 'three'
import {$} from './ui.js'
export function walker(camera){
 const keys=new Set(),pos=new V(),forward=new V(),velocity=new V()
 const {clamp}=MathUtils
 let guide=false,across=false
 let heading=0,tilt=0,active=false,dx=0,dy=0
 const stick=$('stick'),dot=stick.firstElementChild
 function release(){
  keys.clear();dx=dy=0;dot.style.transform=''
 }
 window.addEventListener('blur',release)
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('keydown',e=>{
  if(!active||$('info').open)return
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
  follow(on){guide=on;across=pos.z<.7||pos.x>1.82},
  set(activeNow){
   active=activeNow;guide=false;release()
   document.body.classList.toggle('walking',active)
   $('walk').textContent=active?'返回石刻':'漫游庭院'
   $('stroll').hidden=!active
   pos.set(.65,1.61,4.68);velocity.set(0,0,0);heading=.13;tilt=0
   camera.fov=active?62:43;camera.updateProjectionMatrix()
  },
  look(x,y){guide=false;heading+=x*.004;tilt=clamp(tilt+y*.004,-.74,.9)},
  frame(dt,aim){
   if($('info').open)release()
   const right=dx+keys.has('KeyD')-keys.has('KeyA'),f=dy+keys.has('KeyW')-keys.has('KeyS')
   const co=Math.cos(heading),si=Math.sin(heading)
   forward.set(co*right-si*f,0,-si*right-co*f).clampLength(0,1).multiplyScalar(2.15)
   velocity.lerp(forward,1-Math.exp(-dt*13))
   if(right||f)guide=false
   if(guide&&!$('info').open){
    velocity.set(0,0,0)
    if(!across&&pos.z>2.21)across=true
    const x=across?2.2:pos.x,z=across?(Math.abs(pos.x-2.2)>.12?Math.max(1.27,pos.z): -4.08):2.33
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
    pos.x=clamp(pos.x,-2.93,2.93);pos.z=clamp(pos.z,pos.x>=1.72&&pos.x<=2.68?-4.38:.74,4.91)
   }
   const radius=Math.hypot(pos.x,pos.z)
   if(radius<1.57){pos.x*=1.57/radius;pos.z*=1.57/radius}
   camera.position.copy(pos)
   aim.set(-si*Math.cos(tilt),-Math.sin(tilt),-co*Math.cos(tilt)).add(pos)
  }
 }
}

