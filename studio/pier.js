import * as T from 'three'
import {V,box,branch,group,mesh,cyl,ring,glow,batch,material,rand,pi,tau} from './art.js'
import {$} from './ui.js'

function lotus(parent,p){
 const root=group(parent)
 const blush=new T.MeshBasicMaterial({color:new T.Color(1.9,.374,.071),side:T.DoubleSide})
 const amber=new T.MeshBasicMaterial({color:new T.Color(2.1,1.14,.226),side:T.DoubleSide})
 for(let i=0;i<3;i++){
  for(let j=0;j<9;j++){
   const g=group(root);g.rotation.y=(j+i*.5)*tau/9
   const geo=new T.PlaneGeometry(1,1,8,10),v=geo.attributes.position
   for(let k=0;k<v.count;k++){
    const x=v.getX(k)*2,t=v.getY(k)+.5
    const r=.02+(.224-.074*i)*Math.pow(t,1.31)
    v.setXYZ(k,x*(.096-i*.021)*Math.sin(t*pi)**.62,.014+t*(.066+.052*i)+.04*t**4+.025*x*x,r-.024*x*x)
   }
   geo.computeVertexNormals()
   mesh(g,geo,i===2?amber:blush)
  }
 }
 cyl(root,p.light,0,.137,0,.036,.164)
 cyl(root,p.bronze,0,0,0,.127,.025,.11)
 glow(root,0,.14,0,1.55,.87,0xff7b27)
 batch(root)
 return root
}

export function pier(scene,p,walk,note){
 const g=group(scene)
 const timber=material(0x9d6740,'wood',.37),edge=material(0x61361f,'wood',.42)
 for(let i=0;i<29;i++){
  const z=.34-i*.212
  const plank=box(g,i%5?timber:edge,2.2,-.076,z,1.57,.14,.207,.012)
  plank.rotation.y=(rand()-.5)*.006
  for(let s of [-1,1])cyl(g,p.dark,2.2+s*.573,-.004,z,.013,.006,.013,8)
 }
 for(let s of [-1,1]){
  const x=2.2+s*.713
  box(g,edge,x,-.205,-2.63,.151,.16,6.18)
  for(let i=0;i<5;i++){
   const z=.3-1.41*i
   cyl(g,p.wood,x,.016,z,.085,1.36,.103,12)
   for(const y of [.108,.524,.683])cyl(g,p.brass,x,y,z,.097,.032)
   for(let k=0;k<4;k++)cyl(g,timber,x,.431+.019*k,z,.099,.017,.094)
   cyl(g,p.black,x,.73,z,.018,.088,.102,8)
   if(i===4)continue
   const point=t=>new V(x,.47-.116*Math.sin(pi*t),z-t*1.41)
   for(let j=0;j<8;j++)branch(g,timber,point(j/8),point((j+1)/8),.016)
   if(i===1||i===3){
    box(g,p.dark,x,.787,z,.24,.067,.24)
    box(g,p.light,x,.944,z,.18,.252,.18)
    for(let a of [-1,1])for(let b of [-1,1])box(g,p.wood,x+.092*a,.94,z+.092*b,.018,.29,.018)
    cyl(g,p.black,x,1.113,z,.053,.104,.243,4).rotation.y=pi/4
    glow(g,x,.95,z+.082,1.22,.63)
   }
  }
 }
 const moonGate=group(g,2.2,1.47,-4.83)
 for(const [r,size,m] of [[1.406,.113,p.wood],[1.318,.019,p.brass],[1.501,.024,p.gold]])ring(moonGate,m,0,0,0,r,size,120)
 for(let s of [-1,1]){
  box(moonGate,p.black,s*1.14,-1.375,0,.53,.36,.71,.045)
  box(moonGate,p.gold,s*1.14,-1.18,0,.485,.048,.65)
  box(moonGate,p.wood,s*1.14,-.994,0,.213,.49,.234)
  for(let i=0;i<6;i++){
   const a=(.09+i*.083)*pi
   const o=box(moonGate,p.gold,s*1.407*Math.sin(a),1.407*Math.cos(a),.095,.058,.058,.058)
   o.rotation.z=-s*a+pi/4
  }
 }
 for(let j=0;j<3;j++){
  const x=2.2+(j-1)*.33,y=j===1?2.35:2.51
  cyl(g,p.gold,x,(y+2.86)*.5,-4.82,.006,2.86-y)
  cyl(g,p.brass,x,y,-4.82,.041,.157,.076,10)
  cyl(g,p.wood,x,y-.207,-4.82,.006,.237)
  box(g,p.rim,x,y-.325,-4.82,.043,.114,.014)
 }
 batch(g)
 const light=new T.PointLight(0xff8d39,2.1,4.6);scene.add(light)
 const blooms=Array.from({length:3},()=>lotus(scene,p))
 const send=$('launch'),route=$('route'),goal=$('goal')
 let sent=0,arrival=false,elapsed=0,auto=false
 const born=[]
 function guide(){
  auto=!auto
  walk.follow(auto)
 }
 function launch(){
  if(!walk.active||!arrival||sent>=3||elapsed-born.at(-1)<1)return
  born.push(elapsed);sent++
  note(392,2);note(587,2,.04,.14);note(784,2,.04,.4)
  document.body.dataset.lotus=sent
 }
 route.onclick=guide;send.onclick=launch
 window.addEventListener('keydown',e=>{
  if(!walk.active||$('info').open||e.repeat||walk.traveling||walk.position.z>7||!$('study').hidden)return
  if(e.code==='KeyE')arrival?launch():guide()
 })
 return (dt,t,free)=>{
  elapsed+=dt
  g.visible=free
  light.visible=free
  auto=walk.guided
  const p=walk.position
  arrival=walk.active&&p.z<-3.84
  const last=elapsed-(born.at(-1)??-30)
  send.hidden=!arrival||sent>=3||last<1
  send.textContent='放一盏莲灯　'+sent+' / 3'
  route.hidden=arrival||walk.traveling||p.z>7
  route.textContent=auto?'停下脚步':'沿栈桥去放灯'
  goal.textContent=arrival?(sent===3?'三盏莲灯，送孤舟归岸':last<1?'莲灯已入水':'渡口尽头 · 按 E 放灯'):auto?'正在走向月门 · 移动可随时接手':'WASD 或摇杆移动　·　拖动环视'
  light.position.set(2.2,1.08,arrival?-5.41:-2.85)
  light.intensity=arrival?2.1+Math.exp(-last)*2.1:1.96
  blooms.forEach((o,i)=>{
   const ready=i===sent&&sent<3,age=Math.max(0,elapsed-(born[i]??elapsed))
   o.visible=free&&(i<sent||ready&&arrival)
   if(!o.visible)return
   const move=1-Math.exp(-age*.156),drop=Math.min(1,age/.93)
   o.position.set(2.2+move*(i-1)*1.62+.076*Math.sin(t*.81+i),.159-.513*drop*drop+.017*Math.sin(t*1.54+i),-5.42-.78*drop-3.24*move)
   o.rotation.y=t*.22+i*2.71;o.rotation.x=.029*Math.sin(t*1.2)
  })
 }
}

