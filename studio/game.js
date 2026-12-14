export const chapters=[
 ['山河归帆','留意山尖。印上去的明暗不会跟着灯转。','印上去的明暗只会整体变暗。真山脊背光时，会把影子投到山谷里。'],
 ['莲华照水','两朵莲花都会随光变亮。找花瓣投在下一层的影子。','两边的花瓣都能随光变色。只有凸起的花瓣能挡住照向下一层的光。'],
 ['檐下听风','看看屋檐下方，哪一侧多了一道投影？','假屋檐用法线模拟朝向，能改变明暗，却挡不住光。转到侧面再看瓦片。'],
 ['雾隐孤舟','若两幅图完全相同，别靠运气选。','此关关闭投影，两边的表面朝向完全匹配。换灯也无法分辨。揭晓时高度放大了 16 倍。']
]
export const directions=['右','右偏上','右上','上偏右','上','上偏左','左上','左偏上','左','左偏下','左下','下偏左','下','下偏右','右下','右偏下']
export const describe=k=>directions[k%16]+'方 · '+(k<16?'低灯':'高灯')
export class Game{
 constructor(){this.reset()}
 reset(){Object.assign(this,{level:0,phase:'learn',real:0,light:7,spent:null,answer:null,score:0,mode:0,source:'self',touched:false})}
 get free(){return ['learn','review'].includes(this.phase)}
 get win(){return this.answer===(this.level===3?2:this.real)}
 get lit(){return this.phase==='choose'?32:this.light}
 get side(){return this.real?'乙':'甲'}
 round(){
  if(!this.free)return
  if(this.phase==='review'&&++this.level===4){this.reset();return}
  Object.assign(this,{phase:'choose',real:Math.random()<.5?0:1,spent:null,mode:0,source:'self',light:6,answer:null})
 }
 turn(k){
  if(this.phase==='answer'||!Number.isInteger(k)||k<0||k>=32)return
  this.light=k;this.touched=true;this.source='move'
 }
 expose(){
  if(this.phase!=='choose'||this.spent!==null)return
  this.spent=this.light;this.phase='answer'
 }
 submit(k){
  if(this.phase!=='answer'||![0,1,2].includes(k))return
  this.answer=k;this.phase='review';this.source='self'
  if(this.win)this.score++
 }
}

