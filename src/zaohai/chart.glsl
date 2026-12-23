// Sample the very same world in a tangent chart and then on radial transects.
uniform mat3 basis;
uniform int kind;
uniform float span;
void main(){
  vec3 p;
  float d=0.;
  if(kind==0){
    p=basis*normalize(vec3((uv-.5)*span,1.));
  }else{
    float theta=uv.x*TAU;
    d=.004+uv.y*uv.y*.89;
    p=basis*vec3(sin(theta)*sin(d),cos(theta)*sin(d),cos(d));
  }
  Sample geo=geography(p,toMap(p),kind==0?.95:.57);
  float h=geo.h;
  if(kind==1){
    vec4 micro=vnoise(p*1081.);
    float moss=fb(p*267.).y;
    h+=.0096*moss+.0021*micro.x;
  }
  float density=geo.population*(1.-.73*geo.region)+geo.glyph*.885+geo.stamp;
  frag=vec4(h,geo.moisture,density,geo.stamp);
}
