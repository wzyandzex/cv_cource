const {chromium}=require('../.tools/browser/node_modules/playwright-core')
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const url=require('node:url').pathToFileURL(path.resolve(process.argv[2]||'demo/index.html')).href
const dir=process.argv[3]||'results/moonrise'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const report={version:b.version(),errors:[],tests:[]}
 try{
 const p=await b.newPage({offline:true,viewport:{width:1366,height:768},hasTouch:true})
 p.setDefaultTimeout(7000)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 const click=id=>p.locator('#'+id).click()
 const attr=key=>p.locator('body').getAttribute('data-'+key)
 const focusStage=stage=>p.waitForSelector('body[data-focus="'+stage+'"]')
 const snap=async id=>{await p.waitForTimeout(525);await p.screenshot({path:dir+'/'+id+'.png'})}
 const go=async link=>{await p.goto(link);await p.waitForSelector('body[data-ready]')}
 await go(url)
 await snap('entry')
 report.fps=await p.evaluate(()=>new Promise(resolve=>{
   let start=performance.now(),n=0
   function tick(t){n++;if(t-start>=2300)return resolve(Math.round(n*1000/(t-start)));requestAnimationFrame(tick)}
   requestAnimationFrame(tick)
 }))
 const info=await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
 report.gpu=info
 await click('help');await p.keyboard.press('Escape')
 await click('music');await click('music')
 await click('walk');await p.keyboard.down('d');await p.waitForTimeout(610);await p.keyboard.up('d')
 await p.keyboard.down('w');await p.waitForTimeout(610);await p.keyboard.up('w')
 await p.mouse.move(530,245);await p.mouse.down();await p.mouse.move(643,249);await p.mouse.up()
 await snap('walk');await p.mouse.move(643,249);await p.mouse.down();await p.mouse.move(1280,249);await p.mouse.up();await snap('rear');await p.keyboard.press('Escape')
 await click('walk');await click('route');await p.waitForTimeout(3400);await snap('bridge')
 await p.waitForSelector('#launch:visible',{timeout:9500});await snap('gate')
 for(let n=1;n<=3;n++){
  await click('launch');assert.equal(await attr('lotus'),String(n))
 }
 await p.waitForTimeout(2800);await snap('lotus');await click('walk')
 await p.waitForTimeout(680)
 let l=await p.locator('#drag').boundingBox()
 await p.mouse.move(l.x+l.width/2,l.y+l.height/2);await p.mouse.down()
 await p.mouse.move(924,330,{steps:10});await p.mouse.up()
 assert.notEqual(await attr('light'),'7')
 await snap('relit')
 await p.mouse.move(580,340);await p.mouse.down()
 await p.mouse.move(743,360,{steps:8});await p.mouse.up();await p.mouse.wheel(0,-420)
 await snap('orbit')
 await click('play')
 for(let j=0;j<4;j++){
  assert.equal(await attr('level'),String(j));assert.equal(await attr('light'),'32')
  if(j===0){
   await snap('select')
   let count=await p.evaluate(()=>{
    const seen=new Set()
    for(let h=0;h<2;h++){
     for(let i=0;i<16;i++){
      document.getElementById('left').click()
      if(document.body.dataset.light!=='32')throw Error('exposed during selection')
      seen.add(document.body.dataset.selected)
     }
     document.getElementById('high').click()
    }
    return seen.size
   })
   assert.equal(count,32);report.angles=count
  }
  if(j===2)await click('high')
  if(j===1)await click('right')
  const k=await attr('selected')
  assert.equal(await attr('light'),'32')
  await click('confirm')
  await p.keyboard.press('ArrowRight')
  assert.equal(await attr('light'),k)
  await snap('light'+j)
  await p.locator('[data-answer="'+[0,1,0,2][j]+'"]').click()
  assert.equal(await attr('phase'),'review')
  if(j===3)assert.match(await p.innerText('#title'),/答对/)
  await snap('side'+j)
  assert.equal(await p.innerText('#focus'),j===3?'放大对照':'看关键处')
  await click('focus')
  assert.equal(await attr('marked'),String(j!==3))
  if(j!==3){
   await focusStage('locate');await snap('locate'+j)
   await focusStage('zoom')
  }
  await focusStage('detail');await snap('focus'+j)
  assert.match(await p.innerText('#detect'),/3\.6 倍/)
  assert.equal((await p.innerText('#tip')).includes('金框'),j!==3)
  if(j===0){
   await p.mouse.move(480,320);await p.mouse.down();await focusStage('original')
   await snap('held');await p.mouse.up();await focusStage('detail')
   await p.keyboard.down('f');await focusStage('original');await p.keyboard.up('f');await focusStage('detail')
   await p.keyboard.press('Escape')
  }else await click('focus')
  assert.equal(await attr('focus'),null)
  await click('compare');const ai=await attr('light')
  await click('compare');assert.equal(await attr('light'),k)
  for(const id of ['wire','normal','proof']){await click(id);if(j===1)await snap(id)}
  await click('focus')
  const markers=await p.evaluate(()=>{
    const counts=new Map(),{dataset}=document.body
    for(let i=0;i<2;i++){
      for(let j=0;j<16;j++){
        document.getElementById('left').click()
        counts.set(dataset.light,dataset.marked==='true')
      }
      document.getElementById('high').click()
    }
    return [...counts.values()]
  })
  assert.equal(markers.length,32);assert.ok(markers.every(v=>v===(j!==3)))
  await click('compare');assert.equal(await attr('light'),ai);assert.equal(await attr('marked'),String(j!==3))
  await click('compare');assert.equal(await attr('light'),k)
  if(j===1){await click('side');assert.equal(await attr('focus'),null)}
  if(j===2){await click('reset');assert.equal(await attr('focus'),null)}
  report.tests.push({j,k,ai,markedLights:markers.filter(Boolean).length,result:await p.innerText('#title')})
  await click('next')
  assert.equal(await attr('focus'),null);assert.equal(await attr('marked'),null)
 }
 assert.equal(await attr('phase'),'learn')
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.setViewportSize({width:390,height:844});await go(url+'?lite');await snap('phone')
 await p.tap('#try');await p.tap('#play');await snap('phoneRound')
 await click('confirm');await p.tap('[data-answer="2"]');await snap('phoneSide')
 await p.tap('#focus');await focusStage('detail');await snap('phoneFocus')
 const touch=await p.context().newCDPSession(p)
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:230}]})
 await focusStage('original');await snap('phoneHeld')
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await focusStage('detail')
 await p.setViewportSize({width:844,height:390});await snap('horizontalFocus');assert.equal(await attr('focus'),'detail')
 await click('focus');await click('side');await snap('horizontal')
 const stub=await b.newPage({offline:true})
 await stub.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   return type==='webgl2'?null:original.call(this,type,...args)
  }
 })
 await stub.goto(url);assert.match(await stub.innerText('#loadtext'),/WebGL/)
 await stub.click('#loading a');await stub.waitForSelector('#confirm:enabled')
 assert.deepEqual(report.errors,[])
 }finally{
  await b.close();fs.writeFileSync(dir+'/check.json',JSON.stringify(report,null,2));console.log(report)
  require('../studio/preview.cjs')(dir)
 }
})().catch(e=>{console.error(e);process.exitCode=1})
