// The building keeps its own weather, time and residents, independent of
// whether we are looking at the facade, through a window, or at the telescope.
const $=s=>document.querySelector(s)
import {observe,trackDay,atmosphereLine} from './day.js'
const rooms=['阅览室','书房','暗房','风洞']
const roomLinks=['journal','about','works','lab']
const roomCopy=['它守在月亮灯下，陪你读到深夜。','它坐在桌边，等我敲完最后一行字。','它刚刚差一点碰倒了那台相机。','一架纸飞机，够它盯上一整晚。']
const starCopy=['纸鹤飞过楼顶，在夜空留下一道折痕。','听见了吗？那是鲸从星海里传来的歌。','最后一片银杏叶，落在了星空。']
const weatherSound=['night','snow','rain','thunder']

export function createWalk({icon,sound,model,show,play,isMoving}){
  let sky=observe(),star=0,room=0,view='',flat=false
  let walk=null,raf=0,last=0
  const button=(id,name,i)=>'<button id="'+id+'">'+icon[i]+'<span>'+name+'</span></button>'
  const action=(id,name,i)=>'<a href="#'+id+'">'+icon[i]+'<span>'+name+'</span></a>'
  const actions=items=>'<div class="moves">'+items+'</div>'
  const stages=['home','cat','roof']
  const header=text=>'<h1 id="title" tabindex="-1">'+text+'</h1><p class="lead" id="line"></p>'
  const back='<a class="back home-link" href="#home">'+icon['arrow-narrow-left']+'回到楼前</a>'
  const starPicker=()=>'<div class="radio-row constellations" role="group" aria-label="星座">'+
    ['纸鹤座','鲸歌座','银杏座'].map((name,i)=>'<button type="button" data-id="'+i+'">'+name+'</button>').join('')+'</div>'
  function markup(kind,still){
    const flatInfo='<div class="static-note">当前为静态预览，开启 WebGL 可互动</div>'
    if(kind==='home')return header('亮着的窗')+
      actions(action('cat','跟着猫走','paw')+action('roof','上天台','telescope'))+
      (still?flatInfo:'')
    if(kind==='cat')return back+header('黑猫夜巡')+
      (still?flatInfo:actions(button('tease','逗逗它','paw')+button('jump','下一扇窗','arrow-narrow-right'))+
      '<a id="room-link" class="room-link" href="#journal"></a>')
    return back+header('屋顶星图')+(still?flatInfo:starPicker())
  }
  function render(){
    if(!stages.includes(view))return
    const line=$('#line')
    if(view==='home'){
      const next=atmosphereLine(sky)+'，猫在'+rooms[room]+'。'
      if(line.textContent!==next)line.textContent=next
    }
    if(view==='roof'){
      line.textContent=starCopy[star]
      for(const option of document.querySelectorAll('.constellations button'))
        option.setAttribute('aria-pressed',String(+option.dataset.id===star))
    }
    if(view==='cat'){
      line.textContent=roomCopy[room]
      if(!flat){
        const jump=$('#room-link')
        jump.href='#'+roomLinks[room]
        jump.innerHTML='走进'+rooms[room]+icon['arrow-up-right']
      }
    }
  }
  function alignSound(){
    sound.set(view==='roof'?'night':weatherSound[sky.weather])
  }
  trackDay(next=>{
    const changed=next.weather!==sky.weather
    sky=next
    if(changed)alignSound()
    if(view==='home')render()
    if(view==='home'||view==='cat'||view==='roof')model()?.set?.(sky.minute,sky.weather)
  })
  function choose(n){
    star=n;model()?.constellation?.(n);render()
  }
  function ready(key,isFlat){
    view=key;flat=isFlat
    sky=observe()
    alignSound()
    model()?.set?.(sky.minute,sky.weather)
    const tour=$('#tour')
    tour.hidden=flat||!(key==='home'||walk)
    tourLabel()
    if(!stages.includes(view))return
    if(!flat){
      if(key==='cat'){
        $('#jump').onclick=()=>model().jump((room+1)%4)
        $('#tease').onclick=()=>model().play()
      }
      if(key==='roof'){
        model().constellation(star)
        for(const el of document.querySelectorAll('.radio-row button'))el.onclick=()=>{choose(+el.dataset.id);sound.cue('spot')}
      }
    }
    render()
  }
  // The guided route uses the exact same camera commands as the visible controls.
  const moments=[
    [5,()=>show('cat')],
    [6.5,()=>model().play()],
    [8.55,()=>model().jump((room+1)%4)],
    [11.3,()=>show('home')],
    [13.1,()=>{choose(0);show('roof')}],
    [16.4,()=>{choose(1);sound.cue('spot')}],
    [18.94,()=>{choose(2);sound.cue('spot')}],
    [21.45,()=>show('home')],
  ]
  function tourLabel(){
    const el=$('#tour')
    el.classList.toggle('running',!!walk)
    el.innerHTML=walk?icon['player-stop']+'结束漫游':icon.route+'自动漫游'
    el.style.setProperty('--percent',(walk?walk.t/26*100:0)+'%')
  }
  function stop(){
    if(!walk)return
    const prior=walk
    walk=null
    choose(prior.star)
    $('#tour').hidden=view!=='home'
    tourLabel()
  }
  function tour(){
    if(walk){stop();show('home');return}
    if(!isMoving())play(true)
    walk={t:0,idx:0,star}
    tourLabel();last=performance.now();schedule()
  }
  function schedule(){
    if(!raf&&walk&&isMoving()&&!document.hidden)raf=requestAnimationFrame(step)
  }
  function step(time){
    raf=0
    if(document.hidden||!isMoving())return
    const dt=last?Math.max(0,Math.min(.17,(time-last)*.001)):0
    last=time
    if(walk){
      walk.t+=dt
      const t=walk.t
      while(walk.idx<moments.length&&t>=moments[walk.idx][0])moments[walk.idx++][1]()
      $('#tour').style.setProperty('--percent',t*100/26+'%')
      if(t>=26)stop()
    }
    schedule()
  }
  document.addEventListener('visibilitychange',()=>{last=0;schedule()})
  document.addEventListener('pointerdown',e=>{
    if(walk&&!e.target.closest('#tour,#motion,#sound'))stop()
  },true)
  document.addEventListener('click',e=>{
    if(walk&&e.detail===0&&!e.target.closest('#tour,#motion,#sound'))stop()
  },true)
  $('#tour').onclick=tour
  return {
    ready,markup,stop,catChanged(n){room=n;render()},
    motion(){last=0;schedule()}
  }
}
