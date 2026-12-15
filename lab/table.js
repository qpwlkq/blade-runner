import * as THREE from 'three'
const pi=Math.PI, TAU=2*pi, {cos,sin}=Math
const V=(x,y,z)=>new THREE.Vector3(x,y,z)
const luminous={blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}
const screenVertex=`
varying vec3 vn,vp,loc;
varying vec2 uv0;
void main(){
 vec4 P=modelViewMatrix*vec4(position,1.);
 vp=P.xyz;loc=position;vn=normalMatrix*normal;uv0=uv;
 gl_Position=projectionMatrix*P;
}`
const data='varying vec3 vn,vp,loc; varying vec2 uv0;'
function shader(f,u={},opts={}){
 return new THREE.ShaderMaterial({vertexShader:screenVertex,fragmentShader:data+f,uniforms:Object.fromEntries(Object.entries(u).map(([k,value])=>[k,{value}])),...opts})
}
function shell(tint,strength=1){
 return shader(`uniform vec3 tint;uniform float amount;
 void main(){
 vec3 n=normalize(vn),eye=-normalize(vp),r=reflect(-eye,n);
 float f=1.-abs(dot(n,eye));
 float glare=pow(max(dot(r,normalize(vec3(-.65,.76,.25))),0.),52.);
 float band=pow(max(0.,1.-abs(r.x-.48)*2.3),6.)*smoothstep(-.1,.8,r.y);
 float stripe=pow(max(0.,1.-abs(r.x+.81)*5.),5.)*smoothstep(-.28,.75,r.y+.2);
 vec3 col=tint*(.1+.22*max(0.,n.y)+.24*max(0.,n.y-n.x)+.13*(.6+r.y)+band*1.1+glare*1.67+
       .23*pow(f,2.)+.4*pow(max(0.,1.-abs(r.y-.25)),9.));
 col+=vec3(.53,.72,.88)*stripe*.62+vec3(.55,.37,.19)*(band*.3+glare*.55);
 col+=pow(max(0.,dot(n,normalize(vec3(.72,.46,-.55)))),4.)*vec3(1.,.67,.37)*1.6;
 gl_FragColor=vec4(col*amount,1.);
 }`,{tint:new THREE.Color(tint).convertLinearToSRGB(),amount:strength})
}
function glowMap(){
 const c=document.createElement('canvas'); c.width=c.height=160
 const q=c.getContext('2d'),g=q.createRadialGradient(80,80,0,80,80,80)
 ;[1,.71,.46,.28,.16,.085,.042,.018,.006,0].forEach((x,i)=>g.addColorStop(i/9,'rgba(255,255,255,'+x+')'))
 q.fillStyle=g;q.fillRect(0,0,160,160)
 return new THREE.CanvasTexture(c)
}
export function createTable(host,{onSelect=()=>{},onPoint=()=>{},reduced=false}={}){
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'})
 const canvas=renderer.domElement,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(20,1,.1,75)
 renderer.setClearColor(0x08090b)
 Object.assign(canvas.style,{display:'block',width:'100%',height:'100%',touchAction:'pan-y',cursor:'grab'})
 host.append(canvas)
 let seed=4145382
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const basic=(color,o=1)=>new THREE.MeshBasicMaterial({color,...(o<1?{...luminous,opacity:o}:{})})
 const brass=shell('#ce8e4e'),dark=shell('#464144',.7),iron=shell('#697583',.72),gold=shell('#d79c4e',1.45)
 const amber=0xffae53,aqua=0x69daff,heat=basic(0xffca7a),cool=basic(0x8af6ff)
 const map=glowMap()
 function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
 const group=(p,...args)=>add(p,new THREE.Group(),...args)
 const item=(p,g,m,...args)=>add(p,new THREE.Mesh(g,m),...args)
 function bloom(p,x,y,z,w,h,color,opacity){
  const s=add(p,new THREE.Sprite(new THREE.SpriteMaterial({map,color,opacity,...luminous})),x,y,z)
  s.scale.set(w,h,1);return s
 }
 const cyl=(p,r,y,h,m,r2=r)=>item(p,new THREE.CylinderGeometry(r,r2,h,72),m,0,y,0)
 const ring=(p,r,y,w,m)=>{const o=item(p,new THREE.TorusGeometry(r,w,6,124),m,0,y,0);o.rotation.x=pi/2;return o}
 const ballGeo=new THREE.SphereGeometry(1,40,24),dotGeo=new THREE.SphereGeometry(1,8,5),smallGeo=new THREE.SphereGeometry(1,21,12)
 function ball(p,x,y,z,r,m){const b=item(p,r<.025?dotGeo:r<.15?smallGeo:ballGeo,m,x,y,z); b.scale.setScalar(r);return b}
 function rod(p,a,b,r,m){
  const mid=a.clone().lerp(b,.5),d=b.clone().sub(a),o=item(p,new THREE.CylinderGeometry(r,r,d.length(),12),m,...mid)
  o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
 }
 function lines(p,points,color,opacity=.65){
  return add(p,new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,opacity,...luminous})))
 }
 function scale(p,r,y,c,n=120,w=.1){
  const pts=[]
  for(let i=0;i<n;i++){const a=i*TAU/n,s=r-w*(!(i%10)?1:!(i%5)?.67:.27)
   pts.push(V(r*cos(a),y,r*sin(a)),V(s*cos(a),y,s*sin(a)))}
  return lines(p,pts,c)
 }
 // Architectural backdrop, metal bench and return light.
 const bg=shader(`void main(){
 vec2 p=loc.xy;float x=abs(p.x),y=p.y;
 float light=exp(-.106*x*x-.032*(y-3.)*(y-3.));
 float bars=smoothstep(.01,.055,abs(fract(x/3.92)-.5));
 float ribs=.8+.2*smoothstep(.0,.09,fract(p.x*5.2));
 float beam=.44+.56*pow(.5+.5*cos(1.35*p.x-.59*y-.93),3.);
 vec3 c=vec3(.026,.03,.036)+vec3(.126,.218,.268)*light*bars*ribs*beam;
 c+=vec3(.163,.102,.05)*exp(-pow(abs(x-6.),2.)*.26-y*y*.08)*bars*beam;
 gl_FragColor=vec4(c,1.);
 }`)
 item(scene,new THREE.PlaneGeometry(60,32),bg,0,1,-5.1)
 const bench=item(scene,new THREE.PlaneGeometry(60,60),shader(`void main(){
 vec2 p=loc.xy;
 float k=exp(-.29*abs(p.y)),u=mod(p.x+1.72,3.44)-1.72;
 float s=exp(-pow(abs(u),2.)*.75);
 vec3 tint=abs(p.x)<1.72?vec3(.11,.33,.4):vec3(.38,.186,.061);
 float d=min(abs(p.x),abs(abs(p.x)-3.44));
 float station=1.-smoothstep(4.72,5.13,abs(p.x));
 vec3 base=vec3(.03,.036,.043)+vec3(.042,.052,.062)*k+ k*tint*s*.31*station;
 base+=tint*exp(-abs(length(vec2(d,p.y))-1.23)*6.)*.36;
 float grain=fract(sin(dot(p,vec2(173.19,623.51)))*12378.6);
 float rim=.087*exp(-abs(p.y+1.53-.39*d*d)*11.)*station;
 base+=tint*s*(pow(max(0.,1.-.25*d),7.)*.73*exp(-abs(p.y)*.48)+rim)*(.63+.6*grain);
 base+=.027*fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)*k;
 gl_FragColor=vec4(base,1.);
 }`));bench.rotation.x=-pi/2
 for(const sign of [-1,1]){
  for(let j=0;j<3;j++){
   const h=.09+j*.051
   rod(scene,V(0,h,-4.36),V(10*sign,h,-4.36),.017,dark)
  }
  for(let j=0;j<6;j++){
   const x=(2.03+j*3.9)*sign
   rod(scene,V(x,-.1,-4.5),V(x,9,-4.5),.079,dark)
   rod(scene,V(x+.058,-.1,-4.4),V(x+.058,9,-4.4),.015,iron)
   rod(scene,V(x,.6,-4.4),V(x,2.38,-4.4),.016,basic(0xd3faff,.48))
   bloom(scene,x,1.5,-4.3,1.8,6,aqua,.14)
  }
 }
 const points=[],colors=[]
 function mote(x,y,z,c){points.push(x,y,z);colors.push(...c)}
 for(let i=0;i<2900;i++){
  const a=random()*.53
  mote(random()*17-8.5,random()*8,random()*8-4,random()>.55?[a,a*.72,a*.4]:[a*.5,a*.88,a])
 }
 const dust=new THREE.BufferGeometry()
 dust.setAttribute('position',new THREE.Float32BufferAttribute(points,3));dust.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
 const air=add(scene,new THREE.Points(dust,new THREE.PointsMaterial({size:.014,...luminous,vertexColors:true,opacity:.5})))
 const stations=[],lights=[],ambient=[],activeRing=[]
 const samples=[],tints=[]
 for(let j=0;j<1205;j++){
  const x=(random()-.5)*16,y=.3+random()*5.4,z=-3.89+random()*.33
  const b=Math.pow(random(),6)
  samples.push(x,y,z)
  tints.push(.19*b,.36*b,.47*b)
 }
 const hazeGeo=new THREE.BufferGeometry()
 hazeGeo.setAttribute('position',new THREE.Float32BufferAttribute(samples,3))
 hazeGeo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3))
 add(scene,new THREE.Points(hazeGeo,new THREE.PointsMaterial({size:.018,vertexColors:true,...luminous,opacity:.69})))

 for(let i=0;i<3;i++){
  const p=group(scene,(i-1)*3.44),ch=i===1,bright=ch?cool:heat,tint=ch?aqua:amber
  stations.push(p)
  cyl(p,1.33,.093,.14,dark);cyl(p,1.27,.182,.042,brass);cyl(p,1.23,.235,.076,iron)
  cyl(p,1.29,.292,.06,dark);cyl(p,1.235,.34,.048,ch?iron:brass)
  cyl(p,1.19,.363,.012,basic(0x101419))
  activeRing.push(ring(p,1.337,.135,.017,basic(tint,.92)));ring(p,1.28,.318,.012,brass);scale(p,1.174,.376,tint,160,.112)
  lights.push(bloom(p,0,.15,1.21,3.5,.39,tint,.2))
  bloom(p,0,.22,.2,4,1,tint,.34)
  ambient.push(bloom(p,0,2.3,-.64,6.5,6.8,tint,.18))
  for(let j=0;j<24;j++){
   const a=j/24*TAU
   const s=ball(p,1.342*cos(a),.085,1.342*sin(a),.018,j%3?iron:bright)
   s.scale.y=.022
  }
 }
 const [left,center,right]=stations
 // Armillary sphere
 cyl(left,.83,.42,.09,brass,.96);cyl(left,.59,.506,.1,dark,.78);cyl(left,.23,.72,.41,brass,.41)
 cyl(left,.104,1.35,.91,iron)
 for(let j=0;j<5;j++)ring(left,.35-.03*j,.6+j*.085,.025,brass)
 const axis=group(left,0,2.18)
 rod(axis,V(0,-1.59,0),V(0,1.59,0),.039,brass)
 for(const s of [-1,1])ball(axis,0,s*1.59,0,.102,gold)
 const sunMetal=shader(`void main(){
 vec3 n=normalize(vn),e=-normalize(vp),r=reflect(-e,n);
 float f=1.-abs(dot(n,e)), band=pow(max(0.,1.-abs(r.x-.52)),7.)*smoothstep(-.1,.85,r.y);
 float lamp=pow(max(dot(r,normalize(vec3(-.65,.76,.25))),0.),18.);
 float glow=.15+.325*n.y+.09*n.x;
 float lines=pow(.5+.5*cos(loc.y*93.),9.)*.108;
 vec3 c=vec3(.62,.31,.085)+vec3(1.,.78,.35)*(.14+glow+lines);
 c+=vec3(1.,.94,.83)*(lamp*1.48+band*.83+.81*pow(f,2.2));
 c+=vec3(.9,.72,.4)*exp(-abs(r.y-.22)*22.)*.38;
 gl_FragColor=vec4(c,1.);
 }`)
 ball(axis,0,0,0,.459,sunMetal)
 bloom(axis,0,0,0,2.91,2.91,0xff9f34,.84)
 const hoops=[]
 for(let i=0;i<6;i++){
  const a=group(axis),r=.65+.157*i
  hoops.push(a)
  ring(a,r,0,i===5?.028:.012,i===5?brass:heat)
  if(i===5||i===3){scale(a,r-.02,0,0xffd18a,172);ring(a,r-.12,0,.01,brass)}
  const b=group(a)
  ball(b,r,0,0,[.06,.122,.091,.174,.09,.1][i],i===3?iron:gold)
  if(i===3){const sat=group(b,r);ring(sat,.247,0,.01,heat);sat.rotation.z=-.44}
  else bloom(b,r,0,0,.81,.81,amber,.56)
 }
 const fixed=group(left,0,2.18)
 fixed.rotation.x=1.39;fixed.rotation.y=.41
 ring(fixed,1.505,0,.034,brass);ring(fixed,1.47,0,.014,heat)
 scale(fixed,1.446,0,amber,240)
 // The bell jar has an open bottom, a rounded shoulder and a spun-metal collar.
 const silhouette=[[1.046,.38],[1.072,.403],[1.045,.5],[1.045,3.39]]
 for(let i=1;i<=28;i++){
   const a=i*pi/56
   silhouette.push([1.045*cos(a),3.39+.84*sin(a)])
 }
 const jarMaterial=shader(`
 void main(){
  vec3 n=normalize(vn),e=-normalize(vp),r=reflect(-e,n);
  float fres=1.-abs(dot(n,e));
  float height=loc.y;
  float a=.016+.34*pow(fres,3.)+1.1*pow(fres,12.);
  float band=exp(-22.*abs(r.x+.66))*smoothstep(.05,.9,-r.z);
  float lamps=exp(-9.*abs(r.x-.77))*smoothstep(-.09,.53,-r.z);
  float lower=pow(max(0.,1.-(height-.4)*.67),6.);
  float upper=pow(max(0.,1.-(4.24-height)*.67),4.);
  vec3 c=vec3(.54,.84,1.)*(a+upper*.27+lower*.26+band*.51+lamps*.13);
  c+=vec3(.84,.97,1.)*smoothstep(.85,.98,r.y)*(.09+.28*pow(abs(r.x),.22));
  c+=vec3(.19,.09,.04)*smoothstep(.68,.75,abs(r.x))*(.3+fres);
  gl_FragColor=vec4(c,1.);
 }`,{},luminous)
 item(center,new THREE.LatheGeometry(silhouette.map(([x,y])=>new THREE.Vector2(x,y)),92),jarMaterial)
 for(const y of [.41,.5])ring(center,1.056,y,.031,iron)
 ring(center,1.044,.544,.012,cool)
 ring(center,1.043,3.39,.005,basic(aqua,.39))
 for(let i=0;i<4;i++){
  const p=group(center)
  p.rotation.y=i*pi/2+pi*.25
  rod(p,V(1.055,.4,0),V(1.055,3.36,0),.008,iron)
  rod(p,V(1.055,.4,0),V(1.055,.63,0),.035,brass)
 }
 cyl(center,.172,4.233,.066,brass,.243);cyl(center,.124,4.29,.066,iron)
 ball(center,0,4.376,0,.083,brass)
 bloom(center,0,.53,0,2.9,1,aqua,.39)
 const jelly=group(center,0,2.7)
 const capGeometry=new THREE.SphereGeometry(1,100,36,0,TAU,0,1.68)
 const verts=capGeometry.attributes.position
 for(let i=0;i<verts.count;i++){
  const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i),a=Math.atan2(z,x),r=1-y*y
  const h=.79+r*.026*cos(a*18)
  verts.setXYZ(i,x*h,.69*y+r*r*(.029*cos(18*a)+.016*sin(36*a)),z*h)
 }
 capGeometry.computeVertexNormals()
 const dome=shader(`
 uniform vec3 pigment;
 uniform float time;
 void main(){
  vec3 n=normalize(vn),e=-normalize(vp);
  float fres=1.-abs(dot(n,e)),x=uv0.x,y=uv0.y;
  float l=6.2831853*x;
  float rib=pow(.5+.5*cos(l*18.+.42*sin(10.*y+time)),14.);
  float spine=pow(.5+.5*cos(l*54.+.7*sin(10.*y+time)),10.);
  float wave=pow(max(0.,.5+.5*cos(y*110.+sin(l*18.))),8.);
  float speck=pow(fract(sin(dot(floor(uv0*vec2(490.,230.)),vec2(39.88,78.55)))*45333.4),8.);
  float edge=exp(-26.*y);
  vec3 c=pigment*(.17+.41*rib+.13*spine+.27*wave*exp(-6.*y)+.34*speck+.66*edge+.41*fres+.25*pow(y,4.));
  c+=vec3(.97,.86,.99)*(.62*edge+.72*pow(fres,4.)+speck*.2+rib*.14+.32*pow(y,12.));
  gl_FragColor=vec4(c,gl_FrontFacing?.88:.26);
 }`,{pigment:V(.2,.82,.99),time:0},{...luminous,side:THREE.DoubleSide})
 item(jelly,capGeometry,dome)
 const tendrils=[]
 for(let i=0;i<18;i++){
  const a=TAU*i/18
  for(let j=0;j<85;j++){
   const u=j/85
   const b=a+sin(u*1.63)*.03
   const x=sin(b)*.77*cos(1.55*u),y=.69*sin(u*1.55),z=cos(b)*.77*cos(u*1.55)
   if(j%2===1)tendrils.push(x,y,z)
  }
 }
 const strandsGeo=new THREE.BufferGeometry()
 strandsGeo.setAttribute('position',new THREE.Float32BufferAttribute(tendrils,3))
 add(jelly,new THREE.Points(strandsGeo,new THREE.PointsMaterial({color:0xe6faff,size:.012,...luminous,opacity:.64})))
 const corolla=bloom(jelly,0,.24,0,3.7,3.2,aqua,.47)
 const heart=bloom(jelly,0,.14,.16,1.24,1.19,aqua,.8)
 for(let i=0;i<5;i++){
  const a=i*TAU/5
  const o=ring(jelly,.109,.08,.012,basic(0xd9e3ff,.56))
  o.position.set(.149*cos(a),.055,.149*sin(a))
  o.rotation.x=1.23
  o.rotation.y=a
  o.scale.x=.89;o.scale.y=1.47
 }
 // Every strand is an independent deforming filament, some twine in wide folded ribbons.
 const hairPos=[],colorAttr=[]
 for(let i=0;i<105;i++){
  const a=i*2.39996,r=i<34?.085+.24*random():.31+.44*random()
  const len=i===0?1.77:(i<34?1.25:.56)+.56*random()+(i<34?0:.4*random())
  const f=random()*.63+.28
  for(let j=0;j<75;j++){
   for(const u of [j/75,(j+1)/75]){
    hairPos.push(a,r,u)
    colorAttr.push(len,f,i)
   }
  }
 }
 const stemsGeo=new THREE.BufferGeometry()
 stemsGeo.setAttribute('position',new THREE.Float32BufferAttribute(hairPos,3))
 stemsGeo.setAttribute('info',new THREE.Float32BufferAttribute(colorAttr,3))
 const stems=new THREE.ShaderMaterial({uniforms:dome.uniforms,...luminous,vertexShader:`
   uniform float time;
   attribute vec3 info;
   varying float strength;varying float depthF;
   void main(){
   float a=position.x,r=position.y,u=position.z,t=time;
   float len=info.x,b=info.z,offset=-u*6.+a+t;
   float roll=a+.37*sin(t*.81-u*8.+a*.36)*u+.1*sin(a+u*14.);
   float expand=r*(1.-.52*u)+.046*sin(offset+u*12.)+.017*cos(13.*u-a+t);
   float fringe=1.-smoothstep(.25,.4,r);
   expand+=fringe*.049*sin(31.*u+t*1.7+a);
   float x=cos(roll)*expand+(.235*sin(t*.74-u*6.7)+.15*cos(a+t*.62-u*6.))*u;
   float z=sin(roll)*expand+.23*u*cos(t*.5-u*6.5);
   float y=-len*u+.14-r*.27+.044*fringe*sin(u*29.+a);
   strength=(.27+.78*info.y)*pow(max(0.,1.-u),.62)*(.76+.24*sin(offset+u*51.));
   strength+=.74*pow(u,300.)+.16*pow((1.+sin(t*3.+u*34.+a))*.5,15.);
   depthF=fringe;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
   }`,fragmentShader:`
    uniform vec3 pigment;
    varying float strength;varying float depthF;
    void main(){
      gl_FragColor=vec4((pigment*.66+vec3(.09,.12,.13)+depthF*vec3(.12,-.054,.11))*strength,1.);
    }`})
 const tentacles=add(jelly,new THREE.LineSegments(stemsGeo,stems))
 tentacles.frustumCulled=false
 const bubbles=[]
 for(let i=0;i<324;i++){
  const a=random()*TAU,r=Math.sqrt(random())*.995
  bubbles.push(cos(a)*r,.54+random()*2.98,sin(a)*r)
 }
 const water=new THREE.BufferGeometry()
 water.setAttribute('position',new THREE.Float32BufferAttribute(bubbles,3))
 const plankton=add(center,new THREE.Points(water,new THREE.PointsMaterial({color:aqua,size:.014,...luminous,opacity:.65})))
 // Suspended harmonograph and tilted plotting plane.
 const arcGeo=new THREE.TorusGeometry(1.328,.048,9,88,pi)
 for(const z of [-.55,-.42]){
  item(right,arcGeo,z===-.55?iron:brass,0,2.344,z)
  for(const sign of [-1,1]){
   const x=1.328*sign
   rod(right,V(x,.25,z),V(x,2.344,z),.044,z===-.55?iron:brass)
   rod(right,V(x,.072,z),V(x,.42,z),.11,brass)
   ball(right,x,2.344,z,.072,gold)
  }
 }
 const ticks=[]
 for(let i=0;i<116;i++){
  const a=pi*i/115,r=i%5?1.264:1.196
  ticks.push(V(r*cos(a),2.344+r*sin(a),-.412),V(1.31*cos(a),2.344+1.31*sin(a),-.412))
 }
 lines(right,ticks,amber,.87)
 rod(right,V(0,3.67,-.67),V(0,3.67,.4),.098,brass)
 ball(right,0,3.67,.403,.089,iron)
 ball(right,0,3.67,.467,.037,gold)
 cyl(right,.56,.408,.068,brass,.74)
 cyl(right,.266,.565,.22,dark)
 for(const sign of [-1,1]){
  rod(right,V(sign*1.24,.16,0),V(sign*1.324,.16,-.464),.075,iron)
  rod(right,V(sign*.83,.331,-.35),V(sign*.69,1.043,-.66),.039,brass)
 }
 rod(right,V(0,3.67,-.12),V(0,3.42,-.12),.071,iron)
 ball(right,0,3.46,-.12,.104,gold)
 for(const sign of [-1,1])rod(right,V(0,3.67,.28),V(.84*sign,3.386,-.47),.014,brass)
 const dial=group(right,0,.91)
 dial.rotation.x=.465
 cyl(dial,1.273,0,.132,iron)
 cyl(dial,1.26,.066,.047,basic(0x241610))
 ring(dial,1.265,.087,.026,brass)
 ring(dial,1.163,.096,.007,heat)
 scale(dial,1.243,.094,amber,150,.067)
 for(let j=1;j<7;j++)ring(dial,1.134*j/6,.097,.005,basic(0xce8951,.24))
 const pen=group(right),wire=cyl(right,.012,0,1,heat)
 ball(pen,0,.44,0,.227,brass)
 cyl(pen,.192,.24,.225,brass,.028)
 ring(pen,.22,.389,.011,heat);ring(pen,.169,.595,.011,iron)
 cyl(pen,.036,.105,.184,heat)
 bloom(pen,0,.019,0,1.47,1.14,amber,.76)
 bloom(pen,0,.019,0,.414,.25,0xffc325,.99)
 const traceGeo=new THREE.BufferGeometry(),trail=new THREE.BufferAttribute(new Float32Array(1001*3),3)
 traceGeo.setAttribute('position',trail)
 const stroke=new THREE.BufferAttribute(new Float32Array(1001*3),3)
 for(let i=0;i<=1000;i++){
  const strength=.146+.83*(i/1000)**1.5
  stroke.setXYZ(i,strength,strength*.89,strength*.74)
 }
 traceGeo.setAttribute('color',stroke)
 const plot=add(dial,new THREE.Line(traceGeo,new THREE.LineBasicMaterial({color:0xffbe6c,vertexColors:true,opacity:.96,...luminous})))
 plot.frustumCulled=false
 const top=V(0,3.46,-.12),contact=V(),anchor=V(),direction=V(),up=V(0,1,0)
 function trace(t,ratio){
  const count=1000
  const cycles=Number.isInteger(ratio)?1:3
  for(let i=0;i<=count;i++){
   const u=i/count,k=t+(u-1)*TAU*cycles
   const a=k*3,b=k*ratio+pi*.33,s=.743
   trail.setXYZ(i,cos(a)*s,.101,sin(b)*s)
  }
  trail.needsUpdate=true
  contact.fromBufferAttribute(trail,count).applyMatrix4(dial.matrix)
  direction.subVectors(top,contact)
  pen.position.copy(contact)
  pen.quaternion.setFromUnitVectors(up,direction.normalize())
  wire.scale.y=top.distanceTo(contact)-.54
  wire.position.copy(top).addScaledVector(direction,-wire.scale.y*.5)
  wire.quaternion.copy(pen.quaternion)
 }
 dial.updateMatrix()
 const values=[.5,.5,.5], swatch=new THREE.Color()
 let active=1,paused=reduced,t=1.5,holder=0,width=0,height=0,angle=0,yaw=0,drag,dirty=true,disposed=false
 function fit(){
  width=Math.max(host.clientWidth,1);height=Math.max(host.clientHeight,1)
  const ratio=width/height
  camera.aspect=ratio
  camera.fov=Math.atan(Math.max(5.92,11.13/ratio)/34)*360/pi
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,1800/width))
  renderer.setSize(width,height,false)
  dirty=true
 }
 function draw(){
  const a=yaw+.042*sin(t*.22),down=.326
  camera.position.set(17*sin(a)*cos(down),1.99+17*sin(down),17*cos(a)*cos(down))
  camera.lookAt(0,1.99,.08)
  camera.updateMatrixWorld()
  for(let i=0;i<3;i++){
   lights[i].material.opacity=i===active?.84:.16
   ambient[i].material.opacity=i===active?.42:.16
   activeRing[i].material.opacity=i===active?.97:.37
   anchor.set(stations[i].position.x,-.176,1.49).project(camera)
   onPoint(i,(anchor.x+1)*width/2,Math.min(.91,(1-anchor.y)/2)*height)
  }
  air.position.y=Math.sin(t*.34)*.06
  air.rotation.y=sin(t*.058)*.096
  axis.rotation.z=.075+values[0]*1.31
  hoops.forEach((g,i)=>{
   g.rotation.x=sin(i*2.4-1.1)*.83
   g.rotation.z=cos(i*1.39+.31)*.43
   g.rotation.y=t*.094+i*1.53
   g.children[g.children.length-1].rotation.y=-t*(.34+.036*(6-i))+(i+1)*1.67
  })
  const s=values[1]
  swatch.setHSL(.395+.335*s,.86,.624,THREE.SRGBColorSpace)
  const pulse=.55+.45*cos(t*1.59)
  const span=.684+.387*s+.124*pulse
  jelly.scale.set(span,.852+.22*s+.079*(1-pulse),span)
  jelly.position.y=2.721+sin(t*1.59+.88)*.106
  jelly.rotation.z=-.148+.073*cos(t*.91)
  jelly.rotation.y=t*.14
  corolla.material.color.copy(swatch)
  corolla.material.opacity=.39+.18*pulse
  heart.material.color.copy(swatch);heart.material.opacity=.32+.22*pulse
  dome.uniforms.time.value=t
  dome.uniforms.pigment.value.set(swatch.r,swatch.g,swatch.b).addScalar(.058)
  plankton.rotation.y=-t*.063
  trace(t*.61,Number((1.7+values[2]*4.9).toFixed(2)))
  renderer.render(scene,camera)
  dirty=false
 }
 let prev=0
 function frame(now){
  holder=0
  if(disposed||document.hidden)return
  if(!paused){
   const elapsed=Math.min(.09,(now-prev)*.001)
   t+=elapsed;prev=now
  }
  if(Math.abs(yaw-angle)>.0003)yaw+=.15*(angle-yaw)
  if(dirty||!paused||Math.abs(yaw-angle)>.0003)draw()
  if(!paused||Math.abs(yaw-angle)>.0003)ensure()
 }
 function ensure(){if(!holder&&!disposed)holder=requestAnimationFrame(frame)}
 function update(){dirty=true;ensure()}
 const obs=new ResizeObserver(()=>{fit();update()})
 obs.observe(host)
 function wake(){if(!document.hidden)ensure()}
 document.addEventListener('visibilitychange',wake)
 const bounded=(v,l,h)=>Math.max(l,Math.min(h,v))
 canvas.onpointerdown=e=>{
  if(drag||e.button!==0)return
  canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,moved:false}
 }
 canvas.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5&&!drag.moved)return
  drag.moved=true
  angle=bounded(drag.angle-(e.clientX-drag.x)/width*2.65,-.4,.4)
  if(paused)yaw=angle
  update()
 }
 canvas.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return
  if(!drag.moved){
   const x=e.clientX-canvas.getBoundingClientRect().left
   let nearest=0,min=Infinity
   for(let i=0;i<3;i++){
    const px=anchor.set(stations[i].position.x,2,0).project(camera).x
    const dx=Math.abs(x-(px+1)*width/2)
    if(dx<min){nearest=i;min=dx}
   }
   onSelect(nearest)
  }
  drag=null;canvas.style.cursor='grab'
 }
 canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;canvas.style.cursor='grab'}
 fit();draw();ensure()
 return {
  select(i){active=i;update()},
  change(i,v){values[i]=bounded(+v,0,1);update()},
  pause(state){paused=state;update()},
  destroy(){
   disposed=true;obs.disconnect();cancelAnimationFrame(holder)
   document.removeEventListener('visibilitychange',wake)
   const trash=new Set([map])
   scene.traverse(o=>{if(o.material)trash.add(o.material);if(o.geometry&&!o.isSprite)trash.add(o.geometry)})
   for(const item of trash)item.dispose()
   renderer.dispose(); renderer.forceContextLoss();canvas.remove()
  }
 }
}
