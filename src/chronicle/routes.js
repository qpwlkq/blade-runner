import {events,byId} from './history.js'
// Curated reading paths. Dates order the stops, connections indicate themes.
const lines=[
 ['language','语言与对话','#d8452a','turing dartmouth eliza transformer bert gpt3 chatgpt gpt4',[[73,82],[502,82],[617,197],[732,82],[963,82],[1080,199],[1080,340]]],
 ['vision','视觉与学习','#155eb1','perceptron backprop lenet imagenet alexnet clip gpt4',[[73,340],[255,340],[306,289],[550,289],[601,340],[1080,340]]],
 ['play','博弈与推理','#07826c','dartmouth deep-blue alphago o1 r1',[[210,82],[210,136],[157,189],[157,390],[214,447],[960,447],[1000,407],[1080,407]]],
 ['create','生成与创作','#e49610','backprop gan transformer clip dalle chatgpt',[[255,340],[255,260],[318,197],[617,197],[770,350],[790,350],[941,199],[1080,199]]],
 ['science','科学发现','#8052ab','alphago fold fold3 evolve distance',[[405,447],[499,541],[624,541],[696,469],[788,469],[860,541],[1080,541]]]
]
export const routes=lines.map(([id,name,color,stops,path],j)=>({id,name,color,n:j+1,stops:stops.split(' ').map(byId),path}))
export const routeList=e=>routes.filter(l=>l.stops.includes(e))
export const coords={
 turing:[73,82,'down'],dartmouth:[210,82,'up'],eliza:[338,82,'down'],transformer:[617,197,'downL'],bert:[763,82,'up'],gpt3:[903,82,'down'],chatgpt:[1080,199,'upLeft'],gpt4:[1080,340,'upR'],
 perceptron:[73,340,'up'],backprop:[255,340,'down'],lenet:[367,289,'down'],imagenet:[494,289,'down'],alexnet:[626,340,'down'],clip:[790,345,'down'],
 'deep-blue':[157,217,'left'],alphago:[405,447,'up'],o1:[877,447,'up'],r1:[1080,407,'down'],
 gan:[441,197,'up'],dalle:[969,199,'down'],
 fold:[544,541,'down'],fold3:[741,469,'down'],evolve:[901,541,'down'],distance:[1080,541,'down']
}
const labels={dartmouth:'达特茅斯',perceptron:'感知机','deep-blue':'深蓝',o1:'o1',distance:'单位距离',r1:'DeepSeek-R1'}
export const W=1160,H=620
function track(p,j){
 const off=(from,to)=>{const dx=to[0]-from[0],dy=to[1]-from[1],d=Math.hypot(dx,dy),r=Math.min(17,d*.31);return [from[0]+dx*r/d,from[1]+dy*r/d]}
 return p.map((q,i)=>i===0?'M'+q:i===p.length-1?'L'+q:'L'+off(q,p[i-1])+'Q'+q+' '+off(q,p[i+1])).join(' ')
}
function renderLine(l){
 const d=track(l.path)
 return `<g class="mline" data-line="${l.id}" style="--lc:${l.color}">
  <path class="casing" d="${d}"/><path id="rail-${l.id}" class="inkline" d="${d}"/>
  <path class="dash" d="${d}"/><path class="pickLine" data-rail="${l.id}" d="${d}"><title>${l.n} 号线 · ${l.name}</title></path>
 </g>`
}
function station(e){
 const [x,y,pos]=coords[e.id]
 const colors=routeList(e)
 const terminal=colors.find(q=>q.stops.at(-1)===e||q.stops[0]===e),multi=colors.length>1
 const [tx,ty,anchor]=({up:[0,-41,'middle'],upLeft:[-62,-42,'end'],down:[0,36,'middle'],left:[-22,-4,'end'],downL:[-20,33,'end'],upR:[-21,-37,'end']})[pos]
 const label=labels[e.id]||e.name
 const color=colors[0].color
 const center=multi?`<circle r="13.4" fill="var(--paper)" stroke="#192220" stroke-width="4.5"/><circle r="5.5" fill="#172323"/>`:terminal?`<circle r="13.7" fill="${color}"/><text fill="white" text-anchor="middle" font-weight="700" font-size="17" y="6">${terminal.n}</text>`:`<circle r="8.4" fill="var(--paper)" stroke="${color}" stroke-width="4.8"/>`
 return `<g data-stop="${e.id}" role="button" tabindex="0" aria-label="${e.year} 年，${e.name}，${colors.map(f=>f.n+' 号线').join('和')}" class="station${multi?' multi':''}" transform="translate(${x},${y})">
 <circle r="22" fill="transparent"/><circle r="22" fill="none" stroke="currentColor" class="selection"/><g class="center">${center}</g>
 <text class="station-name" x="${tx}" y="${ty}" text-anchor="${anchor}">${label}</text>
 <text class="station-year" x="${tx}" y="${ty+20}" text-anchor="${anchor}">${e.year}</text>
 </g>`
}
export function drawing(){
 let lines=[2,4,1,0,3].map(i=>renderLine(routes[i])).join('')
 return `<svg class="plan" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-label="1950 到 2026 年，五条主题线路，二十四个站点">
 <g class="terrain" aria-hidden="true">
  <path fill="none" stroke="#d3e1db" stroke-width="27" d="M-100 599 Q10 458 175 498T482 420T774 165T1220 81"/>
  <path fill="none" stroke="#efeee6" stroke-width="1.3" stroke-dasharray="9 4" d="M-100 599 Q10 458 175 498T482 420T774 165T1220 81"/>
  <g fill="none" stroke="#c2c6b6" stroke-width="1" opacity=".44">
   <path d="M-70 163H457L530 90V-40M-10 438H92L234 580V700M375 640L282 547V286L487 81V-40M795 -30V205L676 324V610M680 215H835L910 290H1300M1168 469H942L786 313H627L481 167H220L31 356V720M881 -44V178L1130 427V640M-49 365H73L230 207V-12"/>
  </g>
 </g>
 <g fill="none" stroke-linejoin="round" stroke-linecap="round">${lines}</g>
 ${events.map(station).join('')}
 <g id="you" aria-hidden="true" pointer-events="none">
  <path d="M-20 -44a20 20 0 1 1 40 0Q20 -33 0 -13Q-20 -33 -20 -44" fill="#172624" stroke="var(--paper)" stroke-width="2"/>
  <circle cy="-44" r="7" fill="var(--paper)"/>
 </g></svg>`
}
