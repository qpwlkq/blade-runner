import {$,$$,icon,nav,btn,tabKeys,soundSetup,chime} from './common.js'
import {events,pad,asides} from './history.js'
import {boardSlot,boardSource,bindBoard} from './replay.js'
import {theater} from './theater.js'
import {metro} from './metro.js'
import {terminal,stations} from './terminal.js'
import {foyer} from './foyer.js'
const modes={theater,metro,terminal,foyer},start=document.documentElement.dataset.mode
const embedded=window.self!==window.top
document.documentElement.classList.toggle('embedded',embedded)
$('.backBlog').innerHTML=icon('arrow-narrow-left')+'<span>回博客</span>'
$('#openFull').innerHTML=icon('external-link')+'<span>独立打开</span>'
if(embedded){
 const brand=$('.brand')
 brand.target='_blank';brand.rel='noopener noreferrer';brand.title='打开三种读法'
 brand.setAttribute('aria-label','AI 纪年，打开三种读法')
}
const state={foyer:[],theater:['deep-blue'],metro:['transformer','all'],terminal:['eliza','talk']}
const sheet=$('#sheet'),body=$('#sbody'),scene=$('#scene')
let stopReplay,active=null,current,modalPage='',openedFromIndex=false,query='',beforeFocus=null
$('nav').innerHTML=nav.map(([id,label,symbol])=>`<a href="#${id}" data-mode="${id}">${icon(symbol)}${label}</a>`).join('')
$('#openIndex .searchicon').innerHTML=icon('search')
$('#openIndex').setAttribute('aria-label','事件索引')
$('#openIndex').title='事件索引  /'
soundSetup()
function remember(...values){
 state[active]=values
 const next='#'+[active,...values].join('/')
 $('#openFull').href=next
 if(!embedded&&location.hash!==next)try{history.replaceState(null,'',next)}catch{}
}
function go(id,...route){
 if(!Object.hasOwn(modes,id))id=start
 if(sheet.open)sheet.close()
 current?.destroy()
 current=null
 active=id
 document.documentElement.dataset.mode=id
 document.querySelector('[name="theme-color"]').content=id==='metro'?'#f3f1e8':id==='terminal'?'#0c0f0e':'#090a0c'
 $('.embeddedMode').textContent=nav.find(a=>a[0]===id)?.[1]||'三种读法'
 document.title=(id==='foyer'?'三种读法':nav.find(a=>a[0]===id)[1])+' · AI 纪年 · Winston Qin'
 $$('nav a').forEach(a=>a.dataset.mode===id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 const values=route[0]?route:state[id]
 scene.replaceChildren()
 window.scrollTo(0,0)
 current=modes[id](scene,values,{remember,detail:(i)=>details(i,false),index:openIndex,go,
  panel(title,ic,content){modalPage='custom';display(top(title,ic)+content)},close:()=>sheet.close(),
  isPaused:()=>sheet.open||document.hidden})
}
function readHash(){
 const [id,...args]=location.hash.slice(1).split('/')
 go(id||start,...args)
}
function visit(name,...args){
 const next='#'+[name,...args].join('/')
 if(location.hash!==next)try{history.pushState(null,'',next)}catch{}
 go(name,...args);chime('click')
}
for(const a of $$('#mast a[data-mode]'))a.onclick=e=>{
 if(a.target==='_blank'||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 const name=a.dataset.mode
 if(active===name)return
 visit(name)
}
window.addEventListener('popstate',readHash)
function display(inner){
 stopReplay?.();stopReplay=undefined
 body.innerHTML=inner
 if(!sheet.open){
  beforeFocus=document.activeElement
  sheet.showModal()
  current?.pause?.()
 }
 body.querySelector('[data-dismiss]').onclick=()=>sheet.close()
 body.querySelector('.panelScroll').scrollTop=0
 body.querySelector('[data-dismiss]').focus({preventScroll:true})
}
const top=(s,code)=>`<div class="panelTop"><h2 id="sheet-title">${icon(code)}${s}</h2>${btn('关闭','x','data-dismiss')}</div>`
const normalize=t=>t.toLowerCase().replace(/[\s·.：、，—_–-]/g,'')
function openIndex(keep=false){
 modalPage='index'
 if(keep!==true)query=''
 display(top('事件索引','list-search')+`<label class="lookup">${icon('search')}<input type="search" aria-label="搜索年份、事件或人物" placeholder="搜索年份、事件或人物" autocomplete="off"></label>
 <div class="hitcount" role="status"></div><div class="panelScroll"><ul class="hits"></ul></div>`)
 const input=$('.lookup input')
 function fill(){
  query=input.value
  const k=normalize(query)
  const hits=events.filter(v=>normalize([v.year,v.name,v.en,v.title,v.tags,v.intro,v.story,v.insight,v.credit,asides[v.id]?.tags,asides[v.id]?.title,asides[v.id]?.text].join(' ')).includes(k))
  $('.hitcount').textContent=hits.length+' 个节点  ·  1950 — 2026'
  $('.hits').innerHTML=hits.map(e=>`<li><button data-i="${e.i}"><time>${e.year}</time><span><strong>${e.name}</strong><small>${e.title}</small></span>${icon('chevron-right')}</button></li>`).join('')||'<li class="empty">没有找到相关事件。<button id="clearSearch">显示全部</button></li>'
  $('.panelScroll').scrollTop=0
  for(const b of $$('.hits [data-i]'))b.onclick=()=>details(Number(b.dataset.i),true)
  if($('#clearSearch'))$('#clearSearch').onclick=()=>{input.value='';fill();input.focus()}
 }
 input.value=query;input.oninput=fill;fill()
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();$('.hits [data-i]')?.click()}}
 input.focus({preventScroll:true})
}
function details(i,back=false){
 if(!events[i])return
 const e=events[i],aside=asides[e.id]
 modalPage='event';openedFromIndex=back
 display(top('事件档案','book-2')+`<div class="panelScroll eventPage">
  <div class="yearSmall">${e.year} &nbsp; / &nbsp; ${e.name}</div>
  <h3>${e.title}</h3><p class="lead">${e.intro}</p>
  ${boardSlot(e)}<p class="strike">${e.story}</p><p>${e.insight}</p>
  ${aside?`<aside class="bridge"><time>${aside.period}</time><h4>${aside.title}</h4><p>${aside.text}</p></aside>`:''}
  <small class="refName">资料来源</small>
  <a class="source" rel="noopener noreferrer" target="_blank" href="${e.url}"><span>${e.credit}</span>${icon('arrow-up-right')}</a>${boardSource(e)}
  ${aside?`<a class="source extra" target="_blank" rel="noopener noreferrer" href="${aside.url}"><span>${aside.credit}</span>${icon('arrow-up-right')}</a>`:''}
  <div class="eventGo">${nav.filter(([v])=>(back||active!==v||active==='terminal'&&state.terminal[0]!==e.id)&&(v!=='terminal'||stations.some(z=>z.id===e.id))).map(([v,t,ic])=>`<button data-go="${v}">${icon(ic)}${v==='theater'?'看这一幕':v==='metro'?'在地图定位':'连线这台机器'}</button>`).join('')}<button data-index>${icon('list-search')}${back?'返回索引':'事件索引'}</button></div>
 </div><div class="sheetNav"><button data-jump="-1" ${i===0?'disabled':''}>${icon('arrow-left')}上一件</button><span>${pad(1+i)} / ${events.length}</span><button data-jump="1" ${i===events.length-1?'disabled':''}>下一件${icon('arrow-right')}</button></div>`)
 stopReplay=bindBoard(e)
 for(const a of $$('[data-jump]'))a.onclick=()=>{
  const j=i+Number(a.dataset.jump)
  if(!back&&current?.reveal)current.reveal(j)
  details(j,back)
  const next=$('[data-jump="'+a.dataset.jump+'"]');if(!next.disabled)next.focus({preventScroll:true})
 }
 $('[data-index]').onclick=()=>openIndex(back)
 for(const a of $$('[data-go]')){
  const name=a.dataset.go,option=name==='terminal'?state.terminal[1]:'all'
  if(embedded&&name!==active){
   const link=document.createElement('a')
   link.href='#'+[name,e.id,option].join('/');link.rel='noopener noreferrer';link.target='_blank'
   link.title='在新窗口打开';link.innerHTML=a.innerHTML+icon('arrow-up-right');a.replaceWith(link)
  }else a.onclick=()=>{sheet.close();if(embedded)go(name,e.id,option);else visit(name,e.id,option)}
 }
}
$('#openIndex').onclick=()=>openIndex()
sheet.addEventListener('click',e=>{
 if(e.target!==sheet)return
 const b=sheet.getBoundingClientRect()
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)sheet.close()
})
sheet.addEventListener('close',()=>{
 if(sheet.open)return
 stopReplay?.();stopReplay=undefined
 beforeFocus?.focus?.({preventScroll:true});current?.resume?.()
})
document.addEventListener('visibilitychange',()=>document.hidden?current?.pause?.():current?.resume?.())
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&sheet.open&&modalPage==='event'&&openedFromIndex){e.preventDefault();openIndex(true);return}
 if(tabKeys(e))return
 if(sheet.open){
  if(modalPage==='event'&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();$('[data-jump="'+(e.key==='ArrowRight'?1:-1)+'"]')?.click()
  }
  return
 }
 if(e.key==='/'){e.preventDefault();openIndex();return}
 if(e.key==='Escape'&&!embedded&&active!=='foyer'){e.preventDefault();$('.brand').click();return}
 current?.keys?.(e)
})
readHash()
