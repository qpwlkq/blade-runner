// Only these first-party views have a local copy. Never frame a user-supplied
// external URL. The writing desk stores the canonical public link for sharing.
export const chronicle='apps/ai-chronicle/index.html'
const modes=['theater','metro','terminal']
const hosted=new Map(modes.map(mode=>[
 'https://qpwlkq.github.io/blade-runner/'+chronicle+'#'+mode,
 {file:chronicle,mode}
]))
export function hostedLab(item){
 return item?.kind==='link'?hosted.get(item.url):undefined
}
export function labURL(view,standalone=false){
 return (standalone?'../':'./')+view.file+'#'+view.mode
}
