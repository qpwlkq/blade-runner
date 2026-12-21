export const $=s=>document.querySelector(s)
export const $$=s=>Array.from(document.querySelectorAll(s))
export const cap=(x,a,b)=>Math.max(a,Math.min(b,x))
export const reduced=matchMedia('(prefers-reduced-motion:reduce)')
export const cabinetImage=terminalPhoto
const icons=iconSource
export function icon(id){return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]||''}</svg>`}
export const nav=[['theater','时间剧场','aperture'],['metro','技术地铁','route'],['terminal','跨时终端','terminal-2']]
export function btn(text,symbol,extra=''){return `<button type="button" aria-label="${text}" title="${text}" ${extra}>${icon(symbol)}</button>`}
export const listen=(target,type,handler,options)=>{target.addEventListener(type,handler,options);return ()=>target.removeEventListener(type,handler,options)}
export const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
export function mathColor(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
let ctx=null,active=false
export function chime(note='time',index=0){
 if(!active||!ctx||document.hidden)return
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 const f=[220,247,293.66,329.63,392,440,493.88,587.33][index%8]||330
 const seq=note==='click'?[540]:note==='key'?[98]:note==='tube'?[185,277,370]:note==='bell'?[587.33,880]:[f,f*1.5]
 const start=ctx.currentTime
 seq.forEach((freq,i)=>{
  const o=ctx.createOscillator(),vol=ctx.createGain(),t=start+i*.11,short=['key','click'].includes(note)
  o.type=note==='key'?'square':note==='tube'?'triangle':'sine'
  o.frequency.setValueAtTime(freq,t)
  if(note==='key')o.frequency.exponentialRampToValueAtTime(48,t+.048)
  vol.gain.setValueAtTime(.0001,t);vol.gain.exponentialRampToValueAtTime(note==='key'?.012:.045,t+.009)
  vol.gain.exponentialRampToValueAtTime(.0001,t+(short?.09:1.25))
  o.connect(vol).connect(ctx.destination);o.start(t);o.stop(t+(short?.12:1.32))
 })
}
export function soundSetup(){
 const a=$('#sound')
 function paint(){
  a.innerHTML=icon(active?'volume':'volume-off')
  a.title=active?'关闭声音':'开启声音';a.setAttribute('aria-label',a.title);a.setAttribute('aria-pressed',String(active))
 }
 a.onclick=async()=>{
  try{
   ctx??=new (window.AudioContext||window.webkitAudioContext)()
   active=!active;paint()
   if(active){await ctx.resume();chime('bell')}else await ctx.suspend()
  }catch{active=false;paint();notify('当前浏览器无法播放声音')}
 }
 paint()
}
let to
export function notify(msg){const n=$('#notice');n.textContent=msg;n.classList.add('on');clearTimeout(to);to=setTimeout(()=>n.classList.remove('on'),2400)}
export function showLive(el,txt){if(el)el.textContent=txt}
export function tabKeys(e){
 return e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)
}
