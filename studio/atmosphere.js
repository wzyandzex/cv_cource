import * as T from 'three'
import {mesh,maps,pi,rand,V,group,glow} from './art.js'

export async function vista(scene,time,low){
 const loader=new T.TextureLoader()
 const [patina,...ranges]=await Promise.all([VISTA.patina,...VISTA.cliffs].map(src=>loader.loadAsync(src)))
 maps.patina=patina
 patina.wrapS=patina.wrapT=T.RepeatWrapping
 ranges.forEach((map,i)=>{
  const radius=[79,52,31][i],height=[.41,.35,.232][i]*radius
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const geo=new T.CylinderGeometry(radius,radius,height,160,1,true,pi-1.69,3.38)
  const mat=new T.MeshBasicMaterial({map,side:T.BackSide,alphaTest:.4,fog:false})
  mat.color.setRGB(.65,.71,.75)
  const ridge=mesh(scene,geo,mat,0,height*.5-.77,3)
  ridge.scale.x=-1
  const back=ridge.clone()
  back.rotation.y=pi;back.position.z=19;scene.add(back)
 })
 const mist=new T.ShaderMaterial({
  uniforms:{time,mask:{value:maps.cloud}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 st; void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`
    varying vec2 st;uniform sampler2D mask;uniform float time;
    void main(){
      vec2 p=st*vec2(3.,.7);
      float a=texture2D(mask,p+time*vec2(.003,.004)).r*.66+texture2D(mask,p*1.81-vec2(time*.007,.3)).r*.34;
      float fade=pow(max(0.,sin(st.y*3.14159)),3.)*smoothstep(.28,.74,a);
      gl_FragColor=vec4(.27,.56,.67,fade*.115);
      #include <colorspace_fragment>
    }`
 })
 for(let i=0;i<3;i++){
  const fog=mesh(scene,new T.PlaneGeometry(54,2.4+i*.96),mist,i*5,.52+i*.63,-6-i*7)
  fog.rotation.y=i*.21-.18;fog.castShadow=fog.receiveShadow=false
 }
 // Maple silhouettes are cut from a serrated, seven-lobed blade.
 const tex=document.createElement('canvas');tex.width=tex.height=128
 const ctx=tex.getContext('2d')
 ctx.translate(64,74)
 ctx.lineWidth=2;ctx.strokeStyle='white'
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-7,51);ctx.stroke()
 for(let j=-3;j<=3;j++){
  ctx.save();ctx.rotate(j*.669)
  const length=70-3*j*j
  ctx.beginPath();ctx.moveTo(0,0)
  for(let s of [1,-1]){
   for(let i=1;i<=18;i++){
    const t=s===1?i/18:1-i/18
    ctx.lineTo(s*Math.pow(Math.sin(Math.PI*t),.89)*(i%2?8:14)*(1.24-.59*t),-t*length)
   }
  }
  ctx.fillStyle='white';ctx.fill();ctx.restore()
 }
 maps.leaf=new T.CanvasTexture(tex)
 const count=low?16:42,leaf=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({map:maps.leaf,side:T.DoubleSide,alphaTest:.48,roughness:.82,emissive:0x381002}),count)
 const leaves=[]
 for(let i=0;i<count;i++){
  leaves.push({x:rand()>.38?-3.51-rand()*2.14:1.8+rand()*2.7,y:rand()*6,z:rand()*9-4,k:.038+rand()*.068})
  leaf.setColorAt(i,new T.Color().setHSL(rand()*.074,.82,.3+rand()*.29))
 }
 const transform=new T.Object3D()
 leaf.frustumCulled=false;scene.add(leaf)
 return (t,free)=>{
  leaf.visible=free
  leaves.forEach(({x,y,z,k},i)=>{
    const f=(t*.46+y)%6,h=Math.max(.017,5.25-f)
    const stop=h<.02
    transform.position.set(x+f*.36+.36*Math.sin((stop?5.25:f)*4+i),h,z+.23*Math.sin((stop?5.25:f)*3+i))
    transform.scale.setScalar(k*Math.min(1,(6-f)*4))
    transform.rotation.set(stop?-pi/2:i+f*4,stop?0:Math.sin(i+f*3),i+(stop?0:f))
    transform.updateMatrix();leaf.setMatrixAt(i,transform.matrix)
  })
  leaf.instanceMatrix.needsUpdate=true
 }
}

