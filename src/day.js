// A shared, offline calendar of independent 2-bit draws from node:crypto.
// Four local calendar dates fit in each byte. Keep the same data on rebuilds.
const draws=atob(DAY_DRAWS)
export function observe(date=new Date()){
  // Only the local calendar fields are used. Computing their ordinal this way
  // avoids 23- and 25-hour days changing the boundary of the next draw.
  const day=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
  const index=((day>>>2)%draws.length)
  const weather=(draws.charCodeAt(index)>>>((day&3)*2))&3
  const minute=60*date.getHours()+date.getMinutes()+date.getSeconds()/60
  return {minute,weather}
}

export function trackDay(onChange){
  let timer
  const refresh=()=>{
    clearTimeout(timer)
    if(document.hidden)return
    const date=new Date()
    onChange(observe(date))
    // Real wall time, with a correction on focus and when restoring a tab.
    timer=setTimeout(refresh,5000-(date.getTime()%5000)+10)
  }
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('pageshow',refresh)
  window.addEventListener('focus',refresh)
  refresh()
}

export function atmosphereLine({minute,weather}){
  const light=minute<270?'夜深了':minute<355?'天快亮了':minute<660?'晨光落在窗台上':
    minute<1000?'阳光照进窗子':minute<1140?'晚霞映上玻璃':minute<1320?'天黑了':'夜深了'
  return [light,'雪落在窗沿','雨点轻敲着窗','远处传来雷声'][weather]
}
