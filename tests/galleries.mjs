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
    const input=q(selector),row=q('.bench-line'),output=q('.bench-line output')
    async function checkValue(expected,max=100){
      const value=+await input.inputValue()
      assert.equal(await input.getAttribute('max'),String(max))
      if(expected!==undefined)assert.equal(value,expected)
      const fill=await row.evaluate(e=>getComputedStyle(e).getPropertyValue('--progress').trim())
      assert.ok(fill.endsWith('%')&&Math.abs(parseFloat(fill)-100*value/max)<.1,'track '+fill+' at '+value+'/'+max)
      assert.equal(await input.getAttribute('aria-valuetext'),await output.textContent())
      return value
    }
    async function drag(x,y,dx){
      if(touch){
        const c=await p.context().newCDPSession(p)
        const send=(type,offset)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+offset,y}]})
        try{
          await send('touchStart',0)
          await send('touchMove',dx*.6)
          await send('touchMove',dx)
          await send('touchEnd',0)
        }finally{await c.detach()}
      }else{
        await p.mouse.move(x,y)
        await p.mouse.down()
        await p.mouse.move(x+dx,y,{steps:4})
        await p.mouse.up()
      }
    }
    await row.scrollIntoViewIfNeeded()
    await p.mouse.move(0,0)
    await checkValue(50)
    const visible=await input.evaluate(e=>{
      const style=getComputedStyle(e),b=e.getBoundingClientRect()
      return style.opacity==='1'&&style.visibility==='visible'&&style.pointerEvents!=='none'&&style.backgroundImage.includes('linear-gradient')&&
        b.width>0&&b.height>0&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===e
    })
    assert.ok(visible,'range must be visible and interactive without hover at '+width)
    const b=await input.boundingBox()
    await drag(b.x+b.width/2,b.y+b.height/2,b.width*.28)
    const moved=await checkValue()
    assert.ok(moved>=75&&moved<=84,'thumb drag at '+width+' gave '+moved)
    const point={x:b.width*.2,y:b.height*.5}
    if(touch)await input.tap({position:point})
    else await input.click({position:point})
    const jumped=await checkValue()
    assert.ok(jumped>=15&&jumped<=23,'track click at '+width+' gave '+jumped)
    await input.press('Home')
    await input.press('ArrowRight')
    await checkValue(1)
    // The text row still adjusts relative to the current value, independently of the track.
    const label=await q('.bench-line label').boundingBox()
    await drag(label.x+label.width/2,label.y+label.height/2,(await row.boundingBox()).width*.36)
    const relative=await checkValue()
    assert.ok(Math.abs(relative-51)<=2,'row drag at '+width+' gave '+relative)
    await input.press('End')
    await checkValue(100)
    const pendulum='.bench-names button:last-child',jelly='.bench-names button:nth-child(2)'
    await click(pendulum)
    await checkValue(245,490)
    await input.press('Home')
    await checkValue(0,490)
    // PageUp advances 10% in Chrome. Finish with arrow keys at 0.01 per step.
    for(let i=0;i<5;i++)await p.keyboard.press('PageUp')
    for(let i=0;i<15;i++)await p.keyboard.press('ArrowLeft')
    await checkValue(230,490)
    assert.equal(await output.textContent(),'3 ∶ 4.00')
    await click(jelly)
    await checkValue(100)
    await click(pendulum)
    await checkValue(230,490)
    await click('.bench-reset')
    await checkValue(245,490)
    assert.equal(await output.textContent(),'3 ∶ 4.15')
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
