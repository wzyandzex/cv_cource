import * as T from 'three'
import {group,box,cyl,ring,mesh,branch,glow,lamp,material,basic,batch,pi,tau,rand,V,maps} from './art.js'

import {bezel,stepBand} from './metal.js'
function railing(g,p,x,y,z,len,count,angle=0){
 const a=group(g,x,y,z);a.rotation.y=angle
 for(let i=0;i<=count;i++){
  let u=(i/count-.5)*len
  box(a,p.wood,u,.36,0,.118,.78,.118)
  for(const j of [.12,.68,.76])box(a,p.brass,u,j,0,.138,.021,.138)
  cyl(a,p.gold,u,.845,0,.005,.13,.075,8)
  if(i===count)break
  let l=len/count
  for(let j=1;j<6;j++) box(a,p.wood,u+l*j/6,.33,0,.032,.39,.036)
 }
 for(let j of [.13,.48,.59])box(a,p.wood,0,j,0,len,.058,.076)
 box(a,p.brass,0,.608,0,len,.015,.081)
}

function pavilion(parent,p,x,y,z,size,stories){
 const root=group(parent,x,y,z);root.scale.setScalar(size);root.rotation.y=.28
 box(root,p.black,0,-.26,0,4.6,.57,4.6)
 for(let j=0;j<stories;j++){
  const a=group(root,0,j*1.69,0)
  a.scale.set(1-j*.087,1,1-j*.087)
  box(a,p.wood,0,0,0,4,.17,4)
  box(a,p.dark,0,1,0,2.32,2,2.32)
  for(let s=0;s<4;s++){
   const g=group(a);g.rotation.y=s*pi/2
   for(let u of [-1.66,1.66]){
    cyl(g,p.wood,u,.95,1.66,.083,1.9,.111,10)
    box(g,p.wood,u,1.68,1.66,.51,.12,.22)
   }
   railing(g,p,0,.05,1.78,3.45,3)
   box(g,p.light,0,.97,1.175,2.12,1.18,.025)
   for(let i=-7;i<=7;i++)box(g,p.dark,i*.15,.99,1.202,i%3?.026:.077,1.38,.04)
   for(let i=0;i<=4;i++)box(g,p.wood,0,.44+i*.26,1.207,2.21,.036,.046)
   box(g,p.wood,0,1.81,1.66,3.75,.22,.21)
   const roof=(u,v)=>new V(u*v,1.87+.89*(1-v)**2+.51*v**4*Math.abs(u/2.6)**4,2.6*v)
   let geo=new T.PlaneGeometry(1,1,32,10),pos=geo.attributes.position
   for(let k=0;k<pos.count;k++)pos.setXYZ(k,...roof(pos.getX(k)*5.2,.501-pos.getY(k)))
   geo.computeVertexNormals()
   mesh(g,geo,p.tile)
   for(let k=-15;k<=15;k++){
    const u=k*2.6/15
    for(let v of [.18,.45,.71,.9])branch(g,p.black,roof(u,v),roof(u,Math.min(1,v+.27)),.032,.04,5)
    if(k<15)branch(g,p.brass,roof(u,1),roof(u+2.6/15,1),.044,.044,6)
   }
   branch(g,p.black,roof(2.6,.94),new V(2.83,2.76,2.83),.099,.017)
   glow(g,0,.97,1.38,4,.29)
  }
 }
 const top=1.69*stories+.91
 cyl(root,p.gold,0,top+.36,0,.012,.98,.095)
 for(let i=0;i<5;i++)cyl(root,p.brass,0,top+.13*i,0,.18-i*.021,.046)
}
function maple(scene,g,p,x,z,s,red){
 const tree=group(g,x,-.15,z);tree.scale.set(s,Math.abs(s),Math.abs(s))
 const leafGeom=new T.BufferGeometry(),verts=[],colors=[],coords=[]
 const base=new T.Color()
 function leaves(pt,d){
  for(let j=0;j<90;j++){
   const a=rand()*tau,r=rand()**.6*d,xx=pt.x+r*Math.cos(a),yy=pt.y+(rand()-.5)*d*.5-r*r*.37,zz=pt.z+r*Math.sin(a)
   const k=.044+rand()*.081
   base.setHSL(red?.002+rand()*.087:.32+rand()*.12,red?.84:.41,.15+rand()*.39)
   const dx=Math.cos(a)*k, dz=Math.sin(a)*k, tilt=rand()*.76+.23
   for(let [u,v] of [[-1,-1],[1,-1],[1,1],[1,1],[-1,1],[-1,-1]]){
    verts.push(xx+dx*u-dz*v*.7,yy+k*tilt*v,zz+dz*u+dx*v*.7)
    coords.push(.5+u*.5,.5+v*.5);colors.push(...base)
   }
  }
 }
 function grow(a,v,r,depth){
  let b=a.clone().add(v)
  const mid=a.clone().lerp(b,.52)
  mid.x+=v.y*.13*Math.sin(2+depth)
  mid.z+=v.y*.12
  branch(tree,p.bark,a,mid,r,r*.8,10)
  branch(tree,p.bark,mid,b,r*.81,r*.67,10)
  for(let pt of [mid,b])mesh(tree,new T.SphereGeometry(pt===mid?r*.817:r*.68,8,6),p.bark,...pt)
  if(depth===0){leaves(b,.34+rand()*.41);return}
  for(let i=0;i<(depth>3?2:3);i++){
   const u=rand()*tau,dir=v.clone().multiplyScalar(.52)
   dir.add(new V(Math.cos(u)*.79,rand()*.74-.16,Math.sin(u)*.74)).setLength(v.length()*.74)
   grow(b,dir,r*.62,depth-1)
  }
 }
 grow(new V(),new V(.13,1.13,.14),.18,4)
 leafGeom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 leafGeom.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 leafGeom.setAttribute('color',new T.Float32BufferAttribute(colors,3));leafGeom.computeVertexNormals()
 const foliage=mesh(scene,leafGeom,new T.MeshLambertMaterial({map:maps.leaf,alphaTest:.4,vertexColors:true,side:T.DoubleSide,emissive:red?0x100100:0x000408}))
 foliage.position.copy(tree.position);foliage.scale.copy(tree.scale)
}
export function court(scene,p,low){
 const g=group(scene),plinth=group(scene),pair=group(scene),shelf=group(scene),posts=[]
 const floorMats=[0x89939a,0x788891,0x677886,0x697f84].map(c=>material(c,'rock',.29))
 for(let i=-3;i<=3;i++)for(let k=-2;k<9;k++){
  if(Math.abs(i)>1&&k<1)continue
  const x=i*.95+(k%2)*.16
  box(g,floorMats[Math.floor(rand()*4)],x,-.129-rand()*.008,k*.62,.945,.26,.615,.019)
 }
 box(g,p.black,0,-.39,1.82,2.86,.37,6.7)
 for(let i=0;i<3;i++){
  stepBand(plinth,1.401-i*.16,.061+i*.108,.069)
  cyl(plinth,i===1?p.black:p.stone,0,.06+i*.108,0,1.38-i*.16,.115,1.4-i*.16,64)
  cyl(plinth,p.brass,0,.099+i*.108,0,1.4-i*.16,.014,1.4-i*.16,64)
 }
 for(let s of [-1,1]){
  const x=s*3.32
  railing(g,p,x,0,2.83,4.94,4,pi/2)
  if(s<0)railing(g,p,s*2.51,0,.35,1.54,2)
  for(let z of [.44,3.75,6.12]){
   cyl(g,p.wood,x,2,z,.135,4,.17)
   for(let [y,r,h,m] of [[.17,.24,.34,p.black],[.35,.225,.06,p.stone],[.42,.17,.088,p.brass],[2.85,.156,.062,p.gold],[3,.172,.03,p.gold],[3.21,.27,.23,p.wood]]){
    cyl(g,m,x,y,z,r,h)
   }
   box(g,p.wood,x-s*.28,3.24,z,.94,.12,.16)
   branch(g,p.wood,new V(x,2.86,z),new V(x-s*.52,3.22,z),.059)
   cyl(g,p.gold,x-s*.56,2.92,z,.009,.64)
   posts.push(lamp(scene,p,x-s*.56,2.35,z,1.08))
  }
  box(g,p.wood,x,3.46,3,.24,.28,6.42)
  const light=new T.PointLight(0xff6824,4,4.8);light.position.set(x-s*.56,2.21,.68);scene.add(light)
  for(let k=0;k<20;k++){
   let d=.36+rand()*.91
   const o=mesh(g,new T.DodecahedronGeometry(d,1),k%2?p.black:p.stone,s*((s===1?4.4:2.35)+rand()*4),-.36,-1.1-rand()*2.1)
   o.scale.y=.39+rand()*.71;o.rotation.y=rand()*pi
  }
 }
 pavilion(g,p,-7.7,.16,-12.5,1.03,3)
 pavilion(g,p,10.1,0,-10,1.19,2)
 pavilion(g,p,14,0,-20,.91,4)
 for(let k=0;k<11;k++){
  const x=rand()*13-6.5,z=-3-rand()*6
  cyl(g,p.dark,x,-.35,z,.143,.067,.124,8)
  cyl(g,p.rim,x,-.25,z,.059,.14,.085,8)
  glow(g,x,-.21,z,.76,.59)
 }
 maple(scene,g,p,-4.54,-1.65,1.27,true)
 maple(scene,g,p,4.95,-2.82,-.94,false)
 batch(g)
 for(let s of [-1,1]){
  const c=group(pair,s*1.24,0,0)
  for(let [y,r,h,m] of [[.04,1.16,.18,p.black],[.132,1.099,.025,p.gold],[.21,1.07,.14,p.stone],[.29,1.04,.025,p.brass],[.329,1.013,.06,p.black]]){
   cyl(c,m,0,y,0,r,h,r,64)
  }
 }
 for(let s of [-1,1]){
  cyl(shelf,p.wood,s*.87,1.78,-.31,.052,3.54)
  for(let y of [.07,1.69,3.47])cyl(shelf,p.gold,s*.87,y,-.31,.078,.096)
 }
 for(let y of [.03,1.69,3.52])box(shelf,p.black,0,y,-.26,1.94,.095,.32,.022)
 batch(pair);batch(shelf);batch(plinth)
 const moon=new T.DirectionalLight(0x8dcfff,1.76)
 moon.position.set(4,6,-5);moon.castShadow=true
 moon.shadow.mapSize.setScalar(low?512:1536)
 Object.assign(moon.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:24})
 moon.shadow.normalBias=.024;moon.shadow.bias=-.00024;moon.shadow.autoUpdate=false;moon.shadow.needsUpdate=true
 scene.add(moon,new T.HemisphereLight(0x93bfea,0x314960,.55))
 return {plinth,pair,shelf,posts,moon}
}
export function stand(scene,p){
 const root=group(scene),g=group(root)
 for(const [r,h,z,m] of [[1.1,.21,-.157,p.black],[1.064,.06,-.038,p.bronze],[1,.035,-.015,p.stone]]){
  cyl(g,m,0,0,z,r,h,r,128).rotation.x=pi/2
 }
 for(const [r,w,z,m] of [[1.08,.025,-.04,p.gold],[1.047,.028,-.015,p.bronze],[1.01,.009,.008,p.brass],[.945,.021,.002,p.gold],[.922,.008,.011,p.bronze]])ring(g,m,0,0,z,r,w,144)
 bezel(g,p)
 for(let i=0;i<96;i++){
  const a=i*tau/96,x=Math.sin(a),y=Math.cos(a)
  const gem=box(g,i%4?p.brass:p.gold,.979*x,.979*y,.011,.032,.032,.014)
  gem.rotation.z=-a+pi/4
  if(i%12===0){
   const loop=ring(g,p.gold,1.076*x,1.076*y,-.027,.063,.012,16)
   box(g,p.bronze,loop.position.x,loop.position.y,-.037,.08,.08,.061).rotation.z=pi/4-a
  }
 }
 for(let s of [-1,1]){
  box(g,p.black,s*.56,-.969,-.14,.155,.45,.29,.04)
  for(const y of [-.92,-1.13])box(g,p.brass,s*.56,y,-.14,.171,.045,.314,.012)
 }
 for(const [y,w,h,m] of [[-1.19,1.68,.101,p.black],[-1.245,1.78,.028,p.gold],[-1.3,1.85,.113,p.stone]]){
  box(g,m,0,y,-.097,w,h,.56,.018)
 }
 batch(g)
 return root
}

