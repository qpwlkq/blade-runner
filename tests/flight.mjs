import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const base=new URL(process.env.SITE_URL||'../public/index.html',import.meta.url)
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
const sizes=[[1360,810],[390,844],[320,568],[768,1024],[375,667],[844,390],[1120,640]]
try{
 for(const [width,height] of sizes.slice(0,Number(process.argv[2])||sizes.length)){
   const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:width===1360?'no-preference':'reduce'})
   p.setDefaultTimeout(9000)
   p.on('pageerror',e=>errors.push(e.message))
   const q=s=>p.locator(s)
   await p.goto(base+'#lab')
   await q('.lab-links').waitFor()
   assert.equal(await q('#title').textContent(),'实验室')
   assert.equal(await q('#next').getAttribute('href'),'#home')
   assert.equal(await q('#wind,.flight-glider,.flight-chart,#blow,[role=slider]').count(),0)
   const direct=await q('.lab-links a').evaluateAll(links=>links.map(a=>a.hash))
   const loaded=await p.evaluate(()=>window.Experiments.map(({slug,draft})=>({slug,draft})))
   const published=loaded.filter(item=>!item.draft),drafts=loaded.filter(item=>item.draft)
   assert.deepEqual(direct,[...published,{slug:'bench'},...drafts].map(item=>'#lab/'+item.slug))
   assert.equal(await q('.lab-feature').getAttribute('href'),direct[0])
   assert.equal(await q('.lab-feature .film-time,#study-switch').count(),0)
   assert.equal(await q('.lab-row .film-time').count(),drafts.length)
   if(base.protocol==='file:')assert.equal(drafts.length,0)
   assert.equal(await q('.lab-row').count(),direct.length-1)
   // Chrome can defer an offscreen lazy image indefinitely, even during decode().
   await q('.lab-links img').evaluateAll(images=>Promise.all(images.map(i=>{
     i.loading='eager'
     return i.decode()
   })))
   await q('#page').evaluate(e=>Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished)))
   assert.ok(await q('#page').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&getComputedStyle(e).scrollbarWidth==='none'),width+' room overflows')
   if(direct.length<=4)assert.ok(await q('#page').evaluate(e=>e.scrollHeight<=e.clientHeight+1),width+' first four should fit')
   if(process.env.SHOTS)await p.screenshot({path:'tests/flight'+width+'.jpg',quality:95,scale:'css'})
   await q('#show-directory').click()
   await q('#directory-list').waitFor()
   const slugs=await q('#directory-list a').evaluateAll(links=>links.map(a=>a.hash))
   assert.deepEqual(direct,slugs)
   assert.ok(!slugs.some(hash=>['#lab','#lab/wind','#lab/flight'].includes(hash)))
   await q('#directory-list a').first().click()
   await q('#lab-count').waitFor({state:'attached'})
   const count=String(slugs.length).padStart(2,'0')
   assert.equal(await q('#lab-count').textContent(),'01 / '+count)
   assert.equal(await q('#back-lab').getAttribute('href'),slugs.at(-1))
   await q('#back-lab').click()
   await p.waitForURL(base+slugs.at(-1))
   await q('#next-lab[href="'+slugs[0]+'"]').waitFor()
   assert.equal(await q('#lab-count').textContent(),count+' / '+count)
   await q('#next-lab').click()
   await q('#next-lab[href="'+(slugs[1]||slugs[0])+'"]').waitFor()
   assert.equal(await q('#lab-count').textContent(),'01 / '+count)
   if(width===1360){
     await p.goto(new URL('lab/index.html#wind',base).href)
     await q('.lab-links').waitFor()
     assert.equal(new URL(p.url()).hash,'#lab')
   }
   console.log('Passed lab cover and navigation',width,height)
   await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
