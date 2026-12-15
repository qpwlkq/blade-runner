// Small copperplate illustrations made out of dots and hairlines.
export function engrave(canvas,id){
  const c=canvas.getContext('2d')
  const {PI,cos,sin,pow,sqrt}=Math,turn=2*PI
  let seed=76
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const cold=id==='tideletter'
  const ink=cold?'#89c4ef':'#ff914a',pale=cold?'#cdeaff':'#ffdda1',paper='#ffeedd'
  c.translate(500,312.5)
  function dot(x,y,r,color,a){
    c.globalAlpha=Math.min(1,a);c.fillStyle=color
    c.beginPath();c.arc(x,y,r,0,turn);c.fill()
  }
  function trace(d,color,alpha,width=1){
    c.strokeStyle=color;c.globalAlpha=alpha;c.lineWidth=width;c.stroke(new Path2D(d))
  }
  function orbit(x,y,rx,ry,angle,a,color=ink){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,turn);c.globalAlpha=a;c.lineWidth=1;c.strokeStyle=color;c.stroke()
  }
  function glow(x,y,r,b,a){
    const light=c.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,b);light.addColorStop(.45,b+'44');light.addColorStop(1,b+'00')
    c.fillStyle=light;c.globalAlpha=a;c.fillRect(x-r,y-r,r*2,r*2)
  }
  function star(x,y){
    glow(x,y,45,ink,.65);dot(x,y,3.5,paper,1)
    trace('M'+x+' '+(y-17)+'v34m-13 -17h26',pale,.65)
  }
  glow(-5,2,315,ink,.16)
  for(let j=0;j<1700;j++){
    let a=rand()*turn,r=sqrt(rand())
    dot(490*r*cos(a),307*r*sin(a),.3+rand()*1.6,j%3?pale:ink,rand()*(1-r)*1.15)
  }
  if(id==='butterfly'){
    c.rotate(-.16)
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1)
      // Four sections of each wing with a scalloped outer edge and radiating veins.
      for(const lower of [0,1]){
        const rim=t=>{
          const k=sin(t*PI),p=sin(7*t*PI)**2
          return lower?[12+200*pow(1-t,.81)+36*k+5*p,33+168*k+68*t+8*p]:
            [11+290*pow(k,.56)+202*t**5-7*p,-5-190*Math.sin(t*3.84)**2*(1-t**2)+28*t-66*k+7*p]
        }
        for(let j=0;j<156;j++){
          const t=j/155,[x,y]=rim(t),bright=j%21===0||j===155
          const x1=x*.22,y1=lower?38:-44,x2=x*.63+34,y2=y*.95-23
          trace('M7 '+(lower?22:0)+' C'+[x1,y1,x2,y2,x,y].join(' '),bright?pale:ink,bright?.94:rand()*.19,bright?1.6:.82)
          for(let k=0;k<68;k++){
            const u=rand(),v=1-u,a=v*v*v,b=3*v*v*u,d=3*v*u*u,e=u*u*u
            const band=Math.abs(u-.81)<.027||u>.962
            dot(a*7+b*x1+d*x2+e*x+rand()*2,a*(lower?22:0)+b*y1+d*y2+e*y+rand()*2,band?1.4:.2+rand()*1.1,band?pale:ink,rand()*(band?.98:.54))
          }
        }
      }
      trace('M1 -23Q21 -96 89 -124',pale,.9,1.8);dot(89,-124,3,pale,1)
      c.restore()
    }
    for(let j=0;j<370;j++){
      const y=-27+rand()*137
      dot((rand()-.5)*(18-y*.128),y,1.3,pale,.68)
    }
    star(356,-172);star(-297,102)
  }else if(id==='memory'){
    for(const x of [-182,179]){
      for(const r of [110,115,119,128])orbit(x,72,r,r,0,.87,r===119?pale:ink)
      for(let n=0;n<36;n++){
        const a=n*turn/36
        trace('M'+x+' 72l'+111*cos(a)+' '+111*sin(a),pale,.46)
      }
      dot(x,72,8,pale,1)
    }
    const path='M179 72L114 -142Q109 -163 130 -170L180 -181 M-182 72L-70 -81H117L-17 72H-182M-17 72L-92 -136M-128 -136H-56'
    trace(path,ink,.94,10);trace(path,pale,.99,2)
    orbit(-17,72,32,32,0,1,pale)
    trace('M-39 35L6 112H30 M-173 -63H-306M-176 -56H-294 M-174 -56L-245 -40',pale,.8,3)
    for(let i=0;i<460;i++)dot(rand()*790-395,rand()*22+204,rand()*1.4,pale,rand()*.75)
    star(-200,-146);star(271,-75)
  }else if(id==='seedletter'){
    for(let i=0;i<23;i++){
      c.rotate(turn/23)
      const v=rand()*70+166
      for(let j=0;j<24;j++){
        const n=j/23
        trace('M0 0 Q'+(128*n-22)+' -89 8 '+(-v)+' Q'+(9-n*53)+' -142 0 0',j%7?ink:pale,j%7?.14:.65)
      }
    }
    for(let i=0;i<1900;i++){
      const a=i*2.399963,r=sqrt(i)*2.23
      dot(cos(a)*r,sin(a)*r,rand()*2.7,pale,rand()*.94)
    }
    glow(0,0,101,ink,.95);star(0,0)
  }else{
    // Illuminated hemisphere, with the far rim defined only by its outline.
    const r=cold?133:177
    c.translate(0,-23)
    for(let i=0;i<38000;i++){
      const x=rand()*2-1,y=rand()*2-1
      if(x*x+y*y>1)continue
      const z=sqrt(1-x*x-y*y)
      const a=Math.max(.035,x*.72-y*.55+z*.44)
      dot(x*r,y*r,rand()*1.5+.18,i%3?pale:ink,a*rand())
    }
    orbit(0,0,r,r,0,.94,pale)
    if(cold){
      for(let i=0;i<7;i++)orbit(0,0,252+i*22,55+i*9,-.37,i===3?.95:.45)
      star(-342,84);star(296,-154)
      dot(242,18,18,ink,.9);glow(242,18,48,ink,.56)
    }else{
      for(let n=0;n<5;n++)orbit(0,0,r+9+n*7,r+9+n*7,0,.56-n*.1)
      for(let i=0;i<310;i++){
        const x=rand()*775-390,y=118+sin(x*.018)*22+sin(x*.011)*55+rand()*64
        trace('M'+x+' '+y+'h'+(rand()*81-42),pale,rand()*.52)
      }
      star(-247,-86);star(287,-55)
    }
  }
}
