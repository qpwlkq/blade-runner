// 3-D cloud volume integrated from the ocean through a curved atmospheric shell.
// R stores optical thickness, G direct light, B altitude, A the thin upper layer.
float fieldAt(vec3 p,float y,float it){
  vec3 v=p*vec3(.791,1.58,.791)+vec3(6.52,11.1,14.7)+vec3(.357,.09,.76)*seed;
  vec4 low=vnoise(v*.67);
  vec3 u=v*2.23+low.xyz*.53;
  float bias=vnoise(vec3(p.x*.166,1.37,p.z*.166)+seed*.127).r;
  float cover=.39+.43*low.r+.26*bias;
  float body=.54*(1.-abs(vnoise(u).b));
  float detail=.33*(1.-abs(vnoise(twist*u*2.17).a));
  if(it>0.){
    vec3 h=u*4.34+vec3(4.,3.,5.);
    detail+=.18*(1.-abs(vnoise(h).y))+.11*vnoise(twist*h*2.13).z+.074*vnoise(h*5.7).x+.042*vnoise(h*10.41).z;
  }else detail+=.122;
  float shape=cover+.63*body+.58*detail;
  shape-=(.783+.449*sq(y)+.104*inv(.0,.125,y));
  return sat(shape*3.3)*smoothstep(.0,.109,y)*inv(.83,1.,y);
}
float altitude(vec3 p){
  return (p.y+.006*dot(p,p)-1.44)/1.54;
}
float crossHeight(float y,float h){
  return (sqrt(y*y+.024*h)-y)/.012;
}
void main(){
  float theta=uv.x*TAU,alt=uv.y*1.57079633;
  vec3 rd=vec3(sin(theta)*cos(alt),sin(alt),cos(theta)*cos(alt));
  vec3 key=normalize(vec3(.0,.313,1.));
  float start=crossHeight(rd.y,1.44);
  float finish=crossHeight(rd.y,2.98);
  float seg=(finish-start)/42.;
  float noise=h21(gl_FragCoord.xy);
  float tr=1.,sum=0.,light=0.,mean=0.;
  vec3 p=rd*(start+seg*noise);
  for(int i=0;i<42;i++){
    float y=altitude(p);
    float den=fieldAt(p,y,1.);
    if(den>.004){
      float alpha=tr*(1.-exp(-den*seg*4.32));
      float shade=0.;
      float f=.072;
      for(int j=0;j<4;j++){
        vec3 m=p+key*f;
        shade+=fieldAt(m,altitude(m),0.)*f*1.68;
        f*=2.39;
      }
      float sun=exp(-shade*2.77);
      mean+=y*alpha;light+=alpha*sun;
      sum+=alpha;tr-=alpha;
      if(tr<.006)break;
    }
    p+=rd*seg;
  }
  vec3 q=rd*crossHeight(rd.y,4.7);
  vec3 f1=fb(q*vec3(.68,.21,.52)+seed*.315);
  float streak=smoothstep(.033,.58,f1.y-.12*abs(f1.z));
  float h=1./max(.001,sum);
  frag=vec4(sum,light*h,mean*h,streak);
}
