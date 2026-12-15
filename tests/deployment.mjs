// No GitHub credentials, network, real Git operations or writes to the source checkout.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'

const source=fileURLToPath(new URL('..',import.meta.url))
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'desk-deployment-'))
const originalPath=process.env.PATH,originalNow=Date.now
let now=Date.now(),instance=0
const sha='f'.repeat(40)
const changes=[{path:'content/hello/index.md',action:'add',title:'你好',kind:'post',slug:'hello'}]
const file=name=>path.join(temp,name)
const write=(name,text,mode=0o600)=>fs.writeFileSync(file(name),text,{mode})
const count=()=>fs.existsSync(file('calls'))?fs.readFileSync(file('calls'),'utf8').length:0
function response(status,conclusion=null){
 const runs=[
   {id:10,head_branch:'main',head_sha:'e'.repeat(40),status:'completed',conclusion:'success'},
   {id:11,head_branch:'another-branch',head_sha:sha,status:'completed',conclusion:'success'}
 ]
 if(status)runs.push({id:12,head_sha:sha,head_branch:'main',status,conclusion})
 write('response',JSON.stringify({workflow_runs:runs}))
}
async function restart(){
 const {publication}=await import(pathToFileURL(file('scripts/publication.mjs')).href+'?restart='+ ++instance)
 return (action='status')=>{
   const [code,snapshot]=publication({action})
   assert.equal(code,action==='build'?202:200)
   return snapshot
 }
}
async function until(api,state,action='status',message){
 for(let i=0;i<200;i++){
   const value=api(action)
   if(value.state===state&&(!message||value.message.includes(message)))return value
   await wait(15)
 }
 assert.fail(action+' did not reach '+state)
}
try{
 for(const folder of ['scripts','tests','.git'])fs.mkdirSync(file(folder))
 for(const name of ['scripts/publication.mjs','scripts/publish.mjs','library.mjs','experiments.mjs']){
   fs.copyFileSync(path.join(source,name),file(name))
 }
 fs.symlinkSync(path.join(source,'node_modules'),file('node_modules'),'dir')
 write('build.mjs','')
 write('tests/release.mjs','')
 // Only stubs are in PATH. A failed fixture cannot fall through to the system curl or git.
 write('git','#!/bin/sh\n[ "$*" = "rev-parse --absolute-git-dir" ] || exit 1\nprintf "%s/.git\\n" "$PWD"\n',0o700)
 write('curl',`#!/bin/sh
set -eu
cd "$(/usr/bin/dirname "$0")"
case "$*" in
 *"qpwlkq/blade-runner/actions/workflows/pages.yml/runs?head_sha=${sha}&per_page=10") ;;
 *) exit 1 ;;
esac
printf x >> calls
[ -f response ] || exit 22
/bin/cat response
`,0o700)
 process.env.PATH=temp
 Date.now=()=>now
 const fresh=await restart()
 assert.equal(fresh().state,'idle')
 assert.equal(fresh('last').state,'idle')
 assert.equal(count(),0)
 write('.git/writing-desk-deploy.json',JSON.stringify({commit:sha,time:now,changes}))
 const api=await restart()
 response(null)
 assert.equal(api().state,'pushed')
 await until(api,'pushed','last','分配部署任务')
 assert.equal(count(),1)
 response('in_progress')
 now+=8100
 const running=await until(api,'deploying')
 assert.equal(running.url,'https://github.com/qpwlkq/blade-runner/actions/runs/12')
 assert.deepEqual(running.changes,changes)
 for(let i=0;i<5;i++)assert.equal(api('last').state,'deploying')
 assert.equal(count(),2)
 fs.unlinkSync(file('response'))
 now+=8100
 const unknown=await until(api,'unknown')
 assert.equal(unknown.commit,sha)
 assert.equal(unknown.url,running.url)
 response('completed','failure')
 now+=15000
 assert.equal(api('last').state,'unknown')
 assert.equal(count(),3)
 now+=5100
 await until(api,'failed','last')
 // A new local build takes over status while the previously pushed revision is still tracked.
 assert.equal(api('build').state,'building')
 await until(api,'built')
 assert.equal(api('last').state,'failed')
 response('completed','success')
 now+=8100
 const live=await until(api,'live','last')
 assert.equal(live.commit,sha)
 assert.equal(live.url,running.url)
 assert.deepEqual(live.changes,changes)
 assert.equal(api().state,'built')
 const restored=await restart()
 assert.equal(restored().state,'pushed')
 assert.deepEqual(await until(restored,'live'),live)
 assert.equal(count(),6)
 console.log('Passed isolated deployment progress, SHA filtering, failure, retry, throttling and restart recovery.')
}finally{
 Date.now=originalNow
 process.env.PATH=originalPath
 fs.rmSync(temp,{force:true,recursive:true})
}
