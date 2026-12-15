import * as T from 'three'

// Hour, zenith, sky, horizon, haze, sun, point light tint
const hours=[
 [0,'050711','18203a','273658','192442','ccd8fe','bfd1ff'],
 [4,'080918','23254a','435386','23253e','d5e4ff','b9bffd'],
 [5.6,'171936','55528d','df7e92','fc966e','ffced5','ddbcfa'],
 [6.6,'231e40','746796','ffb58b','f5d6b2','fff3c9','ffd7c7'],
 [9,'132944','5086a6','9cbfca','f5deb1','ffebc7','d1eaff'],
 [13,'102740','357caa','88cee1','d4e2da','f7fdff','d5f4ff'],
 [16,'211b3e','666386','e4a097','f6c795','fff1c6','ffe1ce'],
 [17.7,'1a122b','813c4f','fa7945','ffbf7a','fff3bf','ffd1b2'],
 [18.5,'100e20','3e243c','bf4d37','f67435','ffca69','ffb08a'],
 [19.5,'0c0a1b','222044','713855','a76165','ffd0ae','f0cbff'],
 [21,'070818','191a36','404269','343356','bfcbfd','b8cafe'],
 [24,'050711','18203a','273658','192442','ccd8fe','bfd1ff']
]
const snow=['030714','132642','455c7b','8999b2','d6eaff','b5ddff']
const rain=['03070e','0a1922','183547','407080','95d6fb','8adedf']
const thunder=['080610','1b1935','373366','82789d','dfd7ff','c4b1ff']
const clamp=v=>Math.max(0,Math.min(1,v))
const smooth=t=>t*t*(3-2*t)
const hex=str=>str.match(/../g).map(x=>parseInt(x,16))
const mix=(a,b,t)=>a.map((c,i)=>Math.round(c+(b[i]-c)*t))
const color=(c,a=1)=>'rgba('+c.join(',')+','+clamp(a)+')'
const seedRandom=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
const overcastNight=[null,snow,rain,thunder].map(row=>row?.map(hex))
const overcastNoon=[null,
  ['1a3649','6c91ab','c7d6de','ffffff','edfaff','d5e9ff'],
  ['0b151e','2d4654','68848d','a4b6be','c7e5f6','a4e2e7'],
  ['0d1322','323244','6b718d','a497a7','d4d2ed','c9c7ff']
].map(row=>row?.map(hex))
function palette(hour) {
  const i=hours.findIndex(row=>row[0]>hour),a=hours[i-1],b=hours[i],t=(hour-a[0])/(b[0]-a[0])
  return a.slice(1).map((c,j)=>mix(hex(c),hex(b[j+1]),t))
}
function circle(c,x,y,r,fill) {
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function halo(c,x,y,r,light) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  for(const [s,a] of [[0,.65],[.16,.43],[.43,.19],[1,0]])g.addColorStop(s,color(light,a))
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}

// Continue the lunar arc through midnight. Both the painted disc and its
// clickable area are projected from the same coordinates.
function orbit(w,h,mobile,hour) {
  const day=hour>=5.3&&hour<19
  const phase=day?(hour-5.3)/13.7:((hour+5)%24)/10.3
  const arc=Math.sin(phase*Math.PI)
  const size=Math.min(w,h*(mobile?.59:1))
  const x=w*((mobile?.096:.39)+(phase-.5)*(mobile?.024:.058))
  const y=day?(mobile?h*(.253-.085*arc):h*.65-size*(.24+.251*arc))
             :h*(mobile?.23-.039*arc:.315-.1*arc)
  return {x,y,day}
}

