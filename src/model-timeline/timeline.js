import {qs,qa,records,makers,years,ico,btn,date,brand,logo,esc,clamp,family,small,pad,font,day,toISO,rMotion}from'./core.js'
import {add,first,end,fullSpan,ticks,tick,period,windowOf,pack}from'./scale.js'
import {stamp}from'./stamp.js'
const spans=[[1,'月'],[3,'季度'],[6,'半年'],[12,'全年'],[fullSpan,'全部']]
const lists=Object.fromEntries(Object.keys(makers).map(k=>[k,records.filter(e=>e.org===k)]))
const dateSpan=(start,stop)=>toISO(start).replaceAll('-','.')+' – '+toISO(stop-1).replaceAll('-','.')
export function timeline(ctx){
 const {root}=ctx,mem={span:6,anchor:null}
 root.innerHTML=`<section class="atlas" aria-label="发布年表">
 <div class="cal-top"><div class="date-period"><div class="period-name"></div><div class="date-shift">${btn('before','chevron-left','前一段时间','circle-btn') }${btn('after','chevron-right','后一段时间','circle-btn')}</div></div>
 <div class="cal-opts"><div class="zoom" role="group" aria-label="时间范围">${spans.map(([n,k])=>`<button data-act="span:${n}">${k}</button>`).join('')}</div>
 <button class="cal-total" data-act="window"><span></span>${ico('list')}</button></div>
 </div>
 <div class="cal-years">${years.map(y=>`<button data-act="fy:${y}">${y}</button>`).join('')}</div>
 <div class="cal-main">
 <div class="board-pane">
   <div class="map-board">
    <div class="maker-col"></div>
    <div class="chart-field" tabindex="0" role="group" aria-label="按日期排列的发布事件，可左右拖动时间轴">
     <div class="chart-grid"></div><div class="axis"></div><div class="lanes"></div><div class="pin-day"></div><div class="hover-day" hidden></div>
    </div>
   </div>
   <footer class="map-hints"><span>${ico('hand-move')}左右拖动时间轴</span><span><b>+2</b> 展开相邻发布</span><button class="locate" data-act="locate">${ico('focus-2')}定位所选</button></footer>
 </div><aside class="picked-entry"></aside>
 </div></section>`
 const board=qs('.map-board'),field=qs('.chart-field'),chart=qs('.lanes'),pin=qs('.pin-day'),hover=qs('.hover-day'),aside=qs('.picked-entry'),dateHead=qs('.period-name'),head=qs('.maker-col')
 const info=qs('.cal-total'),axis=qs('.axis'),grid=qs('.chart-grid'),measure=document.createElement('canvas').getContext('2d')
 let start,b,vis=[],sets=[],active=null,w=0,W=0,drag=null,ignore=false,frame=0,done=false,delayed=0,lastSelection=''
 const position=d=>(d-start+.5)/(b-start)*W
 const inside=e=>e.t>=start&&e.t<b
 function locate(){update(period(active.t,mem.span))}
 function applyRange(){
  ;[start,b]=windowOf(mem.anchor,mem.span)
  mem.anchor=start
  vis=records.filter(inside)
  const a=toISO(start),z=toISO(b-1)
  const year=a.slice(0,4),mo=+a.slice(5,7),year2=z.slice(0,4),mo2=+z.slice(5,7)
  const cap=mem.span===fullSpan?years[0]+' – '+years.at(-1):year
  let label=mem.span===fullSpan?'全时期':year===year2&&mem.span===12?'全年':year===year2&&mo===mo2?mo+' 月':year===year2?mo+' — '+mo2+' 月':mo+' 月 — '+year2+' 年 '+mo2+' 月'
  if(mem.span===1&&mo!==mo2)label=mo+'.'+a.slice(-2)+' — '+(year2!==year?year2+'.':'')+mo2+'.'+z.slice(-2)
  dateHead.innerHTML=`<h1 class="${mem.span===fullSpan?'all-dates':''}">${cap}</h1><span>${label}</span>`
  dateHead.title=dateSpan(start,b)
  qs('.date-shift button:first-child').disabled=start===first
  qs('.date-shift button:last-child').disabled=b===end
  qs('span',info).textContent=vis.length+' 条发布'
  info.setAttribute('aria-label','查看区间内的 '+vis.length+' 条发布')
  info.disabled=!vis.length
  for(const item of qa('.zoom button'))item.setAttribute('aria-pressed',String(+item.dataset.act.split(':')[1]===mem.span))
  for(const item of qa('.cal-years button')){
   const y=+item.dataset.act.split(':')[1]
   item.setAttribute('aria-pressed',String(tick(y+1)>start&&tick(y)<b))
  }
 }
 function paint(){
  if(!active||done)return
  applyRange()
  W=field.clientWidth;w=window.innerWidth
  if(W<50)return
  const compact=W<560||w<900
  measure.font='600 '+(compact?10.5:12)+'px '+font
  board.classList.toggle('compressed',compact)
  let axes=ticks(start,b,mem.span)
  let last=-100
  const dPos=t=>Math.round((t-start)/(b-start)*W)
  const here=inside(active)
  const labelCenter=here?clamp(position(active.t),26,W-27):Infinity
  axis.innerHTML=axes.map(({label,t})=>{
   const x=dPos(t)
   const labelEnd=x+String(label).length*(compact?6.4:7.4)+(compact?4:7)
   if(x<last+(compact?34:40)||labelEnd>W||labelEnd>labelCenter-29&&x<labelCenter+29)return ''
   last=x
   return `<span style="left:${x}px">${label}</span>`
  }).join('')
  grid.innerHTML=axes.map(({t,major})=>`<i class="${major?'major':''}" style="left:${dPos(t)}px"></i>`).join('')
  pin.hidden=!here
  if(here){
   const x=position(active.t)
   pin.style.left=x+'px';pin.style.setProperty('--here',active.hue)
   pin.innerHTML=`<span style="left:${Math.max(26-x,Math.min(0,W-x-27))}px">${active.date.slice(5).replace('-','.')}</span>`
  }
  qs('.locate').classList.toggle('distant',!here)
  hover.hidden=true
  const col=[`<div class="agency-label">机构<span> / 品牌</span></div>`],rows=[]
  const selected=active.org
  const keys=Object.keys(makers)
  sets=[]
  for(const k of keys){
   const [name,,,color]=makers[k]
   const list=vis.filter(e=>e.org===k)
   const cells=pack(list,active,position,W-1,compact,s=>measure.measureText(s).width)
   const sty='style="--lane:'+color+'"',on=k===selected&&here?' highlight':''
   col.push(`<button data-act="maker:${k}" class="agency${on}${!list.length?' blank':''}" ${sty} title="浏览${name} 的全部 ${lists[k].length} 条发布" aria-label="${name} 的全部发布记录">${logo(k)}<span>${name}</span></button>`)
   const buttons=cells.map(({a,e,span,label,x,start:offset,reverse,row})=>{
    const id=sets.push(a)-1,chosen=a.includes(active)
    const hint=a.slice(0,6).map(e=>date(e)+'  '+e.name+' · '+e.kind).join('\n')+(a.length>6?'\n共 '+a.length+' 条':'')
    const aria=a.length===1?date(e)+' '+e.name+' '+e.kind:e.orgName+' '+e.name+' 等 '+a.length+' 条，展开相邻发布'
    return `<button data-act="cell:${id}" title="${esc(hint)}" aria-label="${esc(aria)}" data-at="${e.id}" class="pin-chip align-${row} ${chosen?'selected':''} ${reverse?'flip':''}" style="left:${offset}px;width:${span}px" ${chosen?'aria-current="true"':''}><i></i><span>${esc(label)}</span>${a.length>1?`<b>+${a.length-1}</b>`:''}</button>`
   })
   rows.push(`<div class="lane${on}" ${sty}>${buttons.join('')}</div>`)
  }
  head.innerHTML=col.join('')
  chart.innerHTML=rows.join('')
  if(!vis.length)chart.insertAdjacentHTML('beforeend',`<div class="no-events">这段时间暂无收录 <button data-act="locate">回到所选发布</button></div>`)
 }
 function pickCard(){
  const e=active
  if(lastSelection===e.id)return
  lastSelection=e.id
  aside.style.setProperty('--chosen',e.hue)
  aside.innerHTML=`<div class="picked-head">${brand(e)}<div class="edition">Nº ${pad(e.i+1,3)}</div></div>
   <div class="stamp-holder" aria-hidden="true"></div>
   <div class="cal-note">
    <div class="picked-meta"><time>${date(e)}</time><span>${e.kind}</span></div>
    <h2>${esc(e.name)}</h2><p>${esc(e.lead)}</p></div>
   <div class="cal-action"><button data-act="detail">阅读档案 ${ico('arrow-up-right')}</button><button data-act="series">${ico('stack-2')} ${family(e).length>1?'同系列':'同机构'}</button></div>`
  stamp(qs('.stamp-holder',aside),e)
 }
 function draw(e,opts={}){
  const changed=e!==active
  active=e
  if(opts.params){
   const months=Number(opts.params.get('months'))
   const from=opts.params.get('from')||''
   const anchor=Date.parse(from)/day
   mem.span=spans.some(([n])=>n===months)?months:6
   mem.anchor=/^\d{4}-\d{2}-\d{2}$/.test(from)&&Number.isInteger(anchor)&&anchor>=first&&anchor<end&&toISO(anchor)===from?anchor:period(e.t,mem.span)
  }else{
   ;[start,b]=windowOf(mem.anchor,mem.span)
   if(!inside(e))mem.anchor=period(e.t,mem.span)
  }
  pickCard();paint()
  if(changed&&opts.manual&&small.matches&&aside.getBoundingClientRect().top<0)
   aside.scrollIntoView({behavior:rMotion.matches?'instant':'smooth',block:'start'})
 }
 function update(t,continuous=false){mem.anchor=t;paint();ctx.onRangeChange(continuous)}
 function range(){
  if(mem.span===6&&start===period(active.t,6))return ''
  return '?months='+mem.span+'&from='+toISO(start)
 }
 function focusSpan(n){
  const t=inside(active)?active.t:Math.floor((start+b)/2)
  mem.span=n;update(period(t,n))
 }
 function step(n){update(add(start,n*mem.span))}
 function action(what,key){
  if(ignore&&what==='cell'){ignore=false;return}
  if(what==='span')focusSpan(+key)
  if(what==='fy'){mem.span=12;update(tick(+key))}
  if(what==='before'||what==='after')step(what==='before'?-1:1)
  if(what==='locate'){if(mem.span===fullSpan)mem.span=6;locate()}
  if(what==='maker')ctx.picker({title:makers[key][0]+' · 全部发布',rows:lists[key],oldest:false})
  if(what==='window')ctx.picker({title:'区间发布',rows:vis,subtitle:dateSpan(start,b)})
  if(what==='cell'){
   const list=sets[key]
   if(list.length===1){
    if(list[0]===active)ctx.detail(active)
    else ctx.show(list[0])
   }else {
    ctx.picker({title:list[0].orgName+' · 相邻发布',rows:list,subtitle:list[0].t===list.at(-1).t?date(list[0])+' 同日发布':dateSpan(list[0].t,list.at(-1).t+1),select:e=>{ctx.show(e);ctx.detail(e)}})
   }
  }
 }
 function keys(ev){
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();step(ev.key==='ArrowLeft'?-1:1)}
  else if(['+','=','-'].includes(ev.key)){ev.preventDefault();focusSpan(spans[clamp(spans.findIndex(([n])=>n===mem.span)+(ev.key==='-'?1:-1),0,spans.length-1)][0])}
  else if(ev.key==='Enter')ctx.detail(active)
 }
 field.onpointerdown=ev=>{
  if(ev.button!==0||!ev.isPrimary)return
  ignore=false;drag={x:ev.clientX,y:ev.clientY,origin:start,width:b-start,has:false}
 }
 field.onpointermove=ev=>{
  if(drag&&ev.buttons){
   const dist=ev.clientX-drag.x
   if(!drag.has){
    if(Math.abs(dist)<6||Math.abs(dist)<Math.abs(ev.clientY-drag.y))return
    drag.has=true;field.setPointerCapture(ev.pointerId);field.classList.add('panning');ignore=true
   }
   const dest=Math.round(drag.origin-dist*drag.width/W)
   if(dest!==start){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>update(dest,true))}
   return
  }
  if(ev.pointerType!=='mouse'||ev.target.closest('button')){hover.hidden=true;return}
  const x=clamp(ev.clientX-field.getBoundingClientRect().left,0,W-1)
  const t=Math.floor(start+(b-start)*x/W)
  hover.hidden=false;hover.style.left=x+'px'
  hover.innerHTML=`<span style="left:${Math.max(47-x,Math.min(0,W-x-48))}px">${toISO(t).replaceAll('-','.')}</span>`
 }
 const endDrag=()=>{
  if(drag?.has){clearTimeout(delayed);delayed=setTimeout(()=>ignore=false,140)}
  drag=null;field.classList.remove('panning')
 }
 field.onpointerup=field.onpointercancel=field.onlostpointercapture=endDrag
 field.onpointerleave=()=>{hover.hidden=true;if(!drag?.has)endDrag()}
 field.onwheel=ev=>{
  if(Math.abs(ev.deltaX)<Math.abs(ev.deltaY)||Math.abs(ev.deltaX)<2||ev.ctrlKey)return
  ev.preventDefault()
  if(!ev.deltaX)return
  update(start+Math.sign(ev.deltaX)*Math.max(1,Math.round(Math.abs(ev.deltaX)/W*(b-start))),true)
 }
 const observer=new ResizeObserver(()=>{if(W!==field.clientWidth||w!==window.innerWidth)paint()})
 observer.observe(field)
 document.fonts.ready.then(()=>{if(!done){lastSelection='';pickCard();paint()}})
 return {draw,action,keys,range,destroy(){done=true;clearTimeout(delayed);cancelAnimationFrame(frame);observer.disconnect()}}
}
