import{chromium}from'playwright-core'
import{writeFileSync}from'node:fs'
import{execFileSync}from'node:child_process'
execFileSync(process.execPath,['build.mjs','--plates'])
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const url=new URL('./plates.html',import.meta.url).href
try{
 await Promise.all([[1360,810],[390,844]].map(async([w,h])=>{
   const scale=w<500?1.7:1.05
   const page=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:scale,reducedMotion:'reduce'})
   const cdp=await page.context().newCDPSession(page)
   page.on('pageerror',e=>console.log(e))
   await cdp.send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}})
   await page.goto(url)
   await page.addStyleTag({content:'header,footer,#page,.bearing,.nt-pin span,#notice,#shade,.atmos,.moon-door{visibility:hidden!important} html,body[data-page=home],body[data-page=home] .nt-room,body[data-page=home] .nt-room:after{background:transparent!important}'})
   for(const key of ['home','roof','cat']){
     await page.evaluate(k=>location.hash=k,key)
     await page.waitForSelector('body[data-page='+key+']')
     await page.waitForTimeout(345)
     const {data}=await cdp.send('Page.captureScreenshot',{format:'webp',quality:86,fromSurface:true})
     writeFileSync('media/'+key+(w<500?'m':'')+'.webp',Buffer.from(data,'base64'))
     if(key==='home') console.log(w,await page.evaluate(()=>Array.from(document.querySelectorAll('.nt-pin')).map(p=>{
       const r=p.getBoundingClientRect()
       return [(r.x+r.width/2)/innerWidth,(r.y+r.height/2)/innerHeight,r.width/innerWidth,r.height/innerHeight].map(v=>+(v*100).toFixed(2))
     })))
   }
   await page.close()
 }))
}finally{await b.close()}
