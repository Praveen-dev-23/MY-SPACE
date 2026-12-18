import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {getTimes,getMoonTimes} from 'suncalc'

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({timezoneId:'Asia/Kolkata',reducedMotion:'reduce',viewport:{width:1200,height:800}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())})
 const noon=new Date('2026-12-24T06:30:00Z')
 const {sunrise,sunset}=getTimes(noon,22.533,88.367)
 const {rise,set}=getMoonTimes(noon,22.533,88.367)
 await page.clock.setFixedTime(noon)
 await page.goto(process.env.TEST_URL||'http://localhost:5173')
 await page.waitForSelector('#stage canvas')
 await page.waitForTimeout(750)
 const r=await page.locator('#stage').boundingBox()
 const unit=Math.min(r.width/10.25,r.height/9.05)
 function point(x,y,z){
   return [r.x+r.width/2+unit*(x-z)/Math.SQRT2,r.y+r.height/2+unit*((2-y)*Math.cos(.48)+(x+z)/Math.SQRT2*Math.sin(.48))]
 }
 const sample=([x,y])=>page.screenshot({clip:{x:Math.round(x)-16,y:Math.round(y)-16,width:32,height:32}})
 async function time(date,name){
   await page.clock.setFixedTime(date)
   await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
   await page.waitForTimeout(420)
   if(process.env.SKY_PREVIEWS)await page.screenshot({path:'/private/tmp/fun-'+name+'.png'})
 }
 async function lamp(pos,window){
   const sky=await sample(window)
   const lit=await sample(pos)
   await page.mouse.click(...pos)
   await page.waitForTimeout(450)
   assert.deepEqual(await sample(window),sky,'The lamp changed the window')
   assert.notDeepEqual(await sample(pos),lit,'The lamp did not switch')
   await page.mouse.move(1,1)
 }
 const forest=point(-2.89,3.22,.13)
 const city=point(0,3.22,-2.77)
 await time(noon,'noon')
 await lamp(point(2,2.23,-2.2),forest)
 const day=await sample(forest)
 for(const [event,date,body,sign] of [['sunrise',sunrise,'sun',1],['sunset',sunset,'sun',-1],['moonrise',rise,'moon',1],['moonset',set,'moon',-1]]){
   const visible=await page.evaluate(async ([ms,body])=>{
     const {skyAt}=await import('/sky.js')
     return [-15,15].map(t=>skyAt(new Date(ms+t*60000))[body].visible)
   },[+date,body])
   assert.deepEqual(visible,sign===1?[0,1]:[1,0],event)
   await time(new Date(+date+sign*15*60000),event)
   console.log(event,'passed')
 }
 const night=new Date('2026-12-24T17:30:00Z')
 await time(night,'midnight')
 assert.notDeepEqual(await sample(forest),day)
 await page.click('[aria-label="Next room"]')
 await page.waitForFunction(()=>document.querySelector('#room').textContent==='The Lounge'&&!document.querySelector('#stage canvas').hasAttribute('aria-busy'))
 await time(night,'city-night')
 await lamp(point(2.62,2.59,-1.98),city)
 const dark=await sample(city)
 await time(noon,'city-day')
 assert.notDeepEqual(await sample(city),dark)
 assert.deepEqual(errors,[])
 console.log('Both skies and independent lamp controls passed')
 await page.close()

 // Simulate a mobile visitor in California with existing location access
 // and a time zone set to India. Wake a delayed timer at local noon.
 const mobile=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',
   hasTouch:true,permissions:['geolocation'],geolocation:{latitude:34.052,longitude:-118.243}})
 mobile.on('pageerror',e=>errors.push(e.message))
 await mobile.clock.install({time:new Date('2026-12-24T06:30:00Z')})
 await mobile.goto(process.env.TEST_URL||'http://localhost:5173')
 const spill=()=>document.body.style.getPropertyValue('--spill')
 await mobile.waitForFunction(()=>document.body.style.getPropertyValue('--spill')==='rgb(72,87,107)')
 await mobile.clock.fastForward(13*60*60*1000)
 await mobile.waitForFunction(()=>document.body.style.getPropertyValue('--spill')==='rgb(171,118,62)')
 assert.equal(await mobile.evaluate(spill),'rgb(171,118,62)')
 assert.deepEqual(errors,[])
 console.log('Automatic update and already-granted location passed')
}finally{await browser.close()}
