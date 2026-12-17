import {collectionPage,poster,escape} from '../src/collection.js'
import city from '../media/lab-story.webp'
import sunset from '../media/lab-last-light.webp'
import wind from '../media/lab-wind.webp'
import instruments from '../media/lab-bench.webp'
import {mount as bench} from './bench.js'
import {mount as story} from './future.js'
import {mount as webpage} from './webpage.js'
import './bench.css'
import './future.css'
import './catalog.css'

const rail=`<div class="lab-rail">
  <a id="show-directory">全部实验</a>
  <div class="lab-now"><em hidden>草稿</em><span></span></div>
  <div class="lab-browse"><a id="back-lab" aria-label="上一个实验"></a><span id="lab-count"></span><a id="next-lab" aria-label="下一个实验"></a></div>
</div>`
const cabinet={kind:'bench',slug:'bench',title:'柜中实验',description:'碰一碰日心仪、水母和画摆。'}
const order=list=>[...list.filter(e=>!e.draft),cabinet,...list.filter(e=>e.draft)]
const pad=n=>String(n).padStart(2,'0')
const q=s=>document.querySelector(s)

// The standalone archive and the building use the same directory and exhibits.
// Only the archive needs a path back to the main document.
export function createLab({icon,cue,standalone=false}){
 const roomURL=standalone?'../index.html#lab':'#lab'
 const url=e=>(standalone?'#':'#lab/')+e.slug
 const base=standalone?'':'./lab/'
 function cover(entry){
   if(entry===cabinet)return instruments
   if(/^cover-[a-f0-9]{24}\.(?:webp|jpg)$/.test(entry.cover))return base+entry.cover
   if(entry.kind==='story')return entry.rounds?.length>1?city:sunset
   return wind
 }
 let entries=order(Array.isArray(window.Experiments)?window.Experiments:[])
 const find=slug=>entries.find(e=>e.slug===slug)

 // An open tab can outlive a deployment. Recheck lists in the background,
 // and resolve missing deep links before falling back to a different page.
 let pending,visit=0
 async function latest(){
   const controller=new AbortController()
   const timer=setTimeout(()=>controller.abort(),10000)
   try{
     const path=base+'catalog.js'
     const response=await fetch(path+'?refresh='+Date.now(),{cache:'no-store',signal:controller.signal})
     if(!response.ok)return null
     // Read the JSON payload written by pack() without executing a fetched script.
     const match=(await response.text()).match(/^window\.Experiments = (\[.*\]);\s*$/s)
     const list=match&&JSON.parse(match[1])
     return Array.isArray(list)&&list.every(e=>e&&typeof e.slug==='string')?list:null
   }catch{return null}
   finally{clearTimeout(timer)}
 }
 function listen(render,notice){
   function navigate(resuming=false){
     const ticket=++visit,hash=location.hash
     const [space,slug]=standalone?['lab',hash.slice(1).split('/')[0]]:hash.slice(1).split('/')
     const listing=slug==='catalog'||(!standalone&&!slug)
     const lookup=space==='lab'&&slug&&!listing&&!find(slug)&&!['wind','flight'].includes(slug)
     if(!resuming&&!lookup)render()
     if(space!=='lab'||(!listing&&!lookup))return
     if(location.protocol==='file:'){
       if(lookup)render()
       return
     }
     if(!pending)pending=latest().finally(()=>{pending=null})
     pending.then(list=>{
       if(visit!==ticket||location.hash!==hash)return
       const changed=list&&JSON.stringify(list)!==JSON.stringify(window.Experiments)
       if(changed){
         window.Experiments=list
         entries=order(list)
       }
       if(lookup||changed)render(true)
       if(lookup&&!find(slug))notice(list?'这个实验尚未公开或已下架':'实验目录加载失败，请稍后重试')
     })
   }
   window.addEventListener('hashchange',()=>navigate())
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)navigate(true)})
   navigate()
 }
 function catalog(){
   const items=entries.map(entry=>{
     const {title,description,draft,kind}=entry
     return {title,description,draft,href:url(entry),src:cover(entry),kind:kind==='story'?1:entry===cabinet?2:3}
   })
   return collectionPage({icon,noun:'实验',back:roomURL,room:'风洞',listID:'directory-list',
     filters:['故事','展台','互动'],items})
 }
 function room(){
   // The first published item leads the room. The built-in bench always precedes drafts.
   const links=entries.map((item,i)=>{
     const title=escape(item.title), description=escape(item.description)
     return '<a class="'+(i===0?'lab-feature':'lab-row')+'" href="'+escape(url(item))+'" title="'+title+'">'+
       poster({src:cover(item),draft:item.draft},icon,i>=4)+
       '<span class="lab-caption"><span>'+title+'</span>'+(description?'<small>'+description+'</small>':'')+'</span>'+
       icon['arrow-up-right']+'</a>'
   }).join('')
   return '<div class="lab-menu"><div class="lab-heading">'+
     '<div class="room-index"><span>02</span>风洞</div><h1 id="title" tabindex="-1">实验室</h1>'+
     '<a class="back" id="show-directory" href="#lab/catalog">'+icon['layout-grid']+'全部实验</a>'+
     '</div><div class="lab-links">'+links+'</div></div>'
 }
 function mount(entry,focus,reduced){
   q('#rail').innerHTML=rail
   const menu=q('#show-directory')
   menu.href=standalone?'#catalog':'#lab/catalog'
   menu.innerHTML=icon['layout-grid']+'全部实验'
   const i=entries.indexOf(entry)
   q('#lab-count').textContent=pad(i+1)+' / '+pad(entries.length)
   for(const [id,offset] of [['#back-lab',-1],['#next-lab',1]]){
     const e=entries[(i+entries.length+offset)%entries.length]
     const link=q(id)
     link.href=url(e)
     link.title=e.title
     link.setAttribute('aria-label',link.getAttribute('aria-label')+'，'+e.title)
     link.innerHTML=icon[offset<0?'arrow-narrow-left':'arrow-narrow-right']
   }
   q('.lab-now span').textContent=entry.title
   q('.lab-now em').hidden=!entry.draft
   if(!standalone){
     const back=document.createElement('a')
     back.className='back lab-return'
     back.href=roomURL
     back.innerHTML=icon['arrow-narrow-left']+'回到风洞'
     q('.lab-rail').prepend(back)
   }
   const pane=document.createElement('div')
   pane.className='lab-pane mode-'+(entry.kind==='story'?'future':entry.kind)
   q('#lab-stage').replaceChildren(pane)
   const render=entry===cabinet?bench:entry.kind==='story'?story:webpage
   const view=render(pane,{entry,reduced,focus,icon,cue,href:url(entry),base})
   let moving=!reduced
   const sync=()=>view.pause?.(document.hidden||(entry!==cabinet&&!moving))
   document.addEventListener('visibilitychange',sync)
   return {
     focus:view.focus,
     motion(v){moving=v;sync()},
     destroy(){document.removeEventListener('visibilitychange',sync);view.destroy()}
   }
 }
 return {room,mount,find,catalog,listen,get first(){return entries[0]}}
}
