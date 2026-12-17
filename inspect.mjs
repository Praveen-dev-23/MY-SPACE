import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({deviceScaleFactor:Number(process.env.TEST_DPR||1),viewport:{width:1200,height:800}})
 page.on('pageerror',console.error)
 await page.goto(process.env.TEST_URL||'http://localhost:5173')
 await page.waitForSelector('canvas')
 await page.waitForTimeout(600)
 const r=await page.locator('canvas').boundingBox()
 const path='/private/tmp/'+(process.argv[2]||'after')
 const shot=name=>page.screenshot({path:path+name+'.png',clip:r})
 console.log(await page.evaluate(()=>{
   const gl=document.querySelector('canvas').getContext('webgl2')
   const clear=gl.clear.bind(gl)
   window.framesDrawn=[]
   gl.clear=mask=>{
     if((mask&gl.COLOR_BUFFER_BIT) && !gl.getParameter(gl.FRAMEBUFFER_BINDING))window.framesDrawn.push(performance.now())
     return clear(mask)
   }
   return [gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]
 }))
 const measure=async (name,fn,time)=>{
   await page.evaluate(()=>window.framesDrawn=[])
   await fn()
   await page.waitForTimeout(time)
   console.log(name,await page.evaluate(()=>{
     const a=window.framesDrawn
     const gaps=a.slice(1).map((t,i)=>t-a[i]).sort((a,b)=>a-b)
     const elapsed=a.at(-1)-a[0]
     return {frames:a.length,elapsed:Math.round(elapsed),fps:+(1000*gaps.length/elapsed).toFixed(1),p95:+gaps[Math.floor(gaps.length*.95)]?.toFixed(2),longest:+gaps.at(-1)?.toFixed(2)}
   }))
 }
 for(const [room,next] of [['study','The Lounge'],['lounge','The Aquarium'],['aquarium','The Study']]){
   const x=r.x+.5*r.width,y=r.y+.85*r.height
   await page.mouse.move(x,y);await page.mouse.down()
   let i=0
   for(const delta of [0,.34,.355,.37,.72,.91,-.64,-.84,0]){
     await page.mouse.move(x-delta*r.width/2.8,y);await page.waitForTimeout(450)
     await shot(room+i++)
   }
   await page.mouse.up()
   const target=room==='study'?[905,345]:room==='lounge'?[665,390]:[r.x+r.width*.35,r.y+r.height*.42]
   await measure(room+' hover',()=>page.mouse.move(...target),2100)
   await measure(room+' turn',()=>page.click('[aria-label="Next room"]'),2950)
   assert.equal(await page.innerText('#room'),next)
 }
 await page.click('[aria-label="Previous room"]')
 for(let i=0;i<6;i++){
   await page.waitForTimeout(320)
   await shot('turn'+i)
 }
}finally{await browser.close()}
