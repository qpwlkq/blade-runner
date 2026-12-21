import {makers,snapshot,csvData}from'./catalog.js'
export {makers,snapshot,csvData}
export const qs=(s,root=document)=>root.querySelector(s)
export const qa=(s,root=document)=>Array.from(root.querySelectorAll(s))
export const pad=(x,n=2)=>String(x).padStart(n,'0')
export const clamp=(x,m,M)=>Math.max(m,Math.min(M,x))
export const day=86400000
export const rMotion=matchMedia('(prefers-reduced-motion: reduce)')
export const small=matchMedia('(max-width: 760px)')
export const date=e=>e.date.replaceAll('-','.')
export const toISO=t=>new Date(t*day).toISOString().slice(0,10)
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const sig=s=>s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g,'')
export const records=sourceData.map((e,i)=>{
 const year=+e.date.slice(0,4), month=+e.date.slice(5,7)
 const [orgName,icon,initial,hue,syns]=makers[e.org]
 const search=[e.name,e.line,orgName,e.org,syns,e.alias||'',e.tag,e.kind,e.date,e.id].map(sig)
 if(e.org==='anthropic'&&/Claude [0-9.]+ (?:Opus|Sonnet|Haiku)/.test(e.name))search.push(sig(e.name.replace(/Claude ([\d.]+) (\w+)/,'Claude $2 $1')))
 if(e.org==='openai'&&e.name.includes('GPT-5.6 系列'))search.push('gpt56sol','gpt56terra','gpt56luna')
 return {...e,i,year,month,t:Date.parse(e.date)/day,orgName,hue,search}
})
export const recordMap=new Map(records.map(e=>[e.id,e]))
export const get=id=>recordMap.get(id)
export const years=Array.from(new Set(records.map(e=>e.year)))
export const family=e=>records.filter(a=>a.org===e.org&&a.line===e.line)
export const company=e=>records.filter(a=>a.org===e.org)
export const del=(a,b)=>Math.abs(a.t-b.t)
export const ico=(k,c='')=>`<svg class="i ${c}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconSource[k]||''}</svg>`
export function logo(org,extra=''){
 const [label,k,init]=makers[org]
 return `<span class="logo logo-${org} ${extra}" aria-hidden="true">${k?ico('brand-'+k):`<b>${init}</b>`}</span>`
}
export const brand=e=>`<span class="brand">${logo(e.org)}${e.orgName}</span>`
export function btn(action,icon,label,cls='',text=''){
 return `<button class="${cls}" type="button" data-act="${action}" title="${esc(label)}" aria-label="${esc(label)}">${icon?ico(icon):''}${text?`<span>${text}</span>`:''}</button>`
}
export const entry=(e,act,extra='')=>`<button type="button" class="result ${extra}" data-act="${act}" style="--brand:${e.hue}">${logo(e.org)}<span class="rs-main"><strong>${esc(e.name)}</strong><span>${e.orgName} · ${e.kind} · ${e.tag}</span></span><time>${date(e)}</time>${ico('chevron-right')}</button>`
export function signal(s){let h=2077;for(let i=0;i<s.length;i++) h=(Math.imul(h,33)+s.charCodeAt(i))>>>0;return h}
export function rng(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export const font='Space, "Helvetica Neue", Arial, "PingFang SC", sans-serif'
export const mono='Plex, Menlo, Consolas, monospace'
export const tau=Math.PI*2
export const groups={'研究':['研究发布','论文'],'预览':['实验版','研究预览','公开预览','限量预览','首次公布'],'正式发布':['正式发布','产品首发','正式开放','产品上线'],'开放权重':['开放权重'],'API 上线':['API 上线'],'版本更新':['版本更新'],'限定开放':['限定开放']}
export const isMatch=(e,needle)=>{
 const parts=needle.trim().split(/[\s/]+/).map(sig).filter(Boolean)
 if(!parts.length)return !needle.trim()
 if(e.search.some(c=>c.includes(parts.join(''))))return true
 return parts.every(p=>e.search.some((c,j)=>!(j===8&&p.length<4)&&c.includes(p)))
}
export const rank=(e,q)=>{
 const k=sig(q),a=e.search[0]
 if(!k)return 0
 if(k===a)return 8
 if(a.endsWith(k))return 6
 if(a.startsWith(k))return 5
 if(a.includes(k))return 4
 if(e.search[1]===k)return 3
 if(e.search[1].includes(k))return 2
 return 1
}
export function fitCanvas(canvas,w,h,dpr=1){
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
 const g=canvas.getContext('2d')
 g.setTransform(dpr,0,0,dpr,0,0)
 return g
}
