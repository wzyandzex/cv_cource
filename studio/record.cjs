// Offline browser walkthrough. Step the page at 30 Hz so a slow capture cannot skip a transition.
const {chromium}=require('../.tools/browser/node_modules/playwright-core')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
const dir=path.resolve('.tools/moonrise-capture/stepped')
const output='presentation/moonlit-court.mp4',draft=path.join(dir,'recording.mp4')
const fps=30,total=60*fps,marks={}
fs.mkdirSync(dir,{recursive:true})
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const inputs=Object.fromEntries(['index.html','court/app.js','court/style.css','court/assets.js','court/vista.js'].map(file=>['demo/'+file,hash('demo/'+file)]))

async function record(p){
 const problems=[]
 p.on('pageerror',e=>problems.push(e.message))
 p.on('console',m=>{if(m.type()==='error')problems.push(m.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url())})
 await p.addInitScript(()=>{
  const queue=[]
  window.requestAnimationFrame=fn=>queue.push(fn)
  window.queued=()=>queue.length>0
  window.advance=t=>{
   for(const fn of queue.splice(0))fn(t)
   for(const animation of document.getAnimations()){
    if(animation.animationName==='pulse'){animation.pause();animation.currentTime=t}
   }
  }
 })
 await p.goto(pathToFileURL(path.resolve('demo/index.html')).href)
 await p.waitForFunction(()=>window.queued(),null,{polling:40})
 await p.evaluate(()=>window.advance(0))
 assert.equal(await p.getAttribute('body','data-ready'),'1')
 const session=await p.context().newCDPSession(p)
 let count=0
 const wait=async n=>{
  for(let i=0;i<n;i++){
   await p.evaluate(ms=>window.advance(ms),(count+1)*1000/fps)
   const {data}=await session.send('Page.captureScreenshot',{format:'jpeg',quality:95,optimizeForSpeed:true})
   fs.writeFileSync(path.join(dir,'c'+String(count++).padStart(5,'0')+'.jpg'),Buffer.from(data,'base64'))
   if(count%150===0)console.log('frames',count,total)
  }
  assert.deepEqual(problems,[])
 }
 const click=async(id,n)=>{await p.click(id,{timeout:5000});await wait(n)}
 const mark=id=>{marks[id]=+((count-1)/fps).toFixed(3)}
 const focus=async(level,frames)=>{
  await click('#focus',16);mark('locate'+level)
  await wait(frames-16)
  assert.equal(await p.getAttribute('body','data-focus'),'detail')
  assert.equal(await p.getAttribute('body','data-marked'),String(level!==3))
  mark('detail'+level)
 }
 // The walkthrough uses only visible pixels for the first three answers.
 // This is a scripted demonstration and does not feed into the experiment.
 async function answer(level,n){
  const choice=level===3?2:await p.evaluate(([level,ms])=>{
   const gl=document.querySelector('canvas').getContext('webgl2')
   const scale=gl.drawingBufferHeight/900
   const side=Math.round(220*scale)
   const sample=x=>{
    const bytes=new Uint8Array(side*side*4)
    gl.readPixels(Math.round(x*scale-side/2),Math.round(500*scale-side/2),side,side,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
    let value=0
    for(let i=4;i<bytes.length;i+=4)value+=level===0?Math.abs(bytes[i]-bytes[i-4]):-bytes[i]
    return value
   }
   window.advance(ms)
   return sample(560)>sample(1040)?0:1
  },[level,count*1000/fps])
  await click('[data-answer="'+choice+'"]',n);mark('side'+level)
 }
 await wait(54);mark('entry')
 await click('#walk',21);await click('#route',113);mark('bridge')
 await wait(62);mark('gate')
 await click('#launch',39);await click('#launch',39);await click('#launch',84)
 assert.equal(await p.getAttribute('body','data-lotus'),'3');mark('lotus')
 await click('#walk',36)
 const l=await p.locator('#drag').boundingBox()
 await p.mouse.move(l.x+l.width/2,l.y+l.height/2);await p.mouse.down()
 for(let i=0;i<=44;i++){
  const a=(7-6*i/44)*Math.PI/8
  await p.mouse.move(800+272*Math.cos(a),410-272*Math.sin(a));await wait(1)
 }
 await p.mouse.up();await wait(38);mark('relit')
 await click('#play',36);await click('#right',22);await click('#confirm',53)
 await answer(0,47);await focus(0,91)
 await p.keyboard.down('f');await wait(36);mark('held')
 await p.keyboard.up('f');await wait(44)
 await click('#proof',46);mark('proof')
 await click('#next',33);await click('#confirm',46);await answer(1,45)
 await click('#normal',42);mark('normal');await focus(1,91)
 await click('#next',24);await click('#high',23);await click('#confirm',46)
 await answer(2,44);await focus(2,90);await click('#compare',83);mark('compare')
 await click('#next',36);await click('#confirm',59);await answer(3,50)
 await focus(3,87);await click('#proof',55);mark('noShadow')
 assert.ok(total-count>=35)
 await click('#next',total-count);mark('end')
 assert.equal(await p.getAttribute('body','data-phase'),'learn')
 fs.writeFileSync(path.join(dir,'capture.json'),JSON.stringify({inputs,marks,count},null,2))
}

async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{await record(await b.newPage({offline:true,viewport:{width:1600,height:900},reducedMotion:'no-preference'}))}
 finally{await b.close()}
 execFileSync('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-i',path.join(dir,'c%05d.jpg'),'-frames:v',String(total),'-c:v','libx264','-crf','17','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',draft])
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_name,width,height,nb_frames,nb_read_frames,r_frame_rate,duration','-of','json',draft]))
 const video=probe.streams[0]
 assert.ok(probe.streams.length===1&&video.codec_name==='h264'&&video.width===1600&&video.height===900&&video.r_frame_rate==='30/1')
 assert.ok(+video.nb_frames===total&&+video.nb_read_frames===total&&+video.duration===60)
 fs.renameSync(draft,output)
 fs.mkdirSync('results/moonrise',{recursive:true})
 fs.writeFileSync('results/moonrise/recording.json',JSON.stringify({output,sha256:hash(output),inputs,video,marks},null,2))
 console.log(video,marks)
}
main().catch(e=>{console.error(e);process.exitCode=1})

