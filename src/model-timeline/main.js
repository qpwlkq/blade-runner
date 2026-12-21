import {qs,qa,get,records,makers,years,groups,snapshot,esc,ico,btn,brand,entry,date,company,family,isMatch,rank,csvData} from './core.js'
import {timeline} from './timeline.js'

const html=document.documentElement,root=qs('#stage'),sheet=qs('#sheet')
const embedded=window.self!==window.top
const start=get('opus-47')||records.at(-1)
let active=start,modalAction=null,pickKeys=null,lastFocus,timer
html.classList.toggle('embedded',embedded)
qs('.mast').innerHTML=`<button class="wordmark" data-act="about" aria-label="模型发布年表，查看收录说明"><i class="glyph" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i><strong>模型发布年表</strong><small>${years[0]} — ${years.at(-1)}</small></button>
<div class="top-actions"><button type="button" class="lookup" data-act="find" aria-keyshortcuts="/" aria-label="查找模型">${ico('search')}<span>查找模型</span><kbd>/</kbd></button>
${btn('about','info-circle','收录说明与数据下载','about')}
${embedded?`<a class="site-link" id="openFull" target="_blank" rel="noopener noreferrer" title="独立打开当前年表">${ico('external-link')}独立打开</a>`:`<a class="site-link backBlog" href="../../index.html#home" title="回到亮着的窗">${ico('arrow-narrow-left')}回博客</a>`}</div>`
const view=timeline({root,picker,detail,show:choose,onRangeChange:continuous=>remember(true,continuous)})
const path=e=>'#timeline/'+e.id
// Only the top-level page owns browser history. The lab keeps its own route.
function remember(replace,drag=false,open=''){
 clearTimeout(timer)
 const range=view.range()
 const hash=path(active)+range+(open?(range?'&':'?')+open+'=1':'')
 if(embedded){qs('#openFull').setAttribute('href',hash);return}
 const write=()=>{
  if(location.hash===hash)return
  try{history[replace?'replaceState':'pushState'](null,'',hash)}
  catch{if(replace)location.replace(hash);else location.hash=hash}
 }
 if(drag)timer=setTimeout(write,140)
 else write()
}
function show(e,params,open=''){
 if(sheet.open)close(false)
 active=e
 view.draw(e,{manual:!params,params})
 qs('#announce').textContent=e.name+' '+e.date
 document.title=e.name+' · 模型发布年表 · Winston Qin'
 remember(!!params,false,open)
}
function restore(){
 const [route,search]=location.hash.slice(1).split('?')
 const [name,id]=route.split('/')
 const params=new URLSearchParams(search)
 const model=name==='timeline'&&get(id)
 const open=model&&params.has('read')?'read':params.has('about')?'about':''
 show(model||start,params,open)
 if(open==='read')detail(model)
 else if(open==='about')about()
}
function choose(e){show(e)}

