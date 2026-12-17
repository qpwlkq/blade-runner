// DOM presence alone misses the regression where the central light fills a 1×1 bitmap.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {publicFeeds} from '../scripts/directory.mjs'
const base=process.env.SITE_URL||new URL('../public/index.html',import.meta.url).href
const failures=[]
const {labs}=publicFeeds()
const neighbor=labs.find(e=>e.kind==='html'&&e.slug!=='stardust')

async function inspect(page,frame,box){
 // Measure the composited screenshot. A WebGL canvas with preserveDrawingBuffer=false
 // cannot be checked reliably by reading its pixels after presentation.
 const png=await page.screenshot({clip:box})
 const pixels=await page.evaluate(async encoded=>{
  const image=new Image()
  image.src='data:image/png;base64,'+encoded
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=image.width
  canvas.height=image.height
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  const {data}=ctx.getImageData(0,0,image.width,image.height)
  let dark=0,warm=0,cool=0
  for(let i=0;i<data.length;i+=4){
   const r=data[i],g=data[i+1],b=data[i+2]
   if(r+g+b<150)dark++
   if(r>105&&r-b>35)warm++
   if(b>90&&b-r>32)cool++
  }
  return {dark:dark/(image.width*image.height),warm,cool}
 },png.toString('base64'))
 const sizes=await frame.locator('canvas').evaluateAll(list=>list.map(c=>[c.id,c.width,c.height]))
 return {pixels,sizes}
}
async function check(width,height,touch){
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio',touch?'--disable-webgl':'--enable-unsafe-swiftshader','--force-device-scale-factor='+(touch?2:1)]})
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
   reducedMotion:touch?'reduce':'no-preference',deviceScaleFactor:touch?2:1})
  page.setDefaultTimeout(process.env.SITE_URL?60000:10000)
  page.on('pageerror',err=>failures.push(err.message))
  const click=selector=>touch?page.locator(selector).tap():page.locator(selector).click()
  for(const source of ['direct','switch']){
   if(source==='direct')await page.goto(base+'#lab/stardust')
   else if(neighbor){
    await page.goto(base+'#lab/'+neighbor.slug)
    await page.frameLocator('#lab-stage iframe').locator('meta[http-equiv="Content-Security-Policy"]').waitFor({state:'attached'})
    // Do not depend on publication order; future experiments can appear between these two.
    const next=page.locator('#next-lab')
    if(await next.getAttribute('href')==='#lab/stardust')await click('#next-lab')
    else{
     await click('#show-directory')
     await click('#directory-list a[href="#lab/stardust"]')
    }
   }else{
    await page.goto(base+'#lab/catalog')
    await click('#directory-list a[href="#lab/stardust"]')
   }
   const iframe=page.locator('#lab-stage iframe')
   const frame=iframe.contentFrame()
   await frame.locator('#wave[d]').waitFor({state:'attached'})
   await frame.locator('main').evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const box=await iframe.boundingBox()
   const {pixels,sizes}=await inspect(page,frame,box)
   const label=width+' '+source
   console.log(label,{pixels,sizes})
   if(!sizes.length||sizes.some(([,w,h])=>w<box.width*.5||h<box.height*.5)
     ||pixels.dark<.5||pixels.warm<80||pixels.cool<80)failures.push(label+' blank or missing star field')
   // Exercise the actual pointer handlers even with reduced motion and no WebGL.
   const x=box.x+box.width*.55,y=box.y+box.height*.53
   const status=t=>frame.getByText(t,{exact:true}).waitFor({timeout:4000})
   if(touch){
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await status('引力聚拢')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await cdp.detach()
   }else{
    await page.mouse.move(x,y)
    await page.mouse.down()
    await status('引力聚拢')
    await page.mouse.up()
   }
   await status('潮汐扩散')
  }
 }finally{await browser.close()}
}
if(labs.some(e=>e.slug==='stardust'&&e.kind==='html')){
 await check(1360,810,false)
 await check(390,844,true)
}else console.log('Stardust is not published in this build')
assert.deepEqual(failures,[])
