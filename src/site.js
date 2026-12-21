import './discovery.js'
import {listen,site,storyFor} from './runtime.js'
import {software} from './software.js'
import {movie,attachMovie} from './movie.js'
import {activeFilter,attachCollection} from './collection.js'
import {collection,gallery,study,attachGallery,attachStudy,remember} from './rooms.js'
import {journal,essay,attachJournal,attachEssay} from './book.js'
import {createLab} from '../lab/navigation.js'
import {exhibit,attachExhibit} from './exhibits.js'
import {postcard,attachCard} from './card.js'
import {createWalk} from './walk.js'
import {mount} from './tower.js'
import {mountStillSky} from './sky.js'
import {printScene as art} from './print.js'
import {createSound} from './ambience.js'
const icon = ART_ICONS, stills=STILLS
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s)
const host=$('#scene'), page=$('#page'), notice=$('#notice')
const labels={home:'首页',works:'作品',lab:'实验室',journal:'文章',about:'关于我'}
const keys=Object.keys(labels), title='亮着的窗'
let activeView
const focusIDs={home:null,works:2,lab:6,journal:0,about:1}
const pageID={0:'journal',1:'about',2:'works',6:'lab'}
const sound=createSound(), media=matchMedia('(prefers-reduced-motion:reduce)')
const lab=createLab({icon,cue:()=>sound.cue('spot')})
let model,route='',current='',flat=false,audio=false,motion=!media.matches, noticeTimer
function showNotice(s){
  notice.textContent=s;notice.hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>notice.hidden=true,1660)
}
function tool(el,i,label){
  el.innerHTML=icon[i];el.setAttribute('aria-label',label);el.title=label
}
function soundIcon(){
  tool($('#sound'),audio?'volume':'volume-off',(audio?'关闭':'开启')+'环境声')
  $('#sound').setAttribute('aria-pressed',String(audio))
}
function updateMotion(v){
  motion=v
  walk.motion()
  activeView?.motion?.(v)
  model?.motion(v&&!host.hidden)
  tool($('#motion'),v?'player-pause':'player-play',v?'暂停动画':'播放动画')
}
$('#motion').onclick=()=>updateMotion(!motion)
let audioRequest=0
$('#sound').onclick=async()=>{
  const ticket=++audioRequest
  audio=!audio
  soundIcon()
  try{
    await sound.enable(audio)
    if(ticket===audioRequest)showNotice(audio?'已开启环境声':'已静音')
  }catch{
    if(ticket===audioRequest){audio=false;soundIcon();showNotice('浏览器未开启音频')}
  }
}
tool($('#reset'),'rotate-clockwise-2','还原视角')
$('#reset').onclick=()=>{model?.reset();showNotice('已还原视角')}
media.addEventListener('change',e=>updateMotion(!e.matches))
soundIcon()
function fallback(){
  // Keep the static picture and its hit targets in one coordinate system.
  const frame=document.createElement('div'), img=document.createElement('img')
  const phone=matchMedia('(max-width:760px) and (orientation:portrait)')
  frame.className='still-frame'
  img.draggable=false
  const files={0:'moon',1:'butterfly',2:'memory',6:'note'}
  const alt={moon:'月亮灯和猫',memory:'相机与台灯',note:'纸飞机',butterfly:'书桌前的剪影'}
  const windows=[
    [0,'阅览室',[53.69,30.85,7.59],[26.92,22.61,13.46]],
    [1,'书房',[71.64,46.42,12.87],[58.74,30.21,22.81]],
    [2,'暗房',[77.69,62.3,7.59],[69.48,37.95,13.46]],
    [6,'风洞',[55.82,66.7,8.32],[30.71,40.1,14.76]]
  ]
  const pins=windows.map(([id,name])=>{
    const link=document.createElement('a')
    link.className='still-pin'
    link.href='#'+pageID[id]
    link.title=name+' · '+labels[pageID[id]]
    link.setAttribute('aria-label',link.title)
    return link
  })
  let index=null
  function render(){
    const mobile=phone.matches
    const fallbackView=route==='cat'||route==='roof'?route:'home'
    const file=files[index]||(fallbackView+(mobile?'m':''))
    img.src=stills[file]
    img.alt=alt[file]||({home:'亮着四扇窗的楼',roof:'屋顶望远镜',cat:'守着月亮灯的黑猫'})[route]
    pins.forEach((pin,i)=>{
      pin.hidden=index!==null||route!=='home'
      const [x,y,w]=windows[i][mobile?3:2]
      pin.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+(mobile?7.34:15.05)+'%'
    })
  }
  phone.addEventListener('change',render)
  frame.append(img,...pins)
  host.replaceChildren(frame)
  const sky=mountStillSky(host)
  return {motion(){},set:sky.set,inspect(id){index=typeof id==='number'?id:null;render()},reset(){},destroy(){sky.destroy();phone.removeEventListener('change',render)}}
}
const walk=createWalk({icon,sound,model:()=>model,show:id=>{
  history.replaceState(null,'','#'+id)
  enter()
},play:updateMotion,isMoving:()=>motion})
function setup(){
  try{model=mount(host,n=>{if(pageID[n])location.hash=pageID[n]},()=>sound.rumble(),walk.catChanged)}
  catch(error){
    console.warn('3D 场景不可用，切换为静态预览',error)
    flat=true;document.body.classList.add('flat');model=fallback()
  }
  updateMotion(motion)
}
const heading=s=>'<h1 id="title" tabindex="-1">'+s+'</h1>'
const link=(id,s,i='arrow-narrow-right')=>'<a class="cta" href="#'+id+'">'+s+icon[i]+'</a>'
const back=(id,s)=>'<a class="back" href="#'+id+'">'+icon['arrow-narrow-left']+s+'</a>'
const home=()=>walk.markup(route,flat)
function photo(){
 const note=storyFor('memory')
 return '<div class="dark-ctrl">'+back('works','回到暗房')+heading('记忆显影')+
 '<p class="lead">替记忆选一种颜色，再按住照片，看看底片上真正留下了什么。</p>'+
 '<div class="paints" role="group" aria-label="车架颜色">'+[['墨绿','#0e6049'],['砖红','#b33420'],['靛蓝','#2849b5']].map(([label,color],i)=>
 '<button style="--chip:'+color+'" data-paint="'+color+'" aria-pressed="'+(i===0)+'"><i></i>'+label+'</button>').join('')+'</div>'+
 '<button id="reveal" class="quiet" aria-pressed="false">'+icon.eye+'<span>查看黑白底片</span></button>'+
 (note?'<div class="related">'+link(note.id,'读随笔','book-2')+'</div>':'')+'</div>'+
 '<figure class="print" aria-label="门口的自行车" style="--paint:#0e6049;">'+art()+'</figure>'
}
function connectPrint(){
  const pic=$('.print')
  const view=$('#reveal')
  const show=b=>{
    pic.classList.toggle('negative',b)
    view.setAttribute('aria-pressed',String(b))
    $('#reveal span').textContent=b?'返回彩色照片':'查看黑白底片'
  }
  view.onclick=()=>show(!pic.classList.contains('negative'))
  let prev=false
  pic.onpointerdown=e=>{prev=pic.classList.contains('negative');pic.setPointerCapture(e.pointerId);show(true)}
  pic.onlostpointercapture=()=>show(prev)
  for(const b of $$('[data-paint]'))b.onclick=()=>{
    show(false);pic.style.setProperty('--paint',b.dataset.paint)
    for(const c of $$('[data-paint]'))c.setAttribute('aria-pressed',String(b===c))
  }
}
// Never hide a working link behind the opening. Fade only after the first draw.
function finishOpening(dest){
  const intro=$('#arrival')
  if(!intro)return
  if(dest!=='home'){intro.remove();return}
  const reveal=()=>{
    if(!intro.isConnected)return
    if(media.matches||route!=='home'){intro.remove();return}
    intro.classList.add('exit')
    setTimeout(()=>intro.remove(),320)
  }
  if(flat){
    const image=host.querySelector('img')
    if(image&&!image.complete){
      image.addEventListener('load',reveal,{once:true})
      image.addEventListener('error',reveal,{once:true})
    }else reveal()
  }else model.arrive(reveal)
}
function enter(refresh=false){
  const {applications,films,posts:stories,routes}=site
  const rawId=location.hash.slice(1)
  const [space,slug,specimen]=rawId.split('/')
  const catalog=rawId==='lab/catalog'
  const experiment=space==='lab'&&slug&&!catalog?lab.find(slug):null
  const n=stories.indexOf(routes.get(rawId))
  const missing=slug&&!routes.has(rawId)
  const id=space==='lab'&&!experiment&&!catalog?'lab':n>=0?stories[n].id:
    missing&&space==='post'?'journal':missing&&(space==='work'||space==='film')?'collection':rawId
  const reading=n>=0, photoPage=id==='print',artPage=id==='tide'||id==='seed',card=id==='postcard'
  const project=applications.get(id),film=films.get(id), shelf=id==='collection'||catalog
  const key=experiment||catalog?'lab':keys.includes(id)?id:reading?'journal':card?'about':photoPage||artPage||film||shelf||project?'works':'home'
  const special=id==='cat'||id==='roof'
  const dest=experiment?'lab/'+experiment.slug:reading||photoPage||artPage||card||special||film||shelf||project?id:key
  if(route===dest&&!refresh){
    if(experiment?.kind==='bench')activeView?.focus?.(specimen)
    return
  }
  activeView?.destroy?.()
  activeView=null
  remember(dest)
  const previous=route
  const updating=refresh&&previous===dest
  const scroll=updating?page.scrollTop:0
  const filter=updating&&shelf?activeFilter():undefined
  current=key;route=dest
  const titles={collection:'全部作品','lab/catalog':'全部实验',home:'首页',cat:'黑猫夜巡',roof:'屋顶星图',postcard:'未来明信片'}
  document.title=(experiment?experiment.title+' · 实验室':reading?stories[n].title:routes.get(route)?.title||titles[route]||labels[key])+' · '+title
  const focus=focusIDs[key]
  const hide=!!(experiment||reading||photoPage||artPage||card||film||shelf||project)
  $('#sound').hidden=!!film
  if(audio && Boolean(film)!==films.has(previous))sound.enable(!film).catch(()=>{audio=false;soundIcon()})
  document.body.dataset.page=shelf?'collection':experiment?'experiment':project?'software':film?'movie':route
  document.body.dataset.main=key
  document.body.classList.toggle('essay',reading)
  document.body.classList.toggle('detail',focus!==null&&!hide)
  for(const a of $$('header nav a')){
    if(a.hash==='#'+key)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  host.hidden=hide
  if(!hide&&!model)setup()
  if(model){
    model.motion(motion&&!hide)
    if(!hide)model.inspect(special?dest:focus)
  }
  if(!previous)finishOpening(dest)
  else $('#arrival')?.remove()
  $('footer').hidden=hide
  $('#motion').hidden=hide||flat
  $('#reset').hidden=hide||flat||focus!==null||dest==='cat'
  $('#site-directory').hidden=route!=='home'
  $('#site-directory').innerHTML=icon['layout-grid']+'全站目录'
  $('#hint').textContent=flat?(focus===null?'静态预览，点窗进入':'静态预览'):focus===null?'拖动楼体，点窗进入':''
  const next=$('#next')
  next.hidden=route==='home'
  next.href=route==='cat'?'#roof':route==='roof'?'#cat':'#home'
  next.innerHTML=(route==='cat'?'上天台':route==='roof'?'跟着猫走':'回首页')+icon['arrow-narrow-right']
  const ctx={model,flat,icon,stills,motion,notice:showNotice,filter}
  const sections={home,collection,'lab/catalog':lab.catalog,works:gallery,lab:lab.room,about:study,journal,print:photo,postcard}
  const attach={collection:attachCollection,'lab/catalog':attachCollection,works:attachGallery,about:attachStudy,journal:attachJournal,print:connectPrint,postcard:attachCard}
  const welcome=!previous&&dest==='home'&&!flat&&page.querySelector('#line')
  if(!welcome)delete page.dataset.welcome
  if(!welcome)page.innerHTML=experiment?'<div id="lab-stage" tabindex="-1"></div><div id="rail"></div>':project?software(project,ctx):film?movie(film,ctx):reading?essay(stories[n],ctx):artPage?exhibit(route,icon):sections[special?'home':route](ctx)
  if(!updating)page.scrollTop=0
  walk.ready(route,flat)
  activeView=experiment?lab.mount(experiment,specimen,!motion):film?attachMovie(film,ctx):reading?attachEssay(stories[n],ctx):artPage?attachExhibit(route,ctx):attach[route]?.(ctx)
  if(experiment){
    const label=$('.lab-now span')
    label.id='title'
    $('#lab-stage').setAttribute('aria-labelledby','title')
  }
  if(updating)page.scrollTop=scroll
  else if(previous){
    if(!film)sound.cue('open')
    $(experiment?'#lab-stage':'#title')?.focus({preventScroll:true})
  }
}
// Connect each navigation label to its room without moving the visitor.
function showRoom(e){
  if(route!=='home'||e.pointerType==='touch')return
  const a=e.target.closest('header nav a,#page .cta,#next')
  if(!a)return
  const id=focusIDs[a.hash.slice(1)]
  const lit=e.type==='pointerover'||e.type==='focusin'
  if(!lit&&a.contains(e.relatedTarget))return
  model?.spotlight?.(lit?id:null)
}
for(const ev of ['pointerover','pointerout','focusin','focusout'])document.addEventListener(ev,showRoom)
window.addEventListener('hashchange',()=>walk.stop())
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.fullscreenElement){walk.stop();location.hash=route===current?'home':current}
})
listen(enter,showNotice)
