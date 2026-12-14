const {chromium}=require('../.tools/browser/node_modules/playwright-core')
const url=require('node:url').pathToFileURL(require('node:path').resolve('demo/index.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage({offline:true,viewport:{width:+process.argv[2]||1366,height:+process.argv[3]||768}})
 p.on('console',m=>console.log(m.text().slice(0,1600)));p.on('pageerror',console.log)
 await p.goto(url)
 await p.waitForSelector('body[data-ready]',{timeout:12000})
 await p.waitForTimeout(900)
 await p.screenshot({path:'results/moonrise/look.png'})
 require('./preview.cjs')('results/moonrise/look.png')
 console.log(await p.evaluate(()=>new Promise(res=>{let last=performance.now(),f=0;function tick(){if(++f===16)return res(15000/(performance.now()-last));requestAnimationFrame(tick)}tick()})))
 }finally{await b.close()}
})()
