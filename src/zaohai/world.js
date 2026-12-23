const TAU=Math.PI*2;
const cap=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
const mix=(a,b,x)=>a+(b-a)*x;
function smooth(a,b,x){x=cap((x-a)/(b-a));return x*x*(3-2*x)}
function norm(p){const d=Math.hypot(...p);return p.map(a=>a/d)}
function rotXY(x,y,a){let c=Math.cos(a),s=Math.sin(a);return [x*c-y*s,y*c+x*s]}
function localize([x,y,z],[yaw,pitch,roll]){
  [x,y]=rotXY(x,y,-roll); [y,z]=rotXY(y,z,pitch); [x,z]=rotXY(x,z,yaw);return [x,y,z];
}
function viewize([x,y,z],[yaw,pitch,roll]){
  [x,z]=rotXY(x,z,-yaw); [y,z]=rotXY(y,z,-pitch); [x,y]=rotXY(x,y,roll);return [x,y,z];
}
const textMatrix=angles=>[[1,0,0],[0,1,0],[0,0,1]].flatMap(p=>viewize(p,angles));
const cut=(s,n)=>Array.from(s).slice(0,n).join('');
function lettering(text){
  const w=1536,h=812;
  const mask=document.createElement('canvas');
  mask.width=w;mask.height=h;
  const brush=mask.getContext('2d');
  const chars=Array.from(text);
  const latin=/^[\x20-\x7e]+$/.test(text);
  const weight=latin?'600':'400';
  const family=latin?'"Avenir Next",Helvetica,Arial,sans-serif':'"Xingkai SC","Kaiti SC","STKaiti","KaiTi","Songti SC","STSong","Noto Serif CJK SC",serif';
  const setFont=size=>{brush.font=weight+' '+size+'px '+family};
  setFont(512);
  brush.textBaseline='alphabetic';brush.textAlign='left';
  const gap=latin?.048:.085;
  let width=chars.reduce((x,c)=>x+brush.measureText(c).width,0)+Math.max(0,chars.length-1)*gap*512;
  let size=Math.floor(512*Math.min((latin?1200:1335)/width,1.35));
  setFont(size);
  brush.fillStyle=brush.strokeStyle='white';brush.lineJoin='round';
  brush.lineWidth=Math.max(4,size*(latin?.006:.016));
  const m=brush.measureText(text);
  const y=h*.5+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5;
  let x=(w-width*size/512)*.5;
  for(const ch of chars){
    brush.fillText(ch,x,y);brush.strokeText(ch,x,y);x+=brush.measureText(ch).width+size*gap;
  }
  return reliefMask(mask,size);
}
function reliefMask(mask,size){
  const paper=document.createElement('canvas'),w=mask.width,h=mask.height;
  paper.width=w;paper.height=h;
  const brush=mask.getContext('2d');
  const ctx=paper.getContext('2d');
  ctx.fillStyle='black';ctx.fillRect(0,0,w,h);
  for(const [color,sigma] of [['#f00',0],['#0f0',Math.max(3.6,size*.014)],['#00f',size*.045]]){
    brush.globalCompositeOperation='source-in';
    brush.fillStyle=color;brush.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    ctx.filter=sigma?'blur('+sigma+'px)':'none';
    ctx.drawImage(mask,0,0);
  }
  return paper;
}

