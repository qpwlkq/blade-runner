import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {publicFeeds} from '../scripts/directory.mjs'
import {buildCatalog} from '../src/catalog.js'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const base=process.env.BASE||'http://127.0.0.1:43185/'
const url=process.env.STATIC?new URL('../public/index.html',import.meta.url).href:base+'site/'
const errors=[]
async function run(width,height){
 const p=await b.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:'reduce',deviceScaleFactor:1.5})
 p.on('pageerror',e=>errors.push([width,e.message]))
 p.setDefaultTimeout(5500)
 const shot=async name=>{
  await p.waitForTimeout(340)
  await p.screenshot({path:'tests/'+name+width+'.jpg',quality:94,scale:'css'})
 }
 const click=s=>p.locator(s).click()
 if(!process.env.STATIC){
  await p.goto(base+'?edit=shise')
  await p.locator('#work-preview').waitFor()
  await shot('author')
 }
 await p.goto(url+'#works')
 await p.locator('.filmstrip button').first().waitFor()
 await shot('shelf')
 const selected='.gallery-links a[href="#work/shise"]'
 const works=buildCatalog(publicFeeds()).works
 for(let i=0;i<works.length&&!await p.locator(selected).count();i++)await click('#after-work')
 await click(selected)
 await p.locator('.app-cover img').first().waitFor()
 await shot('product')
 assert.equal(await p.locator('.app-articles a').count(),2)
 const [app]=await Promise.all([p.waitForEvent('popup'),click('.app-launch')])
 await app.locator('#palette button').first().waitFor()
 assert.equal(await app.locator('#palette button').count(),5)
 await app.close()
 await click('.app-read')
 await p.locator('article.prose').waitFor()
 await shot('article')
 assert.ok((await p.locator('article.prose').textContent()).includes('一颗悬在地平线上方的行星'))
 await click('.cover-plate a')
 await click('.app-articles [href="#post/shise-order"]')
 await p.locator('.cover-plate a[href="#work/shise"]').waitFor()
 await click('nav a[href="#journal"]')
 await p.locator('.entry').first().waitFor()
 await shot('journal')
 await click('[data-subject="开发手记"]')
 assert.equal(await p.locator('.entry').count(),2)
 await click('.entry[href="#post/shise"]')
 await click('.cover-plate a')
 await click('.app-nav a[href="#collection"]')
 await click('[data-type="3"]')
 const software=works.filter(w=>w.app&&!w.app.exhibition&&!w.app.game).map(w=>'#'+w.id)
 assert.ok(software.includes('#work/shise'))
 assert.deepEqual(await p.locator('#prints a:visible').evaluateAll(links=>links.map(a=>a.hash)),software)
 const games=works.filter(w=>w.app?.game).map(w=>'#'+w.id)
 if(games.length){
   await click('[data-type="4"]')
   assert.deepEqual(await p.locator('#prints a:visible').evaluateAll(links=>links.map(a=>a.hash)),games)
 }
 await p.close()
 console.log(width,'ok')
}
try{await Promise.all([run(1360,810),run(390,844)]);assert.deepEqual(errors,[])}finally{await b.close()}
