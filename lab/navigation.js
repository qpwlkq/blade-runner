import {site} from '../src/runtime.js'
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
const pad=n=>String(n).padStart(2,'0')
const q=s=>document.querySelector(s)

// The standalone archive and the building use the same directory and exhibits.
// Only the archive needs a path back to the main document.
export function createLab({icon,cue,standalone=false}){
 const roomURL=standalone?'../index.html#lab':'#lab'
 const url=e=>(standalone?'#':'#lab/')+e.slug
 const base=standalone?'':'./lab/'
 function cover(entry){
   if(entry.kind==='bench')return instruments
   if(/^cover-[a-f0-9]{24}\.(?:webp|jpg)$/.test(entry.cover))return base+entry.cover
   if(entry.kind==='story')return entry.rounds?.length>1?city:sunset
   return wind
 }
 const find=slug=>site.routes.get('lab/'+slug)
 function catalog(){
   const items=site.experiments.map(entry=>{
     const {title,description,draft,kind}=entry
     return {title,description,draft,href:url(entry),src:cover(entry),kind:kind==='story'?1:entry.kind==='bench'?2:3}
   })
   return collectionPage({icon,noun:'实验',back:roomURL,room:'风洞',listID:'directory-list',
     directory:standalone?'../directory.html':'./directory.html',filters:['故事','展台','互动'],items})
 }
 function room(){
   // The first published item leads the room. The built-in bench always precedes drafts.
   const links=site.experiments.map((item,i)=>{
     const title=escape(item.title), description=escape(item.description),src=cover(item)
     // Inline art is already in the page. Decode it before the list scrolls into view.
     return '<a class="'+(i===0?'lab-feature':'lab-row')+'" href="'+escape(url(item))+'" title="'+title+'">'+
       poster({src,draft:item.draft},icon,i>=4&&!src.startsWith('data:'))+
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
   const entries=site.experiments,i=entries.indexOf(entry)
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
   const render=entry.kind==='bench'?bench:entry.kind==='story'?story:webpage
   const view=render(pane,{entry,reduced,focus,icon,cue,href:url(entry),base})
   let moving=!reduced
   const sync=()=>view.pause?.(document.hidden||(entry.kind!=='bench'&&!moving))
   document.addEventListener('visibilitychange',sync)
   return {
     focus:view.focus,
     motion(v){moving=v;sync()},
     destroy(){document.removeEventListener('visibilitychange',sync);view.destroy()}
   }
 }
 return {room,mount,find,catalog,get first(){return site.experiments[0]}}
}
