import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}})
 page.on('pageerror',console.error)
 await page.goto(process.env.TEST_URL||'http://localhost:5173')
 const canvas=page.locator('#stage canvas')
 await canvas.waitFor()
 await page.keyboard.press('ArrowLeft')
 await page.waitForFunction(()=>document.querySelector('#room').textContent==='The Aquarium'&&!document.querySelector('[aria-busy]'))
 await canvas.focus()
 await page.keyboard.press('ArrowDown')
 await page.keyboard.press('Enter')
 const tank=page.locator('dialog[open] canvas')
 await tank.waitFor()
 await page.waitForTimeout(800)
 const box=await tank.boundingBox()
 const x=box.x+box.width/2,y=box.y+box.height/2
 console.log('Reduced motion:',await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches))
 // Read the actual outline of the rendered glass, independent of fish motion.
 await tank.evaluate(el=>{
   const copy=document.createElement('canvas')
   copy.width=400
   copy.height=184
   const ctx=copy.getContext('2d',{willReadFrequently:true})
   let reference
   window.samples=[]
   function measure(now){
     requestAnimationFrame(measure)
     if(!window.capture&&reference)return
     ctx.clearRect(0,0,400,184)
     ctx.drawImage(el,0,0,400,184)
     const data=ctx.getImageData(0,0,400,184).data
     if(!reference){reference=data;return}
     let delta=0
     for(let i=3;i<data.length;i+=4)delta+=Math.abs(data[i]-reference[i])
     window.samples.push([Math.round(now-window.capture),Math.round(delta/255)])
   }
   requestAnimationFrame(measure)
 })
 await page.waitForTimeout(220)
 const results=[]
 for(const kind of ['drag','hover','keyboard']){
   await page.keyboard.press('Home')
   await page.mouse.move(x,y)
   await page.waitForTimeout(1600)
   if(kind==='drag'){
     await page.mouse.down()
     await page.mouse.move(x-175,y+40,{steps:6})
   }else if(kind==='hover')await page.mouse.move(x+box.width*.45,y+box.height*.4)
   else await page.keyboard.down('ArrowRight')
   await page.waitForTimeout(500)
   await page.evaluate(()=>{window.samples=[];window.capture=performance.now()})
   if(kind==='drag')await page.mouse.up()
   else if(kind==='hover')await page.mouse.move(1,1)
   else await page.keyboard.up('ArrowRight')
   await page.waitForTimeout(1750)
   const data=await page.evaluate(()=>{window.capture=null;return window.samples})
   const samples=[100,400,750,1100,1300,1650].map(t=>data.find(d=>d[0]>=t)?.[1])
   console.log(kind,'silhouette difference in pixels at 100/400/750/1100/1300/1650 ms',samples)
   results.push(samples)
 }
 for(const [start,early,mid,late,tail,end] of results){
   assert.ok(start>100&&early>mid&&mid>late&&late>tail&&tail>5&&end<5)
 }
}finally{await browser.close()}
