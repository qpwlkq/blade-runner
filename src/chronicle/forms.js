import {goMoves} from './records.js'
import {knight} from './knight.js'
import {Clay,PI,TAU,C,S,mix,abs,sqrt,pow,line,spline,add,sub,cross,unit,mul} from './sculpt.js'
const R=t=>C(TAU*t),T=t=>S(TAU*t)
function question(g){
 const a=[[-.55,.45,0],[-.48,.69,0],[-.25,.86,0],[.11,.895,0],[.42,.78,0],[.55,.51,0],[.476,.258,0],[.22,.061,0],[.014,-.148,0],[0,-.385,0]]
 g.tube(46600,t=>spline(a,t),t=>.12+.045*S(PI*t),1,200)
 g.orb([0,-.789,0],.184,9000,.95)
 for(let i=1;i<=3;i++)g.ring([0,-.79,0],.18+i*.04,500,.54,.34)
 for(let i=0;i<13;i++)g.stroke(510,t=>add(spline(a,t),[.023*R(i/13+t),.04*T(i/13+t),.13]),.72)
}
function atom(g){
 g.orb([0,0,0],.221,11100,1.15)
 for(let k=0;k<4;k++){
  let a=k*PI/4+.22
  const orbit=(t,r=1,b=0)=>{
   let x=r*R(t),y=r*T(t)*.32
   return [x*C(a)-y*S(a),y*C(a)+x*S(a),T(t)*.93+b]
  }
  for(let j=0;j<19;j++)g.stroke(525,t=>orbit(t,.985+j*.002,.087*(j-9)/19),j%4?.64:1.2)
  g.orb(orbit(.022+.168*k),.058,920,1.9)
 }
}
function neuron(g){
 const r=g.r
 g.orb([0,0,0],[.24,.221,.212],8000,.89)
 for(let k=0;k<15;k++){
  let a=k/15*TAU,fn=([x,y,z])=>[C(a)*x-S(a)*y,S(a)*x+C(a)*y,z]
  const dir=(r()-.5)*.9
  const chain=[fn([.08,0,0]),fn([.23,0,dir*.3]),fn([.38,.04,dir*.5]),fn([.54,.06-r()*.16,dir*.66]),fn([.63,.16-r()*.29,dir]),fn([.75+r()*.28,.17-r()*.34,dir])]
  g.tube(1750,t=>spline(chain,t),t=>.009+.073*pow(1-t,4),1.05)
  g.orb(chain[5],.023,175,1.6)
  for(let i=0;i<8;i++){
   const p=spline(chain,.37+i/15),end=add(p,fn([.11+r()*.21,(.07+r()*.14)*(i%2?1:-1),.18*(r()-.5)]))
   g.path(138,[p,add(line(p,end,.53),[.044*(r()-.5),.086*(r()-.5),.078*(r()-.5)]),end],.93,.014)
   g.orb(end,.007+.018*r(),98,1.15)
  }
 }
}
function terminal(g){
 const frame=(w,h,y,z,r=.084)=>{
  const p=[]
  for(let i=0;i<4;i++)for(let j=0;j<10;j++){
   let a=(i+j/9)*PI*.5
   p.push([(i===0||i===3?1:-1)*(w-r)+r*C(a),y+(i<2?1:-1)*(h-r)+r*S(a),z])
  }
  for(let i=0;i<40;i++){let a=p[i],b=p[(i+1)%40]
   g.stroke(5+Math.hypot(...sub(a,b))*200,t=>line(a,b,t),1.2)
  }
 }
 g.block([0,.155,-.07],[1.85,1.443,.88],10700,.44)
 for(let i=0;i<14;i++)frame(.868-i*.011,.591-i*.012,.24,.389+i*.006)
 for(let j=0;j<19;j++){
  const y=.61-j*.041
  g.stroke(210,t=>[1.33*(t-.5),y,.489],.36)
 }
 g.path(570,[[-.53,.525,.51],[-.42,.456,.51],[-.53,.382,.51]],1.86,.013)
 g.path(343,[[-.35,.378,.51],[-.18,.378,.51]],1.62,.018)
 for(let j=0;j<2;j++)for(let i=0;i<15;i++)g.stroke(59,t=>[-.77+i*.063,-.47+j*.04+t*.03,.401],1)
 g.orb([.716,-.433,.382],.056,448,1.34)
 g.block([0,-.653,0],[1.45,.157,.68],2300,.83)
 g.block([0,-.859,.813],[1.959,.095,.717],2400,.68)
 for(let j=0;j<4;j++)for(let i=0;i<13;i++){
  if(j===3&&i>3&&i<10)continue
  g.block([i*.138-.83,-.739,.58+j*.15],[.12,.071,.132],90,.93,.55)
 }
 g.block([.06,-.739,1.03],[.767,.07,.127],392,.93)
}
function layers(g){
 const cols=[3,6,8,6,3],points=cols.map((n,i)=>Array.from({length:n},(_,j)=>[(i-2)*.484,(j-(n-1)/2)*.24,.18*S(j*1.3+i)]))
 for(let i=0;i<5;i++)for(const p of points[i]){
  g.orb(p,.067,830,1.19)
  if(i>0)for(const q of points[i-1])g.stroke(240,t=>line(p,q,t),.64,.014)
 }
}
function digit(g){
 const zero=[[-.231,.052,0],[-.475,.316,0],[-.297,.7,0],[.203,.839,0],[.493,.629,0],[.433,.275,0],[-.205,-.12,0],[-.443,-.42,0],[-.465,-.698,0],[-.048,-.811,0],[.414,-.608,0],[.474,-.328,0],[.168,-.078,0],[-.231,.052,0]]
 for(let i=0;i<18;i++)g.tube(2500,t=>add(spline(zero,t),[.008*(i-9),0,(i-9)*.018]),.04,.63)
 for(let i=-6;i<=6;i++)for(let j=-9;j<=9;j++){
  const x=i*.106,y=j*.106
  g.stroke(42,t=>[x+.068*(t-.5),y,-.28],.38)
 }
}
function sheet(g,x,y,z,w,h,m=.8,tilt=0,sketch=true){
 const q=(a,b)=>[x+a*C(tilt),y+b,z-a*S(tilt)]
 const p=[q(0,0),q(w,0),q(w,h),q(0,h)]
 for(let j=0;j<4;j++)g.stroke(310,t=>line(p[j],p[(j+1)%4],t),m,.005)
 if(sketch){
  const t=g.r(),u=g.r()
  g.stroke(590,f=>q(w*f,h*(.13+abs(S((f+u)*5))*.34+f*.1)),m,.015)
  g.stroke(305,f=>q((.24+t*.49)*w+h*.085*R(f),.759*h+.085*h*T(f)),1.15*m)
 }
 g.surface(1200,(a,b)=>q(w*a,h*b),.38*m,19)
}
function archive(g){
 for(let j=0;j<4;j++)for(let i=0;i<5;i++)sheet(g,(i-2.45)*.394,(j-1.95)*.35,.325*C(i-j),.358,.312,.95,.14*(2-i))
}
function eye(g){
 g.orb([0,0,0],[.785,.538,.48],14400,.47,55)
 for(let i=0;i<59;i++)g.stroke(254,t=>{const x=2*t-1;return [x,(i%2?1:-1)*(.53-.002*i)*S(PI*t),(.365+.001*i)*(1-x*x)]},.64,.009)
 for(let k=0;k<225;k++){
  const a=k/225,m=g.r(),n=g.r()
  g.stroke(107,t=>{const r=.134+.283*t+.03*m,a1=a+.019*S(t*PI*1.44)*n
   return [r*R(a1),r*T(a1),.553-r*r*.46]
  },.75,.008)
 }
 g.ring([0,0,.5],.413,1202,1.33);g.ring([0,0,.55],.143,795,1.4);g.orb([-.077,.158,.556],.031,440,1.65)
}
function duel(g){
 for(const side of [-1,1]){
  g.surface(30000,(t,u)=>{
   const a=u*TAU,r=.13+.4*pow(t,.84)+.088*C(t*3*PI+u*12.56)
   return [side*(.078+t*.92),r*C(a+t*PI),r*S(a+t*PI)]
  },1,114)
  for(let i=0;i<4;i++)g.ring([side*.1,0,0],.12+i*.039,550,1.4,PI*.5,PI*.5)
 }
}
function go(g){
 for(let i=0;i<19;i++)for(let s=0;s<2;s++)g.stroke(433,t=>{
  const a=(i-9)/9,b=t*2-1
  return s?[a,0,b]:[b,0,a]
 },.78,.004)
 g.block([0,-.066,0],[2.066,.12,2.066],5900,.69)
 for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)g.orb([k/1.5,.01,j/1.5],.014,80,1.5)
 for(const [i,{x,y,black}] of goMoves.entries()){
  const p=[(x-9)/9,.035,(y-9)/9]
  const marked=i===36
  g.orb(p,[.052,.028,.052],marked?1650:610,marked?1.6:black?.23:1.24)
  if(black)g.ring(p,.052,112,1.3,PI/2)
  if(marked){
   for(let k=0;k<3;k++)g.ring([p[0],.008,p[2]],.088+k*.055,480,k?1:1.65,PI/2)
   g.stroke(510,t=>[p[0],.062+t*.41,p[2]],t=>1.45-t,.005)
   g.orb([p[0],.487,p[2]],.026,349,1.87)
  }
 }
}

