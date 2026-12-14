export function sound(button){
 let ctx,bus,enabled=false
 function note(f,d=.9,g=.045,delay=0){
  if(!enabled)return
  let t=ctx.currentTime+delay
  for(const [mul,level] of [[1,g],[2.008,g*.21],[3.004,g*.06]]){
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.frequency.value=f*mul;osc.connect(gain).connect(bus)
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.018)
   gain.gain.exponentialRampToValueAtTime(.0001,t+d)
   osc.start(t);osc.stop(t+d+.1)
  }
 }
 button.onclick=async()=>{
  if(!ctx){
   ctx=new AudioContext();bus=ctx.createGain();bus.connect(ctx.destination);bus.gain.value=0
   const buf=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),data=buf.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   const sea=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),wind=ctx.createGain()
   sea.buffer=buf;sea.loop=true;filter.frequency.value=510;wind.gain.value=.069
   sea.connect(filter).connect(wind).connect(bus);sea.start()
   const lfo=ctx.createOscillator(),amp=ctx.createGain();lfo.frequency.value=.13;amp.gain.value=200;lfo.connect(amp).connect(filter.frequency);lfo.start()
   let i=0;setInterval(()=>{if(!document.hidden)note([220,330,440,294,247,196,294,330][i++%8],4,.018)},3750)
  }
  await ctx.resume();enabled=!enabled
  bus.gain.setTargetAtTime(enabled?1:0,ctx.currentTime,.08)
  button.setAttribute('aria-pressed',enabled)
  document.querySelector('#soundicon').setAttribute('d',enabled?'M16 8q4 4 0 8m3-11q7 7 0 14':'m16 10 5 5m0-5-5 5')
  note(440,2)
 }
 document.addEventListener('visibilitychange',()=>{if(ctx)bus.gain.setTargetAtTime(!document.hidden&&enabled?1:0,ctx.currentTime,.07)})
 return note
}