function paint(ctx,w,h,mobile,minutes,weather,tint) {
  const rnd=seedRandom(67761),hour=minutes/60
  const night=clamp((Math.abs(hour-12.18)-5.3)*.6)
  const {x:sunX,y:sunY,day}=orbit(w,h,mobile,hour)
  // Preserve the orange light below the clouds at dusk, and the steel-blue
  // skylight of a snowy noon. The city silhouette is independent of both.
  const noon=clamp(1-Math.abs(hour-12.15)/6.85)
  const dusk=1-clamp(Math.abs(Math.abs(hour-12.15)-5.72)*.62)
  const cover=[0,.73,.84,.89][weather]
  const light=palette(hour)
  const [top,mid,air,haze,sun,colorCast]=weather?light.map((c,j)=>{
    const cloud=mix(overcastNight[weather][j],overcastNoon[weather][j],noon)
    const transmission=[.04,.14,.28,.4,.34,.15][j]*dusk
    return mix(c,cloud,cover-transmission)
  }):light
  tint.set(...colorCast.map(c=>c/255))
  const skyline=h*(mobile?.415:.65),base=h*(mobile?.59:1), size=Math.min(w,base)
  const radius=size*(mobile?.05:.046)
  const sky=ctx.createLinearGradient(0,0,0,skyline)
  for(const [at,c] of [[0,top],[.33,mid],[.73,air],[1,haze]])sky.addColorStop(at,color(c))
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  for(let i=0;i<(mobile?460:1650);i++){
    const x=w*rnd(),y=skyline*rnd(),a=rnd()**4
    ctx.fillStyle=color([230,239,255],(.1+.64*a)*(.08+.92*night)*(1-y/skyline)*(1-cover))
    ctx.fillRect(x,y,.54+1.23*a,.54+1.23*a)
  }
  if(weather<2){
    ctx.save()
    ctx.globalAlpha=smooth(clamp(Math.abs(6.85-Math.abs(hour-12.15))*(day?1.7:1.35)))*(weather?.73:.95)
    ctx.globalCompositeOperation='screen'
    halo(ctx,sunX,sunY,4.5*radius,day?haze:sun)
    halo(ctx,sunX,sunY,1.65*radius,sun)
    ctx.globalCompositeOperation='source-over'
    const disc=ctx.createLinearGradient(0,sunY-radius,0,sunY+radius)
    disc.addColorStop(0,color(mix(sun,[255,255,255],.76)))
    disc.addColorStop(1,color(sun,.88))
    circle(ctx,sunX,sunY,radius,disc)
    ctx.beginPath();ctx.arc(sunX,sunY,radius,0,Math.PI*2);ctx.clip()
    if(!day)for(let i=0;i<620;i++)circle(ctx,sunX+(rnd()-.5)*radius*2,sunY+(rnd()-.5)*radius*2,rnd()**3*radius*.17,color(mid,rnd()*.082))
    ctx.restore()
  }
  // The thin cloud banks are made from clustered, varying-length strokes.
  const clouds=seedRandom(1111)
  for(let i=0;i<94;i++){
    const x=clouds()*w,y=(.15+.81*clouds())*skyline,thick=size*(.002+clouds()**2*.024)
    const light=clouds()>.6?sun:mid
    for(let j=0;j<32;j++) {
      const dist=clouds()-.5,xx=x+dist*size*.31
      const yy=y+(clouds()-.45)*thick*(1-Math.abs(dist))-.011*(xx-x)
      ctx.fillStyle=color(light,.009+clouds()*.063)
      ctx.fillRect(xx,yy,(.006+clouds()**2*.13)*size,.36+clouds()*1.13)
    }
  }
  // Hazy neighbourhoods recede in four layers. Draw aerials and signal lights
  // separately to keep narrow outlines legible at phone pixel density.
  const ink=[5,6,11]
  for(let j=0;j<4;j++){
    const town=seedRandom(4350+j)
    const horizon=skyline+size*(j*.077-.032)
    for(let x=-.05*size;x<w;){
      const wide=(.008+town()*.035)*size*(1+j*.55)
      const tall=town()
      const height=size*(.036+.13*tall**2+.164*tall**26)*(1+j*.12)
      const roof=horizon-height
      const face=mix(ink,mid,(.73-.211*j)*(.85+.3*town()))
      ctx.fillStyle=color(face)
      ctx.fillRect(x,roof,wide+.8,h-roof)
      ctx.fillRect(x+wide*.2,roof-wide*.13,wide*.35,wide*.2)
      if(tall>.88){
        const tip=roof-(.016+town()*.08)*size
        ctx.fillRect(x+wide*.47,tip,.7,roof-tip)
        circle(ctx,x+wide*.47,tip,1.08,'#ffd6ab')
      }
      if(weather===1){
        ctx.fillStyle=color(sun,.17+j*.06)
        ctx.fillRect(x,roof,wide,1.12)
        ctx.fillRect(x+wide*.2,roof-wide*.13,wide*.35,.88)
      }
      ctx.fillStyle=color(sun,.13*(1-.7*cover))
      ctx.fillRect(x>sunX?x:x+wide-.85,roof,.85,height)
      for(let k=0;k<height*.25;k++){
        const sy=roof+town()*height
        ctx.fillStyle=town()>.39?color(sun,town()*.55*(night+.18+cover*.22)):color(air,town()*.25)
        ctx.fillRect(x+town()*wide,sy,town()*1.8+.7,town()+.5)
      }
      x+=wide
    }
    const fog=ctx.createLinearGradient(0,horizon-size*.19,0,horizon+size*.04)
    fog.addColorStop(0,color(haze,0));fog.addColorStop(1,color(haze,.37-j*.119))
    ctx.fillStyle=fog;ctx.fillRect(0,0,w,h)
  }
  const shade=ctx.createLinearGradient(0,base*.51,0,base*.91)
  shade.addColorStop(0,'#04050a00');shade.addColorStop(1,'#050506')
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
  // Keep the silhouette dark where the point cloud is optically dense.
  ctx.save();ctx.translate(w*(mobile?.555:.705),base*.49)
  ctx.scale(w*(mobile?.415:.30),base*.91)
  const veil=ctx.createRadialGradient(0,0,0,0,0,1)
  veil.addColorStop(0,'#04050be6');veil.addColorStop(.55,'#080713a8');veil.addColorStop(1,'#07060d00')
  ctx.fillStyle=veil;ctx.fillRect(-1,-1,2,2);ctx.restore()
}

