// Original score for the five epochs. Notes, rain and surf are synthesized locally.
// All events use the audio clock, independent of the rendering frame rate.
const NOTE=n=>440*Math.pow(2,(n-69)/12);
const HARMONY=[
  [35,42,49,54,59,62], [31,38,50,54,59,64],
  [38,45,52,57,61,66], [33,40,52,59,62,64],
  [35,42,50,57,61,66], [31,38,50,54,57,62],
  [38,45,52,54,61,64], [33,40,52,57,59,64],
  [31,38,50,57,59,66], [38,45,52,54,57,64]
];
const KEYS=[
  [1.5,54,.54],[3.5,61,.43],[5.5,66,.39],
  [8,71,.61],[9,69,.42],[9.55,66,.43],[11,62,.58],[12.5,64,.43],[13,66,.51],
  [15,61,.45],[16,57,.56],[17.52,62,.52],
  [18,69,.69],[19.5,66,.42],[20,64,.47],[21,62,.58],[21.46,57,.44],[22,54,.6],
  [23.45,59,.4],[24,64,.61],[25.52,66,.48],[26.05,69,.58],[27.01,73,.31],[27.5,76,.38],
  [28,78,.58],[29.44,76,.46],[30,74,.5],[31.02,69,.62],[32,66,.35],[32.5,64,.34],
  [33,66,.62],[34,69,.46],[35,71,.54],[36.44,74,.5],[37,76,.42],[37.5,78,.33],
  [38,81,.48],[39.51,78,.37],[40.02,76,.41],[40.98,74,.56],[42.45,69,.37],
  [43,62,.54],[43.03,66,.28],[43.1,73,.36],[43.2,76,.23],[44.28,74,.39]
];
function randomSource(seed=213642){
  let v=seed|0;
  return ()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296;};
}
class Instruments {
  constructor(ctx){
    this.ctx=ctx;this.rand=randomSource();
    const c=ctx;
    const gain=(level,target)=>{
      const n=c.createGain();n.gain.value=level;
      if(target)n.connect(target);return n;
    };
    this.gain=gain;
    const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=27;hp.Q.value=.52;
    const comp=c.createDynamicsCompressor();
    comp.threshold.value=-16;comp.knee.value=14;comp.ratio.value=3;
    comp.attack.value=.011;comp.release.value=.26;
    hp.connect(comp);comp.connect(c.destination);
    this.master=gain(0,hp);
    this.dry=gain(.84,this.master);
    this.send=gain(.58);
    const conv=c.createConvolver();
    const wet=gain(.74,this.master);
    const damp=c.createBiquadFilter();damp.frequency.value=4850;damp.Q.value=.36;
    let ir=c.createBuffer(2,Math.round(c.sampleRate*4.35),c.sampleRate);
    for(let i=0;i<2;i++){
      const row=ir.getChannelData(i);
      let v=0;
      for(let j=0;j<row.length;j++){
        const t=j/c.sampleRate;
        v=.69*v+.31*(this.rand()*2-1);
        row[j]=(v+.098*(this.rand()*2-1))*Math.exp(-1.52*t)*Math.min(1,Math.max(0,t-.021)*43);
      }
    }
    conv.buffer=ir;this.send.connect(conv);conv.connect(damp);damp.connect(wet);
    this.noise=c.createBuffer(2,Math.round(c.sampleRate*6.6),c.sampleRate);
    for(let i=0;i<2;i++){
      const row=this.noise.getChannelData(i);
      for(let j=0;j<row.length;j++)row[j]=this.rand()*2-1;
    }
    const wave=overtones=>c.createPeriodicWave(new Float32Array(overtones.length),new Float32Array(overtones));
    this.bow=wave([0,1,.33,.24,.12,.08,.047,.018,.013,.006,.006]);
    this.felt=wave([0,1,.47,.12,.04,.021,.018,.005]);
    this.soft=wave([0,1,.12,.046,.01]);
    this.layers=[];this.playing=new Set();
    for(const [freq,q,low] of [[68,.92,true],[320,.68,false],[1560,.78,false],[4650,.5,false]]){
      const n=c.createBufferSource();n.buffer=this.noise;n.loop=true;
      const filter=c.createBiquadFilter();filter.type=low?'lowpass':'bandpass';filter.frequency.value=freq;filter.Q.value=q;
      const amp=gain(0,this.dry);n.connect(filter);filter.connect(amp);
      n.start(0,this.rand()*4);this.layers.push({amp:amp.gain,f:filter.frequency});
    }
  }
  remember(node){
    this.playing.add(node);node.onended=()=>this.playing.delete(node);
  }
  silence(at){
    for(const node of this.playing)node.stop(at);
    this.playing.clear();
  }
  air(age,t,at,shore=0){
    const lava=1-smooth(.04,.33,age);
    const rain=smooth(.126,.228,age)*(1-smooth(.275,.455,age));
    const sea=smooth(.21,.52,age);
    const waves=.56+.28*Math.sin(t*.835+.36*Math.sin(t*1.44))+.16*Math.cos(t*1.69-.64)+.11*Math.cos(t*3.489);
    const levels=[
      .085+lava*(.56+.22*waves)+rain*.23,
      .01+lava*.043+sea*(.066+shore*.147)*waves+rain*.05,
      .001+rain*.072+sea*(.015+shore*.036)*waves*waves,
      .0001+rain*.023+sea*(.0039+shore*.016)*waves*waves
    ];
    for(let i=0;i<4;i++)this.layers[i].amp.setTargetAtTime(levels[i],at,.18);
    this.layers[1].f.setTargetAtTime(272+waves*244,at,.32);
  }
  route(pan,space=1,target){
    const n=this.ctx.createStereoPanner();
    n.pan.value=cap(pan,-1,1);
    n.connect(target||this.dry);if(space>0)n.connect(this.gain(space,this.send));
    return n;
  }
  oscillator(t,hz,wave,gain,to,attack,len,detune=0,decay=1){
    const ctx=this.ctx,osc=ctx.createOscillator(),env=this.gain(0,to);
    if(wave)osc.setPeriodicWave(wave);
    osc.frequency.value=hz;osc.detune.value=detune;
    osc.connect(env);
    env.gain.setValueAtTime(.000001,t);
    env.gain.linearRampToValueAtTime(gain,t+attack);
    if(decay===0){
      env.gain.linearRampToValueAtTime(gain*.88,t+len*.57);
      env.gain.linearRampToValueAtTime(gain*.116,t+len*.91);
    }
    env.gain.exponentialRampToValueAtTime(.000001,t+len);
    osc.start(t);osc.stop(t+len+.02);this.remember(osc);
    return osc;
  }
  pad(tones,t,dur,vol=.8){
    for(let j=0;j<tones.length;j++){
      const hz=NOTE(tones[j]);
      const amp=vol*(j===0?.065:j===1?.044:.024);
      const start=t+.065*j;
      const len=dur+2.26+this.rand()*.6;
      for(const i of [-1,1]){
        const pans=i*(j<2?.23:.66)+this.rand()*.19-.09;
        const o=this.oscillator(start,hz,j===0?this.soft:this.bow,amp,this.route(pans,j===0?.25:1.04),Math.min(1.72,dur*.4)+this.rand()*.34,len,i*(3.6+this.rand()*2),0);
        o.detune.linearRampToValueAtTime(i*(1.7+3*this.rand()),start+len*.48);
        o.detune.linearRampToValueAtTime(i*6.2,start+len);
      }
    }
  }
  key(note,t,v=.63,pan=0){
    const hz=NOTE(note),out=this.route(pan,1.16);
    const dur=cap(5.2-((note-60)*.071),2.31,6.4);
    this.oscillator(t,hz,this.felt,.163*v,out,.012,dur,-1.4);
    this.oscillator(t+.002,hz,this.soft,.087*v,out,.018,dur*.8,2.8);
    this.oscillator(t,hz*2.007,null,.038*v,out,.008,1.68,1.1);
    this.oscillator(t+.004,hz*3.012,null,.025*v,out,.004,.72);
    this.oscillator(t,hz*4.021,null,.012*v,out,.004,.38);
    this.tap(t,hz*2.12,.039*v,.038,pan,3);
  }
  glass(note,t,v=.4,pan=.18){
    const hz=NOTE(note),out=this.route(pan,1.35);
    for(const [mul,amt,len] of [[1,.12,4.41],[2.009,.044,2.9],[3.026,.019,1.76],[4.882,.011,1.38]]){
      this.oscillator(t,hz*mul,null,amt*v,out,.018,len,this.rand()-.5);
    }
  }
  boom(t,gain=.59){
    const o=this.oscillator(t,93,this.soft,.275*gain,this.route(0,.66),.026,4.3);
    o.frequency.exponentialRampToValueAtTime(44,t+.326);
    o.frequency.exponentialRampToValueAtTime(33,t+2.31);
    this.tap(t,78,gain*.61,2.3,0,.59);
  }
  tap(t,hz,amp,len,pan,q=2){
    const c=this.ctx,src=c.createBufferSource();
    src.buffer=this.noise;
    const out=this.gain(.000001,this.route(pan,.51));
    const filter=c.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
    src.connect(filter);filter.connect(out);
    out.gain.setValueAtTime(.000001,t);
    out.gain.linearRampToValueAtTime(amp,t+Math.min(.12,len*.1));
    out.gain.exponentialRampToValueAtTime(.000001,t+len);
    src.start(t,this.rand()*1.5);src.stop(t+len+.04);this.remember(src);
  }
  event(item,at){
    const [,kind,...args]=item;
    if(kind==='key')this.key(args[0],at,args[1],args[2]);
    else if(kind==='pad')this.pad(args[0],at,args[1],args[2]);
    else if(kind==='glass')this.glass(args[0],at,args[1],args[2]);
    else if(kind==='boom')this.boom(at,args[0]);
    else if(kind==='tap')this.tap(at,...args);
  }
}
function composition(){
  const cues=[],random=randomSource(66);
  const bars=[0,4,8,13,18,23,28,33,38,42.5,46];
  const chords=[0,0,1,3,2,4,5,3,8,9];
  for(let i=0;i<10;i++){
    const at=bars[i],len=bars[i+1]-at,notes=HARMONY[chords[i]];
    cues.push([at,'pad',i===0?notes.slice(0,3):notes,len,[.49,.59,.68,.74,.89,.93,1,.93,.92,.64][i]]);
    if(i!==1&&i!==3)cues.push([at+.01,'boom',i<2?.58:i<9?.29:.18]);
    if(i>=4&&i<=8){
      for(let j=0;j<8;j++){
        const seq=[1,2,3,5,4,2,3,4][j];
        const note=notes[seq]+(j===7?12:0);
        cues.push([at+j*(len/8)+.02,'key',note,.235+random()*.084,(j%2?1:-1)*.39]);
      }
    }
  }
  KEYS.forEach(([at,n,v])=>cues.push([at,'key',n,v,random()*.34-.17]));
  for(let i=0;i<123;i++){
    const at=7.7+random()*9.81;
    cues.push([at,'tap',870+random()*3890,.028+random()*.051,.046+random()*.22,random()*1.9-.95,2+random()*9]);
  }
  for(const [at,n,v] of [[8.03,83,.14],[11,78,.19],[14.07,81,.23],[18.02,86,.38],[28.02,90,.245],[32,81,.235],[36.56,86,.18],[38.03,93,.24],[40,86,.32],[42,81,.23],[43.98,86,.26]])cues.push([at,'glass',n,v,random()*.82-.41]);
  cues.push([9.65,'tap',92,.53,3.7,-.26,.53],[15.34,'tap',69,.55,4.81,.38,.631]);
  return cues.sort((a,b)=>a[0]-b[0]);
}
class Score {
  constructor(){
    this.enabled=false;this.music=composition();this.nextTime=0;this.idleStep=0;this.playhead=-1;
    this.sceneTime=0; this.lastAir=-1;this.lastNote=-2;
  }
  async toggle(){
    this.enabled=!this.enabled;
    if(!this.ctx){
      this.ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
      this.band=new Instruments(this.ctx);this.playhead=-1;
    }
    if(this.enabled){
      await this.ctx.resume();this.nextTime=0;
      if(cinema){this.band.master.gain.setTargetAtTime(.0001,this.ctx.currentTime,.04);return}
      this.band.master.gain.setTargetAtTime(.72,this.ctx.currentTime,.38);
      this.band.glass(74,this.ctx.currentTime+.019,.31,-.22);
      this.band.glass(81,this.ctx.currentTime+.198,.165,.24);
    }else{
      this.band.master.gain.setTargetAtTime(0,this.ctx.currentTime,.053);
      setTimeout(()=>{if(!this.enabled)this.ctx.suspend();},390);
    }
  }
  visibility(active){if(this.ctx&&this.enabled){if(active)this.ctx.resume();else this.ctx.suspend();}}
  fly(down){
    if(!this.enabled)return;
    const t=this.ctx.currentTime;
    this.band.tap(t+.09,216,.48,3.3,-.13,.84);
    this.band.tap(t+.85,672,.16,2.26,.13,.62);
    this.band.glass(down?62:69,t+.21,.21);
    this.band.glass(down?54:78,t+1.83,.28);
  }
  water(i,p){
    if(!this.enabled)return;
    const t=this.ctx.currentTime;
    this.band.tap(t+.003,824,.12,.26,1.3*(p-.5));
    this.band.glass([59,62,64,66,69,71,74][i],t+.022,.377,1.3*(p-.5));
  }
  rainroll(){
    if(!this.enabled)return;
    this.band.tap(this.ctx.currentTime+.37,88,.626,4.24,-.41,.59);
  }
  update(age,light,dt,playing,shore=0,rain=0){
    if(!this.enabled||!this.ctx)return;
    const pos=age*46,now=this.ctx.currentTime;
    this.sceneTime+=dt;
    if(now-this.lastAir>.066){this.band.air(age*(1-rain)+rain*.262,this.sceneTime,now,shore);this.lastAir=now;}
    if(playing){
      if(this.playhead<0||Math.abs(pos-this.playhead)>.52){
        this.pointer=0;
        while(this.pointer<this.music.length&&this.music[this.pointer][0]<pos-.092)this.pointer++;
        if(pos>.2)this.band.pad(HARMONY[Math.min(9,Math.floor(pos*.217))],now+.01,2.7,.47);
      }
      while(this.pointer<this.music.length&&this.music[this.pointer][0]<pos+.19){
        const event=this.music[this.pointer++];
        this.band.event(event,now+Math.max(.01,event[0]-pos));
      }
      this.playhead=pos;this.nextTime=now+2.9;return;
    }
    this.playhead=-1;
    if(now<this.nextTime)return;
    const idx=(Math.floor(age*3.99)*2+Math.floor(this.idleStep/4)%2)%10;
    const chord=HARMONY[idx];
    const i=this.idleStep%4;
    if(i===0)this.band.pad(chord,now+.06,6.7,.58);
    if(i!==2||age>.6){
      const n=chord[[4,5,3,2][i]]+((this.idleStep%7===0)?12:0);
      this.band.key(n,now+.09,.24+age*.055,i%2===0?-.22:.22);
      if(light==='night'&&i===0)this.band.glass(n+12,now+.36,.14,.37);
    }
    if(age>.17&&age<.374){
      for(let k=0;k<16;k++)this.band.tap(now+k*.086,1560+2600*this.band.rand(),.047,.18,this.band.rand()*1.8-.9,4);
    }
    this.idleStep++;this.nextTime=now+[1.45,1.8,1.54,1.77][i];
  }
  touch(i,v=.34){
    if(!this.enabled||!this.ctx||this.ctx.currentTime-this.lastNote<.092)return;
    this.lastNote=this.ctx.currentTime;
    this.band.glass([62,64,66,69,71,74,76,81][Math.floor(i)%8],this.lastNote+.009,v);
  }
  chime(i){
    if(!this.enabled||!this.ctx||this.playhead>=0)return;
    this.touch(i,.31);
  }
}
