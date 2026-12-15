import {collectionPage,poster} from './collection.js'
import {storyFor} from './entries.js'
// The wall and the text are two ways to browse the same collection.
// Films are read from an external catalogue so that adding a film does not
// require rebuilding the application or creating a journal entry.
export const films=new Map((Array.isArray(window.FILMS)?window.FILMS:[])
 .filter(f=>f&&/^[a-zA-Z0-9_-]+$/.test(f.id)&&typeof f.title==='string'&&f.src&&f.poster)
 .map(f=>['film/'+f.id,f]))
import {applications} from './authored.js'
const works=[
  ...Array.from(applications,([id,app])=>({id,app,title:app.title,description:app.description,poster:app.cover,note:app.introId})),
  ...Array.from(films,([id,item])=>({id,title:item.title,description:item.description||'',poster:item.poster,film:item})),
  {id:'print',title:'记忆显影',description:'黑白照片里有一辆旧自行车。\n三个人记得三种颜色，你相信哪一种？',note:storyFor('memory')?.id},
  {id:'tide',title:'引力潮汐',description:'如果月亮只有掌心那么大，\n你会把海水引向哪里？',note:storyFor('tideletter')?.id},
  {id:'seed',title:'电子种子',description:'把一粒光埋进黑暗里。\n用指尖决定它开花的速度和姿态。',note:storyFor('seedletter')?.id}
]
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=n=>String(n).padStart(2,'0')
function lengthOf(f){
  const t=Math.max(0,Math.round(f.duration)||0)
  return (t>=3600?Math.floor(t/3600)+':':'')+pad(Math.floor(t/60)%60)+':'+pad(t%60)
}
const butterfly=storyFor('butterfly')
const objects=[
  ['butterfly','蝴蝶','我总在想，如果一台机器有了好奇心，它会问出什么样的问题？',butterfly?.id||'journal',butterfly?'读《'+safe(butterfly.title)+'》':'去阅览室'],
  ['device-laptop','电脑','有些问题我喜欢写成代码。比如，把一座城交给你，九十年后它会变成什么样？','lab','去实验室'],
  ['plant-2','绿植','想象一下，十年后这株绿植已经长到了窗外。那时的你，最想知道今天的什么事？','postcard','写一张未来明信片']
]
let selection=0,object=0
const q=s=>document.querySelector(s)
export const names=Object.fromEntries(works.map(w=>[w.id,w.title]))
export function remember(id) {
  const i=works.findIndex(w=>w.id===id)
  if(i>=0)selection=i
}
export const index=(num,name)=>'<div class="room-index"><span>0'+num+'</span>'+name+'</div>'
function artwork(w,ctx){
  return {title:w.title,href:'#'+w.id,kind:w.film?1:w.app?3:2,src:w.poster||ctx.stills[w.id],duration:w.film?lengthOf(w.film):''}
}
export function gallery({icon}){
  return index(1,'暗房')+'<div id="selected-print" aria-live="polite"></div>'+
   '<div class="reel-nav"><a class="back" href="#collection">'+icon['layout-grid']+'全部作品</a>'+
   '<div><button id="before-work" aria-label="上一件作品">'+icon['chevron-left']+'</button>'+
   '<span id="reel-position"></span><button id="after-work" aria-label="下一件作品">'+icon['chevron-right']+'</button></div></div>'+
   '<div class="filmstrip" role="group" aria-label="选一张相片"></div>'
}
export function collection(ctx){
  return collectionPage({icon:ctx.icon,noun:'作品',room:'暗房',back:'#works',listID:'prints',
    filters:['影片','互动','软件'],items:works.map(w=>artwork(w,ctx))})
}
export function study({icon}){
  return index(4,'书房')+'<h1 id="title" tabindex="-1">Winston Qin</h1>'+
    '<p class="lead bio">我对 AI 和人类的未来充满好奇。<br>这栋楼里，住着一些我舍不得放下的问题。</p>'+
    '<div class="objects" role="group" aria-label="探索书房里的物件">'+objects.map(([symbol,name],i)=>
      '<button data-object="'+i+'">'+icon[symbol]+name+'</button>').join('')+
    '</div><div class="question" aria-live="polite"></div>'
}
// Keep alternative keyboard/touch targets in the reading column for every 3D link.
export function pointTo({model,flat},type,names,select){
  if(flat)return {destroy(){},mark(){}}
  const field=document.createElement('div')
  field.className='object-targets '+type
  field.setAttribute('aria-hidden','true')
  const buttons=names.map((name,i)=>{
    const el=document.createElement('button')
    el.tabIndex=-1
    el.title=name
    el.onclick=()=>select(i)
    field.append(el)
    return el
  })
  q('#scene').append(field)
  model.targetObjects((i,x,y,s)=>{
    const el=buttons[i]
    if(!el)return
    el.style.left=x.toFixed(1)+'px'
    el.style.top=y.toFixed(1)+'px'
    el.style.setProperty('--unit',s.toFixed(1)+'px')
  })
  return {
    mark(i){buttons.forEach((el,n)=>el.classList.toggle('active',n===i))},
    destroy(){model.targetObjects(null);field.remove()}
  }
}
function wire(buttons,select){
  buttons.forEach((b,i)=>{
    b.onclick=()=>select(i)
    b.onkeydown=e=>{
      const order=['ArrowRight','ArrowLeft','Home','End'].indexOf(e.key)
      if(order<0)return
      e.preventDefault()
      const n=[(i+1)%buttons.length,(i+buttons.length-1)%buttons.length,0,buttons.length-1][order]
      buttons[n].focus()
      select(n)
    }
  })
}
export function attachGallery(ctx){
  const {icon,model}=ctx,slot=q('.filmstrip')
  let mounted=true,start=-1,buttons=[],photos=[],hanging
  const choose=i=>{if(i===selection)location.hash=works[i].id;else select(i)}
  function paint(){
    if(mounted)model.hang?.(photos,selection-start)
  }
  function display(first){
    start=first
    const group=works.slice(first,first+3)
    slot.innerHTML=group.map((work,j)=>'<button class="frame" data-frame="'+(first+j)+'" title="'+safe(work.title)+'">'+poster(artwork(work,ctx),icon)+
      '<span class="legend"><b>'+pad(first+j+1)+'</b><span>'+safe(work.title)+'</span></span></button>').join('')
    buttons=[...slot.querySelectorAll('button')]
    photos=buttons.map(b=>b.querySelector('img'))
    photos.forEach(img=>img.onload=paint)
    hanging?.destroy()
    hanging=pointTo(ctx,'hanging',group.map(w=>w.title),j=>choose(start+j))
    buttons.forEach((b,j)=>{
      const i=start+j
      b.onclick=()=>choose(i)
      b.onkeydown=e=>{
        const dest={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:works.length-1}[e.key]
        if(dest===undefined)return
        e.preventDefault()
        select(dest)
        buttons[selection-start].focus({preventScroll:true})
      }
    })
  }
  function select(i){
    selection=(i+works.length)%works.length
    if(start<0||selection<start||selection>=start+3)display(Math.min(Math.max(0,selection-1),works.length-3))
    const {id,title,description,note,film,app}=works[selection]
    const details=film?'<span class="film-info">'+icon.movie+'短片<i></i>'+lengthOf(film)+'</span>':''
    q('#selected-print').innerHTML='<h1 id="title" tabindex="-1" class="'+(title.length>8?'long-name':'')+'">'+safe(title)+'</h1>'+
      '<p class="lead">'+safe(description)+'</p><div class="gallery-links"><a href="#'+id+'" class="cta">'+
      (film?'进入放映室':app?'查看软件':'打开作品')+icon['arrow-up-right']+'</a>'+
      (note?'<a class="back" href="#'+note+'">'+icon['book-2']+(app?'读介绍':'延伸阅读')+'</a>':details)+'</div>'
    q('#reel-position').innerHTML='<b>'+pad(selection+1)+'</b> / '+pad(works.length)
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===selection-start)))
    paint()
    hanging.mark(selection-start)
  }
  q('#before-work').onclick=()=>select(selection-1)
  q('#after-work').onclick=()=>select(selection+1)
  select(selection)
  return {destroy(){mounted=false;hanging.destroy();model.hang?.(null)}}
}
export function attachStudy(ctx){
  const buttons=[...document.querySelectorAll('[data-object]')]
  const spots=pointTo(ctx,'desk',objects.map(o=>o[1]),select)
  function select(i){
    object=i
    const [,,thought,url,label]=objects[i]
    q('.question').innerHTML='<p>'+thought+'</p><a class="cta" href="#'+url+'">'+label+ctx.icon['arrow-narrow-right']+'</a>'
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
    spots.mark(i)
  }
  wire(buttons,select)
  select(object)
  return spots
}
