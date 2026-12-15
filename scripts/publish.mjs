import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {publishedWritingFiles} from '../library.mjs'
import {experiments} from '../experiments.mjs'

const root=fileURLToPath(new URL('..',import.meta.url))
const args=process.argv.slice(2)
const preview=args.includes('--dry-run')||process.env.npm_config_dry_run==='true'
const managed=/^(?:content\/[^/]+\/(?:index\.md|[^/]+\.(?:png|jpe?g|webp|gif|avif))|experiments\/[^/]+\/index\.(?:json|html)|public\/films\.js|public\/films\/[\w-]+\.(?:mp4|jpe?g|png|webp))$/i
const lines=value=>value.split('\0').filter(Boolean)
const paths=names=>names.join('\0')+'\0'
function git(args,{env=process.env,input,message}={}){
 const result=spawnSync('git',args,{cwd:root,env,input,encoding:'utf8',maxBuffer:16*1024*1024})
 if(result.error)throw result.error
 if(result.status!==0)throw Error(message||result.stderr.trim()||'Git 操作失败。')
 return result.stdout.trimEnd()
}

function sources(){
 const files=publishedWritingFiles()
 for(const item of experiments()){
   if(item.draft)continue
   files.add('experiments/'+item.slug+'/index.json')
   if(item.kind==='html')files.add('experiments/'+item.slug+'/index.html')
 }
 function addMedia(name){
   const file=path.join(root,name)
   if(!fs.existsSync(file)||fs.realpathSync(file)!==file||!fs.statSync(file).isFile())throw Error('影片文件缺失或路径无效。请检查 '+name)
   files.add(name)
   return file
 }
 const manifest=fs.readFileSync(addMedia('public/films.js'),'utf8')
 const raw=/^\s*window\.FILMS\s*=\s*(\[[\s\S]*\])\s*;?\s*$/.exec(manifest)
 const movies=raw&&JSON.parse(raw[1])
 if(!Array.isArray(movies))throw Error('请检查 public/films.js 的影片目录。')
 for(const movie of movies){
   if(typeof movie?.src!=='string'||typeof movie?.poster!=='string'||!/^films\/[\w-]+\.mp4$/i.test(movie.src)||!/^films\/[\w-]+\.(?:jpe?g|png|webp)$/i.test(movie.poster))throw Error('请检查影片和封面在 public/films/ 中的路径。')
   addMedia('public/'+movie.src)
   addMedia('public/'+movie.poster)
 }
 for(const file of files)if(!managed.test(file))throw Error('内容路径不在发布范围内。请检查 '+file)
 return [...files]
}

function publish(){
 if(args.some(arg=>arg!=='--dry-run')||(!preview&&process.env.npm_lifecycle_event!=='deploy'))throw Error('使用 npm run deploy 发布，或用 npm run deploy -- --dry-run 查看变更。')
 if(git(['rev-parse','--show-toplevel'])!==path.resolve(root)||git(['branch','--show-current'])!=='main')throw Error('请在本站仓库的 main 分支运行。')
 const head=git(['rev-parse','--verify','HEAD'],{message:'首次发布请先提交站点源码并推送 main。'})
 const files=sources()
 const tracked=lines(git(['ls-tree','-r','-z','--name-only',head,'--','content','experiments','public/films','public/films.js']))
 const desired=new Set(files)
 const removed=tracked.filter(file=>managed.test(file)&&!desired.has(file))
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'blog-publish-'))
 try{
   // Isolate the commit from anything the author may already have staged.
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
   if(changed.some(file=>!desired.has(file)&&!removed.includes(file)))throw Error('检测到发布范围以外的变更，未提交。')
   if(!changed.length){console.log('没有待发布的内容变更。');return}
   for(const file of changed)console.log(desired.has(file)?'发布  '+file:'撤下  '+file)
   if(preview){console.log('仅预演，未提交或推送。');return}
   const gitDir=git(['rev-parse','--absolute-git-dir'])
   if(['MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-apply','rebase-merge'].some(name=>fs.existsSync(path.join(gitDir,name))))throw Error('请先完成当前 Git 操作再发布。')
   git(['fetch','--quiet','origin','main'],{message:'无法读取 origin/main，请检查网络和仓库权限。'})
   if(git(['rev-parse','FETCH_HEAD'])!==head||git(['rev-parse','HEAD'])!==head)throw Error('本地与远端 main 不一致，请先检查并同步现有提交。')
   const staged=lines(git(['diff','--cached','--no-renames','--name-only','-z',head]))
   if(staged.some(file=>changed.includes(file)))throw Error('待发布文件中已有暂存修改，请先处理相同路径的暂存内容。')
   const current=new Set(sources())
   const edits=lines(git(['diff','--name-only','-z','--','content','experiments','public/films','public/films.js'],{env}))
   if(current.size!==desired.size||files.some(file=>!current.has(file))||edits.some(file=>desired.has(file)))throw Error('准备发布期间内容有改动，请保存后重试。')
   git(['commit','-m','更新博客内容'],{env})
   const commit=git(['rev-parse','HEAD'])
   // Sync only these index entries. Withdrawn files remain in the working tree.
   git(['--literal-pathspecs','restore','--staged','--source='+commit,'--pathspec-from-file=-','--pathspec-file-nul'],{input:paths(changed)})
   git(['push','origin',commit+':refs/heads/main'],{message:'已在本地提交 '+commit+'，推送失败。请检查网络、权限和远端更新，核对本地提交后运行 git push origin main。'})
   console.log('已推送内容提交 '+commit.slice(0,10)+' 到 origin/main。')
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
try{publish()}catch(error){console.error(error.message);process.exitCode=1}
