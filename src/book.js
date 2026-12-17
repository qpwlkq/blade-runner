import {safe} from './authored.js'
import {site} from './runtime.js'
import {index,pointTo} from './rooms.js'
import {engrave} from './engrave.js'
import {attachOutline} from './outline.js'
const saved=new Set()
let large=false,filter='全部',lastPick=''
const key='lit-windows:reading:v1'
try{
  const data=JSON.parse(localStorage.getItem(key))
  if(Array.isArray(data?.saved))for(const id of data.saved)if(typeof id==='string')saved.add(id)
  large=data?.large===true
}catch{}
function persist(){
  try{localStorage.setItem(key,JSON.stringify({saved:[...saved],large}));return true}catch{return false}
}
const q=s=>document.querySelector(s)
const matches=s=>filter==='全部'||filter===s.kind||filter==='书签'&&saved.has(s.id)
function flip(){
  const sorted=site.posts
  if(!sorted.length)return
  const pool=sorted.filter(s=>matches(s)&&s.id!==lastPick)
  const use=pool.length?pool:sorted.filter(matches)
  lastPick=use[Math.floor(Math.random()*use.length)].id
  location.hash=lastPick
}
export function journal({icon}){
  const sorted=site.posts
  const directory='<a class="directory-link" href="./directory.html">'+icon['layout-grid']+'全站目录</a>'
  if(!sorted.length)return index(3,'文章')+'<h1 id="title" tabindex="-1">阅览室</h1><p class="empty-books">第一篇文章还在写作中。</p>'+directory
  if(!sorted.some(matches))filter='全部'
  const filters=[...new Set(['全部',...sorted.map(s=>s.kind),'书签'])]
  return index(3,'文章')+'<div class="shelf"><h1 id="title" tabindex="-1">阅览室</h1>'+
    '<button class="back" id="random-page">'+icon['arrows-shuffle']+'随手翻一篇</button></div>'+
    '<div class="subjects" role="group" aria-label="按类别找文章">'+
    filters.map(v=>'<button data-subject="'+safe(v)+'">'+(v==='书签'?icon.bookmark:'')+safe(v)+'</button>').join('')+
    '</div><div class="rows" aria-live="polite"></div>'+directory
}
export function attachJournal(ctx){
  const sorted=site.posts
  if(!sorted.length)return
  const {icon}=ctx
  const controls=[...document.querySelectorAll('[data-subject]')]
  function show(){
    const items=sorted.filter(matches)
    controls.forEach(b=>b.setAttribute('aria-pressed',String(filter===b.dataset.subject)))
    q('.rows').innerHTML=items.map(s=>'<a class="entry" href="#'+s.id+'"><time class="entrydate">'+
      s.date.slice(5)+'</time><span>'+safe(s.title)+'</span><small>'+safe(s.kind)+'</small>'+
      (saved.has(s.id)?'<i aria-label="已收藏">'+icon.bookmark+'</i>':icon['arrow-up-right'])+'</a>').join('')||
      '<p class="empty-books">读到喜欢的文章，点一下书签，就能在这里找到它。</p><button class="cta" id="all-books">看看全部文章'+icon['arrow-narrow-right']+'</button>'
    if(!items.length)q('#all-books').onclick=()=>{filter='全部';show()}
  }
  controls.forEach(b=>b.onclick=()=>{filter=b.dataset.subject;show()})
  show()
  function random(){
    if(!sorted.some(matches))filter='全部'
    flip()
  }
  q('#random-page').onclick=random
  return pointTo(ctx,'lamp',['随手翻一篇'],random)
}
const leads={
  butterfly:['lab','去实验室'],moon:['about','去书房坐坐'],memory:['print','打开《记忆显影》'],
  seedletter:['seed','打开《电子种子》'],tideletter:['tide','打开《引力潮汐》']
}
export function essay(s,{icon}){
  const sorted=site.posts
  const other=sorted[(sorted.indexOf(s)+1)%sorted.length]
  const target=s.project?[s.project,'查看作品 · '+s.projectTitle]:leads[s.id]
 const go=target?'<a class="cta" href="#'+target[0]+'">'+safe(target[1])+icon['arrow-up-right']+'</a>':''
 const art=s.cover?'<img class="article-cover" src="'+safe(s.cover)+'" alt="">':'<canvas id="engraving" width="1000" height="625" aria-hidden="true"></canvas>'
 return '<div class="paper-nav"><a class="back" href="#journal">'+icon['arrow-narrow-left']+'阅览室</a>'+
    '<button id="outline-toggle" type="button" aria-controls="outline" aria-expanded="false" hidden>'+icon['book-2']+'目录</button>'+
    '<div id="outline" role="navigation" aria-label="文章目录" hidden></div>'+
    '<button aria-label="切换字号" title="切换字号" aria-pressed="'+large+'" id="font" class="tool">'+icon['letter-case']+'</button>'+
    '<button id="save-note" class="tool">'+icon.bookmark+'</button><i id="read-line"></i></div>'+
    '<div class="spread"><div class="cover-plate"><div class="plate-text"><div class="label">'+safe(s.kind)+'　/　'+safe(s.date)+'</div>'+
    '<h1 id="title" tabindex="-1">'+safe(s.title)+'</h1></div>'+art+
    '<p>'+safe(s.excerpt)+'</p>'+(s.project?go:'')+'</div>'+
    '<article class="prose'+(large?' large':'')+'">'+s.html+
    '<div class="closing">'+(s.project?'':go)+
    (other===s?'':'<a class="continue" href="#'+other.id+'"><small>下一篇</small>'+safe(other.title)+icon['arrow-narrow-right']+'</a>')+
    '</div></article></div>'
}
export function attachEssay(s,{notice}){
  lastPick=s.id
  const page=q('#page'),save=q('#save-note'),font=q('#font'),line=q('#read-line')
  const detachOutline=attachOutline(page)
  const progress=()=>{
    const length=page.scrollHeight-page.clientHeight
    line.hidden=length<20
    line.style.transform='scaleX('+(length>0?page.scrollTop/length:0)+')'
  }
  function sync(){
    save.setAttribute('aria-pressed',String(saved.has(s.id)))
    save.title=saved.has(s.id)?'移除书签':'添加书签'
    save.setAttribute('aria-label',save.title)
  }
  sync()
  font.onclick=()=>{
    large=!large
    q('article').classList.toggle('large',large)
    font.setAttribute('aria-pressed',String(large))
    persist()
    progress()
  }
  save.onclick=()=>{
    if(saved.has(s.id))saved.delete(s.id)
    else saved.add(s.id)
    if(filter==='书签'&&!saved.size)filter='全部'
    const written=persist()
    sync()
    notice((saved.has(s.id)?'已加入书签':'已移除书签')+(written?'':'，仅此页面有效'))
  }
  if(q('#engraving'))engrave(q('#engraving'),s.id)
  const ro=new ResizeObserver(progress)
  ro.observe(page)
  ro.observe(q('.spread'))
  page.addEventListener('scroll',progress,{passive:true})
  progress()
  return {destroy(){detachOutline();ro.disconnect();page.removeEventListener('scroll',progress)}}
}
