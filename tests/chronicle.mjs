import assert from 'node:assert/strict'
import {chronicle,modelTimeline,zaohai,labURL} from '../src/hosted-labs.js'

// Follow the real target=_blank link, including the sandbox's popup permissions.
// Use a context listener because noopener does not expose an opener in every engine.
async function open(page,anchor,verify){
 const [popup]=await Promise.all([page.context().waitForEvent('page'),anchor.click()])
 try{
   await popup.locator('html:not(.embedded) .backBlog').waitFor()
   assert.equal(await popup.locator('.backBlog').evaluate(a=>a.href),new URL('index.html#home',page.url()).href)
   await verify(popup)
 }finally{await popup.close()}
}

const scenarios={
 theater:{step:['#next'],marker:'#words h1'},
 metro:{step:['[data-board=create]','#nextStation'],marker:'.stamp h2'},
 terminal:{step:['[data-epoch="4"]','[data-sample="3"]'],marker:'.signal'}
}

export async function checkView(page,view){
 const iframe=page.locator('#lab-stage iframe')
 await iframe.waitFor()
 assert.equal(await iframe.getAttribute('src'),labURL(view))
 const frame=iframe.contentFrame()
 const sandbox='allow-scripts allow-popups allow-popups-to-escape-sandbox'
 if(view.file===zaohai){
   assert.equal(await iframe.getAttribute('sandbox'),sandbox+' allow-downloads')
   const full=frame.locator('html.embedded #openFull')
   await full.waitFor({timeout:30000})
   const bounds=await iframe.boundingBox()
   assert.ok(await frame.locator('#cosmos').evaluate((el,box)=>
     el.width>1&&el.height>1&&Math.abs(el.clientWidth-box.width)<2&&Math.abs(el.clientHeight-box.height)<2,bounds))
   // Input must stay local even though form submission is disabled.
   await frame.locator('#openName').click()
   await frame.locator('#word').fill('海')
   await frame.locator('#raise').click()
   await frame.locator('#gift').waitFor()
   await open(page,full,async popup=>{
     assert.equal(popup.url(),new URL(zaohai,page.url()).href)
     assert.equal(await popup.locator('#state').textContent(),'null')
   })
   return
 }
 assert.equal(await iframe.getAttribute('sandbox'),sandbox)
 if(view.file===modelTimeline){
   await frame.locator('html.embedded [data-at="opus-47"].selected').waitFor()
   assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1&&innerHeight>1))
   await frame.locator('[data-act="find"]').click()
   await frame.locator('#query').fill('DeepSeek R1')
   await frame.locator('[data-act="pick:r1"]').click()
   await frame.locator('[data-act="span:3"]').click()
   const full=frame.locator('#openFull')
   const hash=await full.getAttribute('href')
   assert.equal(hash,'#timeline/r1?months=3&from=2025-01-01')
   await open(page,full,async popup=>{
     assert.equal(popup.url(),new URL(modelTimeline+hash,page.url()).href)
     await popup.reload()
     await popup.locator('[data-act="span:3"][aria-pressed=true]').waitFor()
     assert.equal(await popup.locator('.cal-note h2').textContent(),'DeepSeek-R1')
     await popup.locator('[data-act="detail"]').click()
     assert.equal(await popup.locator('.evidence').getAttribute('href'),'https://api-docs.deepseek.com/news/news250120/')
   })
   return
 }
 const {step,marker}=scenarios[view.mode]
 await frame.locator('html.embedded[data-mode="'+view.mode+'"] #scene>section.'+view.mode+' '+marker).waitFor()
 assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1&&innerHeight>1),view.mode)
 const launch=frame.locator('#openFull')
 const original=await launch.getAttribute('href')
 for(const selector of step)await frame.locator(selector).click()
 const hash=await launch.getAttribute('href')
 assert.ok(hash.startsWith('#'+view.mode+'/')&&hash!==original,hash)
 const caption=await frame.locator(marker).innerText()
 assert.ok(caption.trim())
 await open(page,launch,async popup=>{
   assert.equal(popup.url(),new URL(chronicle+hash,page.url()).href)
   assert.equal(await popup.locator(marker).innerText(),caption)
   await popup.reload()
   assert.equal(await popup.locator(marker).innerText(),caption)
 })
}

export async function checkExhibition(page,file=chronicle){
 await open(page,page.locator('.app-launch'),async popup=>{
   if(file===zaohai){
     assert.equal(popup.url(),new URL(zaohai,page.url()).href)
     assert.equal(await popup.locator('#state').textContent(),'null')
     await popup.locator('#openName').click()
     await popup.locator('#word').fill('海')
     await popup.locator('#word').press('Enter')
     await popup.locator('#gift').waitFor()
     return
   }
   if(file===modelTimeline){
     await popup.locator('[data-at="opus-47"].selected').waitFor()
     assert.equal(popup.url(),new URL(modelTimeline+'#timeline/opus-47',page.url()).href)
     await popup.locator('[data-act="series"]').click()
     for(const id of ['opus-46','opus-47','opus-48'])await popup.locator('[data-act="pick:'+id+'"]').waitFor()
     await popup.locator('[data-act="pick:opus-48"]').click()
     assert.equal(await popup.locator('.cal-note h2').textContent(),'Claude Opus 4.8')
     return
   }
   // The static header can arrive before the script sets the initial hash.
   await popup.locator('.foyer').waitFor()
   assert.equal(popup.url(),new URL(chronicle+'#foyer',page.url()).href)
   for(const mode of Object.keys(scenarios)){
     await popup.locator('[data-portal="'+mode+'"]').click()
     await popup.locator(scenarios[mode].marker).waitFor()
     await popup.locator('.brand').click()
   }
   await popup.locator('.foyer').waitFor()
 })
}
