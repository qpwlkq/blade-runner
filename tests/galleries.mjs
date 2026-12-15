import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const base=process.env.SITE_URL||new URL('../public/index.html',import.meta.url).href
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
async function check(width,height){
  const touch=width<900
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>errors.push(e.message))
  const q=sel=>p.locator(sel)
  const click=sel=>touch?q(sel).tap():q(sel).click()
  const shot=async id=>{
    if(process.env.SHOTS)await p.screenshot({path:'tests/grid-'+id+width+'.jpg',quality:92,scale:'css'})
  }
  async function compare(kind,back){
    await q('.collection-grid a').first().waitFor()
    assert.equal(await q('.contact-copy .back').getAttribute('href'),'#'+back)
    assert.equal(await q('nav a[aria-current]').getAttribute('href'),'#'+back)
    assert.equal(await q('#title').textContent(),'全部'+kind)
    await q('.collection-grid img').evaluateAll(imgs=>Promise.all(imgs.map(i=>{i.loading='eager';return i.decode()})))
    const bounds=await p.evaluate(()=>{
      const el=s=>document.querySelector(s)
      const page=el('#page')
      const rect=s=>{
        const {x,y,width,height}=el(s).getBoundingClientRect()
        return [x,y,width,height].map(Math.round)
      }
      return {
        header:rect('.contact-top'),image:rect('.collection-grid .negative-space'),
        columns:getComputedStyle(el('.collection-grid')).gridTemplateColumns.split(' ').length,
        overflow:page.scrollWidth-page.clientWidth,
        thumb:getComputedStyle(page).scrollbarWidth
      }
    })
    assert.ok(bounds.overflow<=1)
    assert.equal(bounds.thumb,'none')
    assert.equal(bounds.columns,width<=900?2:3)
    await shot(back)
    const count=await q('.collection-grid a').count()
    for(const filter of await q('.contact-top [data-type]').all()){
      await filter.click()
      assert.ok(await q('.collection-grid a:visible').count()>0)
      const type=await filter.getAttribute('data-type')
      assert.equal(await q('.collection-grid a:visible').count(),type==='0'?count:await q('.collection-grid a[data-kind="'+type+'"]').count())
    }
    await click('[data-type="0"]')
    if(await q('#page').evaluate(e=>e.scrollHeight>e.clientHeight)){
      const canScroll=await q('#page').evaluate(e=>{e.scrollTop=e.scrollHeight;const end=e.scrollTop;e.scrollTop=0;return end>0})
      assert.ok(canScroll)
    }
    return bounds
  }
  async function adjust(selector){
    const input=q(selector)
    assert.equal(await input.evaluate(e=>getComputedStyle(e).opacity),'0')
    await input.scrollIntoViewIfNeeded()
    await input.press('Home')
    await input.press('ArrowRight')
    assert.equal(await input.inputValue(),'1')
    const b=await input.boundingBox()
    const x=b.x+b.width*.24,y=b.y+b.height*.5
    if(touch){
      const c=await p.context().newCDPSession(p)
      const drag=(type,offset)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+offset,y}]})
      await drag('touchStart',0)
      await drag('touchMove',b.width*.22)
      await drag('touchMove',b.width*.36)
      await drag('touchEnd',0)
      await c.detach()
    }else{
      await p.mouse.move(x,y)
      await p.mouse.down()
      await p.mouse.move(x+b.width*.36,y,{steps:4})
      await p.mouse.up()
    }
    const value=+await input.inputValue()
    assert.ok(Math.abs(value-51)<=2,selector+' value '+value+' width '+width)
    await input.press('End')
    assert.equal(await input.inputValue(),'100')
  }
  try{
    await p.goto(base+'#works')
    await click('.reel-nav [href="#collection"]')
    const works=await compare('作品','works')
    await click('.contact-copy .back')
    await q('.filmstrip').waitFor()
    await click('nav a[href="#lab"]')
    await q('.lab-links').waitFor()
    await shot('wind')
    assert.equal(await q('#wind,.flight-chart,#blow,.flight-glider').count(),0)
    await click('#show-directory')
    const lab=await compare('实验','lab')
    assert.deepEqual(lab,works)
    if(base.startsWith('file:'))assert.equal(await q('#directory-list .film-time').count(),0)
    await click('#directory-list [href="#lab/bench"]')
    await q('#bench-range').waitFor()
    await shot('bench')
    await adjust('#bench-range')
    await click('#show-directory')
    await q('#directory-list').waitFor()
    await click('.contact-copy .back')
    await q('.lab-links').waitFor()
    await click('#next')
    await q('body[data-page=home]').waitFor()
    await click('nav a[href="#journal"]')
    await q('.subjects').waitFor()
    await click('.rows a.entry:first-child')
    await q('article').waitFor()
    assert.equal(await p.evaluate(()=>[...document.querySelectorAll('*')].some(e=>e.scrollHeight>e.clientHeight&&getComputedStyle(e).overflowY==='auto'&&getComputedStyle(e).scrollbarWidth!=='none')),false)
    console.log('Passed',width,height,touch?'touch':'mouse',lab)
  }finally{await p.close()}
}
try{
  for(const size of [[1360,810],[390,844],[320,568],[844,390]])await check(...size)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
