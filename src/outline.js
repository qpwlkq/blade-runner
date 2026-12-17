// Use the parsed article so headings in code samples, quotes and raw Markdown
// never become links. Direct references also keep duplicate titles distinct.
export function attachOutline(page){
  const article=page.querySelector('article.prose')
  const headings=[...article.children].filter(el=>/^H[1-6]$/.test(el.tagName)&&el.textContent.trim())
  if(headings.length<2)return ()=>{}
  const toggle=page.querySelector('#outline-toggle'),list=page.querySelector('#outline')
  const level=Math.min(...headings.map(h=>Number(h.tagName[1])))
  function open(value){
    toggle.setAttribute('aria-expanded',String(value))
    list.hidden=!value
  }
  for(const heading of headings){
    const button=document.createElement('button')
    button.type='button'
    button.textContent=heading.textContent.trim()
    button.style.setProperty('--level',Math.min(3,Number(heading.tagName[1])-level))
    button.onclick=()=>{
      open(false)
      heading.tabIndex=-1
      heading.focus({preventScroll:true})
      heading.scrollIntoView({block:'start'})
    }
    list.append(button)
  }
  toggle.hidden=false
  toggle.onclick=()=>open(list.hidden)
  function outside(event){
    if(!list.hidden&&!toggle.contains(event.target)&&!list.contains(event.target))open(false)
  }
  function close(event){
    if(list.hidden||event.key!=='Escape')return
    event.stopPropagation()
    open(false)
    toggle.focus({preventScroll:true})
  }
  const controller=new AbortController()
  const options={signal:controller.signal}
  document.addEventListener('pointerdown',outside,options)
  document.addEventListener('focusin',outside,options)
  document.addEventListener('keydown',close,options)
  return ()=>controller.abort()
}
