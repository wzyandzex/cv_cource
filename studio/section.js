import {$} from './ui.js'

// The light always enters from the left. Scale height and distance equally.
export function drawSection({height,ray,hit,angle},through){
 const span=Math.max(3,hit*1.7)
 const samples=Array.from({length:321},(_,i)=>span*(.83-i/320))
 const heights=samples.map(height)
 const top=Math.max(ray(samples[0]),...heights),bottom=Math.min(...heights,ray(0))
 const scale=Math.min(316/span,96/Math.max(1,top-bottom))
 const x=t=>180+(span*.33-t)*scale,y=z=>39+(top-z)*scale
 const path=(id,d)=>$(id).setAttribute('d',d)
 const bx=x(hit),by=y(ray(hit)),px=x(0),py=y(ray(0))
 const start=samples[0],arrow=hit+(start-hit)*.34
 path('profile','M'+x(start)+' 142'+samples.map((t,i)=>'L'+x(t)+' '+y(heights[i])).join('')+'V142Z')
 path('incident','M'+x(start)+' '+y(ray(start))+'L'+x(arrow)+' '+y(ray(arrow)))
 path('beyond','M'+bx+' '+by+'L'+px+' '+py)
 $('beyond').setAttribute('stroke-dasharray',through?'none':'4 5')
 $('beyond').setAttribute('opacity',through?'1':'.55')
 path('leaders','M'+bx+' '+by+'V145L86 151M'+px+' '+py+'V145L274 151')
 path('intercept','M'+bx+' '+(by-7)+'l7 7 -7 7 -7 -7Z')
 $('receiver').setAttribute('cx',px)
 $('receiver').setAttribute('cy',py)
 $('receiver').setAttribute('fill',through?'#fff3ba':'#1a2931')
 $('sectionAngle').textContent=(through?'模拟穿透':'遮挡开启')+' · '+Math.round(angle)+'°'
 // Continue the incident segment past the arrowhead to the first intersection.
 path('toHit','M'+x(arrow)+' '+y(ray(arrow))+'L'+bx+' '+by)
}
