import * as T from 'three';

const TAU=2*Math.PI;
const charts=[
  [[[-5,0],[-3,-.25],[-2,1],[0,1.5],[2,.4],[5,-1.1],[1.7,-.65],[-1,-3.05],[-1.3,.1],[-3,-.25],[-3.8,-1.7],[-5,0]], [2,8,3,6,4], [4,[1.5,2.4],3]],
  [[[-5,0],[-4,-1.3],[-2.6,-1.7],[0,-.85],[1.4,.15],[2.8,.55],[4,-.4],[3.4,-1.7],[5.4,-1.5],[4.85,-.25],[4,0.2],[3,1.6],[.5,1.45],[-1.8,1.85],[-4,1.1],[-5,0]],[0,[-3.4,.25],2],[3,[-1,.4], [1,2.7],12,4]],
  [[[.3,2.7],[0,.85],[-2,.55],[-3.4,-.6],[-3.85,-2.1],[-2.42,-2.9],[-.43,-2.12],[0,-1],[.8,-2.52],[2.7,-2.25],[3.75,-.68],[2.85,.69],[1.35,.87],[0,.85]], [3,1,5],[7,1,9],[1,10]]
];
function randomSequence(){
  let state=7217;
  return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
}
function glow(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function sky(ctx,w,h,cx,cy,s){
  const rand=randomSequence();
  ctx.fillStyle='#050506';ctx.fillRect(0,0,w,h);
  glow(ctx,cx,cy,s*.76,'#1e2733');
  glow(ctx,cx+.24*s,cy-.32*s,s*.52,'#162235');
  const gaussian=()=>rand()+rand()+rand()-1.5;
  // A fixed low-resolution fractal dust layer avoids thousands of overlapping alpha gradients.
  const fog=document.createElement('canvas');
  fog.width=Math.min(1280,Math.round(w));fog.height=Math.min(940,Math.round(h));
  const f=fog.getContext('2d'),pixels=f.createImageData(fog.width,fog.height);
  const grid=Float32Array.from({length:65536},rand);
  const at=(x,y)=>grid[(x&255)+((y&255)<<8)];
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y);
    let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
    return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
  }
  for(let j=0;j<fog.height;j++){
    for(let i=0;i<fog.width;i++){
      const x=(i*w/fog.width-cx)/s-.08,y=(j*h/fog.height-cy)/s+.33;
      const dist=y+x*.57-.045*Math.sin(x*13);
      if(Math.abs(dist)>.4)continue;
      const nx=x*13+43,ny=y*13+41;
      let l=0,amp=.5;
      for(let octave=1;octave<=64;octave*=2){
        l+=noise(nx*octave,ny*octave)*amp; amp*=.63;
      }
      const d=dist+(l-.55)*.21,alpha=(.51/(1+d*d*101)+.49/(1+d*d*2600))*Math.max(0,l-.36)**1.45;
      const o=(j*fog.width+i)*4;
      pixels.data[o]=131;pixels.data[o+1]=149;pixels.data[o+2]=180;pixels.data[o+3]=alpha*119;
    }
  }
  f.putImageData(pixels,0,0);
  ctx.drawImage(fog,0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  for(let n=0;n<Math.min(44000,Math.max(14000,w*h*.027));n++){
    const i=rand()*2-1,d=gaussian()*.19;
    const x=n%3?cx+s*(.08+i+d*.42):rand()*w,y=n%3?cy+s*(-.33-i*.57+d+.057*Math.sin(i*13)):rand()*h;
    const b=rand()**7, r=.21+rand()*.52+b*.63;
    ctx.fillStyle='rgba(193,215,245,'+(.10+rand()*.25+b*.57)+')';ctx.fillRect(x,y,r,r);
    if(b>.96)glow(ctx,x,y,r*4,n%3?'#89b8ff4a':'#ffd49951');
    if(b>.997)star(ctx,x,y,r*1.1,n%3);
  }
  ctx.globalCompositeOperation='source-over';
}
function star(ctx,x,y,r,cold){
  ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
  glow(ctx,0,0,r*8,cold?'#95bbff87':'#f399516f');
  glow(ctx,0,0,r*3,cold?'#9dc9ffbe':'#ffb456d1');
  ctx.fillStyle=cold?'#eefaff':'#fff2bd';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
  ctx.fillStyle='#fff8';ctx.beginPath();
  for(let i=0;i<8;i++) {
    const a=TAU*i/8,radius=r*(i%2?.32: i%4?5:4);
    ctx.lineTo(Math.cos(a)*radius,Math.sin(a)*radius);
  }
  ctx.closePath();ctx.fill();ctx.restore();
}
function drawChart(ctx,n,w,h,cx,cy,s){
  const chart=charts[n], anchors=[];
  ctx.save();ctx.translate(cx,cy);ctx.rotate([-.13,-.15,.17][n]);
  const unit=s*.042;
  ctx.strokeStyle='#cbe2ffc9';ctx.shadowColor='#b8d7ff';ctx.shadowBlur=5;ctx.lineWidth=.9;
  for(const path of chart){
    ctx.beginPath();
    path.forEach((p,i)=>{
      const [x,y]=Array.isArray(p)?p:chart[0][p];
      ctx[i?'lineTo':'moveTo'](x*unit,y*unit);
      if(Array.isArray(p))anchors.push([x*unit,y*unit]);
    });
    ctx.stroke();
  }
  ctx.shadowBlur=0;
  anchors.forEach(([x,y],j)=>star(ctx,x,y,Math.max(1.3,Math.min(2.8,s/340))*(j%3?.84:1.45),j!==3));
  ctx.restore();
}

