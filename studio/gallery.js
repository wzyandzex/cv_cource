import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import binary from '../assets/gallery.glb'
import {V,group,glow,material,batch,lamp,pi} from './art.js'
import {carving} from './carving.js'
import {Study,shadowFinder,lightSection,backFacing} from './study.js'
import {drawSection} from './section.js'
import {$} from './ui.js'

const styles=[3,1,0]
const names=['纸上莲','镜中莲','石上莲']
const clamp=T.MathUtils.clamp
function finishArchitecture(root,p){
 const palette={...p,ash:material(0x75858c,'rock'),grout:p.black,
  plaster:material(0xd9d2ba,null,.85),paper:new T.MeshBasicMaterial({color:new T.Color(2.8,1.28,.43)})}
 root.traverse(o=>{
  if(!o.isMesh)return
  const geo=o.geometry,pos=geo.attributes.position,norm=geo.attributes.normal
  // Project textures by face orientation, at a constant architectural scale.
  const uv=[]
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const a=Math.abs(norm.getX(i)),b=Math.abs(norm.getY(i)),c=Math.abs(norm.getZ(i))
   uv.push((a>Math.max(b,c)?z:x)*.72,(b>Math.max(a,c)?z:y)*.72)
  }
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  o.material=palette[o.material.name]||o.material
 })
 batch(root)
}

