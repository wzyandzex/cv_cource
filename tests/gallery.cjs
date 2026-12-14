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
 await p.keyboard.press('ArrowRight');await state('shadow','on');await p.keyboard.press('ArrowLeft');await wait(500)
 await p.mouse.click(box.x+box.width/2,box.y+box.height/2);await state('shadow','found')
 await click('edge');await snap('relief');await click('advance');await state('phase','choose');await state('light',32);await click('home')
 await p.emulateMedia({reducedMotion:'reduce'});await p.setViewportSize({width:390,height:844});await p.goto(url+'?lite');await state('ready',1);await snap('phone');await p.tap('#enter');await state('bay',0);await snap('phonePrint');await p.tap('#swing');await p.tap('#advance');await state('bay',1);await p.tap('#swing');await p.tap('#edge');await p.tap('#advance');await state('bay',2);await p.tap('#hint');await p.waitForSelector('#probe:visible');const dot=await p.locator('#probe').boundingBox()
 await p.tap('#swing');await p.tap('#swing');await state('shadow','on');await p.touchscreen.tap(dot.x+dot.width/2,dot.y+dot.height/2);await state('shadow','found');await p.tap('#unshade');await snap('phoneStone');await p.setViewportSize({width:844,height:390});await snap('horizontal');await p.keyboard.press('Escape');await p.waitForSelector('#stick:visible');await p.keyboard.press('e');await state('bay',2);await click('walk');await click('walk');await p.waitForSelector('#enter:visible');assert.deepEqual(errors,[])
 }finally{await b.close();if(fs.readdirSync(dir).length)require('../studio/preview.cjs')(dir)}
})().catch(e=>{console.error(e);process.exitCode=1})
