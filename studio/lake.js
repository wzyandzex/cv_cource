import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {V,maps,rand,mesh,group,material,batch,pi,glow} from './art.js'
export function lake(scene,time,low){
 const uniforms={moonX:{value:.31},noiseMap:{value:maps.cloud},time}
 const sky=mesh(scene,new T.SphereGeometry(155,48,30),new T.ShaderMaterial({
  uniforms,depthWrite:false,side:T.BackSide,
  vertexShader:`
    varying vec3 pos;
    void main(){ pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`
  varying vec3 pos;
  uniform sampler2D noiseMap;
  uniform float time,moonX;
  float n(vec2 p){return texture2D(noiseMap,p).r;}
  void main(){
   vec3 dir=normalize(pos-cameraPosition);
   vec2 uv=vec2(atan(dir.x,-dir.z),asin(dir.y));
   vec2 q=uv*vec2(.62,1.55)+vec2(time*.001,0.);
   float clouds=.68*n(q)+.22*n(2.8*q)+.1*n(q*9.);
   float d=length(dir-normalize(vec3(moonX,.207,-1.)));
   vec3 c=mix(vec3(.168,.381,.464),vec3(.004,.013,.05),smoothstep(-.087,.294,uv.y));
   c*=.60+.55*clouds;
   c+=vec3(.047,.131,.19)*exp(-d*5.)+vec3(.54,.56,.48)*exp(-d*22.);
   c+=vec3(.012,.027,.039)*smoothstep(.45,.8,clouds);
   c=mix(c,vec3(1.24,1.16,.89)*(.95+.22*n(uv*6.)),1.-smoothstep(.048,.049,d));
   c*=1.-.42*smoothstep(.53,.75,clouds);
   c+=vec3(.21,.27,.29)*exp(-d*9.);
   vec2 id=floor(uv*530.);
   float star=fract(sin(dot(id,vec2(13.154,117.131)))*41231.871);
   c+=smoothstep(.997,1.,star)*smoothstep(.15,.4,uv.y)*.42;
   for(int i=0;i<0;i++){
    float j=float(i);
    float x=uv.x*(.66-.079*j)+j*.23;
    float a=n(vec2(x*.22,j*.29));
    float b=n(vec2(x*.45,j*.21));
    float h=(.274-.043*j)*(.10+.87*a+.51*b)+.025*n(vec2(x,j*.157))-.06;
    h-=.17*exp(-abs(uv.x-moonX)*5.);
    float mist=exp(-max(0.,uv.y)*13.);
    vec3 rock=mix(vec3(.032,.115,.193),vec3(.001,.006,.019),.24*j);
    rock+=vec3(.015,.071,.108)*mist*(.58+.64*clouds);
    rock*=.74+.43*n(uv*vec2(3.,.63)+j*.27);
    c=mix(c,rock,1.-smoothstep(h-.0015,h+.0015,uv.y));
   }
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.castShadow=sky.receiveShadow=false;sky.renderOrder=-10
 const water=new Reflector(new T.PlaneGeometry(190,190),{textureWidth:low?352:864,textureHeight:low?224:512,multisample:0,clipBias:.001})
 water.rotation.x=-pi/2;water.position.y=-.38
 const m=water.material
 m.uniforms.time=time;m.uniforms.wave={value:maps.waves}
 m.vertexShader='varying vec2 world;\n'+m.vertexShader.replace('vUv =','world=position.xy; vUv =')
 m.fragmentShader=`
 uniform sampler2D tDiffuse,wave;
 uniform float time;
 varying vec2 world;
 varying vec4 vUv;
 void main(){
  vec2 p=world*vec2(.065,.126);
  vec3 n=texture2D(wave,p+vec2(.008,-.018)*time).rgb+texture2D(wave,p*.43+vec2(-.009,.014)*time).gbr-1.;
  vec2 uv=vUv.xy/vUv.w;
  vec2 dd=vec2(n.r*.012,(n.g+n.b)*.058);
  vec3 col=texture2D(tDiffuse,uv+dd).rgb;
  col=col*.76*vec3(.66,.94,1.)+vec3(.001,.007,.016);
  col+=vec3(.1,.2,.24)*smoothstep(.46,.89,n.b);
  vec3 eye=normalize(cameraPosition-vec3(world.x,-.38,-world.y));
  vec3 norm=normalize(vec3(n.x*.16,1.,n.z*.18));
  float m=max(0.,dot(reflect(-eye,norm),normalize(vec3(.323,.207,-1.))));
  col+=vec3(.86,.95,1.)*(.41*pow(m,560.)+.068*pow(m,62.));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`
 scene.add(water)
 const shore=group(scene),rock=material(0x192d44,'rock')
 for(let i=0;i<82;i++){
  const a=rand()*6.28,d=14+rand()*29,h=(1+rand()*7)*Math.min(1,Math.abs(Math.sin(a)-.33)*2)
  const geo=new T.DodecahedronGeometry(1,3)
  const v=geo.attributes.position
  for(let k=0;k<v.count;k++){
   let x=v.getX(k),y=v.getY(k),z=v.getZ(k)
   const t=1+.09*Math.sin(x*17+z*3+y*6)+.07*Math.cos(z*25-y*6)
   v.setXYZ(k,x*t+y*.25,y*t,z*t)
  }
  geo.computeVertexNormals()
  const w=2+rand()*2
  // Clear a sightline down the gallery and keep shore rocks outside the walkway.
  if(-d*Math.cos(a)>7 && Math.abs(d*Math.sin(a))<7.5)continue
  if(Math.cos(a)<.4||Math.abs(Math.sin(a))>.68)mesh(shore,geo,rock,d*Math.sin(a),-h*.47-1,-d*Math.cos(a)).scale.set(w,h,3)
 }
 batch(shore)
 const flies=group(scene)
 for(let i=0;i<55;i++){
  const o=glow(flies,rand()*14-7,rand()*3,rand()*9-6,.024+rand()*.048,.8,0xffd674)
  o.userData.home=o.position.clone()
 }
 const mirror=water.onBeforeRender
 let ticks=0
 water.onBeforeRender=function(...args){
   if((ticks++%(low?5:2))===0)mirror.apply(this,args)
 }
 return t=>{uniforms.moonX.value=innerWidth/innerHeight<.87?.093:.323;flies.children.forEach((o,i)=>{
   o.position.y=o.userData.home.y+.17*Math.sin(t*.91+i)
   o.position.x=o.userData.home.x+.23*Math.cos(t*.54+i)
   o.material.opacity=.42+.39*Math.sin(t*1.32+i)
 })}
}

