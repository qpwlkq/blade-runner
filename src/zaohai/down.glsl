uniform sampler2D src;
uniform int first;
void main(){
  vec2 a=.79/vec2(textureSize(src,0));
  vec3 c=texture(src,uv+a).rgb+texture(src,uv-a).rgb+
    texture(src,uv+vec2(a.x,-a.y)).rgb+texture(src,uv+vec2(-a.x,a.y)).rgb;
  c*=.25;
  if(first==1){
    float brightness=max(c.r,max(c.g,c.b));
    c*=smoothstep(.172,.49,brightness);
  }
  frag=vec4(c,1.);
}
