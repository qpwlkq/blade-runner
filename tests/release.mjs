// A content-independent check for both local builds and Pages.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {list} from '../library.mjs'
import {experiments,catalogVersion} from '../experiments.mjs'

const root=fs.realpathSync('public')
function asset(name){
 const file=path.resolve(root,name)
 assert.ok(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.realpathSync(file)===file&&fs.statSync(file).isFile()&&fs.statSync(file).size>0,'站内资源缺失或无效 '+name)
 return file
}
function catalog(filename,key){
 const data=fs.readFileSync(asset(filename),'utf8').trim()
 const prefix='window.'+key+' = '
 assert.ok(data.startsWith(prefix)&&data.endsWith(';'),'清单格式异常 '+filename)
 return JSON.parse(data.slice(prefix.length,-1))
}
function compare(items,source){
 assert.ok(items.every(e=>!e.draft),'公开清单包含草稿')
 assert.deepEqual(items.map(e=>e.slug).sort(),source.filter(e=>!e.draft).map(e=>e.slug).sort(),'发布清单与源文件不符')
}
const writing=catalog('writing.js','WRITING')
const lab=catalog('lab/catalog.js','Experiments')
const films=catalog('films.js','FILMS')
compare(writing,list())
compare(lab,experiments())
for(const e of writing){
 for(const url of [e.url,e.cover])if(url&&!/^https?:/i.test(url))asset(url)
 for(const m of e.html.matchAll(/<img\b[^>]*?\bsrc="(note-images\/[^"]+)"/g))asset(m[1])
}
for(const e of lab)if(e.file)asset('lab/'+e.file)
for(const e of films){asset(e.src);asset(e.poster)}
for(const html of ['index.html','lab/index.html']){
 const markup=fs.readFileSync(asset(html),'utf8')
 for(const m of markup.matchAll(/<script src="([^"]+)"/g)){
   assert.ok(!m[1].startsWith('/'),'脚本路径必须适配项目子目录')
   const [file,query]=m[1].split('?')
   const name=path.join(path.dirname(html),file)
   if(name==='lab/catalog.js')assert.equal(query,'v='+catalogVersion(),'实验目录版本不匹配')
   asset(name)
 }
 assert.doesNotMatch(markup,/__TOKEN__|<[^>]+id="study-switch"|file:\/\/\/Users\//)
}
for(const file of fs.readdirSync(root)){
 assert.ok(['index.html','lab','writing.js','films.js','films','apps','note-images','.DS_Store','.nojekyll'].includes(file),'发布目录中有未识别的文件 '+file)
}
console.log('发布检查通过，含',writing.length,'份内容、',lab.length,'个自建实验、',films.length,'段影片。')
