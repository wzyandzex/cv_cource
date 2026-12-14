import * as T from 'three'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
export function finish(renderer,scene,camera,low){
 if(low||!renderer.extensions.has('EXT_color_buffer_float'))return {resize(){},draw(){renderer.render(scene,camera)}}
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:0})
 const composer=new EffectComposer(renderer,target)
 composer.setPixelRatio(1)
 composer.addPass(new RenderPass(scene,camera))
 const bloom=new UnrealBloomPass(new T.Vector2(512,320),.29,.59,.84)
 composer.addPass(bloom)
 const grade=new ShaderPass({
  uniforms:{tDiffuse:{value:null}},
  vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st; uniform sampler2D tDiffuse;
   void main(){
     vec3 c=texture2D(tDiffuse,st).rgb;
     vec2 r=st-.5;
     c*=1.13-.62*dot(r,r);
     c=mix(c,c*vec3(.73,1.03,1.08),1.-smoothstep(.0,.28,c.r));
     c=pow(max(c,vec3(.0)),vec3(1.038));
     c=c*(1.+c*.14)/(1.+c*.45);
     float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
     gl_FragColor.rgb+=(grain-.5)*.014;
   }`
 })
 composer.addPass(grade)
 return {resize(){
  const size=renderer.getDrawingBufferSize(new T.Vector2())
  composer.setSize(size.x,size.y)
  bloom.setSize(Math.floor(size.x*.6),Math.floor(size.y*.6))
 },draw(blind){
  // Shared blind exposures must not pick up local bloom or vignetting.
  if(blind)renderer.render(scene,camera)
  else composer.render()
 }}
}

