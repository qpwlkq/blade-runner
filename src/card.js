// One private draft held only for the lifetime of this page.
const ideas=['十年后，你还会抬头找月亮吗？','如果机器也会怀旧，它会记住什么？','我们还会为一朵花停下脚步吗？','哪件小事，后来改变了你？']
let draft=ideas[0],idea=0
const limit=40
export function postcard({icon}){
  return '<div class="card-desk"><a class="back" href="#about">'+icon['arrow-narrow-left']+'回到书房</a>'+
    '<h1 id="title" tabindex="-1">未来明信片</h1><label for="letter">给十年后的自己，留一个问题。</label>'+
    '<textarea id="letter" rows="3" maxlength="'+limit+'" placeholder="在这里写下你的问题"></textarea>'+
    '<div class="card-tools"><button id="another" class="back">'+icon.refresh+'换个问题</button><output for="letter"></output></div>'+
    '<button class="cta" id="download-card">'+icon.download+'保存明信片</button>'+
    '<p class="local-only">仅在本页生成，文字不会上传。</p></div>'+
    '<canvas id="post" width="1600" height="1152" role="img" aria-label="明信片预览"></canvas>'
}
export function attachCard({notice}){
  const input=document.querySelector('#letter'),canvas=document.querySelector('#post'),ctx=canvas.getContext('2d')
  const button=document.querySelector('#download-card')
  const now=new Date(),pad=v=>('0'+v).slice(-2)
  const year=now.getFullYear(),stamp=year+'.'+pad(now.getMonth()+1)+'.'+pad(now.getDate())
  const serif='"Songti SC",STSong,"Noto Serif CJK SC",serif',mono='"SFMono-Regular",Consolas,monospace'
  const sky=document.createElement('canvas')
  sky.width=canvas.width;sky.height=canvas.height
  const g=sky.getContext('2d')
  let seed=2861
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const back=g.createLinearGradient(0,0,0,1152)
  ;['#0e1626','#223347','#814334','#ef763a','#ffb865'].forEach((v,i)=>back.addColorStop(i/4,v))
  g.fillStyle=back;g.fillRect(0,0,1600,1152)
  const glow=g.createRadialGradient(1205,519,0,1205,519,430)
  glow.addColorStop(0,'#fffadbe5');glow.addColorStop(.38,'#ffd89d42');glow.addColorStop(1,'#ffa26000')
  g.fillStyle=glow;g.fillRect(0,0,1600,1152)
  g.fillStyle='#ffeacc';g.beginPath();g.arc(1205,519,146,0,2*Math.PI);g.fill()
  for(let i=0;i<1150;i++){
    const x=rand()*1600,y=rand()*750,r=.55+rand()*1.7
    g.globalAlpha=.74*rand();g.fillRect(x,y,r,r)
  }
  for(let i=0;i<86;i++){
    g.globalAlpha=rand()*.163;g.fillRect(rand()*1600,380+rand()*430,35+rand()*453,rand()*3)
  }
  for(let j=0;j<5;j++){
    let x=-40
    while(x<1600){
      g.globalAlpha=1
      const w=20+rand()*(48+13*j),y=670+89*j+rand()*210-128*(Math.cos(x/313)+.24)*rand()
      g.fillStyle=['#b96348','#88413a','#532d32','#2e202a','#0e1018'][j]
      g.fillRect(x,y,w,1200-y);g.fillRect(x+.23*w,y-rand()*22,.37*w,50)
      if(rand()>.68)g.fillRect(x+.3*w,y-rand()*78,2,86)
      g.fillStyle='#ffbe7a'
      for(let u=x+8;u<x+w-8;u+=10)for(let v=y+12;v<1148;v+=14)if(rand()>.87){
        g.globalAlpha=rand()*.7;g.fillRect(u,v,3,5)
      }
      x+=w+rand()*10
    }
  }
  g.globalAlpha=1
  for(let j=0;j<18;j++){
    const y=1152-j*39,x=241+rand()*55,w=177+rand()*54
    g.fillStyle='#131721';g.fillRect(x,y,w,40);g.fillStyle='#070910';g.fillRect(x-5,y,w+10,7)
    if([6,9,12,15].includes(j)){
      g.fillStyle='#ffac4f';g.shadowColor='#f77924';g.shadowBlur=32;g.fillRect(x+37+rand()*89,y+8,29,29);g.shadowBlur=0
    }
    for(let k=0;k<168;k++){
      g.fillStyle='rgba(208,226,248,'+rand()*.54+')'
      g.fillRect(x+rand()*w,y+rand()*6,1.3,1.3)
    }
  }
  const pixels=g.getImageData(0,0,1600,1152)
  for(let i=0;i<pixels.data.length;i+=4){
    const a=(rand()-.5)*10
    for(let k=0;k<3;k++)pixels.data[i+k]+=a
  }
  g.putImageData(pixels,0,0)
  g.fillStyle='#ffd1a2';g.font='32px '+mono;g.fillText(stamp+'   /   +10 YRS',95,109)
  g.font='38px '+serif;g.fillText('致 '+(year+10)+' 年的我',95,210)
  g.textAlign='right';g.font='32px '+serif;g.fillStyle='#fff3de';g.fillText('亮 着 的 窗',1506,1073)
  // Draw text directly, never insert a visitor's writing as markup.
  function draw(){
    draft=input.value
    const note=draft.trim().replace(/\s+/g,' ')
    document.querySelector('output[for=letter]').value=draft.length+' / '+limit
    button.disabled=!note
    ctx.drawImage(sky,0,0)
    ctx.fillStyle='#fff4df';ctx.font='500 64px '+serif
    const lines=['']
    for(const ch of Array.from(note)){
      const last=lines.length-1
      if(ctx.measureText(lines[last]+ch).width>897&&!/[。！？，、；….,!?]/.test(ch))lines.push(ch)
      else lines[last]+=ch
    }
    lines.forEach((line,i)=>ctx.fillText(line,92,(lines.length>2?294:340)+84*i,930))
    canvas.setAttribute('aria-label','致 '+(year+10)+' 年的我。'+note)
  }
  input.value=draft;input.oninput=draw
  draw()
  document.querySelector('#another').onclick=()=>{input.value=ideas[++idea%ideas.length];draw()}
  button.onclick=()=>{
    const a=document.createElement('a')
    a.download='致'+(year+10)+'年的我.png'
    a.href=canvas.toDataURL('image/png')
    a.click()
    notice('明信片已生成')
  }
}