// Geodesic brushes. Strokes are kept in globe coordinates for deterministic undo,
// replay and the downloadable, self-contained copy of a world.
class Atlas {
  static W=2048;
  constructor(space){
    this.space=space;
    this.history=[];this.future=[];this.pending=null;
    this.texels=null;this.dirty=false;
    const W=Atlas.W,H=W/2;
    this.cl=new Float64Array(W);this.sl=new Float64Array(W);
    this.sy=new Float64Array(H);this.cy=new Float64Array(H);
    for(let i=0;i<W;i++){
      const rad=TAU*((i+.5)/W-.5);
      this.cl[i]=Math.cos(rad); this.sl[i]=Math.sin(rad);
    }
    for(let i=0;i<H;i++){
      const rad=Math.PI*((i+.5)/H-.5);
      this.sy[i]=Math.sin(rad);this.cy[i]=Math.cos(rad);
    }
  }
  allocate(){
    if(this.texels) return;
    const W=Atlas.W;
    const data=this.texels=new Uint8Array(W*W*2);
    this.space.discard(this.space.maps.paint);
    this.space.maps.paint=this.space.tex(W,W/2,data,true,true);
  }
  begin(mode,radius,p){
    this.finish();
    this.pending={mode,radius,points:[]};
    this.last=null;
    this.allocate();this.add(p);
  }
  add(p){
    if(!this.pending)return;
    const record=this.pending;
    const f=this.last;
    if(f){
      const dist=Math.hypot(p[0]-f[0],p[1]-f[1],p[2]-f[2]);
      if(dist<record.radius*.09)return;
      if(dist>.6) this.last=null;
    }
    const u=Math.round((Math.atan2(p[0],p[2])/TAU+.5)*65535);
    const v=Math.round((Math.asin(cap(p[1],-1,1))/Math.PI+.5)*65535);
    const q=this.coord(u,v);
    if(this.last==null&&record.points.length)record.points.push(-1,-1);
    record.points.push(u,v);
    this.connect(this.last,q,record);
    this.last=q;
  }
  coord(u,v){
    const x=(u/65535-.5)*TAU,y=(v/65535-.5)*Math.PI;
    return [Math.cos(y)*Math.sin(x),Math.sin(y),Math.cos(y)*Math.cos(x)];
  }
  connect(a,b,record){
    if(a){
      const d=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      const n=Math.ceil(d/(record.radius*.35));
      for(let i=1;i<n;i++)this.stamp(norm(a.map((v,j)=>mix(v,b[j],i/n))),record);
    }
    this.stamp(b,record);
  }
  stamp([cx,cy,cz],{radius:r,mode}){
    const pixels=this.texels;
    const factor=Atlas.W/TAU,W=Atlas.W,H=W/2;
    const y0=H/2+Math.asin(cap(cy,-1,1))*factor;
    const x0=W/2+Math.atan2(cx,cz)*factor;
    const radius=r*factor+1,cosR=Math.cos(r),lat0=Math.hypot(cx,cz);
    const light=mode==='lamp',erasing=mode==='erase',lower=mode==='sea';
    const lo=Math.max(0,Math.floor(y0-radius)),hi=Math.min(H-1,Math.ceil(y0+radius));
    this.row1=Math.min(this.row1??H,lo);this.row2=Math.max(this.row2??0,hi);
    for(let y=lo;y<=hi;y++){
      const dy=this.sy[y]*cy,cosLat=this.cy[y],den=lat0*cosLat;
      if(den+dy<cosR)continue;
      const span=(cosR-dy<=-den)?W/2:Math.ceil(Math.acos(cap((cosR-dy)/Math.max(1e-11,den),-1,1))*factor+1);
      const left=Math.floor(x0-span),right=Math.min(left+W,Math.ceil(x0+span));
      for(let i=left;i<right;i++){
        const x=i&(W-1);
        const z=cosLat*(this.sl[x]*cx+this.cl[x]*cz)+dy;
        if(z<=cosR)continue;
        const t=cap((z-cosR)/(1-cosR));
        const k=(y*W+x)*4;
        let str=t*t*(3-2*t);
        if(light){pixels[k+2]=Math.max(pixels[k+2],Math.round(255*str));continue}
        if(erasing){
          pixels[k+2]=Math.round(pixels[k+2]*(1-str));
          pixels[k+3]=Math.round(pixels[k+3]*(1-str)); continue;
        }
        let val=lower?(94-27*t):(143+48*t);
        if(lower)pixels[k+2]=Math.round(pixels[k+2]*(1-str));
        const old=pixels[k+3]/255;
        if(old>0&&((lower&&pixels[k]<115)||(!lower&&pixels[k]>128))){
          pixels[k]=Math.round(lower?Math.min(pixels[k],val):Math.max(pixels[k],val));
          pixels[k+3]=Math.max(pixels[k+3],Math.round(str*255));
        }else{
          const a=str+old*(1-str);
          pixels[k]=Math.round((pixels[k]*old*(1-str)+val*str)/a);
          pixels[k+3]=Math.round(255*a);
        }
      }
    }
    this.dirty=true;
  }
  upload(){
    if(!this.dirty||!this.texels)return;
    const gl=this.space.gl,tex=this.space.maps.paint,W=Atlas.W;
    const y=this.row1??0,h=(this.row2??(W/2-1))-y+1;
    gl.bindTexture(tex.target,tex.id);
    gl.texSubImage2D(tex.target,0,0,y,W,h,gl.RGBA,gl.UNSIGNED_BYTE,this.texels,y*W*4);
    gl.generateMipmap(tex.target);
    this.row1=null;this.row2=null;this.dirty=false;
  }
  finish(){
    if(!this.pending)return;
    if(this.pending.points.length>0){this.history.push(this.pending);this.future=[];}
    this.pending=null;this.last=null;
  }
  redraw(){
    this.allocate();this.texels.fill(0);
    for(const stroke of this.history){
      let last=null;
      for(let i=0;i<stroke.points.length;i+=2){
        if(stroke.points[i]<0){last=null; continue;}
        const p=this.coord(stroke.points[i],stroke.points[i+1]);
        this.connect(last,p,stroke); last=p;
      }
    }
    this.row1=0;this.row2=Atlas.W/2-1;
    this.dirty=true;this.upload();
  }
  undo(redo=false){
    this.finish();
    const [src,dst]=redo?[this.future,this.history]:[this.history,this.future];
    if(src.length===0)return;
    dst.push(src.pop());this.redraw();
  }
}
