import {cabinetImage,$,$$,icon,btn,cap,reduced,chime,safe} from './common.js'
import {byId,pad} from './history.js'

const prompts=[
 ['talk','我有点孤独。'],
 ['moon','月亮像什么？'],
 ['sea','海水为什么是咸的？'],
 ['math','9.11 和 9.9 哪个数更大？']
]
// Authored illustrations, not model transcripts. Each method gets the same input.
export const stations=[
 {id:'eliza',method:'规则匹配',hint:'抓住一个关键词，用预设的句式反问。',
  out:['你常常觉得孤独吗？','月亮让你想起了什么？','你觉得原因可能是什么？','为什么你对这些数字感兴趣？']},
 {id:'bert',method:'掩码预测',hint:'盖住一个字，根据前后文猜它是什么。',
  out:['我有点[  ]独。 → 孤','月[  ]像什么？ → 亮','海水为什么是[  ]的？ → 咸','9.11 和 9.9 哪个数更[  ]？ → 大']},
 {id:'gpt3',method:'文本续写',hint:'把这句话当作开头，预测接下来的文字。',
  out:['窗外最后一家店也打烊了，我却还在等一条消息。','小朋友说，像一枚总也花不掉的硬币。','这是小海鸥第一次飞出巢时，问妈妈的问题。','老师写完这道题，转过身，等我们举手。']},
 {id:'chatgpt',method:'多轮对话',hint:'按对话来回答，也可以围绕上文继续追问。',
  out:['我在。是今天发生了什么，还是最近常有这种感觉？','像深夜还亮着的一扇窗。想听一个更俏皮的比喻吗？','河流把岩石中的盐分带进海里。水蒸发了，盐却留了下来。','9.9 更大。把它写成 9.90，就能看清了。']},
 {id:'r1',method:'推理与核对',hint:'在需要推理的题目上，尝试拆解和核对结果。',
  out:['想找人聊聊，还是想一起想个办法，让今晚好过一点？','看月相。新月像一道细缝，满月像缝外亮起的整盏灯。','河流带入盐分，蒸发留下盐。还有沉积等过程会把盐移走。','9.90 − 9.11 = 0.79，大于零。所以 9.9 更大。']}
].map(z=>({...z,event:byId(z.id)}))
const name=(st)=>st.event.name
const year=(st)=>st.event.year
export function terminal(scene,[id,question],api){
 let i=Math.max(0,stations.findIndex(z=>z.id===id))
 let q=Math.max(0,prompts.findIndex(p=>p[0]===question))
 let step=0,packet=null,delay,lit=0,mode='off',paused=false
 scene.innerHTML=`<section class="terminal arrive">
 <div class="studio">
  <div class="dialHead">
   <div class="onAir"><i aria-hidden="true"></i><span id="channel"></span></div>
   <h1>向过去提问</h1>
   <p>选一句话，听五个年代的机器怎么回应。</p>
  </div>
  <div class="questions">
   <div class="samples" role="group" aria-label="选择一句话">
    ${prompts.map(([qid,p],j)=>`<button data-sample="${j}"><small>${pad(j+1)}</small><span>${p}</span>${icon('arrow-narrow-right')}</button>`).join('')}
   </div>
   <div class="terminalActions"><button id="compare" aria-haspopup="dialog">${icon('arrows-exchange')}对比五个年代</button><button class="lineBtn" id="machineDetail" aria-haspopup="dialog">机器档案${icon('arrow-up-right')}</button></div>
   <div class="simNotice">中文示例为机制演示，非原机实录。</div>
  </div>
  <div class="desk">
   <div class="machine">
    <img class="cabinet" draggable="false" alt="" fetchpriority="high" src="${cabinetImage}">
    <div class="glass" aria-hidden="true"></div>
    <div class="tube" aria-hidden="true">
     <div class="terminalHeader"><span class="deviceName"></span><time></time></div>
     <div class="transmission"><div class="request"></div><div class="response"><span class="signal"></span><span class="beam"></span></div></div>
     <div class="protocol"><span></span><b></b></div>
    </div>
    <span class="screenOnly" role="status" id="spoken"></span>
    <button class="machineBtn power" id="repeat" title="重播回复" aria-label="重播回复"></button>
    <button class="machineBtn knob leftDial" title="上一个年代" aria-label="上一个年代"></button>
    <button class="machineBtn knob rightDial" title="下一个年代" aria-label="下一个年代"></button>
    <button class="machineBtn enterKey" title="换一句话" aria-label="换一句话"></button>
   </div>
  </div>
  <div class="switchboard" role="group" aria-label="切换年代">
    <div class="dialLegend">${icon('switch-horizontal')}切换年代</div>
    <div class="yearKeys">${stations.map((z,j)=>`<button data-epoch="${j}" title="${year(z)} 年 · ${name(z)}"><time>${year(z)}</time><span>${name(z)}</span></button>`).join('')}</div>
    <div class="skipBtns">${btn('上一个年代','arrow-left','class="roundBtn prevEpoch"') }${btn('下一个年代','arrow-right','class="roundBtn nextEpoch"')}</div>
  </div>
 </div>
 </section>`
 const tube=$('.tube'),answer=$('.signal'),transmission=$('.transmission')
 function startTimer(){
  clearTimeout(delay)
  if(!paused&&!api.isPaused()&&mode==='typing')delay=setTimeout(frame,step===0?330:step<=1?75:45)
 }
 function frame(){
  if(paused||api.isPaused()||mode!=='typing')return
  step=Math.min(step+1,packet.length)
  answer.textContent=packet.slice(0,step).join('')
  if((step%3===1||step===packet.length)&&step>0)chime('key')
  if(step===packet.length)mode='done'
  startTimer()
 }
 function tune(boot=true,silent=false){
  const st=stations[i],text=prompts[q][1],msg=st.out[q]
  for(const b of $$('[data-epoch]'))b.setAttribute('aria-pressed',String(i===+b.dataset.epoch))
  for(const b of $$('[data-sample]'))b.setAttribute('aria-pressed',String(q===+b.dataset.sample))
  $('#channel').textContent='已接通  /  '+year(st)+'  ·  '+name(st)
  $('.protocol span').textContent=st.method
  $('.protocol b').textContent=pad(i+1)+' / '+pad(stations.length)
  $('.deviceName').textContent=name(st)
  $('.terminalHeader time').textContent=year(st)
  $('.request').textContent=text
  $('#spoken').textContent=year(st)+'，'+name(st)+'。'+st.method+'。输入，'+text+' 演示，'+msg
  if(!silent)chime(boot?'tube':'click')
  packet=Array.from(msg);step=0
  if(!reduced.matches){
   mode='typing';answer.textContent=''
   tube.classList.remove('retune')
   if(boot){void tube.offsetWidth;tube.classList.add('retune')}
   startTimer()
  }else{mode='done';answer.textContent=msg}
  api.remember(st.id,prompts[q][0])
 }
 function select(j){i=(j+stations.length)%stations.length;tune()}
 function ask(j){q=j;tune(false)}
 function compare(){
  api.panel('同一句话，五个年代','arrows-exchange',`<div class="panelScroll comparison">
   <div class="compareQuery"><button data-qstep="-1" title="上一句" aria-label="上一句">${icon('chevron-left')}</button><h3></h3><button data-qstep="1" title="下一句" aria-label="下一句">${icon('chevron-right')}</button></div>
   <p class="explainSim">以下是为展示处理方式编写的中文示例，未实际调用模型。点击任意一行，回到那个年代。</p>
   <ul class="epochList"></ul></div>`)
  function list(){
   $('.compareQuery h3').textContent='“'+prompts[q][1]+'”'
   $('.epochList').innerHTML=stations.map((z,j)=>`<li><button data-return="${j}" aria-label="连线 ${year(z)} 年 ${name(z)}">
    <div class="machineStamp"><time>${year(z)}</time><strong>${name(z)}</strong></div>
    <div><p>${z.out[q]}</p><small><b>${z.method}</b>　${z.hint}</small></div>${icon('arrow-up-right')}
   </button></li>`).join('')
   for(const b of $$('[data-return]'))b.onclick=()=>{api.close();select(+b.dataset.return)}
  }
  list()
  for(const b of $$('[data-qstep]'))b.onclick=()=>{ask((q+(+b.dataset.qstep)+prompts.length)%prompts.length);list()}
 }
 for(const b of $$('[data-epoch]'))b.onclick=()=>select(+b.dataset.epoch)
 for(const b of $$('[data-sample]'))b.onclick=()=>ask(+b.dataset.sample)
 for(const b of $$('.prevEpoch,.leftDial'))b.onclick=()=>select(i-1)
 for(const b of $$('.nextEpoch,.rightDial'))b.onclick=()=>select(i+1)
 $('.enterKey').onclick=()=>ask((q+1)%prompts.length)
 $('#repeat').onclick=()=>tune()
 $('#machineDetail').onclick=()=>api.detail(stations[i].event.i)
 $('#compare').onclick=compare
 tune(true,true)
 return {
  keys(ev){
   if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){ev.preventDefault();select(i+(ev.key==='ArrowRight'?1:-1))}
   if(ev.key==='ArrowUp'||ev.key==='ArrowDown'){ev.preventDefault();ask((q+(ev.key==='ArrowDown'?1:-1)+prompts.length)%prompts.length)}
   if(ev.key==='Home'||ev.key==='End'){ev.preventDefault();select(ev.key==='Home'?0:stations.length-1)}
   if(/^[1-4]$/.test(ev.key))ask(+ev.key-1)
  },
  pause(){paused=true;clearTimeout(delay)},resume(){paused=false;startTimer()},
  destroy(){clearTimeout(delay);mode='off'}
 }
}
