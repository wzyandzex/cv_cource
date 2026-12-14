import * as T from 'three'
import {group,box,cyl,branch,mesh,material,glow,pi,tau,rand,V,batch,lamp} from './art.js'

function reeds(g,p,x,y,z){
 const leaf=material(0x54704b,'rock')
 leaf.side=T.DoubleSide
 const verts=[],uv=[]
 for(let i=0;i<100;i++){
  const a=rand()*tau,h=.12+rand()*.52,u=Math.cos(a),v=Math.sin(a)
  const ox=x+rand()*.47,oz=z+rand()*.32
  const stem=(t,s)=>{
   const d=t*t*h*.71,w=Math.sin(Math.PI*(.21+t*.79))*.024*s
   verts.push(ox+d*u+w*v,y+h*t*(1.42-.65*t),oz+d*v-w*u)
   uv.push((s+1)*.5,t)
  }
  for(let k=0;k<4;k++){
   const a=k*.25,b=a+.25
   stem(a,-1);stem(a,1);stem(b,1);stem(a,-1);stem(b,1);stem(b,-1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 mesh(g,geo,leaf)
}
function boat(scene,p){
 const hull=group(scene,-2.1,-.296,-11.57)
 hull.rotation.y=-.49
 const canvas=material(0xd8b47e,'rock')
 canvas.side=T.DoubleSide;canvas.emissive.setHex(0x1c1209)
 for(let i=0;i<24;i++){
  const x=(i-11.5)*.132
  const f=1-(x/1.65)**2,h=.09+.21*(1-f)**2
  box(hull,p.bark,x,h-.14,0,.142,.26,.89*f)
  for(let s of [-1,1])box(hull,p.wood,x,h,s*.44*f,.14,.06,.03)
 }
 cyl(hull,p.wood,0,1.28,0,.023,2.45,.045)
 for(let i=0;i<7;i++){
  const y=.55+i*.25,r=.78-i*.055
  const geo=new T.PlaneGeometry(r*1.6,.235,14,2)
  const pos=geo.attributes.position
  for(let j=0;j<pos.count;j++){
   pos.setZ(j,.21*Math.cos(pos.getX(j)*2.5))
   pos.setY(j,pos.getY(j)+pos.getX(j)*.19)
  }
  geo.computeVertexNormals();mesh(hull,geo,canvas,-.12,y,0)
  branch(hull,p.bark,new V(-.12-.82*r,y-.11-.16*r,0),new V(-.12+.82*r,y-.11+.16*r,0),.019)
 }
 branch(hull,p.dark,new V(1.26,.18,0),new V(1.26,.962,0),.023)
 lamp(hull,p,1.26,.83,0,.58)
 glow(hull,1.26,.8,.18,1.34,.7)
 batch(hull)
 return t=>{
  hull.position.x=4.75+Math.sin(t*.065)*.74
  hull.position.y=-.296+Math.sin(t*.98)*.025
  hull.rotation.z=.02*Math.sin(.75*t)
 }
}

export function details(scene,p){
 const root=group(scene),g=group(root)
 const shade=material(0x263338,'wood')
 box(g,p.black,0,-.23,6.45,7.23,.38,3.23)
 for(let s of [-1,1]){
  for(let i=0;i<6;i++){
   reeds(g,p,s*((s===1?3.4:1.64)+i*.54)-.17,.045,-.67-rand()*.83)
   reeds(g,p,s*(3.36+rand()*.45)-.23,-.21,.38+i*.83)
  }
  for(let z of [1,3.3,5.5,7.44]){
   box(g,p.wood,s*3.53,3.64,z,1.68,.19,.145)
   branch(g,p.wood,new V(s*3.32,3.1,z),new V(s*3.91,3.63,z),.066)
  }
  for(let i=0;i<17;i++){
   const x=2.77+i*.097,y=3.77+.21*Math.sin(i*.193)
   const o=cyl(g,p.tile,x*s,y,3.6,.08,8.4,.08,8);o.rotation.x=pi/2
   const cap=cyl(g,p.brass,x*s,y,-.611,.057,.026,.057,12);cap.rotation.x=pi/2
  }
  for(let x of [2.85,3.24,3.94,4.23])box(g,shade,x*s,3.72,3.6,.14,.16,8.41)
  for(let x of [2.71]){
   cyl(g,p.wood,x*s,1.93,7.48,.123,3.86,.168)
   cyl(g,p.brass,x*s,.19,7.48,.216,.31)
   cyl(g,p.black,x*s,.061,7.48,.25,.12)
  }
  lamp(root,p,3*s,2.46,7.21,1.25)
  cyl(g,p.gold,3*s,3,7.21,.015,1.1)
  const back=new T.PointLight(0xff7627,4,4)
  back.position.set(s*2.2,2.34,7.11);scene.add(back)
 }
 batch(g)
 const backGate=group(root)
 box(backGate,p.wood,0,3.29,7.49,7.8,.29,.43)
 box(backGate,p.black,0,3.68,7.49,8.56,.22,1.94)
 box(backGate,p.brass,0,3.53,7.49,8.16,.04,1.81)
 for(let i=-39;i<=39;i++){
  const x=i*.105,z=7.81
  if(Math.abs(x)<2.25)continue
  box(backGate,p.wood,x,1.65,z,.037,3.32,.09)
  if(i%8===0)box(backGate,p.wood,x,1.65,z,.101,3.32,.17)
  if(i%4===0)box(backGate,p.brass,x,2.52,z-.065,.19,.19,.014).rotation.z=pi/4
 }
 for(let y of [.24,.39,.58,2.39,2.67,2.93])for(let s of [-1,1])box(backGate,p.wood,3.23*s,y,7.74,1.94,.059,.142)
 for(let i=0;i<28;i++){
  const x=rand()*20-10,z=-4.2-rand()*7.5
  if(Math.abs(x)<1.2)continue
  cyl(g,p.bronze,x,-.367,z,.16+rand()*.18,.018,.15,12)
  if(i%4===0)for(let j=0;j<8;j++){
   const a=j*pi/4
   const petal=mesh(g,new T.SphereGeometry(.044,7,5),p.brass,x+.05*Math.cos(a),-.316,z+.05*Math.sin(a))
   petal.scale.y=1.71
   petal.rotation.z=Math.cos(a)*-.71;petal.rotation.x=Math.sin(a)*.71
  }
 }
 batch(backGate)
 const sail=boat(scene,p)
 return (t,walking)=>{root.visible=walking||innerWidth/innerHeight>1.2;backGate.visible=walking;sail(t)}
}

