import {C,S,TAU,PI,sqrt,abs,spline,mix} from './sculpt.js'
// Original Staunton-inspired horse. Loft the face and neck separately to carve the jaw.
export function knight(g){
 const stone=[[.03,-.96],[.55,-.96],[.595,-.928],[.597,-.87],[.575,-.85],[.548,-.846],[.55,-.82],[.58,-.8],[.574,-.78],[.525,-.754],[.46,-.706],[.43,-.67],[.446,-.645],[.463,-.63],[.451,-.613],[.412,-.608]]
 g.lathe(stone,15400,1.32)
 for(const [r,y] of [stone[2],stone[3],stone[5],stone[7],stone[8],stone[12],stone[14]])g.ring([0,y,0],r,560,.9,PI/2)
 // y, center x, half-width and depth
 const profile=[[-.624,0,.422,.354],[-.558,.035,.388,.336],[-.407,.094,.345,.302],[-.186,.151,.294,.239],[.018,.152,.243,.194],[.205,.094,.252,.183],[.37,.022,.28,.187],[.537,-.042,.257,.18],[.665,-.087,.212,.154],[.754,-.128,.116,.118],[.767,-.14,.052,.041]]
 function neck(u,v){
  const [y,x,w,h]=spline(profile,v),a=u*TAU
  const muscle=1+.072*C(4*a+v*4)+.025*S(a*7-v*10)
  return [x+w*C(a),y,h*S(a)*muscle]
 }
 g.surface(23100,neck,(u,v)=>1.12+.13*S(u*TAU*12+v*4))
 for(let i=0;i<23;i++)g.stroke(158,t=>neck((i+t*.93)/23,.035+t*.775),.62,.006)
 // Face axis drops towards the muzzle. Define the cheek and nasal bridge as cross sections.
 const skull=[[-.006,.428,.105,.08],[-.092,.477,.224,.188],[-.21,.48,.269,.214],[-.317,.412,.234,.186],[-.399,.354,.189,.159],[-.50,.271,.155,.132],[-.591,.198,.158,.125],[-.657,.146,.168,.143],[-.708,.11,.123,.124],[-.747,.082,.03,.062]]
 const face=(u,v)=>{
  const [x,y,h,z]=spline(skull,v),a=u*TAU,r=h*C(a)
  return [x-r*.634,y+r*.773,z*S(a)]
 }
 g.surface(20800,face,(u,v)=>1.16+.17*C(v*TAU*4))
 for(const side of [-1,1]){
  // One pricked ear on each side, with a folded interior.
  const ear=[[-.121,.634,.095,.068,.083],[-.129,.787,.082,.123,.059],[-.176,.917,.055,.143,.035],[-.24,.99,.002,.157,.002]]
  g.surface(2150,(u,v)=>{
   const [x,y,w,z,d]=spline(ear,v),a=u*TAU
   return [x+w*C(a),y,side*(z+d*S(a))]
  },.98)
  g.path(146,[[-.194,.75,side*.148],[-.191,.87,side*.158],[-.23,.965,side*.158]],1.5)
  const z=t=>t*side
  const faceStart=g.values.length
  // brow, eye socket, flared nostril, muzzle and lower lip
  g.path(255,[[-.495,.462,z(.113)],[-.454,.51,z(.136)],[-.371,.56,z(.19)],[-.294,.58,z(.202)],[-.244,.567,z(.205)]],1.75)
  g.stroke(235,t=>[-.373+.049*C(TAU*t),.486+.024*S(TAU*t)+.016*C(TAU*t),z(.185+.014*C(TAU*t))],1.3)
  g.orb([-.379,.485,z(.204)],[.023,.018,.018],112,3.1)
  g.path(220,[[-.306,.474,z(.202)],[-.222,.439,z(.225)],[-.135,.34,z(.204)],[-.204,.244,z(.169)],[-.32,.212,z(.13)]],1.05)
  g.stroke(160,t=>[-.702+.038*C(TAU*t),.2+.019*S(TAU*t)+.023*C(TAU*t),z(.141)],1.35)
  g.path(259,[[-.786,.07,z(.043)],[-.718,.042,z(.114)],[-.64,.049,z(.135)],[-.555,.094,z(.135)]],1.65)
  g.path(180,[[-.627,.015,z(.07)],[-.553,.04,z(.105)],[-.467,.136,z(.115)]],.95)
  for(let i=0;i<5;i++)g.path(175,[[-.07,.19,z(.171)],[-.009,-.011,z(.174+i*.005)],[-.092,-.29,z(.218+i*.013)],[-.27+i*.018,-.577,z(.174+i*.024)]],.77,.003)
  for(let i=faceStart;i<g.values.length;i+=7){g.values[i+4]=0;g.values[i+5]=0;g.values[i+6]=side*2.5}
  // high comb of splayed individual locks
  const crest=[[-.105,.753],[.061,.70],[.23,.579],[.384,.348],[.461,.067],[.48,-.195],[.47,-.349]]
  const root=[[-.132,.655],[.065,.582],[.188,.432],[.26,.194],[.297,-.06],[.332,-.308],[.38,-.52]]
  for(let k=0;k<35;k++){
   const f=k/35
   const [x0,y0]=spline(root,f),[x1,y1]=spline(crest,f)
   const L=.104+.075*S(PI*f)+.021*S(f*33)
   const strand=t=>{
    const [x,y]=spline([[x0,y0],[x1,y1],[x1+L*.74,y1-.047],[x1+L,y1-.102-.084*f]],t)
    return [x,y,z((.092+.03*S(PI*f))*(1-.84*t)+.013*C(k))]
   }
   g.stroke(170,strand,1.05,.008)
   g.stroke(120,t=>{const [x,y,h]=strand(t);return [x+.008,y+.012,h*.42]},.7,.009)
  }
 }
 // forelock
 for(let k=0;k<11;k++){let z=(k-5)*.012
  g.path(130,[[-.133,.717,z],[-.26,.741-k*.004,z*1.3],[-.387,.663,z*.7],[-.456-k*.004,.548,z*.25]],1.11,.005)
 }
}
