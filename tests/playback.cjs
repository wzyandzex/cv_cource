const {chromium}=require('../.tools/browser/node_modules/playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const out='results/week1/';
const url=p=>pathToFileURL(path.resolve(p)).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const c=await b.newContext({offline:true,viewport:{width:1366,height:768}});
 const page=await c.newPage();
 await page.goto(url('presentation/one-more-light.mp4'));
 const result=await page.evaluate(async()=>{
    const v=document.querySelector('video'); v.muted=true;v.currentTime=0;
    const start=performance.now();await v.play();
    await new Promise((resolve,reject)=>{
       v.onended=resolve;v.onerror=()=>reject(Error('playback error'));
       setTimeout(()=>reject(Error('timeout')),85000);
    });
    return {duration:v.duration,current:v.currentTime,ended:v.ended,seconds:(performance.now()-start)/1000,width:v.videoWidth,height:v.videoHeight};
 });
 console.log(result);assert(result.ended&&result.duration===60&&result.current===60);
 fs.writeFileSync(out+'playback.json',JSON.stringify(result));await page.close();
 const p=await c.newPage(),cdp=await c.newCDPSession(p);
 const dir=out+'recording/';fs.mkdirSync(dir,{recursive:true});let j=0, stamps=[];
 await p.goto(url('demo/lab.html'));await p.waitForSelector('#confirm:enabled');
 cdp.on('Page.screencastFrame',e=>{
   const name='f'+String(j++).padStart(5,'0')+'.jpg';
   fs.writeFileSync(dir+name,Buffer.from(e.data,'base64'));stamps.push([e.metadata.timestamp,name]);
   cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});
 });
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:93,maxWidth:1366,maxHeight:768});
 async function click(q){await p.waitForTimeout(920);await p.locator(q).first().click({timeout:3000})}
 await click('.lamp');await click('#confirm');await click('[data-answer="A"]');await click('#next');
 await p.waitForSelector('#confirm:enabled');await click('.lamp:nth-of-type(5)');await click('#confirm');
 await click('[data-answer="uncertain"]');await click('[data-light="12"]');
 for(const mode of ['ridge','river','diff','off','on','side'])await click('[data-mode="'+mode+'"]');
 await click('#explore');await click('.lamp:nth-of-type(21)');await click('#confirm');await p.waitForTimeout(1200);
 await cdp.send('Page.stopScreencast');assert(stamps.length>10);
 const list=stamps.map(([t,n],i)=>"file '"+n+"'"+String.fromCharCode(10)+'duration '+(stamps[i+1]?Math.max(.01,stamps[i+1][0]-t):1.1));
 fs.writeFileSync(dir+'frames.txt',list.join(String.fromCharCode(10))+String.fromCharCode(10)+"file '"+stamps.at(-1)[1]+"'");
 console.log('captured',j);await c.close();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
