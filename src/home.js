// Used for both the initial HTML and the interactive home view.
export function homeMarkup(icon,line=''){
  const link=(id,label,art)=>'<a href="#'+id+'">'+icon[art]+'<span>'+label+'</span></a>'
  return '<h1 id="title" tabindex="-1">亮着的窗</h1><p class="lead" id="line">'+line+'</p>'+
    '<div class="moves">'+link('cat','跟着猫走','paw')+link('roof','上天台','telescope')+'</div>'
}
