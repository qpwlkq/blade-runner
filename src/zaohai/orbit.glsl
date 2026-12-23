vec3 sunlight(vec2 q,vec2 dir,float lit){
  vec2 pos=q-dir*1.003;
  float r=length(pos);
  float haze=exp(-r*4.6)*.46+exp(-r*1.45)*.051;
  float ray=exp(-abs(pos.y)*84.)*.12*exp(-abs(pos.x)*3.);
  ray+=.27*exp(-abs(pos.y)*552.)*exp(-abs(pos.x)*5.);
  float burst=exp(-r*28.)*.89+exp(-r*153.)*1.08;
  vec3 warm=mix(vec3(1.,.457,.139),vec3(1.,.657,.318),smoothstep(.15,.42,age));
  return (haze*warm+ray*vec3(1.,.781,.593)+burst*vec3(1.,.894,.751))*lit;
}
void main(){
  vec2 q=(uv-center)*res/radius;
  float d=length(q);
  float sd=d-1.;
  vec3 L=normalize(sun);
  vec2 dir=normalize(L.xy+vec2(.0002));
  vec3 col=vec3(0.);
  float edge=1.1/radius;
  float day=sat(.54+.69*dot(q/max(.02,d),L.xy)+.12*L.z);
  float a=smoothstep(.115,.36,age);
  if(d>1.-edge){
    col=galaxy(uv);
    col=moon(col,q,L);
    float ray=max(0.,sd);
    vec3 atm=mix(vec3(1.,.173,.024),vec3(.112,.474,1.),a);
    float thick=.91*exp(-ray*96.)+.27*exp(-ray*31.)+.092*exp(-ray*9.04)+.054*exp(-ray*3.92);
    col+=atm*thick*(.049+day*.86);
    col+=vec3(.41,.57,.77)*exp(-ray*235.)*day;
    col+=vec3(.124,.29,.52)*.065*exp(-ray*3.53);
  }
  if(d<1.+edge){
    float z=sqrt(max(.00001,1.-d*d));
    vec3 n=normalize(vec3(q,z));
    vec3 p=localize(n);
    vec3 surf=landscape(n,p,L,z,q);
    col=mix(col,surf,inv(1.-edge,1.+edge,d));
  }
  col=dustRing(col,q,d,rings,L);
  col+=sunlight(q,dir,(.17+.84*inv(.12,.78,abs(L.z)))*smoothstep(-.205,.04,sd));
  frag=vec4(max(col,vec3(0.))*.5,1.);
}
