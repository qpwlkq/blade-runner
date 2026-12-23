// All coordinates are unit vectors. North is +Y and the camera looks down -Z.
const float PI = 3.14159265358979;
const float TAU = 6.283185307179586;
uniform highp sampler3D noiseField;
uniform float seed;
float sat(float x) { return clamp(x,0.,1.); }
float sq(float x) { return x*x; }
float inv(float a,float b,float x) {return 1.-smoothstep(a,b,x);}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
float h21(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec3 fromMap(vec2 uv){
  vec2 a=(uv-.5)*vec2(TAU,PI);
  float y=cos(a.y);
  return vec3(sin(a.x)*y,sin(a.y),cos(a.x)*y);
}
vec2 toMap(vec3 p){
  return vec2(atan(p.x,p.z+1e-9)/TAU,asin(clamp(p.y,-1.,1.))/PI)+.5;
}
vec4 vnoise(vec3 p) {
  vec3 i=floor(p),f=p-i;
  return textureLod(noiseField,(i+f*f*(3.-2.*f)+.5)/64.,0.)*2.-1.;
}
vec4 raw(vec3 p) { return textureLod(noiseField,(p+.5)/64.,0.); }
const mat3 twist=mat3(.00,.80,.60, -.80,.36,-.48, -.60,-.48,.64);
vec3 fb(vec3 p){
  vec3 v=vec3(0.);
  float w=.64;
  for(int i=0;i<5;i++) {
    v+=w*vnoise(p).xyz;
    p=twist*p*2.07+vec3(2.37,11.15,-8.1);
    w*=.52;
  }
  return v;
}
