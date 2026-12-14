// The study is unscored. Keep its lights and discoveries separate from Game.spent.
export class Study {
 constructor(){
  this.index=-1
  this.seen=new Set()
 }
 open(i){
  Object.assign(this,{index:i,k:7,moved:false,edge:false,turned:false,through:false,verified:false,pin:null,miss:false})
 }
 get active(){return this.index>=0}
 get done(){return this.index===0?this.moved:this.index===1?this.turned&&this.moved:this.verified}
 turn(k){
  if(!this.active||k===this.k||!Number.isInteger(k)||k<0||k>15)return
  this.k=k
  if(Math.cos(k*Math.PI/8)>.55)this.moved=true
  this.pin=null;this.through=false;this.miss=false
 }
 side(){if(this.index===1&&!this.moved)return;this.edge=!this.edge;this.turned=true}
 test(point){
  if(this.index!==2||this.edge||this.through)return
  this.pin=point;this.miss=!point
 }
 toggle(){
  if(!this.pin)return
  this.through=!this.through;this.verified=true
 }
}

// Match the packed visibility byte and decoded cosine in carving.js. A dark
// back-facing texel alone cannot prove that another petal blocked a ray.
export function shadowFinder(rgb,bits){
 return (k,dir,uv=null)=>{
  const u=uv?uv.x*512:256,v=uv?(1-uv.y)*512:256
  const radius=uv?6:214,step=uv?1:3
  let best=0,point=null
  for(let y=Math.max(0,Math.floor(v-radius));y<=Math.min(511,v+radius);y+=step){
   for(let x=Math.max(0,Math.floor(u-radius));x<=Math.min(511,u+radius);x+=step){
    const dist=(x+.5-u)**2+(y+.5-v)**2
    if(dist>radius*radius||(x-256)**2+(y-256)**2>225**2)continue
    const j=(y*512+x)*4
    if(!(bits[j+(k>>3)]&(1<<(k&7))))continue
    const a=rgb[j]-127.5,b=rgb[j+1]-127.5,c=rgb[j+2]-127.5
    const energy=(a*dir[0]+b*dir[1]+c*dir[2])/Math.sqrt(a*a+b*b+c*c)
    if(energy<.15)continue
    const score=energy/(1+dist*(uv ? .16 : .000022))
    if(score>best){best=score;point=[(x+.5)/512,1-(y+.5)/512]}
   }
  }
  return point
 }
}
