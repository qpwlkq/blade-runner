// Run after npm run build. Keep Chrome's real HTTP cache enabled, as on Pages.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {chromium} from 'playwright-core'

const previous=[{slug:'existing',kind:'link',title:'旧实验',draft:false,url:'https://example.org/'}]
const file='piece-123456789abcdef012345678.js'
const published=[
 {slug:'stardust',kind:'html',title:'潮汐星环',draft:false,file},
 {slug:'last-light',kind:'story',title:'最后一盏灯',draft:false,years:[2060,2080],
  rounds:[{question:'你要点亮哪里？',options:['桥','天线']}],
  endings:[{title:'桥上的人',text:'桥亮了。'},{title:'回信',text:'收到信号。'}]},
 ...previous
]
const assets=new Map(['index.html','lab/index.html','scene/site.js','writing.js','films.js'].map(name=>
 [name,readFileSync(new URL('../public/'+name,import.meta.url))]))
assets.set('lab/'+file,'window.LabSources.set("'+file+'","<h1>潮汐星环</h1>")')
const requests=[],errors=[]
let entries
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 const name=url.pathname.replace(/^\/blade-runner\//,'')||'index.html'
 let content=assets.get(name)
 if(name==='lab/catalog.js'){
   requests.push(url.search)
   content='window.Experiments = '+JSON.stringify(entries)+';'
   entries=published
 }
 if(!content){res.writeHead(404);res.end();return}
 const type=name.endsWith('.html')?'text/html':'application/javascript'
 res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'max-age=600'})
 res.end(content)
})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base='http://127.0.0.1:'+server.address().port+'/blade-runner/'
async function check(path,verify){
 const p=await browser.newPage({reducedMotion:'reduce'})
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(e.message))
 entries=previous
 requests.length=0
 try{
   await p.goto(base+path)
   await verify(p)
   await p.waitForLoadState('networkidle')
   assert.equal(requests.length,2,JSON.stringify({path,requests}))
   assert.match(requests[0],/^\?v=[a-f0-9]+$/i)
   assert.match(requests[1],/^\?refresh=\d+$/)
   console.log('OK',path)
 }finally{await p.close()}
}
try{
 await check('#lab/stardust',p=>p.frameLocator('#lab-stage iframe').getByText('潮汐星环').waitFor())
 for(const path of ['#lab/last-light','lab/index.html#last-light']){
   await check(path,async p=>{
     await p.locator('.future-title',{hasText:'最后一盏灯'}).waitFor()
     await p.locator('[data-answer="0"]').click()
     assert.equal(await p.locator('.future-title').textContent(),'桥上的人')
   })
 }
 await check('#works',async p=>{
   assert.deepEqual(await p.evaluate(()=>window.Experiments),previous)
   await p.locator('nav [href="#lab"]').click()
   for(const slug of ['last-light','stardust'])await p.locator('.lab-links a[href="#lab/'+slug+'"]').waitFor()
 })
 await check('#lab/removed',async p=>{
   await p.waitForLoadState('networkidle')
   assert.equal(new URL(p.url()).hash,'#lab/removed')
   assert.equal(await p.evaluate(()=>performance.getEntriesByType('navigation')[0].type),'navigate')
 })
 assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
