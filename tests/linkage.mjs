import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const url=process.env.SITE_URL||new URL('../public/index.html',import.meta.url).href
const errors=[]
async function check(width,height,flat=false){
 const live=width===1360&&!flat
 const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:live?'no-preference':'reduce'})
 p.setDefaultTimeout(9000)
 p.on('pageerror',e=>errors.push([width,e.message]))
 if(flat)await p.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args)}
 })
 const q=s=>p.locator(s),click=s=>width<900?q(s).tap():q(s).click()
 const shot=async id=>{
   if(!process.env.SHOTS)return
   await p.waitForTimeout(480)
   await p.screenshot({path:'tests/link-'+id+width+'.jpg',quality:94,scale:'css'})
 }
 const room=async id=>{
   await q('body[data-page="'+id+'"]').waitFor()
   assert.equal(await q('nav [aria-current]').getAttribute('href'),'#'+(id==='experiment'?'lab':id))
   assert.equal(await p.evaluate(()=>!!window.frame0&&window.frame0===document.querySelector('.nt-room canvas,.still-frame img')),true)
 }
 try{
   await p.goto(url+'#home')
   await p.evaluate(()=>window.frame0=document.querySelector('.nt-room canvas,.still-frame img'))
   await room('home')
   if(live){
     await click('#sound')
     for(const route of ['works','lab','journal','about']){
       await q('nav [href="#'+route+'"]').hover()
       await q('.nt-highlight .nt-on').waitFor()
       assert.ok((await q('.nt-on').getAttribute('aria-label')).includes(await q('nav [href="#'+route+'"]').textContent()))
     }
     await q('nav [href="#lab"]').hover()
     await p.waitForFunction(()=>getComputedStyle(document.querySelector('.nt-on span')).opacity==='1')
     await shot('spotlight')
     await p.evaluate(()=>{
       const root=document.querySelector('.nt-room')
       new MutationObserver(()=>{if(root.matches('.nt-moving.nt-reading'))window.sawGlide=true}).observe(root,{attributes:true,attributeFilter:['class']})
     })
   }
   await click('nav [href="#lab"]')
   await room('lab')
   if(live){
     await q('.nt-reading:not(.nt-moving)').waitFor()
     assert.equal(await p.evaluate(()=>window.sawGlide),true)
   }
   await shot('room')
   const bounds=await p.evaluate(()=>{
     const box=s=>document.querySelector(s).getBoundingClientRect()
     return [box('.lab-menu').bottom-box('#page').bottom,box('.lab-links a:last-child').right-box('#page').right]
   })
   assert.ok(bounds.every(n=>n<1),JSON.stringify({width,height,bounds}))
   await click('#show-directory')
   await q('#directory-list').waitFor()
   await p.keyboard.press('Escape')
   await q('#directory-list').waitFor({state:'hidden'})
   await room('lab')
   await click('.lab-links a[href="#lab/tomorrow"]')
   await room('experiment')
   await q('.future-title').waitFor()
   await shot('story')
   if(live)assert.equal(await q('#sound').getAttribute('aria-pressed'),'true')
   await click('[data-answer="0"]')
   await click('#show-directory')
   await q('#directory-list').waitFor()
   await click('#directory-list a[href="#lab/bench"]')
   await q('.bench').waitFor()
   await click('.bench-names button:first-child')
   assert.equal(new URL(p.url()).hash,'#lab/bench/orbit')
   await shot('cabinet')
   await p.goBack()
   await q('#directory-list').waitFor()
   assert.equal(new URL(p.url()).hash,'#lab/catalog')
   await p.goForward()
   await q('.bench[data-specimen=orbit]').waitFor()
   await p.keyboard.press('Escape')
   for(const route of ['lab','journal','about','works']){
     if(route!=='lab')await click('nav [href="#'+route+'"]')
     await room(route)
     assert.equal((await q('#next').textContent()).trim(),'回首页')
     assert.equal(await q('#next').getAttribute('href'),'#home')
     await click('#next')
     await room('home')
     assert.ok(await q('#next').isHidden())
   }
   if(live)assert.equal(await q('#sound').getAttribute('aria-pressed'),'true')
   console.log('OK',width,height,flat?'still':live?'motion':'reduced motion')
 }finally{await p.close()}
}
try{
 for(const args of [[1360,810],[390,844],[320,568,true],[844,390,true],[375,667,true]])await check(...args)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
