// A complete copy can be saved as a single local HTML file, including the strokes.
const $=selector=>document.querySelector(selector);
const all=selector=>Array.from(document.querySelectorAll(selector));
const canvas=$('#cosmos'),body=document.body;
const template='<!doctype html>\n'+document.documentElement.outerHTML.replace(/<meta property="og:[^>]+>/g,'');
const edition=JSON.parse($('#state').textContent||'null');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const coarse=matchMedia('(pointer:coarse)').matches;
const portrait=matchMedia('(max-aspect-ratio:23/20)');
const score=new Score();
const DEFAULT=[-.28,-.307,.327];
const ORIGIN=4.21;
const S={coast:false,hand:0,age:1,t:2.5,angles:DEFAULT.slice(),sun:[-.818,.558,.146],rings:1,air:1,center:[.657,.538],radius:1,drift:[0,0],level:0,textMix:0,textRot:textMatrix(DEFAULT),still:reduced.matches?1:0,strike:[0,0,1],pulse:0,fade:1,tint:0};
let space,atlas;
let mode='home',previous='home',seed=ORIGIN,spin=!reduced.matches,playing=false,phase=-1;
let spinBeforeEdit=false,quiet=false,dirty=true,deferSpin=0,touched=false;
let targetAge=1,zoom=1,targetZoom=1,light='auto',targetSun=.146,turn=null;
let name='',homeAngles=null,glyphCanvas=null,reveal=null;
let activeBrush='land',cursor=null,dx=0,dy=0,pressShift=false,brushSize=34;
let ratio=1,w=1,h=1,originX=0,originY=0,baseR=1,layoutX=0,layoutY=0,layoutR=0;
let toastTimer,restoreTimer,frameHandle,ready=false,lastTick=0,lastLabel=-10;
let snapFormat='wide',snapData=null,suspend=false,ending=0;
let timing=0,probe=0,quality=1;
const chapters=[
  ['熔火','岩石还在流淌。','这里的海，是滚烫的。'],
  ['初雨','最早的雨还没落地，','就在半空变回了云。'],
  ['沧海','终于有一滴水留了下来。','后来，洼地里盛满了天空。'],
  ['新绿','苔藓爬过第一块石头，','绿色慢慢走上了岸。'],
  ['灯火','有人在海边点了一盏灯。','隔着海，又亮起一盏。']
];
const rates=[0,7.8,17.9,28,38.4];
const messages={turn:'拖动星球，换一面继续画。',land:'在星球上涂抹，让山脉升起。',sea:'沿着陆地划，给海水开一条路。',lamp:'在夜色中落笔，点亮万家灯火。',erase:'涂掉笔迹，露出原来的地形。'};
function toast(text,ms=2600){
  const e=$('#toast');e.textContent=text;e.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,ms);
}
function fadeText(){
  if(!reduced.matches)$('#titles').animate([{opacity:.15,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
}
function layout(){
  if(cinema?.busy)return;
  w=innerWidth;h=innerHeight;
  const ps=portrait.matches,px=window.devicePixelRatio||1;
  ratio=Math.max(.65,Math.min(px,2,Math.sqrt((coarse?2400000:4050000)/(w*h)))*quality);
  space.resize(w*ratio,h*ratio);
  const f=h<565;
  if(ps&&!S.coast){
    const ceiling=$('.viewTools').getBoundingClientRect().bottom+6;
    const tail=$('.deck').getBoundingClientRect().top-(mode==='sculpt'||mode==='name'?3:9);
    const room=Math.max(136,tail-ceiling);
    originX=.5;originY=1-(ceiling+room*.477)/h;
    baseR=Math.min(w*.434,room*.462);
  }else{
    originX=w/h>2.25?.636:.654;
    originY=f?.537:.538;
    baseR=Math.min(w*.251,h*(f?.333:.354));
    if(h<=530){originY=.5+10/h;originX=.644;baseR=Math.min(w*.205,(h-112)*.47);}
  }
  if(quiet){
    originX=.5;originY=.5;baseR=Math.min(h*.421,w*.448);
  }
  if(layoutR===0||reduced.matches){
    layoutX=originX;layoutY=originY;layoutR=baseR;
  }
  dirty=true;
}
function camera(){
  S.center=[layoutX,layoutY];
  S.radius=layoutR*zoom*(space.h/h);
}
function draw(){
  if(!S.coast)camera();atlas.upload();space.render(S);dirty=false;
}
function controls(){
  $('#playIcon').innerHTML=icons[playing?'player-pause':mode==='film'&&targetAge>=.999?'repeat':'player-play'];
  const label=playing?'暂停放映':mode==='home'?(edition&&note?'展开来信':'看它诞生'):targetAge>=.999?'再看一次':targetAge<=.001?'开始放映':'继续放映';
  $('#playLabel').textContent=label;
  $('#play').setAttribute('aria-label',label+'，空格键');
  $('#spin').setAttribute('aria-pressed',String(spin));
  $('#spin').setAttribute('aria-label',spin?'暂停自转':'开启自转');
  $('#spin').title=spin?'暂停自转':'开启自转';
  $('#light').innerHTML=light==='night'?icons.sun+'<span>白昼</span>':icons['moon-stars']+'<span>入夜</span>';
  $('#undo').disabled=!atlas.history.length;
  $('#redo').disabled=!atlas.future.length;
  $('.nameResult').hidden=!name;
  $('#example').hidden=!!name;
  $('#eraseWord').hidden=!name;
  inkMode();
  if(mode==='name')layout();
}
function wordInput(){
  const txt=cut($('#word').value.trim(),6);
  $('#wordCount').textContent=Array.from(txt).length+' / 6';return txt;
}
function clock(force=false){
  const year=46*S.age;
  const id=rates.reduce((i,n,k)=>year>=n?k:i,0);
  if(!force&&Math.abs(year-lastLabel)<.039&&year!==0&&year!==46&&phase===id)return;
  lastLabel=year;
  $('#timeline').value=year;
  $('.time').style.setProperty('--age',(S.age*100).toFixed(4)+'%');
  $('#ageNum').textContent=year.toFixed(1);
  $('#timeline').setAttribute('aria-valuetext',year.toFixed(1)+' 亿年 · '+chapters[id][0]);
  const seconds=(!playing&&(S.age>=.999||mode==='home'))?46:Math.ceil(46-year-.00001);
  $('#length').textContent='00:'+String(seconds).padStart(2,'0');
  if(phase!==id||force){
    phase=id;
    all('[data-mark]').forEach((e,i)=>{if(i===id)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current')});
    $('#phaseAge').hidden=mode!=='film';
    if(mode==='home'){
      const addressed=!!(edition&&note);
      body.classList.toggle('personal',addressed);
      $('#heading').textContent=addressed?'见字如面':'造海';
      if(addressed){
        const parts=note.match(/^(.{3,9}?[，。！？、…])(.{3,11})$/u);
        if(parts)$('#prose').replaceChildren(parts[1],document.createElement('br'),parts[2]);
        else $('#prose').textContent=note;
      }
      else $('#prose').innerHTML='从第一滴雨，到第一盏灯。<br>这颗星球走了四十六亿年。';
    }else if(mode==='film'){
      const [title,l1,l2]=chapters[id];
      $('#heading').textContent=title;
      $('#prose').innerHTML=l1+'<br>'+l2;
      $('#phaseAge').textContent='第'+Array.from('一二三四五')[id]+'幕';
      if(!force)fadeText();
    }
    if(!force&&playing)score.chime(id);
  }
}
function panel(page){
  if(['home','film'].includes(mode))previous=mode;
  mode=page;body.dataset.page=mode;
  $('#story').hidden=!(mode==='home'||mode==='film');
  $('#inscribe').hidden=mode!=='name';
  $('#sculpt').hidden=mode!=='sculpt';
  if(mode!=='sculpt')clearNib();
  if(mode==='home')$('#hint').style.opacity=touched?'0':'1';
  else $('#hint').style.opacity='0';
  if(mode==='name'||mode==='sculpt'){
    stop();spinBeforeEdit=spin;spin=false;
  }
  clock(true);controls();layout();
}
function goBack(){
  finishReveal();
  stop();
  spin=spinBeforeEdit&&!name;
  panel(previous);
}
function cancelMotion(){
  turn=null;dx=0;dy=0;deferSpin=performance.now()+2600;
}
function touchedWorld(){
  touched=true;$('#hint').style.opacity='0';dirty=true;
}
function aim(goal,duration=880){
  cancelMotion();
  let start=S.angles.slice(),end=goal.slice();
  end[0]=start[0]+Math.atan2(Math.sin(goal[0]-start[0]),Math.cos(goal[0]-start[0]));
  if(reduced.matches){S.angles=end;dirty=true;return}
  turn={start,end,since:performance.now(),duration};
}
function sunlight(which){
  light=which;
  targetSun=light==='day'?1.08:light==='night'?-.902:.146;
  if(reduced.matches)S.sun[2]=targetSun;
  dirty=true;controls();
}
function flipLight(){
  finishReveal();
  sunlight(light==='night'?'day':'night');touchedWorld();
  score.touch(light==='night'?2:5,.22);
}
function stop(){
  playing=false;targetAge=S.age;
}
function seek(value,snap=false){
  finishReveal();
  playing=false;targetAge=cap(value);ending=0;
  if(snap||reduced.matches) S.age=targetAge;
  if(mode==='home')panel('film');
  if(mode==='film')spin=false;
  clock(true);controls();dirty=true;
}
function togglePlay(){
  if(mode==='home'){startCinema();return}
  if(playing){
    stop();spin=false;controls();clock(true);return;
  }
  if(!['home','film'].includes(mode))return;
  finishReveal();cancelMotion();deferSpin=0;ending=0;
  const first=S.age>=.999||targetAge>=.999;
  if(first){
    S.age=targetAge=0;
    if(!reduced.matches){
      const final=name?homeAngles:DEFAULT;
      S.angles=[final[0]-2.38,final[1],final[2]];
      S.fade=.12;
    }
    targetZoom=1;
  }
  spin=!reduced.matches;playing=true;light='auto';targetSun=.146;
  panel('film');fadeText();touchedWorld();
  score.chime(phase);dirty=true;
}
function orient(){
  aim(homeAngles||DEFAULT);targetZoom=1;touchedWorld();
}
function findText(){
  finishReveal();spin=false;
  S.age=targetAge=1;aim(homeAngles||DEFAULT);targetZoom=1;clock(true);sunlight('night');dirty=true;
}
function newText(word,drawing=null){
  stop();cancelMotion();spin=false;
  const dest=[S.angles[0],-.393,.32];
  name=word;homeAngles=dest.slice();glyphCanvas=activateInk(drawing)||lettering(name);
  space.image('glyphs',glyphCanvas);S.textRot=textMatrix(homeAngles);
  $('#word').value=sketch?'':name;wordInput();targetZoom=1.035;
  if(reduced.matches){
    S.angles=dest;S.age=targetAge=S.textMix=1;sunlight('night');clock(true);
  }else{
    aim(dest,1000);
    S.textMix=0;
    reveal={since:performance.now(),initial:S.age};
    sunlight(sketch?'night':'day');
  }
  score.touch(0,.5);
  controls();dirty=true;
}
function finishReveal(){
  if(!reveal)return;
  S.textMix=1;reveal=null;dirty=true;
}
function animateReveal(now){
  if(!reveal)return;
  const t=(now-reveal.since)*.001;
  if(sketch){
    S.age=targetAge=mix(reveal.initial,1,smooth(0,.76,t));
    S.textMix=smooth(.42,4.02,t);
    if(!reveal.bell&&t>3.91){score.touch(5,.39);reveal.bell=true}
    if(t>=4.25)finishReveal();
    clock();return;
  }
  S.textMix=smooth(.28,2.34,t);
  S.age=targetAge=mix(reveal.initial,.76,smooth(0,.8,t))+.24*smooth(2.53,4.43,t);
  if(t>=2.73&&light==='day'){sunlight('night');score.chime(4);}
  if(t>=4.9)finishReveal();
  clock();
}
function chooseBrush(tool,guide=true){
  activeBrush=tool;
  all('[data-tool]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.tool===tool)));
  $('#brushTip').textContent=messages[tool];
  if(tool==='turn')clearNib();
  if(!guide)return;
  stop();spin=false;
  if(tool==='lamp'){
    S.age=targetAge=1;sunlight('night');
  }else if(tool==='land'||tool==='sea'){
    if(S.age<.48)S.age=targetAge=.75;
    if(light==='night'||light==='auto')sunlight('day');
  }
  clock(true);controls();dirty=true;
}
function setSlider(input,value){
  input.value=value;
  input.style.setProperty('--v',100*(value-input.min)/(input.max-input.min)+'%');
  input.nextElementSibling.value=(input.id==='seaLevel'&&value>0?'+':'')+value;
  if(input.id==='size')brushSize=value;
  if(input.id==='cloud')S.air=value/50;
  if(input.id==='seaLevel')S.level=value/410;
  dirty=true;
}
function clearMessage(){
  finishReveal();activateInk(null);note='';name='';homeAngles=null;glyphCanvas=null;S.textMix=0;
  $('#word').value='';wordInput();controls();dirty=true;
}
function fresh(){
  clearMessage();stop();
  seed=ORIGIN;space.build(seed);atlas.history=[];atlas.future=[];atlas.redraw();
  setSlider($('#size'),34);setSlider($('#cloud'),50);setSlider($('#seaLevel'),0);
  S.age=targetAge=1;chooseBrush('land',false);sunlight('auto');orient();clock(true);controls();
  $('#confirmReset').close();toast('已恢复初始星球');
}
const pointers=new Map();
let pinchStart=null,gesture='idle',lastMove=0;
function pointAt(x,y){
  const px=(x-layoutX*w)/(layoutR*zoom);
  const py=((1-layoutY)*h-y)/(layoutR*zoom);
  const r2=px*px+py*py;
  if(r2>=.999)return null;
  return localize([px,py,Math.sqrt(1-r2)],S.angles);
}
function clearNib(){
  canvas.classList.remove('painting');$('#nib').hidden=true;
}
function nibAt(x,y){
  if(S.coast||flight||mode!=='sculpt'||activeBrush==='turn'||coarse||pressShift||gesture==='rotate'||!pointAt(x,y)){
    clearNib();return;
  }
  const nib=$('#nib');nib.hidden=false;
  const size=layoutR*zoom*brushRadius()*2;
  Object.assign(nib.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
  canvas.classList.add('painting');
}
function brushRadius(){return (.012+Math.pow(brushSize*.01,1.24)*.272)*(activeBrush==='lamp'?.57:1)}
function rotateDrag(x,y){
  let [a,b]=rotXY(x,-y,-S.angles[2]);
  const sensitivity=1.12/(layoutR*zoom);
  const us=a*sensitivity,vs=-b*sensitivity;
  S.angles[0]+=us;S.angles[1]=cap(S.angles[1]+vs,-1.515,1.515);
  dirty=true;return [us,vs];
}
function fingerSpan(){
  const [a,b]=Array.from(pointers.values());
  return Math.max(3,Math.hypot(a.x-b.x,a.y-b.y));
}
function startGesture(e){
  if(e.button!==0&&e.button!==2||!ready||flight)return;
  canvas.setPointerCapture(e.pointerId);
  const x=e.clientX,y=e.clientY;
  pointers.set(e.pointerId,{x,y});cancelMotion();touchedWorld();
  if(pointers.size>1){
    if(gesture==='draw')atlas.finish();
    gesture='pinch';pinchStart={span:fingerSpan(),zoom:targetZoom,fov:S.seaFov};clearNib();return;
  }
  const p=pointAt(x,y);
  if(S.coast){gesture='look';lookStart={x,y};canvas.classList.add('dragging');return;}
  if(p&&mode==='sculpt'&&!quiet&&activeBrush!=='turn'&&!pressShift&&e.button!==2){
    spin=false;
    atlas.begin(activeBrush,brushRadius(),p);
    gesture='draw';S.pulse=reduced.matches?0:1;S.strike=p;
    score.touch(activeBrush==='sea'?1:activeBrush==='lamp'?6:3,.32);
  }else{
    gesture='rotate';canvas.classList.add('dragging');
  }
  lastMove=performance.now();dirty=true;
}
function moveGesture(e){
  const x=e.clientX,y=e.clientY;
  if(quiet)showQuietExit();
  cursor={x,y};
  nibAt(x,y);
  const prev=pointers.get(e.pointerId);if(!prev)return;
  pointers.set(e.pointerId,{x,y});
  if(gesture==='pinch'&&pointers.size>1){
    if(S.coast){expedition.fov=cap(pinchStart.fov*pinchStart.span/fingerSpan(),.47,1.57);dirty=true;return;}
    targetZoom=cap(pinchStart.zoom*fingerSpan()/pinchStart.span,.56,3.5);
    dirty=true;return;
  }
  if(gesture==='look'){turnHead(x-prev.x,y-prev.y);return;}
  if(gesture==='rotate'){
    const now=performance.now(),dt=Math.max(.008,(now-lastMove)*.001);
    const [a,b]=rotateDrag(x-prev.x,y-prev.y);lastMove=now;
    dx=cap(mix(dx,a/dt,.45),-4.6,4.6);
    dy=cap(mix(dy,b/dt,.43),-3.1,3.1);
  }
  if(gesture==='draw'){
    const p=pointAt(x,y);
    if(p)atlas.add(p);else atlas.last=null;
    dirty=true;
  }
}
function endGesture(e){
  if(!pointers.has(e.pointerId))return;
  if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  pointers.delete(e.pointerId);
  if(gesture==='look'&&S.coast&&Math.hypot(e.clientX-lookStart.x,e.clientY-lookStart.y)<6&&e.type==='pointerup')seaTap(e.clientX,e.clientY);
  if(gesture==='draw'){
    atlas.finish();controls();dirty=true;
  }
  if(pointers.size===0){
    if(performance.now()-lastMove>90||reduced.matches||mode==='sculpt')dx=dy=0;
    canvas.classList.remove('dragging');gesture='idle';pinchStart=null;
    deferSpin=performance.now()+3600;
  }
}
function showQuietExit(){
  $('#restore').classList.remove('dim');
  clearTimeout(restoreTimer);
  restoreTimer=setTimeout(()=>$('#restore').classList.add('dim'),2200);
}
function toggleQuiet(){
  quiet=!quiet;body.classList.toggle('quiet',quiet);
  $('#restore').hidden=!quiet;$('#hud').inert=quiet;
  if(quiet){clearNib();showQuietExit();canvas.focus({preventScroll:true});}
  else{clearTimeout(restoreTimer);$('#hide').focus({preventScroll:true});}
  layout();
}
function openDialog(id){
  suspend=true;$(id).showModal();
}
function updateSound(on){
  $('#volumeText').textContent=on?'声音开':'声音关';
  $('#movieSound .soundLabel').textContent=on?'声音开':'声音关';
  $('#movieSound .meter').setAttribute('aria-hidden','true');
  $('#movieSound').setAttribute('aria-pressed',String(on));
  $('#movieSound').setAttribute('aria-label',on?'关闭声音':'开启声音');
  $('#sound').setAttribute('aria-pressed',String(on));
  $('#sound').setAttribute('aria-label',on?'关闭声音':'开启声音');
}
async function toggleSound(){
  try{
    await score.toggle();updateSound(score.enabled);if(cinema)cueTrack();
  }catch(e){console.error(e);toast('此浏览器无法播放声音，画面可继续操作。')}
}
function download(url,file){
  const a=document.createElement('a');a.href=url;a.download=file;
  document.body.appendChild(a);a.click();a.remove();
}
function blobDownload(blob,file){
  const url=URL.createObjectURL(blob);download(url,file);setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const sizes={wide:[2560,1440],tall:[1440,2560],square:[2048,2048]};
function photoFrame(){
  const format=snapFormat,[pw,ph]=sizes[format];
  const oldW=space.w,oldH=space.h;
  const radius=Math.min(pw,ph)*(format==='tall'?.423:.412)*zoom;
  const out=$('#print');
  try{
    atlas.upload();space.resize(pw,ph);
    space.render({...S,radius,center:[.5,.5],fade:1,pulse:0,tint:0});
    snapData=canvas.toDataURL('image/jpeg',.979);
    if(!snapData||snapData.length<100)throw new Error("No photo");
    out.src=snapData;
    $('#dims').textContent=pw+' × '+ph;
    all('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.format===format)));
  }catch(error){
    console.error(error);snapData=null;
    toast('无法生成留影。请缩小浏览器窗口后重试。');
  }finally{
    space.resize(oldW,oldH);draw();
  }
}
function openPhoto(){
  if(!ready)return;
  $('#attachedNote').textContent=note?'当前留言为「'+note+'」':'';
  suspend=true;photoFrame();
  if(snapData)openDialog('#postcard');else suspend=false;
}
function saveWorld(asLetter=false){
  atlas.finish();
  const state={
    seed,age:S.age,t:S.t,angles:S.angles,sun:S.sun,light,level:S.level,air:S.air,zoom,
    name,homeAngles,sketch,note,imprint:sketch?null:glyphCanvas?.toDataURL('image/png')||null,
    shore:storedSurface(),marks:atlas.history
  };
  if(reveal){state.age=1;state.angles=homeAngles;state.light='night';state.sun=[-.818,.558,-.902];}
  if(asLetter===true){
    Object.assign(state,letterPose());
    if(!name)state.imprint=lettering('你好').toDataURL('image/png');
  }
  const json=JSON.stringify(state).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
  const html=template.replace(/(<script id="state" type="application\/json">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+json+b);
  blobDownload(new Blob([html],{type:'text/html;charset=utf-8'}),'造海 · 星笺.html');
  if($('#postcard').open)$('#postcard').close();
  toast('已生成星笺，打开下载的网页就能继续玩。',3500);
}
async function restoreEdition(data){
  note=trimNote(data.note||'');
  S.angles=data.angles.slice();S.sun=data.sun.slice();targetSun=data.sun[2];light=data.light;
  S.age=targetAge=data.age;S.t=data.t;zoom=targetZoom=data.zoom;
  setSlider($('#cloud'),Math.round(data.air*50));setSlider($('#seaLevel'),Math.round(data.level*410));
  if(data.name){
    name=data.name;homeAngles=data.homeAngles;
    if(data.sketch){glyphCanvas=activateInk(data.sketch)}else if(data.imprint){
      glyphCanvas=new Image();glyphCanvas.src=data.imprint;
      await glyphCanvas.decode();
      const saved=document.createElement('canvas');
      saved.width=glyphCanvas.width;saved.height=glyphCanvas.height;
      saved.getContext('2d').drawImage(glyphCanvas,0,0);glyphCanvas=saved;
    }else glyphCanvas=lettering(name);
    space.image('glyphs',glyphCanvas);S.textMix=1;S.textRot=textMatrix(homeAngles);
    $('#word').value=sketch?'':name;wordInput();
  }
  if(data.marks?.length){atlas.history=data.marks;atlas.redraw();}
  if(data.shore){
    const coast=survey(space,S,data.shore.point,data.shore);
    surfaceSettings(coast,data.shore);setCoast(true);
  }
  spin=false;mode=data.age>=.999?'home':'film';
  $('#brand').textContent=note?'造海 · 星笺':'行星来信';
  document.title='造海 · 星笺';
}
function hotkeys(e){
  if(document.querySelector('dialog[open]'))return;
  if(cinema){movieKeys(e);return}
  if(flight){if(e.key==='Escape')settleFlight();return}
  if(e.key==='Shift'){pressShift=true;clearNib();return;}
  if(e.isComposing||e.target.matches('input[type=text]')){
    if(e.key==='Escape'&&!e.isComposing)e.target.blur();
    return;
  }
  if(S.coast&&e.key==='Escape'&&!quiet){beginFlight(false);return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&mode==='sculpt'){
    e.preventDefault();atlas.undo(e.shiftKey);controls();dirty=true;return;
  }
  if(e.metaKey||e.altKey||e.ctrlKey||!ready)return;
  if(e.key==='Escape'){
    if(quiet)toggleQuiet();
    else if(mode==='name'||mode==='sculpt')goBack();
    else if(mode==='film'){$('#home').click();}
    return;
  }
  if(e.target.matches('input[type=range]')&&(e.key.startsWith('Arrow')||e.key==='Home'||e.key==='End'))return;
  if(e.key===' '&&e.target.matches('button')&&e.target!==$('#play'))return;
  const key=e.key.toLowerCase();
  if(key===' '){e.preventDefault();if(!e.repeat){if(S.coast)dayClock();else togglePlay();}return}
  if(key==='m')toggleSound();
  if(key==='p')openPhoto();
  if(key==='h')toggleQuiet();
  if(key==='?')openDialog('#guide');
  if(S.coast){
    if(key==='d')chooseHour(expedition.hour>18.8?10:22);
    if(key==='r')resetView();
    if(key==='=')expedition.fov=cap(expedition.fov*.89,.47,1.57);
    if(key==='-')expedition.fov=cap(expedition.fov*1.12,.47,1.57);
    if(key==='arrowleft')turnHead(56,0);
    if(key==='arrowright')turnHead(-56,0);
    if(key==='arrowup')turnHead(0,51);
    if(key==='arrowdown')turnHead(0,-51);
    dirty=true;return;
  }
  if(key==='d')flipLight();
  if(key==='r')orient();
  if(key==='+'||key==='=')targetZoom=cap(targetZoom*1.12,.56,3.5);
  if(key==='-')targetZoom=cap(targetZoom/1.12,.56,3.5);
  if(key.startsWith('arrow')){
    e.preventDefault();cancelMotion();touchedWorld();
    if(key==='arrowright')S.angles[0]+=.07;
    if(key==='arrowleft')S.angles[0]-=.07;
    if(key==='arrowup')S.angles[1]=cap(S.angles[1]-.065,-1.515,1.515);
    if(key==='arrowdown')S.angles[1]=cap(S.angles[1]+.065,-1.515,1.515);
  }
  dirty=true;
}
function wire(){
  seaInputs();wireCinema();wireRecorder();wirePen();
  $('#home').onclick=()=>{
    finishReveal();stop();S.age=targetAge=1;spin=!reduced.matches&&!name;
    panel('home');sunlight(name?'night':'auto');orient();
  };
  $('#play').onclick=togglePlay;
  $('#sound').onclick=toggleSound;
  $('#photo').onclick=openPhoto;
  $('#help').onclick=()=>openDialog('#guide');
  $('#hide').onclick=$('#restore').onclick=toggleQuiet;
  $('#orient').onclick=orient;
  $('#light').onclick=flipLight;
  $('#spin').onclick=()=>{spin=!spin;deferSpin=0;controls();touchedWorld();};
  $('#timeline').oninput=e=>{touchedWorld();seek(e.target.value/46,true);};
  $('#timeline').onpointerdown=()=>{if(playing)seek(S.age,true)};
  all('[data-mark]').forEach(e=>e.onclick=()=>{
    touchedWorld();seek(Number(e.dataset.mark)/46);score.touch(Number(e.dataset.mark)/11.5,.25);
  });
  $('#openName').onclick=()=>{
    panel('name');wordInput();
    if(name)findText();
    if(!coarse&&!editInInk)$('#word').focus({preventScroll:true});
  };
  $('#openSculpt').onclick=()=>{panel('sculpt');chooseBrush('land');targetZoom=1;};
  all('[data-back]').forEach(b=>b.onclick=goBack);
  // Do not submit a form in the lab sandbox. Enter confirms a completed
  // word, but must leave Chinese input-method candidate selection alone.
  $('#word').onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!e.repeat){
      e.preventDefault();$('#raise').click();
    }
  };
  $('#raise').onclick=()=>{
    if(editInInk){openSketch();return}
    const word=wordInput();
    if(!word){$('#word').focus();toast('先写一个名字，或试试「你好」。');return}
    $('#word').blur();newText(word);
  };
  $('#word').oninput=e=>{
    if(!e.isComposing){e.target.value=cut(e.target.value,6);wordInput();}
  };
  $('#word').oncompositionend=e=>{e.target.value=cut(e.target.value,6);wordInput()};
  $('#example').onclick=()=>newText('你好');
  $('#eraseWord').onclick=()=>{clearMessage();sunlight('auto');};
  $('#find').onclick=findText;
  wireLetters();
  all('[data-tool]').forEach(e=>e.onclick=()=>chooseBrush(e.dataset.tool));
  all('#sliders input').forEach(e=>{
    setSlider(e,+e.value);e.oninput=()=>setSlider(e,+e.value);
  });
  $('#undo').onclick=()=>{atlas.undo();controls();dirty=true};
  $('#redo').onclick=()=>{atlas.undo(true);controls();dirty=true};
  $('#cycle').onclick=()=>{
    seed=Math.round((Math.random()*61+1)*1000)/1000;
    space.build(seed);S.fade=reduced.matches?1:.38;score.touch(4,.31);dirty=true;
  };
  $('#reset').onclick=()=>openDialog('#confirmReset');
  $('#confirm').onclick=fresh;
  all('[data-format]').forEach(e=>e.onclick=()=>{snapFormat=e.dataset.format;photoFrame();});
  $('#savePhoto').onclick=()=>{if(snapData)download(snapData,'造海 · '+chapters[phase][0]+'.jpg');};
  $('#saveWorld').onclick=()=>saveWorld();
  all('dialog:not(#develop)').forEach(d=>{
    d.addEventListener('close',()=>{suspend=false;lastTick=performance.now();dirty=true;});
    d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}};
  });
  all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  canvas.addEventListener('pointerdown',startGesture);
  canvas.addEventListener('pointermove',moveGesture);
  canvas.addEventListener('pointerleave',clearNib);
  canvas.addEventListener('pointerup',endGesture);
  canvas.addEventListener('pointercancel',endGesture);
  canvas.addEventListener('lostpointercapture',endGesture);
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();touchedWorld();
    const amount=e.deltaY*(e.deltaMode===1?14:1);
    if(S.coast){expedition.fov=cap(expedition.fov*Math.exp(amount*(e.ctrlKey?.008:.00132)),.47,1.57);dirty=true;return}
    targetZoom=cap(targetZoom*Math.exp(-amount*(e.ctrlKey?.008:.00145)),.56,3.5);
  },{passive:false});
  window.addEventListener('resize',()=>{layoutR=0;layout();});
  window.addEventListener('keydown',hotkeys);
  window.addEventListener('keyup',e=>{if(e.key==='Shift')pressShift=false;});
  window.addEventListener('blur',()=>{pressShift=false;});
  window.addEventListener('pointermove',()=>{if(quiet)showQuietExit();});
  document.addEventListener('visibilitychange',()=>{lastTick=performance.now();score.visibility(!document.hidden)});
  reduced.onchange=()=>{S.still=reduced.matches?1:0;if(reduced.matches)spin=false;controls();dirty=true};
}
function step(now,dt){
  if(cinema){tickMovie(now,dt);return}
  if(flight){runFlight(now);return;}
  if(S.coast){tickSea(dt);return;}
  const ease=reduced.matches?1:1-Math.exp(-dt*6.25);
  const eased=(a,b,p=ease)=>Math.abs(a-b)<.00012?b:mix(a,b,p);
  if(!reduced.matches||playing)S.t+=dt;
  if(playing){
    S.age=targetAge=cap(S.age+dt/46);
    if(light==='auto'){
      targetSun=.146+.46*Math.sin(S.age*Math.PI)+.17*Math.sin(S.age*2*Math.PI);
      if(name)targetSun-=1.02*smooth(.762,1,S.age);
    }
    if(S.age>=1){
      playing=false;spin=false;ending=now;targetAge=1;
      if(name&&light==='auto'){sunlight('night');aim(homeAngles);}
      controls();score.chime(5);
    }
    clock();
  }else if(reveal){animateReveal(now)}
  else if(targetAge!==S.age){
    S.age=eased(S.age,targetAge,reduced.matches?1:1-Math.exp(-dt*10));
    if(Math.abs(S.age-targetAge)<.0005)S.age=targetAge;
    clock();dirty=true;
  }
  if(turn){
    const d=smooth(0,turn.duration,now-turn.since);
    S.angles=turn.start.map((v,i)=>mix(v,turn.end[i],d));
    if(d>=1)turn=null;
  }else if(gesture==='idle'){
    if(Math.abs(dx)+Math.abs(dy)>.002){
      S.angles[0]+=dx*dt;S.angles[1]=cap(S.angles[1]+dy*dt,-1.515,1.515);
      dx*=Math.exp(-dt*4.8);dy*=Math.exp(-dt*5.6);
    }
    if(spin&&now>deferSpin)S.angles[0]+=dt*(playing?2.38/46:.0147);
  }
  if(gesture==='idle'&&cursor&&!coarse&&mode==='sculpt')nibAt(cursor.x,cursor.y);
  S.sun[2]=eased(S.sun[2],targetSun,reduced.matches?1:1-Math.exp(-dt*2.04));
  S.fade=eased(S.fade,1);
  S.pulse=Math.max(0,S.pulse-dt*1.5);
  zoom=eased(zoom,targetZoom,reduced.matches?1:1-Math.exp(-dt*12));
  layoutX=eased(layoutX,originX);layoutY=eased(layoutY,originY);layoutR=eased(layoutR,baseR);
  S.drift=[Math.sin(S.angles[0]*.66)*.012+Math.sin(S.t*.018)*.002,S.angles[1]*.009];
  S.rings=eased(S.rings,mode==='sculpt'?.35:1);
  if(!reduced.matches||dirty||spin||playing||turn||reveal||S.sun[2]!==targetSun||atlas.dirty)draw();
  if(score.enabled)score.update(S.age,light,dt,playing);
}
function frame(now){
  frameHandle=requestAnimationFrame(frame);
  const gap=now-lastTick;
  if(suspend||document.hidden||cinema?.busy){lastTick=now;return}
  if(lastTick&&gap<12.7&&!dirty)return;
  const dt=Math.min(.25,Math.max(0,gap/1000));
  lastTick=now;
  if(timing>1&&!reduced.matches&&quality>.51){
    probe+=gap>34?1:-.5;probe=cap(probe,0,65);
    if(probe>=59){
      quality=Math.max(.5,quality*.81);layout();probe=0;timing=0;
    }
  }
  timing+=dt;
  step(now,dt);
}
// This navigation belongs to the public page. It is never inserted into a
// downloaded star letter, and no drawings or names are passed in the URL.
function blogLink(){
  const embedded=window.self!==window.top;
  document.documentElement.classList.toggle('embedded',embedded);
  const link=document.createElement('a');
  const label=embedded?'独立打开':'回到博客';
  link.title=label;
  link.setAttribute('aria-label',label);
  link.className='navbtn blogLink';
  link.innerHTML=icons[embedded?'arrow-up-right':'arrow-narrow-left']+'<span>'+label+'</span>';
  if(embedded){
    link.id='openFull';link.href='./index.html';
    link.target='_blank';link.rel='noopener noreferrer';
  }else{
    link.classList.add('backBlog');link.href='../../index.html#home';
  }
  return link;
}
async function start(){
  if(!edition)$('#hud nav').append(blogLink());
  try{
    space=new Space(canvas);atlas=new Atlas(space);
    seed=edition?.seed??ORIGIN;
    await space.init(seed);
    wire();
    if(edition)await restoreEdition(edition);
    $('#hud').hidden=false;panel(mode);camera();
    if(S.coast)expedition.returnView=returnPose();
    draw();
    ready=window.ready=true;
    lastTick=performance.now();frameHandle=requestAnimationFrame(frame);
    body.classList.remove('loading');
    $('#boot').setAttribute('aria-hidden','true');
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();suspend=true;stopTrack();toast('画面暂时中断，正在重新生成星球。',12000);
    });
    canvas.addEventListener('webglcontextrestored',async()=>{
      space=new Space(canvas);await space.init(seed);atlas.space=space;
      if(glyphCanvas)space.image('glyphs',glyphCanvas);
      if(penMap)space.image('inkClock',penMap);
      atlas.texels=null;atlas.redraw();if(S.coast)survey(space,S,expedition.point,expedition);layout();
      if(cinema){cinema.director=planFilm({overlay:$('#movieTitles'),personal:true});movieSeek(cinema.at,false);}suspend=false;dirty=true;toast('星球已恢复');
    });
  }catch(err){
    console.error(err);
    $('#bootText').textContent='这颗星球需要 WebGL 2。请开启浏览器图形加速，或换用支持 WebGL 2 的浏览器。';
    const boot=$('#boot');
    boot.classList.add('unavailable');
    const poster=$('meta[property="og:image"]');
    if(poster){
      const still=document.createElement('img');
      still.alt='造海 · 行星剧场';still.src='../..'+new URL(poster.content).pathname.replace(/^\/blade-runner/,'');
      boot.prepend(still);
    }
    if(!edition)boot.append($('#hud .blogLink'));
  }
}
start();