function storm(ctx,w,base,age,mobile,seed) {
  // Ease up behind the clouds, then slowly disappear. No strobing.
  const f=.54*smooth(clamp(age/.35))*Math.exp(-Math.max(0,age-.35)*2.15)
  const random=seedRandom(8934+seed)
  const x=w*(mobile?.09+random()*.16:.36+random()*.07)
  ctx.save()
  ctx.globalCompositeOperation='screen';ctx.globalAlpha*=f
  halo(ctx,x,base*.2,base*.39,[133,136,222])
  function branch(x,y,end,dx,width) {
    let path=new Path2D()
    path.moveTo(x,y)
    while(y<end){
      const len=(.003+random()*.022)*base
      x+=len*(dx+random()*1.6-.8)
      y+=len
      path.lineTo(x,y)
      if(width>.6&&random()<.12)branch(x,y,y+.158*base,dx+(random()>.5?.67:-.84),.32)
    }
    for(const factor of [12,4,1]){
      ctx.strokeStyle=color([201,213,255],1/factor)
      ctx.lineWidth=width*factor;ctx.stroke(path)
    }
  }
  branch(x,base*.07,base*.51,.035,.87)
  ctx.restore()
}

export function createSky(root,scene,mat,rumble) {
  const back=document.createElement('canvas'), pen=back.getContext('2d',{alpha:false})
  const texture=new T.CanvasTexture(back)
  texture.colorSpace=T.SRGBColorSpace
  texture.generateMipmaps=false
  texture.minFilter=T.LinearFilter
  scene.background=texture
  const local=new Date()
  let minutes=local.getHours()*60+local.getMinutes()+local.getSeconds()/60,weather=0
  const front=document.createElement('canvas')
  front.className='atmos'
  front.setAttribute('aria-hidden','true')
  front.style.pointerEvents='none'
  const ctx=front.getContext('2d')
  const moon=document.createElement('a')
  moon.href='#roof';moon.className='moon-door';moon.hidden=true
  moon.setAttribute('aria-label','月亮背后的观星台')
  moon.innerHTML='<span>去天台观星 ↗</span>'
  root.append(front,moon)
  const r=seedRandom(98235)
  // Near flakes are softer, larger and faster. Bake all optical constants
  // here so the animation loop only computes flight and perspective.
  const flakes=Array.from({length:1150},()=>{
    const x=r(),y=r(),z=r()**2.1,i=r()*Math.PI*2
    const radius=.38+z*1.48+Math.pow(z,17)*2.15
    const a=.29+z*.61
    return {x,y,z,i,radius,
      mist:color([216,237,255],a*.15),
      flake:color([235,244,255],a*(z>.9?.49:1)),
      streak:color([197,230,255],.075+z*.29)}
  })
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const random=seedRandom(local.getTime())
  const tint=mat.uniforms.colorCast.value
  let dirty=true,prev='',clear=true,drawn=null,fade=null
  let lastTime=-1,lastOpacity=-1,showing=-1,lastAnimation=false
  let nextThunder=null,bolt=-Infinity,seed=0

  function distantThunder(w,base,mobile,seconds,animated,opacity){
    if(!animated||reduced.matches||opacity<.5){
      bolt=-Infinity;nextThunder=null
      return
    }
    if(nextThunder===null)nextThunder=seconds+5+random()*8
    if(seconds>=nextThunder){
      bolt=seconds
      seed=Math.floor(random()*1e6)
      nextThunder=seconds+17+random()*24
      rumble?.()
    }
    const age=seconds-bolt
    if(age>=0&&age<2.65)storm(ctx,w,base,age,mobile,seed)
  }

  function drops(weather,w,h,mobile,seconds,opacity,animated){
    if(!weather||opacity<.002)return
    const base=h*(mobile?.62:1)
    ctx.globalAlpha=opacity
    if(weather===3)distantThunder(w,base,mobile,seconds,animated,opacity)
    const count=Math.min(1150,Math.ceil(w*base/960)+236)
    const snowing=weather===1,per=weather===3?1.22:1
    const wind=snowing?Math.sin(seconds*.37)*6:0
    for(let i=0;i<count;i++){
      const p=flakes[i],z=p.z
      const vx=snowing?13+z*31:92+z*138,vy=snowing?22+z*55:410+z*462
      const drift=snowing?Math.sin(seconds*.86+p.i)*27+wind*(.8+z):0
      const x=(p.x*w+seconds*vx*per+drift+w)%(w+44)-22
      const y=(p.y*(base+46)+seconds*vy*per)%(base+46)-23
      if(snowing) {
        const radius=p.radius*(mobile?.82:1.08)
        if(z>.89)circle(ctx,x,y,radius*1.63,p.mist)
        circle(ctx,x,y,radius,p.flake)
      }else{
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+vx*.019*per,y+vy*.019*per)
        ctx.strokeStyle=p.streak;ctx.lineWidth=.43+z*.68;ctx.stroke()
      }
    }
    ctx.globalAlpha=1
  }
  function precipitation(w,h,mobile,seconds,opacity,animated,blend){
    if((!weather&&!fade)||opacity<.002){
      if(!clear)ctx.clearRect(0,0,w,h)
      clear=true
      return
    }
    const moving=animated&&!reduced.matches
    if(!clear&&!fade&&weather===showing&&seconds===lastTime&&opacity===lastOpacity&&moving===lastAnimation)return
    clear=false
    showing=weather;lastTime=seconds;lastOpacity=opacity;lastAnimation=moving
    ctx.clearRect(0,0,w,h)
    if(fade)drops(fade.from,w,h,mobile,seconds,opacity*(1-blend),false)
    drops(weather,w,h,mobile,seconds,opacity*blend,moving)
  }

  function layer(){
    const image=document.createElement('canvas')
    image.width=back.width;image.height=back.height
    return image
  }

  function updateCity(w,h,mobile,seconds,canFade){
    if(dirty){
      const {x,y}=orbit(w,h,mobile,minutes/60)
      moon.style.left=x+'px';moon.style.top=y+'px'
      if(drawn!==null&&drawn!==weather&&canFade){
        // Snapshot only when the daily forecast changes. Subsequent frames
        // can cross-fade two cached skylines without repainting the city.
        const old=layer(),next=layer()
        old.getContext('2d').drawImage(back,0,0)
        fade={from:drawn,old,next,start:seconds,a:tint.clone(),b:tint.clone(),step:-1}
      }
      if(fade){
        const dest=fade.next.getContext('2d')
        dest.setTransform(back.width/w,0,0,back.height/h,0,0)
        paint(dest,w,h,mobile,minutes,weather,fade.b)
        fade.step=-1
      }else{
        paint(pen,w,h,mobile,minutes,weather,tint)
        texture.needsUpdate=true
      }
      drawn=weather;dirty=false
    }
    if(!fade)return 1
    const t=canFade?clamp((seconds-fade.start)/4.2):1
    const step=Math.floor(t*34)
    if(step!==fade.step){
      fade.step=step
      pen.globalAlpha=1
      if(step<34)pen.drawImage(fade.old,0,0,w,h)
      pen.globalAlpha=smooth(step/34)
      pen.drawImage(fade.next,0,0,w,h)
      pen.globalAlpha=1
      texture.needsUpdate=true
    }
    const progress=smooth(t)
    tint.lerpVectors(fade.a,fade.b,progress)
    if(t===1)fade=null
    return progress
  }

  return {
    set(time,condition=weather){
      const next=((time%1440)+1440)%1440
      if(Number.isFinite(next)&&next!==minutes){minutes=next;dirty=true}
      if(Number.isInteger(condition)&&condition>=0&&condition<=3&&condition!==weather){
        weather=condition;dirty=true;nextThunder=null;bolt=-Infinity
      }
    },
    render(w,h,mobile,seconds,inspection=0,animated=true,roofAmount=0) {
      const d=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2800000/(w*h)))
      const key=w+'/'+h+'/'+d+'/'+mobile
      if(prev!==key) {
        if(prev)texture.dispose()
        prev=key
        for(const layer of [back,front]){
          layer.width=Math.ceil(w*d);layer.height=Math.ceil(h*d)
          layer.getContext('2d').scale(layer.width/w,layer.height/h)
        }
        dirty=true;clear=true;drawn=null;fade=null
      }
      const blend=updateCity(w,h,mobile,seconds,animated&&!reduced.matches)
      scene.background=texture
      // The renderer applies this gain in linear light. Fade the city beyond
      // the windows without darkening the miniature interiors themselves.
      scene.backgroundIntensity=.002+.998*(1-clamp(inspection))**3
      const visibility=(weather<2?blend:0)+(fade?.from<2?1-blend:0)
      const hidden=inspection>.02||roofAmount>.005||visibility<.1||(minutes>270&&minutes<1200)
      if(moon.hidden!==hidden)moon.hidden=hidden
      if(!hidden&&moon.style.opacity!==String(visibility))moon.style.opacity=String(visibility)
      precipitation(w,h,mobile,seconds,(1-clamp(inspection))**2*(1-clamp(roofAmount)),animated,blend)
      return texture
    },
    destroy(){
      if(scene.background===texture)scene.background=null
      scene.backgroundIntensity=1
      fade=null;texture.dispose();front.remove();moon.remove()
    }
  }
}
// If WebGL is unavailable, the same 2D sky and weather still work behind
// an alpha plate of the tower. There is no extra WebGL context or RAF.
export function mountStillSky(host){
  const scene=new T.Scene()
  const sky=createSky(host,scene,{uniforms:{colorCast:{value:new T.Vector3(1,1,1)}}})
  const back=scene.background.image
  back.className='flat-sky'
  host.prepend(back)
  const render=()=>{
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h||document.body.dataset.page!=='home')return
    sky.render(w,h,w<=760&&h>=w,0,0,false,0)
  }
  const observer=new ResizeObserver(render)
  observer.observe(host)
  return {
    set(time,weather){sky.set(time,weather);render()},
    destroy(){observer.disconnect();sky.destroy();back.remove()}
  }
}
