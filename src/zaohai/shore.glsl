// Eye-level panorama, in a local frame looking towards the surveyed gap in the hills.
uniform sampler2D sky;
uniform sampler2D clouds;
uniform sampler2D dome;
uniform sampler2D field;
uniform sampler2D horizon;
uniform vec2 res;
uniform vec2 gaze;
uniform vec3 solar;
uniform float water;
uniform float wind;
uniform float bearing;
uniform float t;
uniform float squall;
uniform float seaFov;
uniform vec3 ripple;
uniform float starfall;
uniform float still;
uniform float altitude;
uniform float towns;
uniform vec3 wish;

float night,day,sunset;
vec3 sunColor;
float pixelSize;
float horizonAngle(vec3 d){return atan(d.x,d.z+.000001);}
float starsAt(vec2 p,float scale,float prob){
  vec2 a=p*scale;
  vec2 f=fract(a)-.5;
  vec2 c=floor(a);
  float rand=h21(c);
  if(rand<prob)return 0.;
  f+=vec2(h21(c+.31),h21(c+9.1))*.71-.355;
  float size=length(f)*6460./scale;
  return pow((rand-prob)/(1.-prob),3.32)*(.97*exp(-sq(size)*1.73)+.132*exp(-sq(size)*.143))*(.76+.24*sin(t*1.4+rand*772.));
}
vec3 stellar(vec3 d,vec2 coord){
  vec2 skyUV=fract(coord*vec2(1.5,-2.5)+vec2(.57,.716));
  float fade=inv(.425,.499,max(abs(skyUV.x-.5),abs(skyUV.y-.5)));
  vec3 tex=textureLod(sky,skyUV,.4).rgb*fade;
  vec2 st=coord*.5;
  float stars=starsAt(st,248.,.604)+starsAt(st+vec2(5.,2.3),492.,.761)*.93;
  stars+=starsAt(st-vec2(3.,2.1),994.,.713)*.72;
  float weight=smoothstep(.0,.275,d.y)*night;
  return (tex*1.26+vec3(.91,.958,1.)*stars)*weight;
}
vec3 shootingStar(vec3 d){
  float epoch=t+starfall;
  float i=floor(epoch/11.6);
  float trail=mod(epoch,11.6);
  vec2 v=vec2(horizonAngle(d),asin(clamp(d.y,0.,1.)));
  vec2 dir=normalize(vec2(.75,-.33));
  vec2 start=vec2(-.84+h21(vec2(i,.3))*1.53,.49+.11*h21(vec2(i,.89)));
  if(wish.z>=0.&&wish.z<1.36){start=wish.xy;trail=wish.z;}
  vec2 b=v-(start+dir*trail*.73);
  b.x=mod(b.x+PI,TAU)-PI;
  float len=-dot(b,dir);
  float width=abs(dot(b,vec2(dir.y,-dir.x)));
  float env=smoothstep(.00,.15,trail)*inv(.62,1.26,trail);
  float flare=exp(-length(b)*528.)*1.26;
  float tail=(exp(-width*1373.)+.099*exp(-width*300.))*inv(.0,.37,len)*smoothstep(-.004,.007,len);
  return vec3(.713,.857,1.)*env*(tail+flare);
}
vec3 aurora(vec3 d,float y){
  vec2 dir=normalize(d.xz+vec2(.000001));
  vec3 v=vec3(dir*2.1,t*.042);
  vec3 z=fb(v+seed);
  float w=.278+.102*sin(dir.x*6.72+dir.y*3.163+t*.073)+.146*z.r;
  float c=y-w;
  float thin=exp(-abs(c)*42.)*.21+smoothstep(-.024,.069,c)*exp(-abs(c)*6.6);
  float veil=smoothstep(-.055,.097,c)*exp(-abs(c)*4.33);
  float p=vnoise(vec3(dir*86.+z.xy*1.22,t*.142)).r;
  float a=.33+.42*z.g+.18*p+.24*cos(dir.y*52.+dir.x*16.+t*.17);
  vec3 color=mix(vec3(.063,.82,.643),vec3(.171,.34,.722),smoothstep(.097,.33,c));
  return color*(thin*max(.064,a)+veil*.164)*.88;
}
vec3 skyRing(vec3 d,vec3 base,float blur){
  vec3 n=normalize(vec3(-.672,.369,-.635));
  float den=dot(d,n);
  if(den>-.029)return base;
  vec3 point=vec3(0.,1.,0.)-d*n.y/den;
  float r=length(point);
  if(r<1.21||r>2.25)return base;
  float ring=smoothstep(1.28,1.51,r)*inv(1.76,2.12,r);
  float slit=inv(.019,.029,abs(r-1.71));
  float stroke=.27*exp(-sq((r-1.414)/.008))+.23*exp(-sq((r-1.905)/.008))+.31*exp(-sq((r-1.59)/.017));
  float luminous=.12*exp(-sq((r-2.073)/.004));
  float lines=.56+.18*sin(r*78.)+.1*cos(r*172.)+.114*sin(r*291.);
  lines+=blur>0.?.0:.14*sin(r*493.)+.08*cos(r*675.);
  float dust=raw(point*186.).x;
  float k=ring*(.18+lines*.78)*(1.-.91*slit)+stroke+luminous;
  float shade=smoothstep(.92,1.16,length(point-solar*min(0.,dot(point,solar))));
  vec3 hue=mix(vec3(.51,.71,1.),vec3(1.,.762,.522),sunset);
  hue=mix(hue,vec3(.98,.98,1.),day);
  float visibility=smoothstep(-.05,.31,d.y)*mix(.52,.23,day);
  vec3 c=hue*k*visibility*(.81+.34*dust)*(.37+.63*shade);
  return base*(1.-k*visibility*.4)+c;
}
vec3 highSky(vec3 d,float sunDot,float reflected){
  float y=max(0.,d.y),h=pow(y,.53);
  float facing=pow(sat(sunDot*.5+.5),4.);
  float yFall=exp(-y*3.26);
  float amber=exp(-y*7.8);
  vec3 clearSky=mix(vec3(.015,.206,.511),vec3(.662,.811,.854),yFall);
  vec3 warmSky=mix(vec3(.021,.106,.265),vec3(.947,.485,.286),exp(-y*4.27));
  warmSky=mix(warmSky,vec3(1.026,.82,.468),amber*(.24+.39*facing));
  warmSky+=vec3(.039,.091,.127)*yFall;
  vec3 darkSky=mix(vec3(.003,.009,.036),vec3(.16,.297,.426),exp(-y*4.46));
  darkSky+=vec3(.048,.124,.174)*facing*exp(-y*7.);
  vec3 skyColor=mix(mix(warmSky,clearSky,day),darkSky,night);
  skyColor+=sunColor*.063*pow(max(0.,sunDot),7.)*(1.-night);
  vec2 coords=vec2(horizonAngle(d)/PI,asin(clamp(y,.0,1.))/PI);
  if(night>.005){
    skyColor+=stellar(d,coords);
    skyColor+=night*aurora(d,y);
    if(still<.5)skyColor+=shootingStar(d)*night;
  }
  if(night<.99&&wish.z>=0.&&wish.z<1.36)skyColor+=shootingStar(d)*(1.-night);
  skyColor=skyRing(d,skyColor,reflected);
  vec3 ms=normalize(vec3(.59,.376,1.));
  vec3 rel=d-ms;
  float md=length(rel);
  float phase=1.-day*.72;
  vec3 mcolor=mix(vec3(1.,.88,.732),vec3(.86,.947,1.),night);
  skyColor+=mcolor*exp(-md*15.)*.21*night;
  if(md<.050){
    vec3 mountain=rel/.048;
    vec3 n=mountain-ms*sqrt(max(0.,1.-dot(mountain,mountain)));
    vec3 l=normalize(vec3(-.96,.6,-.23-.66*night));
    vec3 crater=fb(n*3.7+vec3(1.47,5.28,9.5));
    float light=pow(sat(dot(n,l)+crater.x*.035),.59);
    float rock=.86+.32*crater.g+.12*vnoise(n*49.).x;
    vec3 moonCol=skyColor*(1.-.76*night)+light*rock*mcolor*(.37+.68*night);
    skyColor=mix(skyColor,moonCol,inv(.046,.049,md)*phase);
  }
  return skyColor;
}
vec3 cloudSky(vec3 rd,float ref,out float cover){
  float sd=dot(rd,solar),up=max(.0,rd.y);
  vec3 c=highSky(rd,sd,ref);
  vec2 st=vec2(horizonAngle(rd)/TAU,asin(clamp(up,0.,1.))/(PI*.5));
  vec3 motion=vec3(0.,0.,t*.018);
  vec2 drift=vnoise(rd*8.+motion).rg*vec2(.00092,.0021);
  vec4 atmo=textureLod(dome,st+drift+vec2(t*.000435,.0),ref*1.53);
  float detail=textureLod(clouds,.5+vec2(st.x*3.,st.y*.78)+vec2(.00081*t,.128),.52+ref).a-.5;
  float vapor=sat(atmo.r+.25*detail),beam=sat(atmo.g+.23*detail),alt=sat(atmo.b+.31*detail);
  float facing=pow(sat(.5+.5*sd),6.);
  float contra=pow(sat(sd),24.);
  float wisp=textureLod(dome,st+vec2(.059+t*.001,.024),ref+.6).a;
  vec3 mist=mix(vec3(1.,.552,.395),vec3(.816,.886,.939),day);
  mist=mix(mist,vec3(.043,.086,.18),night);
  c=mix(c,mist,(.23*wisp+.061*atmo.a)*wind*smoothstep(.02,.34,up));
  vec3 lower=mix(vec3(.162,.147,.213),vec3(.294,.435,.617),day);
  vec3 upper=mix(vec3(.884,.46,.312),vec3(.879,.936,.998),day);
  vec3 shade=mix(lower,upper,clamp(alt+beam*.8,.0,1.));
  shade+=sunset*vec3(.62,.287,.119)*(.77*facing+.27)*(.09+beam+.15*contra);
  shade+=day*vec3(.61,.55,.494)*beam;
  shade=mix(shade,vec3(.029,.053,.117)*(.73+alt*.71+beam*1.4),night);
  shade=mix(shade,vec3(.092,.145,.246)*(.59+alt+beam*2.)*(1.-.64*night),squall);
  shade+=squall*vec3(.068,.091,.115)*(1.-up);
  float amount=wind*vapor*smoothstep(.0,.17,up)*(.89-.64*night)+squall*(.14+.5*vapor+.19*atmo.a);
  cover=sat(amount);
  c=mix(c,shade,cover);
  c*=1.-.36*squall;
  float ang=length(rd-solar);
  float disk=inv(.024,.026,ang);
  float flare=exp(-ang*9.1)*.32+exp(-ang*26.)*.492+.109*exp(-ang*3.9);
  c+=sunColor*(flare+disk*1.52)*(1.-cover*.82)*inv(.04,.93,squall)*smoothstep(-.11,.008,solar.y);
  return c;
}
vec3 hills(vec3 rd,vec3 bg,float ref){
  if(rd.y<-.0001||rd.y>.84)return bg;
  float elev=asin(clamp(rd.y,0.,1.));
  vec2 at=vec2((horizonAngle(rd)+bearing)/TAU,elev);
  vec4 rangeInfo=textureLod(horizon,at,ref);
  float keep=rangeInfo.a;
  if(keep<=.02)return bg;
  rangeInfo.xyz/=max(.079,rangeInfo.a);
  float d=.004+.89*sq(rangeInfo.r);
  vec2 nor=rot(bearing)*(rangeInfo.gb*2.-1.);
  vec3 normal=normalize(vec3(nor.x,sqrt(max(.002,1.-dot(nor,nor))),nor.y));
  vec4 map=textureLod(field,vec2(at.x,rangeInfo.r),ref);
  vec3 q=vec3(rd.x,d,rd.z);
  vec4 micro=raw(vec3(q.xz,elev)*353.+77.*d);
  vec3 n2=normalize(normal+.43*(micro.gba-.5));
  float lit=sat(dot(n2,solar));
  float moisture=map.g+.22*(micro.b-.5);
  vec3 plant=mix(vec3(.425,.342,.224),vec3(.071,.235,.188),smoothstep(.04,.63,moisture));
  vec3 rock=vec3(.35,.31,.27)*(.62+.46*micro.r);
  vec3 island=mix(rock,plant,smoothstep(.18,.78,n2.y));
  float snow=smoothstep(.195,.255,map.r-water+.07*(micro.b-.5));
  island=mix(island,vec3(.825,.892,.925),snow);
  island*=mix(.69,1.1,micro.r);
  vec3 ambient=mix(vec3(.094,.096,.16),vec3(.136,.224,.31),day)*(.57+.6*n2.y);
  vec3 ground=island*(vec3(.17,.22,.254)+sunColor*lit)+ambient*.46;
  ground=mix(ground,vec3(.013,.035,.054)+island*.049,night);
  float veil=1.-exp(-d*(2.78+2.3*sunset+4.*squall));
  float alignment=pow(sat(dot(rd,solar)),6.);
  vec3 fog=mix(vec3(.685,.746,.814),vec3(.913,.564,.393),sunset);
  fog=mix(fog,vec3(.119,.227,.323),night);
  fog=mix(fog,vec3(.241,.33,.405),squall);
  ground=mix(ground,fog,veil*.83);
  ground+=alignment*sunset*vec3(.214,.097,.06)*sat(.095+veil*1.33);
  float shore=inv(.016,.079,elev);
  float townNoise=raw(vec3(at.x*661.,at.y*42.,3.)).x;
  float lightPattern=smoothstep(.41,.78,map.b+townNoise*.42+micro.g*.19)*inv(.026,.061,elev);
  float street=h21(floor(at*vec2(7614.,1061.)));
  float lanterns=lightPattern*(.048+1.86*smoothstep(.812,.99,street))*exp(-elev*43.);
  float margin=towns*(night+.146*sunset);
  ground+=vec3(1.,.562,.238)*lanterns*shore*margin*inv(.24,.79,d);
  return mix(bg,ground,keep);
}
vec3 swells(vec2 x,float dist,int octaves){
  // Dispersion in deep water, with horizontal drift compressing the crests.
  float k=.57,a=.171;
  vec2 v=normalize(vec2(.54,-.742));
  float elevation=0.;
  vec2 gradient=vec2(0.);
  float slope=1.;
  for(int i=0;i<15;i++){
    if(i>=octaves)break;
    float resol=inv(.19,2.97,k*dist*pixelSize*max(1.,.43*dist));
    float b=k*dot(x,v)+t*sqrt(9.81*k)*.658+float(i)*4.931;
    float s=sin(b),c=cos(b),g=exp((s-1.)*1.15);
    float wave=g-.431;
    float derivative=1.15*g*c;
    elevation+=wave*a;
    gradient+=derivative*v*(k*a*resol);
    x-=v*(derivative*a*.655);
    v=mat2(-.735,.678,-.678,-.735)*v;
    k*=1.527;
    a*=.623;
  }
  return vec3(elevation,gradient)*(.847+.52*squall);
}
vec3 waterColor(vec3 rd,float eye){
  float v=max(-rd.y,.0004);
  float first=eye/v,dist=first;
  if(v>.014){
    for(int i=0;i<4;i++){
      float h=swells(rd.xz*dist,first,6).x;
      dist=mix(dist,(eye-h)/v,.78);
    }
  }
  vec2 p=rd.xz*dist;
  vec3 waterInfo=swells(p,dist,15);
  vec3 small=raw(vec3(p*11.+t*.2,t*.63)).xyz-.5;
  float fine=inv(4.,30.,dist);
  vec2 slope=waterInfo.yz*(.87+.12*fine)+(.031+.096*squall)*small.xz*fine;
  float bio=0.;
  if(ripple.z>0.){
    vec2 vec=p-ripple.xy;
    float r=length(vec);
    float off=r-(1.-ripple.z)*8.;
    float wave=sin(off*10.3)*exp(-sq(off*.67))*ripple.z;
    slope+=vec/max(.001,r)*wave*.28;
    bio=abs(wave)*1.5;
  }
  vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
  vec3 reflection=reflect(rd,n);
  reflection.y=max(abs(reflection.y),.004+v*.16);
  reflection=normalize(reflection);
  float cover;
  vec3 skyCol=cloudSky(reflection,1.,cover);
  vec3 refl=hills(reflection,skyCol,3.01);
  float fresnel=.048+.952*pow(1.-sat(dot(-rd,n)),4.15);
  vec3 waterColor=mix(vec3(.012,.058,.084),vec3(.013,.219,.297),day);
  waterColor+=vec3(.019,.134,.106)*smoothstep(-.07,.186,waterInfo.x)*smoothstep(.03,.47,v);
  waterColor=mix(waterColor,vec3(.012,.053,.082),night);
  float spec=sat(dot(reflection,solar));
  float flux=pow(spec,760.)+.156*pow(spec,122.);
  vec3 light=flux*sunColor*smoothstep(-.055,.026,solar.y)*(1.-.93*squall);
  vec3 sea=mix(waterColor,refl*vec3(.912,.954,.975),.18+fresnel*.738);
  sea+=light*(.561+fresnel*.372);
  float peak=smoothstep(.015,.205,waterInfo.x)*smoothstep(.128,.334,length(slope));
  float spark=smoothstep(.12,.445,small.x);
  vec3 foam=vec3(.48,.784,.816)*(.35+.65*day);
  sea+=foam*peak*(.53+.31*spark);
  sea+=vec3(.042,.696,.945)*night*(bio*(.35+spark)+.74*peak*spark)*fine;
  sea+=bio*vec3(.084,.313,.354)*fine;
  float mirror=sat(dot(reflection,normalize(vec3(.59,.376,1.))));
  sea+=night*vec3(.472,.725,.952)*(.254*pow(mirror,127.)+.971*pow(mirror,802.));
  vec3 bioSample=raw(vec3(p*.69,t*.128)).rgb;
  float algae=smoothstep(.286,.813,bioSample.y)*smoothstep(.041,.163,waterInfo.x+length(slope)*.26);
  sea+=vec3(.008,.561,.691)*night*algae*(.103+.601*spark)*fine;
  sea*=1.-.13*squall;
  return sea;
}
vec3 rainfall(vec3 d,vec3 color){
  vec2 q=vec2(horizonAngle(d),d.y);
  float rain=0.;
  for(int i=0;i<3;i++){
    float it=float(i);
    vec2 p=q*vec2(131.+it*107.,8.+it*4.);
    p.x+=p.y*.92;
    float noise=h21(vec2(floor(p.x),it));
    p.y+=t*(6.5+5.*noise)+14.*noise;
    vec2 b=fract(p)-.5;
    rain+=exp(-sq(14.*b.x)-sq(b.y*8.))*smoothstep(.47,1.,h21(floor(p)));
  }
  float strike=pow(sat(sin(t*1.28)),19.)*pow(sat(sin(t*22.8)),5.);
  return color+(rain*.215+.187*strike*(1.-still))*vec3(.69,.851,1.)*squall;
}
void main(){
  vec2 q=(uv-.5)*res/res.y;
  float bob=(sin(.906*t)+.63*sin(1.34*t))*(1.-still);
  vec3 rd=normalize(vec3(q*seaFov,1.));
  rd.yz=rot(-gaze.y-bob*.00255)*rd.yz;
  rd.xz=rot(-gaze.x)*rd.xz;
  night=inv(-.215,.002,solar.y);
  day=smoothstep(.061,.47,solar.y);
  sunset=max(.0,1.-night-day);
  pixelSize=seaFov/res.y;
  sunColor=mix(vec3(1.,.485,.215),vec3(1.,.961,.846),day);
  vec3 col;
  if(rd.y>=0.){
    float cloudiness;
    col=cloudSky(rd,0.,cloudiness);
    col=hills(rd,col,0.);
  }else{
    col=waterColor(rd,1.68+altitude+bob*.055);
  }
  col=rainfall(rd,col);
  frag=vec4(.5*max(vec3(0.),col),1.);
}
