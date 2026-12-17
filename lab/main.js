import {listen} from '../src/runtime.js'
import './base/app.css'
import '../src/collection.css'
import {activeFilter,attachCollection} from '../src/collection.js'
import {createSound} from './base/ambience.js'
import {createLab} from './navigation.js'

const q=s=>document.querySelector(s)
const stage=q('#lab-stage'),audio=q('#lab-sound'),sound=createSound()
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const lab=createLab({icon:ICONS,cue:()=>sound.cue('spot'),standalone:true})
let view,which,timer,enabled=false
function notice(s){
 const el=q('#lab-message')
 el.textContent=s;el.hidden=false
 clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,2000)
}
function soundLabel(){
 audio.innerHTML=ICONS[enabled?'volume':'volume-off']
 audio.title=(enabled?'关闭':'开启')+'环境声'
 audio.setAttribute('aria-label',audio.title)
 audio.setAttribute('aria-pressed',String(enabled))
}
audio.onclick=async()=>{
 enabled=!enabled
 soundLabel()
 try{await sound.enable(enabled);if(enabled)sound.cue('open')}
 catch{enabled=false;soundLabel();notice('当前浏览器无法播放环境声')}
}
function navigate(refresh=false){
 const [slug,focus]=location.hash.slice(1).split('/')
 const catalog=slug==='catalog'||Boolean(slug&&!lab.find(slug))
 const entry=catalog?null:lab.find(slug)||lab.first
 if(slug==='wind'||slug==='flight'){location.replace('../index.html#lab');return}
 if(entry===which&&!refresh){
   if(focus)view?.focus?.(focus)
   return
 }
 const last=which
 const updating=refresh&&catalog&&last===null
 const scroll=updating?window.scrollY:0
 const filter=updating?activeFilter():undefined
 view?.destroy()
 view=null
 which=entry
 document.body.classList.toggle('lab-collection',catalog)
 q('#rail').hidden=catalog
 if(catalog){
   document.title='全部实验 · 亮着的窗'
   stage.innerHTML=lab.catalog()
   attachCollection({filter})
 }else{
   document.title=entry.title+' · 实验室 · 亮着的窗'
   view=lab.mount(entry,focus,reduced.matches)
 }
 if(last!==undefined&&!updating){sound.cue('open');stage.focus({preventScroll:true})}
 window.scrollTo(0,scroll)
}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&location.hash==='#catalog')location.href='../index.html#lab'
})
history.scrollRestoration='manual'
soundLabel()
window.addEventListener('pagehide',e=>{if(!e.persisted)view?.destroy?.()})
listen(navigate,notice,true)
