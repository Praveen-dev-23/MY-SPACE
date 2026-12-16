import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const reducedMotion of ['reduce','no-preference']){
  const page=await browser.newPage({viewport:{width:1200,height:800},reducedMotion})
  await page.goto(process.env.TEST_URL||'http://localhost:5173')
  await page.waitForSelector('canvas')
  await page.waitForTimeout(500)
  const measure=async()=>{
   const png=await page.screenshot({clip:{x:899,y:230,width:20,height:140}})
   return page.evaluate(async data=>{
    const image=new Image()
    image.src='data:image/png;base64,'+data
    await image.decode()
    const ctx=document.createElement('canvas').getContext('2d')
    ctx.drawImage(image,0,0)
    const px=ctx.getImageData(0,0,20,140).data
    // Upper edge of the dark editor background.
    for(let i=0;i<px.length;i+=4){
      const [r,g,b]=px.subarray(i,i+3)
      if(Math.abs(r-32)<3&&Math.abs(g-45)<3&&Math.abs(b-48)<3)return 230+Math.floor(i/80)
    }
    throw Error('Laptop screen not found')
   },png.toString('base64'))
  }
  const rest=await measure()
  const sample=async(x,y)=>{
    await page.mouse.move(x,y)
    const start=Date.now()
    const heights=[]
    for(const t of [120,300,500]){
      await page.waitForTimeout(Math.max(0,start+t-Date.now()))
      heights.push(rest-await measure())
    }
    return heights
  }
  const up=await sample(905,345)
  assert.equal(await page.innerText('#guide'),'Read notifications')
  const down=await sample(435,400)
  console.log(reducedMotion,'pixels at 120, 300, 500ms', {up,down})
  const full=up[2]
  assert.ok(full>=18)
  for(const travel of [up,down.map(y=>full-y)]){
    assert.ok(travel[0]>0 && travel[0]<full)
    assert.ok(Math.abs(travel[1]-full)<=1)
    assert.equal(travel[2],full)
  }
  await page.close()
 }
}finally{await browser.close()}
