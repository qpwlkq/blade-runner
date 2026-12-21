import {seeded,TAU,S,C,PI} from './sculpt.js'
const vs=`precision highp float;
attribute vec4 before, after;
attribute vec3 norm0, norm1, seed;
uniform vec2 box, turn;
uniform float time, progress, radius, density, motion;
varying vec3 light;
uniform vec3 tone;
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
void main(){
 bool dust=before.w<0.;
 float f=smoothstep(0.,1.,clamp((progress-.16*seed.y)/.84,0.,1.));
 float burst=4.*f*(1.-f);
 vec4 p=mix(before,after,f);
 vec3 n=mix(norm0,norm1,f);
 mat3 rot=rx(turn.y)*ry(turn.x);
 vec3 v=rot*p.xyz;
 float size=1.,intensity=0.,hot=0.;
 if(dust){
  v=p.xyz;
  float spd=.014+.04*seed.z;
  v.x+=motion*.09*sin(time*spd*5.+20.*seed.x);
  v.y+=motion*.085*cos(time*spd*4.+18.*seed.y);
  v.x+=.05*sin(turn.x)*v.z;
  float spark=pow(seed.x,14.);
  size=.7+spark*2.0;
  intensity=(.085+.62*spark)*(.65+.35*sin(3.7*seed.y+time*.95));
  hot=.16*seed.y;
 }else{
  v.xyz+=burst*(seed-vec3(.5))*vec3(.7,1.05,1.3);
  v.x+=burst*.26*sin(v.y*4.+seed.x*4.);
  v.y+=.0028*sin(6.*v.x+time*1.4+seed.z)*motion;
  vec3 normal=rot*n;
  float edge=pow(1.-min(1.,abs(normal.z)),2.);
  float face=abs(dot(normal,normalize(vec3(-.7,.83,.58))));
  float strong=pow(max(.0,face),9.);
  float lit=.24+.45*face+.85*edge+.39*strong;
  if(length(n)<.24)lit=1.03;
  if(length(n)>1.55){lit=smoothstep(-.48,.2,normal.z);strong=0.;}
  float facing=smoothstep(-.7,.4,v.z);
  float flare=pow(seed.x,28.);
  size=(.98+seed.y*.87+1.24*flare)*(.92+.12*v.z);
  intensity=p.w*lit*(.45+.99*facing)*(.88+.88*flare);
  intensity*=1.-burst*.48;
  float sheen=max(0.,1.-abs(v.y-.52*v.x+.23-.75*sin(.48*time))*12.)*motion;
  float alive=sin(time*1.35+seed.z*20.)*.07;
  intensity*=1.+alive+.26*sheen;
  hot=clamp(.07+(.5*strong+.32*edge+flare*.42+.10*sheen)*facing+.12*max(0.,p.w-1.),0.,.92);
  if(seed.z>.93){
    float scatter=pow((seed.z-.93)/.07,3.);
    v.x+=scatter*(.3+seed.y*1.1);
    v.y+=scatter*(.57-.65*seed.x)+.055*motion*scatter*sin(time+v.x*4.);
    intensity*=.84;
  }
 }
 light=mix(tone,vec3(1.,.93,.8),hot)*intensity;
 float projection=1./(1.-.16*v.z);
 gl_Position=vec4((v.xy*projection*radius+vec2(0.,.047*radius))*2./box,0.,1.);
 gl_PointSize=max(1.05,size*density*(dust?1.:projection));
}`
const fs=`precision mediump float;
varying vec3 light;
void main(){
 vec2 q=2.*gl_PointCoord-1.;
 float k=dot(q,q);
 float a=exp(-k*2.45)*(1.-smoothstep(.54,1.,k));
 gl_FragColor=vec4(light*a,1.);
}`
function gpu(canvas,N){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:true})
 if(!gl)return null
 const p=gl.createProgram()
 function make(shaderType,str){
  const s=gl.createShader(shaderType)
  gl.shaderSource(s,str);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(p,s);gl.deleteShader(s)
 }
 make(gl.VERTEX_SHADER,vs);make(gl.FRAGMENT_SHADER,fs)
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 gl.useProgram(p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.DEPTH_TEST)
 const loc=Object.fromEntries(['time','box','turn','progress','tone','radius','density','motion'].map(key=>[key,gl.getUniformLocation(p,key)]))
 const random=seeded(452),extra=Math.round(N*.095),num=N+extra
 const stars=new Float32Array(extra*7)
 for(let i=0;i<extra;i++){const a=random()*TAU,r=.4+random()*1.9;stars.set([r*C(a),r*S(a)*.76,(random()-.5)*2,-1,0,0,0],i*7)}
 function buf(names,seed){
   const b=gl.createBuffer()
   gl.bindBuffer(gl.ARRAY_BUFFER,b)
   for(let i=0;i<names.length;i++){
    const attr=gl.getAttribLocation(p,names[i])
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,seed?3:i?3:4,gl.FLOAT,false,seed?12:28,i*16)
   }
   if(seed)gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:num*3},()=>random()),gl.STATIC_DRAW)
   else{gl.bufferData(gl.ARRAY_BUFFER,num*28,gl.DYNAMIC_DRAW);gl.bufferSubData(gl.ARRAY_BUFFER,N*28,stars)}
   return b
 }
 const a=buf(['before','norm0']),b=buf(['after','norm1']),seeds=buf(['seed'],true)
 return {
  set(from,to){
   for(const [buffer,data] of [[a,from],[b,to]]){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,data)}
  },
  draw({width:w,height:h,angle,pitch,time,mix:p,tone,r,density,motion}){
   gl.viewport(0,0,w,h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)
   gl.uniform2f(loc.box,w,h);gl.uniform2f(loc.turn,angle,pitch);gl.uniform1f(loc.time,time);gl.uniform1f(loc.progress,p)
   gl.uniform3fv(loc.tone,tone);gl.uniform1f(loc.radius,r);gl.uniform1f(loc.density,density);gl.uniform1f(loc.motion,motion)
   gl.drawArrays(gl.POINTS,0,num)
  },
  free(){for(const v of [a,b,seeds])gl.deleteBuffer(v);gl.deleteProgram(p);gl.getExtension('WEBGL_lose_context')?.loseContext()}
 }
}
// Canvas 2D fallback uses the same 3D positions, camera and drag path.
function software(canvas,N){
 const c=canvas.getContext('2d',{alpha:false}),seed=seeded(304),noise=Float32Array.from({length:N},()=>seed())
 let a,b
 return {
  set(s,t){a=s;b=t},
  draw({width:w,height:h,angle,pitch,time,mix:p,tone,r,density,motion}){
   const cx=C(angle),sx=S(angle),cy=C(pitch),sy=S(pitch),f=p*p*(3-2*p),k=f*(1-f)
   c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter'
   const colors=[tone.map(v=>Math.round(255*v)),tone.map(v=>Math.round(100+155*v))]
   for(let batch=0;batch<2;batch++){
    c.fillStyle='rgb('+colors[batch].join(',')+')'
    for(let i=batch;i<N;i+=2){
     const j=i*7,t=noise[i],x=a[j]+(b[j]-a[j])*f,y=a[j+1]+(b[j+1]-a[j+1])*f,z=a[j+2]+(b[j+2]-a[j+2])*f
     const tx=x*cx+z*sx, tz=z*cx-x*sx, ty=y*cy-tz*sy, rz=y*sy+tz*cy, scale=r/(1-.16*rz)
     const fog=t>.947?Math.pow((t-.947)/.053,3):0
     if(Math.abs(b[j+6])>1.55 && b[j+6]*cx<0)continue
     const light=1-Math.min(1,Math.abs(b[j+6]*cx-b[j+4]*sx))
     c.globalAlpha=Math.min(1,(.072+.31*light*light)*(.7+rz*.36)*(batch?.47:1.18)*(b[j+3])*(1-k))
     const size=Math.max(.82,density*(.54+noise[(i+17)%N]*.46))
     c.fillRect(w*.5+(tx+fog+k*(t-.5)*1.7)*scale,h*.5-r*.047-(ty+fog*.39+k*(noise[(i+21)%N]-.5)*1.9)*scale,size,size)
    }
   }
   c.globalAlpha=1
  },free(){}
 }
}
export function renderer(el,N,force=false){
 try{
  const g=force?null:gpu(el,N)
  if(g)return {...g,element:el}
 }catch(err){console.warn('使用备用画布',err.message)}
 if(!el.getContext('2d')){
  const other=el.cloneNode(false);el.replaceWith(other);el=other
 }
 return {...software(el,N),element:el}
}
