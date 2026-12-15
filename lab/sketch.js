// Six ink plates. The same paths can be printed in reverse on the flat workbench.
export function sketch(canvas,id,v=.5,reverse=false){
 const w=620,h=320,S=2
 canvas.width=w*S;canvas.height=h*S
 const g=canvas.getContext('2d'),tau=Math.PI*2,{sin,cos,sqrt}=Math
 g.scale(S,S)
 let seed=754812
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const ink=reverse?'#efeee6':'#192c3a',light=reverse?'#84e7ff':'#22556b',red=reverse?'#ffac75':'#ba4927'
 const stroke=(color=ink,a=1,l=.9)=>{g.globalAlpha=a;g.strokeStyle=color;g.lineWidth=l;g.stroke();g.globalAlpha=1}
 const path=(n,fn,c=ink,a=1,l=.9)=>{
  g.beginPath()
  for(let j=0;j<=n;j++){
   const [x,y]=fn(j/n,j)
   g.lineTo(x+rand()*.52,y+rand()*.52)
  }
  stroke(c,a,l)
 }
 const line=(x,y,x1,y1,c=ink,a=1,l=.9)=>path(10,t=>[x+(x1-x)*t,y+(y1-y)*t],c,a,l)
 const circle=(x,y,r,ry=r,d=0,c=ink,a=.8,l=.9)=>{g.beginPath();g.ellipse(x,y,r,ry,d,0,tau);stroke(c,a,l)}
 const dot=(x,y,r=1,c=ink,a=1)=>{g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.globalAlpha=a;g.fill();g.globalAlpha=1}
 function text(x,y,t,c=ink,a=1){g.font='12px Menlo,monospace';g.fillStyle=c;g.globalAlpha=a;g.fillText(t,x,y);g.globalAlpha=1}
 function call(x,y,X,Y,t,r=0){
  line(x,y,X-r*10,Y,ink,.61,.8);line(X-r*10,Y,X+24,Y,ink,.61,.8)
  dot(x,y,2.5,red);text(X,Y-6,t,ink,.89)
 }
 function ticks(r,n=120){
  for(let j=0;j<n;j++){
   const t=j*tau/n
   const s=r+(j%10===0?8:j%5===0?5:2)
   line(r*cos(t),r*sin(t),s*cos(t),s*sin(t),ink,.7,.7)
  }
 }
 function hatch(x,y,r){
  dot(x,y,r,reverse?'#171d26':'#eae5d6')
  circle(x,y,r,r,.1,ink,1,1.6)
  for(let i=0;i<r*1.3;i++){
   let k=i/(1.3*r)*2-1
   let h=sqrt(1-k*k)
   path(30,t=>[x+r*(-h+1.66*h*t-.12*cos(k*3)*sin(t*Math.PI)),y+r*k],ink,.78,1)
  }
 }
 const cross=(x,y,r,c)=>{line(x-r,y,x+r,y,c,.7,.85);line(x,y-r,x,y+r,c,.7,.85)}
 if(!reverse){
   for(let i=0;i<w;i+=18)for(let j=0;j<h;j+=18)dot(i+4,j+6,.72,light,.32)
   for(let x of [13,w-13])for(let y of [14,h-14])cross(x,y,6,ink)
 }
 g.translate(310,160)
 g.setLineDash([5,5]);line(-285,0,285,0,light,.36,.65);line(0,-152,0,152,light,.46,.8);g.setLineDash([])
 if(id==='jelly'){
   g.rotate(.136)
   const pigment=reverse?'hsl('+(142+v*121)+' 74% 66%)':light
   const r=106+42*v
   for(let i=0;i<95;i++){
    const theta=i*tau/95,z=cos(theta),base=r*sin(theta)
    const length=70+rand()*72
    path(116,t=>[base*(1-t*.53)+sin(t*16+i*.16)*t*12+12*sin(t*3),-21+21*z+t*length+4*cos(t*21+theta*6)],pigment,.14+rand()*.48,.67)
   }
   for(let j=0;j<5;j++)for(let k=0;k<11;k++){
    path(165,t=>[(j-2)*19+cos(j*2+t*23)*(3+t*7)+sin(t*8+j*.15)*22+cos(k*.65+t*26)*6,-53+(171+sin(j*2.5)*15)*t+sin(30*t+j+k)*4],ink,.25+rand()*.27,.82)
   }
   for(let i=0;i<130;i++){
    const theta=i*tau/130
    path(70,t=>{
      const a=t*1.645,b=sin(a)*(1+.015*cos(theta*16))
      return [r*b*sin(theta),-21-102*cos(a)+21*b*cos(theta)+b*b*b*3*sin(theta*21)]
    },pigment,.18+.14*cos(theta*8)+rand()*.29,i%6? .75:1.6)
   }
   for(let j=0;j<18;j++)path(350,t=>[(r-j*.38)*sin(tau*t),-12+cos(tau*t)*20+sin(tau*t*21)*3+j*.5],ink,.18+rand()*.42,.75)
   for(let i=0;i<4;i++)circle(24*cos(tau*i/4),-65+13*sin(tau*i/4),17,8,i*.47,red,.78,1.6)
   g.rotate(-.136)
   call(88,-70,181,-109,'A',1);call(-47,63,-212,109,'B',-3)
   line(-r,-23,-r,-124,ink,.45,.7);line(-r-6,-124,-r+6,-124);line(-r-6,-23,-r+6,-23)
   text(-r-23,-69,'h')
 }else if(id==='orbit'){
   circle(0,0,133);ticks(134,180)
   g.rotate(.075+v*1.31)
   line(0,-154,0,154,red,.84,1.5)
   for(let i=0;i<7;i++){
    const a=.24*sin(i*2.13),r=69+i*25
    const t=.7+i*2.21
    circle(0,0,r,r*.41,a,ink,.76,1.05)
    let x=r*cos(t),y=r*.41*sin(t)
    hatch(x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),3+i)
   }
   hatch(0,0,37)
   g.rotate(-.075-v*1.31)
   call(23,15,176,111,'Sol',1);call(-118,-56,-209,-100,'i',-4)
 }else if(id==='pendulum'){
   g.scale(1.4,.82)
   for(let n=0;n<8;n++)path(1400,t=>{
    const k=t*tau*3
    return [143*sin(3*k+.06*n),143*cos(k*Number((1.7+4.9*v).toFixed(2))+n*.06)]
   },n===7?red:ink,n===7?.9:.42,n===7?1.3:.74)
   g.scale(1/1.4,1/.82);call(202,100,236,135,'y',1);call(-202,-100,-226,-135,'x')
 }else if(id==='flight'){
   for(let i=0;i<27;i++){
    path(240,t=>[560*t-280,-38+i*4.2+(22+i*.72)*cos(2*tau*t+i*.032)-17*t],light,.45+rand()*.38,.86)
   }
   const polys=[[[133,-98],[-114,-56],[-54,-4]],[[-54,-4],[-40,87],[133,-98]],[[-40,87],[-4,37],[133,-98]],[[-35,9],[69,86],[133,-98]]]
   polys.forEach((points,i)=>{
    g.beginPath()
    for(let p of points)g.lineTo(...p)
    g.closePath();g.fillStyle=['#eee7d7','#254758','#df632e','#f2ecdb'][i];g.fill();stroke(ink,1,1.6)
    const [a,b,c]=points
    for(let k=0;k<(i===0?48:9);k++){
     const t=(k+1)/55
     line(...c,a[0]*t+b[0]*(1-t),a[1]*t+b[1]*(1-t),ink,.44,.73)
    }
   })
   call(-55,-4,-211,-105,'A',-4);call(69,86,191,114,'B',1)
 }else if(id==='learn'){
   circle(0,0,134);ticks(136,120)
   function cls(x,y){return cos(x/40)*40+sin(x/20)*22+x*.2-y>0}
   for(let i=0;i<1420;i++){
    const a=rand()*tau,r=sqrt(rand())*134,x=cos(a)*r,y=sin(a)*r
    dot(x,y,rand()*.89,cls(x,y)?red:light,.77)
   }
   path(300,t=>{let x=-121+t*245;return [x,cos(x/40)*40+sin(x/20)*22+x*.2]},ink,1,1.9)
   for(let i=0;i<18;i++){
    const x=rand()*186-98,y=rand()*158-76,c=cls(x,y)?red:light
    circle(x,y,7,7,0,c,.93,1.4);dot(x,y,3,c)
   }
   call(34,47,170,98,'P (x)',1);call(-56,-32,-209,-98,'01',-3)
 }else{
   dot(75,-31,76,red,.8)
   for(let i=0;i<66;i++){
    let x=-235+rand()*455,w=4+rand()*24,h=rand()**2*148+15
    g.fillStyle='#eae2cf';g.fillRect(x,77-h,w,h)
    g.strokeStyle=ink;g.strokeRect(x,77-h,w,h)
    for(let j=1;j<w*.7;j+=1.85)line(x+j,77-h,x+j,77,ink,.64,.94)
    if(i%2)line(x+w/2,77-h,x+w/2,58-h)
   }
   for(let i=0;i<4;i++)path(180,t=>[t*540-270,480*(t-.44)**2-79+i*2],light,.62,.86)
   for(let i=0;i<320;i++){
    const x=-242+rand()*470,y=81+rand()**2*54
    line(x,y,x+rand()*12,y,ink,.54,.72)
   }
   call(122,8,231,-112,'2125',3)
 }
}
