import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {parse as yaml} from 'yaml'
import {publishedWritingFiles,list} from '../library.mjs'
import {experiments} from '../experiments.mjs'

const root=fileURLToPath(new URL('..',import.meta.url))
const managed=/^(?:content\/[^/]+\/(?:index\.md|[^/]+\.(?:png|jpe?g|webp|gif|avif))|experiments\/[^/]+\/(?:index\.(?:json|html)|cover-[a-f0-9]{24}\.(?:webp|jpg))|public\/films\.js|public\/films\/[\w-]+\.(?:mp4|jpe?g|png|webp))$/i
const pendingRef='refs/writing-desk/pending'
const lines=value=>value.split('\0').filter(Boolean)
const paths=names=>names.join('\0')+'\0'
export class PublishError extends Error {}
const fail=message=>{throw new PublishError(message)}

function git(args,{env=process.env,input,message}={}){
 const result=spawnSync('git',args,{cwd:root,env,input,encoding:'utf8',timeout:180000,maxBuffer:16*1024*1024})
 if(result.error||result.status!==0)fail(message||'Git 操作未完成，请检查仓库和本机 Git 配置。')
 return result.stdout.trimEnd()
}

// Serialize builds and publication across separate local editors as well as the CLI.
export function exclusive(task){
 const dir=git(['rev-parse','--absolute-git-dir'],{message:'请从本站 Git 仓库启动写作台。'})
 const lock=path.join(dir,'writing-desk.lock')
 const claim=()=>{
   try{fs.writeFileSync(lock,String(process.pid),{flag:'wx'});return true}
   catch(e){if(e.code!=='EEXIST')throw e;return false}
 }
 if(!claim()){
   const pid=Number(fs.readFileSync(lock,'utf8'))
   let stale=false
   if(Number.isSafeInteger(pid)&&pid>0)try{process.kill(pid,0)}catch(e){stale=e.code==='ESRCH'}
   if(!stale)fail('另一个窗口正在构建或发布，请稍后重试。')
   fs.unlinkSync(lock)
   if(!claim())fail('另一个窗口正在构建或发布，请稍后重试。')
 }
 try{return task()}finally{fs.rmSync(lock,{force:true})}
}

function sources(){
 const files=publishedWritingFiles()
 const articles=list(),labs=experiments()
 for(const item of labs){
   if(item.draft)continue
   files.add('experiments/'+item.slug+'/index.json')
   if(item.kind==='html')files.add('experiments/'+item.slug+'/index.html')
   if(item.cover)files.add('experiments/'+item.slug+'/'+item.cover)
 }
 function addMedia(name){
   const file=path.join(root,name)
   if(!fs.existsSync(file)||fs.realpathSync(file)!==file||!fs.statSync(file).isFile())fail('影片文件缺失或路径无效。请检查 '+name)
   files.add(name)
   return file
 }
 const manifest=fs.readFileSync(addMedia('public/films.js'),'utf8')
 const raw=/^\s*window\.FILMS\s*=\s*(\[[\s\S]*\])\s*;?\s*$/.exec(manifest)
 const movies=raw&&JSON.parse(raw[1])
 if(!Array.isArray(movies))fail('请检查 public/films.js 的影片目录。')
 for(const movie of movies){
   if(typeof movie?.src!=='string'||typeof movie?.poster!=='string'||!/^films\/[\w-]+\.mp4$/i.test(movie.src)||!/^films\/[\w-]+\.(?:jpg|jpeg|webp|png)$/i.test(movie.poster))fail('请检查影片和封面在 public/films/ 中的路径。')
   addMedia('public/'+movie.src)
   addMedia('public/'+movie.poster)
 }
 for(const file of files)if(!managed.test(file))fail('内容路径不在发布范围内。')
 return {files:[...files],articles,labs,movies}
}

