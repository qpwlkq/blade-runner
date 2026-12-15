// Coordinates in the panorama are relative to the river's vanishing point.
const dials=[
 ['#111e30','#608097','#ff9b64','#fff0be','#a07d71','#3d4957','#10202c','#080f1b','#ffd79b'],
 ['#151932','#615c95','#fa8a7b','#ffd9a3','#9d7286','#47405f','#10182c','#070d19','#ffa574'],
 ['#041325','#105278','#65b9ca','#d6f8fd','#447c95','#204761','#0b2436','#061222','#7ff4ff'],
 ['#161129','#5b507f','#df7e9c','#ffcfbe','#886181','#3c385d','#16152b','#0d1021','#ffbead'],
 ['#020916','#15284a','#63709a','#b6cef9','#455774','#1c3652','#0d192b','#040b16','#8fe1ff']
]
const PI=Math.PI, TAU=PI*2
const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
const clamp=v=>Math.max(0,Math.min(1,v))
function layer(width,height){
 const el=document.createElement('canvas');el.width=width;el.height=height
 return el
}
function stops(g,...cols){
 cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v))
 return g
}
function line(c,x,y,a,b,color,w=1){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
}
function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function circle(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()}
function light(c,x,y,r,color){
 const f=stops(c.createRadialGradient(x,y,0,x,y,r),color,color.slice(0,7)+'36',color.slice(0,7)+'00')
 box(c,x-r,y-r,2*r,2*r,f)
}
function poly(c,pts,col){
 c.fillStyle=col;c.beginPath()
 pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()
}
function loop(c,x,y,rx,ry,col,width=1,tilt=0,from=0,to=TAU){
 c.beginPath();c.ellipse(x,y,rx,ry,tilt,from,to);c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
// Noise is cached between chapters. The thin bands of cirrus are stretched
// fractal value noise. The last pass adds fine grain across the whole print.
function textures(){
 const r=rng(5104), arr=Float32Array.from({length:65536},r)
 function noise(x,y){
   const i=x|0,j=y|0,at=(a,b)=>arr[(a&255)+256*(b&255)]
   const m=x-i,n=y-j
   const u=m*m*(3-2*m),v=n*n*(3-2*n)
   return ((1-u)*at(i,j)+u*at(i+1,j))*(1-v)+((1-u)*at(i,j+1)+u*at(i+1,j+1))*v
 }
 const make=(w,h,sample)=>{
  const el=layer(w,h),ctx=el.getContext('2d'),a=ctx.createImageData(w,h)
  for(let i=0;i<w*h;i++){
   const [g,t]=sample(i%w,Math.floor(i/w))
   a.data[i*4]=a.data[i*4+1]=a.data[i*4+2]=g;a.data[i*4+3]=t
  }
  ctx.putImageData(a,0,0)
  return el
 }
 const cloud=make(1100,460,(x,y)=>{
   const u=x*.007,v=.05*y
   const a=noise(u,v)*.5+noise(u*2,v*2)*.24+noise(u*5,v*5)*.15+noise(u*13,v*13)*.08+noise(u*29,v*29)*.03
   return [a>.5?230:25,Math.pow(Math.abs(a-.5),1.4)*470]
 })
 return {cloud,grain:make(320,320,()=>[(r()*255)|0,14])}
}
function panorama(W,H,route,tex,mobile=false){
 const pic=layer(W,H),c=pic.getContext('2d')
 const step=route.length, p=dials[step===3?3+route[2]:step]
 const scale=Math.min(H/800,W/900),vx=Math.round(W*(mobile?.5:.684)),vy=H-800*scale
 const x0=-vx/scale,w=W/scale,L=-vy/scale
 c.setTransform(scale,0,0,scale,vx,vy)
 box(c,x0,L,w,800-L,stops(c.createLinearGradient(0,L,0,516),p[0],p[1],p[2],p[3]))
 const sunX=[-53,-22,-90,-153][step],sunY=[340,385,237,203][step]
 const r=rng(2235)
 for(let i=0;i<570;i++){
  const x=-1000+r()*1900,y=L+r()*(400-L)
  circle(c,x,y,r()**3*1.1+.16,'rgba(244,251,255,'+r()*clamp(1-y/300)+')')
 }
 const daylight=step<2
 const disk=daylight?'#fffbd4':'#f1fbff'
 light(c,sunX,sunY,470,daylight?'#ffc37cbd':p[3]+'68')
 light(c,sunX,sunY,195,daylight?'#fff0abcd':p[3]+'77')
 circle(c,sunX,sunY,step===0?88:step===1?63:75,disk)
 if(!daylight){
   c.save();c.beginPath();c.arc(sunX,sunY,75,0,TAU);c.clip()
   for(let i=0;i<150;i++)circle(c,sunX+r()*154-77,sunY+r()*154-77,r()**3*14,p[0]+'11')
   c.restore()
 }
 c.globalAlpha=.62
 c.drawImage(tex.cloud,-900,L,1800,500-L)
 c.globalAlpha=1
 // A tilted Stanford torus, seen from far below its plane.
 function ring(x,y,rx,ry,a,thick){
   c.save();c.translate(x,y);c.rotate(a)
   loop(c,0,0,rx,ry,p[3]+'90',.65)
   loop(c,0,0,rx-2,ry-4,p[0]+'78',thick)
   loop(c,0,0,rx-4,ry-1,p[3]+'d0',1)
   loop(c,0,0,rx+21,ry+11,p[3]+'73',.7)
   loop(c,0,0,rx+49,ry+15,p[3]+'51',.65)
   for(let i=0;i<235;i++){
     const t=i/235*TAU
     const cx=Math.cos(t)*rx,cy=Math.sin(t)*ry-4
     box(c,cx,cy,1,r()*4+1,p[0]+'82')
     if(i%5===0){
       box(c,cx-1,cy-1,4,5,p[0]+'a0')
       circle(c,cx,cy+4,1.1,p[3])
     }
   }
   c.restore()
 }
 ring(60,230,382,79,-.275,5)
 c.globalAlpha=.35
 c.drawImage(tex.cloud,-1040,L,2000,547-L)
 c.globalAlpha=1
 const horizon=537
 function tower(x,bottom,width,h,col,detail=0){
   const top=bottom-h
   const X=x-width/2
   const s=x>sunX?1:-1
   const rim=s>0?X:X+width
   const shade=s>0?X:X+width*.7
   const windowTone=x<sunX?'#a9ddfe':p[8]
   const antenna=width*.7+r()*width*.66
   if(r()<.57){
    line(c,x,top,x,top-antenna,col,Math.min(1.75,width*.1))
    if(detail)circle(c,x,top-antenna,1,'#ff7859')
   }
   box(c,x-width*.24,top-width*.13,width*.48,width*.16,col)
   box(c,X,top,width,h,col)
   box(c,shade,top,width*.3,h,p[3]+(detail?'15':'09'))
   box(c,rim,top,s*.8,h,p[3]+'80')
   if(!detail)return
   const n=Math.floor(width/4),stride=detail>1?4:6
   for(let i=0;i<n;i++){
     const u=X+1+i*width/n
     if(i%3===0)box(c,u,top,.9,h,'#abceea18')
     for(let j=1;j<h/stride;j++){
      if(r()>(detail===1?.15:.32))continue
      const shade=j%14===0?p[3]:windowTone
      box(c,u,top+stride*j,r()*2+1,r()*.85+.43,shade+['99','66','44','33','cc'][r()*5|0])
     }
   }
   if(detail===2){
    for(let y=top+30;y<bottom;y+=29){
     box(c,X-2,y,width+4,4,col)
     box(c,X-2,y,width+4,.9,p[3]+'4b')
    }
   }
 }
 // Silhouettes appear as islands separated by atmospheric depth.
 for(let k=0;k<3;k++){
   const base=horizon+k*4
   for(let x=-960;x<867;){
    const q=Math.min(1,Math.abs(x)*.0048)
    const a=7+r()*19+k*3
    const h=(25+Math.pow(r(),2)*(61+q*(136+k*40)))*(k===0?.8:1)
    tower(x,base,a,h,p[4+k],k===2?1:0)
    x+=a*(.48+r()*.55)
   }
   box(c,x0,283,w,base-283,stops(c.createLinearGradient(0,300,0,base),p[2]+'00',p[2]+'10',p[3]+['d2','a3','7f'][k]))
 }
 light(c,sunX,450,330,p[3]+'6e')
 function spire(x,y,height,width,master=false){
   const top=y-height, col=master?p[7]:p[6]
   const rim=x>sunX?-1:1,edge=master?'#94ecfa':p[8],x1=x-width*.5
   for(let i=-2;i<=2;i++){
    const off=Math.abs(i)
    tower(x+width*i*.185,y,width*.19,height-width*(off*.33+.18),col,2)
    const a=x+width*i*.16,h=top+off*width*.22
    line(c,a,h-63+off*18,a,top+width,col,off?1:1.6)
    line(c,a,h-24+off*8,a,top+width,col,off?2.5:4)
    circle(c,a,h-63+off*18,1.5,'#ff9371')
   }
   const drawSection=(t,b,a0,a1)=>{
    const p0=y-height*t,p1=y-height*b
    poly(c,[[x-a0,p0],[x+a0,p0],[x+a1,p1],[x-a1,p1]],col)
    poly(c,[[x+rim*a0,p0],[x+rim*.4*a0,p0],[x+rim*.4*a1,p1],[x+rim*a1,p1]],p[2]+'22')
    for(let i=0;i<=12;i++){
      const v=i/6-1
      line(c,x+v*a0,p0,x+v*a1,p1,edge+(i? '29':'c6'),i%4? .7:1.6)
    }
    for(let u=p0;u<p1;u+=4){
      const a=a0+(a1-a0)*(u-p0)/(p1-p0)
      if(r()<.3)box(c,x-a,u,a*2,1,p[7])
      for(let j=-6;j<6;j++)if(r()<.34)box(c,x+a*j/6,u,a*.12,1,edge+(r()<.2?'ed':'65'))
    }
    for(let i=0;i<4;i++)loop(c,x,p0+i*3,a0*1.15,Math.max(1,a0*.065),i===0?edge:col,i?2.7:1.33)
   }
   drawSection(.98,.63,width*.24,width*.37)
   drawSection(.65,.21,width*.50,width*.55)
   drawSection(.27,0,width*.57,width*.69)
   for(let i=0;i<4;i++){
     const rx=width*(.74-i*.061),ty=top+height*(.22+i*.018)
     loop(c,x,ty,rx,rx*.09,col,4)
     loop(c,x,ty-2,rx,rx*.09,edge,1)
   }
   line(c,x,top-18,x,top+height*.22,edge,2)
   light(c,x,top+height*.22,width*.85,edge+'5b')
   if(master){
    for(let i=1;i<=3;i++){
      loop(c,x,top+12+i*15,width*1.13,width*.19,edge+'cb',.9)
    }
    light(c,x,top-66,92,edge+'aa')
    line(c,x,top-67,x,L,edge+'cf',1.6)
   }
 }
 spire(-253,570,304,63)
 spire(220,558,387,84)
 spire(306,560,245,57)
 if(route[0]===0){
   spire(58,561,449,90,true)
   box(c,-9,555,134,6,p[7])
   box(c,-9,555,134,1,p[8])
 }
 const nodes=[]
 if(route[0]===1){
  for(let n=0;n<12;n++){
    const x=-329+n*58+Math.cos(n*4.28)*14,y=170+r()*220
    const [px,py]=nodes[n-1]||[x,y]
    tower(x,561,28,561-y,p[6],2)
    c.strokeStyle='#83e8feaa';c.lineWidth=1.2;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(x-30,(py+y)/2+65,x,y);c.stroke()
    nodes.push([x,y])
  }
  for(const [x,y] of nodes){
   light(c,x,y,63,'#80efffaa');circle(c,x,y,3,'#edffff')
   loop(c,x,y,10,10,'#80efff88')
   line(c,x,y,x,y-168,'#80efff80')
  }
 }
 box(c,x0,405,w,157,stops(c.createLinearGradient(0,405,0,562),p[2]+'00',p[2]+'17',p[2]+'68'))
 // Bridge spans disappear into late afternoon mist.
 function bridge(x0,x1,y0,y1,t,road=false){
   const a=(y1-y0)/(x1-x0),b=y0-x0*a
   poly(c,[[x0,y0],[x1,y1],[x1,y1+t],[x0,y0+t]],p[7])
   line(c,x0,y0-1,x1,y1-1,p[8]+'ca',1.4)
   for(let x=x0;x<x1;x+=4){
     const y=x*a+b
     box(c,x,y+2,r()*2+2,1,p[3]+(r()<.6?'d9':'42'))
     if(road&&r()<.48){
      const h=r()*23
      box(c,x,y-h,5,h,p[6])
      box(c,x+1,y-h+1,3,2,p[8])
     }
   }
   if(!road){
     const first=t===4?-75:-120,last=-first,w=t===4?3:7
     for(const x of [first,last]){
       const y=x*a+b
       line(c,x,y-32,x,820,p[7],w)
       for(let dx=-58;dx<=58;dx+=8){
         line(c,x,y-32,x+dx,y+dx*a,p[7],w*.19)
       }
       circle(c,x,y-32,1.45,'#ff9363')
     }
   }else{
    for(let x=x0;x<x1;x+=40){
      const y=x*a+b
      line(c,x,y+t,x+20,y+t+7+a*20,p[7],1.1)
      line(c,x+20,y+t+7+a*20,x+40,y+t+a*40,p[7],1.1)
    }
    line(c,x0,y0+7+t,x1,y1+7+t,p[7],1.8)
   }
 }
 bridge(-525,369,516,509,4)
 if(route[1]===0){
  bridge(-520,454,257,337,8,true)
  bridge(-540,564,274,55,8,true)
  bridge(-614,562,478,299,8,true)
 }
 const water=561
 for(let side of [-1,1]){
   for(let i=0;i<3;i++){
     let x=69+i*57
     while(x<1030){
       const width=9+r()*37
       x+=width*.86
       const h=15+r()**2*(x*.28+i*12)
       tower(x*side,water,width,h,i===2?p[7]:p[6],i===2?2:1)
     }
   }
   box(c,side*80,water-4,side*1020,9,p[7])
   for(let i=0;i<164;i++){
     const x=side*(80+r()*442)
     box(c,x,water-6-r()*3,r()*5,1.6,p[8])
     if(i%5===0)light(c,x,water-6,9,p[8]+'83')
   }
 }
 if(step===3){
  if(route[2]===0){
   // A shoal of floating paper lanterns.
   for(let i=0;i<285;i++){
    const x=r()*800-400,y=35+r()*407,sz=1+r()**5*8
    const color=i%2?'#ffa771':'#fff4a2'
    light(c,x,y,sz*4.5,color+'89')
    box(c,x-sz/2,y,sz,sz*1.55,color)
    box(c,x-sz/2,y+sz,sz,sz*.3,'#fffcd7')
   }
  }else{
   for(let x=-350;x<=360;x+=59){
    line(c,x,360+r()*116,-153,203,p[8]+'aa',.8)
   }
   light(c,-153,203,122,p[8])
   ring(-153,203,163,44,.37,5)
   for(let i=0;i<70;i++){
    const a=r()*TAU,b=98+r()*98
    circle(c,Math.cos(a)*b-153,203+Math.sin(a)*b,1.1,p[8])
   }
  }
 }
 // Reflections are a dislocated copy of the actual skyline. Sample top-down
 // so wave crests stay aligned with the golden path of the sun.
 const surface=layer(W,H)
 surface.getContext('2d').drawImage(pic,0,0)
 box(c,x0,water,w,260,p[6])
 for(let j=0;j<240;j++){
   const y=Math.round((water-j*1.32)*scale+vy)-1
   const jitter=(r()-.5)*(4+.15*j)
   c.globalAlpha=.76-j/465
   c.drawImage(surface,0,y,W,2,x0+jitter,water+j,w,1.6)
 }
 c.globalAlpha=1
 for(let j=0;j<5800;j++){
   const y=water+r()*240
   box(c,(r()-.47)*1250,y,r()*18*(1+(y-water)*.004),r()*.8,p[3]+(r()<.1?'52':'22'))
 }
 for(let j=0;j<830;j++){
   const y=water+r()*195
   const x=(r()+r()+r()-1.5)*(y-water)*.32+sunX*(y-water)/222
   box(c,x,y,r()*16,r()**2,disk+(r()<.18?'d0':'39'))
 }
 if(route[1]===1){
   for(let i=0;i<32;i++){
    const x=(r()-.5)*590,y=570+117*i/32,sz=12+i*.5
    loop(c,x,y,sz*1.38,sz*.31,p[7],4)
    circle(c,x,y-sz*.43,sz,p[6])
    for(let j=0;j<5;j++)loop(c,x,y-sz*(j*.19+.44),sz*Math.cos(j*.21),sz*.2,p[8],1.5)
    light(c,x,y,sz*2,p[8]+'55')
   }
 }
 // Near-field silhouettes and maintenance platforms frame the river.
 for(let s of [-1,1]){
  for(let n=0;n<3;n++){
   for(let x=159+n*58;x<930;){
    const wd=20+r()*65
    const h=22+r()**1.6*(x*.92)
    tower(x*s,742+n*41,wd,h,p[7],2)
    x+=wd*.9
   }
   box(c,s*(145+n*30),738+n*41,s*780,84,p[7])
  }
 }
 bridge(-790,888,739,702,19)
 for(const side of [1,-1]){
   tower(418*side,800,127,side>0?530:437,p[7],2)
   tower(477*side,800,111,side>0?695:643,p[7],2)
   const a=side>0?350:-641,b=side>0?641:-350
   poly(c,[[a,408],[b,399],[b,411],[a,420]],p[7])
   line(c,a,408,b,399,p[8],1.25)
   for(let x=a+4;x<b;x+=6)box(c,x,411-(x-a)/32,4,1.5,p[3]+'8b')
 }
 c.resetTransform()
 c.fillStyle=c.createPattern(tex.grain,'repeat')
 c.fillRect(0,0,W,H)
 return {pic,scale,vx,vy,p,step}
}
function animate(c,view,sec){
 const {scale,vx,vy,p,step}=view
 c.setTransform(scale,0,0,scale,vx,vy)
 for(let i=0;i<11;i++){
  const x=((sec*(8+i%3*5)+i*113)%1123-561)*(i%2?-1:1)
  const y=111+i*29+Math.sin(i*2.2)*36
  const sz=(i%5===0?2:1)*(i%2?-1:1)
  const trail=stops(c.createLinearGradient(x-27*sz,0,x,0),p[8]+'00',p[8]+'ca')
  box(c,x-27*sz,y,27*sz,1,trail)
  poly(c,[[x-1*sz,y],[x+sz,y-1.7],[x+9*sz,y],[x+3*sz,y+1.1],[x,y+1]],p[7])
  light(c,x,y,6,p[3]+'bd')
 }
 for(let j=0;j<370;j++){
   const x=Math.sin(77.44*j)*175,y=567+(j*73)%155,t=Math.sin(sec*3.2+1.7*j)
   if(t<.2)continue
   c.globalAlpha=t*.76
   box(c,x+t,y,(j%5)*1.2,.8,p[3])
 }
 c.globalAlpha=1
 for(let i=0;i<6;i++){
  const x=(sec*46+i*255)%1530-770
  const y=739-(x+790)*.022
  box(c,x,y-5,44,5,p[6])
  box(c,x+1,y-4,42,1.7,p[8])
  light(c,x+45,y-4,9,p[8]+'dd')
 }
 if(step===3){
  for(let i=0;i<50;i++){
   const x=Math.cos(i*19.4)*362+Math.sin(i/3+sec*.2)*13
   const y=493-((i*38+sec*8)%540)
   light(c,x,y,7,p[8]+'bd')
   circle(c,x,y,1.5,p[3])
  }
 }
}
function readStory(entry){
 // Normalise incomplete drafts in memory. These fallbacks never overwrite the editable file.
 const words=(value,otherwise='')=>String(value??'').trim()||otherwise
 const count=Math.max(1,Math.min(entry.rounds?.length??0,3))
 const title=words(entry.title,'未命名故事')
 const years=Array.from({length:count+1},(_,i)=>/^\d{4}$/.test(entry.years?.[i])?String(entry.years[i]):'—')
 const rounds=Array.from({length:count},(_,i)=>{
  const round=entry.rounds?.[i]
  return {
   question:words(round?.question,'这一年的问题还在构思中。'),
   options:['A','B'].map((tag,k)=>words(round?.options?.[k],'选项 '+tag+' 待填写'))
  }
 })
 const endings=Array.from({length:2**count},(_,i)=>{
   const end=entry.endings?.[i]
   return {title:words(end?.title,'结局 '+(i+1)),text:words(end?.text,'这个结局还在写作中。')}
 })
 return {title,years,rounds,endings,description:words(entry.description),draft:!!entry.draft}
}
function chapter(story,path){
  const i=path.length
  if(i<story.rounds.length){
    const note=i?'上次选择了「'+story.rounds[i-1].options[path[i-1]]+'」':story.description
    return {...story.rounds[i],title:story.title,note}
  }
  const key=path.reduce((index,choice)=>index*2+choice,0)
  const {title,text}=story.endings[key]
  return {title,note:story.title+'　/　'+path.map(k=>'AB'[k]).join(' → '),question:text,options:[]}
}
// Endings always get the full night panorama, including one- and two-decision stories.
function visualRoute(story,path){
 return path.length===story.rounds.length?[path[0],path[1]??path[0],path.at(-1)]:path
}
function postcard(story,route,tex,elapsed){
  const {title,question}=chapter(story,route)
  const scene=panorama(1920,1080,visualRoute(story,route),tex)
  const canvas=scene.pic,c=canvas.getContext('2d')
  animate(c,scene,elapsed)
  c.resetTransform()
  const bg=c.createLinearGradient(0,0,1240,0)
  bg.addColorStop(0,'#08090b');bg.addColorStop(.44,'#08090bf1');bg.addColorStop(1,'#08090b00')
  box(c,0,0,1920,1080,bg)
  const serif='"Songti SC", STSong, "Noto Serif CJK SC", serif'
  function fit(value,y,size,color,width,font=serif){
    const text=value.replace(/\s+/g,' ')
    c.fillStyle=color
    c.font='500 '+size+'px '+font
    const use=Math.min(1,width/Math.max(1,c.measureText(text).width))
    c.font='500 '+Math.floor(size*use)+'px '+font
    c.fillText(text,108,y,width)
  }
  fit(story.title+'   /   '+story.years.at(-1)+' 年',184,32,'#ffac72',762,'"PingFang SC", sans-serif')
  fit(title,348,118,'#fff8ed',723)
  line(c,108,416,736,416,'#ffffff5c')
  c.font='500 38px '+serif
  let row='',y=518
  const split=()=>{c.fillStyle='#f6f4f2';c.fillText(row,108,y,702);row='';y+=73}
  for(const char of question.replace(/\s+/g,' ')){
    if(c.measureText(row+char).width>646&&!/[。！？；，、：」》）]/.test(char))split()
    row+=char
  }
  if(row)split()
  fit('亮着的窗     ·     Winston Qin',964,30,'#d2d2d5',700,'"Helvetica Neue", "PingFang SC", sans-serif')
  return {title,canvas}
}
const arr='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
let instanceNumber=0
export function mount(host,{reduced=false,cue,entry:input={}}={}){
 const entry=readStory(input),dates=entry.years,descriptionId='future-prompt-'+(++instanceNumber)
 host.classList.add('future-host')
 const tex=textures()
 host.innerHTML='<div class="future-world"><div class="future-paint"><canvas></canvas><canvas></canvas><canvas></canvas></div><div class="future-script"><div class="future-copy"></div><div class="future-axis" role="group" aria-label="回到某一年"></div></div></div>'
 const $=sel=>host.querySelector(sel)
 const world=$('.future-world'),paint=$('.future-paint'),copy=$('.future-copy'),axis=$('.future-axis')
 const layers=[...paint.querySelectorAll('canvas')],overlay=layers.pop()
 const ctx=overlay.getContext('2d')
 let index=0,stamp=0,paused=reduced,raf=0,elapsed=0,route=[],history=[],view=null,destroyed=false
 function frame(time){
   if(!view||destroyed)return
   if(!paused){
     if(time>stamp&&time-stamp<30){raf=requestAnimationFrame(frame);return}
     elapsed+=Math.min(64,time-stamp)*.001
     raf=requestAnimationFrame(frame)
   }
   stamp=time
   ctx.resetTransform()
   ctx.clearRect(0,0,overlay.width,overlay.height)
   animate(ctx,view,elapsed)
 }
 function render(){
   if(destroyed)return
   const w=paint.clientWidth,h=paint.clientHeight
   if(!w||!h)return
   const ratio=Math.min(window.devicePixelRatio||1,2,2440/w,1536/h)
   const width=Math.round(w*ratio),height=Math.round(h*ratio)
   index=1-index
   const dst=layers[index]
   view=panorama(width,height,visualRoute(entry,route),tex,w<=760)
   dst.width=width;dst.height=height
   overlay.width=width;overlay.height=height
   dst.getContext('2d').drawImage(view.pic,0,0)
   view.w=w;view.h=h;view.pic=null
   dst.style.opacity=1
   dst.style.zIndex=1
   layers[1-index].style.zIndex=0
   layers[1-index].style.opacity=0
   cancelAnimationFrame(raf);stamp=performance.now();frame(stamp)
 }
 const observer=new ResizeObserver(()=>{
   if(view?.w!==paint.clientWidth||view?.h!==paint.clientHeight)render()
 })
 function present(focus=true){
   const stage=route.length,story=chapter(entry,route)
   const again='<button data-card>保存明信片<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 2v14m-6-6 6 6 6-6M4 15v6h16v-6"/></svg></button><button data-restart>重新选择'+arr+'</button>'
   const question=story.options.length>0
   copy.innerHTML='<div class="future-year"><time></time><span>年</span></div><h1 class="future-title" tabindex="-1"></h1><p class="future-note"></p><p class="future-question"></p><div class="future-answers"></div>'
   $('.future-year time').textContent=dates[stage]
   $('.future-title').textContent=story.title
   $('.future-title').setAttribute('aria-label',dates[stage]+' 年，'+story.title)
   $('.future-title').classList.toggle('future-long',[...story.title].length>5)
   $('.future-note').textContent=story.note
   $('.future-note').hidden=!story.note
   $('.future-question').textContent=story.question
   $('.future-question').id=descriptionId
   $('.future-title').setAttribute('aria-describedby',descriptionId)
   const actions=$('.future-answers')
   if(question){
    story.options.forEach((answer,i)=>{
      const btn=document.createElement('button')
      btn.dataset.answer=i
      btn.innerHTML='<span>'+'AB'[i]+'</span><b></b>'+arr
      btn.querySelector('b').textContent=answer
      actions.append(btn)
    })
   }else actions.innerHTML=again
   axis.replaceChildren()
   dates.forEach((d,k)=>{
     const btn=document.createElement('button')
     btn.dataset.when=k
     btn.textContent=d
     btn.setAttribute('aria-label',(k<stage?'回到 ':'前往 ')+d+' 年')
     if(k===stage)btn.setAttribute('aria-current','step')
     btn.disabled=k>history.length
     axis.append(btn)
   })
   world.dataset.stage=stage
   world.classList.toggle('future-end',!question)
   world.classList.toggle('future-dense',[...story.title].length>8||story.note.length>48||story.question.length>62||story.options.some(s=>s.length>17))
   paint.setAttribute('role','img')
   const scenes=[['江心的主塔直入云端。','一串蓝光在屋顶之间传递。'],['高架街道穿梭在楼群间。','水面点亮一片半球形的浮屋。'],['纸灯从地平线升起。','城市与月球之间升起了光束。']]
   const scene=route.length?visualRoute(entry,route).map((choice,n)=>scenes[n][choice]).join(''):'日落时分，跨江大桥上方悬着一圈轨道。'
   paint.setAttribute('aria-label',entry.title+'，'+dates[stage]+' 年。'+scene)
   render()
   if(focus){
     $('.future-title').focus({preventScroll:true})
     if(paint.getBoundingClientRect().top<0)paint.scrollIntoView({block:'start'})
   }
 }
 world.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn||btn.disabled)return
  const {answer,restart,when,card}=btn.dataset
  if(card!=null){
   const {title,canvas}=postcard(entry,route,tex,elapsed)
   const anchor=document.createElement('a')
   anchor.download=(entry.title+'-'+title).replace(/[\\/?:*|<>"\x00-\x1f]/g,'-')+'.png'
   anchor.href=canvas.toDataURL('image/png')
   anchor.click()
   return
  }
  cue?.()
  if(answer!=null){
    const v=Number(answer)
    if(history[route.length]!==v)history=[...route,v]
    route.push(v)
  }else if(restart!=null){route=[];history=[]}
  else if(when!=null){route=history.slice(0,Number(when))}
  present()
 }
 present(false)
 observer.observe(paint)
 return {
   pause(v){
    if(v===paused)return
    paused=v;cancelAnimationFrame(raf)
    if(!v){stamp=performance.now();frame(stamp)}
   },
   destroy(){host.classList.remove('future-host');destroyed=true;observer.disconnect();cancelAnimationFrame(raf);world.remove()}
 }
}
