// One gallery for both the darkroom and the wind tunnel, including offline previews.
export const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[c])

export function poster({src,duration,draft},icon,lazy=false){
  const badge=duration?icon['player-play']+escape(duration):draft?'草稿':''
  return '<span class="negative-space"><img alt="" draggable="false" '+(lazy?'loading="lazy" ':'')+'src="'+escape(src)+'">'+
    (badge?'<span class="film-time">'+badge+'</span>':'')+'</span>'
}

export function collectionPage({icon,noun,back,room,filters,items,listID,directory='./directory.html'}){
  const buttons=['全部',...filters].map((key,i)=>{
    if(i && !items.some(item=>item.kind===i))return ''
    return '<button type="button" data-type="'+i+'" aria-pressed="'+(i===0)+'">'+key+'</button>'
  }).join('')
  const cards=items.map(item=>{
    const description=item.description?' title="'+escape(item.description)+'" aria-description="'+escape(item.description)+'"':''
    return '<a href="'+escape(item.href)+'" data-kind="'+item.kind+'"'+description+'>'+poster(item,icon,true)+
      '<span class="print-name"><span>'+escape(item.title)+'</span>'+icon['arrow-up-right']+'</span></a>'
  }).join('')
  return '<div class="contact-copy"><div class="catalog-trail"><a class="back" href="'+back+'">'+icon['arrow-narrow-left']+'回到'+room+'</a>'+
    '<a class="directory-link" href="'+directory+'">'+icon['layout-grid']+'全站目录</a></div>'+
    '<div class="contact-top"><h1 id="title" tabindex="-1">全部'+noun+'</h1><div role="group" aria-label="筛选'+noun+'">'+buttons+
    '</div></div><div class="collection-grid" id="'+listID+'">'+cards+'</div></div>'
}

export const activeFilter=()=>document.querySelector('.contact-top [data-type][aria-pressed=true]')?.dataset.type

export function attachCollection({filter}={}){
  const grid=document.querySelector('.collection-grid')
  const filters=grid.parentElement.querySelectorAll('[data-type]')
  function select(b){
    filters.forEach(el=>el.setAttribute('aria-pressed',String(el===b)))
    for(const a of grid.children)a.hidden=b.dataset.type!=='0'&&a.dataset.kind!==b.dataset.type
  }
  for(const b of filters){
    b.onclick=()=>select(b)
    if(filter===b.dataset.type)select(b)
  }
}
