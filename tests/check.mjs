import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const url=process.env.SITE_URL||new URL('../public/index.html',import.meta.url).href
const errors=[]
async function test(width,height,low=false,flat=false,brief=false){
 const page=await b.newPage({viewport:{width,height},timezoneId:'Asia/Shanghai',isMobile:width<900,hasTouch:width<900,reducedMotion:low?'reduce':'no-preference'})
 page.setDefaultTimeout(4500)
 page.on('pageerror',e=>errors.push([width,'exception',e.message.slice(0,200)]))
 page.on('console',e=>{if(!flat&&(e.type()==='error'||e.text().includes('GL_INVALID')))errors.push([width,e.text().slice(0,200)])})
 page.on('request',r=>{if(!r.url().startsWith(new URL("./",url).href)&&!r.url().startsWith('data:'))errors.push([width,'external request',r.url().slice(0,70)])})
 if(flat)await page.addInitScript(()=>{const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:native.call(this,type,...args)}})
 const click=s=>page.locator(s).click()
 const inView=async key=>{
   await page.waitForSelector('body[data-page='+key+']')
   if(flat){
     await page.waitForFunction(()=>document.querySelector('#scene img')?.naturalWidth>0)
     return
   }
   const size=await page.evaluate(()=>{
     const a=document.querySelector('#page').getBoundingClientRect(),f=document.querySelector('footer').getBoundingClientRect()
     const c=document.querySelector('.nt-room canvas')
     return {overlap:a.bottom-f.top,right:a.right-innerWidth,same:window.frame0===c,contexts:document.querySelectorAll('canvas').length}
   })
   assert.ok(size.same&&size.contexts===2,key+' unexpected canvas state '+JSON.stringify(size))
   if(['home','roof','cat'].includes(key))assert.ok(size.overlap<=8&&size.right<=1,key+' UI collision '+JSON.stringify(size))
 }
 const move=async key=>{await click('header nav [href="#'+key+'"]');await inView(key)}
 const mark=idx=>click('.radio-row [data-id="'+idx+'"]')
 const txt=s=>page.locator(s).textContent()
 const pause=()=>click('#motion')
 const checkClock=async()=>{
   await inView('home')
   assert.equal(await page.locator('#time,#sync,#fast,.climate,.clock,.radio-row').count(),0)
   assert.match(await txt('#line'),/^夜深了/)
 }
 try{
   await page.clock.setFixedTime(new Date('2026-12-14T22:02:00+08:00'))
   await page.goto(url)
   await page.evaluate(()=>window.frame0=document.querySelector('.nt-room canvas'))
   await inView('home')
   assert.equal(await page.locator('body.flat').count(),flat?1:0)
   if(flat){
     assert.equal(await page.locator('#tour').isVisible(),false)
     if(process.env.SHOTS)await page.screenshot({path:'tests/flat'+width+'.jpg',quality:95})
     const src=new Set()
     for(const key of ['home','cat','roof','works','lab','journal','about']){
       await page.evaluate(k=>location.hash=k,key);await inView(key)
       src.add(await page.locator('#scene img').getAttribute('src'))
     }
     assert.equal(src.size,7)
     return
   }
   if(low)assert.equal(await page.locator('#motion').getAttribute('aria-label'),'播放动画')
   if(brief){
     await click('.moves [href="#cat"]');await inView('cat')
     await click('#next');await inView('roof');return
   }
   if(!low){
    const before=await page.inputValue('.bearing input')
    await page.waitForTimeout(650)
    assert.notEqual(before,await page.inputValue('.bearing input'))
   }
   await click('#sound')
   await page.waitForSelector('#sound[aria-pressed=true]')
   await click('#sound')
   await checkClock()
   await click('.moon-door');await inView('roof')
   await mark(2);assert.match(await txt('#line'),/银杏/)
   await page.waitForTimeout(200)
   await click('.home-link')
   await checkClock()
   await click('.moves [href="#cat"]');await inView('cat')
   await click('#tease')
   for(const tag of ['about','works','lab','journal']){
     await click('#jump')
     assert.equal(await page.locator('#room-link').getAttribute('href'),'#'+tag)
   }
   await click('#room-link');await inView('journal')
   await page.locator('.entry').first().click()
   await click('#font')
   await page.waitForSelector('article.large')
   await move('home');await checkClock()
   await move('works')
   await click('[href="#collection"]');await click('[href="#print"]');await click('#reveal');await page.waitForSelector('.negative')
   await move('works');await click('#next');await inView('home')
   await move('lab')
   assert.equal(await page.locator('#title').textContent(),'实验室')
   await click('#next');await inView('home')
   await move('lab')
   assert.equal(await page.locator('#show-directory').getAttribute('href'),'#lab/catalog')
   await move('about');await move('home');await checkClock()
   await pause()
   await page.waitForTimeout(170)
   for(const [i,key] of ['journal','about','works','lab'].entries()){
     const pin=page.locator('.nt-room:not(.nt-moving) .nt-pin').nth(i)
     await pin.waitFor({state:'visible'})
     if(width<900)await pin.tap({position:{x:16,y:13}})
     else await pin.click({position:{x:22,y:17}})
     await inView(key)
     assert.equal((await txt('#next')).trim(),'回首页')
     await click('#next');await inView('home')
   }
   await checkClock()
   await click('#tour')
   await page.waitForSelector('#tour.running')
   await page.waitForTimeout(500)
   await pause();await page.waitForTimeout(200)
   const progress=()=>page.locator('#tour').getAttribute('style')
   const still=await progress()
   await page.waitForTimeout(350)
   assert.equal(still,await progress())
   await pause()
   await click('#tour')
   await checkClock()
   await click('#tour');await page.waitForTimeout(220)
   await click('.moves [href="#cat"]')
   await inView('cat')
   assert.equal(await page.locator('#tour.running').count(),0)
   await move('home')
   await checkClock()
   await click('.moves [href="#roof"]');await inView('roof')
   assert.match(await txt('#line'),/银杏/)
   await page.setViewportSize({width:390,height:844})
   await page.waitForTimeout(350)
   await page.setViewportSize({width:1360,height:810})
   await page.waitForTimeout(310)
   await page.keyboard.press('Escape')
   await checkClock()
 }finally{await page.close()}
}
try{
 for(const group of [[[1360,810],[390,844,true]],[[390,844,false,true],[1360,810,false,true],[320,568,true,false,true]],[[844,390,true,false,true],[375,667,true,false,true],[768,1024,true,false,true]]]){
   await Promise.all(group.map(async args=>{
     try{await test(...args);console.log('OK',...args)}
     catch(e){errors.push([args,e.stack?.slice(0,600)])}
   }))
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
