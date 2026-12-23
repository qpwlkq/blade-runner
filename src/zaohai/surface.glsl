struct Sample {
  float h;
  float moisture;
  float population;
  float vents;
  float glyph;
  float region;
  float stamp;
};
Sample geography(vec3 p,vec2 atlas,float mip) {
  vec4 geo=textureLod(terrain,atlas,mip);
  float h=geo.x;
  float let=0.,region=0.;
  if(textMix>.0){
    vec3 f=textRot*p;
    if(f.z>.08) {
      vec2 lens=f.xy/vec2(1.425,.753);
      vec2 jitter=.014*fb(p*24.).rg+.007*vnoise(p*148.).rg;
      vec2 st=lens+vec2(.5)+jitter;
      vec3 g=textureLod(glyphs,vec2(st.x,1.-st.y),max(0.,mip-.6)).rgb;
      float sweep=smoothstep(-.18,.21,textMix*1.45-.11-st.x);
      float edgeFlow=1.;
      if(hand>.5){
        float stamp=textureLod(inkClock,vec2(st.x,1.-st.y),max(0.,mip-1.)).r;
        sweep=smoothstep(0.,.21,textMix);
        edgeFlow=smoothstep(-.056,.057,1.11*textMix-.04-stamp);
      }
      region=inv(.42,.71,length(lens*vec2(.96,.93))+.082*vnoise(p*11.).g)*smoothstep(.06,.3,f.z)*sweep;
      let=edgeFlow*region*(.63*g.r+.29*g.g+.08*g.b);
      float relief=.043*vnoise(p*92.).b+.06*(geo.y-.5)+.026*vnoise(p*315.).x;
      float ocean=.225+.24*geo.x+.075*vnoise(p*9.).r;
      float isle=.441+.028*g.b+.21*(.55*g.g+.45*g.r)+relief;
      h=mix(h,mix(ocean,isle,edgeFlow*smoothstep(.003,.45,g.b+g.g*.42)),region);
    }
  }
  vec4 ink=textureLod(paint,atlas,max(0.,mip-1.));
  if(ink.a>.001){
    float rock=.056*vnoise(p*36.).g+.038*vnoise(p*110.).g+.022*vnoise(p*325.).b;
    h=mix(h,ink.x+.15*(geo.x-.5)+rock,ink.a);
  }
  return Sample(h,geo.g,geo.b,geo.a,let,region,ink.b);
}
vec3 mineral(float h,float hum,float alpine,float green,float relief,float ice){
  vec3 desert=mix(vec3(.57,.376,.205),vec3(.94,.776,.54),sat(hum*1.2));
  vec3 forest=mix(vec3(.57,.59,.21),vec3(.05,.31,.26),smoothstep(.12,.74,hum));
  forest=mix(forest,vec3(.02,.21,.17),smoothstep(.69,.98,hum));
  vec3 soil=mix(desert,forest,green* smoothstep(.04,.38,hum));
  soil=mix(soil,vec3(.925,.827,.59),inv(.0,.018,h)*.92);
  vec3 stone=mix(vec3(.32,.25,.235),vec3(.62,.54,.4),hum);
  soil=mix(soil,stone,smoothstep(.125,.266,h)*.83);
  soil*=.92+relief*.24;
  return mix(soil,vec3(.89,.925,.929),max(ice,alpine));
}
float oceanLevel(float a) {
  float rain=smoothstep(.17,.487,a);
  return .135+.378*rain-.032*smoothstep(.51,.79,a)+level;
}
float stormLevel(float a){
  return smoothstep(.10,.235,a)*inv(.26,.46,a);
}
vec3 ocean(float h,float shelf,float noise1,float humid,float temp){
  vec3 depths=mix(vec3(.003,.032,.106),vec3(.022,.222,.468),smoothstep(-.32,-.005,h));
  vec3 shallows=mix(vec3(.016,.333,.466),vec3(.109,.724,.711),shelf);
  vec3 sea=mix(depths,shallows,smoothstep(-.10,-.018,h+.011*noise1));
  sea=mix(sea,vec3(.71,.97,.885),smoothstep(-.014,-.001,h+.004*noise1)*.67);
  sea*=.86+.22*humid+.08*temp;
  return sea;
}
float cloudMix(vec2 st, float mip, float high){
  vec4 dist=textureLod(clouds,st+vec2(t*.00084,0.),mip);
  float low=dist.r+.57*dist.g;
  float ribbon=textureLod(clouds,st+vec2(t*.00179,.009),mip).b;
  return sat(low*1.18+high*.51*ribbon);
}
vec3 landscape(vec3 n,vec3 p,vec3 L,float z,vec2 q){
  float a=age;
  float v=dot(n,L);
  float edge=1.-z;
  float mip=max(0.,lod-log2(max(.04,z))*.55);
  vec2 st=toMap(p);
  Sample g=geography(p,st,mip);
  float h=g.h-oceanLevel(a);
  float land=smoothstep(-.003,.003,h);
  float rain=stormLevel(a);
  float humid=g.moisture;
  float wet=smoothstep(.173,.38,a);
  float plants=smoothstep(.49,.79,a);
  float city=smoothstep(.768,.985,a);
  float salt=smoothstep(.18,.414,a);
  vec4 grain=raw(p*550.+seed);
  vec4 veins=vnoise(p*116.+seed);
  float small=veins.y*.77+grain.x-.5;
  float climate=abs(p.y+.082*(humid-.5))+.036*small;
  float ice=wet*smoothstep(.932,.987,climate+.077*(.5-humid));
  float alpine=wet*smoothstep(.268,.353,h+.119*climate+.051*small);
  float grass=plants*inv(.72,.94,climate);
  float heat=inv(.025,.286,a);
  vec3 stone=mineral(h,humid,alpine,grass,small,ice);
  vec3 sea=ocean(h,sat(.61+veins.x*.52),small,humid,climate);
  sea=mix(sea,vec3(.87,.971,.985),ice);
  vec3 rock=mix(vec3(.041,.029,.028),vec3(.39,.286,.212),sat(g.h+.24*small));
  vec3 color=mix(rock,mix(sea,stone,land),wet);
  // Perturb the light by the relief in the immediate screen-space footprint.
  float height=mix(g.h,max(h,0.),wet);
  vec2 sl=vec2(dFdx(height),dFdy(height))*radius;
  vec3 N=normalize(n-vec3(sl*mix(.102,.084,wet),0.));
  float v2=dot(N,L);
  float day=smoothstep(-.122,.235,v);
  float twilight=inv(.0,.385,abs(v-.02));
  float glossWater=salt*(1.-land)*(1.-ice);
  float contrast=.7*sqrt(max(.0,v))+.3*sat(v2);
  float facing=max(.01,dot(L,N));
  float hills=clamp(.73+.81*(facing-sat(v))+.36*(v2-v),.21,1.23);
  float lighting=(.081+.943*contrast)*mix(1.,hills+.22,1.-glossWater);
  vec3 irradiance=mix(vec3(1.,.59,.318),vec3(1.04,1.028,.99),smoothstep(-.035,.36,v));
  vec3 ambient=vec3(.044,.103,.235)*(.32+.34*day+.18*ice);
  vec3 dark=vec3(.003,.009,.028)+color*vec3(.032,.064,.122);
  vec3 outC=mix(dark,(lighting*irradiance+ambient)*color,day);
  vec3 H=normalize(L+vec3(0.,0.,1.01));
  float glint=max(0.,dot(n,H));
  float facet=raw(p*1024.+vec3(0.,.26*t,.17*t)).r;
  float spec=pow(glint,225.)*(.394+.377*facet)+.22*pow(glint,28.);
  outC+=glossWater*spec*vec3(1.,.93,.76)*(1.+.28*small+.38*(facet-.5));
  outC+=glossWater*pow(glint,824.)*vec3(1.02,.82,.51)*sq(facet);
  outC+=vec3(.02,.081,.16)*day*(1.-land)*smoothstep(.1,.98,z);
  outC+=vec3(.038,.103,.159)*day*pow(edge,1.7);
  // Cracks of incandescent melt cool before the valleys flood.
  float core=0.;
  if(heat>.001) {
    float rim=smoothstep(.62,.99,g.vents);
    float w=sin(t*1.4+g.h*91.+p.x*12.);
    float lava=inv(.298,.513,g.h+.063*small+.011*w+.18*a);
    core=sat(.93*rim+.93*lava+.06*veins.x);
    float l=core*(.9+.11*w+.12*small)*heat;
    vec3 magma=vec3(1.15*l+.139*rim,.32*sq(l)+.49*pow(l,5.),.037*sq(l)+.175*pow(l,6.));
    outC+=magma*heat+.36*vec3(.65,.094,.014)*heat*core;
  }
  // Settlements favor the shore. A separate density field keeps sparks clustered.
  if(city>.001){
    float coast=inv(.002,.064,abs(h-.019));
    float valley=inv(.018,.19,h);
    float road=g.population+.17*veins.r+.12*veins.g;
    float hubs=smoothstep(.448,.87,road+coast*.21);
    float den=(.09+coast*.55+.42*valley)*hubs*land*(1.-ice)*(1.-alpine);
    den*=1.-.81*g.region;
    den+=g.glyph*(.56+.91*g.population+.39*coast+.247*veins.r)+g.stamp*.89;
    float pt=raw(p*1111.).b*.68+grain.w*.32;
    float lantern=smoothstep(.552,.715,pt)*2.64+.14;
    float moonlight=inv(-.18,.115,v);
    float glow=den*lantern*(.90+.1*sin(g.population*154.+t*2.4));
    vec3 lamps=mix(vec3(1.07,.51,.168),vec3(1.58,1.25,.785),smoothstep(.628,.875,pt));
    outC+=city*(max(moonlight,smoothstep(.04,.37,g.glyph)*inv(-.15,.45,v))+.027)*(glow*lamps+vec3(.39,.166,.044)*den);
  }
  if(pulse>0.){
    float dist=distance(p,strike);
    float ds=abs(dist-(1.-pulse)*.39);
    outC+=vec3(.264,.829,1.)*pulse*(.24*exp(-190.*ds)+.17*exp(-sq(dist*14.)));
  }
  // A lower layer casts relief shadows several kilometres below the upper cirrus.
  float density=air*(.123+.775*smoothstep(.105,.245,a))*(1.-.17*city);
  if(density>.001) {
    vec3 wl=localize(L);
    vec3 cp=localize(normalize(vec3(q,sqrt(z*z+.016))));
    vec2 cuv=toMap(cp);
    float amt=cloudMix(cuv,mip,.84);
    amt+=rain*(.29+.65*textureLod(clouds,cuv-vec2(t*.001,0.),mip).a);
    amt=sat(amt*density)*(1.-g.region*.9);
    vec2 shadowST=toMap(normalize(p+wl*.013));
    float shadow=cloudMix(shadowST,mip+.6,.83)*density*(1.-g.region*.9);
    float self=cloudMix(toMap(normalize(cp+wl*.0045)),mip+.32,.87);
    float shade=sat(.8+(amt-self)*.82);
    outC*=1.-.44*shadow*day;
    vec3 lightCloud=mix(vec3(.97,.416,.176),vec3(.985,.982,1.),smoothstep(.01,.26,v));
    vec3 vapor=mix(vec3(.021,.04,.09),lightCloud*(.336+.657*sqrt(max(0.,v)))*(.5+.54*shade),smoothstep(-.105,.19,v));
    vapor*=1.-.252*rain;
    vapor+=vec3(.07,.11,.19)*pow(edge,2.)+.18*spec*day;
    vapor+=heat*vec3(.64,.214,.058)*(.34+core)*.5;
    if(rain>.02){
      vec2 stormCell=floor(cuv*vec2(32.,16.));
      float fl=h21(stormCell+floor(t*2.24));
      float lightning=pow(fl,49.)*pow(.5+.5*sin(67.*t+fl*72.),9.)*rain;
      float focus=length(fract(cuv*vec2(32.,16.))-.5);
      vapor+=vec3(.51,.754,1.23)*lightning*exp(-sq(focus*4.5))*(1.-still);
    }
    outC=mix(outC,vapor,amt);
  }
  if(wet>.0){
    float curtain=abs(p.y+.038*sin(p.x*16.+t*.12)+.018*veins.x);
    float aur=exp(-sq((curtain-.913)*41.))+.32*exp(-sq((curtain-.86)*33.));
    outC+=vec3(.051,.565,.476)*aur*inv(-.51,.0,v)*(.43+.49*veins.z)*wet;
  }
  // Optical path grows rapidly near the limb.
  float airMass=exp(-z*4.55);
  vec3 limb=mix(vec3(.98,.198,.026),vec3(.092,.47,.935),smoothstep(.115,.36,a));
  float dusk=inv(-.69,.46,v);
  float scatter=pow(sat(v*.72+.47),1.47);
  outC=mix(outC,limb*vec3(.39,.69,1.)*mix(.16,1.,scatter),airMass*.51);
  outC+=limb*(.048+.14*scatter)*pow(edge,1.5);
  outC+=vec3(.014,.088,.158)*day*pow(edge,1.15)*salt;
  outC+=vec3(.91,.252,.073)*twilight*airMass*.36;
  outC+=(limb*.77+vec3(.33,.29,.245))*exp(-z*8.6)*(.067+1.01*scatter);
  return outC;
}
