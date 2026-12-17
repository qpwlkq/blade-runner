import {storyFor} from './runtime.js'
const {PI,sin,cos,sqrt,pow,min,max,floor}=Math, TAU=PI*2
const clamp=(x,lo=-1,hi=1)=>min(hi,max(lo,x))
function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
}
function layer(w,h=w){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}
function dot(c,x,y,r,color) {
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function dust(orange){
  const c=layer(1800,1200), rand=random(1234)
  c.translate(900,600)
  glow(c,0,0,566,orange?'#50201396':'#1b39468e')
  for(let i=0;i<3300;i++){
    const x=(rand()-.5)*1750,y=(rand()-.5)*1200,r=pow(rand(),7)
    c.globalAlpha=(.1+.7*rand())*(1-x*x/780000)
    dot(c,x,y,.24+r,orange?'#ffbb85':'#c7e9ff')
    if(r>.93)glow(c,x,y,6,orange?'#ff784288':'#90daff77')
  }
  return c.canvas
}
function moon(){
  // Four octaves of coherent noise, shaded along the normal of a sphere.
  const dim=580,c=layer(dim), pixels=c.createImageData(dim,dim)
  const noise=new Float32Array(65536), rand=random(3303)
  for(let i=0;i<noise.length;i++)noise[i]=rand()-.5
  function n(x,y){
    const a=floor(x),b=floor(y),k=a+b*256
    let u=x-a,v=y-b
    u=u*u*(3-2*u);v=v*v*(3-2*v)
    return (1-v)*((1-u)*noise[k&65535]+u*noise[k+1&65535])+v*((1-u)*noise[k+256&65535]+u*noise[k+257&65535])
  }
  for(let j=0;j<dim;j++)for(let i=0;i<dim;i++){
    const x=(i+.5)/dim*2-1,y=(j+.5)/dim*2-1,R=x*x+y*y
    if(R>1)continue
    const z=sqrt(1-R),a=9*x+3*z,b=9*y-4*z
    const cloud=n(a,b)+n(a*3,b*3)*.42+n(a*12,b*12)*.34+n(a*60,b*60)*.2
    const light=pow(max(0,.65*x-.65*y+.22*z),.47)
    const rim=pow(R,19)
    const value=(.76+cloud*.5+rand()*.09)*(15+162*light)+rim*(60+140*light)
    const k=(i+j*dim)*4
    pixels.data[k]=value*.93;pixels.data[k+1]=value*1.07+8;pixels.data[k+2]=value*1.13+13
    pixels.data[k+3]=clamp((1-R)*140,0,1)*255
  }
  c.putImageData(pixels,0,0)
  c.globalCompositeOperation='source-atop'
  for(let i=0;i<1190;i++){
    const a=TAU*rand(),d=sqrt(rand()),r=1+pow(rand(),12)*13
    c.save();c.translate(290+290*cos(a)*d,290+290*sin(a)*d);c.rotate(a);c.scale(sqrt(1-d*d),1)
    dot(c,0,0,r,'#0112291f')
    c.beginPath();c.arc(0,0,r,1.22-a,3.4-a);c.lineWidth=r*.15;c.strokeStyle='#b9deff25';c.stroke()
    c.restore()
  }
  return c.canvas
}
function tideField(){
  const satellite=moon()
  return (c,t,x,y)=>{
    const mx=x*237+13*sin(t*.21),my=-135+84*y+8*cos(t*.27)
    const radius=153-12*y, rand=random(432)
    c.save();c.translate(mx,my)
    glow(c,0,0,460,'#4c9fc045');glow(c,30,-33,radius*1.46,'#98d8ff5e')
    function arcs(front){
      c.save();c.rotate(-.30+.14*y)
      for(let i=0;i<4;i++){
        const a=255+43*i,b=a*.208
        c.beginPath();c.ellipse(0,0,a,b,0,front?0:PI,front?PI:TAU)
        c.strokeStyle=['#fec19198','#a7dffe6e','#b2e3ff45','#efac7879'][i];c.lineWidth=.68;c.stroke()
        for(let k=0;k<6;k++){
          const u=t*.073*(1-i*.13)+k*1.7+4*i+.26
          if((sin(u)>0)!==front)continue
          const px=a*cos(u),py=b*sin(u)
          if(k===0){glow(c,px,py,20,'#ff5d22b6');dot(c,px,py,3.3,'#ffae68')}
          dot(c,px,py,k===0?2:1.1,'#fffdef')
        }
      }
      c.restore()
    }
    arcs(false);c.drawImage(satellite,-radius,-radius,radius*2,radius*2);arcs(true)
    c.restore()
    const pitch=(my+135)/84
    // Wake in the thin upper layer of the water.
    const fade=c.createLinearGradient(-970,0,970,0)
    for(const k of [0,1])fade.addColorStop(k,'#050506')
    for(const k of [.175,.825])fade.addColorStop(k,'#05050600')
    for(let i=0;i<106;i++){
      const p=i/106,f=p*7+t*.45, strength=1.2-p*.83
      const base=106+190*p,amp=110-pitch*19
      const band=Math.pow(.5+.5*sin(i*.35+1),4)
      c.strokeStyle=i%33===0?'#ffa463b6':('rgba('+ (i%12<3?'190,237,255,':'77,181,232,')+(.19+band*.55+rand()*.18)+')')
      c.lineWidth=(.5+band*.6)*strength+.19
      c.beginPath()
      for(let u=-970;u<=970;u+=5){
        const v=u-mx
        const tide=amp/(1+v*v*.000058)
        const h=base+(.53+.45*cos(u*.006+f*.35))*sin(v*.013+f)*58+sin(u*.018-f)*18+sin(u*.008+f)*33-tide*strength
        if(i%4===0&&rand()<.175){
          const r=rand(),k=h-42*r*r*(1+cos(t+u*.009))*.5
          c.fillStyle=i%12===0?'#fead7099':'#b5e7ff81'
          c.fillRect(u+sin(t*.31+u*.04)*4,k,1+r,1+r)
        }
        if(u===-970)c.moveTo(u,h);else c.lineTo(u,h)
      }
      c.stroke()
      c.fillStyle=p<.8?'#03091012':'#05050623'
      c.lineTo(970,560);c.lineTo(-970,560);c.fill()
    }
    c.fillStyle=fade;c.fillRect(-971,-540,1942,1080)
  }
}
// A quiet echo of the story 隔着八分钟接球. One of the orbiting lights
// remembers the path of a drag, then leaves the moon when released.
function drawComet(c,flight,t){
  const path=flight.points
  if(path.length<2)return
  const elapsed=flight.release===null?0:t-flight.release
  const phase=clamp(elapsed/1.68,0,1)
  if(phase===1)return
  let [x,y]=path[path.length-1]
  c.save()
  c.globalCompositeOperation='lighter'
  c.globalAlpha=1-phase*phase
  c.lineCap='round';c.lineJoin='round'
  c.beginPath()
  for(const [px,py] of path)c.lineTo(px,py)
  if(phase>0){
    const sign=x>130?-1:1
    const endX=x+sign*530*phase, endY=y-375*phase
    c.bezierCurveTo(x+sign*60*phase,y-230*phase,x+sign*268*phase,y-180*phase,endX,endY)
    x=endX;y=endY
  }
  c.strokeStyle='#ff7e3e47';c.lineWidth=3;c.stroke()
  c.strokeStyle='#ffbc83cc';c.lineWidth=1;c.stroke()
  glow(c,x,y,36,'#ff76367b');glow(c,x,y,12,'#ff9665ef');dot(c,x,y,2.8,'#fff9da')
  for(let k=0;k<6;k++){
    const a=t*(1+k*.18)+k*2.39,r=(16+4*k)*(1-phase)
    dot(c,x+cos(a)*r,y+sin(a)*r*.54,1,'#ffdbb5')
  }
  c.restore()
}
function petals(kind){
  const c=layer(860,520),rand=random(334)
  c.translate(10,260)
  for(let i=0;i<132;i++){
    const u=i/131-.5
    const len=789-225*u*u+rand()*14
    const spread=348*u
    const curl=95*cos(u*4.8)-10
    c.beginPath()
    for(let j=0;j<=80;j++){
      const v=j/80
      const x=v*len+sin(v*5)*u*106
      const y=sin(v*PI)*spread+sin(v*TAU+.2)*curl*.48+v*v*42
      c.lineTo(x,y)
      if(rand()<.024){
        c.fillStyle='#fff0ba99'
        const r=.45+rand()*1.5;c.fillRect(x,y,r,r)
      }
    }
    c.lineWidth=rand()*1.25+.47
    c.strokeStyle=kind?i%7===0?'#ffe1cfab':'#ff976541':i%9===0?'#ff978ec9':'#b84f9f43'
    if(i===0||i===131){c.lineWidth=2;c.strokeStyle='#ff9565ce'}
    c.stroke()
  }
  return c.canvas
}
function seedField(){
  const warm=petals(1),cool=petals(0)
  return (c,t,x,y)=>{
    const bloom=.75-.25*y-.1*Math.max(0,y)+.032*sin(.79*t),rand=random(21)
    c.save();c.rotate(t*.034+x*1.8)
    c.globalCompositeOperation='lighter'
    glow(c,0,0,bloom*510,'#87162944')
    for(let row=0;row<4;row++){
      const count=[13,9,8,7][row]
      for(let i=0;i<count;i++){
        const a=TAU*i/count+row*.79+row*sin(t*.28)*.063
        const radius=(478-89*row)*bloom*(1+.07*sin(i*2.7+t*.57))
        c.save();c.rotate(a)
        c.scale(radius/830,bloom*(.37+.155*sin(a*3+t*.66)+.035*y))
        c.globalAlpha=[.82,.76,.6,.44][row]
        c.drawImage(row%2?warm:cool,0,-260)
        c.restore()
      }
    }
    for(let i=0;i<160;i++){
      const a=TAU*i/160
      const r=(88+rand()*182)*bloom
      const u=.27*sin(a*4+t*.62)+.08
      const px=r*cos(a+u),py=r*sin(a+u)
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.61*cos(a),r*.61*sin(a),px,py)
      c.lineWidth=.74;c.strokeStyle='#ee8d4e94';c.stroke()
      glow(c,px,py,7,'#ff7c34bb')
      dot(c,px,py,.77+rand()*1.3,'#ffcf81')
    }
    for(let i=0;i<530;i++){
      const u=(rand()+t*.037)%1,r=135*bloom+340*u
      const a=rand()*TAU
      c.globalAlpha=(1-u)*(.65+.34*sin(6*a+t))
      dot(c,r*cos(a),r*sin(a),.54+rand()*1.3,'#ffdd91')
    }
    c.globalAlpha=1
    c.globalCompositeOperation='source-over'
    glow(c,0,0,110*bloom,'#ff9558cc')
    const nucleus=c.createRadialGradient(0,0,0,0,0,78*bloom)
    nucleus.addColorStop(0,'#27071c')
    nucleus.addColorStop(.63,'#4f0f16eb')
    nucleus.addColorStop(1,'#fb5e3233')
    dot(c,0,0,78*bloom,nucleus)
    for(let i=0;i<590;i++){
      const a=i*2.399963-t*.125
      const r=sqrt(i)*2.49*bloom
      dot(c,r*cos(a),r*sin(a),bloom*(.47+1.4*r/60),i%6===0?'#fff6cb':'#ffbf58')
    }
    glow(c,0,0,bloom*46,'#ff671284')
    c.restore()
  }
}

