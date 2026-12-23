// A single bathymetry drives the molten crust, reefs, snow line and cities.
void main(){
  vec3 w = fromMap(uv);
  vec3 key=vec3(seed*.785,seed*.173,seed*.361);
  vec3 d=fb(w*2.05+key);
  vec3 q=w*2.12+key+.74*d;
  q+=.18*fb(q*3.9+vec3(4.,4.8,7.3));
  vec3 m=w*5.1+key+.72*d+vec3(-5.3,1.2,13.7);
  vec4 cont=vec4(0.);
  float ridges=0., prev=1., gain=.61, scale=.64;
  for(int i=0;i<10;i++){
    vec4 a=vnoise(q);
    float r=sq(1.-abs(vnoise(m).x));
    r*=prev;
    prev=sat(r*1.58);
    ridges+=scale*r;
    cont+=gain*a;
    q=twist*q*2.04+vec3(1.3,2.4,3.9);
    m=twist*m*2.07+vec3(2.14,8.5,-4.7);
    gain*=.545;
    scale*=.53;
  }
  float fault=inv(.015,.42,abs(cont.y+.16));
  float hill=smoothstep(-.16,.27,cont.x);
  float height=cont.x*.364 + (ridges-.62)*(.028+fault*.18)*(.25+hill*.75);
  height+=.067*cont.z-.044;
  float relief=0., wgt=.52;
  vec3 u=w*45.3+key+5.*d;
  vec3 cities=vec3(0.);
  for(int i=0;i<6;i++){
    vec4 n=vnoise(u);
    relief+=(1.-abs(n.x))*wgt;
    cities+=n.yzw*wgt;
    u=twist*u*2.1+vec3(6.7,5.,3.2);
    wgt*=.56;
  }
  height+=(relief-.7)*(.026+hill*fault*.056);
  float climate=.48+.59*cont.z+.14*d.x+.28*cities.z;
  float river=exp(-abs(cont.w+.24*cities.z)*87.);
  float settlement=.33+.52*cities.x+.48*cont.w+.33*cities.y+.18*river;
  float vein=abs(cont.y+.24*cities.y+.15*cities.x);
  float fracture=1.-sat(vein*6.);
  frag=vec4(.5+height,climate,settlement,fracture);
}
