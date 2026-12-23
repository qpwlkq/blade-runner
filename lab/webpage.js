import {recoverExperiment} from '../src/runtime.js'
import {hostedLab,labURL} from '../src/hosted-labs.js'
// An imported document runs in a sandbox without access to the editor or site storage.
const policy="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src blob: data:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'"
const sources=window.LabSources=new Map()
// In a new sandbox, the child can receive its viewport after parsing and
// never get a native resize event. Give responsive imports one layout pass.
const firstLayout='<script>addEventListener("DOMContentLoaded",()=>{requestAnimationFrame(function measure(){if(!innerWidth||!innerHeight)return requestAnimationFrame(measure);dispatchEvent(new Event("resize"))})},{once:true})<\/script>'
function read(file,base){
 if(sources.has(file))return Promise.resolve(sources.get(file))
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=base+file
  const fail=()=>{clearTimeout(timer);script.remove();reject()}
  const timer=setTimeout(fail,25000)
  script.onload=()=>{clearTimeout(timer);script.remove();sources.has(file)?resolve(sources.get(file)):reject()}
  script.onerror=fail
  document.head.append(script)
 })
}
export function mount(host,{entry,icon,base=''}){
 let cancelled=false,observer,tick
 function description(text){
   host.innerHTML='<div class="lab-description"><h1></h1><p></p></div>'
   host.querySelector('h1').textContent=entry.title
   host.querySelector('p').textContent=text
 }
 const local=hostedLab(entry)
 if(local){
   // The URL comes from our allowlist, not the author. No same-origin,
   // parent navigation or storage privileges. Citations can open a new tab.
   const frame=document.createElement('iframe')
   frame.title=entry.title
   // Only the listed planet app can save a photograph or an offline letter.
   const downloads=local.downloads?' allow-downloads':''
   frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox'+downloads)
   frame.setAttribute('referrerpolicy','no-referrer')
   frame.src=labURL(local,base==='')
   host.classList.replace('mode-link','mode-html')
   host.classList.toggle('fit-stage',!!local.fitStage)
   host.replaceChildren(frame)
 }else if(entry.kind==='link'){
   description(entry.description||(entry.url?'前往独立页面体验这项实验。':'请先在写作台填写网址。'))
   if(entry.url){
    const open=document.createElement('a')
    open.innerHTML='打开实验 '+icon['arrow-up-right']
    open.href=entry.url;open.target='_blank';open.rel='noopener noreferrer'
    const origin=document.createElement('small')
    origin.textContent=new URL(entry.url).hostname
    host.firstChild.append(open,origin)
   }
 }else if(entry.file){
   function load(){
     description('正在打开实验…')
     read(entry.file,base).then(source=>{
      if(cancelled)return
      const frame=document.createElement('iframe')
      frame.title=entry.title
      frame.setAttribute('sandbox','allow-scripts')
      frame.setAttribute('referrerpolicy','no-referrer')
      host.replaceChildren(frame)
      // Never run the import while its surface is hidden or still being attached.
      observer=new ResizeObserver(()=>{
        if(tick||!frame.clientWidth||!frame.clientHeight)return
        tick=requestAnimationFrame(()=>{
          tick=0
          if(cancelled||!frame.clientWidth||!frame.clientHeight)return
          observer.disconnect()
          frame.srcdoc='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><style>*{scrollbar-width:none}*::-webkit-scrollbar{display:none;width:0;height:0}</style>'+firstLayout+source
        })
      })
      observer.observe(frame)
     }).catch(async()=>{
       if(cancelled)return
       const restored=await recoverExperiment(entry)
       if(restored||cancelled)return
       description('实验暂时无法载入，可以重试或返回全部实验。')
       const retry=document.createElement('button')
       retry.textContent='重新载入'
       retry.type='button'
       retry.onclick=load
       host.firstChild.append(retry)
     })
   }
   load()
 }else description('请先在写作台选择一个独立网页。')
 return {destroy(){cancelled=true;observer?.disconnect();cancelAnimationFrame(tick);host.replaceChildren()}}
}
