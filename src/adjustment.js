import './adjustment.css'

// The label row scrubs from the current value. The track itself uses native
// absolute positioning, keyboard input and touch handling.
export function bindAdjustment(input){
  const row=input.closest('.adjustment')
  let start=null
  row.onpointerdown=e=>{
    if(e.target===input||!e.isPrimary||e.button!==0)return
    e.preventDefault()
    input.focus({preventScroll:true})
    row.setPointerCapture(e.pointerId)
    start={id:e.pointerId,x:e.clientX,value:input.valueAsNumber}
  }
  row.onpointermove=e=>{
    if(e.pointerId!==start?.id)return
    e.preventDefault()
    const previous=input.value
    const span=Math.max(120,row.clientWidth*.72)
    input.valueAsNumber=start.value+(e.clientX-start.x)*(input.max-input.min)/span
    if(previous!==input.value)input.dispatchEvent(new Event('input',{bubbles:true}))
  }
  row.onlostpointercapture=e=>{if(e.pointerId===start?.id)start=null}
}
