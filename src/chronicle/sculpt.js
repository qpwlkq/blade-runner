// Parameterised surfaces, dotted curves and volume samples. World coordinates are Y-up.
export const {cos:C,sin:S,PI,abs,sqrt,pow}=Math
export const TAU=2*PI, mix=(a,b,t)=>a+(b-a)*t
export const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i])
export const cross=([x,y,z],[s,t,u])=>[y*u-z*t,z*s-x*u,x*t-y*s]
export const mul=(a,s)=>a.map(x=>x*s)
export const unit=a=>mul(a,1/(Math.hypot(...a)||1))
export function seeded(s=1){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function spline(p,t){
 t=Math.min(1,Math.max(0,t))*(p.length-1)
 const i=Math.floor(t),f=t-i,a=p[Math.max(i-1,0)],b=p[i],c=p[Math.min(i+1,p.length-1)],d=p[Math.min(i+2,p.length-1)]
 return b.map((x,j)=>x+.5*f*(c[j]-a[j]+f*(2*a[j]-5*x+4*c[j]-d[j]+f*(3*(x-c[j])+d[j]-a[j]))))
}
export const line=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
export class Clay{
 constructor(seed){this.r=seeded(seed);this.values=[]}
 add(p,w=1,n=[0,0,0]){this.values.push(p[0],p[1],p[2],w,n[0],n[1],n[2])}
 stroke(count,fn,w=1,jitter=.001){
  for(let i=0;i<count;i++){
   const t=(i+this.r())/count,p=fn(t)
   if(!p)continue
   for(let j=0;j<3;j++)p[j]+=(this.r()-.5)*jitter
   this.add(p,(typeof w==='number'?w:w(t))*(.65+.7*this.r()))
  }
 }
 path(count,points,w=1,jitter=.002){this.stroke(count,t=>spline(points,t),w,jitter)}
 surface(count,fn,w=1,graticule=0){
  for(let i=0;i<count;i++){
   const u=this.r(),v=graticule?(Math.floor(this.r()*graticule)+this.r()*.14)/graticule:this.r(),p=fn(u,v)
   if(!p)continue
   const xu=fn(u+.0008,v)||p,xv=fn(u,v+.0008)||p
   const normal=unit(cross(sub(xv,p),sub(xu,p)))
   this.add(p,(typeof w==='number'?w:w(u,v,p))*(.46+this.r()*.86),normal)
  }
 }
 orb(p,s,count=1200,w=1,graticule=0){
  if(typeof s==='number')s=[s,s,s]
  const [x,y,z]=p,[a,b,c]=s
  this.surface(count,(u,v)=>{const h=v*2-1,l=sqrt(Math.max(0,1-h*h));return [x+a*C(TAU*u)*l,y+b*h,z+c*S(TAU*u)*l]},w,graticule)
 }
 ring(p,r,count=400,w=1,ang=0,tilt=0,arc=TAU,start=0,j=.003){
  this.stroke(count,t=>{const a=start+t*arc,x=r*C(a),y=r*S(a)*C(ang),z=r*S(a)*S(ang);return add(p,[x*C(tilt)-y*S(tilt),x*S(tilt)+y*C(tilt),z])},w,j)
 }
 block(p,d,count,w=1,edge=1){
  const [a,b,c]=d
  for(let i=0;i<count;i++){
   const s=this.r()*(a*b+b*c+c*a),side=s<a*b?2:(s<a*b+b*c?0:1),q=d.map(x=>(this.r()-.5)*x),n=[0,0,0]
   n[side]=this.r()<.5?-1:1;q[side]=n[side]*d[side]/2
   this.add(add(q,p),w*(.5+this.r()),n)
  }
  if(edge>0)for(let i=0;i<3;i++)for(let k of [-1,1])for(let l of [-1,1]){
   this.stroke(Math.max(3,d[i]*160*edge),t=>add(p,d.map((v,j)=>.5*v*(j===i?2*t-1:j===(i+1)%3?k:l))),1.25*w)
  }
 }
 tube(count,fn,radius,w=1,graticule=0){
  this.surface(count,(u,t)=>{
   const q=fn(t),axis=unit(sub(fn(t+.001),fn(t-.001))),normal=unit(cross(axis,abs(axis[1])>.96?[1,0,0]:[0,1,0])),other=cross(axis,normal)
   const a=u*TAU,r=typeof radius==='number'?radius:radius(t)
   return add(q,add(mul(normal,r*C(a)),mul(other,r*S(a))))
  },w,graticule)
 }
 lathe(profile,count,weight=1){
  this.surface(count,(u,t)=>{const [r,y]=spline(profile,t);return [r*C(TAU*u),y,r*S(TAU*u)]},weight)
 }
 finish(num){
  const a=this.values,r=this.r,len=Math.floor(a.length/7),out=new Float32Array(num*7),ids=Array.from({length:len},(_,i)=>i)
  if(!len)throw Error('Empty exhibit')
  for(let i=len-1;i>0;i--){const j=Math.floor(r()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  for(let i=0;i<a.length;i+=7)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],a[i+j]);hi[j]=Math.max(hi[j],a[i+j])}
  const shift=mul(add(lo,hi),.5),factor=2/Math.max(...sub(hi,lo)),repeat=Math.min(len/num,1)
  for(let i=0;i<num;i++){
   const k=ids[i%len]*7,off=i*7
   for(let j=0;j<3;j++){
    out[off+j]=(a[k+j]-shift[j])*factor+(i>=len?(r()-.5)*.012:0)
    out[off+j+4]=a[k+j+4]
   }
   out[off+3]=a[k+3]*Math.pow(repeat,.32)
  }
  return out
 }
}
