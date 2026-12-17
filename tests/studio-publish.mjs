// Real browser, builder and Git push, with synthetic posts and an offline origin.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'

const src=fileURLToPath(new URL('..',import.meta.url))
const tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'studio-publish-')))
const root=path.join(tmp,'写作 测试'), remote=path.join(tmp,'offline.git')
const env={PATH:process.env.PATH,HOME:tmp,PORT:'0',TMPDIR:tmp,GIT_CONFIG_NOSYSTEM:'1',
 GIT_CONFIG_GLOBAL:os.devNull,GIT_ALLOW_PROTOCOL:'file',GIT_TERMINAL_PROMPT:'0'}
const git=(...args)=>execFileSync('git',args,{cwd:root,env,encoding:'utf8'}).trimEnd()
const remoteGit=(...args)=>git('--git-dir='+remote,...args)
const remoteHead=()=>remoteGit('rev-parse','main')
const files=()=>remoteGit('ls-tree','-r','--name-only','main').split('\n')
function write(file,content){
 const target=path.join(root,file)
 fs.mkdirSync(path.dirname(target),{recursive:true})
 fs.writeFileSync(target,content)
}
function fixture(){
 fs.mkdirSync(root)
 fs.symlinkSync(path.join(src,'node_modules'),path.join(root,'node_modules'),'dir')
 for(const name of ['.gitignore','package.json','manage.mjs','library.mjs','experiments.mjs',
  'build.mjs','build-lab.mjs','tests/release.mjs','studio.html','experiment.html','editor.html',
  'publish.js','publish.css','src','lab','media',
  ...fs.readdirSync(path.join(src,'scripts')).filter(f=>f.endsWith('.mjs')).map(f=>'scripts/'+f)]){
  fs.cpSync(path.join(src,name),path.join(root,name),{recursive:true})
 }
 write('public/films.js','window.FILMS = [];\n')
 write('content/hidden/index.md','---\ntitle: 私人草稿\ndraft: true\n---\n只留在本机。')
 write('experiments/test/index.json',JSON.stringify({kind:'link',title:'未上架',url:'https://example.invalid/',draft:true}))
 git('init','-q','-b','main')
 git('config','user.email','studio@example.invalid')
 git('config','user.name','Offline Studio')
 git('init','-q','--bare','-b','main',remote)
 git('remote','add','origin',remote)
 git('add','.gitignore','public/films.js')
 git('commit','-qm','baseline')
 git('push','-qu','origin','main')
}

