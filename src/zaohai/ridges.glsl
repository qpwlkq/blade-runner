uniform sampler2D field;
uniform float relief;
uniform float water;
void main(){
  float best=0.,depth=1.,ch=0.;
  for(int i=0;i<256;i++){
    float y=(float(i)+.5)/256.;
    float r=.004+.89*y*y;
    vec4 hills=textureLod(field,vec2(uv.x,y),1.15);
    float e=(hills.r-water)*relief-.00057-.052*r*r;
    float slope=max(0.,e/r);
    if(slope>best){best=slope;depth=r;ch=hills.b;}
  }
  frag=vec4(best*2.,depth,ch,1.);
}
