import * as T from 'three'
import {paperDesign} from './metal.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export const pi=Math.PI, tau=2*pi, V=T.Vector3
let seed=74
export const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const maps={}
export async function textures(){
 const loader=new T.TextureLoader()
 await Promise.all(['rock','wood','waves','cloud'].map(async key=>{
  const m=maps[key]=await loader.loadAsync(COURT[key])
  m.wrapS=m.wrapT=T.RepeatWrapping
  m.anisotropy=4
  if(['rock','wood'].includes(key)) m.colorSpace=T.SRGBColorSpace
 }))
}
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group(); parent.add(g); g.position.set(x,y,z);return g
}
export function mesh(g,geo,mat,x=0,y=0,z=0){
 const o=new T.Mesh(geo,mat);g.add(o);o.position.set(x,y,z);o.receiveShadow=o.castShadow=!mat.isMeshBasicMaterial;return o
}
export const box=(g,m,x,y,z,w,h,d,b=0)=>mesh(g,b?new RoundedBoxGeometry(w,h,d,1,b):new T.BoxGeometry(w,h,d),m,x,y,z)
export const cyl=(g,m,x,y,z,r,h,r2=r,n=24)=>mesh(g,new T.CylinderGeometry(r,r2,h,n),m,x,y,z)
export function branch(g,m,a,b,r,r2=r,n=7){
 const v=b.clone().sub(a),o=cyl(g,m,...a.clone().lerp(b,.5),r2,v.length(),r,n)
 o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return o
}
export const ring=(g,m,x,y,z,r,w,n=96)=>mesh(g,new T.TorusGeometry(r,w,8,n),m,x,y,z)
export const basic=color=>new T.MeshBasicMaterial({color})
export function material(color,map,roughness=.71,metalness=0){
 return new T.MeshStandardMaterial({color,map:maps[map]||null,roughness,metalness,bumpMap:maps[map]||null,bumpScale:map==='wood'?.012:.019})
}
export function palette(){
 return {stone:material(0x899796,'rock'),black:material(0x354950,'rock',.42),
  tile:material(0x465861,'rock',.33),wood:material(0x893924,'wood',.47),
  bark:material(0x493a32,'wood'),brass:material(0xf1aa54,'rock',.4,.31),
  gold:material(0xc48a4b,null,.32,.42),bronze:material(0x35645e,'rock',.41,.28),
  dark:material(0x23191b,'wood'),light:basic(0xffc477),rim:basic(0xff9134)}
}
// Bake static groups per material, preserving a small draw list.
export function batch(g){
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),items=new Map(),old=[]
 g.traverse(o=>{
  if(!o.isMesh||o.isSprite||o.isInstancedMesh)return
  const mat=o.material
  if(!items.has(mat))items.set(mat,[])
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  items.get(mat).push(geo);old.push(o)
 })
 old.forEach(o=>{o.removeFromParent();o.geometry.dispose()})
 for(const [mat,geos] of items){
  const obj=mesh(g,mergeGeometries(geos),mat)
  obj.castShadow=!mat.transparent&&!mat.isMeshBasicMaterial
  geos.forEach(geo=>geo.dispose())
 }
}
export function painted(n,draw){
 const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
let halo
function haloMap(){return halo??=painted(128,c=>{
 const s=c.createRadialGradient(64,64,0,64,64,64)
 for(const [r,a] of [[0,1],[.14,.63],[.38,.21],[.7,.055],[1,0]])s.addColorStop(r,'rgba(255,255,255,'+a+')')
 c.fillStyle=s;c.fillRect(0,0,128,128)
})}
export function glow(g,x,y,z,size,alpha=.45,color=0xff6115){
 const o=new T.Sprite(new T.SpriteMaterial({map:haloMap(),color,transparent:true,opacity:alpha,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
 o.position.set(x,y,z);o.scale.setScalar(size);g.add(o);return o
}
export function lamp(parent,p,x,y,z,scale=1){
 const g=group(parent,x,y,z);g.scale.setScalar(scale)
 const points=[]
 for(let i=0;i<=32;i++){
  const u=i/32,r=.114+.075*Math.sin(pi*u)**.57+.004*Math.cos(u*tau*16)
  points.push(new T.Vector2(r,(u-.5)*.45))
 }
 const paper=painted(256,(c,n)=>{
  const grad=c.createLinearGradient(0,0,0,n)
  for(const [a,b] of [[0,'#b02c11'],[.18,'#ff7922'],[.49,'#ffea9a'],[.78,'#ff9a2c'],[1,'#bb3411']])grad.addColorStop(a,b)
  c.fillStyle=grad;c.fillRect(0,0,n,n)
  c.fillStyle='#80200066'
  for(let i=0;i<256;i+=16){c.fillRect(i,0,1,n);c.fillRect(0,i,n,1)}
  c.fillStyle='#ffdc6e';for(let a of [24,30,224,230])c.fillRect(0,a,n,2)
  paperDesign(c)
 })
 mesh(g,new T.LatheGeometry(points,32),new T.MeshBasicMaterial({map:paper,color:new T.Color(1.93,1.32,.89)}))
 for(let s of [-1,1]){
  cyl(g,p.dark,0,.244*s,0,.108,.043)
  cyl(g,p.gold,0,.225*s,0,.13,.015)
 }
 for(let j=0;j<19;j++){
  const a=tau*j/19
  branch(g,p.wood,new V(.017*Math.cos(a),-.31,.017*Math.sin(a)),new V(.043*Math.cos(a),-.515-.01*Math.sin(a*7),.043*Math.sin(a)),.004,.008,4)
 }
 cyl(g,p.wood,0,-.42,0,.02,.21,.034)
 cyl(g,p.brass,0,-.313,0,.033,.066)
 glow(g,0,0,.145,1.92,.55)
 batch(g)
 return g
}