function describe(file,action,head,{articles,labs,movies}){
 const [dir,slug,name]=file.split('/')
 const change={path:file,action,title:path.basename(file)}
 if(dir==='public'){
   if(!name)return {...change,title:'影片目录'}
   const movie=movies.find(m=>'public/'+m.src===file||'public/'+m.poster===file)
   return {...change,title:movie?.title||name,kind:name.endsWith('.mp4')?'film':'image',slug:movie?.id}
 }
 const article=dir==='content'
 let entry=(article?articles:labs).find(e=>e.slug===slug)
 if(action==='remove'){
   // Use the title people actually saw, even when a local draft has been renamed or deleted.
   try{
     const raw=git(['show',head+':'+dir+'/'+slug+(article?'/index.md':'/index.json')])
     entry=article?yaml(raw.split(/^---\s*$/m)[1]):JSON.parse(raw)
   }catch{}
 }
 if(!article&&name.startsWith('cover-'))return {...change,kind:'image',slug,title:(entry?.title||slug)+' · 实验封面'}
 const kind=article?(name==='index.md'?entry?.type||'post':'image'):'experiment'
 return {...change,kind,slug,title:String(entry?.title||slug)}
}

function destination(){
 const fetchURL=git(['remote','get-url','--all','origin'],{message:'没有找到本站远端仓库 origin。'})
 const pushURL=git(['remote','get-url','--push','--all','origin'])
 const github=/^(?:git@github\.com:|ssh:\/\/git@github\.com\/|https:\/\/github\.com\/)qpwlkq\/blade-runner(?:\.git)?\/?$/i
 if(github.test(fetchURL)&&github.test(pushURL))return 'github'
 // A local bare repository is also supported for offline, isolated rehearsals.
 if(fetchURL===pushURL&&!fetchURL.includes('\n')&&path.isAbsolute(fetchURL))return fetchURL
 fail('仓库地址与 qpwlkq/blade-runner 不一致，请检查 origin 后重试。')
}

function assertClean(changed){
 const gitDir=git(['rev-parse','--absolute-git-dir'])
 if(['MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-apply','rebase-merge'].some(name=>fs.existsSync(path.join(gitDir,name))))fail('请先完成当前 Git 操作再发布。')
 const staged=lines(git(['diff','--cached','--no-renames','--name-only','-z','HEAD']))
 if(staged.some(file=>changed.includes(file)))fail('待发布文件中已有暂存修改，请先处理相同路径的暂存内容。')
}

const stale='预演之后内容或仓库有改动，请重新检查发布清单。'
const verifyRemote=()=>git(['ls-remote','--exit-code','--refs','origin','refs/heads/main'],{message:'无法读取远端 main，请检查网络和仓库权限，稍后重试。'}).split('\t')[0]
const diff=(from,to)=>lines(git(['diff','--no-renames','--name-only','-z',from,to]))
const headSHA=()=>git(['rev-parse','--verify','HEAD'],{message:'首次发布请先提交网站源码并推送 main。'})
function syncLocal(head,commit){
 const changed=diff(head,commit)
 assertClean(changed)
 if(headSHA()!==head||git(['branch','--show-current'])!=='main')fail('推送已完成。本机分支有变动，请核对 main 的提交记录。')
 git(['update-ref','-m','写作台发布内容','refs/heads/main',commit,head],{message:'推送已完成，本机分支有变动，请核对 main 的提交记录。'})
 // Only update the corresponding paths in the real index. Keep withdrawn files on disk.
 git(['--literal-pathspecs','restore','--staged','--source='+commit,'--pathspec-from-file=-','--pathspec-file-nul'],{input:paths(changed),message:'推送已完成，请核对本机 Git 暂存区。'})
 git(['update-ref','-d',pendingRef,commit])
}

