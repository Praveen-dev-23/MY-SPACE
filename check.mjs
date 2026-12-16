import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await b.newPage()
page.setDefaultTimeout(12000)
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.error(e)})
await page.goto(process.env.TEST_URL||'http://localhost:5173')
await page.waitForSelector('canvas')
for(let [width,height] of [[1200,800],[390,844]]){
await page.setViewportSize({width,height});await page.waitForTimeout(650)
const r=await page.locator('canvas').boundingBox()
const unit=Math.min(r.width/10.25,r.height/9.05)
const point=([x,y,z])=>[r.x+r.width/2+unit*(x-z)/Math.SQRT2,r.y+r.height/2+unit*((2-y)*Math.cos(.48)+(x+z)/Math.SQRT2*Math.sin(.48))]
const shot=async name=>page.screenshot({path:'/private/tmp/'+name+width+'.png'})
// Compare a strip of the front wood edge before and during each hover.
async function wood(){
 const [x,y]=point([2,-.2,3.16])
 return page.screenshot({clip:{x:Math.round(x)-4,y:Math.round(y)-2,width:8,height:4}})
}
let baseline=await wood()
async function near(pos,description,name){
 const [x,y]=point(pos)
 const [cx,cy]=point(name==='laptop'?[0,1.8,-2.143]:[-2.14,1.31,.35])
 const sample=()=>page.screenshot({clip:{x:Math.floor(cx-unit),y:Math.floor(cy-unit),width:Math.round(2*unit),height:Math.round(2*unit)}})
 const resting=await sample()
 await page.mouse.move(x,y)
 await page.waitForTimeout(750)
 assert.equal(await page.innerText('#guide'),description,name+' proximity')
 const raised=await sample()
 assert.ok(!raised.equals(resting),name+' did not lift')
 await shot('near-'+name)
 await page.waitForTimeout(880)
 assert.ok(!(await sample()).equals(raised),name+' stopped moving during hover')
 await page.mouse.move(r.x+5,r.y+r.height*.5)
 await page.waitForTimeout(400)
 assert.equal(await page.innerText('#guide'),'Hover near objects to explore')
}
async function lamp(pos,name){
 const [x,y]=point(pos)
 await page.mouse.move(x,y)
 assert.equal(await page.innerText('#guide'),'Turn the lamp off')
 await page.mouse.click(x,y)
 await page.waitForTimeout(850)
 assert.equal(await page.innerText('#guide'),'Turn the lamp on')
 assert.equal(await page.locator('dialog[open]').count(),0)
 await shot(name+'-night')
 assert.ok(!(await wood()).equals(baseline),'The room remained bright')
 await page.mouse.click(x,y)
 await page.waitForTimeout(800)
 assert.equal(await page.innerText('#guide'),'Turn the lamp off')
 await page.mouse.move(r.x+5,r.y+r.height*.5)
 await page.waitForTimeout(350)
 assert.ok((await wood()).equals(baseline),'Lighting was not restored')
 console.log(width,name,'lamp')
}
async function object(pos,title,name){
 const [x,y]=point(pos)
 await page.mouse.move(x,y)
 await page.waitForTimeout(880)
 assert.equal(await page.locator('canvas').evaluate(el=>el.style.cursor),'pointer',name)
 assert.ok((await wood()).equals(baseline),'Floor changed during '+name)
 if(width===1200)await shot(name)
 await page.mouse.click(x,y)
 await page.waitForSelector('dialog[open]')
 assert.equal(await page.innerText('h2'),title)
 console.log(width,name,title)
 if(title!=='Late Light')await page.keyboard.press('Escape')
}
async function shelves(){
 // Compare the upper face of each group with its resting position.
 const items=[
   ['upper',[-1.53,3.51,-2.39],[-1.51,3.73,-2.39]],
   ['stack',[-.46,3.39,-2.38],[-.47,3.52,-2.37]],
   ['clock',[.48,3.52,-2.45],[.48,3.73,-2.46]],
   ['left',[-1.91,2.56,-2.39],[-1.9,2.73,-2.39]],
   ['right',[.15,2.56,-2.39],[.15,2.75,-2.39]]
 ]
 const region=async pos=>{
   const [cx,cy]=point(pos)
   const side=Math.round(.24*unit)
   return page.screenshot({clip:{x:Math.floor(cx-side/2),y:Math.floor(cy-side/2),width:side,height:side}})
 }
 await page.mouse.move(r.x+8,r.y+r.height/2)
 await page.waitForTimeout(1500)
 const originals=[]
 for(const [,,pos] of items)originals.push(await region(pos))
 for(const [name,pos,sample] of items){
   await page.mouse.move(...point(pos))
   // Allow the previous model to settle fully before comparing exact pixels.
   await page.waitForTimeout(15200)
   assert.equal(await page.innerText('#guide'),name==='clock'?'View time':'View projects',name)
   await shot('shelf-'+name)
   const i=items.findIndex(item=>item[0]===name)
   assert.ok(!(await region(sample)).equals(originals[i]),name+' did not lift')
   const other=i===2?0:2
   assert.ok((await region(items[other][2])).equals(originals[other]),'Other item moved with '+name)
   console.log(width,name,'lifted independently')
 }
}
async function posters(){
 const pos=point([1.98,3.04,-2.72])
 await page.mouse.move(...pos)
 await page.waitForTimeout(900)
 assert.equal(await page.innerText('#guide'),'View posters')
 await shot('poster-hover')
 await page.mouse.click(...pos)
 await page.waitForSelector('dialog[open] .gallery')
 const verify=async title=>{
   await page.waitForFunction(t=>document.querySelector('.gallery h2')?.textContent===t,title)
   await page.locator('.gallery img').evaluate(img=>img.decode())
   await page.waitForTimeout(460)
   assert.equal(await page.locator('dialog').evaluate(el=>el.scrollHeight>el.clientHeight+1),false,'gallery overflow')
 }
 await verify('Last Light')
 await shot('gallery')
 await page.keyboard.press('ArrowRight')
 await verify('Tidal Rhythm')
 await shot('gallery2')
 await page.click('[aria-label="Next poster"]')
 await verify('Side A')
 await shot('gallery3')
 const bounds=await page.locator('.print').boundingBox()
 await page.mouse.move(bounds.x+bounds.width*.78,bounds.y+bounds.height*.5)
 await page.mouse.down()
 await page.mouse.move(bounds.x+bounds.width*.23,bounds.y+bounds.height*.5,{steps:8})
 await page.mouse.up()
 await verify('Last Light')
 await page.keyboard.press('Escape')
 console.log(width,'gallery')
}
await shot('study')
assert.equal(await page.locator('#stage button').count(),0)
await near([.45,1.10,-1.32],'Read notifications','laptop')
await lamp([2,2.23,-2.2],'study')
await object([0,1.79,-2.143],'Notifications','laptop')
await posters()
await shelves()
await object([-1.75,3.35,-2.39],'Projects','shelves')
await object([1.22,1.35,-1.77],'Desk notes','papers')
// Leave the study dark and check its switch again after returning from the lounge.
await page.mouse.click(...point([2,2.23,-2.2]))
await page.waitForTimeout(650)
await page.click('[aria-label="Next room"]')
await page.waitForFunction(()=>document.querySelector('#room').textContent==='The Lounge')
await page.waitForSelector('canvas:not([aria-busy])')
await shot('lounge')
baseline=await wood()
await near([-2.86,1.06,1.20],'Open record player','record')
await lamp([2.62,2.59,-1.98],'lounge')
await object([1.63,1.34,-1.64],'About me','cushion')
await object([.43,.99,1.09],'Off the clock','camera')
await object([-2.14,1.31,.35],'Late Light','record')
assert.equal(await page.locator('.player.playing').count(),0)
assert.equal(await page.locator('.player input').inputValue(),'0')
await page.click('[aria-label=Play]')
await page.waitForSelector('.playing')
await page.waitForTimeout(650);await shot('player')
await page.waitForFunction(()=>Number(document.querySelector('.player input').value)>0)
const transform=()=>page.locator('.vinyl').evaluate(el=>getComputedStyle(el).transform)
const first=await transform()
await page.waitForTimeout(300);assert.notEqual(await transform(),first)
await page.click('[aria-label=Pause]')
await page.waitForSelector('.player:not(.playing)')
const stopped=await transform()
await page.waitForTimeout(300);assert.equal(await transform(),stopped)
await page.locator('.player input').focus()
await page.keyboard.press('ArrowRight')
assert.notEqual(await transform(),stopped)
await page.click('[aria-label="Next track"]')
assert.equal(await page.innerText('h2'),'Blue Hour')
await page.click('[aria-label=Play]')
await page.waitForSelector('.playing')
await page.click('[aria-label=Pause]')
await page.keyboard.press('Escape')
async function drag(x,y){
 await page.mouse.move(r.x+r.width*.85,r.y+r.height*.73)
 await page.mouse.down()
 await page.mouse.move(r.x+r.width*(.85-x),r.y+r.height*(.73+y),{steps:5})
 await page.mouse.up()
}
await drag(0,.12)
await page.waitForTimeout(650)
assert.equal(await page.innerText('#room'),'The Lounge')
await drag(.42,0)
await page.waitForFunction(()=>document.querySelector('#room').textContent==='The Study')
await page.waitForSelector('canvas:not([aria-busy])')
await drag(0,-.12)
await page.waitForTimeout(650)
await page.mouse.move(...point([2,2.23,-2.2]))
assert.equal(await page.innerText('#guide'),'Turn the lamp on')
await page.mouse.move(2,2)
await page.reload()
await page.waitForSelector('canvas')
}
assert.deepEqual(errors,[])
}finally{await b.close()}
