// Score equal-size patches on the shared normal grid after a player answers.
// A null result means the images agree. The center is still available for comparison.
export const magnification=3.6
export const center=[.5,.5]

export function region([x,y]){
 const col=x<.41?0:x>.59?2:1,row=y>.59?0:y<.41?2:1
 return ['左上','上方','右上','左侧','中央','右侧','左下','下方','右下'][row*3+col]
}

// One transition drives both plates. Releasing a hold or changing the light
// never schedules a callback that could fire in the next round.
export class FocusView{
 constructor(){this.clear()}
 clear(){
  this.work=null;this.light=null;this.point=null;this.age=0;this.progress=0
  this.stage='';this.keyHeld=false
 }
 select(work,light){
  if(this.work===work&&this.light===light)return
  this.work=work;this.light=light;this.point=work.focus(light)
  this.age=0;this.progress=0;this.stage='locate'
 }
 advance(dt,pressed,reduced){
  const hold=pressed||this.keyHeld
  this.age+=dt
  // Allow the side view to straighten before bringing the detail forward.
  const delay=this.point ? .86 : .38
  const target=hold?0:reduced||this.age>=delay?1:0
  const step=reduced?1:dt/(hold ? .25 : .68)
  this.progress+=Math.sign(target-this.progress)*Math.min(Math.abs(target-this.progress),step)
  const p=this.progress
  this.stage=hold?'original':p===1?'detail':p===0?'locate':'zoom'
  return p*p*(3-2*p)
 }
}

export function evidence(normal,bits,baked){
 if(!baked&&!bits.some(Boolean))return ()=>null
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d')
 ctx.drawImage(normal.image,0,0)
 const rgb=ctx.getImageData(0,0,512,512).data,cache=new Map()
 return function focus(k){
  if(cache.has(k))return cache.get(k)
  const [x,y,z]=COURT.lights[k],byte=k>>3,mask=1<<(k&7)
  const scores=new Float32Array(64*64)
  for(let row=1;row<512;row+=2)for(let col=1;col<512;col+=2){
   const j=(row*512+col)*4
   const nx=rgb[j]-127.5,ny=rgb[j+1]-127.5,nz=rgb[j+2]-127.5
   const length=Math.sqrt(nx*nx+ny*ny+nz*nz)
   const l=Math.max(0,(nx*x+ny*y+nz*z)/length)
   const flat=baked?z*nz/length:l
   const real=bits[j+byte]&mask?0:l
   scores[(row>>3)*64+(col>>3)]+=Math.abs(flat-real)
  }
  let best=0,point=null
  for(let r=11;r<53;r++)for(let c=11;c<53;c++){
   if((r-32)**2+(c-32)**2>20**2)continue
   let sum=0
   for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
    sum+=scores[(r+a)*64+c+b]*Math.max(0,1-(a*a+b*b)*.052)
   }
   if(sum>best){best=sum;point=[(c+.5)/64,1-(r+.5)/64]}
  }
  cache.set(k,point)
  return point
 }
}