function openSheet(mark,cls,act,focus){
 if(!sheet.open){
  lastFocus=document.activeElement
  html.classList.add('dialog-on')
 }
 pickKeys=null;modalAction=act;sheet.className=cls;sheet.innerHTML=mark
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0
 ;(focus?qs(focus,sheet):qs('[data-act="close"]',sheet))?.focus({preventScroll:true})
}
function close(reset=true){
 if(!sheet.open)return
 if(reset)remember(true)
 sheet.close();html.classList.remove('dialog-on');modalAction=null;pickKeys=null
 if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})
 else root.focus({preventScroll:true})
}
const head=(title,icon='list-details')=>`<div class="sheet-head"><h2 id="dialog-name">${ico(icon)}${esc(title)}</h2>${btn('close','x','关闭','circle-btn')}</div>`
function picker({title,rows=records,select=choose,focus=active,query='',full=rows===records,filters=full,excluded,oldest=!full,subtitle=''}={}){
 const subset=excluded?rows.filter(e=>e!==excluded):rows
 const opts=(obj,v)=>`<option value="">${v}</option>`+Object.entries(obj).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')
 const controls=`<div class="searchbox">${ico('search')}<input type="text" id="query" aria-label="搜索模型、时间或主题" aria-controls="matching-releases" placeholder="输入模型、日期或主题" autocomplete="off" spellcheck="false" value="${esc(query)}">${btn('clear','x','清空搜索','clear-btn')}</div>
 <div class="finder-controls">${filters?`<label><select aria-label="按机构筛选" id="byorg">${opts(Object.fromEntries(Object.entries(makers).map(([k,v])=>[k,v[0]])),'全部机构')}</select>${ico('chevron-down')}</label><label><select id="byyear" aria-label="按年份筛选">${opts(Object.fromEntries(years.map(y=>['Y'+y,y]).reverse()),'全部年份')}</select>${ico('chevron-down')}</label><label><select aria-label="按类型筛选" id="bykind">${opts(Object.fromEntries(Object.keys(groups).map(k=>[k,k])),'全部类型')}</select>${ico('chevron-down')}</label>`:`<span class="subline">${esc(subtitle||'按发布日期排列')}</span>`}
 <button data-act="order" class="order" aria-label="切换排序"></button></div>`
 const suggest=full?`<div class="suggest">${['GPT-1','Opus','Sol','DeepSeek R1','Gemini'].map(x=>`<button data-act="hint:${x}">${x}</button>`).join('')}</div>`:''
 openSheet(head(title||'查找模型','search')+controls+suggest+`<div class="find-count"><span role="status" id="hits"></span><button data-act="reset">重置条件</button></div><div class="result-list" id="matching-releases"></div>`,'finder',act,'#query')
 const input=qs('#query'),list=qs('.result-list',sheet),org=qs('#byorg'),yr=qs('#byyear'),kind=qs('#bykind')
 let hits=[],index=-1
 function render(){
  const q=input.value.trim()
  hits=subset.filter(e=>(!org?.value||e.org===org.value)&&(!yr?.value||'Y'+e.year===yr.value)&&(!kind?.value||groups[kind.value].includes(e.kind))&&isMatch(e,q))
  hits.sort((a,b)=>(q?rank(b,q)-rank(a,q):0)||(a.t-b.t)*(oldest?1:-1)||a.i-b.i)
  qs('#hits').textContent=hits.length+' 条记录'
  qs('.order').innerHTML=ico('arrows-up-down')+(oldest?'最早优先':'最新优先')
  qs('.clear-btn').hidden=!q
  qs('[data-act=reset]').hidden=!(q||org?.value||yr?.value||kind?.value)
  list.innerHTML=hits.map(e=>entry(e,'pick:'+e.id,e===focus?'chosen':'')).join('')||`<div class="zero"><b>没有匹配的发布记录</b><span>试试缩短型号名称，或清除筛选条件。</span><button class="solid" data-act="reset">显示全部</button></div>`
  index=-1;list.scrollTop=0
  input.removeAttribute('aria-activedescendant')
 }
 function act(what,key){
  if(what==='pick'){const e=get(key);close();select(e);return}
  if(what==='order')oldest=!oldest
  if(what==='reset')for(const s of qa('select',sheet))s.value=''
  if(['hint','reset','clear'].includes(what)){input.value=what==='hint'?key:'';input.focus()}
  render()
 }
 input.oninput=render
 for(const s of qa('select',sheet))s.onchange=render
 pickKeys=ev=>{
  if(ev.target!==input||ev.isComposing||!hits.length)return
  if(ev.key==='Enter'){ev.preventDefault();act('pick',hits[Math.max(0,index)].id)}
  else if(['ArrowDown','ArrowUp'].includes(ev.key)){
   ev.preventDefault();if(index>=0)list.children[index].classList.remove('pointed')
   index=(index+(ev.key==='ArrowDown'?1:index<0?0:-1)+hits.length)%hits.length
   const b=list.children[index]; b.classList.add('pointed');b.id='option-'+index
   b.scrollIntoView({block:'nearest'});input.setAttribute('aria-activedescendant',b.id)
  }
 }
 render()
}
function lineList(e,select){
 let list=family(e),label=e.line+' 系列'
 if(list.length<2){list=company(e);label=e.orgName+' 发布记录'}
 picker({title:label,rows:list,focus:e,select})
}
function releaseText(e){
 return `<div class="detail-top">${brand(e)}<time>${date(e)}</time></div>
 <h2 class="dt-title">${esc(e.name)}</h2>
 <div class="types"><span>${esc(e.kind)}</span><span>${esc(e.tag)}</span><span>${esc(e.line)}</span></div>
 <p class="dt-lead">${esc(e.lead)}</p><p class="dt-body">${esc(e.body)}</p>
 <a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer" class="evidence">${ico('file-text')}<span>查看原始资料<small>${new URL(e.url).hostname}　·　${e.date}</small></span>${ico('arrow-up-right')}</a>`
}
function detail(e){
 const same=records.filter(r=>r.t===e.t&&r!==e)
 const series=family(e),group=series.length>1?series:company(e),pos=group.indexOf(e)
 const prev=group[pos-1],next=group[pos+1]
 const near=[prev,next].map((r,i)=>r?`<button data-act="detail:${r.id}"><small>${i?'下一条':'上一条'} · ${date(r)}</small><strong>${esc(r.name)}</strong></button>`:`<div class="empty-dir">已到${i?'末尾':'开头'}</div>`).join('')
 openSheet(head('发布档案','book-2')+`<div class="paper-scroll">
 ${releaseText(e)}
 <div class="dt-group"><button data-act="series:${e.id}">${series.length>1?esc(e.line)+' 系列':e.orgName+' 发布记录'} · ${group.length} ${ico('chevron-right')}</button>${same.length?`<button data-act="same:${e.id}">同日另有 ${same.length} 条 ${ico('chevron-right')}</button>`:''}</div>
 <div class="near">${near}</div></div>
 <div class="detail-foot">
 ${embedded?`<a class="outline" target="_blank" rel="noopener noreferrer" href="${path(e)}?read=1">${ico('external-link')}独立打开</a>`:`<button class="outline" data-act="copy">${ico('link')}复制档案链接</button>`}
 <button data-act="viewitem" class="solid">${ico('chart-gantt')}定位到年表</button></div>`,'detail',(what,key)=>{
  if(what==='detail')return detail(get(key))
  if(what==='series')return lineList(e,detail)
  if(what==='same')return picker({title:date(e)+' 同日发布',rows:[e,...same],select:detail,focus:e})
  if(what==='copy')return copyLink(e)
  if(what==='viewitem')choose(e)
 })
}
async function copyLink(e){
 const link=new URL(path(e)+'?read=1',location.href).href
 const button=qs('[data-act="copy"]',sheet)
 try{
  await navigator.clipboard.writeText(link)
  button.innerHTML=ico('check')+'链接已复制'
 }catch{
  if(!button.isConnected)return
  openSheet(head('复制档案链接','link')+`<div class="paper-scroll"><input aria-label="档案链接" readonly class="link-value" value="${esc(link)}"></div>
   <div class="detail-foot"><button class="solid" data-act="return">返回档案</button></div>`,'detail',()=>detail(e),'.link-value')
  qs('.link-value').select()
 }
}
function about(){
 openSheet(head('关于这份年表','info-circle')+`<div class="paper-scroll">
 <h2 class="dt-title">模型发布年表</h2>
 <div class="scope"><b>${records.length}</b> 条记录 <b>${Object.keys(makers).length}</b> 个团队与品牌</div>
 <p>从 2018 年的 GPT-1 论文开始，选录截至 ${snapshot.replaceAll('-','.')} 的语言、推理和多模态模型，兼收部分编程、语音与图像分支。</p>
 <h3>怎样读年表？</h3><p>横向拖动浏览日期，点年份或切换时间范围。数字加号表示这里还有相邻的发布记录。点左侧机构名可查看该团队的全部收录。</p>
 <h3>同一款模型为什么出现多次？</h3><p>每条代表一次公开事件。论文、预览、开放权重、正式发布和接口上线可能分别发生。同批尺寸有时合并，日期按原文或注明平台的日志记录。选录数量不代表各家的发布总量。</p>
 <h3>原始资料</h3><p>点「阅读档案」可查阅原始公告、论文或开发日志。统一日志可按年月日查阅。价格、开放范围和授权均采用当时口径。</p>
 <div class="keys"><kbd>/</kbd> 查找　<kbd>←</kbd><kbd>→</kbd> 翻页　<kbd>+</kbd><kbd>−</kbd> 缩放　<kbd>Esc</kbd> 关闭</div></div>
 <div class="detail-foot">${embedded?`<a class="solid" href="${path(active)}?about=1" target="_blank" rel="noopener noreferrer">${ico('external-link')}在独立页下载 CSV</a>`:`<button class="solid" data-act="csv">${ico('download')}下载 ${records.length} 条记录 · CSV</button>`}</div>`,'detail info',what=>{
  if(what!=='csv')return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csvData(records)],{type:'text/csv;charset=utf-8'}))
  a.download='模型发布记录.csv'
  sheet.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),12000)
 })
}
sheet.oncancel=ev=>{ev.preventDefault();close()}
sheet.addEventListener('click',ev=>{
 if(ev.target!==sheet)return
 const r=sheet.getBoundingClientRect()
 if(ev.clientX<r.left||ev.clientY<r.top||ev.clientX>r.right||ev.clientY>r.bottom)close()
})
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]')
 if(!b||b.disabled)return
 const [what,key]=b.dataset.act.split(':')
 if(what==='close')return close()
 if(sheet.open)return modalAction?.(what,key)
 if(what==='about')return about()
 if(what==='find')return picker()
 if(what==='detail')return detail(active)
 if(what==='series')return lineList(active)
 view.action(what,key)
})
document.addEventListener('keydown',ev=>{
 if(sheet.open){pickKeys?.(ev);return}
 if(ev.metaKey||ev.ctrlKey||ev.altKey||ev.isComposing||/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName))return
 if(ev.key==='/'){ev.preventDefault();picker();return}
 if((ev.key===' '||ev.key==='Enter')&&ev.target.closest('button,a'))return
 view.keys(ev)
})
window.addEventListener('hashchange',restore)
restore()
