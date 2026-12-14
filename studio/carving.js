import * as T from 'three'
import {maps,mesh,V} from './art.js'
import {evidence,center,magnification} from './evidence.js'
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export async function prepare(i,low){
 const asset=COURT.works[i]
 const h=new Uint16Array(decode(asset.height).buffer)
 const mask=new T.DataTexture(decode(asset.shadow),512,512)
 mask.flipY=true;mask.needsUpdate=true
 const normal=await new T.TextureLoader().loadAsync(asset.normal)
 
 function surface(real,count=low?170:340){
  const geo=new T.PlaneGeometry(2,2,real?count:1,real?count:1)
  const pos=geo.attributes.position
  if(real)for(let j=0;j<pos.count;j++){
   const x=Math.round((pos.getX(j)+1)*255.5),y=Math.round((1-pos.getY(j))*255.5)
   pos.setZ(j,h[y*512+x]*asset.depth*2/65535)
  }
  return geo
 }
 const flat=surface(false),solid=surface(true),grid=surface(true,42)
 return {focus:evidence(normal,mask.image.data,i===0),normal,mask,flat,solid,grid,
  heights:i===1?h:null,depth:asset.depth,
  dispose(){for(let a of [normal,mask,flat,solid,grid])a.dispose()}}
}
export function carving(parent,work,focusAmount){
 const mat=new T.ShaderMaterial({
  uniforms:{spot:{value:new T.Vector2()},marked:{value:false},focusAmount,wear:{value:maps.patina},stone:{value:maps.rock},field:{value:work.normal},bits:{value:work.mask},dir:{value:new V()},printDir:{value:new V().fromArray(COURT.lights[7])},channel:{value:0},bit:{value:1},style:{value:0},mode:{value:0}},
  vertexShader:`
  varying vec2 st;
  void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  varying vec2 st;
  uniform sampler2D stone,field,bits,wear;
  uniform vec3 dir,printDir;
  uniform vec3 aperture;
  uniform int channel,style,mode;
  uniform float bit,focusAmount;
  uniform bool marked;
  uniform vec2 spot;
  void main(){
    float radius=length(st-.5)*2.;
    if(radius>.931)discard;
    // Keep the marker attached to the same texels for the entire zoom.
    vec2 at=mode==4?mix(st,spot+(st-.5)/${magnification},focusAmount):st;
    vec3 n=normalize(texture2D(field,at).rgb*2.-1.);
    vec4 bytes=texture2D(bits,at);
    float shadow=mod(floor(floor(255.*bytes[channel]+.5)/bit),2.);
    if(dir.z>.999)shadow=0.;
    // The study removes occlusion only inside the on-screen probe.
    if(aperture.z>0.){
      // Cap the footprint in texture space too, especially on small screens.
      float r=max(distance(gl_FragCoord.xy,aperture.xy)/aperture.z,distance(st,spot)*512./12.);
      shadow*=smoothstep(.78,1.,r);
    }
    float lambert=max(0.,dot(n,dir));
    float lit=lambert*(style==0?1.-shadow:1.);
    if(style==2)lit=n.z*dir.z;
    // Exhibit print holds the entire appearance sampled at the starting lamp.
    // The study moves only in azimuth so the flat sheet's incidence stays constant.
    if(style==3){
      lambert=max(0.,dot(n,printDir));lit=lambert;
    }
    float grain=texture2D(stone,at).r;
    float edge=1.-smoothstep(.86,.95,radius)*.64;
    vec3 patina=texture2D(wear,at).rgb;
    float etch=texture2D(wear,at*2.6).b;
    vec3 clay=mix(vec3(.162,.237,.205),vec3(.68,.62,.43),grain*.69+patina.g*.31);
    clay*=.77+.5*etch;
    clay=mix(clay,vec3(.76,.5,.204),.3*smoothstep(.67,.92,patina.r));
    
    vec3 light=vec3(1.,.73,.41)*1.84;
    vec3 amb=vec3(.156,.26,.35)*(.78+.22*n.z);
    vec3 color=clay*(amb+light*lit)*edge;
    if(style!=2 && dir.z<.99){
      vec3 h=normalize((style==3?printDir:dir)+vec3(0.,0.,1.));
      color+=vec3(.66,.45,.2)*pow(max(dot(n,h),0.),22.)*lit*(.38+patina.g);
    }
    if(mode==1)color=style==2?vec3(.5,.5,1.):n*.5+.5;
    if(mode==2)color=mix(color*.45,vec3(1.,.16,.018),style==0?shadow*step(.04,lambert):0.);
    if(mode==4 && marked){
      vec2 d=abs(at-spot);
      float r=max(d.x,d.y),px=max(fwidth(at.x),fwidth(at.y));
      float line=abs(r-.055)/px;
      float corner=smoothstep(.029,.029+px,min(d.x,d.y));
      float stroke=mix(.45,1.15,corner);
      color*=1.-.19*(1.-focusAmount)*smoothstep(.058,.078,r);
      color=mix(color,vec3(.035,.016,.006),.74*(1.-smoothstep(stroke+.2,stroke+1.25,line)));
      color=mix(color,vec3(1.,.71,.22),1.-smoothstep(stroke-.4,stroke+.45,line));
    }
    if(mode==3)color=vec3(.065,.79,.74);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`
 })
 const o=mesh(parent,work.solid,mat,0,0,.004)
 o.castShadow=false
 const aperture=new V()
 mat.uniforms.aperture={value:aperture}
 return {o,aperture,update(work,real,view,lamp,style,mode=0,point=null){
   aperture.set(0,0,0)
   o.geometry=real&&view&&mode!==4?(mode===3?work.grid:work.solid):work.flat
   const u=mat.uniforms
   u.field.value=work.normal;u.bits.value=work.mask
   u.dir.value.fromArray(COURT.lights[lamp])
   u.channel.value=Math.floor(lamp%32/8);u.bit.value=1<<(lamp%8)
   u.spot.value.fromArray(point||center);u.marked.value=point!==null
   u.style.value=style;u.mode.value=mode
   mat.wireframe=mode===3
 }}
}

