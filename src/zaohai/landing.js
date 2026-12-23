// A radial survey is baked once per landing. For each bearing a terrain strip is
// drawn back-to-front into a cylindrical depth and normals buffer. The seascape
// shader can then sample both the land and its reflection without ray marching it.
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function basisAt(p){
  let east=Math.abs(p[1])>.9999999?[1,0,0]:norm([p[2],0,-p[0]]);
  let north=norm(cross(p,east));
  return [...east,...north,...p];
}
function nearestWater(rgba,n,span,water,basis){
  const d=new Float32Array(n*n);
  for(let i=0;i<n*n;i++)d[i]=rgba[4*i]/255>water-.009?0:n;
  for(let pass=0;pass<2;pass++){
    const dir=pass?-1:1;
    for(let j=0;j<n*n;j++){
      const i=pass?n*n-j-1:j,k=i-dir*n;
      if(d[i]===0)continue;
      d[i]=Math.min(d[i],(d[i-dir]??n)+1,(d[k]??n)+1,(d[k-dir]??n)+1.414,(d[k+dir]??n)+1.414);
    }
  }
  let best=1e6,winner=null;
  for(let i=0;i<n*n;i++){
    if(d[i]===0)continue;
    const u=span*((i%n+.5)/n-.5),v=span*((Math.floor(i/n)+.5)/n-.5);
    const distance=Math.hypot(u,v),margin=d[i]*span/n;
    const score=distance+Math.max(0,.051-margin)*4.2+Math.max(0,margin-.123)*1.12;
    if(score<best&&rgba[i*4]/255<water-.014){
      best=score;winner=norm([0,1,2].map(k=>basis[k]*u+basis[3+k]*v+basis[6+k]));
    }
  }
  return winner;
}
function bestBearing(data){
  const n=data.length/4;
  const value=(j,c=0)=>data[4*((j+n)%n)+c]/255*(c===0?.5:1);
  let result=0,top=-1e6;
  for(let i=0;i<n;i++){
    let score=0,middle=0,maxSlope=0,near=0,far=0,left=0,right=0,wiggles=0;
    for(let k=-86;k<87;k+=3){
      let slope=value(i+k),d=value(i+k,1);
      let w=Math.abs(k);
      if(w<14)middle=Math.max(middle,slope);
      if(k>24&&k<79)right=Math.max(right,slope);
      if(k<0&&k>-85)left=Math.max(left,slope);
      maxSlope=Math.max(maxSlope,slope);
      if(slope>.022&&d<.33)near++;
      if(slope>.008&&d>=.33)far++;
      wiggles+=Math.abs(value(i+k-2)-slope);
      const target=.012+.093*Math.pow(w/85,1.7);
      score-=.63*Math.abs(slope-target);
      if(w<9)score-=4*slope;
    }
    score+=Math.min(.6,wiggles*.62)+Math.min(near,16)*.028+Math.min(far,8)*.036;
    score-=Math.abs(left-.136)*6+Math.abs(right-.176)*8+middle*11+Math.max(maxSlope-.26,0)*8;
    if(score>top){top=score;result=i;}
  }
  return TAU*(result+.5)/n;
}
function survey(engine,s,origin,saved){
  const gl=engine.gl;
  const small=engine.atlasSize===2048;
  const water=.481+s.level;
  const coord=(tex)=>{const data=new Uint8Array(tex.w*tex.h*4);gl.readPixels(0,0,tex.w,tex.h,gl.RGBA,gl.UNSIGNED_BYTE,data);return data};
  const init=basisAt(origin);
  let point=saved?.point||null;
  if(!point){
    const n=208;
    const probe=engine.buffer(n,n);
    for(const span of [1.28,4.2]){
      engine.draw('chart',probe,{...engine.maps,...s,basis:init,seed:engine.key,kind:0,span});
      point=nearestWater(coord(probe),n,span,water,init);
      if(point)break;
    }
    engine.discard(probe);
    if(!point)return null;
  }
  const basis=basisAt(point);
  const w=small?2048:4096,h=small?368:640;
  const get=(key,x,y,mipmap,hdr=false)=>{
    if(engine.maps[key])engine.discard(engine.maps[key]);
    engine.maps[key]=engine.buffer(x,y,mipmap,hdr);
    return engine.maps[key];
  };
  if(!engine.maps.dome||engine.cloudKey!==engine.key){
    const dome=get('dome',small?1536:3072,small?448:872,true);
    engine.draw('vapor',dome,{...engine.maps,seed:engine.key});
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(dome.target,dome.id);gl.generateMipmap(dome.target);
    engine.cloudKey=engine.key;
  }
  const field=get('field',w,h,true);
  engine.draw('chart',field,{...engine.maps,...s,basis,seed:engine.key,kind:1,span:1});
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(field.target,field.id);gl.generateMipmap(field.target);
  const measure=engine.buffer(720,1);
  let relief=.152;
  engine.draw('ridges',measure,{water,relief,field});
  const depths=coord(measure);
  const bearing=saved?.bearing??bestBearing(depths);
  engine.discard(measure);
  const horizon=get('horizon',w,small?560:960,true,engine.hdr);
  engine.draw('profile',horizon,{field,water,relief});
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(horizon.target,horizon.id);gl.generateMipmap(horizon.target);
  const lat=Math.asin(point[1])*180/Math.PI,lon=Math.atan2(point[0],point[2])*180/Math.PI;
  return {point,bearing,water,lat,lon};
}
