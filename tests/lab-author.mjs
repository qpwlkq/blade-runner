import {chromium} from 'playwright-core'
import {once} from 'node:events'
import {spawn,execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const temp=fs.mkdtempSync('tests/lab-author-')
let proc,b
try{
 for(const f of ['experiments','experiments.mjs','manage.mjs','publish.js','publish.css','library.mjs','experiment.html','new.mjs','public/lab','public/index.html','public/films.js','package.json'])fs.cpSync(f,temp+'/'+f,{recursive:true})
 const service=await import('../'+temp+'/experiments.mjs')
 execFileSync(process.execPath,['new.mjs','experiment','测试草稿','cli-sample'],{cwd:temp})
 const test=service.experiments().find(e=>e.slug==='cli-sample')
 assert.equal(test.draft,true)
 assert.throws(()=>service.saveExperiment({...test,draft:false}),/问题/)
 assert.throws(()=>service.saveExperiment({...test,revision:'old'}),/别处/)
 assert.throws(()=>service.saveExperiment({...test,years:[2050,2030]}),/年份/)
 assert.throws(()=>service.saveExperiment({kind:'link',url:'javascript:alert(1)',title:'坏链接',draft:false}),/HTTPS/)
 const catalog=()=>fs.readFileSync(temp+'/public/lab/catalog.js','utf8')
 assert.ok(!catalog().includes('测试草稿'))
 const initialPieces=fs.readdirSync(temp+'/public/lab/').filter(x=>x.startsWith('piece-')).length
 proc=spawn(process.execPath,['manage.mjs'],{cwd:temp,env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']})
 const [txt]=await once(proc.stdout,'data'),base=String(txt).match(/http:\/\/127\.0\.0\.1:\d+/)[0]
 assert.equal((await fetch(base+'/api/experiments',{method:'POST',body:'{}'})).status,403)
 assert.equal((await fetch(base+'/site/experiments/tomorrow/index.json')).status,404)
 b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 const errors=[]
 const p=await b.newPage({viewport:{width:1360,height:810},reducedMotion:'reduce'})
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4600)
 const q=s=>p.locator(s),click=s=>q(s).click(),fill=(s,v)=>q(s).fill(v)
 const editor=async kind=>{
   await p.goto(base+'/experiments?new='+kind)
   await p.waitForFunction(()=>!window.authoring.busy())
 }
 const save=async()=>{
  const [r]=await Promise.all([p.waitForResponse(x=>x.request().method()==='POST'),click('#save')])
  const data=await r.json()
  assert.equal(r.status(),200,data.error)
  await q('#preview').waitFor()
  return data.entry
 }
 await editor('story')
 await fill('#title','半夜的纸飞机')
 await fill('#description','<测试>')
 await fill('#question','城市停电了，要去哪？')
 await fill('#option-a','去天台')
 await fill('#option-b','去公园')
 await click('#next')
 await fill('#ending','楼顶的猫')
 await fill('#ending-text','你看到一只猫。')
 await click('[data-route="1"]')
 await fill('#ending','路口的灯')
 await fill('#ending-text','灯亮了。')
 const story=await save()
 assert.ok(story.draft&&!catalog().includes(story.title))
 const [page]=await Promise.all([p.waitForEvent('popup'),click('#preview')])
 page.setDefaultTimeout(4200)
 await page.locator('[data-answer="1"]').click()
 assert.equal(await page.locator('h1').innerText(),'路口的灯')
 await page.locator('[data-when="0"]').click()
 await page.locator('[data-answer="0"]').click()
 assert.equal(await page.locator('h1').textContent(),'楼顶的猫')
 await page.close()
 await q('#draft').uncheck()
 await save()
 assert.ok(catalog().includes('半夜的纸飞机'))
 await editor('link');await fill('#title','实验链接')
 await fill('#url','https://example.com/lab')
 await q('#draft').uncheck()
 const link=await save()
 assert.equal(link.url,'https://example.com/lab')
 await editor('html')
 await q('#html-file').setInputFiles({name:'独立网页.html',mimeType:'text/html',
  buffer:Buffer.from('<!doctype html><canvas></canvas><script>document.querySelector("canvas").dataset.ready="yes"</script>')})
 await p.waitForFunction(()=>document.getElementById('title').value==='独立网页')
 await q('#draft').uncheck()
 const imported=await save()
 const folder=temp+'/public/lab/'
 const publicFiles=()=>fs.readdirSync(folder).filter(x=>x.startsWith('piece-')).length
 assert.equal(publicFiles(),initialPieces+1)
 const staticURL=new URL('../'+folder+'index.html',import.meta.url).href
 await p.goto(staticURL+'#'+imported.slug)
 await p.frameLocator('iframe').locator('canvas[data-ready=yes]').waitFor()
 assert.equal(await q('iframe').getAttribute('sandbox'),'allow-scripts')
 await click('#show-directory')
 await click('#directory-list a[href="#'+link.slug+'"]')
 assert.equal(await q('.lab-description a').getAttribute('href'),link.url)
 await click('#show-directory')
 await click('#directory-list a[href="#'+story.slug+'"]')
 await q('[data-answer="0"]').waitFor()
 assert.equal(await q('.future-title').innerText(),'半夜的纸飞机')
 service.saveExperiment({...imported,draft:true})
 assert.equal(publicFiles(),initialPieces)
 assert.ok(!catalog().includes(imported.title))
 assert.deepEqual(errors,[])
 console.log('Passed CLI, story editor, both branches, preview isolation, save, public files, HTML sandbox, links and draft cleanup')
} finally{await b?.close();proc?.kill();fs.rmSync(temp,{recursive:true,force:true})}
