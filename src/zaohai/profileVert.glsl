#version 300 es
precision highp float;
precision highp int;
out vec2 polar;
uniform sampler2D field;
uniform float water;
uniform float relief;
void main(){
  vec2 size=vec2(textureSize(field,0));
  polar.x=float(gl_VertexID/2)/size.x;
  polar.y=1.-(float(gl_InstanceID+(gl_VertexID&1))+.5)/size.y;
  float r=.004+.89*polar.y*polar.y;
  float e=textureLod(field,polar,.35).r-water;
  float hill=e*relief-.00057-.052*r*r;
  float height=atan(hill,r);
  gl_Position=vec4(2.*polar.x-1.,height*2.-1.,0.,1.);
}
