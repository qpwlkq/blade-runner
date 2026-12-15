// Local-only writing desk controller. Long builds and Git operations run in a child.
import {execFile,fork,spawnSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {exclusive,publish,PublishError} from './publish.mjs'

const root=fileURLToPath(new URL('..',import.meta.url))
const workflow='https://github.com/qpwlkq/blade-runner/actions/workflows/pages.yml'
const lastPush=path.join(root,'.git','writing-desk-deploy.json')
const busy={preview:'checking',build:'building',publish:'publishing'}
const messages={preview:'正在检查准备公开的内容…',build:'正在生成访客版网站…',publish:'正在核对清单并推送到 GitHub…'}

function build(){
 for(const script of ['build.mjs','tests/release.mjs']){
   const result=spawnSync(process.execPath,[script],{cwd:root,stdio:'ignore',timeout:90000})
   if(result.status!==0)throw new PublishError(script==='build.mjs'
     ?'无法生成网站，请检查文章、实验和配图是否完整。'
     :'网站检查未通过，请检查本地配图、软件和影片链接。')
 }
}

function run({action,id}){
 return exclusive(()=>{
   build()
   if(action==='build')return {state:'built',message:'访客版已生成，未上传到 GitHub。'}
   const preview=action==='preview'
   const result=publish({preview,expected:id,desk:true})
   if(preview){
     const message=!result.changes.length?'目前没有需要发布的变更。':result.retry
       ?'上次推送未确认。核对清单后可安全重试。':'请核对本次将要公开或撤下的内容。'
     return {state:'ready',message,...result}
   }
   if(!result.commit)throw new PublishError('没有待发布内容，请重新检查清单。')
   if(!result.github)return {state:'unknown',commit:result.commit,changes:result.changes,message:'已推送到本地测试仓库，不会部署到 GitHub Pages。'}
   const record={commit:result.commit,time:Date.now(),changes:result.changes}
   try{fs.writeFileSync(lastPush,JSON.stringify(record))}catch{}
   return pushed(record)
 })
}

function pushed(record){
 return {state:'pushed',url:workflow,message:'已推送到 GitHub，正在等待部署。',...record}
}
function restore(){
 try{
   const {commit,time,changes}=JSON.parse(fs.readFileSync(lastPush,'utf8'))
   if(/^[0-9a-f]{40}$/.test(commit)&&Number.isSafeInteger(time))return pushed({commit,time,changes})
 }catch{}
 return {state:'idle',message:''}
}

let last=restore(),state=last,worker,nextQuery=0,querying=false
function start(action,id){
 const changes=action==='publish'?state.changes:undefined
 state={state:busy[action],message:messages[action],changes}
 const env={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never',
   GIT_SSH_COMMAND:'ssh -o BatchMode=yes -o ConnectTimeout=12 -o ServerAliveInterval=15 -o ServerAliveCountMax=2'}
 for(const key of ['GIT_DIR','GIT_INDEX_FILE','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES'])delete env[key]
 const child=fork(fileURLToPath(import.meta.url),[],{cwd:root,env,execArgv:[],stdio:['ignore','ignore','ignore','ipc']})
 worker=child
 const failure=()=>{
   if(worker!==child)return
   worker=null
   state={state:'failed',message:'本机任务意外中断。请重新检查发布清单，确认上次推送结果。'}
 }
 child.once('error',failure)
 child.once('exit',failure)
 child.once('message',result=>{
   if(worker!==child)return
   state=result
   if(result.commit)last=result
   worker=null
   if(result.commit)nextQuery=0
 })
 child.send({action,id})
}

// Only query this site's public workflow and the exact pushed commit. No credentials required.
function checkDeployment(){
 const current=last
 if(querying||Date.now()<nextQuery||!current.url||!['pushed','deploying','unknown','failed'].includes(current.state))return
 querying=true
 const url='https://api.github.com/repos/qpwlkq/blade-runner/actions/workflows/pages.yml/runs?head_sha='+current.commit+'&per_page=10'
 execFile('curl',['--disable','-fsS','--connect-timeout','4','--max-time','9',url],{timeout:11000,maxBuffer:2*1024*1024},(error,data)=>{
   querying=false
   if(current!==last)return
   nextQuery=Date.now()+8000
   let update
   try{
     if(error)throw error
     const runs=JSON.parse(data).workflow_runs
     const run=runs.find(r=>r.head_sha===current.commit&&r.head_branch==='main'&&Number.isSafeInteger(r.id))
     if(!run){
       if(Date.now()-current.time>120000)throw new Error()
       update={state:'pushed',message:'已推送，正在等待 GitHub 分配部署任务。'}
     }else{
       const url='https://github.com/qpwlkq/blade-runner/actions/runs/'+run.id
       if(run.status==='completed'){
         update=run.conclusion==='success'?{state:'live',message:'GitHub Pages 部署成功。',url}
          :{state:'failed',message:'内容已推送，部署未成功。请打开 GitHub 查看详情或重新运行。',url}
       }else{
         if(Date.now()-current.time>15*60*1000)throw new Error()
         update={state:'deploying',message:'GitHub 正在构建并部署网站。',url}
       }
     }
   }catch{
     nextQuery=Date.now()+20000
     update={state:'unknown',message:'已推送到 GitHub，暂时无法确认部署结果。稍后可刷新或打开 GitHub 查看。'}
   }
   last={...current,...update}
   if(current===state)state=last
 })
}

export function publication(body){
 if(!body||typeof body!=='object'||Array.isArray(body))return [400,{error:'缺少操作。'}]
 const {action,id}=body
 if(!['preview','build','publish','status','last'].includes(action)||Object.keys(body).some(k=>k!=='action'&&(action!=='publish'||k!=='id')))
   return [400,{error:'请使用写作台提供的操作。'}]
 if(action==='status'||action==='last'){
   if(state===last||action==='last')checkDeployment()
   return [200,action==='last'?last:state]
 }
 if(worker)return [409,{error:'已有任务在运行，请等待完成。'}]
 if(action==='publish'&&(state.state!=='ready'||!state.changes.length||!id||id!==state.id))
   return [409,{error:'请重新检查发布清单，再确认发布。'}]
 start(action,id)
 return [202,state]
}

if(process.send&&process.argv[1]===fileURLToPath(import.meta.url)){
 process.once('message',request=>{
   let result
   try{result=run(request)}catch(e){
     result={state:'failed',message:e instanceof PublishError?e.message:'内容检查失败，请核对稿件、配图和本机文件。'}
   }
   process.send(result,()=>process.disconnect())
 })
}
