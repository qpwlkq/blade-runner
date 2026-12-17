// This module runs unchanged in Node (build, release checks) and in the browser.
// Each feed has its own namespace. New entries never renumber old URLs.
import {authored,plates} from './authored.js'

export const feeds={
  writing:{file:'writing.js',key:'WRITING'},
  films:{file:'films.js',key:'FILMS'},
  labs:{file:'lab/catalog.js',key:'Experiments'}
}
const builtIn=[
  {id:'print',title:'记忆显影',description:'黑白照片里有一辆旧自行车。\n三个人记得三种颜色，你相信哪一种？',article:'memory'},
  {id:'tide',title:'引力潮汐',description:'如果月亮只有掌心那么大，\n你会把海水引向哪里？',article:'tideletter'},
  {id:'seed',title:'电子种子',description:'把一粒光埋进黑暗里。\n用指尖决定它开花的速度和姿态。',article:'seedletter'}
]
const cabinet={id:'lab/bench',kind:'bench',slug:'bench',title:'柜中实验',description:'碰一碰日心仪、水母和画摆。'}
const validTitle=s=>typeof s==='string'&&s.trim()
const reserved=new Set(['bench','catalog','all','flight','wind'])

function validate(feed,rows){
  if(!Array.isArray(rows))throw Error(feeds[feed].file+' 需要一份清单')
  const ids=new Set()
  for(const item of rows){
    const id=feed==='films'?item?.id:item?.slug
    const fail=why=>{throw Error(feeds[feed].file+' · '+(id||'未知条目')+' · '+why)}
    if(typeof id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,89}$/.test(id))fail('目录名无效')
    if(!validTitle(item.title))fail('缺少标题')
    if(ids.has(id))fail('目录名重复')
    ids.add(id)
    if(feed==='writing'){
      if(!['work','post','both'].includes(item.type)||!/^\d{4}-\d\d-\d\d$/.test(item.date)||typeof item.html!=='string')fail('稿件信息不完整')
    }else if(feed==='films'){
      if(!/^films\/[\w-]+\.mp4$/i.test(item.src)||!/^films\/[\w-]+\.(jpe?g|png|webp)$/i.test(item.poster))fail('影片或海报路径无效')
    }else{
      if(reserved.has(id)||!['html','story','link'].includes(item.kind))fail('实验名称或类型无效')
      if(item.kind==='html'&&(item.file||!item.draft)&&!/^piece-[a-f0-9]{24}\.js$/.test(item.file))fail('实验文件名无效')
      if(item.cover&&!/^cover-[a-f0-9]{24}\.(webp|jpg)$/.test(item.cover))fail('封面文件名无效')
      if(item.kind==='link'&&(item.url||!item.draft)&&!/^https:\/\//i.test(item.url))fail('链接无效')
      if(item.kind==='story'&&(!Array.isArray(item.rounds)||!Array.isArray(item.years)||!Array.isArray(item.endings)||
          item.rounds.length<1||item.rounds.length>3||item.years.length!==item.rounds.length+1||
          item.endings.length!==2**item.rounds.length||item.rounds.some(r=>r?.options?.length!==2)))fail('故事不完整')
    }
  }
  return rows
}

// The compatibility files also work under file://. Never evaluate a response as code on refresh.
export function readFeed(feed,source){
  const match=/^\s*window\.(\w+)\s*=\s*(\[[\s\S]*\])\s*;\s*$/.exec(source)
  if(!match||match[1]!==feeds[feed].key)throw Error(feeds[feed].file+' 格式不正确')
  return validate(feed,JSON.parse(match[2]))
}

// Last resort for a damaged initial response when there is no previous snapshot.
// Builds and refreshes always use the strict validator above.
export function recoverFeed(name,rows){
  const seen=new Set()
  const accepted=rows.filter(row=>{
    try{validate(name,[row])}catch{return false}
    const id=name==='films'?row.id:row.slug
    if(seen.has(id))return false
    seen.add(id)
    return true
  })
  if(name!=='writing')return accepted
  const works=new Set(accepted.filter(e=>!e.draft&&e.type!=='post').map(e=>e.slug))
  return accepted.map(e=>e.type==='post'&&!e.draft&&e.related&&!works.has(e.related)?{...e,related:''}:e)
}

export function buildCatalog(data,{preview=false}={}){
  const visible=name=>validate(name,data[name]??[]).filter(item=>preview||!item.draft)
  const writing=visible('writing')
  const {posts,applications}=authored(writing)
  for(const note of writing){
    if(!note.draft&&note.type==='post'&&note.related&&!applications.has('work/'+note.related))
      throw Error(note.slug+' 关联的作品不存在 · '+note.related)
  }
  const films=new Map(visible('films').map(f=>['film/'+f.id,f]))
  const labs=visible('labs').map(e=>({...e,id:'lab/'+e.slug}))
  const experiments=[...labs.filter(e=>!e.draft),cabinet,...labs.filter(e=>e.draft)]
  const routes=new Map()
  function register(id,item){
    if(routes.has(id))throw Error('访问地址重复 · #'+id)
    routes.set(id,item)
  }
  for(const note of posts){
    register(note.id,note)
    // Preserve both the five original plate links and the usual #post/<slug> form.
    const slug=note.id.replace(/^post\//,'')
    if(plates.includes(slug))register(note.id===slug?'post/'+slug:slug,note)
  }
  const works=[
    ...Array.from(applications,([id,app])=>({id,app,title:app.title,description:app.description,poster:app.cover,note:app.introId})),
    ...Array.from(films,([id,film])=>({id,film,title:film.title,description:film.description||'',poster:film.poster})),
    ...builtIn.map(({article,...item})=>({...item,note:routes.get('post/'+article)?.id}))
  ]
  for(const entry of [...works,...experiments])register(entry.id,entry.app||entry)
  return {routes,posts,applications,films,works,experiments}
}
