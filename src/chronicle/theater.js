import {$,$$,btn,icon,listen,cap,reduced,chime,mathColor} from './common.js'
import {events,byId,pad,palette} from './history.js'
import {cloud,poses} from './forms.js'
import {renderer} from './renderer.js'
import {TAU,C,S,seeded} from './sculpt.js'

export function cosmos(){
 // A static dome of stars and two partial lens graticules sit behind the live 3D object.
 const random=seeded(973)
 const stars=Array.from({length:680},()=>{
  let x=random()*945,y=random()*710,k=Math.pow(random(),3)
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.32+k*.7).toFixed(2)}" opacity="${(.14+.54*k).toFixed(2)}"/>`
 }).join('')
 let marks=''
 for(let i=0;i<216;i++){
  if((i>60&&i<77)||(i>138&&i<163))continue
  const a=TAU*i/216,r=316,R=r+(i%18?i%3?2:4:10)
  marks+=`M${(C(a)*r).toFixed(2)},${(S(a)*r).toFixed(2)}L${(C(a)*R).toFixed(2)},${(S(a)*R).toFixed(2)}`
 }
 return `<svg class="cosmos" viewBox="0 0 945 710" fill="none" aria-hidden="true">
 <g fill="currentColor" opacity=".62">${stars}</g>
 <g transform="translate(472.5 355)" stroke="currentColor">
 <circle r="300" opacity=".13" stroke-width=".85" stroke-dasharray="650 29 5 16 350 60"/>
 <circle r="317" opacity=".12" stroke-width=".7"/>
 <path d="${marks}" opacity=".39" stroke-width=".81"/>
 <g transform="rotate(-27)"><ellipse rx="405" ry="216" opacity=".16" stroke-width=".9"/>
 <path d="M-405 0a405 216 0 0 1 405-216" opacity=".33" stroke-width=".85" stroke-dasharray="30 520"/>
 <circle cx="405" r="3.4" fill="currentColor" stroke="none" opacity=".9"/><circle cx="-405" r="2.4" fill="currentColor" opacity=".7" stroke="none"/></g>
 <path stroke-width=".7" d="M-337 0h41M296 0h41M0 -342v29M0 315v23" opacity=".6"/>
 </g></svg>`
}
export function lens(scene,N,api){
 const frame=$('#sculpt'),cv=$('#art')
 let engine,element=cv,cached=new Map(),from,to,t0=-2000,last=0,raf=0,alive=true,angle=-.41,pitch=.135,mode='knight'
 let grab=null,rx=0,ry=0,twist=0,px=0,py=0,seconds=0,width=1,height=1,changed=true,radius=100,density=1
 let prev=[1,.3,.1],color=prev
 const rgb=h=>{const [r,g,b]=mathColor(h);return [r**1.46,g**1.46,b**1.46]}
 function create(backup=false){
  engine=renderer(element,N,backup);element=engine.element
  if(to)engine.set(from,to)
 }
 create()
 function size(){
  const r=frame.getBoundingClientRect()
  const dpr=Math.min(devicePixelRatio||1,2,2090/Math.max(1,r.width))
  width=Math.floor(r.width*dpr);height=Math.floor(r.height*dpr)
  if(width<10||height<10)return
  element.width=width;element.height=height
  radius=Math.min(width*.345,height*.381)
  density=Math.max(.94,1.43*radius/330*Math.sqrt(62000/N))
  const stage=frame.parentElement
  stage.style.setProperty('--floorY',(height*.5+radius*.967)/dpr+'px')
  stage.style.setProperty('--floorW',radius/dpr*1.68+'px')
  changed=true;wake()
 }
 const ro=new ResizeObserver(size);ro.observe(frame)
 let liveTime=0,downAt=0
 function draw(t){
  raf=0
  if(!alive||document.hidden||width<5)return
  const quiet=reduced.matches
  const raw=Math.min(1,Math.max(0,(t-t0)/960)),f=quiet?1:raw
  const hold=api.isPaused()
  const dt=Math.min(.08,Math.max(0,(t-last)*.001))
  last=t
  if(!hold&&!quiet){seconds+=dt;if(!grab)liveTime+=dt}
  let blend=1-Math.exp(-dt*6.5)
  if(quiet)blend=1
  rx+=(px-rx)*blend;ry+=(py-ry)*blend
  const pose=poses[mode]||[-.235,.115]
  angle+=(pose[0]+twist-angle)*(grab||quiet?1:blend)
  pitch+=(pose[1]-pitch)*blend
  const rotate=quiet?0:Math.sin(liveTime*.41)*.19
  const tint=prev.map((x,i)=>x+(color[i]-x)*f)
  engine.draw({width,height,angle:angle+rx+rotate,pitch:pitch+ry+(quiet?0:.035*S(liveTime*.51)),time:seconds,mix:f,tone:tint,r:radius,density,motion:quiet?0:1})
  changed=false
  if(!hold&&(!quiet||grab))wake()
 }
 function wake(){
  if(raf||!alive||document.hidden)return
  raf=requestAnimationFrame(t=>{
   raf=0
   if(!changed&&!grab&&(t-last)<(t-t0<960?14:30)){wake();return}
   draw(t)
  })
 }
 const lost=ev=>{
  ev.preventDefault()
  if(!alive)return
  const other=element.cloneNode(false);element.replaceWith(other);element=other
  create(true);size()
 }
 cv.addEventListener('webglcontextlost',lost)
 frame.onpointerdown=e=>{
  if(e.button!==0||e.isPrimary===false)return
  grab=[e.clientX,twist,e.clientY];downAt=performance.now()
  frame.setPointerCapture(e.pointerId);frame.classList.add('turning')
  wake()
 }
 frame.onpointermove=e=>{
  if(grab){
   twist=grab[1]+(e.clientX-grab[0])/(frame.clientWidth||1)*5.3
   py=cap((e.clientY-grab[2])*.004,-.65,.615);px=0;changed=true
  }else if(e.pointerType==='mouse'&&!reduced.matches){
   const r=frame.getBoundingClientRect()
   px=((e.clientX-r.left)/r.width-.5)*.5
   py=((e.clientY-r.top)/r.height-.5)*.26
  }
  wake()
 }
 frame.onpointerleave=()=>{if(!grab){py=px=0;wake()}}
 frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=()=>{
  if(!grab)return
  grab=null;frame.classList.remove('turning');px=py=0;changed=true;wake()
 }
 frame.ondblclick=()=>{twist=0;changed=true;wake()}
 return {
  rotate(d){twist=d===0?0:twist+d*.32;changed=true;wake()},
  show(e,initial){
   if(!cached.has(e.i)){
    cached.set(e.i,cloud(e,N))
    if(cached.size>5)cached.delete(cached.keys().next().value)
   }
   mode=e.shape
   const pose=poses[mode]||[-.235,.115]
   if(initial){angle=pose[0];pitch=pose[1]}
   else angle=Math.atan2(Math.sin(angle),Math.cos(angle))
   twist=0;px=py=0;liveTime=0
   from=to||cached.get(e.i);to=cached.get(e.i)
   const tint=rgb(palette[e.tone]);prev=initial?tint:color;color=tint
   t0=performance.now()-(initial?2000:0)
   engine.set(from,to)
   if(initial)size()
   changed=true;wake()
  },
  pause(){cancelAnimationFrame(raf);raf=0},
  resume(){changed=true;wake()},
  destroy(){
   alive=false;cancelAnimationFrame(raf);ro.disconnect()
   cv.removeEventListener('webglcontextlost',lost);engine.free();cached.clear()
  }
 }
}
export function theater(scene,[id],api){
 let i=byId(id)?.i??5,playing=false,tick=0,deadline,rest=6500,drag=null,wheel=0,wheelTime=0,lock=0,touch=null
 scene.innerHTML=`<section class="theater arrive" aria-label="时间剧场">
  <div class="stage">
   <div class="field"><div class="mist"></div><div class="disk"></div><div class="ringplate"></div></div>
   <div id="sculpt" tabindex="0" role="group" aria-label="三维粒子雕塑，拖动或按 A 和 D 旋转，双击或按 R 复位">
    ${cosmos()}<canvas id="art" aria-hidden="true"></canvas>
    <div class="rotateNote">${icon('view-360')}拖动旋转<span> · 滚动切换年份</span></div>
   </div>
   <article id="moment" aria-live="polite" aria-atomic="true">
    <div id="words"></div>
    <button class="lineBtn read" aria-haspopup="dialog">读这一幕${icon('arrow-up-right')}</button>
   </article>
   <div class="serial"><span>WINSTON QIN</span><span>AI CHRONICLE</span></div>
  </div>
  <div class="transport">
   <div class="playSide"><button class="roundBtn play"></button><div class="pos" aria-hidden="true"></div></div>
   <div class="ruler" role="group" aria-label="时间线，可拖动或点选年份">
    <div class="track"><div class="rail"></div>
     ${events.map((e,j)=>`<button class="tick" style="--v:${j/(events.length-1)*100}%" data-t="${j}" aria-label="${e.year} 年，${e.name}" title="${e.year} · ${e.name}"><b></b><span>${e.year}</span></button>`).join('')}
     <div class="pin"></div>
    </div>
   </div>
   <div class="transport-arrows">${btn('上一幕','arrow-left','id="prev" class="roundBtn"')}${btn('下一幕','arrow-right','id="next" class="roundBtn"')}</div>
  </div></section>`
 const wrap=$('.theater'),bar=$('.ruler'),track=$('.track'),ticks=$$('.tick'),view=lens(scene,innerWidth<=620?35600:62000,api)
 const last=events.length-1
 function labels(){
  const gap=track.clientWidth/last
  const dist=Math.max(2,Math.ceil((innerWidth<=700?41:55)/gap))
  let seen=new Set([i])
  for(const idx of [0,last,11,17,5,8,14,3,20,...events.map(e=>e.i)]){
   if([...seen].every(q=>Math.abs(q-idx)>=dist&&events[q].year!==events[idx].year))seen.add(idx)
  }
  for(const [j,b] of ticks.entries()){
   b.classList.toggle('major',seen.has(j));b.classList.toggle('selected',j===i)
   if(j===i)b.setAttribute('aria-current','step')
   else b.removeAttribute('aria-current')
   b.tabIndex=j===i?0:-1
  }
 }
 const ro=new ResizeObserver(labels);ro.observe(track)
 function show(j,initial=false){
  j=cap(j,0,last)
  if(!initial&&i===j)return
  i=j
  const e=events[j]
  view.show(e,initial)
  wrap.style.setProperty('--color',palette[e.tone])
  wrap.style.setProperty('--color-rgb',mathColor(palette[e.tone]).map(x=>Math.round(255*x)).join(','))
  const w=$('#words')
  w.innerHTML=`<div class="eyebrow"><i></i>${e.en}</div>
    <div class="bigYear">${e.year}</div>
    <h1>${e.title}</h1><p>${e.intro}</p>`
  if(!initial&&!reduced.matches)w.animate([{opacity:.15,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'})
  $('.pos').innerHTML=`<em>${pad(i+1)}</em><i>/</i>${events.length}`
  track.style.setProperty('--pct',i/last*100+'%')
  $('#prev').disabled=i===0;$('#next').disabled=i===last
  labels()
  api.remember(e.id)
  if(!initial)chime('time',e.i)
 }
 function playButton(){
  const b=$('.play'),s=playing?'暂停放映':'自动放映'
  b.innerHTML=icon(playing?'player-pause':'player-play')
  b.setAttribute('aria-label',s);b.setAttribute('aria-pressed',String(playing));b.title=s
  b.classList.toggle('active',playing)
 }
 function queue(){
  clearTimeout(tick)
  if(!playing||api.isPaused())return
  deadline=performance.now()+rest
  tick=setTimeout(()=>{
   if(i===last){stop();return}
   show(i+1);rest=6500;queue()
  },rest)
 }
 function stop(){playing=false;rest=6500;clearTimeout(tick);playButton()}
 function jump(j){stop();show(j)}
 function play(){
  if(playing){stop();return}
  if(i===last)show(0)
  playing=true;playButton();queue()
 }
 $('.play').onclick=play
 $('#prev').onclick=()=>jump(i-1);$('#next').onclick=()=>jump(i+1)
 $('.read').onclick=()=>api.detail(i)
 function fromX(x){
  const r=track.getBoundingClientRect()
  return cap(Math.round((x-r.left)/r.width*last),0,last)
 }
 bar.onpointerdown=e=>{
  if(e.button!==0)return
  drag=e.pointerId;bar.setPointerCapture(drag);bar.classList.add('seeking')
  jump(fromX(e.clientX))
 }
 bar.onpointermove=e=>{if(e.pointerId===drag)jump(fromX(e.clientX))}
 bar.onlostpointercapture=bar.onpointercancel=bar.onpointerup=()=>{bar.classList.remove('seeking');drag=null}
 bar.onclick=e=>{const b=e.target.closest('.tick');if(b)jump(Number(b.dataset.t))}
 wrap.ontouchstart=e=>{const t=e.touches[0];touch=t&&!e.target.closest('.ruler,button')?[t.clientX,t.clientY,!!e.target.closest('#sculpt')]:null}
 wrap.ontouchend=e=>{if(!touch)return
  const t=e.changedTouches[0],dx=t.clientX-touch[0],dy=t.clientY-touch[1]
  if(!touch[2]&&Math.abs(dx)>49&&Math.abs(dx)>Math.abs(dy)*1.35)jump(i-Math.sign(dx))
  else if(Math.abs(dy)>60&&Math.abs(dy)>Math.abs(dx)*1.5&&document.documentElement.scrollHeight<=innerHeight+3)jump(i-Math.sign(dy))
  touch=null
 }
 wrap.addEventListener('wheel',e=>{
  if(e.ctrlKey||api.isPaused()||document.documentElement.scrollHeight>innerHeight+3&&Math.abs(e.deltaY)>Math.abs(e.deltaX))return
  const now=performance.now(),change=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
  if(!change)return
  e.preventDefault()
  if(now-wheelTime>155||Math.sign(change)!==Math.sign(wheel))wheel=0
  wheelTime=now
  if(now<lock)return
  wheel+=change*(e.deltaMode===1?22:1)
  if(Math.abs(wheel)>34){jump(i+Math.sign(wheel));wheel=0;lock=now+635}
 },{passive:false})
 playButton();show(i,true)
 return {
  reveal:jump,
  keys(e){
   const k=e.key
   if(['ArrowRight','ArrowLeft','PageDown','PageUp','Home','End'].includes(k)){
    e.preventDefault()
    jump(k==='Home'?0:k==='End'?last:i+(['ArrowRight','PageDown'].includes(k)?1:-1))
    if(e.target.closest('.tick'))ticks[i].focus({preventScroll:true})
   }else if(k===' '&&!e.target.closest('button,a')){e.preventDefault();play()}
   else if(k==='Enter'&&!e.target.closest('button,a'))api.detail(i)
   else if(['a','d','r'].includes(k.toLowerCase()))view.rotate(({a:-1,d:1,r:0})[k.toLowerCase()])
  },
  pause(){if(playing)rest=Math.max(600,deadline-performance.now());clearTimeout(tick);view.pause()},
  resume(){view.resume();queue()},
  destroy(){ro.disconnect();clearTimeout(tick);view.destroy()}
 }
}
