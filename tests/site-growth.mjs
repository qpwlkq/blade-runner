// Use the actual authoring APIs in a disposable copy. The production checkout and
// the user's drafts must never be edited or published by these tests.
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {pathToFileURL} from 'node:url'
import {renderBrowser} from './render-browser.mjs'
import {publicFeeds} from '../scripts/directory.mjs'
import {buildCatalog} from '../src/catalog.js'

const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'site-growth-')))
const file=name=>path.join(root,name)
const url=name=>pathToFileURL(file(name)).href
const run=script=>execFileSync(process.execPath,[script],{cwd:root,stdio:'pipe'})
function rejects(script,reason){
 const result=spawnSync(process.execPath,[script],{cwd:root,encoding:'utf8'})
 assert.notEqual(result.status,0,reason)
 assert.match(result.stderr,reason)
}
const before=buildCatalog(publicFeeds())
const id=path.basename(root).toLowerCase()
const later='2099-08-22'
const mark='试写中不要发布'+id.slice(-6)
const wide='INTERSTELLAR'.repeat(8)
const bodyText='正文一，参见[延伸阅读](#journal)和注释。\n\n## 实验记录\n\n'+('正文二\n\n'.repeat(14))+
 '### **测试**与校对\n\n    ## 代码里的标题\n\n## 实验记录\n\n'+'结语\n\n'.repeat(15)
