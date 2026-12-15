import './discovery.css'

// The bearing control and the windows share the camera's actual yaw.
// Moving a foreground window right corresponds to decreasing yaw.
export function createBearing(root, turn, hold, register, min, max) {
  const box=document.createElement('div')
  box.className='bearing'
  box.innerHTML='<svg viewBox="0 0 33 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">'+
    '<path d="M6 3 1 8l5 5M1 8h31M27 3l5 5-5 5"/></svg>'+
    '<span id="drag-help">左右拖动楼体，点窗进入</span>'+
    '<input aria-label="旋转楼体" aria-describedby="drag-help" type="range" min="0" max="1000" step="1" value="500">'
  root.append(box)
  const slider=box.querySelector('input')
  let expiry
  function hint(){
    box.classList.remove('learned')
    clearTimeout(expiry)
    expiry=setTimeout(()=>box.classList.add('learned'),5800)
  }
  hint()
  let active=false
  const apply=()=>{
    const a=max-(max-min)*slider.valueAsNumber/1000
    turn(a)
    update(a)
  }
  register(slider,'input',apply)
  register(slider,'pointerdown',()=>{active=true;hold(true)})
  register(slider,'pointerup',()=>{active=false;slider.blur();hold(false)})
  register(slider,'pointercancel',()=>{active=false;hold(false)})
  register(slider,'focus',()=>hold(true))
  register(slider,'blur',()=>{active=false;hold(false)})
  register(slider,'keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    slider.valueAsNumber+=['ArrowRight','ArrowUp'].includes(e.key)?35:-35
    apply()
  })
  function update(angle) {
    const unit=Math.max(0,Math.min(1,(max-angle)/(max-min)))
    if(!active)slider.value=Math.round(unit*1000)
    const degrees=Math.round(angle*180/Math.PI)
    const label=degrees===0?'正面':(degrees>0?'右侧 ':'左侧 ')+Math.abs(degrees)+' 度'
    if(slider.getAttribute('aria-valuetext')!==label)slider.setAttribute('aria-valuetext',label)
  }
  return {
    update, hideTips(){box.classList.add('learned')},
    reset:hint,
    destroy(){clearTimeout(expiry)},
    show(value){box.inert=!value;box.classList.toggle('concealed',!value)}
  }
}
