import {lens,cosmos} from './theater.js'
import {byId} from './history.js'
import {drawing} from './routes.js'
import {cabinetImage,$,$$,icon,nav} from './common.js'
const copy=[
 '转动一枚棋子，走进历史现场。',
 '在哪一站，语言遇到了图像？',
 '同一句话，谁更懂你？'
]
export function foyer(scene,_,api){
 const hero=`<div class="stage" aria-hidden="true"><div class="field"><div class="mist"></div><div class="disk"></div><div class="ringplate"></div></div><div id="sculpt">${cosmos()}<canvas id="art"></canvas></div></div>`
 const map=`<div class="coverMap" aria-hidden="true" inert>${drawing()}</div>`
 const terminal=`<div class="coverMonitor" aria-hidden="true">
    <div class="machine"><img class="cabinet" draggable="false" src="${cabinetImage}" alt="">
    <div class="glass"></div>
    <div class="tube">
      <div class="terminalHeader"><span class="deviceName">ELIZA</span><time>1966</time></div>
      <div class="transmission"><div class="request">我有点孤独。</div>
      <div class="response">你常常觉得孤独吗？<span class="beam"></span></div></div>
      <div class="protocol"><span>规则匹配</span><b>01 / 05</b></div>
    </div></div>
   </div>`
 scene.innerHTML=`<div class="foyer arrive"><h1 class="screenOnly">AI 纪年，三种读法</h1>
  ${nav.map(([id,label,symbol],i)=>`<a href="#${id}" class="portal portal-${id}" data-portal="${id}">
  <div class="vignette" aria-hidden="true">${[hero,map,terminal][i]}</div>
  <div class="coverInfo"><div class="coverIndex"><span>0${i+1}</span><i></i>${icon(symbol)}</div>
  <div class="coverName"><h2>${label}</h2><span class="enterView">${icon('arrow-up-right')}</span></div>
  <p>${copy[i]}</p></div>
  </a>`).join('')}
 </div>`
 const station=$('.coverMap #you')
 station.setAttribute('transform','translate(617,197)')
 $('.coverMap [data-stop="transformer"]').classList.add('current')
 const actor=lens(scene,innerWidth<760?18400:38000,api)
 actor.show(byId('deep-blue'),true)
 for(const a of $$('[data-portal]'))a.onclick=ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return
  ev.preventDefault()
  $('nav a[data-mode="'+a.dataset.portal+'"]').click()
 }
 api.remember()
 return {
  keys(ev){if(/^[123]$/.test(ev.key)){ev.preventDefault();$$('[data-portal]')[+ev.key-1].click()}},
  pause:actor.pause,resume:actor.resume,destroy:actor.destroy
 }
}