let server,browser
try{
 fixture()
 const initial=remoteHead(),baseline=files()
 server=spawn(process.execPath,['manage.mjs'],{cwd:root,env,stdio:['ignore','pipe','inherit']})
 const [data]=await Promise.race([
  once(server.stdout,'data'),
  once(server,'exit').then(()=>{throw Error('Isolated studio exited before startup')})
 ])
 const origin=String(data).match(/http:\/\/127\.0\.0\.1:\d+/)[0]
 browser=await chromium.launch({channel:'chrome'})
 const page=await browser.newPage({viewport:{width:1360,height:810},reducedMotion:'reduce'})
 page.setDefaultTimeout(15000)
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 const endpoint=origin+'/api/publish'
 const el=selector=>page.locator(selector)
 const click=selector=>el(selector).click()
 const close=()=>click('#publish-close')
 async function waitState(state){
  await el('#publish-panel[open][data-state="'+state+'"]').waitFor().catch(async error=>{
   throw Error(error.message+' '+await el('#publish-message').textContent())
  })
 }
 let token
 async function start(selector,action){
  const [response]=await Promise.all([
   page.waitForResponse(r=>r.url()===endpoint&&r.request().postDataJSON()?.action===action),
   click(selector)
  ])
  assert.equal(response.status(),202)
  token=response.request().headers()['x-token']
  assert.ok(token)
 }
 function api(body,headers={}){
  return fetch(endpoint,{method:'POST',headers:{origin,'content-type':'application/json','x-token':token,...headers},
   body:JSON.stringify(body),signal:AbortSignal.timeout(5000)})
 }
 const status=async()=>await (await api({action:'status'})).json()
 async function review(refresh=false){
  await start(refresh?'#publish-refresh':'#publish-site','preview')
  await waitState('ready')
  return status()
 }
 async function confirm(state='unknown'){
  await start('#publish-confirm','publish')
  await waitState(state)
  if(state==='unknown')assert.match(await el('#publish-message').textContent(),/已推送/)
 }
 async function save(){
  await click('#save')
  await el('#post-preview').waitFor()
 }
 await page.goto(origin)
 await el('#new:enabled').waitFor()
 await click('#new')
 await click('[data-type="post"]')
 const title='晚风与 <b>Echo</b>'
 await el('#title').fill(title)
 await el('#body').fill('第一版正文。')
 await el('#draft').uncheck()
 await save()
 const file=await el('#file-id').textContent()
 assert.match(file,/^content\/[\w-]+\/index\.md$/)
 const original=fs.readFileSync(path.join(root,file),'utf8')
 const first=await review()
 assert.deepEqual(first.changes.map(c=>[c.action,c.path]),[['add',file]])
 assert.ok((await el('#publish-changes').textContent()).includes(title))
 assert.doesNotMatch(await el('#publish-changes').textContent(),/私人草稿|未上架/)
 assert.equal(await el('#publish-preview').getAttribute('href'),'/release/')
 assert.equal(await el('#publish-directory').isVisible(),true)
 assert.equal(await el('#publish-directory').getAttribute('href'),'/release/directory.html')
 const localDirectory=await (await fetch(origin+'/site/directory.html')).text()
 const publicDirectory=await (await fetch(origin+'/release/directory.html')).text()
 assert.match(localDirectory,/\[草稿\] 私人草稿/)
 assert.match(localDirectory,/\[草稿\] 未上架/)
 assert.doesNotMatch(publicDirectory,/私人草稿|未上架|\[草稿\]/)
 assert.ok(publicDirectory.includes('href="./index.html#post/'+file.split('/')[1]+'"'))
 assert.equal(await el('#publish-changes a').getAttribute('href'),'/release/#post/'+file.split('/')[1])
 assert.match(await (await fetch(origin+'/site/writing.js')).text(),/私人草稿/)
 const preview=await (await fetch(origin+'/release/writing.js')).text()
 assert.match(preview,/第一版正文/)
 assert.doesNotMatch(preview,/私人草稿/)
 assert.equal(remoteHead(),initial)

 // Reject requests without the local session or with an invalid confirmation.
 const publish={action:'publish',id:first.id}
 assert.equal((await fetch(endpoint)).status,405)
 for(const headers of [{origin:'https://example.invalid'},{origin:''},{'x-token':''}]){
  assert.equal((await api(publish,headers)).status,403)
 }
 assert.equal((await api(publish,{'content-type':'text/plain'})).status,415)
 assert.equal((await api({...publish,id:'expired'})).status,409)
 assert.equal(remoteHead(),initial)
 // Text-only edits to the same file must invalidate the old confirmation.
 write(file,original+'\n来自另一扇窗口。')
 await confirm('failed')
 assert.equal(remoteHead(),initial)
 assert.equal(git('rev-parse','HEAD'),initial)
 write(file,original)
 await start('#publish-build','build')
 await waitState('built')
 assert.ok(await el('#publish-preview').isVisible())
 assert.equal(remoteHead(),initial)
 await review(true)
 await confirm()
 assert.equal(remoteGit('show','main:'+file),original.trimEnd())
 assert.deepEqual(files(),[...baseline,file].sort())
 assert.equal((await api(publish)).status,409)
 const firstPush=remoteHead()
 await close()

 // Model an accepted push with a lost acknowledgement. Only the bare origin
 // knows about the post. Toggling it back to a draft must offer withdrawal.
 git('update-ref','refs/writing-desk/pending',firstPush)
 git('update-ref','refs/heads/main',initial,firstPush)
 git('restore','--staged','--source=HEAD','--',file)
 await el('#draft').check()
 await save()
 const recovered=await review()
 assert.deepEqual(recovered.changes.map(c=>[c.action,c.path]),[['remove',file]])
 assert.equal(git('rev-parse','HEAD'),firstPush)
 assert.equal(remoteHead(),firstPush)
 await close()
 await el('#draft').uncheck()

 // Simulate the remote rejecting an update after a local commit, then retry it.
 await el('#body').fill('修订后的第二版。')
 await click('#publish-site')
 await waitState('unsaved')
 assert.ok(await el('#publish-confirm').isHidden())
 assert.match(fs.readFileSync(path.join(root,file),'utf8'),/draft: true/)
 await start('#publish-save','preview')
 await waitState('ready')
 const update=await status()
 assert.deepEqual(update.changes.map(c=>[c.action,c.path]),[['update',file]])
 assert.equal(remoteHead(),firstPush)
 const hook=path.join(remote,'hooks','pre-receive')
 fs.writeFileSync(hook,'#!/bin/sh\nexit 1\n',{mode:0o755})
 await confirm('failed')
 const pending=git('rev-parse','refs/writing-desk/pending')
 assert.notEqual(pending,firstPush)
 assert.equal(git('rev-parse','HEAD'),firstPush)
 assert.equal(remoteHead(),firstPush)
 fs.unlinkSync(hook)
 assert.equal((await review(true)).retry,true)
 await confirm()
 assert.equal(remoteHead(),pending)
 assert.equal(git('rev-parse','HEAD'),pending)
 assert.match(remoteGit('show','main:'+file),/修订后的第二版/)
 await close()

 await el('#draft').check()
 await save()
 const withdrawal=await review()
 assert.deepEqual(withdrawal.changes.map(c=>[c.action,c.path]),[['remove',file]])
 assert.match(await el('#publish-changes').textContent(),/撤下/)
 assert.equal(remoteHead(),pending)
 await confirm()
 assert.deepEqual(files(),baseline)
 assert.match(fs.readFileSync(path.join(root,file),'utf8'),/draft: true/)
 assert.equal(remoteGit('rev-list','--count','main'),'4')
 await close()
 await page.setViewportSize({width:390,height:844})
 // Only the selected cover goes to the remote. Withdrawing the experiment retains the local file.
 await page.goto(origin+'/experiments?edit=test')
 await el('#new:enabled').waitFor()
 await el('#cover-file').setInputFiles(path.join(root,'media/lab-wind.webp'))
 await el('#cover-thumb').waitFor()
 await el('#draft').uncheck()
 await click('#save')
 await el('#preview').waitFor()
 const lab='experiments/test/index.json'
 const cover='experiments/test/'+JSON.parse(fs.readFileSync(path.join(root,lab))).cover
 assert.match(cover,/\/cover-[a-f0-9]{24}\.webp$/)
 write('experiments/test/cover-111111111111111111111111.webp','unused')
 const changes=(await review()).changes
 assert.deepEqual(changes.map(c=>c.path).sort(),[cover,lab])
 assert.equal(changes.find(c=>c.path===cover).kind,'image')
 await confirm()
 assert.deepEqual(files(),[...baseline,cover,lab].sort())
 await close()
 await el('#draft').check()
 await click('#save')
 await el('#preview').waitFor()
 assert.deepEqual((await review()).changes.map(c=>[c.action,c.path]),[['remove',cover],['remove',lab]])
 await confirm()
 assert.deepEqual(files(),baseline)
 assert.ok(fs.existsSync(path.join(root,cover)))
 await close()
 const final=remoteHead()
 for(const route of ['/experiments','/video','/']){
  await page.goto(origin+route)
  if(route!=='/video')await el('#new:enabled').waitFor()
  assert.deepEqual((await review()).changes,[])
  assert.ok(await el('#publish-confirm').isHidden()||await el('#publish-confirm').isDisabled())
  assert.ok(await el('#publish-panel').evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().right<=innerWidth+1))
  await close()
 }
 // Exercise the deployment result UI without contacting GitHub or the system clipboard.
 await page.evaluate(()=>{
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.copied=value}}})
 })
 const previous={state:'live',message:'GitHub Pages 部署成功。',commit:firstPush,changes:first.changes,
   url:'https://github.com/qpwlkq/blade-runner/actions/runs/10'}
 await page.route(endpoint,r=>r.request().postDataJSON().action==='last'
    ?r.fulfill({json:previous}):r.fallback())
 await review()
 await click('#publish-history')
 await waitState('live')
 const expectedLink='https://qpwlkq.github.io/blade-runner/#post/'+file.split('/')[1]
 assert.equal(await el('#publish-changes a').getAttribute('href'),expectedLink)
 assert.equal(await el('#publish-log').getAttribute('href'),previous.url)
 assert.equal(await el('#publish-directory').getAttribute('href'),'https://qpwlkq.github.io/blade-runner/directory.html')
 await click('.pub-row-links button')
 assert.equal(await page.evaluate(()=>window.copied),expectedLink)
 assert.ok(await el('#publish-confirm').isHidden())
 await close()
 assert.equal(remoteHead(),final)
 assert.deepEqual(errors,[])
 console.log('Passed offline studio publication, consent, edits, retry, withdrawal, drafts and three mobile entry points.')
}finally{
 await browser?.close()
 server?.kill()
 fs.rmSync(tmp,{recursive:true,force:true})
}
