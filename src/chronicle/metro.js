import {events,byId,pad} from './history.js'
import {routes,coords,routeList,drawing,W,H} from './routes.js'
import {$,$$,icon,btn,cap,reduced,chime} from './common.js'
const legend=l=>`<button data-route="${l.id}" style="--lc:${l.color}" title="${l.n} 号线 · ${l.name}">
 <b>${l.n}</b><span>${l.name}</span><small>${l.stops.length} 站</small></button>`
export function metro(scene,[id,line],api){
 let e=byId(id)||byId('transformer'),route=routes.find(l=>l.id===line)||null
 if(route&&!route.stops.includes(e))route=null
 scene.innerHTML=`<section class="metro arrive">
 <div class="station-hall">
 <aside class="legend">
  <div class="plate">
   <div class="transit-logo" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></div>
   <div class="route-range">1950 — 2026</div>
   <h1>智能换乘图</h1>
   <p>沿着主题读历史，<br>在交汇处换一条线。</p>
  </div>
  <div class="group-lines" role="group" aria-label="选择主题线路">
   <button data-route="all">${icon('route')}<span>全部线路</span><small>${events.length} 站</small></button>
   ${routes.map(legend).join('')}
  </div>
  <div class="line-info"><span><i></i>换乘站</span><span>${icon('hand-move')}拖动地图</span></div>
 </aside>
 <div class="metro-board">
  <div id="viewport" role="region" tabindex="0" aria-label="选择站点查看内容。可拖动地图、滚轮或双指缩放。">
   ${drawing()}
  </div>
  <div class="maptools">${btn('放大地图','plus','id="zoomIn"')}${btn('缩小地图','minus','id="zoomOut"')}${btn('全图居中','focus-2','id="resetMap"')}</div>
  <div class="railKey"><span class="mobileKey"><i class="transfer-dot"></i>换乘站<span class="spacer"></span></span><span class="routeHint">线路按主题编排</span><span class="touchHint">拖动地图 · 双指缩放</span></div>
 </div>
 </div>
 <section class="ticket" aria-label="本站">
  <div class="stamp" aria-live="polite" aria-atomic="true"></div>
  <div class="fare"><div class="ticketCode" aria-hidden="true"></div><span></span></div>
  <div class="inspect"><button id="stationDetail" class="lineBtn" aria-haspopup="dialog">进站阅读${icon('arrow-up-right')}</button></div>
  <div class="ride">
   <div class="rideText"></div>
   <div class="rideBtns">${btn('上一站','arrow-left','id="backStation" class="roundBtn"')}${btn('自动乘车','player-play','id="ride" class="roundBtn"')}${btn('下一站','arrow-right','id="nextStation" class="roundBtn"')}</div>
  </div>
 </section>
 </section>`
 const viewport=$('#viewport'),plan=$('.plan'),pin=$('#you'),pointers=new Map()
 let bw=1,bh=1,fit=1,s=1,tx=0,ty=0,snap=0,playing=false,timer,drag=null,moved=false,from=null,zoomed=false,pinAt=null,ro=null,autoPaused=false
 const path=()=>route?.stops||events
 const focus=e=>{const [x,y]=coords[e.id];return [x,y]}
 const pinPos=(x,y,angle=0)=>pin.setAttribute('transform',`translate(${x},${y}) rotate(${angle})`)
 function place(smooth=false){
  tx=W*s<=bw?(bw-W*s)/2:cap(tx,bw-W*s-26,26)
  ty=H*s<=bh?(bh-H*s)/2:cap(ty,bh-H*s-23,23)
  plan.style.transition=smooth&&!reduced.matches?'transform .48s cubic-bezier(.2,.76,.27,1)':'none'
  plan.style.transform=`translate(${tx}px,${ty}px) scale(${s})`
  $('#zoomOut').disabled=s<fit+.003;$('#zoomIn').disabled=s>=maxZoom()-.004
 }
 function center(smooth=true){
  const [x,y]=focus(e)
  tx=bw*.5-x*s;ty=bh*.5-y*s;place(smooth)
 }
 function maxZoom(){return Math.max(2.6,fit*2.9)}
 function size(){
  const {clientWidth:w,clientHeight:h}=viewport
  if(!w||!h)return
  if(w===bw&&h===bh)return
  bw=w;bh=h;fit=Math.min(bw/W,bh/H)
  if(!zoomed)s=fit<.64?Math.min(.845,Math.max(fit,.79)):fit
  else s=cap(s,fit,maxZoom())
  center(false)
 }
 function zoom(next,x=bw/2,y=bh/2,animate=true){
  next=cap(next,fit,maxZoom());zoomed=true
  tx=x-(x-tx)/s*next;ty=y-(y-ty)/s*next;s=next
  place(animate)
 }
 function train(prev,next,jump=false){
  cancelAnimationFrame(snap)
  const [x,y,align]=coords[next.id],flip=({gpt4:74,chatgpt:50,r1:96,"deep-blue":60,gan:180,eliza:0,alphago:145})[next.id]??(align.startsWith('up')?180:0),end=()=>{pinPos(x,y,flip);pinAt=next}
  if(!prev||jump||reduced.matches||prev===next){end();return}
  const track=route?.stops.includes(prev)&&route?.stops.includes(next)?$('#rail-'+route.id):null
  const [x0,y0]=focus(prev)
  let point=t=>({x:x0+(x-x0)*t,y:y0+(y-y0)*t})
  if(track){
   const l=track.getTotalLength()
   function nearest(x,y){
    let best=0,d=Infinity
    for(let k=0;k<=156;k++){
     const s=l*k/156,a=track.getPointAtLength(s),dist=Math.hypot(a.x-x,a.y-y)
     if(dist<d){d=dist;best=s}
    }
    return best
   }
   let a=nearest(x0,y0),b=nearest(x,y)
   point=t=>track.getPointAtLength(a+(b-a)*t)
  }
  const start=performance.now()
  function step(now){
   const pct=cap((now-start)/(track?950:420),0,1),f=pct*pct*(3-2*pct),p=point(f)
   if(pct<1){pinPos(p.x,p.y,flip);snap=requestAnimationFrame(step)}
   else end()
  }
  snap=requestAnimationFrame(step)
 }
 function show(prev=null,initial=false,move=true){
  const v=path(),k=v.indexOf(e)
  for(const b of $$('[data-route]'))b.setAttribute('aria-pressed',String(b.dataset.route===(route?.id||'all')))
  for(const b of $$('.mline')){
   b.classList.toggle('faint',!!route&&route.id!==b.dataset.line)
   b.classList.toggle('picked',route?.id===b.dataset.line)
  }
  for(const b of $$('.station')){
   const sel=e.id===b.dataset.stop,muted=!!route&&!v.includes(byId(b.dataset.stop))
   b.classList.toggle('current',sel)
   b.classList.toggle('faint',muted)
   b.setAttribute('tabindex',muted?'-1':'0')
   if(sel)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
  }
  const lines=routeList(e)
  $('.stamp').innerHTML=`<div class="stopTitle"><div class="stopMeta"><time>${e.year}</time><div class="changeAt">
   ${lines.map(r=>`<button style="--lc:${r.color}" aria-label="换乘${r.n}号线，${r.name}" title="${r.name}" data-board="${r.id}">${r.n}</button>`).join('')}</div></div>
   <h2>${e.name}</h2></div><p>${e.intro}</p>`
  for(const b of $$('[data-board]'))b.onclick=()=>filter(b.dataset.board,true)
  $('.fare span').textContent='AI · '+pad(e.i+1)+' / '+events.length
  $('.rideText').textContent=(route?route.n+' 号线':'时间顺序')+'   '+pad(k+1)+' / '+pad(v.length)
  $('#backStation').disabled=k===0;$('#nextStation').disabled=k>=v.length-1
  if(move)center(!initial)
  train(prev,e,initial)
  if(!initial)chime('bell')
  api.remember(e.id,route?.id||'all')
 }
 function stop(){
  playing=false;clearTimeout(timer)
  const btn=$('#ride')
  btn.innerHTML=icon('player-play');btn.title='自动乘车';btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed','false')
 }
 function viaStop(st,focusMap=true,all=false){
  if(!st)return
  const prev=e
  if(all||(route&&!route.stops.includes(st)))route=null
  e=st;show(prev,false,focusMap)
 }
 function choose(st){
  stop()
  if(e===st){api.detail(e.i);return}
  viaStop(st)
 }
 function filter(id,keep=false){
  stop()
  route=(route?.id===id&&!keep)?null:(routes.find(r=>r.id===id)||null)
  const prev=e
  if(route&&!keep)e=route.stops[0]
  if(!route&&fit>=.56){s=fit;zoomed=false}
  show(prev)
 }
 function advance(d,auto=false){
  if(!auto)stop()
  const v=path()
  const next=v[v.indexOf(e)+d]
  if(next)viaStop(next);else if(auto)stop()
 }
 function schedule(){
  clearTimeout(timer)
  if(playing&&!api.isPaused())timer=setTimeout(()=>{advance(1,true);schedule()},4450)
 }
 function ride(){
  if(playing)return stop()
  if(e===path().at(-1))viaStop(path()[0])
  playing=true
  const btn=$('#ride')
  btn.innerHTML=icon('player-pause');btn.title='暂停乘车';btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed','true')
  schedule()
 }
 for(const b of $$('[data-route]'))b.onclick=()=>filter(b.dataset.route)
 $('#backStation').onclick=()=>advance(-1);$('#nextStation').onclick=()=>advance(1)
 $('#stationDetail').onclick=()=>api.detail(e.i)
 $('#ride').onclick=ride
 $('#zoomIn').onclick=()=>zoom(s*1.4)
 $('#zoomOut').onclick=()=>zoom(s/1.4)
 $('#resetMap').onclick=()=>{s=fit;zoomed=false;place(true)}
 viewport.addEventListener('wheel',ev=>{
  if(ev.altKey)return
  ev.preventDefault()
  const box=viewport.getBoundingClientRect()
  zoom(s*Math.exp(-cap(ev.deltaY*(ev.deltaMode===1?.042:.0021),-.48,.48)),ev.clientX-box.left,ev.clientY-box.top,false)
 },{passive:false})
 function measure(){
  const a=[...pointers.values()]
  if(!a.length)return null
  const x=a[0][0],y=a[0][1]
  return a.length===1?{x,y,dist:0}:{x:(a[1][0]+x)*.5,y:(a[1][1]+y)*.5,dist:Math.max(1,Math.hypot(a[1][0]-x,a[1][1]-y))}
 }
 viewport.onpointerdown=ev=>{
  if(ev.button!==0)return
  if(pointers.size===0){
   from=ev.target.closest('[data-stop],[data-rail]');moved=false
  }else moved=true
  pointers.set(ev.pointerId,[ev.clientX,ev.clientY]);drag=measure()
  viewport.setPointerCapture(ev.pointerId)
 }
 viewport.onpointermove=ev=>{
  if(!pointers.has(ev.pointerId)||!drag)return
  pointers.set(ev.pointerId,[ev.clientX,ev.clientY])
  const pos=measure()
  if(!moved&&Math.hypot(pos.x-drag.x,pos.y-drag.y)<5)return
  moved=true;viewport.classList.add('panning')
  if(pos.dist&&drag.dist){
   const box=viewport.getBoundingClientRect()
   zoom(s*pos.dist/drag.dist,drag.x-box.left,drag.y-box.top,false)
  }
  tx+=pos.x-drag.x;ty+=pos.y-drag.y;drag=pos
  place()
 }
 viewport.onpointerup=viewport.onlostpointercapture=viewport.onpointercancel=ev=>{
  if(!pointers.has(ev.pointerId))return
  pointers.delete(ev.pointerId);drag=measure()
  if(pointers.size===0){
   viewport.classList.remove('panning')
   if(ev.type==='pointerup'&&!moved&&from){
    if(from.dataset.stop)choose(byId(from.dataset.stop))
    else if(from.dataset.rail)filter(from.dataset.rail)
   }
   from=null;moved=false
  }
 }
 for(const item of $$('.station')){
  item.onfocus=ev=>{
   if(!item.matches(':focus-visible'))return
   const [x,y]=coords[item.dataset.stop]
   if(x*s+tx<45||x*s+tx>bw-45||y*s+ty<55||y*s+ty>bh-55){
    tx=bw/2-x*s;ty=bh/2-y*s;place(true)
   }
  }
  item.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();choose(byId(item.dataset.stop))}}
 }
 ro=new ResizeObserver(size);ro.observe(viewport);size()
 stop();show(null,true)
 return {
  keys(ev){
   if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){ev.preventDefault();advance(ev.key==='ArrowRight'?1:-1)}
   if(ev.key==='Home'||ev.key==='End'){ev.preventDefault();stop();viaStop(ev.key==='Home'?path()[0]:path().at(-1))}
   if(ev.key==='+'||ev.key==='=')zoom(s*1.35)
   if(ev.key==='-')zoom(s/1.35)
   if(ev.key==='Enter'&&!ev.target.closest('button,a,[data-stop]'))api.detail(e.i)
  },
  reveal(i){stop();viaStop(events[i],true,true)},
  pause(){clearTimeout(timer)},resume(){schedule()},
  destroy(){clearTimeout(timer);cancelAnimationFrame(snap);ro.disconnect()}
 }
}
