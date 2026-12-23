in vec2 polar;
uniform sampler2D field;
uniform float relief;
float hill(vec2 st){return textureLod(field,st,1.).r*relief;}
void main(){
  vec2 dp=vec2(1.)/vec2(textureSize(field,0));
  vec2 st=polar;
  float dx=hill(st+vec2(dp.x,0.))-hill(st-vec2(dp.x,0.));
  float dz=hill(st+vec2(0.,dp.y))-hill(st-vec2(0.,dp.y));
  float r=.004+.89*st.y*st.y;
  float d=st.x*6.28318531;
  vec3 n=normalize(vec3(-dx/(.00025+2.*dp.x*r*6.28318),1.,-dz/(.0001+3.56*dp.y*st.y)));
  vec2 dir=vec2(sin(d),cos(d));
  vec2 grad=dir*n.z+vec2(dir.y,-dir.x)*n.x;
  frag=vec4(st.y,.5+.5*grad,1.);
}
