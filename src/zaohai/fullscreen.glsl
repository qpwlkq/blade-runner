#version 300 es
precision highp float;
out vec2 uv;
void main(){
  vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=a;
  gl_Position=vec4(a*2.-1.,0.,1.);
}
