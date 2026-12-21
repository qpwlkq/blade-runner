// The writing desk and the Pages job run the same content-independent checks.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {pictures} from '../src/artwork.mjs'
import {writingAssets} from '../library.mjs'
import {labAssets} from '../experiments.mjs'
import {hostedLab} from '../src/hosted-labs.js'
import {buildCatalog,feeds} from '../src/catalog.js'
import {directoryHTML,publicFeeds} from '../scripts/directory.mjs'

const root=fs.realpathSync('public')
function asset(name){
 const file=path.resolve(root,name)
 assert.ok(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.realpathSync(file)===file&&fs.statSync(file).isFile()&&fs.statSync(file).size>0,'站内资源缺失或无效 '+name)
 return file
}
function matches(name,expected){
 assert.ok(fs.readFileSync(asset(name)).equals(Buffer.from(expected)),'发布文件与源内容不符 '+name)
}
function checkGroup(folder,files,extra=[]){
 for(const [name,bytes] of files)matches(folder+'/'+name,bytes)
 for(const file of fs.readdirSync(path.join(root,folder))){
  assert.ok(file==='.DS_Store'||extra.includes(file)||files.has(file),'公开目录包含未引用的文件 '+folder+'/'+file)
 }
}
const digest=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16)
const data=publicFeeds()
for(const {file} of Object.values(feeds))asset(file)
for(const items of Object.values(data))assert.ok(items.every(e=>!e.draft),'公开清单包含草稿')
const {writing,labs,films}=data
const {script,files}=writingAssets()
matches('writing.js',script)
checkGroup('note-images',files)
const stills=new Map(pictures.map(name=>[name+'.webp',fs.readFileSync('media/'+name+'.webp')]))
checkGroup('scene',stills,['site.js'])
const app=fs.readFileSync(asset('scene/site.js'),'utf8')
for(const [file,bytes] of stills){
 assert.ok(app.includes('./scene/'+file+'?v='+digest(bytes)),'场景图片版本不匹配 '+file)
}
assert.doesNotMatch(app,/__TOKEN__|file:\/\/\/Users\//)
checkGroup('lab',labAssets(),['index.html'])
for(const e of writing){
 for(const url of [e.url,e.cover])if(url&&!/^https?:/i.test(url))asset(url)
}
for(const e of labs){
 const local=hostedLab(e)
 if(local)asset(local.file)
}
for(const e of films){asset(e.src);asset(e.poster)}
const index=buildCatalog(data)
const directory=directoryHTML(data)
matches('directory.html',directory)
assert.doesNotMatch(directory,/<script\b/i)
const entries=[...index.works,...index.experiments,...index.posts]
assert.deepEqual([...directory.matchAll(/data-entry href="\.\/index\.html#([^"]+)"/g)].map(m=>m[1]),entries.map(e=>e.id),'全站目录存在遗漏或重复')
for(const html of ['index.html','lab/index.html']){
 const markup=fs.readFileSync(asset(html),'utf8')
 const expected=html==='index.html'?Object.values(feeds).map(f=>f.file).concat('scene/site.js'):[feeds.labs.file]
 const actual=[]
 for(const m of markup.matchAll(/<script src="([^"]+)"/g)){
   assert.ok(!m[1].startsWith('/'),'脚本路径必须适配项目子目录')
   const [file,query]=m[1].split('?')
   const name=path.join(path.dirname(html),file)
   const version=digest(fs.readFileSync(asset(name)))
   assert.equal(query,'v='+version,'目录版本不匹配 '+name)
   actual.push(name)
 }
 assert.deepEqual(actual,expected,'页面未加载所需目录 '+html)
 assert.match(markup,/class="site-escape" href="\.\.?\/directory\.html"/)
 assert.doesNotMatch(markup,/__TOKEN__|<[^>]+id="study-switch"|file:\/\/\/Users\//)
}
for(const file of fs.readdirSync(root)){
 assert.ok(['index.html','directory.html','lab','scene','writing.js','films.js','films','apps','note-images','.DS_Store','.nojekyll'].includes(file),'发布目录中有未识别的文件 '+file)
}
console.log('发布检查通过，含',writing.length,'份稿件、',labs.length,'个自建实验、',films.length,'段影片。全站目录共',entries.length,'项。')
