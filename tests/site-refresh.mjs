// A tab may be open while Pages replaces all files. Keep real HTTP caching enabled.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const script=(key,items)=>'window.'+key+' = '+JSON.stringify(items)+';'
const note={slug:'old',title:'旧文',html:'<p>旧正文</p>',date:'2025-02-03',type:'post',description:''}
const fresh={...note,slug:'new',type:'both',title:'新软件',articleTitle:'软件手记',html:'<p>原来的地址保持不变。</p>'}
const film={id:'new',title:'新电影',src:'films/intro.mp4',poster:'films/cover.jpg'}
const lab={slug:'same',kind:'html',draft:false,title:'互动',file:'piece-111111111111111111111111.js'}
const update={...lab,file:'piece-222222222222222222222222.js'}
const root=readFileSync('public/index.html')
const cover=readFileSync('media/lab-wind.webp')
const calls=[],errors=[]
let invalid=false,delay=false
const server=createServer((req,res)=>{
 const {pathname,search}=new URL(req.url,'http://localhost')
 const path=pathname.slice('/blade-runner/'.length)
 const refresh=search.startsWith('?refresh=')
 calls.push([path,search])
 let body=path===''?root:null,type=path===''?'text/html':'application/javascript'
 if(path==='scene/site.js')body=readFileSync('public/scene/site.js')
 if(path==='index.html'){
   body=root.toString().replace('writing.js?v=','writing.js?v=damaged-')
   type='text/html'
 }
 if(path==='writing.js')body=refresh?(invalid?'window.WRITING = [null];':script('WRITING',[fresh,note])):script('WRITING',search.includes('damaged')?[null,note]:[note])
 if(path==='films.js')body=script('FILMS',refresh?[film]:[])
 if(path==='lab/catalog.js')body=script('Experiments',[refresh?update:lab])
 if(path==='lab/'+update.file)body='window.LabSources.set("'+update.file+'","<h1>新版实验</h1>");'
 if(path==='films/cover.jpg'){body=cover;type='image/webp'}
 if(body===null){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'max-age=600'})
 if(delay&&refresh)setTimeout(()=>res.end(body),450)
 else res.end(body)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const host='http://127.0.0.1:'+server.address().port+'/blade-runner/'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl']})
try{
 const p=await browser.newPage({reducedMotion:'reduce'})
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(e.message))
 const view=(selector)=>p.locator(selector).first().waitFor()
 const visit=async hash=>{await p.goto(host+'#'+hash);await p.waitForLoadState('networkidle')}
 const cold=async hash=>{await p.goto('about:blank');await visit(hash)}
 await cold('journal')
 assert.equal(await p.locator('.rows .entry').count(),2,'an already cached article list should refresh')
 for(const file of ['writing.js','films.js','lab/catalog.js']){
   assert.match(calls.find(([name])=>name===file)[1],/^\?v=[a-f0-9]{16}$/)
 }
 await p.locator('.entry[href="#post/old"]').click()
 await view('article.prose')
 assert.ok((await p.locator('article.prose').innerText()).includes('旧正文'))
 await visit('collection')
 await view('#prints a[href="#film/new"]')
 await view('#prints a[href="#work/new"]')
 await cold('post/new')
 await view('article.prose')
 assert.equal(await p.locator('#title').textContent(),'软件手记')
 await p.locator('.cover-plate [href="#work/new"]').click()
 await view('.app-articles a[href="#post/new"]')
 await cold('work/new')
 await view('.app-sheet')
 await cold('film/new')
 await view('#play-movie')
 // A referenced JS chunk may have been retired since the shell was cached.
 await cold('lab/same')
 await p.frameLocator('iframe').getByRole('heading',{name:'新版实验'}).waitFor()
 invalid=true
 await cold('journal')
 await view('.entry[href="#post/old"]')
 assert.equal(await p.locator('.rows .entry').count(),1)
 await visit('collection')
 await view('#prints [href="#film/new"]')
 // On a cold load even a damaged initial record should leave its valid siblings available.
 await p.goto(host+'index.html#journal')
 await p.waitForLoadState('networkidle')
 assert.ok(calls.some(([file,query])=>file==='writing.js'&&query.includes('damaged')))
 assert.deepEqual(await p.locator('.entry').evaluateAll(items=>items.map(a=>a.hash)),['#post/old'])
 await p.locator('.entry[href="#post/old"]').click()
 await view('article.prose')
 await visit('lab/catalog')
 await view('#directory-list [href="#lab/same"]')
 invalid=false;delay=true
 await p.goto('about:blank')
 await p.goto(host+'#journal')
 await view('.entry[href="#post/old"]')
 await p.locator('nav [href="#about"]').click()
 await p.waitForLoadState('networkidle')
 assert.equal(await p.locator('body').getAttribute('data-page'),'about','late responses must not move the reader')
 await p.goto('about:blank')
 await p.goto(host+'#collection')
 await p.locator('[data-type="2"]').click()
 await p.locator('#prints [href="#film/new"]').waitFor({state:'attached'})
 await p.waitForLoadState('networkidle')
 assert.equal(await p.locator('[data-type="2"]').getAttribute('aria-pressed'),'true','updating should keep the user’s filter')
 assert.equal(await p.locator('#prints [href="#film/new"]').isVisible(),false)
 assert.deepEqual(errors,[])
 console.log('Passed refreshed directories, cached deep links, stale experiment recovery and bad-response isolation')
}finally{await browser.close();server.close()}