export async function gallery(scene,p,work,walk,cam,note,reduce,challenge){
 const {scene:root}=await new GLTFLoader().parseAsync(binary.buffer,'')
 scene.add(root)
 const points=names.map((_,i)=>root.getObjectByName('Lotus'+i).getWorldPosition(new V()))
 finishArchitecture(root,p)
 const s=new Study(),ray=new T.Raycaster(),zero={value:0}
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d');ctx.drawImage(work.normal.image,0,0)
 const rgb=ctx.getImageData(0,0,512,512).data
 const find=shadowFinder(rgb,work.mask.image.data,work)
 const exhibits=points.map((v,i)=>{
  const frame=group(root,...v);frame.rotation.y=-Math.sign(v.x)*pi/2
  const mount=group(frame);mount.scale.setScalar(.62)
  const plate=carving(mount,work,zero)
  plate.update(work,i===2,true,7,styles[i])
  for(const sign of [-1,1])glow(root,sign*1.7,2.42,v.z-1.59,2.1,.62,0xff9438)
  return {frame,plate}
 })
 // Local pools of warm light on the paving, without adding six shadow passes.
 const pool=new T.PlaneGeometry(3.9,3.7)
 const poolMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;void main(){float r=length(p);gl_FragColor=vec4(vec3(.98,.42,.115),.19*pow(1.-smoothstep(.0,.5,r),2.));}`})
 for(const v of points)for(const sign of [-1,1]){
  const mat=new T.Mesh(pool,poolMat)
  mat.rotation.x=-pi/2;mat.position.set(sign*.98,.006,v.z-1.45);root.add(mat)
 }
 const glowLight=new T.PointLight(0xffac61,6,4.7),fill=new T.PointLight(0xffbc78,8,5.6)
 root.add(glowLight,fill)
 const hand=lamp(root,p,0,0,0,.59),destination=new V(),target=new V(),eye=new V()
 // Reconstruct the displaced position on the exact triangle chosen by PlaneGeometry.
 function pinLocation(u,v){
  const geometry=work.solid,n=geometry.parameters.widthSegments
  const a=u*n,b=(1-v)*n,x=Math.floor(a),y=Math.floor(b),i=y*(n+1)+x
  const dx=a-x,dy=b-y,z=j=>geometry.attributes.position.getZ(j)
  const h=dx+dy<1?z(i)*(1-dx-dy)+z(i+1)*dx+z(i+n+1)*dy:
   z(i+n+2)*(dx+dy-1)+z(i+1)*(1-dy)+z(i+n+1)*(1-dx)
  return new V(2*u-1,2*v-1,h)
 }
 const screen=v=>{const q=v.clone().project(cam);return [(1+q.x)*innerWidth/2,(1-q.y)*innerHeight/2]}
 let near=-1,edge=0,drag=null,approach=0,cut=null
 function section(value){
  cut=value
  document.body.toggleAttribute('data-cut',!!cut)
  $('section').hidden=$('blocker').hidden=$('trace').hidden=!cut
  if(cut)drawSection(cut,s.through)
 }
 function show(){
  const i=s.index
  const {plate}=exhibits[i]
  plate.update(work,i===2,true,s.k,styles[i],0,s.pin)
  const [x,y,z]=COURT.lights[s.k]
  section(i===2&&s.edge&&s.pin?lightSection(work,s.pin,[x,y,z]):null)
  destination.set(.85*x,.85*y,.85*z)
  const text=(id,value)=>$(id).textContent=value
  document.body.dataset.bay=i
  document.body.dataset.lamp=s.k
  document.body.dataset.shadow=s.back?(s.through?'back-lit':'back'):s.through?'off':s.pin?'found':s.miss?'miss':'on'
  text('bay','试灯廊　·　'+['壹','贰','叁'][i]+'　'+names[i])
  if(s.done)s.seen.add(i)
  $('advance').hidden=!s.done
  $('edge').hidden=i===0||!s.moved&&i===1||i===2&&(!s.pin||!s.verified)
  $('hint').hidden=i!==2||!!s.pin&&!s.back&&!cut
  text('hint',cut?'试试背光处':s.previous?'回看投影':s.back?'找投影':'帮我找')
  $('unshade').hidden=!s.pin
  $('unshade').setAttribute('aria-pressed',String(s.through))
  $('swing').hidden=s.edge
  text('advance',i===2?'去辨真　›':'往下一盏　›')
  text('unshade',s.through?'恢复遮挡':'让光穿过')
  text('edge',s.edge?'回正面':i===2?'看光路':'看侧面')
  let title,cue
  if(i===0){
   title=s.moved?'灯已换边，花纹还在原处':'灯移到右边，亮处会跟着走吗？'
   cue=s.moved?'明暗已经印在纸上。下一朵的亮边也会留在原地吗？':'向右拖动灯笼，盯住花心周围的亮边。'
  }else if(i===1){
   title=s.done?'会随光变化的平面':s.moved?'亮边换了方向，花瓣真的凸起来了吗？':'还是这朵莲，再把灯移到右边'
   cue=s.done?'平板上记录着花瓣各处的朝向，叫作法线。移灯时，亮边也会跟着动。':s.moved?'转到侧面，沿着铜框看花瓣的轮廓。':'盯住刚才的亮边，这次会有什么不同？'
  }else{
   title=s.verified?(s.through?'这片暗处亮了起来':'花瓣挡住了照向下一层的光'):s.pin?'如果光能穿过花瓣，这里会变亮吗？':'哪一片暗处是上层花瓣投下的影子？'
   if(s.miss)title='这里看不出明显的投影'
   else if(s.seen.has(i)&&!s.pin)title='再找一处花瓣投下的影子'
   cue=s.verified?'只有金圈内切换了遮挡。点「看光路」，找出挡光的花瓣。':s.pin?'保持灯位不动，点「让光穿过」，看金圈里的变化。':s.miss?'背对灯的地方也会暗。再找找花瓣下缘。':'点一下你怀疑的影子。也可以移灯，观察暗处如何移动。'
  }
  if(s.back){
   title=s.through?'光能穿过，圈心却还是暗的':'这处也暗，去掉遮挡会亮吗？'
   cue=s.through?'这小片石面背对灯，去掉遮挡也收不到直射光。':'点「让光穿过」，盯住金圈正中。'
  }
  if(cut){
   title=s.through?'让光穿过，金圈里就亮了':'光先碰到青色菱形处的凸起'
   cue=s.through?'剖面从左侧入光。点「恢复遮挡」，看哪一段光路会断开。':'虚线表示被截住的光。试试让它穿过，照到金圈。'
  }
  text('question',title);text('cue',cue)
 }
 function close(){
  section(null)
  if(s.active)exhibits[s.index].plate.update(work,s.index===2,true,s.k,styles[s.index])
  s.open(-1);walk.study(false);drag=null;hand.visible=false
  for(const key of ['bay','lamp','shadow'])delete document.body.dataset[key]
  $('study').hidden=true;$('stroll').hidden=!walk.active
  $('walk').textContent=walk.active?'返回石刻':'漫游庭院'
  cam.fov=walk.active?62:43;cam.updateProjectionMatrix()
 }
 function open(i){
  walk.study(true);s.open(i);edge=0;approach=reduce?1:0
  $('study').hidden=false;$('stroll').hidden=true;$('walk').textContent='退回廊内'
  exhibits[i].frame.add(hand);show();hand.position.copy(destination);note(330+i*55)
 }
 function visit(i){
  if(s.active)close()
  if(!walk.active)walk.set(true)
  walk.visit(points[i],()=>open(i))
 }
 function turn(k){
  if(s.edge||k===s.k)return
  s.turn(k);show();note(300+k*9,.23,.018)
 }
 function select(uv){
  const dir=COURT.lights[s.k]
  const point=find(s.k,dir,uv)
  const back=!point&&uv?backFacing(rgb,dir,uv):null
  s.test(point||back,!!back);show();note(s.pin?660:196)
 }
 $('enter').onclick=()=>visit(0)
 $('trail').onclick=()=>{
  if(walk.traveling)walk.follow(false)
  else if(near!==-1)open(near)
  else visit([0,1,2].find(i=>!s.seen.has(i))??0)
 }
 $('advance').onclick=()=>{if(s.index===2){close();challenge()}else visit(s.index+1)}
 $('swing').onclick=()=>turn((s.k+8)%16)
 $('edge').onclick=()=>{s.side();show()}
 $('hint').onclick=()=>{
  if(s.previous)s.resume()
  else if(cut)s.compare(backFacing(rgb,COURT.lights[s.k],null,work.mask.image.data,s.k))
  else return select(null)
  show()
 }
 $('unshade').onclick=()=>{s.toggle();show();note(s.through?784:392)}
 window.addEventListener('keydown',e=>{
  if(!walk.active||$('info').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(!s.active){if(e.code==='KeyE'&&walk.position.z>7&&!e.repeat)$('trail').click();return}
  if(e.code==='Escape')close()
  else if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();turn(e.key==='ArrowLeft'?7:15)
  }
 })
 const view=$('view')
 view.addEventListener('pointerdown',e=>{
  if(!s.active||s.edge||e.button!==0||drag)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};view.setPointerCapture(e.pointerId)
 })
 view.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true
  if(drag.moved){
   const [x,y]=screen(points[s.index])
   if(Math.hypot(e.clientX-x,y-e.clientY)>18)turn((Math.round(Math.atan2(y-e.clientY,e.clientX-x)*8/pi)+16)%16)
  }
 })
 view.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return
  const pick=!drag.moved&&s.index===2&&(!s.through||s.back)&&!s.edge
  drag=null
  if(!pick)return
  ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},cam)
  const hit=ray.intersectObject(exhibits[2].plate.o)[0]
  if(hit&&Math.hypot(hit.uv.x-.5,hit.uv.y-.5)<.465)select(hit.uv)
 })
 view.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null})
 function frame(dt,aim){
  root.visible=walk.active
  if(!walk.active)return
  const z=walk.position.z
  near=points.findIndex(v=>Math.abs(z-v.z)<1.48)
  fill.position.set(0,2.32,clamp(z+2,8,18))
  hand.visible=s.active&&!s.edge
  if(!s.active){
   glowLight.position.set(0,2.26,clamp(z-1,8,17));glowLight.intensity=6
   $('trail').hidden=z<.74||walk.guided
   $('trail').textContent=walk.traveling?'停下脚步':near!==-1?'试灯 · '+names[near]:'去试灯廊'
   if(walk.traveling||z>7)$('goal').textContent=walk.traveling?'沿廊去试灯　·　移动可接手':near!==-1?'按 E 试灯　·　拖动环视':'走近莲花，在灯下观察'
   return
  }
  const {frame}=exhibits[s.index]
  const step=reduce?1:1-Math.exp(-dt*9)
  edge+=((s.edge?1:0)-edge)*step
  approach=reduce?1:Math.min(1,approach+dt*2.2)
  const mix=approach**2*(3-2*approach)
  const portrait=cam.aspect<=1
  const a=edge*(s.index===2?.89:1.33),d=1.94
  const fov=2*Math.atan(Math.max(innerHeight<520?1.32:1.04,1.14/cam.aspect)/d)*180/pi
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  eye.set(Math.sin(a)*d,.06,Math.cos(a)*d);frame.localToWorld(eye)
  target.copy(points[s.index]);target.y-=innerHeight<520?.18:.14
  if(s.index===2){
   // Translate the view parallel to the plate so the diagram clears the carving.
   const offset=new V(1,0,0).applyQuaternion(frame.quaternion)
   if(portrait)target.y+=edge*.22
   else target.addScaledVector(offset,-edge*Math.min(.97,cam.aspect*.54))
  }
  cam.position.lerp(eye,mix);aim.lerp(target,mix)
  hand.position.lerp(destination,step);hand.getWorldPosition(glowLight.position)
  glowLight.position.x*=.91
  glowLight.intensity=2.4-1.85*edge
 }
 function mark(){
  if(!s.active)return
  const {plate}=exhibits[s.index]
  $('probe').hidden=!s.pin
  if(!$('probe').hidden){
   const [u,v]=s.pin
   const q=plate.o.localToWorld(pinLocation(u,v))
   const [x,y]=screen(q)
   $('probe').style.left=x+'px';$('probe').style.top=y+'px'
   // gl_FragCoord uses drawing-buffer pixels and a bottom-left origin.
   const scale=view.height/innerHeight
   if(s.through)plate.aperture.set(x*view.width/innerWidth,view.height-y*scale,(cut?8:16)*scale)
   if(cut){
    const [a,b]=screen(plate.o.localToWorld(pinLocation(...cut.uv)))
    $('blocker').style.left=a+'px';$('blocker').style.top=b+'px'
    const length=Math.hypot(x-a,y-b)
    const trace=$('trace')
    trace.style.transform='translate('+a+'px,'+b+'px) rotate('+Math.atan2(y-b,x-a)+'rad)'
    trace.style.width=Math.max(0,length-9)+'px'
    $('blocker').classList.toggle('near',length<20)
   }
  }
 }
 return {frame,mark,close,get active(){return s.active}}
}
