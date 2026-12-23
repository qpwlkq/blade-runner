// Minimal full-screen WebGL2 pipeline. Every resource is local to this file.
class Space {
  constructor(canvas) {
    this.canvas=canvas;
    const gl=this.gl=canvas.getContext('webgl2',{alpha:false, antialias:false, depth:false, stencil:false, preserveDrawingBuffer:false, powerPreference:'high-performance'});
    if(!gl) throw new Error("WebGL 2");
    this.w=0; this.h=0;
    this.atlasSize=matchMedia('(pointer:coarse)').matches||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096?2048:4096;
    this.bloom=[]; this.maps={}; this.hdr=!!gl.getExtension('EXT_color_buffer_float')&&!!gl.getExtension('OES_texture_float_linear');
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const vs=gl.createShader(gl.VERTEX_SHADER);
    const mesh=gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(mesh,SL.profileVert);gl.compileShader(mesh);
    gl.shaderSource(vs,SL.fullscreen); gl.compileShader(vs);
    this.progs={};
    for(const [name,sections] of Object.entries({terrain:['universe','terrain'],weather:['universe','weather'],chart:['universe','space','surface','chart'],vapor:['universe','vapor'],ridges:['ridges'],profile:['profile'],shore:['universe','shore'],orbit:['universe','space','surface','orbit'],down:['down'],film:['film']})){
      const fs=gl.createShader(gl.FRAGMENT_SHADER);
      const header='#version 300 es\nprecision highp float;\nprecision highp int;\nin vec2 uv;\nout vec4 frag;\n';
      const source=(name==='profile'?header.replace('in vec2 uv;',''):header)+sections.map(n=>SL[n]).join('\n');
      gl.shaderSource(fs,source); gl.compileShader(fs);
      const program=gl.createProgram(); gl.attachShader(program,name==='profile'?mesh:vs); gl.attachShader(program,fs);
      gl.linkProgram(program);this.progs[name]={program,fs,source,locations:[]};
    }
    for(const [name,prog] of Object.entries(this.progs)){
      const {program,fs}=prog;
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
        const message=gl.getShaderInfoLog(fs)+'\n'+gl.getProgramInfoLog(program);
        console.error(name,message);
        let trouble=message.match(/0:(\d+)/);
        if(trouble) console.error(prog.source.split('\n').slice(Number(trouble[1])-4,Number(trouble[1])+3).join('\n'));
        throw new Error(name+' '+message);
      }
      gl.deleteShader(fs);
      const count=gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);
      for(let k=0;k<count;k++){
        const {name:key,type}=gl.getActiveUniform(program,k);
        prog.locations.push({key,type,loc:gl.getUniformLocation(program,key)});
      }
      delete prog.source;
    }
    gl.deleteShader(vs);gl.deleteShader(mesh);
    this.maps.noiseField=this.noise();
    this.maps.paint=this.tex(1,1,new Uint8Array(4),true,false);
    this.maps.glyphs=this.tex(1,1,new Uint8Array(4),false,false);
    this.maps.inkClock=this.tex(1,1,new Uint8Array(4));
  }
  noise(){
    const gl=this.gl, target=gl.TEXTURE_3D, id=gl.createTexture();
    let h=0xc011ab1e|0;
    const b=new Uint8Array(64*64*64*4);
    for(let i=0;i<b.length;i++){
      h^=h<<13; h^=h>>>17; h^=h<<5; b[i]=h&255;
    }
    gl.bindTexture(target,id);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage3D(target,0,gl.RGBA8,64,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,b);
    return {target,id};
  }
  tex(w,h,data,wrap=false,mip=false,hdr=false){
    const gl=this.gl, target=gl.TEXTURE_2D,id=gl.createTexture();
    gl.bindTexture(target,id);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(target,0,hdr?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,data);
    if(data&&mip) gl.generateMipmap(target);
    return {target,id,w,h};
  }
  buffer(w,h,atlas=false,hdr=false){
    const gl=this.gl;
    const tex=this.tex(w,h,null,atlas,atlas,hdr);
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex.id,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error("Framebuffer");
    return {...tex,fb};
  }
  discard(tex){
    if(!tex) return;
    if(tex.fb) this.gl.deleteFramebuffer(tex.fb);
    this.gl.deleteTexture(tex.id);
  }
  draw(name,dst,args){
    const gl=this.gl,{program,locations}=this.progs[name];
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER,dst?.fb||null);
    gl.viewport(0,0,dst?.w||this.w,dst?.h||this.h);
    let unit=0;
    for(let i=0;i<locations.length;i++){
      const {key,loc,type}=locations[i],v=args[key];
      switch(type){
        case gl.SAMPLER_2D:case gl.SAMPLER_3D:
          gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(v.target,v.id);gl.uniform1i(loc,unit++);break;
        case gl.FLOAT:gl.uniform1f(loc,v);break;
        case gl.INT:gl.uniform1i(loc,v);break;
        case gl.FLOAT_VEC2:gl.uniform2fv(loc,v);break;
        case gl.FLOAT_VEC3:gl.uniform3fv(loc,v);break;
        case gl.FLOAT_MAT3:gl.uniformMatrix3fv(loc,false,v);break;
      }
    }
    if(name==='profile'){
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,2*(args.field.w+1),args.field.h-1);
    }else gl.drawArrays(gl.TRIANGLES,0,3);
  }
  build(key){
    const gl=this.gl;
    for(const [id,shader] of [['terrain','terrain'],['clouds','weather']]){
      const w=this.atlasSize;
      if(!this.maps[id]) this.maps[id]=this.buffer(w,w/2,true);
      const tex=this.maps[id];
      this.draw(shader,tex,{noiseField:this.maps.noiseField,seed:key});
      gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.bindTexture(tex.target,tex.id);gl.generateMipmap(tex.target);
    }
    this.key=key;
  }
  image(name,img,mip=true){
    const gl=this.gl;
    this.discard(this.maps[name]);this.maps[name]=this.tex(img.width,img.height,img,false,mip);
  }
  async init(key){
    const sky=new Image();
    sky.src=SKY;
    this.build(key);
    await sky.decode();
    this.image('sky',sky);
  }
  resize(w,h){
    w=Math.max(2,Math.round(w)); h=Math.max(2,Math.round(h));
    if(this.w===w&&this.h===h) return;
    this.w=this.canvas.width=w;this.h=this.canvas.height=h;
    this.discard(this.scene);this.bloom.forEach(tex=>this.discard(tex));
    this.scene=this.buffer(w,h,false,this.hdr);
    this.bloom=Array.from({length:5},(_,i)=>this.buffer(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1))));
  }
  render(s){
    const res=[this.w,this.h],R=s.radius;
    const uniforms={...this.maps,res,seed:this.key,lod:Math.log2(this.atlasSize/(2*Math.PI*R))-.45,...s};
    this.draw(s.coast?'shore':'orbit',this.scene,uniforms);
    let prev=this.scene;
    const args={src:this.scene,fade:s.fade??1,tint:s.tint??0,mist:this.maps.clouds,transition:s.transition??0,flightTime:s.flightTime??0,nightFlight:s.nightFlight??0};
    this.bloom.forEach((tex,i)=>{
      this.draw('down',tex,{src:prev,first:i===0?1:0});
      args['b'+i]=prev=tex;
    });
    this.draw('film',null,args);
  }
}
