import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const version of ['previous','live']){
  const reducedMotion='reduce'
  const page=await browser.newPage({viewport:{width:1200,height:800},reducedMotion})
  if(version==='previous')await page.route('**/scene.js*',async route=>{
    const response=await route.fetch()
    const source=await response.text()
    assert.ok(source.includes('const hoverDuration=300'))
    await route.fulfill({response,body:source.replace('const hoverDuration=300','const hoverDuration=1700').replace('lift=T.MathUtils.lerp(from,to,hoverProgress(t))','lift=T.MathUtils.lerp(from,to,t*t*(3-2*t))')})
  })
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
    for(const t of [200,350,500,700,1000,1700]){
      await page.waitForTimeout(Math.max(0,start+t-Date.now()))
      heights.push(rest-await measure())
    }
    return heights
  }
  const up=await sample(905,345)
  assert.equal(await page.innerText('#guide'),'Read notifications')
  console.log(version,up)
  await page.close()
 }
}finally{await browser.close()}