export function publish({preview,expected,desk=false}){
 if(git(['rev-parse','--show-toplevel'])!==path.resolve(root)||git(['branch','--show-current'])!=='main')fail('请在本站仓库的 main 分支运行。')
 const remote=destination()
 let head=headSHA()
 let pending=git(['for-each-ref','--format=%(objectname)',pendingRef])
 if(pending&&git(['rev-parse',pending+'^'])!==head)pending=''
 // A lost push acknowledgement can otherwise hide an immediate withdrawal.
 // Compare against the accepted tree even for a read-only CLI rehearsal.
 if(pending&&verifyRemote()===pending){
   if(desk||!preview)syncLocal(head,pending)
   head=pending
   pending=''
 }
 const source=sources(),{files}=source
 const tracked=new Set(lines(git(['ls-tree','-r','-z','--name-only',head,'--','content','experiments','public/films','public/films.js'])))
 const desired=new Set(files)
 const removed=[...tracked].filter(file=>managed.test(file)&&!desired.has(file))
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'blog-publish-'))
 try{
   // The isolated index never contains unrelated staged edits or unreferenced media.
   const env={...process.env,GIT_INDEX_FILE:path.join(temp,'index')}
   if(preview){
     env.GIT_OBJECT_DIRECTORY=path.join(temp,'objects')
     fs.mkdirSync(env.GIT_OBJECT_DIRECTORY)
     env.GIT_ALTERNATE_OBJECT_DIRECTORIES=path.resolve(root,git(['rev-parse','--git-path','objects']))
   }
   git(['read-tree',head],{env})
   if(removed.length)git(['update-index','--force-remove','-z','--stdin'],{env,input:paths(removed)})
   git(['--literal-pathspecs','add','-f','--pathspec-from-file=-','--pathspec-file-nul'],{env,input:paths(files)})
   const changed=lines(git(['diff','--cached','--no-renames','--name-only','-z',head],{env}))
   if(changed.some(file=>!desired.has(file)&&!removed.includes(file)))fail('检测到发布范围以外的变更，未提交。')
   const tree=git(['write-tree'],{env})
   const id=createHash('sha256').update([head,tree,remote,pending].join('\0')).digest('hex')
   if(desk&&!preview&&id!==expected)fail(stale)
   const changes=changed.map(file=>describe(file,!desired.has(file)?'remove':tracked.has(file)?'update':'add',head,source))
   const retry=Boolean(pending&&git(['rev-parse',pending+'^{tree}'])===tree)
   if(!desk)for(const file of changed)console.log(desired.has(file)?'发布  '+file:'撤下  '+file)
   if(preview||!changed.length)return {id,changes,retry}
   assertClean(changed)
   const upstream=verifyRemote()
   if(pending&&upstream===pending){
     // The server accepted a previous push but its response was lost.
     syncLocal(head,pending)
     if(!retry)fail('上一次推送已成功，已同步本机记录。请重新检查这次的变更。')
     return {commit:pending,github:remote==='github',changes}
   }
   if(upstream!==head)fail('本地与远端 main 不一致，请先检查并同步现有提交。')
   const current=new Set(sources().files)
   const edits=lines(git(['diff','--name-only','-z','--','content','experiments','public/films','public/films.js'],{env}))
   if(current.size!==desired.size||files.some(file=>!current.has(file))||edits.some(file=>desired.has(file))||headSHA()!==head||git(['branch','--show-current'])!=='main'||destination()!==remote)fail(stale)
   assertClean(changed)
   // Keep main untouched until the transport succeeds. A retry must match the approved tree.
   const commit=retry?pending:git(['commit-tree',tree,'-p',head,'-m','更新博客内容'],{message:'无法创建内容提交，请检查本机 Git 的用户名与邮箱。'})
   git(['update-ref',pendingRef,commit])
   git(['push','--no-follow-tags','origin',commit+':refs/heads/main'],{message:'尚未确认推送结果。请检查网络和仓库权限，重新检查发布清单后重试。'})
   syncLocal(head,commit)
   return {commit,github:remote==='github',changes}
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
   const args=process.argv.slice(2)
   const preview=args.includes('--dry-run')||process.env.npm_config_dry_run==='true'
   if(args.some(arg=>arg!=='--dry-run')||(!preview&&process.env.npm_lifecycle_event!=='deploy'))fail('使用 npm run deploy 发布，或用 npm run deploy -- --dry-run 查看变更。')
   const result=exclusive(()=>publish({preview}))
   if(result.commit)console.log('已推送内容提交 '+result.commit.slice(0,10)+' 到 origin/main。')
   else if(!result.changes.length)console.log('没有待发布的内容变更。')
   else console.log('仅预演，未提交或推送。')
 }catch(error){console.error(error.message);process.exitCode=1}
}
