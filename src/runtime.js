// Both shells use this store. A failed or late refresh must never erase an open view.
import {buildCatalog,feeds,readFeed,recoverFeed} from './catalog.js'

const preview=location.hostname==='127.0.0.1'&&location.pathname.startsWith('/site/')
const data={},unavailable=new Set(),pending=new Map()
const make=values=>buildCatalog(values,{preview})
function initialCatalog(){
  for(const [name,{key}] of Object.entries(feeds)){
    if(Array.isArray(window[key]))data[name]=window[key]
    else unavailable.add(name)
  }
  try{return make(data)}
  catch{
    // A malformed feed must not stop unrelated spaces opening.
    for(const name of Object.keys(data)){
      try{make({[name]:data[name]})}
      catch{unavailable.add(name);data[name]=recoverFeed(name,data[name])}
    }
    return make(data)
  }
}
export let site=initialCatalog()
export const storyFor=slug=>site.routes.get('post/'+slug)

function latest(name,standalone){
  if(pending.has(name))return pending.get(name)
  const task=(async()=>{
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),10000)
    try{
      const path=(standalone?'../':'./')+feeds[name].file
      const res=await fetch(path+'?refresh='+Date.now(),{cache:'no-store',signal:controller.signal})
      if(!res.ok)return null
      return readFeed(name,await res.text())
    }catch{return null}
    finally{clearTimeout(timeout)}
  })().finally(()=>pending.delete(name))
  pending.set(name,task)
  return task
}

function apply(name,values){
  if(!values)return false
  if(JSON.stringify(values)===JSON.stringify(data[name])){
    unavailable.delete(name)
    return false
  }
  try{
    const next=make({...data,[name]:values})
    data[name]=values
    window[feeds[name].key]=values
    site=next
    unavailable.delete(name)
    return true
  }catch{return false}
}
const directories={lab:['labs'],'lab/catalog':['labs'],journal:['writing'],works:['writing','films'],collection:['writing','films']}
const detail={lab:'labs',post:'writing',work:'writing',film:'films'}
let recover
export const recoverExperiment=entry=>recover?.(entry)

// Resolve links with the last known good index immediately. Update only the affected
// directory, never reload a running experiment or lose the reader's position.
export function listen(draw,notice,standalone=false){
  let visit=0
  const exit=document.querySelector('.site-escape')
  function render(refresh=false){
    try{
      draw(refresh)
      exit.hidden=true
    }catch(error){
      console.error('页面载入失败',error)
      exit.hidden=false
      notice('此页暂时无法打开，可从全站目录继续浏览')
    }
  }
  const remote=location.protocol!=='file:'
  const current=()=>standalone?'lab/'+location.hash.slice(1):location.hash.slice(1)
  const active=(ticket,hash)=>ticket===visit&&hash===location.hash
  async function navigate(resuming=false){
    const ticket=++visit,hash=location.hash,id=current()
    const [space,slug]=id.split('/')
    const listing=Object.hasOwn(directories,id)?directories[id]:null
    const lookup=!listing&&slug&&Object.hasOwn(detail,space)&&!site.routes.has(space+'/'+slug)&&
      !(space==='lab'&&['wind','flight'].includes(slug))
    if(!resuming)render()
    if(!listing&&!lookup)return
    const names=listing||[detail[space]]
    const updates=remote?await Promise.all(names.map(name=>latest(name,standalone))):[]
    if(!active(ticket,hash))return
    let changed=false
    for(const [i,rows] of updates.entries())changed=apply(names[i],rows)||changed
    if(changed)render(true)
    if(names.some(name=>unavailable.has(name)))notice('部分目录未能载入，可打开全站目录')
    else if(lookup&&!site.routes.has(space+'/'+slug))notice('这项内容尚未公开或已下架')
  }
  recover=async entry=>{
    if(!remote)return false
    const ticket=visit,hash=location.hash
    const rows=await latest('labs',standalone)
    if(!active(ticket,hash))return false
    const changed=apply('labs',rows)
    if(!changed||site.routes.get(entry.id)?.file===entry.file)return false
    render(true)
    return true
  }
  window.addEventListener('hashchange',()=>navigate())
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)navigate(true)})
  window.addEventListener('pageshow',e=>{if(e.persisted)navigate(true)})
  navigate()
}
