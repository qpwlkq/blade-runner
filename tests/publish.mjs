import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

const source=fileURLToPath(new URL('..',import.meta.url))
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'test-blog-release-'))
const root=path.join(tmp,'写作 测试'),remote=path.join(tmp,'remote.git')
const env={...process.env,GIT_CONFIG_GLOBAL:os.devNull,GIT_CONFIG_NOSYSTEM:'1',GIT_ALLOW_PROTOCOL:'file'}
for(const key of ['GIT_DIR','GIT_INDEX_FILE','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','npm_lifecycle_event','npm_config_dry_run'])delete env[key]
function command(cmd,args,success=true){
 const r=spawnSync(cmd,args,{cwd:root,encoding:'utf8',env})
 assert.equal(r.status===0,success,(r.stdout||'')+(r.stderr||'')+(r.error?.message||''))
 return r.stdout+r.stderr
}
const git=(...args)=>command('git',args).trim()
const deploy=(ok=true,...args)=>command('npm',['run','deploy','--',...args],ok)
const write=(name,body)=>{
 const file=path.join(root,name)
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,body)
}
const remoteTree=()=>git('--git-dir='+remote,'ls-tree','-r','-z','--name-only','main').split('\0').filter(Boolean).sort()
try{
 fs.mkdirSync(root)
 fs.symlinkSync(path.join(source,'node_modules'),path.join(root,'node_modules'),'dir')
 for(const file of ['scripts/publish.mjs','library.mjs','experiments.mjs'])write(file,fs.readFileSync(path.join(source,file)))
 write('package.json',JSON.stringify({private:true,scripts:{deploy:'node scripts/publish.mjs'}}))
 write('.gitignore','content/*\nexperiments/*\n')
 write('initial.txt','baseline')
 git('init','-q','-b','main')
 git('config','user.email','test@example.invalid');git('config','user.name','Local test')
 git('init','-q','--bare','-b','main',remote)
 git('remote','add','origin',remote)
 git('add','initial.txt','.gitignore')
 git('commit','-qm','setup')
 git('push','-q','origin','main')
 const baseline=remoteTree(),before=git('rev-parse','HEAD')
 const article='---\ntitle: 博客\ncover: cover.jpg\ndraft: false\n---\n![图](<图 1.webp>)\n\n\`![图](unused.png)\`\n\n![网页](https://example.org/img.jpg)'
 const experiment=draft=>JSON.stringify({kind:'html',draft,title:'实验'})
 write('content/post/index.md',article)
 write('content/post/cover.jpg','cover')
 write('content/post/图 1.webp','image')
 write('content/post/unused.png','unused')
 write('content/draft/index.md',article.replace('draft: false','draft: true'))
 write('content/draft/cover.jpg','private')
 write('experiments/lab/index.json',experiment(false))
 write('experiments/lab/index.html','<html>hello</html>')
 write('experiments/hidden/index.json',experiment(true))
 write('experiments/hidden/index.html','<html>private</html>')
 write('experiments/url/index.json',JSON.stringify({kind:'link',draft:false,title:'link',url:'https://example.org/'}))
 write('experiments/url/index.html','not published')
 write('public/films.js','window.FILMS = [{"src":"films/demo.mp4","poster":"films/poster.jpg"}];')
 write('public/films/demo.mp4','movie')
 write('public/films/poster.jpg','poster')
 write('public/films/unused.mp4','unused')
 write('public/apps/private/index.html','unrelated')
 write('initial.txt','user staged change')
 git('add','initial.txt')
 const staged=git('diff','--cached')
 assert.match(command(process.execPath,['scripts/publish.mjs'],false),/npm run deploy/)
 assert.match(deploy(true,'--dry-run'),/仅预演/)
 assert.equal(git('rev-parse','HEAD'),before)
 assert.equal(git('diff','--cached'),staged)
 assert.deepEqual(remoteTree(),baseline)
 assert.match(deploy(),/已推送/)
 assert.equal(git('diff','--cached'),staged)
 assert.deepEqual(remoteTree(),[...baseline,'content/post/index.md','content/post/cover.jpg','content/post/图 1.webp',
   'experiments/lab/index.json','experiments/lab/index.html','experiments/url/index.json',
   'public/films.js','public/films/demo.mp4','public/films/poster.jpg'].sort())
 assert.match(deploy(),/没有待发布/)
 write('content/post/index.md',article.replace('draft: false','draft: true'))
 git('add','-f','content/post/index.md')
 const withDraft=git('diff','--cached')
 assert.match(deploy(false),/已有暂存/)
 assert.equal(git('diff','--cached'),withDraft)
 git('restore','--staged','content/post/index.md')
 write('experiments/lab/index.json',experiment(true))
 write('public/films.js','window.FILMS = [];')
 assert.match(deploy(),/撤下/)
 assert.deepEqual(remoteTree(),[...baseline,'experiments/url/index.json','public/films.js'].sort())
 assert.equal(git('diff','--cached'),staged)
 for(const file of ['content/post/index.md','content/post/图 1.webp','experiments/lab/index.html','public/films/demo.mp4'])assert.ok(fs.existsSync(path.join(root,file)))
 git('commit','-qm','local unrelated change')
 write('content/post/index.md',article)
 assert.match(deploy(false),/不一致/)
 assert.deepEqual(remoteTree(),[...baseline,'experiments/url/index.json','public/films.js'].sort())
 console.log('Passed isolated deploy, exact media references, draft exclusion, unstaging protection and withdrawal.')
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
