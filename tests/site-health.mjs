// Check every current route, even after changing the order, adding a new item or
// intentionally unpublishing one. Exercise a repository subpath, as on Pages.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {renderBrowser} from './render-browser.mjs'
import {publicFeeds} from '../scripts/directory.mjs'
import {buildCatalog} from '../src/catalog.js'
import {hostedLab} from '../src/hosted-labs.js'
import {checkView,checkExhibition} from './chronicle.mjs'

const live=process.env.SITE_URL
const site=buildCatalog(publicFeeds())
const base=new URL('./',live||'https://site.test/blade-runner/')
const root=fs.realpathSync('public')
const browser=await renderBrowser()
const errors=[]
async function check(width,height){
 const mobile=width<600
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
 page.setDefaultTimeout(live?30000:7500)
 const q=s=>page.locator(s)
 const show=async s=>q(s).first().waitFor()
 const click=async s=>mobile?q(s).tap():q(s).click()
 const directoryPath=new URL('directory.html',base).href
 page.on('pageerror',e=>errors.push([new URL(page.url()).hash,e.message]))
 page.on('console',msg=>{if(msg.type()==='error'&&msg.text().startsWith('页面载入失败'))errors.push(msg.text())})
 page.on('response',res=>{if(res.status()>=400&&res.url().startsWith(base.href))errors.push([res.status(),new URL(res.url()).pathname])})
 await page.context().route('**/*',route=>{
   const url=route.request().url()
   if(!url.startsWith(base.href))return route.abort()
   if(live)return route.continue()
   const file=path.resolve(root,decodeURIComponent(new URL(url).pathname.slice(base.pathname.length))||'index.html')
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.realpathSync(file)!==file||!fs.statSync(file).isFile())
    return route.fulfill({status:404})
   return route.fulfill({path:file})
 })
 async function entryList(selector,entries,prefix='#',title='span',key='id'){
   const list=q(selector)
   const actual=await list.evaluateAll((links,title)=>links.map(a=>[a.getAttribute('href'),a.querySelector(title)?.textContent]),title)
   assert.deepEqual(actual,entries.map(e=>[prefix+e[key],e.title]),selector)
   if(entries.length){
     await list.last().scrollIntoViewIfNeeded()
     assert.ok(await list.last().isVisible(),selector)
   }
 }
 async function fit(selector){
   const overflow=await q(selector).evaluate(el=>el.scrollWidth-el.clientWidth)
   assert.ok(overflow<=1,selector+' overflows '+overflow+'px at '+width+' on '+page.url())
 }
 async function images(selector){
   const broken=await q(selector+' img').evaluateAll(async imgs=>{
     const broken=[]
     for(const img of imgs){
       if(!img.src.startsWith('data:')&&new URL(img.src).origin!==location.origin)continue
       img.loading='eager'
       try{await img.decode()}catch{broken.push(img.src.startsWith('data:')?'inline image':img.getAttribute('src'))}
     }
     return broken
   })
   assert.deepEqual(broken,[],selector)
 }
 async function title(entry){
   await show('#title')
   assert.equal(await q('#title').textContent(),entry.title,entry.id)
   assert.equal(await q('.site-escape').isVisible(),false,entry.id)
   assert.equal(new URL(page.url()).hash,'#'+entry.id)
 }
 async function gallery(){
   await show('.collection-grid')
   assert.equal(await q('.directory-link:visible').evaluate(a=>a.href),directoryPath)
   await images('.collection-grid')
   await fit('.collection-grid')
 }
 try{
   await page.goto(base.href+'#home')
   await click('#site-directory')
   await page.waitForURL(directoryPath)
   await entryList('[data-entry]',[...site.works,...site.experiments,...site.posts],'./index.html#')
   await click('#lab h2 a')
   await gallery()
   await click('.catalog-trail .back')
   await show('.lab-links')
   const heading=await q('.lab-heading').boundingBox()
   await entryList('.lab-links a',site.experiments,'#','.lab-caption span')
   await fit('#page')
   // The lab heading must stay reachable even when the list grows beyond the room.
   assert.ok(Math.abs((await q('.lab-heading').boundingBox()).y-heading.y)<1)
   assert.ok(await q('.lab-links').evaluate(list=>{
     list.scrollTop=list.scrollHeight
     const row=list.lastElementChild?.getBoundingClientRect()
     return !row||row.bottom<=list.getBoundingClientRect().bottom+1
   }))
   await images('.lab-links')
   await click('#show-directory')
   await gallery()
   await entryList('#directory-list a',site.experiments,'#','.print-name span')
   for(const e of site.experiments){
     await click('#directory-list [href="#'+e.id+'"]')
     await show('.lab-now')
     await title(e)
     const local=hostedLab(e)
     if(local)await checkView(page,local)
     else if(e.kind==='html'){
       const iframe=q('#lab-stage iframe')
       await iframe.waitFor()
       assert.equal(await iframe.getAttribute('sandbox'),'allow-scripts')
       const frame=iframe.contentFrame()
       await frame.locator('meta[http-equiv="Content-Security-Policy"]').waitFor({state:'attached'})
       await frame.locator('body').waitFor({state:'attached'})
       // A blank srcdoc and a collapsed viewport both looked like successful navigation.
       await frame.locator('body').evaluate(async body=>{
         await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
         if(!(innerWidth>1&&innerHeight>1)||(!body.innerText.trim()&&!body.querySelector('*')))throw Error('实验内容为空')
         for(const c of body.querySelectorAll('canvas')){
           if(c.clientWidth>innerWidth*.6&&c.clientHeight>innerHeight*.6&&(c.width<=1||c.height<=1))throw Error('实验画布没有获得可用尺寸')
         }
       })
     }else if(e.kind==='story'){
       await show('.future-title')
       assert.equal(await q('[data-answer]').count(),2)
       for(const round of e.rounds)await click('[data-answer="0"]')
       assert.equal(await q('.future-title').textContent(),e.endings[0].title)
     }else if(e.kind==='bench')await show('#bench-range')
     else assert.equal(await q('.lab-description a').getAttribute('href'),e.url)
     await click('#show-directory')
     await show('#directory-list')
   }
   await click('nav [href="#works"]')
   await click('.reel-nav a')
   await gallery()
   await entryList('#prints a',site.works,'#','.print-name span')
   for(const w of site.works){
     await click('#prints [href="#'+w.id+'"]')
     await show(w.film?'#play-movie':w.app?'.app-sheet':w.id==='print'?'#reveal':'.art-canvas')
     await title(w)
     await images('#page')
     if(w.app)assert.deepEqual(await q('.app-articles a').evaluateAll(list=>list.map(a=>a.hash)),w.app.articles.map(a=>'#'+a.id))
     if(w.app?.exhibition)await checkExhibition(page,w.app.url)
     if(w.film)assert.equal(await q('video').getAttribute('src'),null)
     await page.goBack()
     await show('#prints')
   }
   await click('nav [href="#journal"]')
   await show('[data-page=journal] .directory-link')
   await entryList('.rows .entry',site.posts)
   await fit('#page')
   for(const p of site.posts){
     await click('.entry[href="#'+p.id+'"]')
     await show('article.prose')
     await title(p)
     await images('#page')
     assert.ok(await q('article.prose').evaluate(el=>[...el.children].some(n=>!n.matches('.closing'))),'正文未显示 '+p.id)
     const sections=await q('article.prose').evaluate(el=>[...el.children].filter(h=>/^H[1-6]$/.test(h.tagName)&&h.textContent.trim()).map(h=>h.textContent.trim()))
     assert.equal(await q('#outline-toggle').isVisible(),sections.length>1)
     if(sections.length>1){
       await click('#outline-toggle')
       assert.deepEqual(await q('#outline button').allTextContents(),sections)
       await q('#outline button').last().click()
       assert.equal(new URL(page.url()).hash,'#'+p.id)
     }
     if(p.project)assert.equal(await q('.cover-plate .cta').getAttribute('href'),'#'+p.project)
     await click('.paper-nav .back')
     await show('.rows')
   }
   await page.goto(new URL('lab/index.html#catalog',base).href)
   await gallery()
   await entryList('.lab-collection #directory-list a',site.experiments,'#','.print-name span','slug')
   await fit('body')
   assert.deepEqual(errors,[])
   console.log('All current listings, covers and detail pages passed',width,{works:site.works.length,labs:site.experiments.length,posts:site.posts.length})
 }finally{await page.close()}
}
try{
 await check(1360,810)
 await check(390,844)
}finally{await browser.close()}
