// Hold the feeds beyond the old .85s reveal. The reader must see a meaningful
// first frame, be able to navigate, and never have to dismiss a loading screen.
import assert from 'node:assert/strict'
import {renderBrowser} from './render-browser.mjs'
const base='https://site.test/blade-runner/'
const browser=await renderBrowser()
try{
 for(const [width,height,mode] of [[1501,756,'home'],[390,844,'navigate'],[320,568,'reduced'],[1360,810,'failed'],[390,844,'deep']]){
   const page=await browser.newPage({viewport:{width,height},isMobile:width<500,reducedMotion:mode==='reduced'?'reduce':'no-preference'})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(6500)
   let release
   const wait=new Promise(resolve=>release=resolve)
   await page.route(base+'**',async route=>{
     const file=new URL(route.request().url()).pathname.slice('/blade-runner/'.length)
     if(file==='scene/site.js'&&mode==='failed')return route.abort()
     if(file.endsWith('.js')&&mode!=='failed')await wait
     return route.fulfill({path:'public/'+(file||'index.html')})
   })
   try{
     await page.goto(base+(mode==='deep'?'#journal':''),{waitUntil:'commit'})
     await page.locator('header').waitFor()
     await page.waitForTimeout(1120)
     const link=page.locator('.site-escape')
     const bounds=await link.boundingBox()
     assert.ok(bounds && bounds.y>height*.72,'The directory fallback must stay off center while loading')
     if(mode!=='deep'){
       assert.ok(await page.getByRole('heading',{name:'亮着的窗'}).isVisible(),'cold start should show the title')
       const art=page.locator('#arrival img')
       assert.ok(await art.isVisible(),'missing early picture')
       await art.evaluate(img=>img.decode())
       assert.ok(await art.evaluate(img=>img.naturalWidth>0))
       assert.equal(await page.locator('#scene canvas').count(),0,'opening requires no WebGL')
       assert.equal(await page.locator('#arrival .window').evaluate(n=>getComputedStyle(n).animationName),
         mode==='reduced'?'none':'lamp-on')
     }else assert.ok(!await page.locator('#arrival').isVisible(),'direct links should bypass the intro')
     if(mode==='failed'){
       await link.click()
       await page.waitForURL(base+'directory.html')
       assert.ok(await page.locator('[data-entry]').count()>0)
     }else{
       if(mode==='navigate')await page.locator('nav [href="#works"]').click()
       release()
       await page.waitForLoadState('load')
       const key=mode==='navigate'?'works':mode==='deep'?'journal':'home'
       await page.locator('body[data-page="'+key+'"] #title').waitFor()
       if(mode==='home'){
         await page.locator('.nt-room.nt-moving').waitFor({state:'attached'})
         await page.locator('.nt-room:not(.nt-moving)').waitFor()
       }else if(mode==='reduced')assert.equal(await page.locator('.nt-moving').count(),0)
       await page.locator('#arrival').waitFor({state:'detached',timeout:2500})
       assert.equal(await link.isVisible(),false)
       if(key==='home'){
          await page.locator('#scene .nt-room canvas').first().waitFor()
          const final=await page.locator('#site-directory').boundingBox()
          assert.ok(final&&Math.abs(final.y-bounds.y)<4)
          const requested=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name))
          assert.ok(!requested.some(url=>url.includes('/scene/')&&url.includes('.webp')),'WebGL home should not request stills')
          await page.locator('nav [href="#lab"]').click()
          await page.locator('.lab-links a').first().waitFor()
          await page.locator('nav [href="#home"]').click()
          assert.equal(await page.locator('#arrival').count(),0)
       }
     }
     assert.deepEqual(errors,[])
     console.log('Opening check passed',mode,width)
   }finally{release();await page.close()}
 }
}finally{await browser.close()}
