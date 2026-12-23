// A small ISO BMFF writer for one AVC stream and one AAC-LC stream.
// Both streams have a constant sample period. Limit work to a 46-second movie
// so the size fields and both media offsets fit in a single unsigned word.
function packageFilm(video,audio,width,height,fps){
  const u8=(...n)=>Uint8Array.from(n);
  const ascii=s=>u8(...Array.from(s,x=>x.charCodeAt(0)));
  const zeros=n=>new Uint8Array(n);
  const int16=x=>u8(x>>>8,x);
  const int24=x=>u8(x>>>16,x>>>8,x);
  const int32=(...args)=>{
    const dest=new Uint8Array(4*args.length),view=new DataView(dest.buffer);
    args.forEach((x,i)=>view.setUint32(i*4,x));
    return dest;
  };
  const join=(...parts)=>{
    const out=new Uint8Array(parts.reduce((a,p)=>a+p.length,0));
    let n=0;
    for(const part of parts){out.set(part,n);n+=part.length}
    return out;
  };
  const box=(tag,...parts)=>join(int32(8+parts.reduce((a,p)=>a+p.length,0)),ascii(tag),...parts);
  const full=(tag,flags,...parts)=>box(tag,int32(flags),...parts);
  const unity=int32(65536,0,0,0,65536,0,0,0,1073741824);
  const dur=46000;
  const ftyp=box('ftyp',ascii('isom'),int32(512),ascii('isomiso2avc1mp41'));
  const mvhd=full('mvhd',0,int32(0,0,1000,dur,65536),int16(256),zeros(10),unity,zeros(24),int32(3));
  const dinf=box('dinf',full('dref',0,int32(1),full('url ',1)));
  const header=join(zeros(6),int16(1));
  const avc=box('avc1',header,zeros(16),int16(width),int16(height),int32(72*65536,72*65536,0),int16(1),zeros(32),int16(24),int16(65535),box('avcC',video.extra));
  const desc=(tag,...parts)=>{
    const data=join(...parts);
    if(data.length>127)throw new Error('Audio descriptor too large');
    return join(u8(tag,data.length),data);
  };
  const spec=desc(5,audio.extra||u8(0x11,0x90));
  const decoder=desc(4,u8(0x40,0x15),int24(4096),int32(256000,192000),spec);
  const esds=full('esds',0,desc(3,int16(2),u8(0),decoder,desc(6,u8(2))));
  const aac=box('mp4a',header,zeros(8),int16(2),int16(16),int32(0,48000*65536),esds);
  // AAC packets are 1024 samples long. The macOS encoder timestamp starts
  // at zero but includes 2112 initial samples and trailing padding. For encoders
  // reporting negative timestamps, use the timestamp directly.
  const needed=46*48000;
  const pad=audio.packets.length*1024-needed;
  const priming=cap(Math.max(0,Math.round(-audio.times[0]*.048))||(pad===3840?2112:pad===1792?1024:0),0,Math.max(0,pad));
  const audioLength=Math.min(needed+priming,audio.packets.length*1024);
  audio.packets=audio.packets.slice(0,Math.ceil(audioLength/1024));
  const sizes=track=>track.packets.map(x=>x.byteLength);
  function track(data,isVideo,offset){
    const id=isVideo?1:2;
    const period=isVideo?1000:1024,timescale=isVideo?1000*fps:48000;
    const count=data.packets.length;
    const tkhd=full('tkhd',7,int32(0,0,id,0,dur),zeros(8),int32(0),int16(isVideo?0:256),int16(0),unity,int32(isVideo?width*65536:0,isVideo?height*65536:0));
    const mdhd=full('mdhd',0,int32(0,0,timescale,isVideo?count*period:audioLength),int16(0x55c4),int16(0));
    const kind=isVideo?'vide':'soun';
    const hdlr=full('hdlr',0,int32(0),ascii(kind),zeros(12),ascii(isVideo?'VideoHandler':'SoundHandler'),u8(0));
    const media=isVideo?full('vmhd',1,zeros(8)):full('smhd',0,zeros(4));
    const stsd=full('stsd',0,int32(1),isVideo?avc:aac);
    const stts=full('stts',0,!isVideo&&audioLength%period?int32(2,count-1,period,1,audioLength%period):int32(1,count,period));
    // Some encoders still return reordered frames in realtime mode.
    let ctts=zeros(0);
    if(isVideo){
      const offsets=data.times.map((v,i)=>(Math.round(v*fps/1e6)-i)*period);
      if(offsets.some(n=>n!==0))ctts=full('ctts',0x01000000,int32(count,...offsets.flatMap(n=>[1,n])));
    }
    const sync=isVideo?full('stss',0,int32(data.keys.length,...data.keys)):zeros(0);
    const stsc=full('stsc',0,int32(1,1,count,1));
    const stsz=full('stsz',0,int32(0,count,...sizes(data)));
    const stco=full('stco',0,int32(1,offset));
    const stbl=box('stbl',stsd,stts,ctts,sync,stsc,stsz,stco);
    const edit=!isVideo&&priming?box('edts',full('elst',0,int32(1,dur,priming,65536))):zeros(0);
    return box('trak',tkhd,edit,box('mdia',mdhd,hdlr,box('minf',media,dinf,stbl)));
  }
  const length=data=>sizes(data).reduce((n,k)=>n+k,0);
  const vBytes=length(video),aBytes=length(audio);
  const movie=start=>box('moov',mvhd,track(video,true,start),track(audio,false,start+vBytes));
  const moov=movie(ftyp.length+movie(0).length+8);
  const mdat=join(int32(8+vBytes+aBytes),ascii('mdat'));
  return new Blob([ftyp,moov,mdat,...video.packets,...audio.packets],{type:'video/mp4'});
}
function filmStream(){
  const data={packets:[],keys:[],times:[],extra:null,failure:null};
  data.output=(chunk,meta)=>{
    const bytes=new Uint8Array(chunk.byteLength);
    chunk.copyTo(bytes);
    data.packets.push(bytes);data.times.push(chunk.timestamp);
    if(chunk.type==='key')data.keys.push(data.packets.length);
    if(meta?.decoderConfig?.description)data.extra=new Uint8Array(meta.decoderConfig.description).slice();
  };
  data.error=e=>{data.failure=e};
  return data;
}
const aacConfig={codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:192000};
async function encodingProfile(){
  if(!window.VideoEncoder||!window.VideoFrame||!window.AudioEncoder||!window.AudioData||!window.OfflineAudioContext)return null;
  try{
    if(!(await AudioEncoder.isConfigSupported(aacConfig)).supported)return null;
    for(const hd of (coarse?[false]:[true,false])){
      const config={codec:hd?'avc1.640028':'avc1.42E01F',avc:{format:'avc'},width:hd?1920:1280,height:hd?1080:720,framerate:30,bitrate:hd?14800000:7950000,latencyMode:'realtime'};
      if((await VideoEncoder.isConfigSupported(config)).supported)return config;
    }
  }catch(_){}
  return null;
}
const nextTurn=()=>new Promise(r=>setTimeout(r,0));
function checkExport(job,stream){
  if(job.cancelled)throw new DOMException('Cancelled','AbortError');
  if(stream.failure)throw stream.failure;
}
async function encodeSound(tracks,job){
  const data=filmStream();
  const encoder=new AudioEncoder(data);
  try{
    encoder.configure(aacConfig);
    const left=tracks.getChannelData(0),right=tracks.getChannelData(1);
    for(let i=0;i<tracks.length;i+=1024){
      checkExport(job,data);
      const frames=Math.min(1024,tracks.length-i);
      const samples=new Float32Array(frames*2);
      for(let k=0;k<frames;k++){
        samples[k]=left[i+k]*1.82;samples[k+frames]=right[i+k]*1.82;
      }
      const block=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:frames,numberOfChannels:2,timestamp:Math.round(i*1e6/48000),data:samples});
      encoder.encode(block);block.close();
      if(encoder.encodeQueueSize>36)await nextTurn();
    }
    await encoder.flush();checkExport(job,data);
    if(data.packets.length<2156)throw new Error('Audio track incomplete');
    return data;
  }finally{if(encoder.state!=='closed')encoder.close()}
}
async function encodeMovie(config,job,report){
  const {width,height,framerate:fps}=config;
  const audioTask=soundtrack().then(buf=>encodeSound(buf,job)).catch(error=>{job.audioError=error});
  const film=planFilm({width,height,scale:1,personal:true,forExport:true});
  const video=filmStream();
  const encoder=new VideoEncoder(video);
  try{
    encoder.configure(config);
    const frames=fps*46;
    const micros=i=>Math.round(i*1e6/fps);
    let last=performance.now();
    for(let i=0;i<frames;i++){
      checkExport(job,video);
      if(job.audioError)throw job.audioError;
      while(encoder.encodeQueueSize>5){await nextTurn();checkExport(job,video)}
      const plate=film.frameAt(i/fps);
      const frame=new VideoFrame(plate,{timestamp:micros(i),duration:micros(i+1)-micros(i),alpha:'discard'});
      encoder.encode(frame,{keyFrame:i%(fps*2)===0});frame.close();
      if(performance.now()-last>76||i===0||i===frames-1){
        last=performance.now();report((i+1)/frames,plate);
        await nextTurn();
      }
    }
    await encoder.flush();checkExport(job,video);
    if(video.packets.length!==frames||!video.extra)throw new Error('Video track incomplete');
    const sound=await audioTask;
    if(job.audioError)throw job.audioError;
    checkExport(job,video);
    return packageFilm(video,sound,width,height,fps);
  }finally{
    if(encoder.state!=='closed')encoder.close();
    film.plate.width=film.plate.height=1;
  }
}
