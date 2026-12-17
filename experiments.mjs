import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomBytes,createHash} from 'node:crypto'
import {ContentError} from './library.mjs'
const base=path.dirname(fileURLToPath(import.meta.url))
const dir=path.join(base,'experiments'),site=path.join(base,'public','lab')
const rid=()=>randomBytes(6).toString('hex')
const hash=value=>createHash('sha256').update(value).digest('hex')
function check(ok,message){if(!ok)throw new ContentError(message)}
function verifySlug(slug){
 check(typeof slug==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(slug)&&!['bench','wind','flight','all','catalog'].includes(slug),'请换一个未占用的英文目录名，可用小写字母、数字、短横线和下划线。')
}
function directory(root){
 fs.mkdirSync(root,{recursive:true})
 check(fs.realpathSync(root)===root,'请使用项目内的普通目录。')
}
function parse(data){
 const {kind}=data
 check(['story','html','link'].includes(kind),'请选择实验类型。')
 check(typeof data.draft==='boolean','请用 true 或 false 指定 draft。')
 const draft=data.draft
 function field(v,label,limit,required=!draft){
  const s=String(v??'').trim()
  check(!required||s,'请填写'+label+'。')
  check(Array.from(s).length<=limit,label+'最多可写 '+limit+' 个字。')
  return s
 }
 const title=field(data.title,'实验名称',24,true)
 const description=field(data.description,'简介',80,false)
 const out={kind,title,description,draft}
 if(kind==='html'){
   check(typeof data.html==='string'||data.html==null,'请选择自包含的 HTML 文件。')
   const html=data.html||''
   check(Buffer.byteLength(html)<=5*1024*1024,'请选择不超过 5 MiB 的独立网页。')
   check(html.trim()||draft,'请选择自包含的 HTML 文件。')
   check(!html.trim()||/<(?:!doctype\s+html|html|body|style|script|div|svg|canvas|main|head|section|p|h1)\b/i.test(html),'文件中没有识别到 HTML 内容。')
   return {...out,html}
 }
 if(kind==='link'){
   const url=field(data.url,'实验链接',2048)
   if(url){
    let target
    try{target=new URL(url)}catch{}
    check(target?.protocol==='https:'&&target.hostname&&!target.username&&!target.password&&/^https:\/\//i.test(url),'请填写完整的 HTTPS 网页链接。')
   }
   return {...out,url}
 }
 const {rounds,years,endings}=data
 check(Array.isArray(rounds)&&rounds.length>0&&rounds.length<=3,'故事至少需要一轮，最多支持三轮。')
 check(Array.isArray(years)&&years.length===rounds.length+1,'请填写每轮年份和结局年份。')
 const timeline=[]
 for(const y of years){
   const year=draft&&!y?(timeline.at(-1)||2034)+1:Number(y)
   check(Number.isInteger(year)&&year>=1000&&year<=9999,'年份范围是 1000 到 9999。')
   check(!timeline.length||year>timeline.at(-1),'请让后一年的年份大于前一年。')
   timeline.push(year)
 }
 out.years=timeline
 out.rounds=rounds.map((r,i)=>{
   const prefix=timeline[i]+' 年的'
   check(Array.isArray(r?.options)&&r.options.length===2,prefix+'两个选项不完整。')
   return {question:field(r.question,prefix+'问题',100),
    options:r.options.map((s,j)=>field(s,prefix+'选项 '+(j?'B':'A'),32))}
 })
 check(Array.isArray(endings)&&endings.length===2**rounds.length,'结局数量与选择轮数不一致。')
 out.endings=endings.map((r,i)=>{
   const prefix='路线 '+i.toString(2).padStart(rounds.length,'0').replaceAll('0','A').replaceAll('1','B')+' 的'
   return {title:field(r?.title,prefix+'结局标题',12),text:field(r?.text,prefix+'结局正文',70)}
 })
 return out
}
function read(slug){
 verifySlug(slug)
 const folder=path.join(dir,slug),file=path.join(folder,'index.json')
 try{
  check(fs.realpathSync(file)===file&&fs.statSync(file).isFile(),'无法读取实验文件。')
  const raw=fs.readFileSync(file,'utf8')
  const data=JSON.parse(raw)
  let html=''
  if(data.kind==='html'){
   const source=path.join(folder,'index.html')
   if(fs.existsSync(source)){
    check(fs.realpathSync(source)===source&&fs.statSync(source).isFile(),'请使用独立网页文件。')
    html=fs.readFileSync(source,'utf8')
   }
  }
  return {...parse({...data,html}),slug,savedAt:Number(data.savedAt)||(data.draft?fs.statSync(file).mtimeMs:0),revision:hash(raw+'\0'+html)}
 }catch(e){throw new ContentError('experiments/'+slug+'/index.json　'+e.message)}
}
export function experiments(){
 if(!fs.existsSync(dir))return []
 return fs.readdirSync(dir,{withFileTypes:true})
  .filter(item=>item.isDirectory()&&!item.name.startsWith('.')&&fs.existsSync(path.join(dir,item.name,'index.json')))
  .map(d=>read(d.name))
  .sort((a,b)=>b.savedAt-a.savedAt||a.slug.localeCompare(b.slug))
}
const js=v=>JSON.stringify(v).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029')
function pack(entries){
 const files=new Map()
 const catalog=entries.map(({html,revision,savedAt,...item})=>{
   if(html){
    const file='piece-'+hash(html).slice(0,24)+'.js'
    files.set(file,'window.LabSources.set('+js(file)+','+js(html)+');\n')
    return {...item,file}
   }
   return item
 })
 files.set('catalog.js','window.Experiments = '+js(catalog)+';\n')
 return files
}
export function previewScript(name){
 const data=pack(experiments()).get(name)
 check(data,'找不到网页，请刷新预览。')
 return data
}
function write(file,bytes){
 const temp=file+'.'+rid()+'.tmp'
 try{fs.writeFileSync(temp,bytes,{flag:'wx'});fs.renameSync(temp,file)}
 finally{fs.rmSync(temp,{force:true})}
}
// Bind both public shells to the exact catalog generated for this build.
export function catalogVersion(){
 return hash(fs.readFileSync(path.join(site,'catalog.js'))).slice(0,16)
}
export function generateLabs(entries=experiments()){
 directory(site)
 const published=entries.filter(x=>!x.draft)
 const files=pack(published)
 for(const [file,data] of files)write(path.join(site,file),data)
 for(const file of fs.readdirSync(site)){
  if(/^piece-[\da-f]{24}\.js$/.test(file)&&!files.has(file))fs.unlinkSync(path.join(site,file))
 }
 return published.length
}
export function saveExperiment(input,requested){
 const values=parse(input)
 const slug=input.slug||requested||'lab-'+rid().slice(0,8)
 verifySlug(slug)
 directory(dir)
 const folder=path.join(dir,slug),file=path.join(folder,'index.json'),source=path.join(folder,'index.html')
 const all=experiments()
 const last=input.slug?all.find(x=>x.slug===slug):null
 if(input.slug){
  check(last&&input.revision===last.revision,'这项实验已在别处修改。请先保留当前文字，再刷新核对。')
  check(values.kind===last.kind,'已保存的实验不能更改类型，请新建实验。')
 }else{
  check(!fs.existsSync(folder),'该实验已存在，请换一个目录名。')
  fs.mkdirSync(folder)
 }
 const {html,...meta}=values
 // Git checkouts reset mtimes. Preserve the writing desk's featured order across builds.
 meta.savedAt=Date.now()
 const prevJSON=last&&fs.readFileSync(file)
 const prevHTML=last?.kind==='html'&&fs.existsSync(source)?fs.readFileSync(source):null
 try{
  if(values.kind==='html')write(source,html)
  write(file,JSON.stringify(meta,null,2)+'\n')
  const entry=read(slug)
  const entries=[entry,...all.filter(e=>e.slug!==slug)]
  generateLabs(entries)
  return {entry,entries}
 }catch(error){
   if(prevJSON)write(file,prevJSON)
   else fs.rmSync(file,{force:true})
   if(values.kind==='html'){
     if(prevHTML)write(source,prevHTML)
     else fs.rmSync(source,{force:true})
   }
   if(!last&&!fs.readdirSync(folder).length)fs.rmdirSync(folder)
   throw error
 }
}
