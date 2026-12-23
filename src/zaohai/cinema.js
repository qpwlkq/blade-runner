// Forty-six seconds. Camera paths are evaluated on the frame index, never wall time.
function planFilm({width=1920,height=1080,scale=1.5,overlay=null,personal=false,forExport=false}={}) {
  if(!overlay&&!forExport)cancelAnimationFrame(frameHandle);
  const plate=overlay||document.createElement('canvas');
  if(!overlay){plate.width=width;plate.height=height;}
  const g=plate.getContext('2d',overlay?{alpha:true}:{alpha:false,willReadFrequently:!forExport});
  let W=width,H=height;
  if(!overlay)space.resize(W*scale,H*scale);
  const initial=[-.28,-.307,.327],letter=personal&&homeAngles?homeAngles:HELLO;
  const position=localize([0,0,1],initial);
  const word=personal&&name?name:'你好';
  const drawn=!!(personal&&sketch);
  const setLand={...S,textMix:personal&&name?1:0,level:personal?cap(S.level,-.063,.081):0};
  const location=survey(space,setLand,position)||survey(space,{...setLand,level:.068},[0,0,1]);
  if(!location)throw new Error('No water found');
  if(!personal||!name)space.image('glyphs',lettering(word));
  const base={...S,hand:drawn?1:0,fade:1,tint:0,transition:0,flightTime:0,still:0,textMix:0,air:1,rings:1,pulse:0,level:setLand.level,coast:false,
    center:[.5,.5],sun:[-.818,.558,.146],textRot:textMatrix(letter),
    bearing:location.bearing,water:location.water,altitude:0,wind:.78,starfall:1.09,
    ripple:[0,0,-1],wish:[0,0,-1],squall:0,seaFov:1.016,towns:1};
  const captionTrack=[
    [4.73,8.45,'起初，海里流淌的是火。'],
    [9.07,12.49,'后来，天开始下雨。'],
    [14.6,17.78,'一场雨，下了几万年。'],
    [18.92,23.69,'雨停时，天空有了倒影。'],
    [26.62,30.86,'风把第一点绿吹上了岸。'],
    [32.52,36.32,'又过了很久，岸边亮起了灯。'],
    [36.92,40.45,drawn?'原来，海还记得你的笔迹。':word==='你好'?'四十六亿年，它学会了两个字。':'原来，海还记得你写下的字。']
  ];
  const titleFont='"Xingkai SC","Kaiti SC","STKaiti","KaiTi",serif';
  const textFont='"Songti SC","STSong","SimSun",serif';
  function typeset(txt,x,y,pt,tracking,font,alpha,bold=400){
    if(alpha<.002)return;
    g.save();
    g.translate(W*x,H*y);
    const unit=pt>80?Math.min(W/1920,H/1080):Math.min(W/980,H/1080);
    const title=pt>80;
    const ratio=title?Math.min(W/1080,H/1080):Math.min(unit,W/1080);
    g.scale(ratio,ratio);
    g.font=bold+' '+pt+'px '+font;
    g.textBaseline='middle';g.textAlign='left';g.globalAlpha=alpha;
    g.fillStyle='#fffaf0';g.shadowColor='#01060ce8';g.shadowBlur=pt*.28;
    g.shadowOffsetY=1.5;
    const letters=graphemes(txt),widths=letters.map(a=>g.measureText(a).width);
    let left=-(widths.reduce((a,b)=>a+b)+tracking*(letters.length-1))/2;
    if(txt.endsWith('。'))left+=pt*.22;
    for(let i=0;i<letters.length;i++){
      g.fillText(letters[i],left,0);
      if(pt>80){g.lineJoin='round';g.lineWidth=1.6;g.strokeStyle='#fffaf0';g.strokeText(letters[i],left,0);}
      left+=widths[i]+tracking;
    }
    g.restore();
  }
  function shot(time){
    const e=(l,r)=>smooth(l,r,time);
    const seg=(l,r)=>cap((time-l)/(r-l));
    const interp=(a,b,l,r)=>mix(a,b,e(l,r));
    const s={...base,t:time+2.,age:time/46,drift:[.022*Math.sin(time*.135),-.009*Math.cos(time*.223)]};
    let rad=.431;
    if(time<13.18){
      const dolly=e(-2.26,8.26),entry=e(8.2,13.62);
      s.age=interp(0,.096,.1,7.8)+.164*e(6.8,12.04);
      s.angles=[-2.47+time*.071+entry*1.17,-.204-.176*dolly+.074*entry,.012+.316*dolly-.152*entry];
      s.sun=[-.863,.521,.04+.36*dolly];
      rad=(.795-.402*dolly)*Math.exp(2.87*Math.pow(entry,2.36));
      s.center=[.901-.383*dolly-.018*entry,.23+.305*dolly-.035*entry];
      s.rings=.33+.56*dolly;
      s.air=.68+.63*entry;
      s.transition=e(11.38,13.12);
      s.flightTime=seg(10.6,15.1);
      s.nightFlight=.769;
    }else if(time<25.25){
      s.coast=true;
      s.t=3.8+(time-13.)*1.16;
      s.towns=0;
      const breakThrough=e(16.15,19.72),out=e(22.52,25.69);
      const alt=-.078+.109*e(13.12,18.5)+.169*e(17.85,24.54);
      s.gaze=[.302-.196*seg(13.,25.),-.363*(1.-e(13.,16.04))+.045+.062*e(15.84,23.12)-.496*out];
      s.altitude=14*(1.-e(13.,15.37))+out*out*42;
      s.solar=[0.,Math.sin(alt),Math.cos(alt)];
      s.seaFov=.863+.178*seg(13.,25.);
      s.squall=1.-breakThrough;s.wind=1.12-.29*breakThrough;
      s.transition=1.-e(13.29,14.54)+e(23.65,25.18);
      s.flightTime=time<19?seg(10.6,15.1):1.-seg(23.,27.);
      s.nightFlight=.769*(1.-breakThrough);
    }else if(time<32.01){
      const emerge=e(25.,30.7);
      s.t=19.6+1.52*(time-25.);
      s.age=.501+.277*e(25.3,32.25);
      s.center=[.5+.038*emerge,.5+.044*emerge];
      rad=.407+.98*Math.exp(-(time-25.21)*.92);
      s.angles=[.732+.0801*(time-25),-.269-.065*emerge,.193+.142*emerge];
      s.sun=[-.79,.61,.961-.625*emerge];
      s.air=.884;
      s.transition=1.-e(25.27,26.34);
      s.flightTime=1.-seg(23.,27.);
    }else if(time<38.07){
      s.coast=true;
      const dt=time-32.;
      const alt=.157-.493*e(31.46,37.15);
      s.t=28.7+dt*1.115;
      s.solar=[0,Math.sin(alt),Math.cos(alt)];
      s.gaze=[.417-.226*seg(32.,38.11),.048+.154*e(31.66,38.97)];
      s.seaFov=.793+.283*seg(32.,38.);
      s.wind=.826;s.starfall=-5.8;
      if(time>36.05)s.wish=[-.24,.443,time-36.05];
    }else{
      const pull=e(37.81,44.47);
      rad=.412+.63*Math.exp(-(time-38.06)*.73);
      s.center=[.603-.108*pull,.631-.131*pull];
      s.angles=[letter[0]-.529*(1.-pull),letter[1]-.1*(1.-pull),letter[2]+.078*(1.-pull)];
      s.age=.91+.09*e(38.05,41.3);
      s.sun=[-.72,.63,-.551-.231*pull];
      s.textMix=drawn?e(38.81,43.24):e(39.16,42.84);
      s.t=39.+(time-38.06)*.9;
      s.rings=.5+.5*pull;
    }
    const aspect=space.w/space.h;
    const narrow=1.-smooth(.96,1.69,aspect);
    if(!s.coast){
      const intro=1.-e(1.18,7.);
      s.center=[mix(s.center[0],.5,narrow),mix(s.center[1],.528-.205*intro,narrow)];
      s.radius=Math.min(space.h*rad,space.w*rad*.98);
      if(aspect<1.44)s.radius=Math.min(s.radius,mix(.757,.413,e(-1.7,7.6))*space.w*rad/.41);
    }else{
      s.gaze[0]*=(1.-.72*narrow);
      s.seaFov*=1.+.134*narrow;
    }
    return s;
  }
  function frameAt(time){
    if(overlay){
      W=space.w;H=space.h;
      if(plate.width!==W||plate.height!==H){plate.width=W;plate.height=H;}
      g.clearRect(0,0,W,H);
    }
    const s=shot(time);
    space.render(s);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    if(!overlay)g.drawImage(canvas,0,0,W,H);
    const ramp=(from,to,secs)=>smooth(from,from+secs,time)*(1-smooth(to-secs,to,time));
    if(time<4.71){
      const alpha=ramp(.21,4.57,.925);
      const narrow=1.-smooth(.96,1.69,W/H);
      const x=mix(.225-.016*smooth(0,4.58,time),.5,narrow);
      const shade=g.createRadialGradient(W*x,H*(.576-.345*narrow),.01*W,W*x,H*(.576-.345*narrow),.298*W);
      shade.addColorStop(0,'rgba(2,4,10,'+.44*alpha+')');shade.addColorStop(1,'rgba(2,4,10,0)');
      g.fillStyle=shade;g.fillRect(0,0,W,H);
      const phone=1.-smooth(.58,.99,W/H);
      typeset('造海',x,.47-.278*narrow,191,12,titleFont,alpha);
      typeset('一颗星球的四十六亿年',x,.621-.308*narrow-.043*phone,28.5+10.5*phone,7.9,textFont,ramp(.89,4.57,.695),500);
    }
    for(const [lo,hi,txt] of captionTrack){
      if(time<lo||time>hi)continue;
      const a=ramp(lo,hi,.52);
      const shade=g.createLinearGradient(0,H*.74,0,H);
      shade.addColorStop(0,'rgba(1,5,11,0)');shade.addColorStop(.71,'rgba(1,5,11,'+a*.48+')');shade.addColorStop(1,'rgba(1,5,11,'+a*.36+')');
      g.fillStyle=shade;g.fillRect(0,H*.74,W,H*.26);
      const baseline=overlay?Math.min(.91,1.-66/Math.max(240,innerHeight)):.91;
      typeset(txt,.5,baseline-.006*smooth(lo,lo+.93,time),40.7,4.3,textFont,a,550);
    }
    if(personal&&note&&time>41.42){
      const a=smooth(41.42,42.65,time)*(overlay?1:1-smooth(44.81,45.81,time));
      const shade=g.createLinearGradient(0,H*.78,0,H);
      shade.addColorStop(0,'rgba(1,5,11,0)');shade.addColorStop(.75,'rgba(1,5,11,'+.57*a+')');
      g.fillStyle=shade;g.fillRect(0,H*.78,W,H*.22);
      const y=overlay?Math.min(.908,1.-65/Math.max(240,innerHeight)):.908;
      typeset(note,.5,y,44,4.1,textFont,a,550);
    }
    const visible=smooth(.0,1.395,time)*(overlay?1:1-smooth(44.75,46,time));
    if(visible<1){g.fillStyle='rgba(0,0,0,'+(1.-visible)+')';g.fillRect(0,0,W,H)}
    return plate;
  }
  return {frameAt,plate,shot,ctx:g};
}