const artNames={seed:'电子种子',tide:'引力潮汐'}
export function exhibit(id,icon){
  const seed=id==='seed',note=storyFor(id+'letter')
  const action=seed?'上下拖动开合，左右拖动旋转':'拖动月亮，牵引潮水'
  return '<canvas class="art-canvas" tabindex="0" role="application" aria-label="'+artNames[id]+'。'+action+'，也可用方向键控制。按空格暂停或继续。"></canvas>'+
  '<div class="art-vignette"></div><div class="art-copy">'+
  '<a class="back" href="#works">'+icon['arrow-narrow-left']+'回到暗房</a>'+
  '<h1 id="title" tabindex="-1">'+artNames[id]+'</h1>'+
  '<p class="art-poem">'+(seed?'把一粒种子，埋进电流里。':'月亮挪了一寸，海就醒了。')+'</p>'+
  '<div class="art-how">'+icon['hand-move']+action+'</div>'+
  '<div class="art-buttons"><button id="art-motion"></button>'+
  '<button id="art-reset" aria-label="复位" title="复位">'+icon['rotate-clockwise-2']+'</button>'+
  '<button id="art-save" title="保存作品图片">'+icon.download+'保存此刻</button></div>'+
  (note?'<a class="art-note back" href="#'+note.id+'">'+icon['book-2']+(seed?'读随笔':'读微小说')+'</a>':'')+'</div>'
}

