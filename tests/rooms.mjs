import assert from 'node:assert/strict'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
const url=process.env.SITE_URL||new URL('../public/index.html',import.meta.url).href
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
async function exercise(width,height,flat=false){
  const mobile=width<=900
  const page=await browser.newPage({viewport:{width,height},reducedMotion:mobile?'reduce':'no-preference',isMobile:mobile,hasTouch:mobile})
  page.setDefaultTimeout(6000)
  page.on('pageerror',e=>errors.push([width,e.message]))
  page.on('request',r=>{if(!r.url().startsWith(new URL("./",url).href)&&!r.url().startsWith('data:'))errors.push([width,r.url()])})
  if(flat)await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args)}
    Object.defineProperty(window,'localStorage',{get:()=>{throw new Error('storage unavailable')}})
  })
  const get=selector=>page.locator(selector),click=selector=>mobile?get(selector).tap():get(selector).click()
  const view=async id=>{await get('body[data-page='+id+'] #title').waitFor()}
  const nav=async id=>{await click('nav [href="#'+id+'"]');await view(id)}
  const route=async id=>{await page.evaluate(v=>location.hash=v,id);await view(id)}
  const download=async (selector,w,h)=>{
    const [dl]=await Promise.all([page.waitForEvent('download'),click(selector)])
    const file=fs.readFileSync(await dl.path())
    assert.equal(file.readUInt32BE(16),w);assert.equal(file.readUInt32BE(20),h)
  }
  try{
    await page.goto(url+'#works')
    await view('works')
    assert.equal(await get('.frame').count(),3)
    for(const [j,id] of ['tide','seed'].entries()){
      await click('[href="#collection"]')
      await click('#prints [href="#'+id+'"]');await view(id)
      await get('.art-canvas').press('ArrowLeft')
      await click('#art-reset')
      await download('#art-save',2160,1440)
      await click('.art-note');await view(id+'letter')
      await click('#save-note')
      await get('#save-note[aria-pressed=true]').waitFor()
      await click('.closing .cta');await view(id)
      await click('.art-copy [href="#works"]');await view('works')
      assert.equal(await get('.frame[aria-pressed=true]').getAttribute('title'),id==='tide'?'引力潮汐':'电子种子')
    }
    await get('.frame[aria-pressed=true]').press('Home')
    await click('[href="#collection"]')
    await click('[href="#print"]')
    await click('[data-paint="#b33420"]');await click('#reveal')
    await get('.print.negative').waitFor()
    await click('.related .cta');await view('memory')
    await click('.paper-nav .back');await view('journal')
    await click('[data-subject="书签"]')
    assert.equal(await get('.entry').count(),2)
    await click('[data-subject="微小说"]')
    assert.equal(await get('.entry').count(),2)
    await click(flat?'#random-page':'.lamp button')
    await get('body.essay').waitFor()
    assert.ok(['#tideletter','#moon'].includes(new URL(page.url()).hash))
    await click('#font')
    await click('.continue')
    await get('article.large').waitFor()
    await nav('about')
    await click(flat?'[data-object="2"]':'.desk button:nth-child(3)')
    await click('.question a');await view('postcard')
    await get('#letter').fill('月亮会想念地球吗？')
    assert.ok((await get('#post').getAttribute('aria-label')).includes('想念地球'))
    await download('#download-card',1600,1152)
    await get('#letter').fill('  ')
    assert.equal(await get('#download-card').isDisabled(),true)
    await click('#another')
    await page.keyboard.press('Escape');await view('about')
    await click('[data-object="0"]');await click('.question a');await view('butterfly')
    await click('.closing .cta');await view('lab')
    assert.equal(await get('#title').textContent(),'实验室')
    const featured=await page.evaluate(()=>window.Experiments.find(e=>!e.draft)?.slug||'bench')
    assert.equal(await get('.lab-feature').getAttribute('href'),'#lab/'+featured)
    assert.ok(await get('.lab-row[href="#lab/bench"]').isVisible())
    await nav('journal');await click('[data-subject="全部"]')
    const totalPosts=await page.evaluate(()=>window.WRITING.filter(e=>e.type!=='work').length)
    assert.equal(await get('.entry').count(),totalPosts)
    await page.reload();await view('journal')
    await click('[data-subject="书签"]')
    assert.equal(await get('.entry').count(),flat?0:2)
    if(flat){await click('#all-books');assert.equal(await get('.entry').count(),totalPosts)}
    await route('tideletter')
    await page.locator('#page').evaluate(e=>e.scrollTop=e.scrollHeight)
    await page.waitForTimeout(100)
    assert.ok(await get('#read-line').evaluate(e=>e.hidden||new DOMMatrix(getComputedStyle(e).transform).a>.97))
    await nav('home')
    assert.equal(await get('.flight-glider,.art-canvas,.object-targets,.clock,.climate').count(),0)
    console.log('Completed',width,height,{flat})
  }finally{await page.close()}
}
try{
  await Promise.all([exercise(1360,810),exercise(390,844)])
  await exercise(375,667,true)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