function transformer(g){
 for(let i=0;i<3;i++){
  const center=[0,(i-1)*.645,0]
  for(let j=0;j<4;j++)g.ring(center,.75+j*.027,963,.95,PI/2)
  for(let j=0;j<12;j++){
   const a=j/12+i*.038,p=add(center,[R(a)*.73,0,T(a)*.73])
   g.orb(p,.046,395,1.12)
   if(i===2)continue
   for(let off of [1,2,4,7])g.stroke(319,t=>{
    const b=a+t*(off/12+.038),r=.73-(off*.079)*S(t*PI)
    return [R(b)*r,center[1]+t*.645,T(b)*r]
   },.53,.008)
  }
 }
}
function mask(g){
 for(let i=0;i<6;i++) {
  const u=(i-2.5)*.33
  g.block([u,.045,.08*S(i)],[.249,.315,.12],1300,i===2?1.73:.91)
  for(let k=i+1;k<6;k++){
   const v=(k-2.5)*.33
   for(let j=-1;j<2;j+=2)for(let h=0;h<7;h++)g.stroke(238,t=>[mix(u,v,t),j*(.202+(v-u)*.379*S(PI*t))+.045,.038*S(i+t*4)+h*.016],k===2||i===2?.84:.39)
  }
 }
}
function pages(g){
 for(let i=0;i<13;i++){
  let z=.076*i-.42
  const page=(u,v)=>[u*1.11-.775+i*.042,v*1.48-.945+i*.038+.08*S(PI*u),z+.093*S(PI*u)]
  for(let j=0;j<4;j++)g.stroke(344,t=>page(j===0?0:j===2?1:t,j===1?0:j===3?1:t),1,.008)
  for(let j=0;j<13;j++){
   let k=j%5===4?.32+g.r()*.46:.789
   g.stroke(241,t=>page(.096+t*k,.88-j*.061),i===12?1.04:.42,.014)
  }
 }
}
function fold(g){
 const p=Array.from({length:14},(_,i)=>[.65*C(i*2.19)+.3*C(i*4.4),i/9-.73+.22*S(i*4),.63*S(i*3.7)])
 const q=t=>{const [x,y,z]=spline(p,t);return [x+.069*S(t*PI*46),y+.046*C(t*PI*46),z+.066*C(t*PI*46)]}
 for(let i=0;i<29;i++)g.stroke(2061,t=>{const a=t*TAU*8,r=(i-14)*.008;return add(q(t),[r*S(a),r*C(a),r*S(2.5*a)])},.9,.004)
}
function frames(g){
 for(let i=0;i<10;i++){
  const a=TAU*i/10,rot=PI*.5-a*.8
  const x=.67*C(a),z=.62*S(a)
  sheet(g,x-.31,-.36+.29*S(a*2),z,.63,.74,1.13,rot)
  g.stroke(758,t=>[x+(.11+.42*t)*C(rot),.238+.29*S(a*2),z-(.11+.42*t)*S(rot)],.87)
 }
 g.orb([0,0,0],.11,1280,1.3)
}
function flower(g){
 for(let i=0;i<22;i++){
  const a=i*2.4,f=.25+i*.034
  g.surface(2658,(t,v)=>{
   const u=pow(t,.74)*f,w=(v-.5)*.53*S(PI*t),b=a+t*.55
   return [u*C(b)-w*S(b),u*S(b)+w*C(b),.22*C(t*PI)+w*w*2+.33*C(f*PI)+.068*S(9*w)]
  },1,55)
 }
 g.orb([0,0,.56],.108,2104,1.4)
}
function bubble(g){
 const path=[[-.625,-.452],[-.855,-.203],[-.89,.19],[-.769,.504],[-.332,.681],[.26,.681],[.72,.54],[.9,.205],[.814,-.284],[.48,-.493],[-.084,-.526],[-.392,-.672],[-.703,-.734],[-.564,-.502],[-.625,-.452]]
 g.surface(24000,(u,t)=>{let [x,y]=spline(path,t);return [x,y,(u-.5)*.38]},.89)
 for(let i=0;i<22;i++)g.stroke(693,t=>[...spline(path,t),-.19+i*.018],i===0||i===21?1.2:.54)
 for(let i=-1;i<=1;i++)g.orb([.418*i,.078,.191],[.118,.118,.094],4652,1.33)
 for(let i=0;i<35;i++)g.stroke(277,t=>{const p=spline(path,t),f=1-i/35;return [p[0]*f,p[1]*f,-.17]},.34)
}
function iris(g){
 for(let i=0;i<7;i++){
  const a=TAU*i/7
  g.surface(7143,(t,u)=>{
   const s=.236+.604*t,phi=a+u*.84+.59*t
   return [s*C(phi),s*S(phi),.194*u+.067*S(a)]
  },.91,31)
 }
 for(let i=0;i<6;i++)g.ring([0,0,i*.062-.21],.913+i*.014,1138,1.12)
 g.orb([0,0,0],.192,4567,1.06)
}
function dna(g){
 for(let side of [-1,1]){
  const q=t=>[.386*R(t*1.55)*side,(t-.5)*2,.386*T(t*1.55)*side]
  g.tube(19442,q,.08,1.06,132)
  for(let i=0;i<25;i++){
   const [x,y,z]=q((i+.5)/25)
   g.stroke(305,t=>[x*t,y,z*t],.94,.037)
   g.orb([x,y,z],.093,147,1.11)
  }
 }
}
function knot(g){
 const q=t=>[.29*(T(t)+2*T(2*t)),.29*(R(t)-2*R(t*2)),-.395*T(t*3)]
 g.tube(50600,q,.144,1.01,244)
 for(let i=0;i<32;i++)g.ring(q(i/32),.12,246,.79,2.6*S(i),i*2.7)
}
function whale(g){
 const profile=[[-.978,.146,.021,.018],[-.917,.15,.146,.148],[-.751,.136,.228,.204],[-.497,.087,.29,.271],[-.102,.062,.285,.221],[.306,.113,.194,.183],[.542,.207,.138,.123],[.732,.397,.077,.092],[.748,.523,.04,.07]]
 const point=(u,v)=>{const [x,y,b,z]=spline(profile,v);return [x,y+b*C(TAU*u),z*S(TAU*u)]}
 g.surface(36000,point,1.02,143)
 for(let i=0;i<22;i++)g.stroke(331,t=>point(.31+i*.018,.08+t*.569),.92)
 for(const k of [-1,1]){
  g.orb([-.729,.166,k*.213],.024,209,2)
  g.surface(3760,(t,u)=>[.738+.33*k*t-.19*u*S(t*PI),.49+.17*t-.111*u*S(t*PI),.27*k*t+.22*u*S(t*PI)],1.07)
  g.surface(3850,(t,u)=>[-.437+.541*t+.172*u*S(t*PI),-.015-.417*t+.067*u*S(t*PI),k*(.253+.31*t)],1.01)
 }
}
function evolve(g){
 const r=g.r
 function fork(p,dir,len,n){
  const q=add(p,mul(unit(dir),len))
  g.stroke(n*118,t=>line(p,q,t),1.08,.007*n)
  g.orb(q,.012+.008*n,70*n,1.18)
  if(n>0)for(const k of [-1,1]){
   const a=n*2.4+r(),l=.53
   fork(q,[dir[0]*.69+k*l*C(a),.56+dir[1]*.18+.24*r(),dir[2]*.57+k*l*S(a)],len*.777,n-1)
  }
 }
 for(let i=0;i<3;i++)fork([0,-.846,0],[.44*C(i*2.09),.95,.44*S(i*2.09)],.475,5)
}
function lattice(g){
 const p=[]
 for(let j=0;j<5;j++)for(let i=0;i<5;i++)for(let k=0;k<5;k++){
  const q=[(i-2)*.41,(j-2)*.41,(k-2)*.41]
  if(Math.hypot(...q)>1.082)continue
  g.orb(q,.044,258,1.38)
  for(const q0 of p)if(Math.hypot(...sub(q0,q))<.42)g.stroke(145,t=>line(q,q0,t),.91)
  p.push(q)
 }
}
const forms={question,atom,neuron,terminal,layers,knight,digit,archive,eye,duel,go,transformer,mask,pages,fold,frames,flower,bubble,iris,dna,knot,whale,evolve,lattice}
export function form(id,g){forms[id](g)}
export function cloud(e,n){
 const g=new Clay(421+e.i*111)
 form(e.shape,g)
 const q=g.finish(n)
 const size=({terminal:.81,go:.817,transformer:.92,dna:.926,lattice:.913,knot:.944,frames:.91,atom:.955})[e.shape]||1
 if(size!==1)for(let i=0;i<q.length;i+=7)for(let j=0;j<3;j++)q[i+j]*=size
 return q
}
export const poses={knight:[-.41,.135],go:[.45,.87],terminal:[-.39,.174],transformer:[-.28,.37],iris:[.29,.13],lattice:[-.523,.38],archive:[-.26,.12],layers:[.36,.12],bubble:[-.42,.13],pages:[-.45,.24],question:[-.24,.12],dna:[.4,.1],whale:[-.34,.13]}