export function attachExhibit(id,{motion,icon}){
  const canvas=document.querySelector('.art-canvas'), c=canvas.getContext('2d',{alpha:false})
  const toggle=document.querySelector('#art-motion')
  const seed=id==='seed', field=seed?seedField():tideField(), stars=dust(seed)
  const bg='#050506'
  let animated=motion,playing=motion
  let x=0,y=0,tx=0,ty=0,t=0,raf=0,prev=0,scale,cx,cy,w,h
  let pointer=null,ox=0,oy=0,flight=null
  function starPoint(){
    return [tx*237+13*sin(t*.21)+78,-135+84*ty+8*cos(t*.27)-107]
  }
  function paint(ctx,dx,dy,s){
    ctx.setTransform(1,0,0,1,0,0)
    ctx.fillStyle=bg;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height)
    ctx.setTransform(s,0,0,s,dx,dy)
    ctx.drawImage(stars,-900+(seed?sin(x):x)*10,-600+y*10)
    field(ctx,t,x,y)
    if(flight)drawComet(ctx,flight,t)
  }
  function frame(now){
    raf=0
    if(document.hidden)return
    if(!playing||!prev||now-prev>31){
      const dt=min(.05,(now-prev)/1000)
      if(playing)t+=dt
      if(flight?.release!=null&&t-flight.release>1.68)flight=null
      prev=now
      const speed=playing?1-Math.exp(-dt*12):1
      x+=(tx-x)*speed;y+=(ty-y)*speed
      paint(c,cx,cy,scale)
    }
    if(playing)raf=requestAnimationFrame(frame)
  }
  function invalidate(){if(!raf)raf=requestAnimationFrame(frame)}
  function label(){
    toggle.innerHTML=icon[playing?'player-pause':'player-play']
    toggle.title=playing?'暂停动画':'播放动画'
    toggle.setAttribute('aria-label',toggle.title)
    invalidate()
  }
  function resize(){
    const dpr=min(2,devicePixelRatio)
    w=canvas.clientWidth;h=canvas.clientHeight
    canvas.width=w*dpr;canvas.height=h*dpr
    const mobile=w<=h*.9||w<=540, short=mobile&&h<=500
    cx=canvas.width*(mobile?.5:.668)
    cy=canvas.height*(mobile?(short?.349:h/w>1.97?.378:.341):.505)
    scale=mobile?min(canvas.width/808,canvas.height/(short?2010:1540)):min(canvas.width/1340,canvas.height/970)
    prev=0;invalidate()
  }
  function down(e){
    if(pointer!==null||e.button!==0)return
    pointer=e.pointerId
    canvas.setPointerCapture(pointer)
    ox=e.clientX;oy=e.clientY
    if(!seed)flight=playing?{points:[starPoint()],release:null}:null
  }
  function turn(delta){tx=seed?tx+delta:clamp(tx+delta)}
  function move(e){
    if(e.pointerId!==pointer)return
    const unit=canvas.width/w/scale
    turn((e.clientX-ox)*unit/(seed?250:237))
    ty=clamp(ty+(e.clientY-oy)*unit/(seed?245:110))
    if(flight&&flight.release===null){
      const points=flight.points
      points.push(starPoint())
      if(points.length>66)points.shift()
    }
    ox=e.clientX;oy=e.clientY;invalidate()
  }
  canvas.onpointerdown=down
  canvas.onpointermove=move
  canvas.onlostpointercapture=()=>{
    pointer=null
    if(flight)flight.release=t
  }
  canvas.onkeydown=e=>{
    if(e.key==='ArrowDown')ty=clamp(ty+.15)
    else if(e.key==='ArrowUp')ty=clamp(ty-.15)
    else if(e.key==='ArrowLeft')turn(-.15)
    else if(e.key==='ArrowRight')turn(.15)
    else if(e.key===' ')toggle.click()
    else return
    e.preventDefault();invalidate()
  }
  toggle.onclick=()=>{playing=!playing;label()}
  document.querySelector('#art-reset').onclick=()=>{tx=ty=x=y=t=0;flight=null;invalidate()}
  document.querySelector('#art-save').onclick=()=>{
    const output=layer(2160,1440)
    paint(output,1080,720,seed?1.30:1.5)
    const a=document.createElement('a')
    a.href=output.canvas.toDataURL('image/png')
    a.download=artNames[id]+'.png'
    a.click()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  document.addEventListener('visibilitychange',invalidate)
  resize();label()
  return {
    destroy(){
      observer.disconnect()
      document.removeEventListener('visibilitychange',invalidate)
      cancelAnimationFrame(raf)
      canvas.width=canvas.height=0
    },
    motion(enabled){
      if(animated===enabled)return
      animated=playing=enabled;label()
    }
  }
}
