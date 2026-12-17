import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomBytes,createHash} from 'node:crypto'
import {parseDocument,stringify} from 'yaml'
import MarkdownIt from 'markdown-it'
const base=path.dirname(fileURLToPath(import.meta.url)),source=path.join(base,'content'),site=path.join(base,'public')
const hash=s=>createHash('sha256').update(s).digest('hex')
const token=()=>randomBytes(6).toString('hex')
const idPattern=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,89}$/
export function today(){
 const d=new Date()
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export class ContentError extends Error {}
function check(ok,msg){if(!ok)throw new ContentError(msg)}
function text(v){return String(v??'').trim()}
const keys=['type','title','articleTitle','date','category','description','cover','url','repo','related','draft']
function clean(o,slug){
 check(idPattern.test(slug),'目录名请使用英文字母、数字、短横线或下划线。')
 const a={slug}
 for(const k of keys)a[k]=text(o[k])
 a.type||='post'
 check(['post','work','both'].includes(a.type),'type 应为 post、work 或 both。')
 a.date||=today()
 const date=new Date(a.date+'T12:00:00Z')
 check(!isNaN(date)&&date.toISOString().slice(0,10)===a.date,'请按 YYYY-MM-DD 格式填写有效日期。')
 check(a.title&&a.title.length<=160,'请填写标题，最长 80 个汉字。')
 check(!['全部','书签'].includes(a.category),'文章分类请避开阅览室的“全部”和“书签”。')
 check(a.category.length<=40&&a.description.length<=400&&a.articleTitle.length<=160,'标题、分类或简介超长。')
 check([undefined,null,'',false,true,'true','false'].includes(o.draft),'draft 请填写 true 或 false。')
 a.draft=o.draft===true||o.draft==='true'
 a.body=String(o.body??'').replace(/\r\n/g,'\n').trimEnd()
 check(a.draft||a.type==='work'||a.body.trim(),'文章需要正文。暂时留空可以先存为草稿。')
 if(a.related)check(idPattern.test(a.related),'关联作品需要使用作品的目录名。')
 for(const link of [a.url,a.repo]){
   if(!link)continue
   check(/^https?:\/\/[^\s\\]+$/i.test(link)||/^apps\/[a-z0-9_-]+\/index\.html$/i.test(link),'软件地址需为 http(s) 链接，或 apps/目录名/index.html。')
 }
 return a
}
function open(raw,slug){
 const match=raw.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/)
 check(match,'文件顶部缺少 --- 包围的 YAML 内容。')
 const doc=parseDocument(match[1])
 check(!doc.errors.length&&doc.contents?.items,'请检查 Markdown 文件顶部的 YAML。')
 const data=doc.toJS({maxAliasCount:10})
 const entry=clean({...data,body:match[2].replace(/^\n/,'')},slug)
 const createdAt=Number.isSafeInteger(data.createdAt)?data.createdAt:0
 return {entry:{...entry,createdAt,revision:hash(raw)},doc}
}
function encode(e,doc){
 const data={}
 const template=['description','cover',...(e.type==='post'?['related']:['url','repo']),
  ...(e.type==='both'?['articleTitle']:[]),...(e.type==='work'?[]:['category'])]
 for(const k of keys){
   const v=e[k]
   if(v!==''||k==='draft'||template.includes(k)){data[k]=v;doc?.set(k,v)}
   else doc?.delete(k)
 }
 if(!doc)data.createdAt=Date.now()
 const meta=doc?doc.toString({lineWidth:0}):stringify(data,{lineWidth:0})
 return '---\n'+meta+'---\n\n'+e.body+(e.body?'\n':'')
}
function checkedFile(root,file){
 check(fs.existsSync(root)&&fs.existsSync(file)&&fs.realpathSync(file)===file&&fs.statSync(file).isFile(),'找不到本地文件 '+path.relative(root,file)+'。')
 return file
}
function read(slug){
 const file=path.join(source,slug,'index.md')
 try{return open(fs.readFileSync(checkedFile(source,file),'utf8'),slug)}
 catch(err){throw new ContentError(slug+'/index.md　'+err.message)}
}
// A checkout changes file mtimes. Older Markdown without a timestamp has a
// deterministic, locale-independent tie-breaker that requires no migration.
function order(a,b){
 return b.date.localeCompare(a.date)||b.createdAt-a.createdAt||(a.slug<b.slug?-1:a.slug>b.slug?1:0)
}
export function list(){
 if(!fs.existsSync(source))return []
 return fs.readdirSync(source,{withFileTypes:true})
  .filter(d=>d.isDirectory()&&!d.name.startsWith('.')&&fs.existsSync(path.join(source,d.name,'index.md')))
  .map(d=>read(d.name).entry).sort(order)
}
function nameFor(title){
 const latin=title.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)
 const id=latin.length>2?latin:'note-'+today().replaceAll('-','')+'-'+token().slice(0,6)
 return fs.existsSync(path.join(source,id))?id+'-'+token().slice(0,6):id
}
function writeAtomic(target,data){
 const temp=target+'.'+token()+'.tmp'
 try{fs.writeFileSync(temp,data,{flag:'wx'});fs.renameSync(temp,target)}
 finally{fs.rmSync(temp,{force:true})}
}
function dataURL(slug,filename,preview){
 if(/^https?:\/\/[^\s\\]+$/i.test(filename))return filename
 try{filename=decodeURIComponent(filename)}catch{throw new ContentError('请检查图片名称。')}
 filename=filename.replace(/^\.\//,'')
 check(/^[^/\\\x00-\x1F?#]+\.(png|jpe?g|webp|gif|avif)$/i.test(filename),'图片需与 index.md 放在一起，或填写 https 图片链接。')
 const root=path.join(source,slug)
 const file=checkedFile(root,path.join(root,filename))
 const bytes=fs.readFileSync(file),ext=path.extname(file).toLowerCase()
 const id=hash(bytes).slice(0,20)+ext
 if(preview)return 'data:image/'+(ext==='.jpg'?'jpeg':ext.slice(1))+';base64,'+bytes.toString('base64')
 return {id,bytes,filename}
}
function generate(entries,{preview=false,sources}={}){
 const chosen=entries.filter(e=>preview||!e.draft)
 const files=new Map(),visible=chosen.filter(e=>!e.draft)
 const output=chosen.map(e=>{
  const {slug,type,draft,related,body,revision,createdAt,...fields}=e
  try{
   if(related&&type==='post'){
     const target=(draft?chosen:visible).find(t=>t.slug===related&&t.type!=='post')
     check(target||draft,'关联的作品 '+related+' 未发布或不存在，请先发布作品或取消关联。')
   }
   const image=name=>{
    try{
      const result=dataURL(slug,name,preview)
      if(typeof result==='string')return result
      sources?.add('content/'+slug+'/'+result.filename)
    files.set(result.id,result.bytes)
      return 'note-images/'+result.id
    }catch(err){
      // A draft may refer to an image the author has not added yet.
      if(draft&&preview&&err instanceof ContentError)return ''
      throw err
    }
   }
   const md=new MarkdownIt({html:false,typographer:false,linkify:true})
   const renderImage=md.renderer.rules.image
   md.renderer.rules.image=(tokens,i,opts,env,self)=>{
     const el=tokens[i]
     const src=image(el.attrGet('src'))
     if(!src)return '<span>【草稿缺图 · '+md.utils.escapeHtml(el.attrGet('src'))+'】</span>'
     el.attrSet('src',src)
     el.attrSet('loading','lazy')
     return renderImage(tokens,i,opts,env,self)
   }
   const cover=e.cover?image(e.cover):''
   const html=(e.cover&&!cover?'<p>【草稿封面未找到】</p>':'')+md.render(body)
   return {slug,type,draft,...fields,related:type==='post'?related:'',cover,html}
  }catch(err){throw new ContentError(slug+'/index.md　'+err.message)}
 })
 return {script:'window.WRITING = '+JSON.stringify(output).replaceAll('<','\\u003c')+';\n',files}
}
// Use the renderer itself so code samples, unused files and remote images never become deployed assets.
export function publishedWritingFiles(){
 const entries=list().filter(e=>!e.draft)
 const sources=new Set(entries.map(e=>'content/'+e.slug+'/index.md'))
 generate(entries,{sources})
 return sources
}
export function localPreview(){return generate(list(),{preview:true}).script}
export function writingAssets(entries=list()){return generate(entries)}
function publishBuilt({script,files}){
 const images=path.join(site,'note-images')
 fs.mkdirSync(images,{recursive:true})
 check(fs.realpathSync(images)===images,'图片目录不可为外部链接。')
 for(const [k,b] of files){
  const out=path.join(images,k)
  if(!fs.existsSync(out))writeAtomic(out,b)
 }
 writeAtomic(path.join(site,'writing.js'),script)
 for(const name of fs.readdirSync(images)){
  if(/^[a-f0-9]{20}\.(png|jpe?g|webp|gif|avif)$/.test(name)&&!files.has(name))fs.unlinkSync(path.join(images,name))
 }
}
export function generateSite(){
 const all=list()
 publishBuilt(writingAssets(all))
 return all.filter(e=>!e.draft).length
}
export function saveEntry(input,requested){
 fs.mkdirSync(source,{recursive:true})
 check(fs.realpathSync(source)===source,'请检查 content 文件夹。')
 const slug=input.slug||requested||nameFor(text(input.title))
 const e=clean(input,slug)
 const dir=path.join(source,slug),file=path.join(dir,'index.md')
 const previous=input.slug?read(slug):null
 if(previous)check(input.revision===previous.entry.revision,'这篇稿件在别处有改动。请先复制当前文字，再刷新查看最新版本。')
 else check(!fs.existsSync(dir),'目录已存在，请换个名称。')
 const raw=encode(e,previous?.doc)
 const entry=open(raw,slug).entry
 const entries=[entry,...list().filter(x=>x.slug!==slug)].sort(order)
 const pending=new Map(),created=[]
 function attach(name,encoded){
   check(typeof encoded==='string'&&encoded.startsWith('data:image/webp;base64,'),'封面和插图请使用 WebP。')
   const bytes=Buffer.from(encoded.slice(encoded.indexOf(',')+1),'base64')
   check(bytes.length<=2*1024*1024,'图片太大，请选择较小的图片。')
   check(bytes.length>20&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'&&
     bytes.readUInt32LE(4)+8===bytes.length,'封面或插图格式无效，请重新选择图片。')
   pending.set(path.join(dir,name),bytes)
 }
 if(input.coverData){
   check(/^cover-[0-9a-f]{12}\.webp$/.test(e.cover),'请重新选择封面。')
   attach(e.cover,input.coverData)
 }
 if(input.images){
   check(Array.isArray(input.images),'请重新选择插图。')
   for(const image of input.images){
     check(typeof image?.name==='string'&&/^image-[0-9a-f]{12}\.webp$/.test(image.name),'请重新选择插图。')
     if(e.body.includes(image.name))attach(image.name,image.data)
   }
 }
 let built
 if(!previous)fs.mkdirSync(dir)
 try{
   for(const [target,bytes] of pending){
     fs.writeFileSync(target,bytes,{flag:'wx'})
     created.push(target)
   }
   built=generate(entries)
   writeAtomic(file,raw)
 }catch(err){
   for(const target of created)fs.unlinkSync(target)
   if(!previous&&!fs.readdirSync(dir).length)fs.rmdirSync(dir)
   throw err
 }
 publishBuilt(built)
 return {entry,entries}
}
