// Moisture is stretched around pressure lows; ice plumes move at a different rate.
vec3 gyre(vec3 p,vec2 center,float span,float speed) {
  vec3 axis=fromMap(center);
  float d=distance(p,axis);
  float a=speed*exp(-sq(d/span));
  float c=cos(a);
  return p*c+cross(axis,p)*sin(a)+axis*dot(p,axis)*(1.-c);
}
void main(){
  vec3 p=fromMap(uv);
  vec3 key=vec3(21.4,1.2,7.9)+seed*.47;
  vec3 weather=fb(p*8.34+key);
  vec3 cells=fb(p*33.21-key);
  vec3 w=normalize(p+.042*weather+.012*cells);
  w.xz=rot(.145*sin(w.y*5.)+.032*sin(w.y*19.))*w.xz;
  w=gyre(w,vec2(.36,.601),.205,3.89);
  w=gyre(w,vec2(.565,.422),.16,-3.96);
  w=gyre(w,vec2(.483,.724),.232,2.93);
  w=gyre(w,vec2(.832,.63),.27,3.5);
  w=gyre(w,vec2(.13,.32),.21,-4.4);
  vec3 billow=fb(4.*w+key);
  vec3 curl=fb(w*10.+billow*.92-key);
  vec3 q=w*6.4+key+.73*billow+.42*curl+.13*cells;
  vec3 v=p*23.+weather*1.13+key;
  vec4 sum=vec4(0.);
  float amp=.493;
  float mist=0.;
  vec3 fill=vec3(0.);
  for(int i=0;i<9;i++){
    vec4 n=vnoise(q);
    sum+=amp*n;
    vec4 droplets=vnoise(v);
    mist+=amp*abs(droplets.r);
    fill+=amp*droplets.gba;
    q=twist*q*2.08+vec3(11.17,-8.5,2.7);
    v=twist*v*2.13+vec3(2.,-7.,6.);
    amp*=.611;
  }
  float water=sum.r+.37*billow.b+.21*curl.r;
  float cloudiness=water+.51*fill.x+.33*(.36-mist)+.23*fill.g;
  float cumulus=smoothstep(.073,.664,cloudiness);
  float band=abs(sum.g+.13*curl.x);
  float wisps=inv(.0,.225,band)*smoothstep(-.135,.59,sum.b+.4*curl.y+.13*fill.z);
  float high=smoothstep(.005,.93,sum.a+.34*billow.r+.36*fill.y);
  frag=vec4(cumulus,wisps,high,.5+sum.b*.53+fill.x*.32);
}
