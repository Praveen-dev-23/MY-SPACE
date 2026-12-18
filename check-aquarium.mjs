import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const width of [1200,390]){
   const mobile=width===390
   const page=await browser.newPage({viewport:{width,height:mobile?844:800},hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
   const errors=[]
   page.on('pageerror',e=>{errors.push(e);console.error(e)})
   page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())})
   await page.goto(process.env.TEST_URL||'http://localhost:5173')
   const canvas=page.locator('#stage canvas')
   await canvas.waitFor()
   async function change(key,name){
     await page.keyboard.press(key)
     await page.waitForFunction(name=>document.querySelector('#room').textContent===name&&!document.querySelector('[aria-busy]'),name)
   }
   await change('ArrowLeft','The Aquarium')
   await page.waitForTimeout(500)
   await page.screenshot({path:'/private/tmp/room'+width+'.png'})
   if(!mobile){
     await page.clock.setFixedTime(new Date('2026-12-24T06:30:00Z'))
     await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
     await page.waitForTimeout(600)
     await page.screenshot({path:'/private/tmp/dayroom.png'})
   }
   const r=await canvas.boundingBox()
   const unit=Math.min(r.width/10.25,r.height/9.05)
   const point=[r.x+r.width/2-unit*1.52,r.y+r.height/2-unit*.73]
   if(mobile)await page.touchscreen.tap(...point)
   else await page.mouse.click(...point)
   const tank=page.locator('dialog[open] canvas')
   await tank.waitFor({timeout:8000})
   await page.waitForTimeout(700)
   await page.screenshot({path:'/private/tmp/fish'+width+'.png'})
   assert.equal(await page.locator('dialog button:visible').count(),1)
   for(const selector of ['.case','.face']){
     assert.ok(await page.locator(selector).evaluate(el=>{
       const css=getComputedStyle(el)
       return css.backgroundImage==='none'&&css.backgroundColor==='rgba(0, 0, 0, 0)'&&css.boxShadow==='none'
     }))
   }
   assert.match(await tank.getAttribute('aria-label'),/Cherry barbs, Neon tetras, Angelfish, Panda corydoras/)
   const first=await tank.screenshot()
   const box=await tank.boundingBox()
   const tap=[box.x+box.width*.5,box.y+box.height*.52]
   if(mobile)await page.touchscreen.tap(...tap)
   else await page.mouse.click(...tap)
   await page.waitForTimeout(200)
   await page.screenshot({path:'/private/tmp/scatter'+width+'.png'})
   await page.waitForTimeout(500)
   assert.ok(!first.equals(await tank.screenshot()))
   const view=()=>tank.getAttribute('data-view')
   assert.equal(await view(),'front')
   const session=mobile?await page.context().newCDPSession(page):null
   async function swipe(dx,dy,label){
     const end=[tap[0]+dx,tap[1]+dy]
     if(mobile){
       for(const [type,point] of [['touchStart',tap],['touchMove',end]]){
         await session.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:point[0],y:point[1]}]})
       }
     }else{
       await page.mouse.move(...tap)
       await page.mouse.down()
       await page.mouse.move(...end,{steps:5})
     }
     await page.waitForTimeout(250)
     assert.equal(await view(),'dragging')
     await page.screenshot({path:'/private/tmp/'+label+width+'.png'})
     await tank.evaluate(el=>{
       const changes=[]
       window.returnChanges=changes
       const observer=new MutationObserver(()=>{
         changes.push([el.dataset.view,performance.now()])
         if(el.dataset.view==='front')observer.disconnect()
       })
       observer.observe(el,{attributes:true,attributeFilter:['data-view']})
     })
     if(mobile)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     else await page.mouse.up()
     await page.waitForFunction(()=>document.querySelector('dialog canvas').dataset.view==='front')
     const changes=await page.evaluate(()=>window.returnChanges)
     if(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches))assert.deepEqual(changes.map(([state])=>state),['front'])
     else{
       assert.deepEqual(changes.map(([state])=>state),['returning','front'])
       const duration=changes[1][1]-changes[0][1]
       console.log(label,'return',Math.round(duration),'ms')
       assert.ok(duration>=1490&&duration<1750)
     }
   }
   await swipe(mobile?-36:-55,52,'angle')
   if(mobile)await page.emulateMedia({reducedMotion:'no-preference'})
   await swipe(-160,0,'right')
   await swipe(160,0,'left')
   await page.keyboard.down('ArrowRight')
   assert.equal(await view(),'right')
   await page.keyboard.up('ArrowRight')
   await page.waitForFunction(()=>document.querySelector('dialog canvas').dataset.view==='front')
   if(mobile){
     // No pause between the move and release of a fast swipe.
     for(const [type,point] of [['touchStart',tap],['touchMove',[tap[0]-120,tap[1]]],['touchEnd',null]]){
       await session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{x:point[0],y:point[1]}]:[]})
     }
     await page.waitForTimeout(350)
     assert.equal(await view(),'returning')
     await page.waitForFunction(()=>document.querySelector('dialog canvas').dataset.view==='front')
   }
   await session?.detach()
   await page.keyboard.press('Escape')
   await change('ArrowRight','The Study')
   await change('ArrowRight','The Lounge')
   await change('ArrowRight','The Aquarium')
   await canvas.focus()
   await page.keyboard.press('ArrowDown')
   await page.keyboard.press('Enter')
   await tank.waitFor()
   await page.click('#close')
   await page.waitForSelector('dialog',{state:'hidden'})
   assert.deepEqual(errors,[])
   console.log(width,'aquarium passed')
   await page.close()
 }
}finally{await browser.close()}
