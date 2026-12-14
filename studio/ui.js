import {chapters,describe} from './game.js'
import {magnification,region} from './evidence.js'
export const $=id=>document.getElementById(id)
const show=(id,on)=>$(id).hidden=!on
const set=(id,string)=>{if($(id).textContent!==string)$(id).textContent=string}
const lampName=({source,light})=>(source==='ai'?'算法选灯':source==='self'?'你的选择':'自由移灯')+'　'+light+' 号'
export function focusHud(game,{point,stage}){
 const original=stage==='original',detail=stage==='detail'
 document.body.dataset.focus=stage
 document.body.dataset.marked=String(!!point)
 const where=point?region(point):'中央'
 const scale=detail?magnification+' 倍':stage==='zoom'?'同步放大':'全图'
 set('detect',lampName(game)+'　·　'+where+'　'+scale)
 if(original){
  set('tip',point?'金框标出原图中的同一处。松开回到放大图。':'两幅全图明暗相同。松开再看中央细节。')
 }else if(!detail){
  set('tip',point?'看两幅石刻的'+where+'，对比金框内的明暗。':'两幅石刻明暗相同，一起放大中央看看。')
 }else{
  const tip=point?['对比金框内的山石明暗','看金框里花瓣投下的影子','看金框里楼阁的投影'][game.level]:game.level===3?'关闭投影，两边放大后仍然相同':'此处明暗相同'
  set('tip',tip+'。按住画面或 F 键看原位。')
 }
}
export function hud(game,side,focus){
 const {level,phase,light,mode,source,touched}=game
 const learn=phase==='learn',review=phase==='review',choose=phase==='choose'
 document.body.dataset.phase=phase
 const chapter=chapters[level]
 show('home',!learn);show('reset',game.free)
 show('play',learn);show('try',learn)
 show('dial',choose||review);show('confirm',choose)
 show('answers',phase==='answer');show('review',review)
 show('drag',learn&&!touched)
 show('detect',review)
 set('status',learn?'':['壹','贰','叁','肆'][level]+'  /  肆　'+chapter[0]+'　·　'+game.score+' 分')
 set('direction',describe(light))
 set('high',light<16?'抬高灯':'放低灯')
 set('guide',game.free?'拖动画面环视　·　滚轮靠近':choose?'← → 换方向　↑ ↓ 调高度':'A 选甲　B 选乙　空格选证据不足')
 set('try',touched?'再换一边':'换边照照')
 set('play',touched?'开始辨真　›':'进入挑战　›')
 for(let i=0;i<2;i++){
  show('label'+i,!learn)
  set('label'+i,(i?'乙':'甲')+(review?(game.real===i?' · 真浮雕':' · 平面'):''))
 }
 let title,tip
 if(learn){
  title=touched?'看见山脊背后的影子了吗？':'一盏灯，辨山水真假'
  tip=touched?'现在试试两幅石刻。你只能再开一盏灯，找出真浮雕。':'先试试真浮雕。把灯拖到右边，留意山影移向哪一侧。'
 }else if(choose){
  title='从哪边照，才能看出真假？'
  tip='箭头从灯的位置指向石刻。点亮后不能换灯。'
 }else if(!review){
  title='哪一幅是真浮雕？'
  tip=chapter[1]
 }else{
  title=(game.win?'答对了':'再看一眼')+'　·　'+(level===3?'证据不足　共 '+game.score+' / 4 分':game.side+' 是真浮雕')
  tip=[chapter[2],'颜色表示表面朝向。平整的蓝色代表朝前，其他颜色表示倾斜。',level===3?'本关关闭投影，所以两边都没有橙色标记。':'橙色标出被凸起遮住的区域。左右移灯，观察它往哪边走。','为看清起伏，这里稀疏显示石刻网格。平面只有两个三角形。'][mode]
  if(mode!==4)set('detect',lampName(game)+'　·　'+(level===3?'侧视高度放大 16 倍':'拖动石刻查看侧面'))
  set('next',level===3?'回到庭院':'下一关　›')
  set('compare',source==='ai'?'我的灯位':'算法选灯')
  set('focus',mode===4?'看全图':level===3?'放大对照':'看关键处')
  set('side',side?'转回正面':'看侧面')
  for(let [i,id] of ['','normal','proof','wire','focus'].entries())if(i)$(id).setAttribute('aria-pressed',mode===i)
 }
 set('title',title)
 if(mode===4)focusHud(game,focus)
 else set('tip',tip)
}

