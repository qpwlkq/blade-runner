import assert from 'node:assert/strict'
import {chronicle,labURL} from '../src/hosted-labs.js'

// Follow the real target=_blank link, including the sandbox's popup permissions.
// Use a context listener because noopener does not expose an opener in every engine.
async function open(page,anchor,verify){
 const [popup]=await Promise.all([page.context().waitForEvent('page'),anchor.click()])
 try{
   await popup.locator('html:not(.embedded) #scene>*').first().waitFor()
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
 assert.equal(await iframe.getAttribute('sandbox'),'allow-scripts allow-popups allow-popups-to-escape-sandbox')
 const frame=iframe.contentFrame()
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

export async function checkExhibition(page){
 await open(page,page.locator('.app-launch'),async popup=>{
   assert.equal(popup.url(),new URL(chronicle+'#foyer',page.url()).href)
   for(const mode of Object.keys(scenarios)){
     await popup.locator('[data-portal="'+mode+'"]').click()
     await popup.locator(scenarios[mode].marker).waitFor()
     await popup.locator('.brand').click()
   }
   await popup.locator('.foyer').waitFor()
 })
}
