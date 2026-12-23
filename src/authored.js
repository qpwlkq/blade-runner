import {chronicle,modelTimeline,zaohai} from './hosted-labs.js'
// The slug is stable. Each view has a different job and shares the same source.
export const safe=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const stamp=e=>e.date.replaceAll('-','.')
const name=e=>(e.draft?'[草稿] ':'')+e.title
function artwork(seed){
 let n=12
 for(const c of seed)n=(n*31+c.codePointAt(0))%1337
 let lines=''
 for(let i=0;i<65;i++){
  const y=i*3
  lines+='<path d="M-24 '+(220+y)+' Q155 '+(420-y)+' 386 '+(210+y*.7)+' T 841 '+(200+y)+'" />'
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><rect width="800" height="450" fill="#0d0e14"/><g transform="rotate('+(n%25-12)+' 400 225)"><circle cx="'+(290+n%205)+'" cy="180" r="122" fill="hsl('+(14+n%32)+',84%,67%)"/><g fill="none" stroke="#cb9b67" stroke-width="1" opacity=".65">'+lines+'</g></g></svg>'
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
export const plates=['butterfly','memory','moon','seedletter','tideletter']
// Append new filters so the existing gallery filter IDs stay stable.
export const workKinds=['影片','互动','软件','游戏']
export function workKind({film,app}){
 if(film)return '影片'
 if(app?.game)return '游戏'
 return !app||app.exhibition?'互动':'软件'
}
export function authored(entries){
  const applications=new Map(entries.filter(e=>e.type!=='post').map(e=>{
   const id='work/'+e.slug
   return [id,{id,slug:e.slug,cover:e.cover||artwork(e.slug),title:name(e),description:e.description,url:e.url,game:e.category==='游戏',exhibition:e.url===chronicle||e.url===modelTimeline||e.url===zaohai,repo:e.repo,date:stamp(e),
     introId:e.type==='both'?'post/'+e.slug:'',html:e.type==='work'?e.html:'',articles:[]}]
  }))
  const posts=entries.filter(e=>e.type!=='work').map(e=>{
   const app=applications.get('work/'+(e.type==='both'?e.slug:e.related))
   const plate=plates.includes(e.slug)&&e.type==='post'&&!app
   const s={id:plate?e.slug:'post/'+e.slug,title:e.type==='both'&&e.articleTitle?(e.draft?'[草稿] ':'')+e.articleTitle:name(e),
     kind:e.category||(app?'开发手记':'随笔'),date:stamp(e),excerpt:e.description,cover:e.cover||app?.cover||(plate?'':artwork(e.slug)),
     html:e.html||'<p>这篇文章还在写作中。</p>',project:app?.id,projectTitle:app?.title}
   if(app){
     const summary={id:s.id,title:s.title,date:s.date,kind:s.kind}
     if(s.id===app.introId)app.articles.unshift(summary)
     else app.articles.push(summary)
   }
   return s
  })
  return {applications,posts}
}
