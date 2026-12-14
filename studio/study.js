// The study is unscored. Keep its lights and discoveries separate from Game.spent.
export class Study {
 constructor(){
  this.index=-1
  this.seen=new Set()
 }
 open(i){
  Object.assign(this,{index:i,k:7,moved:false,edge:false,turned:false,through:false,verified:false,pin:null,miss:false,back:false,previous:null})
 }
 get active(){return this.index>=0}
 get done(){return this.index===0?this.moved:this.index===1?this.turned&&this.moved:this.verified}
 turn(k){
  if(!this.active||this.edge||k===this.k||!Number.isInteger(k)||k<0||k>15)return
  this.k=k
  if(Math.cos(k*Math.PI/8)>.55)this.moved=true
  this.pin=null;this.through=false;this.miss=false;this.verified=false;this.back=false;this.previous=null
 }
 side(){
  if(!(this.index===1&&this.moved||this.index===2&&this.verified&&this.pin))return
  this.edge=!this.edge;this.turned=true
 }
 test(point,back=false){
  if(this.index!==2||this.edge||this.through&&!this.back)return
  this.previous=null
  this.pin=point;this.miss=!point;this.verified=false;this.back=back&&!!point;this.through=false
 }
 compare(point){
  if(!this.edge||!this.verified||!point)return
  this.previous={pin:this.pin,through:this.through}
  this.pin=point;this.edge=false;this.back=true;this.verified=false;this.through=false
 }
 resume(){
  if(!this.previous)return
  Object.assign(this,this.previous,{previous:null,back:false,verified:true,edge:true})
 }
 toggle(){
  if(!this.pin)return
  this.through=!this.through;this.verified=!this.back
 }
}

// Reconstruct the same height field and sampling events as src.optics.mask.
// t increases from the selected texel towards the light, in pixel widths.
// The LAST crossing in that direction is the first hit of the incoming beam.
export function lightSection({heights,depth},[u,v],[lx,ly,lz]){
 const x=Math.round(u*512-.5),y=Math.round((1-v)*512-.5)
 const q=Math.hypot(lx,ly)
 if(!q||!(lz>0))return null
 const dx=lx/q,dy=-ly/q,slope=lz/q,unit=512*depth/65535
 const height=t=>{
  const px=x+dx*t,py=y+dy*t,i=Math.floor(px),j=Math.floor(py)
  if(i<0||j<0||i>=511||j>=511)return 0
  const a=px-i,b=py-j,m=j*512+i
  return unit*((1-b)*((1-a)*heights[m]+a*heights[m+1])+b*((1-a)*heights[m+512]+a*heights[m+513]))
 }
 const z=height(0),ray=t=>z+slope*t
 const sx=1/Math.abs(dx),sy=1/Math.abs(dy)
 let tx=sx,ty=sy,next=.5,last=0,end=0
 while(true){
  const t=Math.min(tx,ty,next)
  if(t===tx)tx+=sx
  if(t===ty)ty+=sy
  if(t===next)next+=.5
  if(height(t)>ray(t)+512e-8){last=t;end=0}
  else if(last&&!end)end=t
  if(ray(t)>=512*depth||t>Math.SQRT2*512)break
 }
 if(!last||!end)return null
 for(let i=0;i<16;i++){
  const t=(last+end)/2
  if(height(t)>ray(t))last=t
  else end=t
 }
 const hit=(last+end)/2
 return {height,ray,hit,angle:Math.atan2(lz,q)*180/Math.PI,uv:[u+dx*hit/512,v-dy*hit/512]}
}

// Match the packed visibility byte and decoded cosine in carving.js. A dark
// back-facing texel alone cannot prove that another petal blocked a ray.
function cosine(rgb,j,dir){
 const a=rgb[j]-127.5,b=rgb[j+1]-127.5,c=rgb[j+2]-127.5
 return (a*dir[0]+b*dir[1]+c*dir[2])/Math.sqrt(a*a+b*b+c*c)
}

// When a tap misses a cast shadow, keep the actual point if it faces away.
// For the guided comparison look for a broad patch, away from the rim.
export function backFacing(rgb,dir,uv,bits,k){
 if(uv){
  const x=Math.floor(uv.x*512),y=Math.floor((1-uv.y)*512)
  return cosine(rgb,(512*y+x)*4,dir)<-.05?[(x+.5)/512,1-(y+.5)/512]:null
 }
 let best=0,point=null
 for(let y=64;y<448;y+=2)for(let x=64;x<448;x+=2){
  const dist=Math.hypot(x-256,y-256)
  if(dist>192)continue
  const j=(y*512+x)*4
  if(cosine(rgb,j,dir)>-.25)continue
  let score=0
  for(let r=-12;r<=12;r+=2)for(let c=-12;c<=12;c+=2){
   if(r*r+c*c>144)continue
   const m=j+4*(512*r+c)
   const l=cosine(rgb,m,dir)
   score+=1-Math.max(0,l)*(bits[m+(k>>3)]&(1<<(k&7))?8:1)
  }
  score/=1+dist/2048
  if(score>best){best=score;point=[(x+.5)/512,1-(y+.5)/512]}
 }
 return point
}

export function shadowFinder(rgb,bits,work){
 const hints=new Map()
 return (k,dir,uv=null)=>{
  if(!uv&&hints.has(k))return hints.get(k)
  const energyAt=j=>{
   if(!(bits[j+(k>>3)]&(1<<(k&7))))return 0
   return Math.max(0,cosine(rgb,j,dir))
  }
  const u=uv?uv.x*512:256,v=uv?(1-uv.y)*512:256
  const radius=uv?6:214,step=uv?1:3
  let best=0,point=null
  for(let y=Math.max(0,Math.floor(v-radius));y<=Math.min(511,v+radius);y+=step){
   for(let x=Math.max(0,Math.floor(u-radius));x<=Math.min(511,u+radius);x+=step){
    const dist=(x+.5-u)**2+(y+.5-v)**2
    if(dist>radius*radius||(x-256)**2+(y-256)**2>225**2)continue
    const j=(y*512+x)*4,energy=energyAt(j)
    if(energy<.15)continue
    let patch=0
    for(let r=-6;r<=6;r+=3)for(let c=-6;c<=6;c+=3)patch+=energyAt(j+4*(512*r+c))
    let score=(.32*energy+.68*patch/25)/(1+dist*(uv ? .13 : .000014))
    // Prefer a visible patch with enough room to distinguish both markers.
    // A manual pick always stays within six texels of the user's finger.
    if(!uv&&score>best){
     const cut=lightSection(work,[(x+.5)/512,1-(y+.5)/512],dir)
     if(!cut)continue
     score*=Math.min(1,cut.hit/85)
    }
    if(score>best){best=score;point=[(x+.5)/512,1-(y+.5)/512]}
   }
  }
  if(!uv)hints.set(k,point)
  return point
 }
}
