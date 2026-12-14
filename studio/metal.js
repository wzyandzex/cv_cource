import * as T from 'three'
import {painted,mesh,pi,tau,ring,cyl,group,maps,box,rand} from './art.js'
let relief,band
function enamel(){
 const t=painted(2048,c=>{
  c.fillStyle='#314039';c.fillRect(0,0,2048,2048)
  c.translate(1024,1024)
  function rim(r,w,color){
   c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  rim(951,135,'#253932');rim(951,98,'#503325')
  rim(951,92,'#19302e');rim(951,85,'#74532a');rim(951,78,'#211d15')
  for(let r of [893,898,904,992,1000,1010])rim(r,3,'#f4c175')
  for(let i=0;i<96;i++){
   c.rotate(tau/96)
   c.strokeStyle='#eac278';c.lineWidth=5
   c.beginPath()
   c.moveTo(-32,923);c.lineTo(-32,977);c.lineTo(19,977)
   c.lineTo(19,940);c.lineTo(0,940);c.lineTo(0,958);c.lineTo(-14,958)
   c.lineTo(-14,923);c.lineTo(32,923);c.lineTo(32,977);c.stroke()
   c.fillStyle='#ffd891'
   for(let y of [910,986]){c.beginPath();c.arc(0,y,3,0,tau);c.fill()}
  }
  for(let i=0;i<12;i++){
   c.rotate(tau/12);c.save();c.translate(0,951);c.rotate(pi*.25)
   for(let [s,b] of [[86,'#452815'],[78,'#e6af5d'],[69,'#285455'],[44,'#b78545'],[37,'#132c27']]){
    c.fillStyle=b;c.fillRect(-s/2,-s/2,s,s)
   }
   c.restore()
  }
 })
 t.anisotropy=8
 const m=new T.MeshStandardMaterial({map:t,roughness:.49,metalness:.4,bumpMap:t,bumpScale:.013,emissiveMap:t,emissive:0x634532})
 return m
}
export function bezel(g,p){
 relief??=enamel()
 const geo=new T.RingGeometry(.946,1.068,192)
 const uv=geo.attributes.uv,pos=geo.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+.461*pos.getX(i),.5+.461*pos.getY(i))
 mesh(g,geo,relief,0,0,.025)
 for(let r of [.943,1.065,1.083])ring(g,p.gold,0,0,.024,r,.007,160)
 for(let i=0;i<12;i++){
  const a=i*tau/12,x=Math.sin(a)*1.006,y=Math.cos(a)*1.006
  const stone=mesh(g,new T.SphereGeometry(.019,10,6),p.brass,x,y,.028)
  stone.scale.z=.57
 }
}
export function stepBand(parent,r,y,h){
 if(!band){
  const t=painted(512,c=>{
   c.fillStyle='#1f2a32';c.fillRect(0,0,512,512)
   for(let k=0;k<=4;k++){
    c.fillStyle='#957443';c.fillRect(0,k*128-6,512,12)
    c.fillStyle='#47301b';c.fillRect(0,k*128+6,512,4)
    c.strokeStyle='#b79050';c.lineWidth=6
    for(let j=0;j<4;j++){
     c.save();c.translate(j*128+64,k*128+64);c.rotate(pi*.25)
     c.strokeRect(-28,-28,56,56);c.strokeRect(-16,-16,32,32)
     c.restore()
    }
   }
  })
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(14,.25)
  band=new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.007,roughness:.56,emissiveMap:t,emissive:0x6c4b30})
 }
 mesh(parent,new T.CylinderGeometry(r,r,h,96,1,true),band,0,y,0)
}
export function paperDesign(c){
 c.translate(128,128);c.fillStyle='#62210d88'
 for(let i=0;i<4;i++){
  c.save();c.translate(-96+i*64,0);c.scale(.54,1)
  c.beginPath();c.ellipse(0,0,41,42,0,0,tau);c.lineWidth=2;c.strokeStyle='#812d0eaa';c.stroke()
  for(let j=0;j<8;j++){
   c.rotate(pi/4);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(19,-16,6,-27,0,-39);c.bezierCurveTo(-6,-27,-19,-16,0,0);c.fill()
  }
  c.restore()
 }
}

