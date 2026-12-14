const {chromium}=require('../.tools/browser/node_modules/playwright-core')
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const url=require('node:url').pathToFileURL(path.resolve(process.argv[2]||'demo/index.html')).href
const dir=process.argv[3]||'results/trail'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const errors=[]
 try{
 const p=await b.newPage({offline:true,viewport:{width:1366,height:768},hasTouch:true})
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const click=id=>p.click('#'+id),wait=ms=>p.waitForTimeout(ms)
 const state=(key,value)=>p.waitForSelector('body[data-'+key+'="'+value+'"]')
 const snap=async (id,t=630)=>{await wait(t);await p.screenshot({path:dir+'/'+id+'.png'})}
 await p.goto(url);await state('ready',1);await snap('entry');await click('enter');await snap('start',920)
 await state('bay',0);await snap('print');await p.mouse.move(360,210);await p.mouse.down();await p.mouse.move(1000,455,{steps:10});await p.mouse.up();await state('lamp',15);await snap('print2')
 await click('advance');await state('bay',1);await snap('normal');await p.keyboard.press('ArrowRight');await snap('normal2');await click('edge');await snap('side')
 await click('advance');await state('bay',2);await snap('stone');await p.mouse.click(681,330);await state('shadow','miss');await click('hint');await state('shadow','found');await snap('pin')
 const box=await p.locator('#probe').boundingBox()
 await click('unshade');await state('shadow','off');await snap('off');await click('unshade')
 await p.keyboard.press('ArrowRight');await state('shadow','on')
 for(const id of ['probe','edge','advance','unshade','section','blocker','trace'])assert.ok(await p.isHidden('#'+id),id)
 await p.keyboard.press('ArrowLeft');await wait(500)
 await p.mouse.click(box.x+box.width/2,box.y+box.height/2);await state('shadow','found')
 await click('unshade');await click('edge');await p.waitForSelector('#section:visible');await snap('relief')
 await click('unshade');await state('shadow','found');await snap('blocked');await click('advance');await state('phase','choose');await state('light',32);await click('home')
 await p.emulateMedia({reducedMotion:'reduce'});await p.setViewportSize({width:390,height:844});await p.goto(url+'?lite');await state('ready',1);await snap('phone');await p.tap('#enter');await state('bay',0);await snap('phonePrint');await p.tap('#swing');await p.tap('#advance');await state('bay',1);await p.tap('#swing');await p.tap('#edge');await p.tap('#advance');await state('bay',2);await p.tap('#hint');await p.waitForSelector('#probe:visible');const dot=await p.locator('#probe').boundingBox()
 await p.tap('#swing');await p.tap('#swing');await state('shadow','on');await p.touchscreen.tap(dot.x+dot.width/2,dot.y+dot.height/2);await state('shadow','found');await p.tap('#unshade');await snap('phoneStone');await p.tap('#edge');await p.waitForSelector('#section:visible');await snap('phoneCut');await p.setViewportSize({width:844,height:390});await snap('horizontal')
 await click('hint');await state('shadow','back');await snap('back')
 await click('unshade');await state('shadow','back-lit');await snap('backLit')
 assert.ok(await p.isHidden('#advance'));assert.ok(await p.isHidden('#edge'))
 await click('hint');await state('shadow','off');await click('edge')
 const checks=[]
 for(let k=0;k<16;k++){
  const a=k*Math.PI/8
  await p.mouse.move(422,170);await p.mouse.down();await p.mouse.move(422+136*Math.cos(a),170-136*Math.sin(a));await p.mouse.up()
  await state('lamp',k);await state('shadow','on')
  for(const id of ['probe','edge','advance','section','trace'])assert.ok(await p.isHidden('#'+id),id)
  await click('hint');await state('shadow','found')
  await snap('dark'+k,55);const pin=await p.locator('#probe').boundingBox()
  await click('unshade');await snap('lit'+k,55)
  await click('edge');await p.waitForSelector('#section:visible')
  await snap('cut'+k,60)
  const metrics=await p.evaluate(()=>{
   const rect=id=>document.getElementById(id).getBoundingClientRect()
   const mark=id=>{const r=rect(id);return [r.x+r.width/2,r.y+r.height/2]}
   return {probe:mark('probe'),blocker:mark('blocker'),right:rect('section').right,lesson:rect('lesson').top}
  })
  await click('unshade');assert.equal(await p.getAttribute('#beyond','stroke-dasharray'),'4 5')
  await click('hint');await state('shadow','back');await snap('back'+k,55)
  const back=await p.locator('#probe').boundingBox()
  await click('unshade');await state('shadow','back-lit');await snap('backLit'+k,55)
  checks.push({k,pin,back,...metrics})
  await click('hint');await state('shadow','found');await p.waitForSelector('#section:visible')
  await click('edge')
 }
 fs.writeFileSync(dir+'/angles.json',JSON.stringify(checks,null,2))
 require('node:child_process').execFileSync(path.resolve(__dirname,'../.tools/env/Scripts/python.exe'),
  [path.join(__dirname,'gallery_pixels.py'),dir],{stdio:'inherit'})
 for(const {k,probe,blocker,right,lesson} of checks){
  for(const [x,y] of [probe,blocker])assert.ok(x>right+9&&x<835&&y>50&&y<lesson-9,'marker at '+k)
  assert.ok(Math.hypot(probe[0]-blocker[0],probe[1]-blocker[1])>16,'overlap at '+k)
 }
 await p.keyboard.press('Escape');await p.waitForSelector('#stick:visible');await p.keyboard.press('e');await state('bay',2);await click('walk');await click('walk');await p.waitForSelector('#enter:visible');assert.deepEqual(errors,[])
 }finally{await b.close();if(fs.readdirSync(dir).length)require('../studio/preview.cjs')(dir)}
})().catch(e=>{console.error(e);process.exitCode=1})
