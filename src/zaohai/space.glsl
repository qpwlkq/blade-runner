uniform vec2 res;
uniform vec2 center;
uniform float radius;
uniform vec3 angles;
uniform float age;
uniform float t;
uniform vec3 sun;
uniform vec2 drift;
uniform float rings;
uniform float textMix;
uniform mat3 textRot;
uniform float level;
uniform float air;
uniform float pulse;
uniform vec3 strike;
uniform float still;
uniform float lod;
uniform sampler2D sky;
uniform sampler2D terrain;
uniform sampler2D clouds;
uniform sampler2D paint;
uniform sampler2D glyphs;
uniform sampler2D inkClock;
uniform float hand;

vec3 localize(vec3 n){
  n.xy=rot(-angles.z)*n.xy;
  n.yz=rot(angles.y)*n.yz;
  n.xz=rot(angles.x)*n.xz;
  return n;
}
vec3 viewize(vec3 p){
  p.xz=rot(-angles.x)*p.xz;
  p.yz=rot(-angles.y)*p.yz;
  p.xy=rot(angles.z)*p.xy;
  return p;
}
float star(vec2 p, float size, float count, float speed){
  vec2 c=floor(p/size);
  float k=h21(c+13.);
  if(k<count) return 0.;
  vec2 b=fract(p/size)-vec2(.1)-.8*vec2(h21(c),h21(c+148.));
  float x=length(b)*size;
  float bright=sq((k-count)/(1.-count));
  float a=.82+.18*sin(t*speed+k*200.);
  return a*bright*(.92*exp(-sq(x*1.1))+.085*exp(-x*.38));
}
vec3 galaxy(vec2 p){
  vec2 aspect=res/vec2(1.7778,1.);
  vec2 u=(p-.5)*aspect/max(aspect.x,aspect.y);
  u=u*.93+drift;
  vec3 base=texture(sky,vec2(u.x,-u.y)+.5).rgb;
  float s=star((u+drift*.5)*vec2(1650.,928.),31.,.84,1.7);
  s+=.76*star((u+drift)*vec2(1955.,1100.),15.,.93,.84);
  return vec3(.011,.018,.039)+base*vec3(1.0,1.16,1.28)+vec3(.91,.95,1.)*s;
}
float circumference(float r,float lower,float upper,float blur){
  return smoothstep(lower-blur,lower+blur,r)*inv(upper-blur,upper+blur,r);
}
vec3 dustRing(vec3 behind,vec2 q,float d,float visibility,vec3 light){
  float pitch=angles.y;
  float sy=sin(pitch);
  vec2 pn=rot(-angles.z)*q;
  float depth=pn.y*cos(pitch)/(sign(sy)*max(abs(sy),.002)+.00001);
  float r=length(vec3(pn,depth));
  if(r>2.3 || r<1.16 || visibility<=.001 || (d<=1. && depth<0.)) return behind;
  vec3 pos=vec3(q,depth);
  float ndl=dot(pos,light);
  float inShade=smoothstep(.92,1.035,length(pos-light*min(ndl,0.)));
  float inner=inv(1.39,1.68,r)*smoothstep(1.2,1.41,r);
  float outer=circumference(r,1.5,1.85,.061)*inv(1.56,2.11,r);
  float zone=circumference(r,1.91,2.09,.04);
  float x=.46+.29*sin(r*158.)+.18*sin(r*322.)+.07*sin(r*713.);
  float streak=0.;
  float fw=max(1./radius,abs(pn.y)/(r*max(.0001,sy*sy)*radius));
  streak+=circumference(r,1.415,1.429,fw)*.69;
  streak+=circumference(r,1.484,1.488,fw)*.62;
  streak+=circumference(r,1.576,1.587,fw)*.82;
  streak+=circumference(r,1.848,1.852,fw)*.8;
  streak+=circumference(r,1.94,1.943,fw)*.44;
  streak+=circumference(r,2.13,2.134,fw)*.5;
  float band=(.29*inner+.43*outer+.1*zone)*(.41+.8*x);
  band*=1.-.85*circumference(r,1.644,1.68,fw);
  float dots=raw(vec3(r*295.,atan(depth,pn.x)*366.-6.*t,14.)).r;
  float tint=smoothstep(-1.,1.,-q.x);
  vec3 ice=mix(vec3(.33,.56,.8),vec3(1.,.84,.61),.18+tint*.72);
  float sparkle=(.44+1.08*dots+3.6*smoothstep(.82,1.,dots));
  float alpha=visibility*.78*min(1.,abs(sy)*24.)*mix(.82,1.,tint);
  float a=(band*sparkle+streak*.58)*alpha;
  vec3 color=ice*mix(.126,1.,inShade)*(.76+.41*tint);
  return mix(behind,color,min(.85,a))+color*band*alpha*.11;
}
vec3 moon(vec3 skyCol,vec2 q,vec3 L){
  vec2 offset=vec2(.963,.86)+vec2(sin(t*.014)*.043,cos(t*.014)*.028);
  vec2 v=(q-offset)/.076;
  float d=length(v);
  if(d>=1.04) return skyCol;
  vec3 n=vec3(v,sqrt(max(0.,1.-d*d)));
  vec3 a=fb(n*3.46+vec3(5.,8.,3.));
  float shade=max(0.,dot(n,L)+a.x*.36);
  float stone=sat(.53+.48*a.x+.3*a.z+.13*vnoise(n*31.).y);
  vec3 c=(.6+.57*stone)*vec3(.84,.79,.7)*pow(shade,.75);
  c+=vec3(.036,.052,.088)*sat(.36-n.x*.68);
  return mix(skyCol,c,inv(.972,1.012,d));
}
