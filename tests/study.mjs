import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Study,lightSection,shadowFinder,backFacing} from '../studio/study.js'

test('only the current point and lamp can unlock a section',()=>{
 const s=new Study()
 s.open(0);s.side();assert.equal(s.edge,false)
 s.turn(15);assert.ok(s.done)
 s.open(1);s.side();assert.equal(s.edge,false)
 s.turn(15);assert.equal(s.done,false);s.side();assert.ok(s.done)
 s.open(2);s.test([.4,.5]);s.side();assert.equal(s.edge,false)
 s.toggle();s.side();s.turn(15);assert.equal(s.k,7)
 s.side();s.toggle();s.test([.5,.5]);assert.equal(s.done,false)
 s.toggle();s.turn(15)
 assert.deepEqual([s.pin,s.verified,s.through,s.done],[null,false,false,false])
 s.test(null);s.toggle();assert.equal(s.done,false)
})

test('back-facing comparison restores the same point only under the same light',()=>{
 const s=new Study(),pin=[.4,.55],back=[.7,.6]
 s.open(2);s.test(pin);s.toggle();s.side();s.compare(back);s.toggle()
 assert.equal(s.done,false);s.resume()
 assert.equal(s.pin,pin);assert.ok(s.done&&s.edge&&s.through)
 s.compare(back);s.turn(15);s.resume()
 assert.equal(s.pin,null);assert.equal(s.edge,false);assert.equal(s.done,false)
})

test('the incoming ray hits the more distant of two ridges first',()=>{
 const heights=new Uint16Array(512*512),field={heights,depth:32/512}
 const uv=[100.5/512,1-100.5/512]
 const dir=[1,0,.25]
 assert.equal(lightSection(field,uv,dir),null)
 for(const x of [110,160])heights[100*512+x]=65535
 const cut=lightSection(field,uv,dir)
 assert.ok(Math.abs(cut.hit-32*61/32.25)<1e-5)
 assert.ok(cut.uv[0]>160/512)
 assert.equal(lightSection(field,uv,[0,0,1]),null)
 assert.equal(lightSection(field,uv,[1,0,0]),null)
})

test('a masked point must also face the light',()=>{
 const bits=new Uint8Array(512*512*4),rgb=new Uint8Array(bits.length)
 const j=(256*512+256)*4,uv={x:.5,y:.5}
 bits[j]=1;rgb.set([0,128,128],j)
 const find=shadowFinder(rgb,bits)
 assert.equal(find(0,[1,0,.25],uv),null)
 const s=new Study();s.open(2)
 s.test(backFacing(rgb,[1,0,.25],uv),true);s.toggle();s.side()
 assert.ok(s.through);assert.equal(s.edge,false);assert.equal(s.done,false)
 rgb[j]=255;assert.ok(find(0,[1,0,.25],uv))
 assert.equal(backFacing(rgb,[1,0,.25],uv),null)
 assert.equal(find(1,[1,0,.25],uv),null)
})

test('the 16 gallery directions reproduce the stored lotus mask',()=>{
 const src=readFileSync(new URL('../demo/court/assets.js',import.meta.url),'utf8')
 const {works,lights}=JSON.parse(src.slice(src.indexOf('=')+1).trim().slice(0,-1))
 const {height,depth,shadow}=works[1],bits=Buffer.from(shadow,'base64')
 const field={depth,heights:new Uint16Array(Uint8Array.from(Buffer.from(height,'base64')).buffer)}
 for(let k=0;k<16;k++){
  let blocked=0,clear=0
  for(let y=40;y<480;y+=11)for(let x=40;x<480;x+=11){
   if(Math.hypot(x-256,y-256)>225)continue
   const cut=lightSection(field,[(x+.5)/512,1-(y+.5)/512],lights[k])
   const bit=bits[4*(y*512+x)+(k>>3)]&(1<<(k&7))
   assert.equal(!!cut,!!bit,'lamp '+k+' at '+x+','+y)
   if(cut){
    blocked++
    assert.ok(Math.abs(cut.ray(cut.hit)-cut.height(cut.hit))<.001)
    assert.ok(Math.abs(cut.angle-15)<1e-6)
   }else clear++
  }
  assert.ok(blocked&&clear)
 }
})
