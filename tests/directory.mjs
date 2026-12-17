// The full list must also work if the bundle, 3D, or a feed cannot load.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {buildCatalog} from '../src/catalog.js'
import {directoryHTML,publicFeeds} from '../scripts/directory.mjs'
const all=buildCatalog(publicFeeds())
const base=process.env.SITE_URL||new URL('../public/',import.meta.url).href
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [1360,390,320]){
  const page=await browser.newPage({javaScriptEnabled:false,viewport:{width,height:width===320?568:810},isMobile:width<600})
  page.setDefaultTimeout(process.env.SITE_URL?30000:5000)
  for(const path of ['lab/index.html#catalog','index.html#lab/stardust']){
   await page.goto(new URL(path,base).href)
   await page.getByRole('link',{name:'全站目录'}).click()
   await page.locator('h1').waitFor()
   assert.equal(new URL(page.url()).pathname,new URL('directory.html',base).pathname)
   assert.equal(await page.locator('script').count(),0)
   for(const [section,items] of [['works',all.works],['lab',all.experiments],['journal',all.posts]]){
    const links=page.locator('#'+section+' [data-entry]')
    assert.deepEqual(await links.evaluateAll(rows=>rows.map(a=>[a.getAttribute('href'),a.firstElementChild.textContent])),
      items.map(item=>['./index.html#'+item.id,item.title]))
    if(items.length){
     await links.last().scrollIntoViewIfNeeded()
     assert.ok(await links.last().isVisible())
    }
   }
   assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollbarWidth),'none')
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  if(process.env.SHOTS)await page.screenshot({path:'tests/directory-'+width+'.jpg',fullPage:true,quality:94})
  const entry={title:'<img src=x onerror=alert(1)> & "ABCDE"'.repeat(7),slug:'safe',kind:'link',url:'https://example.org'}
  const data={labs:[entry,{...entry,slug:'another',title:'隐藏实验',draft:true}]}
  const html=directoryHTML(data)
  assert.doesNotMatch(html,/隐藏实验|<img/)
  await page.setContent(html)
  assert.equal(await page.locator('#lab [data-entry] span').first().textContent(),entry.title)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.match(directoryHTML(data,{preview:true}),/草稿.*隐藏实验/)
  console.log('Static directory and both no-script exits passed',width)
  await page.close()
 }
}finally{await browser.close()}
