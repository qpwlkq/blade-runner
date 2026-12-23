uniform sampler2D src;
uniform sampler2D b0;
uniform sampler2D b1;
uniform sampler2D b2;
uniform sampler2D b3;
uniform sampler2D b4;
uniform float fade;
uniform float tint;
uniform float transition;
uniform float flightTime;
uniform float nightFlight;
uniform sampler2D mist;
vec3 blur(sampler2D tex,vec2 q){
  vec2 a=vec2(.61)/vec2(textureSize(tex,0));
  return .25*(texture(tex,q-a).rgb+texture(tex,q+a).rgb+texture(tex,q+vec2(a.x,-a.y)).rgb+texture(tex,q+vec2(-a.x,a.y)).rgb);
}
void main(){
  vec3 base=texture(src,uv).rgb*2.;
  vec3 bloom=(blur(b0,uv)*.21+blur(b1,uv)*.18+blur(b2,uv)*.138+blur(b3,uv)*.123+blur(b4,uv)*.122)*.965;
  vec3 c=base+bloom;
  c*=1.-.31*dot(uv-.5,uv-.5);
  c=pow(max(c,vec3(0.)),vec3(1.0,1.0,.985));
  vec3 w=max(vec3(.0),c-.765);
  c=min(c,vec3(.765))+.235*(1.-exp(-w*4.255));
  c+=tint*vec3(.074,.064,.045);
  c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)*.012;
  if(transition>.002){
    vec2 p=(uv-.5)/(1.+flightTime*2.47);
    vec4 sky=textureLod(mist,vec2(.74,.64)+p*vec2(.37,.24)+vec2(.0,-.024)*flightTime,.8);
    vec4 fog=textureLod(mist,vec2(.36,.51)+p*vec2(.18,.11)+vec2(-.007,.019)*flightTime,1.);
    float thickness=sky.r*.39+sky.b*.18+fog.a*.38+.13*fog.g+.14;
    float cover=smoothstep(.0,.86,transition*1.66+thickness*.761-.741);
    vec3 shade=mix(vec3(.513,.69,.804),vec3(.997,.973,.92),thickness);
    shade=mix(shade,vec3(.024,.052,.133)+vec3(.137,.204,.246)*thickness,nightFlight);
    c=mix(c,shade,cover);
  }
  frag=vec4(c*fade,1.);
}
