import {bindAdjustment} from '../src/adjustment.js'
import {createTable} from './table.js'
import {sketch} from './sketch.js'
const items=[
 {slug:'orbit',title:'日心仪',caption:'转动轨道仪的轴线。哪一刻，六条星轨看起来最像一只眼睛？',name:'轴线倾角',format:v=>Math.round((.075+v*1.31)*180/Math.PI)+'°'},
 {slug:'jelly',title:'玻璃海',caption:'左右拖动数值，给水母换一种颜色。看它的触须能不能跟上伞盖的节奏。',name:'发光色相',format:v=>Math.round((.395+.335*v)*360)+'°'},
 {slug:'pendulum',title:'摆的笔迹',caption:'让两种节奏共用一支笔。把纵向频率调到 4.00，看看线条如何交织。',name:'横纵频率比',steps:490,format:v=>'3 ∶ '+(1.7+4.9*v).toFixed(2)}
]
export function mount(host,{reduced,focus,cue,icon,href='#bench'}){
 const values=[.5,.5,.5],q=s=>host.querySelector(s)
 let index=-1,paused=reduced,engine
 host.innerHTML=`<div class="bench">
 <div class="bench-copy" aria-live="polite">
 <p class="bench-mark">${icon['flask-2']}柜中实验 <span></span></p>
 <h1></h1><p class="bench-ask"></p></div>
 <div class="bench-controls">
 <div class="bench-line adjustment"><label for="bench-range"></label><small aria-hidden="true">左右拖动调节</small><output for="bench-range"></output>
 <input type="range" id="bench-range" min="0" max="100" step="1">
 </div>
 <div class="bench-tools"><button type="button" class="bench-toggle"></button>
 <button type="button" class="bench-reset">${icon.refresh}复位</button></div></div>
 <div class="bench-visual">
 <div class="bench-world"></div>
 <div class="bench-names" role="group" aria-label="选择展品">${items.map((it,i)=>'<button type="button"><i></i>'+it.title+'</button>').join('')}</div>
 <div class="bench-tip"><span>${icon['hand-move']}拖动视角，点选展品</span></div>
 </div></div>`
 const names=[...host.querySelectorAll('.bench-names button')]
 const input=q('#bench-range'),toggle=q('.bench-toggle'),world=q('.bench-world')
 const onSelect=i=>{
   if(i===index)return
   index=i
   const a=items[i]
   q('.bench').dataset.specimen=a.slug
   q('.bench-mark span').textContent='0'+(i+1)+' / 03'
   q('h1').textContent=a.title
   q('.bench-ask').textContent=a.caption
   q('.bench-line label').textContent=a.name

   // 1.70–6.60 in hundredths lets the pendulum reach exactly 4.00.
   input.max=a.steps??100
   names.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
   engine.select(i)
   apply()
 }
 function apply(){
   const v=values[index],val=items[index].format(v)
   input.valueAsNumber=v*input.max
   q('.bench-line').style.setProperty('--progress',v*100+'%')
   q('output').textContent=val
   input.setAttribute('aria-valuetext',val)
   engine.change(index,v)
 }
 function switchTo(i){
   onSelect(i);cue()
   history.replaceState(null,'',href+'/'+items[i].slug)
 }
 function onPoint(i,x,y){
   const el=names[i]
   el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,0)'
 }
 try{
  if(!window.WebGL2RenderingContext)throw Error()
  engine=createTable(world,{onSelect:switchTo,onPoint,reduced})
 }catch{
  world.innerHTML='<canvas></canvas>'
  q('.bench').classList.add('bench-flat')
  toggle.hidden=true
  q('.bench-tip span').textContent='线稿视图 · 点选下方展品'
  engine={select(){},change(i,v){sketch(world.firstChild,items[i].slug,v,true)},destroy(){},pause(){}}
 }
 const sync=()=>{
   toggle.innerHTML=icon[paused?'player-play':'player-pause']+(paused?'继续动画':'暂停动画')
 }
 sync()
 toggle.onclick=()=>{paused=!paused;engine.pause(paused);sync()}
 bindAdjustment(input)
 input.oninput=()=>{values[index]=input.valueAsNumber/input.max;apply()}
 q('.bench-reset').onclick=()=>{values[index]=.5;apply();cue()}
 names.forEach((b,i)=>b.onclick=()=>switchTo(i))
 function set(slug){
   const i=items.findIndex(x=>x.slug===slug)
   onSelect(i<0?1:i)
 }
 set(focus)
 return {destroy(){engine.destroy()},focus:set,pause(v){engine.pause(v||paused)}}
}
