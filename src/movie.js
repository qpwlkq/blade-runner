// A poster first. Don't even give the browser an MP4 URL until the viewer presses play.
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[c])

function timecode(duration){
  const n=Math.round(Number(duration))
  if(!Number.isFinite(n)||n<=0)return ''
  const digits=[Math.floor(n/60)%60,n%60]
  if(n>=3600)digits.unshift(Math.floor(n/3600))
  return digits.map(v=>String(v).padStart(2,'0')).join(':')
}

export function movie(item,{icon}){
  const vertical=Number(item.height)>Number(item.width)
  const title=escapeHTML(item.title), description=escapeHTML(item.description)
  const longTitle=String(item.title??'').length>12
  const longCopy=longTitle||String(item.description??'').length>70
  const code=timecode(item.duration), share=location.protocol==='https:'&&navigator.clipboard?.writeText
  return '<div class="projection'+(vertical?' upright':'')+'">'+
    '<div class="premiere'+(longTitle?' long-title':'')+(longCopy?' detailed':'')+'">'+
      '<div class="film-still">'+(item.poster?'<img src="'+escapeHTML(item.poster)+'" alt="" draggable="false">':'')+'</div>'+
      '<div class="film-nav"><a class="back" href="#works">'+icon['arrow-narrow-left']+'回到暗房</a>'+
        (share?'<button class="back" id="copy-film">'+icon.link+'复制作品链接</button>':'')+'</div>'+
      '<div class="film-intro">'+
        '<h1 id="title" tabindex="-1">'+title+'</h1>'+
        (description?'<p>'+description+'</p>':'')+
        '<button id="play-movie"><i>'+icon['player-play']+'</i><span>播放影片</span>'+
           (code?'<time>'+code+'</time>':'')+'</button>'+
        '<div class="film-issue" role="alert" hidden></div>'+
      '</div>'+
    '</div>'+
    '<div class="screen" hidden><video preload="none" controls playsinline tabindex="0" aria-label="'+title+'"></video></div>'+
  '</div>'
}

export function attachMovie(item,{icon,notice}){
  const el=document.querySelector('.projection')
  const get=s=>el.querySelector(s)
  const v=get('video'), poster=get('.premiere'), screen=get('.screen')
  const play=get('#play-movie'), label=play.querySelector('span'), issue=get('.film-issue')
  const close=document.createElement('button')
  close.id='close-movie';close.className='tool';close.innerHTML=icon.x
  close.title='回到海报';close.setAttribute('aria-label',close.title)
  close.hidden=true;document.querySelector('header').append(close)
  let mounted=true,ticket=0
  const leave=reason=>{
    if(!mounted||screen.hidden)return
    ++ticket
    if(document.fullscreenElement===v)document.exitFullscreen().catch(()=>{})
    v.pause()
    screen.hidden=close.hidden=true
    poster.hidden=false
    label.textContent=reason?'重试播放':v.ended?'重新播放':v.currentTime>0?'继续播放':'播放影片'
    if(reason){
      issue.textContent=reason
      issue.hidden=false
      v.removeAttribute('src')
      v.load()
    }
    play.focus({preventScroll:true})
  }
  const failed=()=>leave(v.error?.code===2?'影片加载中断，请检查网络后重试。':'无法播放，请检查视频文件或换个浏览器再试。')
  play.onclick=async()=>{
    if(!screen.hidden)return
    const n=++ticket
    poster.hidden=issue.hidden=true
    screen.hidden=close.hidden=false
    if(!v.hasAttribute('src'))v.src=item.src
    if(v.ended)v.currentTime=0
    v.focus({preventScroll:true})
    try{await v.play()}catch(err){
      if(n===ticket&&err.name!=='AbortError')failed()
    }
  }
  v.onerror=failed
  v.onended=()=>leave()
  close.onclick=()=>leave()
  const copy=get('#copy-film')
  if(copy)copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(location.href);if(mounted)notice('已复制作品链接')}
    catch{if(mounted)notice('可从地址栏复制作品链接')}
  }
  return {destroy(){
    mounted=false;ticket++
    close.remove()
    v.onended=v.onerror=null
    v.pause()
    if(v.hasAttribute('src')){v.removeAttribute('src');v.load()}
  }}
}
