// Between two scales of the same world.
let flight=null,expedition=null,lookStart=null;
const shoreMarks=document.querySelectorAll('[data-hour]');
function setCoast(active){
  S.coast=active;
  body.toggleAttribute('data-coast',active);
  $('#rise').hidden=!active;$('.waterUI').hidden=!active;
  if(!active)layout();
  dirty=true;
}
function adjustLight(c){
  const az=Math.PI*(1-smooth(6,18,c.hour));
  const elev=Math.sin((c.hour-5.38)*Math.PI/13.24)*.707;
  S.solar=[Math.cos(elev)*Math.sin(az),Math.sin(elev),Math.cos(elev)*Math.cos(az)];
  if(c.follow){
    c.look[0]=az+Math.min(.193,w/h*.193);
    c.look[1]=cap(elev*.354,.082,.25);
  }
  S.gaze=c.look;
}
function seaUI(){
  const c=expedition;
  const x=c.hour,a=Math.round(x*60);
  if(c.last!==a){
    c.last=a;
    $('#localTime').textContent=String(Math.floor(a/60)).padStart(2,'0')+':'+String(a%60).padStart(2,'0');
    $('#seaday').value=String(x);
    $('#seaday').setAttribute('aria-valuetext',Math.floor(a/60)+' 时 '+a%60+' 分');
    $('.shoreTimeline .time').style.setProperty('--age',((x-6)*6.25)+'%');
    shoreMarks.forEach(b=>{
      if(Math.abs(x-Number(b.dataset.hour))<2)b.setAttribute('aria-current','step');
      else b.removeAttribute('aria-current');
    });
  }
  if(c.wasAuto!==c.auto){
    c.wasAuto=c.auto;
    const control=$('#dayPlay');
    control.innerHTML=icons[c.auto?'player-pause':'player-play'];
    control.title=c.auto?'暂停天色变化':'播放天色变化';
    control.setAttribute('aria-label',control.title);
  }
}
function surfaceSettings(location,saved=null){
  const hour=saved?.hour??(light==='night'?22:18);
  expedition={...location,hour,dest:hour,look:saved?.look?.slice()||[.188,.081],
    follow:saved?.follow??true,rain:saved?.rain??false,auto:false,fov:saved?.fov??1.018};
  Object.assign(S,{towns:1,bearing:location.bearing,water:location.water,altitude:0,
    ripple:[0,0,-1],starfall:0,wish:[0,0,-1],squall:expedition.rain?1:0,
    wind:cap(.073+.756*S.air,0,1.3),seaFov:expedition.fov});
  adjustLight(expedition);seaUI();
  $('#rain').setAttribute('aria-pressed',String(expedition.rain));
  $('#rain span').textContent=expedition.rain?'停雨':'落雨';
  const number=n=>Math.abs(n).toFixed(2)+'°';
  $('#coord').textContent=number(location.lat)+(location.lat<0?' S':' N')+'  ·  '+number(location.lon)+(location.lon<0?' W':' E');
}
function storedSurface(){
  if(!S.coast||!expedition)return null;
  const {point,bearing,look,hour,follow,rain,fov}=expedition;
  return {point,bearing,look,hour,follow,rain,fov};
}
function returnPose(){
  return {angles:S.angles.slice(),center:S.center.slice(),age:S.age,sun:S.sun.slice(),radius:S.radius,zoom,spin};
}
function settleFlight(){
  if(!flight)return;
  const arrived=flight.down,state=flight.pose;
  setCoast(arrived);S.flightTime=0;S.transition=0;S.altitude=0;S.fade=1;
  S.angles=state.angles.slice();S.age=targetAge=state.age;S.sun=state.sun.slice();
  spin=arrived?false:state.spin&&!name;
  zoom=targetZoom=state.zoom;
  if(arrived)adjustLight(expedition);
  else{
    expedition=null;clock(true);controls();layoutR=0;layout();
    for(const key of ['field','horizon']){space.discard(space.maps[key]);delete space.maps[key]}
  }
  body.classList.remove('flying');$('#hud').inert=quiet;
  flight=null;deferSpin=performance.now()+1400;dirty=true;lastTick=performance.now();
}
function runFlight(now){
  const f=flight;
  let u=cap((now-f.start)/(f.down?3320:2560));
  if(u>=1||reduced.matches){settleFlight();draw();return}
  const q=f.down?u:1-u,stage=q<.538;
  if(Boolean(S.coast)===stage)setCoast(!stage);
  const a=smooth(0,.425,q),push=smooth(.115,.56,q);
  const fog=smooth(.251,.49,q)* (1-smooth(.56,.882,q));
  S.transition=fog;S.flightTime=q;S.nightFlight=expedition.hour>19?.83:.07;
  if(stage){
    S.age=mix(f.pose.age,1,a);
    S.angles=f.pose.angles.map((v,i)=>mix(v,f.aim[i],a));
    S.center=f.pose.center.map(v=>mix(v,.5,a));
    S.sun[2]=mix(f.pose.sun[2],.639,push);
    S.radius=mix(f.pose.radius,Math.min(space.w,space.h)*.494,a)*Math.exp(2.64*push);
  }else{
    const e=1-smooth(.533,1.,q);
    adjustLight(expedition);
    S.altitude=51*e*e;
    S.gaze=[expedition.look[0]+.072*e,expedition.look[1]-.546*e];
  }
  S.t+=.013;
  space.render(S);
}
function beginFlight(down,origin){
  if(!ready||flight||suspend)return;
  if(quiet)toggleQuiet();
  if(mode==='sculpt'&&down)atlas.finish();
  finishReveal();stop();cancelMotion();clearNib();touchedWorld();
  const pose=down?returnPose():expedition.returnView;
  let target;
  if(down){
    atlas.upload();
    const site=origin||localize([0,0,1],S.angles);
    const location=survey(space,S,site);
    if(!location){toast('附近没有可降落的水面。试试在另一侧降落，或把海平面调高。',4000);return}
    surfaceSettings(location);expedition.returnView=pose;
  }
  const yaw=-expedition.lon*Math.PI/180;
  target=[pose.angles[0]+Math.atan2(Math.sin(yaw-pose.angles[0]),Math.cos(yaw-pose.angles[0])),-expedition.lat*Math.PI/180,.087];
  body.classList.add('flying');$('#hud').inert=true;
  flight={pose,down,aim:target,start:performance.now()};
  score.fly(down);
  if(reduced.matches)settleFlight();
}
function chooseHour(hour,snap=false){
  const c=expedition;c.auto=false;c.dest=cap(hour,6,22);
  if(reduced.matches||snap)c.hour=c.dest;
  adjustLight(c);seaUI();dirty=true;
}
function dayClock(){
  const c=expedition;
  if(!c.auto&&c.hour>=21.985){
    c.hour=c.dest=6;c.follow=true;
  }
  c.auto=!c.auto;seaUI();dirty=true;
}
function squall(){
  const c=expedition;
  c.rain=!c.rain;
  $('#rain').setAttribute('aria-pressed',String(c.rain));
  $('#rain span').textContent=c.rain?'停雨':'落雨';
  if(c.rain)score.rainroll();
  dirty=true;
}
function resetView(){
  const c=expedition;c.follow=true;c.fov=1.018;
  adjustLight(c);dirty=true;
}
function tickSea(dt){
  const c=expedition;
  if(!c)return;
  const ease=reduced.matches?1:1-Math.exp(-dt*4.15);
  const near=(a,b)=>Math.abs(a-b)<.0001?b:mix(a,b,ease);
  if(c.auto){
    c.hour=c.dest=Math.min(22,c.hour+dt*(16/66));
    if(c.hour>=22)c.auto=false;
  }else c.hour=near(c.hour,c.dest);
  adjustLight(c);seaUI();
  S.squall=near(S.squall,c.rain?1:0);
  S.seaFov=near(S.seaFov,c.fov);
  if(!reduced.matches||c.auto)S.t+=dt;
  if(S.ripple[2]>0)S.ripple[2]-=dt*.365;
  if(S.wish[2]>=0)S.wish[2]=S.wish[2]>1.57?-1:S.wish[2]+dt;
  if(score.enabled)score.update(1,'sea',dt,false,1,S.squall);
  if(!reduced.matches||dirty||c.auto||c.hour!==c.dest||S.seaFov!==c.fov||S.squall!==(c.rain?1:0)){
    space.render(S);dirty=false;
  }
}
function turnHead(dx,dy){
  const c=expedition;c.follow=false;
  const f=S.seaFov/h;
  c.look[0]-=dx*f;c.look[1]=cap(c.look[1]+dy*f,-1.29,1.26);dirty=true;
}
function seaTap(x,y){
  let ray=norm([(x-.5*w)*S.seaFov/h,(.5*h-y)*S.seaFov/h,1]);
  [ray[1],ray[2]]=rotXY(ray[1],ray[2],-S.gaze[1]);
  [ray[0],ray[2]]=rotXY(ray[0],ray[2],-S.gaze[0]);
  const note=cap(Math.floor(7*x/w),0,6);
  if(ray[1]<-.002){
    const d=1.68/-ray[1];S.ripple=[d*ray[0],d*ray[2],1];
    score.water(note,x/w);
  }else{
    S.wish=[Math.atan2(ray[0],ray[2])-.091,Math.asin(cap(ray[1],-1,1))+.037,0.1];score.touch(note,.4);
  }
  dirty=true;
}
function seaInputs(){
  $('#descend').onclick=()=>beginFlight(true);
  $('#rise').onclick=()=>beginFlight(false);
  $('#dayPlay').onclick=dayClock;
  $('#look').onclick=resetView;
  $('#rain').onclick=squall;
  $('#seaday').oninput=e=>chooseHour(+e.target.value,true);
  shoreMarks.forEach(button=>button.onclick=()=>chooseHour(+button.dataset.hour));
  canvas.addEventListener('dblclick',e=>{
    if(flight||mode==='sculpt'||S.coast)return;
    const p=pointAt(e.clientX,e.clientY);
    if(p)beginFlight(true,p);
  });
}
