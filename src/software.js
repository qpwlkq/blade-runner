import {zaohai} from './hosted-labs.js'

const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,ch=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[ch])

// A demo can live alongside the site or on a different host. Never allow
// a front-matter value to introduce an executable URL.
function url(value, image=false) {
  const raw=String(value??'').trim()
  if(!raw)return ''
  if(image&&/^data:image\/(?:png|jpe?g|gif|webp|avif|svg\+xml)[;,]/i.test(raw))return escapeHTML(raw)
  try {
    const resolved=new URL(raw,'https://example.invalid/')
    if(/^https?:$/.test(resolved.protocol))return escapeHTML(raw)
  } catch {}
  return ''
}

export function software(item,{icon}) {
  const title=escapeHTML(item.title)
  const articles=item.articles||[]
  const intro=articles.find(note=>note.id===item.introId)||articles[0]
  const repo=url(item.repo),demo=url(item.url),cover=url(item.cover,true)
  const theater=item.url===zaohai
  const launch=item.game?'开始游戏':theater?'进入剧场':item.exhibition?'进入展览':'体验软件'
  const outbound=' target="_blank" rel="noopener noreferrer"'
  const external=icon['arrow-up-right']
  const nav='<div class="app-nav"><a class="back" href="#collection">'+icon['arrow-narrow-left']+'回到作品集</a>'+
    (repo?'<a class="back" href="'+repo+'"'+outbound+'>查看源码'+external+'</a>':'')+'</div>'
  const actions=(demo?'<a class="cta app-launch" href="'+demo+'"'+outbound+'>'+launch+external+'</a>':'')+
    (intro?'<a class="cta app-read" title="'+escapeHTML(intro.title)+'" href="#'+escapeHTML(intro.id)+'">'+
      icon['book-2']+(item.introId===''?'读手记':'读介绍')+'</a>':'')
  const image='<img src="'+cover+'" alt="'+title+' · 作品封面">'
  const artwork=(item.game||theater)&&demo?'<a class="'+(theater?'theater-cover':'game-cover')+'" aria-label="'+launch+' · '+title+'" href="'+demo+'"'+outbound+'>'+image+'</a>':image
  const visual=cover?'<figure class="app-cover">'+
    '<img src="'+cover+'" class="app-glow" aria-hidden="true" alt="">'+artwork+'</figure>':''
  const hero='<div class="app-hero'+(visual?'':' app-text-only')+'">'+
    '<div class="app-info"><div class="app-label">'+(item.game?'游戏':theater?'互动剧场':item.exhibition?'互动展览':'软件')+
      (item.date?'<time>'+escapeHTML(item.date)+'</time>':'')+'</div>'+
    '<h1 id="title" tabindex="-1"'+(String(item.title).length>5?' class="app-long"':'')+'>'+title+'</h1>'+
    (item.description?'<p><span>'+escapeHTML(item.description).replace(/([，。！？；])(?=.)/g,'$1</span><span>')+'</span></p>':'')+
    (actions?'<div class="app-actions">'+actions+'</div>':'')+
    '</div>'+visual+'</div>'
  const body=item.html?'<article class="app-body prose">'+item.html+'</article>':''
  const list=articles.length?'<section class="app-articles"><h2>相关文章</h2>'+
    '<div>'+articles.map(note=>'<a href="#'+escapeHTML(note.id)+'">'+
      '<time>'+escapeHTML(note.date)+'</time>'+
      '<span>'+escapeHTML(note.title)+'</span><small>'+escapeHTML(note.kind)+'</small>'+icon['arrow-narrow-right']+
    '</a>').join('')+'</div></section>':''
  return '<div class="app-sheet">'+nav+hero+body+list+'</div>'
}