const next={type:'both',title:wide,articleTitle:'关于 '+wide+' 的手记',date:later,body:bodyText,category:'NOTE'.repeat(9)}
try{
 for(const name of ['build.mjs','build-lab.mjs','package.json','library.mjs','experiments.mjs','src','lab','media',
   'scripts/directory.mjs','tests/release.mjs','content','experiments','public/films.js','public/films','public/apps']){
   if(fs.existsSync(name))fs.cpSync(name,file(name),{recursive:true})
 }
 fs.symlinkSync(fs.realpathSync('node_modules'),file('node_modules'),'dir')
 const {saveEntry}=await import(url('library.mjs'))
 const {saveExperiment}=await import(url('experiments.mjs'))
 const {publicFeeds:feeds}=await import(url('scripts/directory.mjs'))
 saveEntry(next,id)
 saveEntry({...next,draft:true,title:mark},id+'-draft')
 for(let i=0;i<12;i++){
   saveEntry({type:'post',related:id,title:'新增文章 '+i,date:later,body:'正文',category:'分类 '+i},id+'-'+i)
 }
 const lab={kind:'html',title:'另一个同名目录',draft:false,html:`<body>
   <p id="loaded">这是单独的网页实验</p><canvas width="160" height="90"></canvas>
   <script>
    const gl=document.querySelector('canvas').getContext('webgl2')
    if(gl){
      gl.clearColor(1,0.5,0,1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const color=new Uint8Array(4)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,color)
      document.body.dataset.pixel=color.join(',')
    }
   </script></body>`}
 saveExperiment(lab,id)
 saveExperiment({...lab,title:mark,draft:true},id+'-draft')
 saveExperiment({kind:'link',title:'独立实验',url:'https://example.org/',draft:false},id+'-link')
 const movie={id,title:'同目录名的影片',poster:'films/'+id+'.webp',src:'films/'+id+'.mp4'}
 const films=publicFeeds().films
 const setFilms=items=>fs.writeFileSync(file('public/films.js'),'window.FILMS = '+JSON.stringify(items)+';\n')
 setFilms([movie,...films])
 fs.mkdirSync(file('public/films'),{recursive:true})
 fs.copyFileSync(file('media/lab-wind.webp'),file('public/'+movie.poster))
 fs.writeFileSync(file('public/'+movie.src),'placeholder for resource validation only')
 run('build.mjs')
 run('tests/release.mjs')
 const after=buildCatalog(feeds())
 for(const [link,old] of before.routes)assert.equal(after.routes.get(link)?.title,old.title,'原地址失效 '+link)
 for(const prefix of ['post','film','work','lab'])assert.ok(after.routes.has(prefix+'/'+id))
 assert.equal(after.routes.get('work/'+id).articles.length,13)
 const directory=fs.readFileSync(file('public/directory.html'),'utf8')
 assert.ok(!directory.includes(mark))
 assert.equal(after.posts.length,before.posts.length+13)
 assert.equal(after.works.length,before.works.length+2)
 assert.equal(after.experiments.length,before.experiments.length+2)
 // Git clones reset mtimes. Identical content must produce the same order on Pages.
 for(const [i,entry] of feeds().writing.entries())fs.utimesSync(file('content/'+entry.slug+'/index.md'),i+1,i+1)
 run('build.mjs')
 assert.ok(directory===fs.readFileSync(file('public/directory.html'),'utf8'),'同日稿件顺序随文件时间变化')
 const browser=await renderBrowser()
 try{
  for(const width of [320,1360]){
   const page=await browser.newPage({viewport:{width,height:width===320?568:810},isMobile:width===320,reducedMotion:'reduce'})
   page.setDefaultTimeout(7000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const q=s=>page.locator(s)
   const go=async hash=>page.goto(url('public/index.html')+'#'+hash)
   const fit=async label=>{
     const extra=await q('#page').evaluate(el=>el.scrollWidth-el.clientWidth)
     assert.ok(extra<=1,label+' overflow '+extra+'px at '+width)
   }
   for(const [hash,selector,group,prev] of [
     ['journal','.rows .entry',after.posts,before.posts],['collection','#prints a',after.works,before.works],
     ['lab','.lab-links a',after.experiments,before.experiments],['lab/catalog','#directory-list a',after.experiments,before.experiments]]){
     await go(hash)
     await q(selector).first().waitFor()
     assert.deepEqual(await q(selector).evaluateAll(nodes=>nodes.map(a=>a.hash)),group.map(e=>'#'+e.id))
     await fit(hash)
     if(!prev.length)continue
     const old=prev.at(-1)
     await q(selector+'[href="#'+old.id+'"]').click()
     await q(hash==='journal'?'article.prose':hash==='collection'?'.art-canvas':'.lab-now').waitFor()
     assert.equal(await q('#title').textContent(),old.title)
   }
   await go('lab/'+id)
   await page.frameLocator('iframe').locator('#loaded').waitFor()
   assert.match(await page.frameLocator('iframe').locator('body').getAttribute('data-pixel')||'',/^255,12[78],0,255$/,'发布检查中的新实验需要能绘制 WebGL 画面')
   await go('work/'+id)
   await q('.app-sheet').waitFor()
   await fit('软件')
   await q('.app-read').click()
   await q('article.prose').waitFor()
   assert.equal(await q('#title').textContent(),next.articleTitle)
   await fit('文章')
   const opening=q('article.prose p').first()
   await opening.selectText()
   assert.equal(await page.evaluate(()=>String(getSelection())),'正文一，参见延伸阅读和注释。','选中整段时应包含链接文字')
   await page.evaluate(()=>getSelection().removeAllRanges())
   const entryURL=page.url()
   assert.equal(await q('#outline-toggle').isVisible(),true)
   await q('#outline-toggle').click()
   assert.deepEqual(await q('#outline button').allTextContents(),['实验记录','测试与校对','实验记录'])
   await page.keyboard.press('Escape')
   assert.equal(await q('#outline').isVisible(),false)
   assert.equal(page.url(),entryURL)
   await q('#outline-toggle').click()
   await q('#outline button').last().click()
   const target=await q('article h2').last().boundingBox()
   const bar=await q('.paper-nav').boundingBox()
   assert.ok(target.y>=bar.y+bar.height-1&&target.y<page.viewportSize().height,'标题应位于工具栏下方')
   assert.equal(page.url(),entryURL)
   assert.equal(await q('#outline').isVisible(),false)
   await q('.cover-plate a').click()
   await q('.app-articles').waitFor()
   assert.equal(await q('.app-articles a').count(),13)
   assert.deepEqual(errors,[])
   console.log('New content preserves old routes, drafts stay private, last items remain reachable',width)
   await page.close()
  }
 }finally{await browser.close()}
 // An orphan file, stale directory, missing resource or duplicate must fail before deploy.
 const piece=file('public/lab/'+after.routes.get('lab/'+id).file)
 const body=fs.readFileSync(piece)
 fs.writeFileSync(piece,'window.LabSources.clear()')
 rejects('tests/release.mjs',/发布文件与源内容不符/)
 fs.writeFileSync(piece,body)
 fs.writeFileSync(file('public/directory.html'),'旧目录')
 rejects('tests/release.mjs',/directory.html/)
 fs.writeFileSync(file('public/directory.html'),directory)
 fs.unlinkSync(file('public/'+movie.poster))
 rejects('tests/release.mjs',/站内资源缺失/)
 setFilms([movie,movie,...films])
 rejects('build.mjs',/目录名重复/)
 console.log('Release checks rejected a corrupt experiment, stale directory, missing poster and duplicate ID')
}finally{fs.rmSync(root,{recursive:true,force:true})}
