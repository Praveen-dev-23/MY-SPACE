import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const mobile=!!process.env.MOBILE
 const reducedMotion=process.env.MOTION||'reduce'
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:800},hasTouch:mobile,reducedMotion})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){errors.push(m.text());console.error(m.text())}})
 await page.clock.setFixedTime(new Date('2026-12-24T06:30:00Z'))
 // Read the stage immediately after Three renders the destination. A separate
 // animation callback may see a discarded WebGL buffer between frames.
 await page.addInitScript(()=>{
   window.__THREE_DEVTOOLS__=new EventTarget()
   window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:scene})=>{
     if(scene.isScene)scene.onAfterRender=renderer=>window.sampleRoom?.(scene,renderer.domElement)
   })
 })
 await page.goto(process.env.TEST_URL||'http://localhost:5173')
 await page.waitForSelector('#stage canvas')
 const reduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
 console.log(mobile?'Mobile':'Desktop','Reduce Motion',reduced)
 assert.equal(reduced,reducedMotion==='reduce')
 await page.waitForTimeout(800)
 const rooms=['The Study','The Lounge','The Aquarium']
 const canvas=page.locator('#stage canvas')
 for(const [i,dir] of [1,1,1,-1,-1,-1].entries()){
   const expected=rooms[[1,2,0,2,1,0][i]]
   const groups=[
     ['Window','Curtains','Desk','Globe','Laptop','Bookshelf','Framed print','Chair'],
     ['Window','Record console','Record player','Sofa','Coffee table','Camera'],
     ['Window','Blinds','Radiator','Aquarium cabinet','Planted tank','Floor lamp']
   ][rooms.indexOf(expected)]
   await page.evaluate(({groups,preview})=>{
     const source=document.querySelector('#stage canvas')
     const frames=[],shots=[],moving=new Set()
     const times=[300,520,700,870,1030,1200,1350,1500,1720,1930]
     const sample=document.createElement('canvas')
     sample.width=435;sample.height=384
     const ctx=sample.getContext('2d')
     let start
     window.measurement=null
     window.sampleRoom=(scene,canvas)=>{
       if(canvas!==source||!scene.getObjectByName(groups[1]))return
       if(!start&&!source.hasAttribute('aria-busy'))return
       const now=performance.now()
       start??=now
       const elapsed=now-start
       frames.push(elapsed)
       const parts=groups.map(name=>scene.getObjectByName(name))
       for(const part of parts){
         if(part.scale.x>.15&&part.scale.x<1&&Math.abs(part.rotation.y)>.03&&part.position.y>0) moving.add(part.name)
       }
       if(preview&&elapsed>=times[0]){
         ctx.clearRect(0,0,sample.width,sample.height)
         ctx.drawImage(source,0,0,sample.width,sample.height)
         shots.push({elapsed:Math.round(elapsed),data:sample.toDataURL()})
         while(times[0]<=elapsed)times.shift()
       }
       if(!source.hasAttribute('aria-busy')){
         const landed=parts.every(o=>o.scale.x===1&&o.rotation.y===0&&o.position.length()<1e-6)
         window.measurement={frames,shots,moving:[...moving],landed}
         window.sampleRoom=null
       }
     }
   },{groups,preview:!!process.env.PREVIEWS})
   if(i===1||i===4){
     const r=await canvas.boundingBox()
     const x=r.x+r.width*(dir>0?.87:.13),y=r.y+r.height*.74
     if(mobile){
       const session=await page.context().newCDPSession(page)
       for(const [type,pos] of [['touchStart',x],['touchMove',x-dir*r.width*.43],['touchEnd',null]]){
         await session.send('Input.dispatchTouchEvent',{type,touchPoints:pos?[{x:pos,y}]:[]})
       }
       await session.detach()
     }else{
       await page.mouse.move(x,y)
       await page.mouse.down()
       await page.mouse.move(x-dir*r.width*.43,y,{steps:7})
       await page.mouse.up()
     }
   }else if(i===2||i===5)await page.keyboard.press(dir>0?'ArrowRight':'ArrowLeft')
   else await page.click('[aria-label="'+(dir>0?'Next':'Previous')+' room"]')
   await page.waitForFunction(()=>window.measurement!==null,null,{timeout:8000})
   const {frames,shots,moving,landed}=await page.evaluate(()=>window.measurement)
   const gaps=frames.slice(1).map((v,j)=>v-frames[j]).sort((a,b)=>a-b)
   console.log(i,await page.innerText('#room'),Math.round(frames.at(-1)),'ms',frames.length,'frames, p95 gap',Math.round(gaps[Math.floor(gaps.length*.95)]),'ms')
   for(const [j,shot] of shots.entries())await writeFile('/private/tmp/room-turn-'+i+'-'+j+'.png',Buffer.from(shot.data.split(',')[1],'base64'))
   assert.equal(await page.innerText('#room'),expected)
   assert.ok(frames.at(-1)>=1800&&frames.at(-1)<2300)
   assert.deepEqual(moving.sort(),groups.sort())
   assert.ok(landed)
   // Check picking after the wrappers are back at identity.
   if(i<3){
     const r=await canvas.boundingBox()
     const unit=Math.min(r.width/10.25,r.height/9.05)
     const [x,y,z,title]=[[.43,.99,1.09,'Off the clock'],[-1.33,2.1,.1,'Aquarium'],[0,1.79,-2.143,'Notifications']][i]
     const point=[r.x+r.width/2+unit*(x-z)/Math.SQRT2,r.y+r.height/2+unit*((2-y)*Math.cos(.48)+(x+z)/Math.SQRT2*Math.sin(.48))]
     if(mobile)await page.touchscreen.tap(...point)
     else await page.mouse.click(...point)
     await page.waitForSelector('dialog[open]',{timeout:4000})
     assert.equal(await page.locator('dialog').getAttribute('aria-label'),title)
     await page.keyboard.press('Escape')
     await page.waitForSelector('dialog[open]',{state:'hidden'})
   }
   assert.deepEqual(errors,[])
 }
}finally{await browser.close()}
