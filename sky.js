import {getPosition,getMoonPosition,getMoonIllumination} from 'suncalc'
import {Color,MathUtils} from 'three'
import zones from './zone-centers.json'

const {smoothstep,degToRad,lerp}=MathUtils

// Representative locations from the public-domain IANA tzdb zone.tab,
// including older spellings returned by Intl. Fixed offsets have no latitude.
export function zoneLocation(date){
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone
 return zones[zone]??[0,-date.getTimezoneOffset()/4]
}

// Do not trigger a browser permission prompt. Keep the coarse coordinates
// in memory only and continue with the time-zone estimate if unavailable.
export async function grantedLocation(){
 try{
   const permission=await navigator.permissions?.query({name:'geolocation'})
   if(permission?.state!=='granted')return
   const {coords}=await new Promise((resolve,reject)=>
     navigator.geolocation.getCurrentPosition(resolve,reject,{maximumAge:900000,timeout:5000}))
   return [coords.latitude,coords.longitude]
 }catch{
   return undefined
 }
}

// Compress the visible hemisphere into the window. East is on the left.
function disk(position){
 const {altitude,azimuth}=position
 const east=Math.sin(degToRad(azimuth))*Math.cos(degToRad(altitude))
 return {...position,east,x:256-182*east,up:Math.sin(degToRad(altitude)),
   visible:smoothstep(altitude,-.27,1.2)}
}

export function skyAt(date,location=zoneLocation(date)){
 const sun=disk(getPosition(date,...location))
 const moon=disk(getMoonPosition(date,...location))
 const phase=getMoonIllumination(date)
 const day=smoothstep(sun.altitude,-8,6)
 const high=smoothstep(sun.altitude,1,25)
 const twilight=smoothstep(sun.altitude,-12,-1)*(1-high)
 const moonlight=moon.visible*phase.fraction*(1-day)
 return {sun,moon,phase,day,high,twilight,moonlight}
}

function blend(a,b,t){
 return new Color(a).lerp(new Color(b),t).getStyle()
}

function drawMoon(c,{moon,phase,day},y){
 if(!moon.visible)return
 c.save()
 c.translate(moon.x,y)
 c.globalAlpha=moon.visible*(1-.7*day)
 c.rotate(degToRad(moon.parallacticAngle-phase.angle))
 // Trace the bright limb and its elliptical terminator in disk coordinates.
 c.fillStyle='#fff6da'
 c.beginPath()
 c.arc(0,0,30,Math.PI,2*Math.PI)
 for(let i=0;i<=60;i++){
   const t=i*Math.PI/60
   c.lineTo(30*Math.cos(t),30*(2*phase.fraction-1)*Math.sin(t))
 }
 c.fill()
 c.restore()
}

export function paintSky(c,state,city){
 const {sun,day,high,twilight}=state
 const horizon=city?272:222
 const top=blend(blend('#0c1a35','#da8159',twilight),'#77b8df',high)
 const bottom=blend(blend('#425e80','#ffb56a',twilight),'#fffbe3',high)
 const sky=c.createLinearGradient(0,0,0,horizon+68)
 sky.addColorStop(0,top)
 sky.addColorStop(1,bottom)
 c.fillStyle=sky
 c.fillRect(0,0,512,512)
 c.fillStyle='#fff7e3'
 c.globalAlpha=1-day
 for(let i=1;i<=100;i++){
   c.beginPath()
   c.arc(i*139%512,i*i*47%horizon,.6+i%3*.5,0,2*Math.PI)
   c.fill()
 }
 c.globalAlpha=1
 // The lounge window is wider than the study window.
 c.save()
 c.translate(0,horizon)
 const aspect=city?2.36:1.20
 c.scale(1,aspect)
 c.translate(0,-horizon)
 const height=body=>horizon-(horizon-(city?98:63))*body.up/aspect
 const y=height(sun)
 if(sun.visible){
   c.globalAlpha=sun.visible
   const glow=c.createRadialGradient(sun.x,y,24,sun.x,y,136)
   glow.addColorStop(0,'#fff7badd')
   glow.addColorStop(1,'#ffd38100')
   c.fillStyle=glow
   c.fillRect(0,0,512,512)
   c.fillStyle='#fffdea'
   c.beginPath()
   c.arc(sun.x,y,city?29:39,0,2*Math.PI)
   c.fill()
 }
 drawMoon(c,state,height(state.moon))
 c.restore()
 if(city){
   const buildings=[blend('#393445','#798b99',day),blend('#16202a','#395161',day)]
   const windows=blend('#ffc274','#a8c3ce',day)
   for(let j=0;j<2;j++)for(let i=0;i<24;i++){
     const x=i*23-j*9,y=318+94*j+Math.sin(i*45+j)*79
     c.fillStyle=buildings[j]
     c.fillRect(x,y,25,512-y)
     c.fillStyle=windows
     for(let u=0;u<3;u++)for(let v=0;v<10;v++){
       if((u*7+v*5+i)%4)c.fillRect(x+4+6*u,y+12+19*v,2.6,7)
     }
   }
 }else{
   const night=['#506578','#405566','#253745','#1a2f35','#132627']
   const gold=['#ffdf92','#eeb579','#da965c','#ad7651','#755747']
   const noon=['#bacfd1','#8cb6b6','#609088','#426e65','#274741']
   night.forEach((color,j)=>{
     c.fillStyle=blend(color,blend(gold[j],noon[j],high),lerp(day,1,twilight*.48))
     c.beginPath()
     for(let x=0;x<=512;x++){
       const y=224+j*49+42*Math.sin(x*.011+j*2)+12*Math.sin(x*.033+j)
       c.lineTo(x,y)
       if(j>=3&&x%13===0){
         c.lineTo(x+6,y-20-35*Math.sin(x*33)-j*6)
         c.lineTo(x+13,y+5)
       }
     }
     c.lineTo(512,512)
     c.lineTo(0,512)
     c.fill()
   })
 }
}
