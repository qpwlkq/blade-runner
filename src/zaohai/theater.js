// Playback keeps the world, including its camera and the brush history, intact.
let cinema=null;
let filmBuffer=null;
async function renderScore(){
  const sr=48000,dur=46;
  const ctx=new OfflineAudioContext(2,dur*sr,sr);
  const band=new Instruments(ctx);
  band.master.gain.setValueAtTime(.0001,0);
  band.master.gain.linearRampToValueAtTime(.885,.6);
  band.master.gain.setValueAtTime(.88,44.09);
  band.master.gain.linearRampToValueAtTime(.001,45.99);
  for(let i=0;i<dur*12;i++){
    const t=i/12;
    const surf=smooth(13,17,t)*(1.-smooth(23,25.5,t))+.59*smooth(32,33,t)*(1.-smooth(37,39,t));
    band.air(t/dur,t,t,surf);
  }
  band.tap(12.08,276,.33,2.31,-.21,.91);
  band.tap(14.35,77,.72,3.27,.29,.7);
  band.tap(24.12,237,.29,2.76,.14,.72);
  band.glass(88,36.22,.152,-.22);
  band.glass(78,40.79,.142,.17);
  for(const e of composition())band.event(e,e[0]+.001);
  return ctx.startRendering();
}
function soundtrack(){
  if(!filmBuffer)filmBuffer=renderScore().catch(e=>{filmBuffer=null;throw e});
  return filmBuffer;
}
const filmCues=[
  [12.08,'tap',276,.33,2.31,-.21,.91],
  [14.35,'tap',77,.72,3.27,.29,.7],
  [24.12,'tap',237,.29,2.76,.14,.72],
  [36.22,'glass',88,.152,-.22],
  [40.79,'glass',78,.142,.17],
  ...composition()
].sort((a,b)=>a[0]-b[0]);
function stopTrack(){
  const c=cinema;
  if(!c?.player)return;
  const {band}=c.player,now=score.ctx.currentTime;
  band.master.gain.cancelScheduledValues(now);
  band.master.gain.setTargetAtTime(.0001,now,.011);
  band.silence(now+.055);c.player=null;
}
function cueTrack(){
  const c=cinema;
  if(!c)return;
  stopTrack();
  if(!score.enabled||!c.running||c.at>=46||!score.ctx)return;
  if(!score.filmBand)score.filmBand=new Instruments(score.ctx);
  const band=score.filmBand,now=score.ctx.currentTime;
  band.master.gain.cancelScheduledValues(now);
  band.master.gain.setTargetAtTime(.96,now,c.at<.2?.17:.066);
  if(c.at<44.09)band.master.gain.setValueAtTime(.96,now+44.09-c.at);
  band.master.gain.linearRampToValueAtTime(.0001,now+46-c.at);
  let i=0;
  while(i<filmCues.length&&filmCues[i][0]<c.at-.058)i++;
  if(c.at>.2&&c.at<43.16){
    const last=filmCues.slice(0,i).reverse().find(x=>x[1]==='pad');
    if(last&&last[0]+last[3]-c.at>.5)band.pad(last[2],now+.006,last[0]+last[3]-c.at,last[4]*.88);
  }
  c.player={band,origin:now-c.at,i,airAt:-1};
  movieMusic(c);
}
function movieMusic(c){
  const v=c.player;
  if(!v)return;
  const now=score.ctx.currentTime,t=now-v.origin;
  if(now-v.airAt>.07){
    const surf=smooth(13,17,t)*(1.-smooth(23,25.5,t))+.59*smooth(32,33,t)*(1.-smooth(37,39,t));
    v.band.air(t/46,t,now,surf);v.airAt=now;
  }
  while(v.i<filmCues.length&&filmCues[v.i][0]<t+.23){
    const event=filmCues[v.i++];
    v.band.event(event,Math.max(now+.003,event[0]+v.origin));
  }
}
function showMovieBar(){
  if(!cinema)return;
  $('#theater').classList.remove('dim');
  cinema.hideAt=performance.now()+2650;
}
function updateMovieBar(){
  const c=cinema;
  $('#theater').classList.toggle('hasNote',!!note);
  const label=c.at>=46?'重新放映':c.running?'暂停':'继续播放';
  if(c.label!==label){
    c.label=label;
    const key=c.at>=46?'repeat':c.running?'player-pause':'player-play';
    const b=$('#moviePlay');
    b.setAttribute('aria-label',label);b.title=label+' (空格)';b.innerHTML=icons[key];
    $('#theater').classList.toggle('ended',c.at>=46);
    $('#afterFilm').hidden=c.at<46;
    $('#makeIsle span').textContent=sketch?'编辑笔迹':name?'改写片尾':'写字成岛';
  }
  const n=Math.floor(c.at);
  if(n!==c.second){
    c.second=n;
    $('#timecode').textContent='00:'+String(n).padStart(2,'0');
    $('#scrub').setAttribute('aria-valuetext','第 '+n+' 秒，共 46 秒');
  }
  $('#scrub').value=String(c.at);
  $('#scrub').style.setProperty('--v',100*c.at/46+'%');
}
function startCinema(){
  if(!ready||S.coast||flight||cinema||suspend||pointers.size)return;
  if(quiet)toggleQuiet();
  if(reveal){
    finishReveal();S.age=targetAge=1;S.angles=homeAngles.slice();sunlight('night');S.sun[2]=targetSun;
  }
  stop();cancelMotion();clearNib();atlas.upload();
  let director;
  try{
    director=planFilm({overlay:$('#movieTitles'),personal:true});
  }catch(err){
    toast('没能找到拍摄海面的水域，请换个世界再试。');dirty=true;return;
  }
  cinema={at:0,running:true,director,player:null,returnTo:document.activeElement,started:false};
  $('#toast').hidden=true;$('#hud').inert=true;canvas.inert=true;
  body.classList.add('cinema');
  $('#theater').hidden=false;$('#theater').focus({preventScroll:true});
  $('#movieTitles').setAttribute('aria-label','造海，片尾的群岛写着「'+(name||'你好')+'」');
  showMovieBar();updateMovieBar();
  director.frameAt(0);
  if(score.enabled){
    score.band.master.gain.setTargetAtTime(.0001,score.ctx.currentTime,.085);cueTrack();
  }
  lastTick=performance.now();dirty=false;
}
function closeCinema(edit=false){
  if(!cinema||cinema.busy)return;
  stopTrack();
  const back=cinema.returnTo;
  cinema=null;
  $('#theater').hidden=true;$('#hud').inert=false;canvas.inert=false;
  $('#movieTitles').width=$('#movieTitles').height=1;
  body.classList.remove('cinema');
  for(const key of ['field','horizon']){space.discard(space.maps[key]);delete space.maps[key]}
  if(score.enabled){score.band.master.gain.setTargetAtTime(.72,score.ctx.currentTime,.22);score.nextTime=0;}
  layoutR=0;layout();clock(true);controls();draw();lastTick=performance.now();
  if(edit){
    if(mode!=='name')$('#openName').click();
    if(sketch)openSketch();
    else{$('#word').focus({preventScroll:true});$('#word').select()}
  }else if(back&&back.isConnected)back.focus({preventScroll:true});
}
function movieSeek(value,play=cinema.running){
  const c=cinema;
  if(c.busy)return;
  c.at=cap(value,0,46);c.running=play&&c.at<46;
  c.started=false;
  cueTrack();showMovieBar();updateMovieBar();dirty=true;
}
function movieToggle(){
  if(!cinema||cinema.busy)return;
  movieSeek(cinema.at>=46?0:cinema.at,!cinema.running);
}
function tickMovie(now,dt){
  const c=cinema;
  if(c.busy)return;
  if(c.running&&c.started){
    const audioTime=c.player&&score.ctx.state==='running'?score.ctx.currentTime-c.player.origin:null;
    c.at=cap(audioTime===null?c.at+dt:audioTime,0,46);
    movieMusic(c);
    if(c.at>=46){c.running=false;stopTrack();showMovieBar();}
    if(c.running&&now>c.hideAt&&!$('#theater').classList.contains('dim'))$('#theater').classList.add('dim');
  }
  if(c.running||dirty||!c.started||c.at!==c.displayed){
    c.director.frameAt(c.at);
    c.displayed=c.at;c.started=true;
    updateMovieBar();dirty=false;
  }
}
function movieKeys(e){
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const key=e.key.toLowerCase();
  if(cinema.busy)return;
  if(key==='tab'){showMovieBar();return}
  if(e.key==='Escape'){e.preventDefault();closeCinema();return}
  if(key==='m'&&!e.repeat){toggleSound();showMovieBar();return;}
  if(key===' '){
    if(e.target.matches('button:focus-visible')&&e.target!==$('#moviePlay'))return;
    e.preventDefault();if(!e.repeat)movieToggle();
  }
  if(['arrowleft','arrowright','home','end'].includes(key)){
    e.preventDefault();
    movieSeek(key==='home'?0:key==='end'?46:cinema.at+(key==='arrowright'?3:-3));
  }
}
function wireCinema(){
  $('#nameMovie').onclick=startCinema;
  $('#closeMovie').onclick=()=>closeCinema();
  $('#movieSound').onclick=()=>{showMovieBar();toggleSound()};
  $('#moviePlay').onclick=movieToggle;
  $('#scrub').onpointerdown=()=>{cinema.scrub=cinema.running;movieSeek(cinema.at,false)};
  $('#scrub').oninput=e=>movieSeek(+e.target.value);
  const released=()=>{if(cinema&&cinema.scrub!=null){const was=cinema.scrub;cinema.scrub=null;movieSeek(cinema.at,was)}};
  window.addEventListener('pointerup',released);
  window.addEventListener('pointercancel',released);
  $('#makeIsle').onclick=()=>closeCinema(true);
  $('#theater').addEventListener('pointermove',e=>{if(e.pointerType!=='touch')showMovieBar()});
  $('#theater').addEventListener('focusin',showMovieBar);
  $('#movieTitles').onclick=e=>{
    if(!cinema||cinema.busy)return;
    if(e.pointerType==='touch'||coarse){
      if($('#theater').classList.contains('dim'))showMovieBar();
      else if(cinema.running)$('#theater').classList.add('dim');
    }else movieToggle();
  };
}
function wireRecorder(){
  const dialog=$('#develop'),cancel=$('#cancelMovie'),button=$('#movieExport'),preview=$('#proof'),action=$('#saveMovie');
  const ctx=preview.getContext('2d',{alpha:false});
  let config=null,job=null;
  encodingProfile().then(c=>{config=c;if(c)button.hidden=false});
  function dismiss(){
    if(!job)return;
    if(job.running){
      job.cancelled=true;cancel.disabled=true;
      $('#exportState').textContent='正在取消';
    }else dialog.close();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  cancel.onclick=dismiss;
  dialog.addEventListener('close',()=>{
    const playing=job?.resume;job=null;
    if(!cinema)return;
    cinema.busy=false;
    body.classList.remove('printing');
    layout();movieSeek(cinema.at,!!playing);lastTick=performance.now();
  });
  function update(ratio,plate){
    if(!job||job.cancelled)return;
    if(ratio>.02&&ratio<.972)ctx.drawImage(plate,0,0,preview.width,preview.height);
    const percent=Math.floor(99*ratio);
    $('#exposed').value=percent;
    $('#exportState').textContent=percent<99?'正在合成画面和配乐 · '+percent+'%':'正在封装短片';
  }
  function complete(blob){
    const safe=(name||'你好').replace(/[\\/:*?"<>|\x00-\x1f]/g,'').trim();
    const file='造海'+(safe?' · '+safe:'')+'.mp4';
    $('#exposed').value=100;
    $('#exportState').textContent='短片已完成 · '+(blob.size/1048576).toFixed(1)+' MB';
    action.hidden=false;
    action.onclick=()=>blobDownload(blob,file);
    cancel.textContent='返回';
  }
  button.onclick=async()=>{
    const c=cinema;
    if(!c||c.busy||job||!config)return;
    const resume=c.running;
    movieSeek(c.at,false);c.busy=true;
    job={running:true,cancelled:false,resume};
    body.classList.add('printing');
    $('#movieSize').textContent=config.width+' × '+config.height+' · 46 秒 · MP4';
    $('#exportState').textContent='正在准备配乐';
    $('#exposed').value=0;
    ctx.fillStyle='#080d18';ctx.fillRect(0,0,preview.width,preview.height);
    ctx.drawImage(canvas,0,0,preview.width,preview.height);
    action.hidden=true;cancel.disabled=false;cancel.textContent='取消';
    dialog.showModal();
    try{
      const blob=c.copy||await encodeMovie(config,job,update);
      if(!job.cancelled){c.copy=blob;complete(blob)}
    }catch(error){
      if(!job.cancelled){
        $('#exportState').textContent='未能生成短片。可以返回后用「留影」保存星笺。';
        cancel.textContent='返回';
      }
    }finally{
      job.running=false;cancel.disabled=false;
      c.busy=false;layout();
      c.director.frameAt(c.at);
      if(c.copy){c.director.frameAt(44.33);ctx.drawImage(canvas,0,0,preview.width,preview.height);c.director.frameAt(c.at)}
      c.busy=true;
      if(job.cancelled)dialog.close();
    }
  };
}