export function createRoof(scene,container) {
  const rand=randomSequence();
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  const root=group(scene), base=group(root,0,-2.88,0),mounting=group(base,0,.47,0),fork=group(mounting,0,1.93,0),tube=group(fork);
  const points=(parent,vs,cs,size)=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(cs,3));
    const m=new T.Points(geo,new T.PointsMaterial({size,vertexColors:true,sizeAttenuation:false}));
    parent.add(m);
  };
  const silver=0xe9f2ff, grey=0x9cabb7,amber=0xff9638, white=0xffffff;
  const dark=new T.MeshBasicMaterial({color:0x080b10,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  const flat=col=>new T.MeshBasicMaterial({color:col,side:T.DoubleSide});
  const edge=(parent,path,col,opacity=.65)=>{
    const geo=new T.BufferGeometry().setFromPoints(path.map(v=>new T.Vector3(...v)));
    const line=new T.Line(geo,new T.LineBasicMaterial({color:col,transparent:true,opacity}));
    parent.add(line);
  };
  const ring=(g,x,r,c,opacity)=>edge(g,Array.from({length:97},(_,i)=>[x,Math.cos(i*TAU/96)*r,Math.sin(i*TAU/96)*r]),c,opacity);
  function grain(vs,cs,col,x,y,z,f){
    vs.push(x,y,z);
    const amp=(.3+rand()*.76)*f;
    cs.push(col.r*amp,col.g*amp,col.b*amp);
  }
  // All tubes are modelled on X. Rotating the parent also carries the engraved details.
  function drum(parent,x,y,z,len,r,col=grey,density=390,r2=r,vertical=false){
    const g=group(parent,x,y,z);if(vertical)g.rotation.z=Math.PI/2;
    const obj=new T.Mesh(new T.CylinderGeometry(r2*.998,r*.998,len*.995,64),density===-1?flat(col):dark);
    obj.rotation.z=-Math.PI/2;g.add(obj);
    if(density===-1)return g;
    const vs=[],cs=[],c=new T.Color(col);
    for(let i=0;i<Math.ceil(density*TAU*(r+r2)*.5*len);i++){
      const a=rand()*TAU,t=rand(),rad=(r+(r2-r)*t);
      grain(vs,cs,c,len*(t-.5),rad*Math.cos(a),rad*Math.sin(a),.12+.96*Math.max(0,Math.cos(a-.35)));
    }
    for(let sign of [-1,1]){
      const rad=sign>0?r2:r;
      ring(g,sign*len/2,rad,col,.62);
      for(let i=0;i<density*.42*rad*rad*3;i++){
        const a=rand()*TAU,r0=rad*Math.sqrt(rand());
        grain(vs,cs,c,sign*len/2,r0*Math.cos(a),r0*Math.sin(a),.36);
      }
    }
    if(vs.length)points(g,vs,cs,1.03);
    return g;
  }
  function block(g,x,y,z,w,h,d,col=grey,density=140,lit=false){
    const geo=new T.BoxGeometry(w,h,d);
    const m=new T.Mesh(geo,lit?flat(col):dark);m.position.set(x,y,z);g.add(m);
    if(lit)return;
    const e=new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:col,transparent:true,opacity:.42}));m.add(e);
    const vs=[],cs=[],c=new T.Color(col);
    const dim=[w,h,d];
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3;
      for(let n=0;n<density*dim[j]*dim[k];n++){
        const p=[];p[i]=dim[i]*(rand()>.5?-.5:.5);p[j]=dim[j]*(rand()-.5);p[k]=dim[k]*(rand()-.5);
        grain(vs,cs,c,...p,[.35,.72,.22][i]);
      }
    }
    if(vs.length)points(m,vs,cs,1.03);
    return m;
  }
  const bloom=document.createElement('canvas');bloom.width=bloom.height=128;
  const gl=bloom.getContext('2d');
  glow(gl,64,64,64,'#ff6f0166');glow(gl,64,64,25,'#ff9010a6');glow(gl,64,64,10,'#ffd173');
  const tex=new T.CanvasTexture(bloom);tex.colorSpace=T.SRGBColorSpace;
  const spriteMat=new T.SpriteMaterial({map:tex,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  function beacon(g,x,y,z,r=.65){
    const lamp=new T.Sprite(spriteMat);lamp.scale.set(r,r,1);lamp.position.set(x,y,z);g.add(lamp);
  }
  // Stepped rooftop, glazed service floor, deck joints and railings.
  block(base,0,-2.66,0,8.82,3.08,5.9,grey,92);
  block(base,0,-.67,0,8.67,.92,5.72,0x34373e,40);
  block(base,0,-1.10,0,9.36,.14,6.34,grey,108);
  block(base,0,-.105,0,9.58,.21,6.6,silver,140);
  for(let i=0;i<26;i++){
    const x=(i-12.5)*.33;
    block(base,x,-.64,2.925,.05,.84,.075,grey,120);
    if(i>10&&i<23){
      block(base,x+.164,-.68,2.88,.285,.63,.06,[0xff7621,0xff8f30,0xffb442,0xff7e21][i%4],0,true);
      if(i%2)beacon(base,x,-.66,2.99,1.82);
    }
    if(i%2)edge(base,[[x,.003,-3.27],[x,.003,3.27]],grey,.23);
  }
  for(let k=0;k<10;k++)edge(base,[[-4.78,.003,-3.18+k*.68],[4.78,.003,-3.18+k*.68]],grey,.22);
  for(let side of [-1,1]){
    for(let i=0;i<=14;i++){
      const x=(i-7)*.637,z=side*3.095;
      edge(base,[[x,0,z],[x,.42,z]],silver,.7);
      if([0,4,10,14].includes(i)){
        block(base,x,.43,z,.052,.06,.052,0xffd685,0,true);beacon(base,x,.44,z,.73);
      }
    }
    for(let i=-3;i<=3;i++)edge(base,[[side*4.459,0,i*.825],[side*4.459,.42,i*.825]],silver,.6);
  }
  for(let h of [.21,.425])edge(base,[[-4.46,h,3.095],[4.46,h,3.095],[4.46,h,-3.095],[-4.46,h,-3.095],[-4.46,h,3.095]],silver,.62);
  // Access ladder, rear mast, cabinet and a few strips of working light.
  for(const sign of [-1,1]){
    edge(base,[[-2.81+sign*.19,-2.3,3.4],[-2.81+sign*.19,.41,3.4],[-2.81+sign*.19,.41,3.1]],silver,.87);
  }
  for(let i=0;i<=12;i++)edge(base,[[-3,-2.13+i*.2,3.4],[-2.62,-2.13+i*.2,3.4]],silver,.62);
  for(let i=0;i<3;i++){
    block(base,3.63-.46*i,.236,-2.28,.38,.475,.71,grey,280);
    block(base,3.63-.46*i,.35,-1.92,.162,.022,.022,amber,0,true);
  }
  for(let i=0;i<2;i++){
    const x=4.08-i*.21,h=i?.97:1.54;
    drum(base,x,h*.5,-2.66,h,.026,silver,660,.017,true);
    edge(base,[[x-.095,h*.73,-2.66],[x+.095,h*.73,-2.66]],silver,.48);
    block(base,x,h,-2.66,.027,.05,.027,0xffc690,0,true);
    beacon(base,x,h,-2.66,.45);
  }
  const vert=(g,y,l,r,c,d,r2=r)=>drum(g,0,y,0,l,r,c,d,r2,true);
  vert(base,.115,.23,1.6,silver,410);
  vert(base,.275,.12,1.39,grey,480);
  vert(base,.345,.03,1.35,amber,-1);
  vert(base,.44,.16,1.34,silver,540);
  vert(mounting,.38,.66,.97,grey,490,.77);
  vert(mounting,.73,.14,1.025,silver,730);
  vert(mounting,.834,.067,.99,amber,690);
  for(const sign of [-1,1]){
    const arm=group(mounting,0,0,sign*.875);
    block(arm,0,1.33,0,.56,1.28,.32,silver,560);
    block(arm,0,1.31,sign*.178,.31,.76,.05,grey,240);
    const az=group(arm,0,1.93,0);az.rotation.y=-sign*Math.PI/2;
    drum(az,0,0,0,.395,.424,silver,650);
    drum(az,.226,0,0,.078,.335,grey,440);
    drum(az,.28,0,0,.028,.27,amber,-1);
    drum(az,.326,0,0,.085,.247,silver,820);
    drum(az,.38,0,0,.063,.118,grey,360);
    beacon(az,.298,.24,.06,.55);
  }
  // Primary optics, baffles and open truss.
  drum(tube,-.81,0,0,2.82,.725,silver,920,.741);
  drum(tube,-2.35,0,0,.27,.61,grey,580,.723);
  drum(tube,-2.56,0,0,.18,.344,silver,520);
  drum(tube,-2.83,0,0,.42,.134,silver,570);
  drum(tube,-3.07,0,0,.135,.175,grey,480);
  drum(tube,-3.15,0,0,.045,.136,amber,-1);
  for(let x of [-2.2,-1.88,-.54,.49,.665,1.62,1.76,2.58,2.72]){
    drum(tube,x,0,0,.084,.793,silver,720);
  }
  for(const x of [-1.83,.545,1.69,2.644])drum(tube,x,0,0,.034,.787,amber,-1);
  for(let i=0;i<14;i++){
    const frame=group(tube);frame.rotation.x=TAU*i/14;
    if(i%2===0)drum(frame,-.7,.745,0,2.53,.025,silver,580);
    drum(frame,1.15,.715,0,1.07,.024,silver,680);
    edge(frame,[[.69,.727,0],[1.6,.645,.307]],silver,.65);
    edge(frame,[[.69,.727,0],[1.6,.645,-.307]],grey,.76);
    if(i%2===0)beacon(frame,2.64,.79,0,.37);
  }
  drum(tube,1.145,0,0,1.09,.38,grey,480,.448);
  drum(tube,2.206,0,0,.94,.748,silver,785);
  drum(tube,2.757,0,0,.025,.696,0x101f31,-1);
  ring(tube,2.78,.689,silver,.9);
  ring(tube,2.78,.614,grey,.68);
  // Field stars reflecting in the objective.
  {
    const vs=[],cs=[],c=new T.Color(0x7cadf3);
    for(let i=0;i<1380;i++){
      const r=Math.sqrt(rand())*.602,a=rand()*TAU;
      grain(vs,cs,c,2.777,r*Math.cos(a),r*Math.sin(a),Math.pow(r/.602,4)*(.52+.48*Math.cos(a+1.07)));
    }
    points(tube,vs,cs,.94);
  }
  for(let i=0;i<36;i++){
    const a=TAU*i/36,y=.808*Math.cos(a),z=.808*Math.sin(a);
    edge(tube,[[-.53,y,z],[-.53+(i%3?.042:.088),y,z]],silver,.72);
    edge(tube,[[2.587,y,z],[2.632,y,z]],silver,.87);
  }
  for(let i=0;i<9;i++){
    const a=i*.077+.17;
    edge(tube,[[-1.595,.733*Math.cos(a),.733*Math.sin(a)],[-1.16,.733*Math.cos(a),.733*Math.sin(a)]],silver,.81);
  }
  drum(tube,-1.13,.945,0,1.85,.133,silver,800);
  drum(tube,-2.16,.945,0,.24,.073,grey,440);
  drum(tube,-.275,.945,0,.26,.164,silver,670);
  for(const x of [-1.79,-.55])block(tube,x,.79,0,.084,.32,.097,grey,420);
  // Three rigid assemblies move independently. Bake each set of engravings,
  // point samples and solid occluders once, instead of hundreds of draw calls.
  root.updateMatrixWorld(true);
  const batches=new Map(),v=new T.Vector3(),c=new T.Color();
  for(const unit of [tube,mounting,base]){
    const inv=unit.matrixWorld.clone().invert(), items=[];
    unit.traverse(item=>{
      if(item.geometry&&!item.isSprite)items.push(item);
    });
    for(const item of items.reverse()){
      const attrs=item.geometry.attributes, ids=item.geometry.index?.array;
      const key=item.isPoints?'samples':item.isLine?'lines':item.material===dark?'dark':'lights';
      if(!batches.has(key))batches.set(key,{pos:[],rgb:[]});
      const {pos,rgb}=batches.get(key),matrix=inv.clone().multiply(item.matrixWorld);
      const count=ids?.length??attrs.position.count;
      const add=i=>{
        const index=ids?ids[i]:i;
        v.fromBufferAttribute(attrs.position,index).applyMatrix4(matrix);
        pos.push(v.x,v.y,v.z);
        if(attrs.color)c.fromBufferAttribute(attrs.color,index);else c.copy(item.material.color);
        rgb.push(c.r,c.g,c.b);
        if(item.isLine)rgb.push(item.material.opacity);
      };
      if(item.isLine&&!item.isLineSegments)for(let i=1;i<count;i++){add(i-1);add(i)}
      else for(let i=0;i<count;i++)add(i);
      item.removeFromParent();item.geometry.dispose();
      if(item.material!==dark)item.material.dispose();
    }
    // Remove the baked branch temporarily to exclude it from subsequent traversals.
    unit.removeFromParent();
    for(const [type,{pos,rgb}] of batches){
      if(type==='samples'){points(unit,pos,rgb,1.03);continue}
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      if(type!=='dark')geo.setAttribute('color',new T.Float32BufferAttribute(rgb,type==='lines'?4:3));
      if(type==='lines')unit.add(new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,vertexColors:true})));
      else unit.add(new T.Mesh(geo,type==='dark'?dark:new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})));
    }
    batches.clear();
  }
  root.add(base);base.add(mounting);fork.add(tube);
  root.scale.setScalar(1.35);
  root.position.set(0,21.2,0);
  base.rotation.y=0;
  // Align the tube with the new camera bearing without turning the building.
  const pitches=[.535,.348,.698],yaws=[.36,.94,.17];
  tube.rotation.z=pitches[0];mounting.rotation.y=yaws[0];

  const samples=[];
  root.traverse(o=>{if(o.isPoints)samples.push(o.material)});
  const stars=document.createElement('canvas'),image=document.createElement('canvas');
  const output=image.getContext('2d',{alpha:false});
  const texture=new T.CanvasTexture(image);
  texture.colorSpace=T.SRGBColorSpace;
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=false;
  let layoutKey='',index=-1,target=0,lastTime=null,disposed=false;
  function set(i){
    if(Number.isInteger(i))target=((i%3)+3)%3;
  }
  function update(w,h,phone,time,animated,amount,yaw,pitch){
    if(disposed||!w||!h)return null;
    const dt=lastTime===null?0:T.MathUtils.clamp(time-lastTime,0,.1);
    lastTime=time;
    const k=animated&&amount>0?1-Math.exp(-5.5*dt):1;
    tube.rotation.z+=(pitches[target]-tube.rotation.z)*k;
    mounting.rotation.y+=(yaws[target]-mounting.rotation.y)*k;
    const s=phone?Math.min(w*1.07,h*.577):Math.min(w*.61,h*.993);
    const size=T.MathUtils.lerp(.61,T.MathUtils.clamp(s*.00135,.73,1.55),amount);
    for(const material of samples){
      material.size=size;
      material.color.setScalar(.47+.53*amount);
    }
    if(amount<=0)return null;

    // The main renderer owns the camera, parallax and cross-fade. Keep the
    // sky texels stationary on orbit so ordinary frames incur no uploads.
    const cx=w*(phone?.49:.681),cy=h*(phone?.318:.545);
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3000000/(w*h)));
    const key=w+'/'+h+'/'+phone+'/'+ratio;
    if(layoutKey!==key){
      // Resizing a CanvasTexture requires fresh WebGL storage.
      if(layoutKey)texture.dispose();
      stars.width=image.width=Math.max(1,Math.round(w*ratio));
      stars.height=image.height=Math.max(1,Math.round(h*ratio));
      const ctx=stars.getContext('2d',{alpha:false});
      ctx.setTransform(stars.width/w,0,0,stars.height/h,0,0);
      sky(ctx,w,h,cx,cy,s);
      layoutKey=key;index=-1;
    }
    if(index!==target){
      output.resetTransform();
      output.drawImage(stars,0,0);
      output.setTransform(image.width/w,0,0,image.height/h,0,0);
      drawChart(output,target,w,h,cx+s*.043,cy-s*.318,s);
      index=target;
      texture.needsUpdate=true;
    }
    return texture;
  }
  function destroy(){
    if(disposed)return;
    disposed=true;
    root.removeFromParent();
    const materials=new Set();
    root.traverse(o=>{
      if(!o.isSprite)o.geometry?.dispose();
      if(o.material)materials.add(o.material);
    });
    for(const material of materials)material.dispose();
    texture.dispose();tex.dispose();
    image.width=image.height=stars.width=stars.height=1;
  }
  return {set,update,destroy};
}
