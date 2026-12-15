import './adjustment.css'

// Drag relative to the starting value from anywhere in the row. Keep the native
// range for keyboard commands and assistive technology, without a visible track.
export function bindAdjustment(input){
  const row=input.closest('.adjustment')
  let start=null
  row.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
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
  row.onlostpointercapture=()=>{start=null}
}
