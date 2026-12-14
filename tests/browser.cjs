const {chromium}=require('../.tools/browser/node_modules/playwright-core');
const path=require('path'), fs=require('fs'), assert=require('node:assert/strict');
const {pathToFileURL}=require('url');
const out=process.argv[2]||'results/week1/browser';
fs.mkdirSync(out,{recursive:true});
const target=pathToFileURL(path.resolve(process.argv[3]||'demo/lab.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:768}});
 const page=await ctx.newPage(), errors=[], report={version:browser.version(),trials:[],errors};
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text())});
 const snap=async name=>page.screenshot({path:out+'/'+name+'.png'});
 const go=async()=>page.waitForSelector('#confirm:enabled',{timeout:15000});
 const click=async q=>page.locator(q).click({timeout:4000});
 await page.goto(target);await go();assert.equal(page.url(),target);assert.match(await page.title(),/只许再开/);
 assert.equal(await page.locator('.lamp').count(),32);
 const proof=async()=>Promise.all([0,1].map(j=>page.locator('canvas').nth(j).screenshot()));
 const initial=await proof();initial.forEach((buf,i)=>fs.writeFileSync(out+'/proof'+i+'.png',buf));const {execFileSync}=require('node:child_process');
 const compare='from PIL import Image;import numpy as np,sys; a,b=[np.array(Image.open(sys.argv[1]+"/proof%d.png"%i),float) for i in range(2)]; d=abs(a[2:-2,2:-2]-b[2:-2,2:-2]);print(d.max(),d.mean());assert d.max()<=1 and d.mean()<.1';
 report.displayDelta=execFileSync('.tools/env/Scripts/python.exe',['-c',compare,out]).toString().trim();
 await snap('desktop');await click('#help');await page.keyboard.press('Escape');
 for(let i=0;i<5;i++){
   if(i){await click('#next');await go()}
   assert(!await page.locator('#review').isVisible());assert.equal(await page.locator('#aLabel').textContent(),'');
   if(i===0){
     await page.locator('.lamp[aria-pressed=true]').focus();await page.keyboard.press('ArrowUp');
     assert.equal(await page.locator('#alt').innerText(),'35°');await page.keyboard.press('Enter');
   }else{
     await page.locator('.lamp').nth(i).click();
     assert.equal(await page.locator('#phi').innerText(),(i*22.5)+'°');
     await page.evaluate(()=>{const b=document.getElementById('confirm');b.click();b.click()});
   }
   await page.waitForSelector('#answers:visible',{timeout:3000});
   assert(!await page.locator('#controls').isVisible());
   const exposed=await proof();assert(!exposed[0].equals(exposed[1]));
   if(i===1)await snap('exposed');
   const ms=Number(await page.locator('body').getAttribute('data-ms'));
   if(i===1)await page.keyboard.press('Space');else await page.keyboard.press(i%2?'b':'a');
   await page.waitForSelector('#review:visible',{timeout:3000});
   const correct=await page.locator('h1').innerText();report.trials.push({ms,correct});
   if(i===1){
     assert.match(await page.locator('#meta').innerText(),/不足/);
     await click('[data-light="12"]');await snap('replay');
     for(const mode of ['ridge','river','diff','off','on','side']){
       await click('[data-mode="'+mode+'"]');
       await page.waitForFunction(()=>document.querySelector('#aLabel').textContent.length>0);
       if(mode==='side')await snap('section');
     }
     await click('#explore');await page.locator('.lamp').nth(19).click();await click('#confirm');
     assert(await page.locator('#review').isVisible());
   }
 }
 await click('#next');await go();
 await page.setViewportSize({width:390,height:844});await snap('mobile');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.setViewportSize({width:1920,height:1080});await snap('wide');
 assert.equal(errors.length,0);await page.close();
 const bad=await ctx.newPage();
 await bad.addInitScript(()=>{const Original=window.Image;let n=0;window.Image=function(){const im=new Original();if(!n++)Object.defineProperty(im,'src',{set(){im.setAttribute('src','plates/missing-file.png')}});return im}});
 await bad.goto(target);await bad.waitForSelector('#retry:visible',{timeout:10000});
 assert(await bad.locator('#confirm').isDisabled());report.broken=true;
 await bad.screenshot({path:out+'/missing.png'});await ctx.close();
 report.swapped=new Set(report.trials.map(t=>t.correct)).size===2;
 fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));console.log(report);
 assert(report.swapped);assert(report.trials.every(t=>t.ms>0&&t.ms<=300));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
