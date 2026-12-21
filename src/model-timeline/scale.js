import {day,years,pad,clamp} from './core.js'
export const tick=(year,m=0,d=1)=>Date.UTC(year,m,d)/day
export const fullSpan=(years.at(-1)-years[0]+1)*12
export const first=tick(years[0]),end=tick(years.at(-1)+1)
const ym=t=>{const d=new Date(t*day);return [d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()]}
export function add(t,months){
 const [y,m,d]=ym(t)
 return Math.min(tick(y,m+months,d),tick(y,m+months+1)-1)
}
export function period(t,span){
 if(span===fullSpan)return first
 const [y,m]=ym(t)
 return tick(y,Math.floor(m/span)*span)
}
export function windowOf(anchor,span){
 const a=clamp(Math.round(anchor),first,add(end,-span))
 return [a,span===fullSpan?end:Math.min(end,add(a,span))]
}
export function ticks(a,b,span){
 let list=[]
 let [y,m]=ym(a)
 for(let t=tick(y,m);t<b;t=add(t,1)){
  const [year,month]=ym(t)
  const z=add(t,1)
  if(span===fullSpan&&month!==0)continue
  if(span===1){
   for(let j=t;j<z;j+=7)if(j>=a&&j<b)list.push({t:j,label:(month+1)+'.'+pad(ym(j)[2])})
  }else list.push({t,label:span===fullSpan?year:(month+1)+' 月',major:month===0})
 }
 return list.filter((item,i)=>item.t>=a&&item.t<b-(span===fullSpan?100:span>=6?12:span>1?7:2))
}
export function concise(e){
 const short={'gpt-53-spark':'Codex Spark','gpt-53-codex':'5.3 Codex','gpt-53':'5.3 Instant','gpt-55-instant':'5.5 Instant','qwen-35-mid':'3.5 · 27–122B','qwen-35-small':'3.5 · 0.8–9B','qwen-3-thinking':'235B Thinking','qwen-3-instruct':'235B Instruct','ds-v4-vision':'V4 Vision Exp','r1-distill-q':'R1 · Qwen','r1-distill-l':'R1 · Llama','glm-41v':'4.1V 9B','gemini-25-pro-0605':'2.5 Pro 06-05','grok-420-ma':'4.20 Multi','gpt-4o-real':'4o Realtime','gpt-35-16k':'3.5 16K','gpt-4-vision':'4 Turbo Vision','gemini-2-thinking':'2.0 Thinking'}
 if(short[e.id])return short[e.id]
 const str=e.name.replace(/^Claude /,'').replace(/^OpenAI /,'')
 .replace(/^DeepSeek[- ]/,'').replace(/^Qwen(?=\d)/,'').replace(/^Gemini /,'').replace(/^GLM-/,'')
 .replace(/^Kimi /,'').replace(/^MiniMax[- ]/,'').replace(/^Mistral /,'')
 .replace(/^Grok (?=\d)/,'').replace(/^Llama (?=\d)/,'')
 .replace(/Flash-Lite/,'Lite').replace(/-Preview| Preview/,'').replace(/-Thinking/,'')
 .replace(/-?\b20\d\d\b$/,'').replace('系 列','').replace(' 系列','').replace(' · ',' ')
 return str||e.name
}
export function pack(events,focus,pixels,W,compact,measure){
 const groups=[]
 for(const e of events){
  const last=groups.at(-1)
  if(last&&last[0].date===e.date)last.push(e);else groups.push([e])
 }
 const importance=e=>e===focus?100:e.line==='Opus'?15:/^(gpt-6|gpt-5|r1|gpt-1|chatgpt|claude-1)/.test(e.id)?8:e.kind==='正式发布'||e.kind==='开放权重'?3:1
 function cell(a){
  const e=a.reduce((q,r)=>importance(q)>=importance(r)?q:r)
  const v=concise(e),x=clamp(pixels(e.t),7,W-7)
  let label=v
  if(v.length>17)label=v.replace(/[- ]?(?:\d+B-A\d+B|A\d+B).*/,'').replace(/ · .*/,'').replace(/-Instruct.*/,'')||v
  if(label.length>17)label=label.slice(0,11)+'…'+label.slice(-4)
  const extra=a.length>1?(compact?8+6*String(a.length-1).length:String(a.length-1).length>1?31:25):0
  const span=Math.min(W-16,Math.ceil(measure(label))+extra+(compact?16:21))
  return {a,e,v,label,x,span,score:importance(e)}
 }
 function layout(list,multi){
  const used=[[],[]],out=[]
  for(const item of list.slice().sort((x,y)=>y.score-x.score||x.x-y.x)){
   const {a,e,label,x,span}=item
   let picked
   for(const r of (multi?[0,1]:[0])){
    for(const reverse of [x+span-7>W,!(x+span-7>W)]){
     const start=reverse?x+7-span:x-7,stop=start+span
     if(start<-.5||stop>W+.5||used[r].some(([s,z])=>s<stop+4&&z+4>start))continue
     picked={...item,start,reverse,row:multi?r:2}
     used[r].push([start,stop])
     break
    }
    if(picked)break
   }
   if(!picked)return null
   out.push(picked)
  }
  return out.sort((a,b)=>a.x-b.x)
 }
 for(let n=0;n<=events.length;n++){
  const a=groups.map(cell)
  const placed=layout(a,false)||layout(a,true)
  if(placed)return placed
  if(groups.length<2)return a.map(t=>({...t,start:0,row:2,span:W}))
  let dist=Infinity,k=0
  for(let i=0;i<a.length-1;i++){
   const v=a[i],w=a[i+1]
   const score=(w.x-v.x)*(1+(v.a.length+w.a.length)*.07)+Math.max(v.score,w.score)*.22+Math.min(v.score,w.score)*1.7
   if(score<dist){k=i;dist=score}
  }
  groups[k].push(...groups.splice(k+1,1)[0])
 }
 return []
}
