// Strokes live in a 1024 x 540 drawing space. Each collected point keeps its
// position and pressure. Smoothing happens on both the pen pad and the globe.
let sketch=null,penMap=null,editInInk=false;
const PEN_W=1024,PEN_H=540;
function samplePen(stroke){
  const v=stroke.pts;
  if(v.length<3)return v;
  const out=[v[0]];
  const half=(a,b)=>a.map((x,i)=>(x+b[i])*.5);
  for(let i=1;i<v.length-1;i++){
    const a=out[out.length-1],b=v[i],c=i===v.length-2?v[i+1]:half(b,v[i+1]);
    const n=cap(Math.ceil((Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1]))/4),2,40);
    for(let j=1;j<=n;j++){
      const u=j/n;
      out.push(a.map((x,k)=>x*(1-u)*(1-u)+2*b[k]*u*(1-u)+c[k]*u*u));
    }
  }
  return out;
}
function penRun(ctx,points,width,color){
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.strokeStyle=ctx.fillStyle=color;
  if(points.length===1){
    const [x,y,m]=points[0];
    ctx.beginPath();ctx.arc(x,y,m*.005*width,0,TAU);ctx.fill();return;
  }
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    ctx.lineWidth=(a[2]+b[2])*.005*width;
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  }
}
function showPen(el,lines,color='#ffe0ab'){
  const g=el.getContext('2d');
  g.clearRect(0,0,el.width,el.height);
  g.save();g.scale(el.width/PEN_W,el.height/PEN_H);
  for(const line of lines)penRun(g,samplePen(line),line.width,color);
  g.restore();
}
function penRelief(lines){
  const mask=document.createElement('canvas'),when=document.createElement('canvas');
  mask.width=1536;mask.height=812;
  when.width=PEN_W;when.height=PEN_H;
  const brush=mask.getContext('2d'),clock=when.getContext('2d');
  brush.scale(mask.width/PEN_W,mask.height/PEN_H);
  const traces=lines.map(line=>({w:line.width,path:samplePen(line)}));
  const gap=24;
  let minX=PEN_W,maxX=0,minY=PEN_H,maxY=0,total=0;
  for(const line of traces){
    const path=line.path;
    line.dist=[total];
    for(let i=0;i<path.length;i++){
      const p=path[i],r=line.w*.005*p[2];
      minX=Math.min(minX,p[0]-r);maxX=Math.max(maxX,p[0]+r);
      minY=Math.min(minY,p[1]-r);maxY=Math.max(maxY,p[1]+r);
      if(i){
        total+=Math.hypot(p[0]-path[i-1][0],p[1]-path[i-1][1]);
        line.dist.push(total);
      }
    }
    total+=gap;
  }
  const scale=Math.min(1.62,835/(maxX-minX),446/(maxY-minY));
  for(const g of [brush,clock]){
    g.translate(PEN_W*.5,PEN_H*.5);
    g.scale(scale,scale);
    g.translate(-.5*(minX+maxX),-.5*(minY+maxY));
  }
  // The extra texture is a map of arc length, so a film can light the islands in
  // real writing order, even across pen lifts. Retain earlier ink at crossings.
  clock.globalCompositeOperation='destination-over';
  for(const {w,path,dist} of traces){
    penRun(brush,path,w,'white');
    for(let i=0;i<path.length;i++){
      const a=path[i],t=Math.round(4+244*dist[i]/total);
      const paint='rgb('+t+',0,0)';
      penRun(clock,i?[path[i-1],a]:[a],w+13/scale,paint);
    }
  }
  clock.resetTransform();
  clock.fillStyle='black';clock.fillRect(0,0,PEN_W,PEN_H);
  penMap=when;space.image('inkClock',when);
  brush.resetTransform();
  return reliefMask(mask,435);
}
function activateInk(art){
  sketch=art;S.hand=art?1:0;editInInk=!!art;
  if(art){
    showPen($('#penSign'),art);
    return penRelief(art);
  }
  if(penMap){
    space.discard(space.maps.inkClock);penMap=null;
    space.maps.inkClock=space.tex(1,1,new Uint8Array(4));
  }
  return null;
}
function inkMode(){
  $('.nameBox').hidden=editInInk;$('#inkView').hidden=!editInInk;
  $('#raise span').textContent=editInInk?'编辑笔迹':name?'重新造岛':'升起群岛';
  $('#penOpen span').textContent=sketch?'续画':'手绘';
  $('#nameProse').innerHTML=editInInk?'你的每一笔都成了海岸。<br>灯火会沿着笔迹亮起来。':'在海上写一个名字。<br>白天是群岛，入夜是灯火。';
}
function tinyWhale(){
  // A single sweep for the back and tail, then a smile, fin and two drops.
  const work=[
    [22,'M 151,273 C 158,170 269,130 391,148 C 500,161 555,245 670,224 Q 716,216 743,180 Q 685,178 667,104 Q 739,97 768,144 Q 801,85 886,88 Q 860,164 799,182 C 769,345 614,421 414,414 C 267,410 145,373 151,273 Z'],
    [21,'M 172,324 Q 239,362 295,315'],
    [36,'M 304,246 L 305,247'],
    [20,'M 436,293 Q 472,370 572,322'],
    [19,'M 314,103 Q 307,52 252,48'],
    [19,'M 359,103 Q 370,60 416,67'],
    [15,'M 259,471 C 322,442 353,498 421,471 C 478,445 517,502 588,470'],
    [15,'M 669,435 Q 710,462 769,434']
  ];
  return work.map(([width,d])=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg','path');
    node.setAttribute('d',d);
    const len=node.getTotalLength(),n=Math.ceil(len/6),pts=[];
    for(let i=0;i<=n;i++){
      const p=node.getPointAtLength(len*i/n);
      pts.push([Math.round(p.x),Math.round(p.y),Math.round(98+8*Math.sin(i/n*TAU))]);
    }
    return {width,pts};
  });
}
let openSketch;
function wirePen(){
  const field=$('#paper'),dialog=$('#drawing'),before=[],after=[];
  let lines=[],current=null,width=24,activeId=null,raf=null;
  const redraw=()=>{
    if(raf)cancelAnimationFrame(raf);raf=null;
    showPen(field,lines);
    $('#emptyPaper').hidden=!!lines.length;
    $('#inkClear').disabled=$('#inkCommit').disabled=!lines.length;
    $('#penUndo').disabled=!before.length;$('#penRedo').disabled=!after.length;
  };
  const save=next=>{before.push(lines);after.length=0;lines=next;};
  function swap(back){
    const from=back?before:after,to=back?after:before;
    if(!from.length||current)return;
    to.push(lines);lines=from.pop();redraw();
  }
  openSketch=()=>{
    lines=sketch?sketch.slice():[];before.length=after.length=0;current=null;activeId=null;
    finishReveal();openDialog('#drawing');redraw();
  };
  $('#penOpen').onclick=$('#resumeInk').onclick=openSketch;
  $('#penText').onclick=()=>{editInInk=false;inkMode();layout();$('#word').focus({preventScroll:true})};
  $('#penUndo').onclick=()=>swap(true);$('#penRedo').onclick=()=>swap(false);
  $('#inkClear').onclick=()=>{if(!current){save([]);redraw()}};
  $('#whale').onclick=()=>{if(!current){save(tinyWhale());redraw();score.touch(4,.4)}};
  $('#inkCommit').onclick=()=>{
    if(!lines.length)return;
    dialog.close();newText('手绘群岛',lines);
  };
  all('[data-pen]').forEach(button=>button.onclick=()=>{
    width=Number(button.dataset.pen);
    all('[data-pen]').forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
  });
  function append(e){
    const r=field.getBoundingClientRect();
    const x=cap(Math.round((e.clientX-r.left)*PEN_W/r.width),0,PEN_W);
    const y=cap(Math.round((e.clientY-r.top)*PEN_H/r.height),0,PEN_H);
    const pts=current.pts,last=pts.at(-1);
    const pressure=e.pointerType==='pen'?Math.round(64+e.pressure*79):100;
    if(last&&Math.hypot(last[0]-x,last[1]-y)<2)return;
    pts.push([x,y,pressure]);
    if(!raf)raf=requestAnimationFrame(redraw);
  }
  field.onpointerdown=e=>{
    if(e.button!==0||current)return;
    field.setPointerCapture(e.pointerId);activeId=e.pointerId;
    current={width,pts:[]};save([...lines,current]);append(e);
    score.touch(cap(Math.floor(current.pts[0][0]/PEN_W*7),0,6),.24);
  };
  field.onpointermove=e=>{
    if(!current||activeId!==e.pointerId)return;
    const more=e.getCoalescedEvents?.();
    if(more?.length)for(const a of more)append(a);else append(e);
  };
  field.onlostpointercapture=field.onpointerup=field.onpointercancel=e=>{
    if(activeId!==e.pointerId||!current)return;
    if(e.type==='pointerup')append(e);
    current=null;activeId=null;redraw();
  };
  dialog.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();swap(!e.shiftKey)}
  });
  dialog.addEventListener('close',()=>{
    if(raf)cancelAnimationFrame(raf);
    raf=null;before.length=after.length=0;lines=[];current=null;activeId=null;
    field.getContext('2d').clearRect(0,0,field.width,field.height);
  });
}
