import {createRoof} from './roof.js'
import {createCat} from './cat.js'
import {createSky} from './sky.js'
import * as T from 'three';
import './tower.css';
import {createBearing} from './discovery.js';

const names=['阅览室 · 文章','书房 · 关于我','暗房 · 作品','风洞 · 实验室'];
const dark=0x100d10, white=0xe1ebfa;
const short=names;
const tau=Math.PI*2;

// Procedural portrait seen in silhouette against the studio's back wall.
function studioTexture(type) {
  const c=document.createElement('canvas');c.width=640;c.height=480;
  const q=c.getContext('2d');
  if(type==='light'){
    const g=q.createRadialGradient(365,383,6,365,383,500);
    ['#fff6b0','#ffba2f','#fa7103','#b33400','#441005'].forEach((v,i)=>g.addColorStop(i*.25,v));
    q.fillStyle=g;q.fillRect(0,0,640,480);
    for(let i=0;i<120;i++){q.fillStyle='rgba(82,14,0,'+(0.04+0.028*Math.sin(i*5))+')';q.fillRect(i*5.6,0,2.5,480)}
  } else if(type==='bloom') {
    const g=q.createRadialGradient(320,240,0,320,240,240);
    ['#ffffffc0','#ffffff50','#ffffff16','#ffffff00'].forEach((v,i)=>g.addColorStop(Math.pow(i/3,1.6),v));
    q.fillStyle=g;q.fillRect(0,0,640,480);
  } else {
    const path=(d,color='#21100c')=>{q.fillStyle=color;q.fill(new Path2D(d))};
    // Curved walnut chair and a seated writer in profile.
    path('M419 466 L418 407 L434 407 L433 466 L480 476 L480 480 L381 480 L381 476Z');
    path('M369 402 C409 400 467 414 481 389 L499 334 Q504 323 510 332 L506 394 Q498 417 456 417 L368 414Z','#35190d');
    path('M455 375 L405 380 L376 387 Q366 390 365 408 L374 458 L351 474 L351 480 L394 480 L394 408 L468 403Z','#2b110b');
    path('M477 360 L445 348 L378 372 Q355 375 353 391 L333 456 L358 459 L383 404 L457 403 Q486 398 477 360Z');
    path('M337 452 L330 467 L305 474 L305 480 L359 480 L356 459Z');
    path('M433 288 L430 270 Q416 278 411 265 L408 256 L402 256 L407 244 Q401 227 421 221 Q458 215 461 240 L451 261 L462 278Z','#311709');
    path('M456 263 C479 233 452 211 435 211 L444 207 Q423 207 406 215 L401 214 L403 219 Q394 223 396 241 L401 234 L403 241 Q412 225 420 235 L415 225 L428 236 L431 247 L438 244 Q445 240 442 254 L450 265Z');
    path('M405 242 L435 244 L435 247 L426 247 L418 254 L406 253Z');
    path('M406 243 L423 245 L417 251 L407 251Z','#dc8f3f');
    path('M428 283 L453 268 Q480 278 488 305 L493 315 L492 363 L502 378 L469 386 L421 385 L428 327 L420 313Z');
    path('M428 280 L420 277 Q452 255 462 271 L477 292 L458 284Z','#301508');
    path('M445 293 Q433 292 422 314 L404 336 L374 340 L356 339 L334 352 L327 356 L345 354 L353 350 L364 352 L369 347 L418 357 Q442 343 452 315Z','#36170b');
    path('M444 298 L403 343 L367 341 L367 350 L414 358 L453 329Z','#2b1009');
    path('M343 346 L326 351 L319 356 L343 354Z');
    path('M474 301 L486 320 L485 355 L481 316Z','#44200c');
    q.fillStyle='#190e09';q.fillRect(168,357,246,9);q.fillRect(179,364,38,116);q.fillRect(397,363,6,117);
    path('M268 355 L253 292 L261 295 L276 350 L342 350 L342 357 Z');
    path('M261 294 L277 348 L298 348 L284 303 Z','#ffefbc');
    path('M223 333 L247 333 L244 356 L226 356Z');
    q.strokeStyle='#21100c';q.lineWidth=2.5;q.beginPath();q.arc(223,343,7,1.47,4.73);q.stroke();
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

function model(scene,compact){
  let seed=311762;
  const r=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const rr=()=>r()-.5;
  // One packed VBO for the entire point cloud, including all storeys.
  let buf=new Float32Array((compact?300000:460000)*7),count=0;
  const anchors=[];
  const box=new T.BoxGeometry(), plane=new T.PlaneGeometry(), mats=new Map();
  function form(geo,x,y,z,w,h,d,color=dark){
    if(!mats.has(color)) mats.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
    const mesh=new T.Mesh(geo,mats.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
    scene.add(mesh);return mesh;
  }
  const solid=(...a)=>form(box,...a);
  const tex=Object.fromEntries(['light','reader','bloom'].map(k=>[k,studioTexture(k)]));
  function glow(x,y,z,w,color,opacity){
    const m=new T.SpriteMaterial({map:tex.bloom, color, opacity, transparent:true, depthWrite:false, depthTest:true, blending:T.AdditiveBlending});
    const s=new T.Sprite(m);s.position.set(x,y,z);s.scale.set(w,w*.75,1);scene.add(s);return s;
  }
  function panel(x,y,z,w,h,key,tint=0xffffff){
    const m=new T.MeshBasicMaterial({map:tex[key],color:tint,side:T.DoubleSide,alphaTest:.45});
    const o=new T.Mesh(plane,m);o.position.set(x,y,z);o.scale.set(w,h,1);scene.add(o);return o;
  }
  let fade=1;
  function dot(x,y,z,v,c=0,s=1){
    if(compact && r()>.62/s && s<1.1)return;
    const a=v*(.15+.95*r()**1.35)*fade;
    let i=count++*7;
    if(i>=buf.length) {
      const bigger=new Float32Array(buf.length+7*60000);bigger.set(buf);buf=bigger;
    }
    buf[i++]=x;buf[i++]=y;buf[i++]=z;
    buf[i++]=a*(c?1.45:.89);buf[i++]=a*(c?.52:.93);buf[i++]=a*(c?.125:1);
    buf[i]=s*(.53+.88*r());
  }
  function line(x,y,z,xx,yy,zz,v=1,step=.06,c=0,j=.025) {
    const n=Math.ceil(Math.hypot(xx-x,yy-y,zz-z)/step);
    for(let k=0;k<n;k++){
      const t=(k+r()*.5)/n;
      dot(x+t*(xx-x)+rr()*j,y+t*(yy-y)+rr()*j,z+t*(zz-z)+rr()*j,v,c);
    }
  }
  function rect(x,y,z,u,d,v=1,step=.046,c=0){
    for(const t of [-1,1]){
      line(x-u,y,z+t*d,x+u,y,z+t*d,v,step,c);
      line(x+t*u,y,z-d,x+t*u,y,z+d,v,step,c);
    }
  }
  function wire(x,y,z,u,h,d,v=.8,c=0){
    for(const t of [-1,1]){rect(x,y+t*h,z,u,d,v,.04,c);for(const b of [-1,1])line(x+t*u,y-h,z+b*d,x+t*u,y+h,z+b*d,v,.045,c)}
  }
  function plant(x,y,z,s,v=.94,c=0){
    solid(x,y+.28*s,z,.53*s,.56*s,.52*s,0x110f12);wire(x,y+.28*s,z,.266*s,.28*s,.263*s,v,c);
    for(let i=0;i<17;i++){
      const t=r()*tau, h=.4+1.4*r(),l=(.26+r()*.43)*s, th=Math.cos(t)*l, tz=Math.sin(t)*l;
      line(x,y+.56*s,z,x+th*.46,y+s*(.56+h*.9),z+tz*.46,v*.55,.061,c);
      for(let j=0;j<48;j++){
        const f=r(),w=rr()*.35*Math.sin(f*Math.PI);
        dot(x+th*(.38+f)+tz*w,y+s*(.56+h*.9+.18*Math.sin(f*Math.PI)-.1*f)+rr()*.04,z+tz*(f+.38)-th*w,v,c);
      }
    }
  }
  function table(x,y,z,side){
    const w=side?.7:1.04;
    wire(x,y+.79,z,w,.035,.44,1.3);
    for(const b of [-1,1]){
      const px=x+b*(w+.26);
      wire(px,y+.42,z,.21,.021,.24,.88);
      wire(px+.22*b,y+.74,z,.024,.3,.24,1.07);
      for(const t of [-1,1]){
        line(x+w*b*.87,y,z+.39*t,x+w*b*.87,y+.78,z+.39*t,.98,.035);
        for(let g of [-.2,.2])line(px+g,y,z+.2*t,px+g,y+.42,z+.2*t,.74,.034);
      }
    }
    if(!side){
      line(x,y+2,z,x,y+3.25,z,.87,.031);solid(x,y+1.99,z,.58,.036,.3,white);
      glow(x,y+1.94,z+.3,4.8,0xd2e3fc,.46);
      for(let j=0;j<240;j++)dot(x+rr()*.64,y+1.98+rr()*.06,z+rr()*.28,1.8);
    }else{
      solid(x,y+1,z,.12,.28,.12,white);glow(x,y+1,z+.1,2,0xdce4ff,.5);
    }
  }
  function taskLamp(x,y,z) {
    solid(x-.12,y+.042,z,.39,.065,.25,0x34140c);
    solid(x,y+.38,z,.04,.72,.04);
    form(new T.CylinderGeometry(.13,.28,.34,14),x,y+.82,z,1,1,1,0xffde8b);
    glow(x,y+.72,z+.3,2.65,0xffb144,.68);
  }
// Physical props use die-cut profiles, hand-inked details and a
// handful of emissive materials. Each keeps its own parallax in orbit.
  const animate=[];
  const brass=0x8a471f, oak=0x33170d, walnut=0x24100b, ink=0x150d0e;
  function cut(d,x,y,z,size,color){
    const vertices=d.map(([u,v])=>new T.Vector2(u,v));
    return form(new T.ShapeGeometry(new T.Shape(vertices)),x,y,z,size,size,1,color);
  }
  function path3(arr,radius,color=ink){
    const p=arr.map(v=>new T.Vector3(...v));
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(p),24,radius,5,false);
    return form(g,0,0,0,1,1,1,color);
  }
  const ell=new T.SphereGeometry(1,18,13);
  const oval=(...v)=>form(ell,...v);
  function cabinet(x,y,z,w,h){
    solid(x,y+h*.5,z,w,h,.48,walnut);
    solid(x,y+h,z,w+.09,.052,.56,0x190e0a);
    solid(x,y+h+.024,z,w+.09,.007,.57,brass);
    for(let k=0;k<2;k++)for(let i=0;i<3;i++){
      const xx=x+(k-.5)*w*.50, yy=y+h*(.19+i*.30);
      solid(xx,yy,z+.25,w*.478,h*.272,.02,k?0x2c150e:0x25100b);
      solid(xx,yy+.04,z+.268,.16,.015,.02,brass);
      solid(xx,yy+.029,z+.268,.12,.008,.026,ink);
    }
  }
  function frond(x,y,z,s,invert=false){
    if(!invert){
      form(new T.CylinderGeometry(.185,.133,.33,16),x,y+.165*s,z,s,s,s,ink);
      form(new T.CylinderGeometry(.204,.204,.039,16),x,y+.316*s,z,s,s,s,0x29130c);
    }
    const q=invert?-1:1;
    for(let i=0;i<8;i++){
      const t=i/8*tau,reach=s*(.21+r()*.42),h=.40+r()*.83;
      const dx=Math.sin(t)*reach,dz=Math.cos(t)*reach*.57;
      const sy=y+(invert?0:.29*s),tip=sy+h*s*q;
      path3([[x,sy,z],[x+dx*.24,sy+h*s*.61*q,z+dz*.3],[x+dx*.6,tip,z+dz*.56]],s*.009,i%2?walnut:ink);
      // A crown of arching olive leaves.
      for(let j=0;j<6;j++){
        const az=j*tau/6+r()*.19,span=(.14+r()*.23)*s;
        const azx=Math.sin(az)*span,azz=Math.cos(az)*span*.61;
        const ax=x+dx*.6,ay=tip,az0=z+dz*.56;
        const pts=[];
        for(let l=0;l<=7;l++){
          const f=l/7,bend=span*(Math.sin(f*Math.PI*.94)*.32-f*.51);
          for(let f2 of [-1,1]){
            const ww=Math.sin(f*Math.PI)*f2*.18;
            pts.push(ax+azx*f+azz*ww,ay+bend+ww*.19*s,az0+azz*f-azx*ww);
          }
        }
        const g=new T.BufferGeometry(),indices=[];
        for(let l=0;l<14;l+=2)indices.push(l,l+2,l+1,l+1,l+2,l+3);
        g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(indices);
        form(g,0,0,0,1,1,1,[0x25160e,ink,0x321a0e,0x1e110c][(i+j)%4]);
      }
    }
  }
  function moon(x,y,z){
    const c=document.createElement('canvas');c.width=512;c.height=256;
    const g=c.getContext('2d');
    g.fillStyle='#ffefbb';g.fillRect(0,0,512,256);
    for(let j=0;j<4600;j++){
      const rad=j<95?r()*25:r()*2.4;
      g.fillStyle=j%3?'rgba(163,67,8,.090)':'rgba(255,255,221,.30)';
      g.beginPath();g.arc(r()*512,r()*256,rad,0,tau);g.fill();
    }
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const orb=new T.Mesh(new T.SphereGeometry(.343,44,28),new T.MeshBasicMaterial({map:tex}));
    orb.position.set(x,y,z);scene.add(orb);
    solid(x,y-.648,z,.026,.678,.028,0x2b110a);
    oval(x,y-1.01,z,.18,.035,.13,0x281509);
    const rim=new T.TorusGeometry(.397,.009,6,64,Math.PI*1.8);
    form(rim,x,y,z,1,1,1,brass).rotation.z=.25;
    glow(x,y,z+.365,2.95,0xffc175,.22);
    animate.push(t=>{orb.rotation.y=t*.042});
  }
  function readingChair(x,y,z){
    // The empty seat from the last line of the story.
    const leg=(xx,zz)=>path3([[xx,y,zz],[mix2(xx,x,.18),y+.24,zz],[mix2(xx,x,.23),y+.48,zz]],.022,ink);
    const mix2=T.MathUtils.lerp;
    for(let a of [-1,1])for(let b of [-1,1])leg(x+a*.27,z+b*.188);
    solid(x,y+.471,z,.511,.065,.438,ink);
    for(let a of [-1,1])path3([[x+a*.22,y+.455,z+.21],[x+a*.22,y+.677,z+.242],[x+a*.249,y+.967,z+.292]],.023,ink);
    for(let j=0;j<2;j++)solid(x,y+.944-j*.099,z+.29,.512,.061,.044,ink);
    solid(x,y+.976,z+.29,.512,.005,.044,brass);
    // The left and right pages of a partly open book.
    for(let a of [-1,1]){
      const x0=x+.102*a;
      solid(x0,y+.534,z,.211,.014,.272,0xb37226).rotation.z=a*.139;
      solid(x0,y+.551,z,.211,.025,.265,0xf6c381).rotation.z=a*.155;
    }
  }
  const prints=[]
  function portrait(x,y,z,i){
    // Sepia prints hung on a cord, depicting a skyline, a sunset and two friends.
    const c=document.createElement('canvas');c.width=170;c.height=210;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#e8bd82';ctx.fillRect(0,0,170,210);
    const sky=ctx.createLinearGradient(0,10,0,160);sky.addColorStop(0,'#60372a');sky.addColorStop(1,'#e0ab60');
    ctx.fillStyle=sky;ctx.fillRect(10,10,150,148);
    const disc=(x,y,s,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,s,0,tau);ctx.fill()};
    disc(i===0?114:57,71,20,'#fadfa4');
    ctx.fillStyle='#341f17';
    if(i===0){
      ctx.fillStyle='#835e41';ctx.fillRect(10,120,150,38);
      ctx.strokeStyle='#241a14';ctx.lineWidth=5;
      for(let x of [47,125]){
        ctx.beginPath();ctx.arc(x,110,25,0,tau);ctx.stroke();
      }
      ctx.beginPath();ctx.moveTo(47,110);ctx.lineTo(71,76);ctx.lineTo(109,76);ctx.lineTo(81,109);ctx.closePath();
      ctx.moveTo(81,109);ctx.lineTo(66,65);ctx.moveTo(125,110);ctx.lineTo(104,60);ctx.lineTo(121,60);
      ctx.moveTo(57,65);ctx.lineTo(78,65);ctx.stroke();
    }
    else{
      for(let k=0;k<150;k++){
        const m=78+Math.abs(k-103)*.62+Math.sin(k*.19)*2;
        const n=111+Math.abs(k-46)*.79;
        const y=Math.min(m,n);
        ctx.fillRect(10+k,y,1,158-y);
      }
      if(i===1)for(let p of [75,107]){
        disc(p,83,12,'#20130c');disc(p,112,18,'#20130c');ctx.fillRect(p-14,105,28,52);
      }
    }
    ctx.fillStyle='#6b3b24';ctx.fillRect(58,173,54,3);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const print=new T.Mesh(plane,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    print.position.set(x,y-.231,z);print.scale.set(.39,.482,1);scene.add(print);
    // Alternate prints are shown only while the camera is inside the darkroom.
    prints.push({mesh:print,original:map});
    solid(x,y,z+.007,.025,.098,.017,brass);
    animate.push(t=>{print.rotation.z=Math.sin(i*3.74+1)*.126+Math.sin(t*.95+i)*.021});
  }
  function archive(x,y,z) {
    cabinet(x,y,z-.67,1.94,.70);
    taskLamp(x-.39,y+.755,z-.705);
    for(let j=0;j<5;j++) {
      const xx=x+.42+rr()*.1, yy=y+.749+j*.083, width=.53+r()*.23;
      const cover=[0x442318,0x26100c,0x573321,0x29130e,0x3a1b0e][j];
      solid(xx,yy,z-.61,width,.079,.36,cover);
      solid(xx+.005,yy+.006,z-.426,width-.042,.05,.012,0xb77943);
      solid(xx-.14,yy,z-.416,.035,.061,.014,0x602310);
    }
    // Vintage compact camera with recessed concentric lens elements.
    solid(x+.45,y+1.267,z-.634,.385,.25,.183,ink);
    solid(x+.45,y+1.342,z-.631,.405,.067,.194,brass);
    solid(x+.35,y+1.395,z-.631,.068,.038,.073,ink);
    for(let i=0;i<4;i++){
      const radius=.105-i*.016;
      form(new T.CylinderGeometry(radius,radius,.042,24),x+.47,y+1.256,z-.532+i*.024,1,1,1,[0x63341a,0x1a1313,0x804b2f,0x170c09][i]).rotation.x=Math.PI/2;
    }
    oval(x+.447,y+1.281,z-.431,.012,.011,.011,0xffce69);
    path3([[x-1,y+2.73,z-1.24],[x,y+2.43,z-1.21],[x+1.15,y+2.71,z-1.15]],.007);
    for(let j=0;j<3;j++)portrait(x-.515+j*.525,y+[2.516,2.43,2.502][j],z-1.2+j*.038,j);
  }
  function typing(x,y,z) {
    // Helical trails emerging from the cup, two alternating rows of steam.
    const vapor=[];
    for(let j=0;j<25;j++){
      const s=glow(x,y,z,.119,0xfff3da,.16);vapor.push(s);
    }
    animate.push(t=>vapor.forEach((s,j)=>{
      const p=(j/25+t*.32)%1;
      s.material.opacity=(1-p)*.198;
      s.position.set(x+.019*Math.sin(t*2.4+p*7.1)+Math.cos(t*2-p*8)*.074*p,y+p*.395,z);
      s.scale.set(.043+p*.157,.123,.1);
    }));
  }
  function moth(x,y,z){
    // Two independent folded paper wings over the screen.
    const g=new T.Group();scene.add(g);
    const wings=[];
    for(const sign of [-1,1]){
      const wing=cut([[0,0],[.021,.09],[.18,.164],[.205,.132],[.185,.041],[.142,.015],[.102,-.044],[.117,-.12],[.073,-.159],[.023,-.123]],0,0,0,.72,0x5f250d);
      wing.scale.x*=sign;
      const inlay=cut([[.026,.064],[.176,.145],[.055,.023]],0,0,.004,1,0xffdc89);
      wing.add(inlay);wings.push(wing);g.add(wing);
    }
    animate.push(t=>{
      g.position.set(x+Math.sin(t*.56)*.178,y+.112*Math.sin(t*1.75),z+.082*Math.sin(t*.7));
      g.rotation.z=Math.sin(t*1.1)*.43;
      wings.forEach((w,i)=>w.rotation.y=(i===0?-1:1)*(.68+.53*Math.sin(t*6.34)));
    });
  }

  function room(id,x,y,z,w){
    const hero=id===1, h=3.09, d=hero?2.14:id===0?1.39:1.75;
    const old=fade;if(!hero)fade*=.45;
    anchors[id]=new T.Vector3(x,y+(hero?1.42:1.62),z+.05);
    solid(x,y+h*.5,z-d-.06,w,h,.1,0x361000);
    panel(x,y+h*.5,z-d,w,h,'light',hero?0xffffff:0xd59c65);
    solid(x,y+h-.04,z-d/2,w,.08,d,hero?0x993604:0x5c1803);
    solid(x-w/2,y+h*.5,z-d/2,.06,h,d,0x30130c);
    if(hero){
      // A narrow library along the left return, visible when orbiting.
      for(let k=0;k<6;k++) {
        const yy=y+.51*k,xx=x-w*.5+.11;
        solid(xx,yy,z-1.05,.31,.042,1.96,0x130d0e);
        for(let m=0;m<12;m++) {
          const zz=z-.16*m-.17,hh=.23+r()*.24;
          solid(xx,yy+hh*.5,zz,.28,hh,.071+r()*.06,0x241112);
          line(xx+.16,yy,zz,xx+.16,yy+hh,zz,.91,.038,1);
        }
      }
      panel(x-.57,y+h*.5,z-.54,w,h,'reader');
      frond(x+1.035,y+.02,z-.63,1.02);
      typing(x-1.117,y+.962,z-.495);
      moth(x-1.01,y+1.77,z-.41);
      glow(x-.836,y+.996,z-.41,1.09,0xffce8b,.42);
      for(let n=0;n<5;n++){
        const zz=z-d+n*.46;
        line(x-w/2,y+h-.09,zz,x+w/2,y+h-.09,zz,1,.029,1);
      }
    } else {
      if(id===0){
        cabinet(x,y,z-.63,1.78,.84);
        moon(x-.288,y+1.917,z-.78);
        readingChair(x-.535,y,z+.254);
        frond(x+.80,y+3.04,z-.78,.61,true);
      }else{
        archive(x,y,z);
      }
      // Pleated privacy screen along one edge of the glass.
      for(let j=0;j<5;j++){
        const xx=x-w*.5+.065*j;
        solid(xx,y+1.53,z-.08,.027,3.05,.085,0x34190f);
        line(xx,y,z,xx,y+3.02,z,1.21,.036,1);
      }
    }
    for(let j=0;j<6500;j++){
      const f=rr(),b=r();
      if(j<2600)dot(x+f*w,y+h-.091,z-d*b,.61,1);
      else if(j<4700)dot(x+f*w,y+.04,z-d*b,.73,1);
      else dot(x+f*w,y+h*b,z-d+.02,.54,1);
    }
    for(const t of [-1,1]){
      solid(x+w*.5*t,y+h*.5,z,.067,h,.074);line(x+w*.5*t,y,z+.05,x+w*.5*t,y+h,z+.05,.85,.027,1);
      for(let j=1;j<9;j++)line(x+w*.5*t,y,z-d*j/8,x+w*.5*t,y+h,z-d*j/8,.78,.041,1);
    }
    for(let j=0;j<16;j++)line(x-w/2+w*(j+.5)/16,y,z-d+.018,x-w/2+w*(j+.5)/16,y+h,z-d+.018,.72,.049,1);
    solid(x+(hero?.38:.46)*w,y+1.54,z,.052,3.1,.064);
    glow(x,y+1.45,z+.32,w*2.8,0xff5007,hero?.21:.15);fade=old;
  }

  const floors=[
    // left, right, back, front, glass offset from front
    [-8.1, 5.8,-3.5,4.9,1.1],[-6.5,8.6,-4.6,3.5,.4],[-9.7,6.3,-4.3,3.91,.82],
    [-6.1,8.2,-4.3,3.97,.64],[-8.48,5.99,-3.9,5.25,1.31],
    [-6.3,5.4,-4.3,4.31,.33],[-6.6,8.4,-4.4,4.7,.65],
    [-8.3,7.2,-3.8,3.8,.93],[-6.4,6.1,-3.4,4.8,.71],
  ];
  const pitch=3.48;
  for(let k=-4;k<=4;k++) {
    const [l,b,a,f,inset]=floors[k+4],x=(l+b)/2,z=(a+f)/2,u=(b-l)/2,v=(f-a)/2;
    const y=pitch*k-2.19, front=f-inset,edge=b-.75;
    fade=1-Math.max(0,Math.abs(k)-1)*.145;
    solid(x,y-.19,z,u*2-.08,.32,v*2-.08,0x0a0b0e);
    solid(x-.03,y+1.53,-.57,u*1.61,3.1,2.21,0x0a0c0f);
    for(const [off,bright] of [[0,1.15],[-.077,.63],[-.22,.4],[-.385,1.1]])rect(x,y+off,z,u,v,bright*1.12,.032);
    for(let i=0;i<6000;i++){
      const px=l+r()*2*u,pz=a+r()*2*v;
      if(i<3600)dot(px,y-.398+rr()*.04,pz,.29);
      else if(i<5000)dot(px,y-.38*r(),f,.72);
      else dot(b,y-.38*r(),pz,.68);
    }
    for(let i=l+.31;i<b-.01;i+=.32)line(i,y-.398,a,i,y-.398,f,.17,.092);
    for(let i=a+.5;i<f;i+=.63)line(l,y-.397,i,b,y-.397,i,.24,.095);
    for(let zz=front;zz> a+.3;zz-=1.13) {
      wire(edge,y+1.53,zz,.028,1.52,.04,.39);
      for(let j=0;j<5;j++)line(edge,y,zz-.16*j,edge,y+3.1,zz-.16*j,.31,.083);
    }
    for(let xx=l+.61;xx<=edge;xx+=1.35){
      const open=k===0&&xx>.5&&xx<5.31 || k===1&&xx<-1.8 || k===-1&&(xx>3||(xx>-5.6&&xx< -1.7));
      if(open)continue;
      wire(xx,y+1.53,front,.037,1.53,.032,.35);
      if(r()<.45&&!(k===-1&&xx>-5.5&&xx< -1.8))solid(xx,y+1.54,front,.11,3.08,.12);
      if(r()<.45)for(let j=1;j<14;j++)line(xx+j*.095,y,front,xx+j*.095,y+3.1,front,r()*.46,.058);
      for(let i=0;i<130;i++)dot(xx+r()*1.31,y+3.04*r(),front,.33);
    }
    // Balcony balustrades
    if(k%2===1||k===-2){
      rect(x,y+.86,z,u-.14,v-.14,.53,.045);
      for(let xx=l+.14;xx<b;xx+=1.06)line(xx,y,f-.14,xx,y+.87,f-.14,.68,.036);
      for(let zz=a+.14;zz<f;zz+=1.06)line(b-.14,y,zz,b-.14,y+.87,zz,.54,.036);
    }
    // Bookshelves
    const bx=(k===0||k===-1?-.64:1.44);
    wire(bx,y+1.25,front-.86,1,1.25,.21,.56);
    for(let j=0;j<5;j++){
      const yy=y+.5*j;
      line(bx-1,yy,front-.63,bx+1,yy,front-.63,.87,.035);
      for(let i=0;i<17;i++)if(r()<.73)line(bx-.96+i*.115,yy,front-.64,bx-.96+i*.115,yy+.24+r()*.23,front-.64,.39+r()*.5,.032);
    }
    if(k===0){
      room(1,2.96,y,front+.05,4.1);table(-3.49,y,front-.8,false);plant(-6.21,y,front,.77);
    }else if(k===1){
      room(0,-3.92,y,front,2.21);table(-.87,y,front-.63,false);plant(3.5,y,front-.3,.92);
    }else if(k===-1){
      room(2,5.06,y,front,2.4);
      wire(-3.65,y+.39,front-.56,1.20,.4,.38,.68);
      for(let j=0;j<3;j++)line(-4.85,y+.21*(j+1),front-.18,-2.45,y+.21*(j+1),front-.18,.58,.039);
      for(let j=0;j<22;j++){
        const xx=-5.23-j*.043;
        line(xx,y,front,xx,y+3.03,front,.48,.055);
      }
      wire(-3.71,y+1.51,front-.69,1.49,1.50,.64,.41);
      plant(1.09,y,front-.14,.85);
    }else{
      table(-3.37+r(),y,front-.63,k%2===0);plant(-5.6,y,front-.11,.8);
      table(3.55,y,front-.72,true);
      if(Math.abs(k)===2){
        const sx=k<0?-5.52:4.58;
        panel(sx,y+1.36,front-1.03,1.24,2.61,'light',0x1b1411);
        for(let t=0;t<8;t++)line(sx-.62+t*.17,y,front-.96,sx-.62+t*.17,y+2.75,front-.96,.32,.045,1);
        glow(sx,y+1.01,front-1,4,0xfb5500,.09);
      }
    }
    if(k%2===0){
      table(edge-.8,y,-1.75,k!==-2);plant(edge-.31,y,.34,.7+.25*r());
    }else{
      // Three pendant lights and a long table behind the east curtain wall.
      for(let j=0;j<3;j++){
        const zz=.33-j*1.15,h=1.93+(j%2)*.46;
        line(edge-1,y+h,zz,edge-1,y+3.08,zz,.83,.03);
        if(k>0){
          form(new T.CylinderGeometry(.083,.19,.17,10),edge-1,y+h,zz,1,1,1,0xadb4bb);
          glow(edge-1,y+h-.08,zz+.13,1.65,0xacc1eb,.47);
        }
        wire(edge-.95,y+.49,zz,.22,.31,.22,.6);
      }
      wire(edge-1.56,y+.83,-.83,.46,.04,1.87,1.31);
      for(let t of [-1,1]) wire(edge-1.56,y+.38,-.83+1.62*t,.425,.39,.03,.82);
      plant(edge-.63,y,1.71,.59+r()*.37);
    }
    // Remnants of a scan just outside the floor plate. Points follow the
    // offset slab as it dissolves into sparse streaks and then lone stars.
    for(const dir of [-1,1]) {
      const xx=dir<0?l:b,zz=dir<0?f:a;
      for(let i=0;i<1750;i++) {
        const s=r()**2.2,dd=rr()*2.3+.25;
        dot(xx+dir*s*4.56+rr()*.39,y-.21+rr()*(.69+s*3.33),zz+dir*dd, .49+r()*.96,0,.85);
      }
      for(let j=0;j<34;j++) {
        const yy=y+rr()*1.12, z0=zz+dir*r()*2.3;
        const len=.36+r()**2*3.26;
        for(let i=0;i<28;i++)if(r()<.62)dot(xx+dir*i*.036*len,yy+rr()*.018,z0,.43+r()*.72,0,.81);
      }
    }
    for(let i=0;i<1400;i++){
      const dx=rr()*u*3.1;
      dot(x+dx,y+rr()*3.48,f+rr()*3,.18+r()**5*.84,0,.71);
    }
  }
  const geom=new T.BufferGeometry();
  const attr=new T.InterleavedBuffer(buf.subarray(0,count*7),7);
  geom.setAttribute('position',new T.InterleavedBufferAttribute(attr,3,0));
  geom.setAttribute('rgb',new T.InterleavedBufferAttribute(attr,3,3));
  geom.setAttribute('size',new T.InterleavedBufferAttribute(attr,1,6));
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{scale:{value:1},power:{value:1},colorCast:{value:new T.Vector3(1,1,1)}},
    vertexShader:`
      attribute vec3 rgb; attribute float size; uniform float scale; varying vec3 glow;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        glow=rgb*(1.-smoothstep(32.,49.,-pos.z));
        gl_Position=projectionMatrix*pos;
        gl_PointSize=max(1.1,size*scale);
      }`,
    fragmentShader:`
      varying vec3 glow; uniform float power; uniform vec3 colorCast;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(glow*power*colorCast,1.-smoothstep(.13,.5,d));
      }`
  });
  scene.add(new T.Points(geom,mat));
  panel(-3.71,-4.19,2.09,2.85,2.96,'light',0xf8c975);
  glow(-3.7,-4.16,3.68,6,0xff5600,.29);
  solid(-4.79,-4.19,3.27,.048,3,.067);
  anchors[3]=new T.Vector3(-3.31,-4.2,3.72);
  // Collapse the solid architecture, shelving and books into one draw.
  const fixed=scene.children.filter(o=>o.geometry===box);
  const blocks=new T.InstancedMesh(box,new T.MeshBasicMaterial(),fixed.length);
  fixed.forEach((o,i)=>{
    o.updateMatrix();
    blocks.setMatrixAt(i,o.matrix);blocks.setColorAt(i,o.material.color);scene.remove(o);
  });
  scene.add(blocks);

  // Wind tunnel cover: the glider, gauge and streaks follow the same breeze.
  const x=-3.66,y=-5.67,z=2.98;
  cabinet(x,y,z-.23,1.82,.816);
  solid(x-.19,y+.852,z-.13,.65,.032,.395,0xd9b172).rotation.y=.14;
  solid(x-.1,y+.89,z-.16,.295,.022,.024,0x411804).rotation.y=.21;
  form(new T.CylinderGeometry(.09,.088,.19,13),x-.808,y+.954,z-.25,1,1,1,ink);
  for(let i=0;i<5;i++)solid(x-.808+rr()*.09,y+1.084,z-.262+rr()*.04,.014,.19+r()*.14,.016,i%2?oak:ink).rotation.z=.28-i*.131;
  // Analogue needle on the same dial for every wind setting.
  const cx=x+.61,cy=y+1.104,cz=z-.09;
  solid(cx,y+.89,cz,.36,.095,.22,ink);
  for(const [r,d,colour] of [[.24,0,ink],[.201,.042,brass],[.184,.049,0xffcc78]]){
    form(new T.CylinderGeometry(r,r,.076,40),cx,cy,cz+d,1,1,1,colour).rotation.x=Math.PI*.5;
  }
  for(let i=0;i<=12;i++){
    const a=(i-6)*.316;
    solid(cx+Math.sin(a)*.148,cy+Math.cos(a)*.148,cz+.095,.009,i%3===0?.044:.024,.01,oak).rotation.z=-a;
  }
  const needle=cut([[-.014,-.029],[0,.137],[.014,-.029]],cx,cy,cz+.11,1,ink);
  oval(cx,cy,cz+.117,.023,.023,.022,ink);
  glow(cx,cy,cz+.121,.85,0xffb24a,.42);

  const bird=new T.Group();scene.add(bird);
  function fold(colour,points) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    const part=form(geo,0,0,0,1,1,1,colour);
    bird.add(part);
  }
  const nose=[-.62,0,0],keel=[.079,-.234,0],crest=[.172,.024,0];
  fold(0x753216,[nose,keel,crest]);
  fold(0xda8128,[nose,[.046,-.184,.039],crest]);
  for(const side of [-1,1]){
    const shoulder=[.172,.022,.039*side];
    const corner=[.447,.135,.46*side];
    const edge=[.43,.136,.431*side];
    fold(side>0?0xffc369:0xfff5bf,[nose,shoulder,corner]);
    fold(0xffffdb,[nose,edge,[.447,.136,.46*side]]);
    fold(0xffecad,[nose,crest,shoulder]);
  }
  let phase=0,previous=0;
  const slices=64,levels=[-1,-.63,-.27,.27,.63,1];
  const field=levels.map((band,i)=>{
    const positions=new T.BufferAttribute(new Float32Array((slices+1)*3),3);
    positions.setUsage(T.DynamicDrawUsage);
    const basis=new T.BufferGeometry();
    basis.setAttribute('position',positions);
    const m=new T.LineBasicMaterial({color:0xffe288,transparent:true,depthWrite:false});
    const path=new T.Line(basis,m);
    path.frustumCulled=false;
    const run=basis.clone();
    run.setAttribute('position',positions);
    const dash=new T.Line(run,new T.LineBasicMaterial({color:0xfff9e8,transparent:true,depthWrite:false}));
    dash.frustumCulled=false;
    scene.add(path,dash);
    return {band,positions,path,dash};
  });
  animate.push(time=>{
    const wind=.4+.088*Math.sin(time*.73)+.033*Math.sin(time*1.51);
    phase+=(time-previous)*wind;
    previous=time;
    const lift=Math.sqrt(wind);
    const px=x-.089+wind*.17+.044*lift*Math.sin(phase*3.3);
    const py=y+1.126+1.27*lift+wind*.085*Math.sin(phase*4.47);
    bird.position.set(px,py,z-.337);
    bird.rotation.set(.212+.15*wind+.07*lift*Math.sin(phase*4.917),.018+.175*wind*Math.sin(phase*2.71),.19-.55*lift+.064*wind*Math.cos(phase*6.01));
    needle.rotation.z=1.84-3.68*wind+.034*wind*Math.sin(phase*13.1);
    for(let i=0;i<field.length;i++){
      const {band,positions,path,dash}=field[i];
      path.material.opacity=.093+.301*lift;
      dash.material.opacity=.155+.77*lift;
      for(let j=0;j<=slices;j++){
        const u=j/slices,xx=x-1.29+2.43*u;
        const rad=xx-px;
        const envelope=Math.exp(-rad*rad*3.91);
        const yy=py+band*.379+Math.sign(band)*envelope*(.169-.048*Math.abs(band))
          -.113*rad*lift+.031*wind*Math.sin(8*rad+band*3-phase*9);
        positions.setXYZ(j,xx,yy,z-.52-.082*Math.abs(band));
      }
      positions.needsUpdate=true;
      const tail=Math.floor(((phase*(.89+i*.028)+.373*i)%1)*(slices+12))-12;
      dash.geometry.setDrawRange(Math.max(0,tail),Math.max(0,Math.min(12+Math.min(0,tail),slices+1-tail)));
    }
  });
  // Only these isolated motes move. The architectural cloud stays perfectly still.
  const stardust=new T.BufferGeometry(), positions=[];
  for(let i=0;i<(compact?460:870);i++)positions.push(rr()*19,rr()*17,2.75+r()*3.3);
  stardust.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const dust=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{time:{value:0},scale:mat.uniforms.scale},
    vertexShader:`
      uniform float time,scale; varying float light;
      void main(){
        float seed=position.x*4.72+position.z*.16;
        float a=time*(.087+sin(seed)*.037)+seed;
        vec3 p=position+vec3(.47*sin(a),.93*cos(a*.71),.17*sin(a*.91));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=scale*(.65+.34*cos(seed));
        light=.43+.23*sin(a*1.24);
      }`,
    fragmentShader:`
      varying float light;
      void main(){ gl_FragColor=vec4(.91,.83,.72,light*(1.-smoothstep(.09,.5,length(gl_PointCoord-.5)))); }`
  });
  const points=new T.Points(stardust,dust);scene.add(points);
  function live(time){
    dust.uniforms.time.value=time;
    for(const move of animate)move(time);
  }
  function hang(images,chosen) {
    prints.forEach(({mesh,original},i)=>{
      const photo=prints[i]
      const src=images?.[i]?.src
      if(src&&photo.src!==src){
        photo.texture?.dispose()
        photo.texture=null;photo.src=src
      }
      if(images?.[i]?.naturalWidth&&!photo.texture){
        const canvas=document.createElement('canvas');canvas.width=340;canvas.height=420;
        const ctx=canvas.getContext('2d'), img=images[i],size=Math.min(img.naturalWidth,img.naturalHeight)
        ctx.fillStyle='#f8d89f';ctx.fillRect(0,0,340,420);
        // Local file origins cannot safely upload arbitrary posters as WebGL textures.
        if(src.startsWith('file:')||(/^https?:/.test(src)&&new URL(src).origin!==location.origin)){
          ctx.fillStyle='#341c16';ctx.fillRect(20,20,300,300)
          ctx.fillStyle='#ffd6ac';ctx.beginPath();ctx.moveTo(125,106);ctx.lineTo(233,170);ctx.lineTo(125,234);ctx.fill()
        }else ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,20,20,300,300)
        ctx.fillStyle='#8c4b24';ctx.fillRect(134,355,72,4)
        photo.texture=new T.CanvasTexture(canvas)
        photo.texture.colorSpace=T.SRGBColorSpace
      }
      mesh.material.map=images&&photo.texture||original
      mesh.material.color.set(!images||chosen===i?0xffffff:0xd6bca0)
      mesh.scale.set(.39,.482,1).multiplyScalar(images&&chosen===i?1.12:1)
    })
  }
  return {mat,anchors,live,hang};
}

// The same geometry, projection and clock stay alive from the window to the roof.
export function mount(container, openStory, rumble, catChanged) {
  const root=document.createElement('div');
  root.className='nt-room';
  const renderer=new T.WebGLRenderer({alpha:FLAT_PLATE,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x050506,FLAT_PLATE?0:1);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
  const {anchors,mat,live,hang}=model(scene,container.clientWidth<=760);
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');
  root.append(canvas);container.append(root);
  const sky=createSky(root,scene,mat,rumble);
  const cat=createCat(scene,anchors),roof=createRoof(scene,root);
  const transition=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,
    uniforms:{city:{value:null},stars:{value:null},lift:{value:0}},
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D city,stars; uniform float lift;varying vec2 st;
      void main(){
        vec3 dusk=texture2D(city,st+vec2(0.,lift*.16)).rgb;
        vec3 sky=texture2D(stars,st-vec2(0.,(1.-lift)*.22)).rgb;
        gl_FragColor=vec4(mix(dusk,sky,smoothstep(.06,.87,lift)),1.);
        #include <colorspace_fragment>
      }`
  }));
  transition.renderOrder=-10000;transition.frustumCulled=false;scene.add(transition);
  const stop=new AbortController();
  const register=(obj,ev,f)=>obj.addEventListener(ev,f,{signal:stop.signal});
  const clamp=T.MathUtils.clamp;
  const labelSizes=[];
  let w=0,h=0,unit=1,phone=false, selected=1, angle=.6,tilt=.165,target=angle,targetTilt=tilt;
  let raf=0,grab=null,disposed=false;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const mix=T.MathUtils.lerp;
  let last=0,activeTime=0,anim=!reduce.matches,pixel=1,forceNext=false;
  let onFirstFrame=null;
  let glide=null,room=null, pose=null,catRoom=0,nextMove=14;
  let roofYaw=.35,roofPitch=.213,catX=0,catY=0,catRadius=0,catState;
  const projected=new T.Vector3(),pointer={x:-1,y:-1};
  const nearCat=(x,y)=>Math.hypot(x-catX,y-catY)<catRadius;
  const jump=n=>{
    catRoom=n;cat.set(n);catChanged(n);nextMove=activeTime+22;request(true);
  };
  const cameraPos=new T.Vector3(),center=new T.Vector3();
  const cameraDepth=[.69,1.07,.86,.73];
  const closeup=[
    {a:.26,b:.059,zoom:2.87},
    {a:.32,b:.047,zoom:2.5},
    {a:.22,b:-.068,zoom:2.93},
    {a:.33,b:-.044,zoom:2.69},
  ];
  // Orbit only the occupied façade. Keep all four interiors on the near side.
  const minYaw=-.38, maxYaw=.94, mid=.49, sweep=.205, period=28;
  const startPhase=Math.PI-Math.asin((.6-mid)/sweep);
  let phase=startPhase, waitFor=0, restart=false, lockPin=null, lockTrack=false;
  let suppressClick=false, easeIn=1, lastBearing=0;
  const bearing=createBearing(root,a=>{
    skipArrival();
    target=angle=a; waitFor=5.5; restart=true;
    bearing.hideTips();request(true);
  },down=>{
    lockTrack=down;
    if(!down)waitFor=Math.max(waitFor,1.25);
    request(true);
  },register,minYaw,maxYaw);
  function freeze(seconds){
    waitFor=Math.max(waitFor,seconds);
    if(room===null&&!glide&&!grab){target=angle;targetTilt=tilt}
  }
  function cruise(dt) {
    if(lockPin!==null || lockTrack || (root.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')))return false;
    if(waitFor>0){waitFor=Math.max(0,waitFor-dt);return false}
    if(restart){
      const d=clamp((target-mid)/sweep,-.86,.86);
      phase=d>0?Math.PI-Math.asin(d):Math.asin(d);
      easeIn=0;restart=false;
    }
    easeIn=Math.min(1,easeIn+dt*.62);
    const s=easeIn*easeIn*(3-2*easeIn);
    phase=(phase+dt*tau/period*s)%tau;
    const yaw=mid+sweep*Math.sin(phase), pitch=.165+.026*Math.sin(phase-startPhase);
    // After a manual drag, ease back from any angle at a bounded speed.
    target+=clamp(yaw-target,-.071*dt*s,.071*dt*s);
    targetTilt+=clamp(pitch-targetTilt,-.028*dt*s,.028*dt*s);
    return true;
  }
  const pins=anchors.map((_,i)=>{
    const btn=document.createElement('button');
    btn.type='button';btn.className='nt-pin';
    const text=names[i];
    btn.setAttribute('aria-label',text);
    const title=document.createElement('span');title.textContent=text;
    btn.append(title);root.append(btn);
    register(btn,'click',e=>{
      if(suppressClick&&e.detail!==0){e.preventDefault();return}
      if(room!==null||(glide&&e.detail))return;
      if(e.detail&&nearCat(e.clientX,e.clientY)&&!e.target.closest('span'))location.hash='cat';
      else openStory(i===3?6:i);
    });
    register(btn,'pointerenter',e=>{
      if(e.pointerType!=='mouse'||grab||room!==null)return;
      lockPin=i;freeze(.4);pick(i);
    });
    register(btn,'pointerleave',()=>{if(lockPin===i){lockPin=null;waitFor=Math.max(waitFor,.48)}});
    register(btn,'focus',()=>{if(!grab){freeze(.7);pick(i)}});
    return btn;
  });
  function pick(i){
    if(i===6)i=3;
    if(i<0||i>3||!Number.isInteger(i))i=1;
    selected=i;place();
  }
  function place(){
    if(room!==null||glide)return;
    for(let i=0;i<pins.length;i++){
      // Place each hit area at half-depth so the exposed side wall can
      // be clicked as well as the front window when orbiting.
      const a=anchors[i].clone();
      a.z-=[.69,1.07,.86,.73][i];
      const node=pins[i], p=a.project(camera);
      const x=(1+p.x)*w*.5,y=(1-p.y)*h*.5;
      node.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';
      node.style.width=Math.max(46,unit*(i===1?4.22:i===3?2.73:2.49))+'px';
      node.style.height=Math.max(46,unit*2.94)+'px';
      node.classList.toggle('nt-on',i===selected);
      if(i!==selected)continue;
      const label=labelSizes[i]||node.firstElementChild.offsetWidth;
      const edge=phone?12:Math.min(75,w*.044);
      const minX=phone?edge:w*.39, maxX=w-edge;
      const right=phone?x<w*.47:w-x>label+unit*1.33+edge;
      const near=(i===1?2.26:1.32)*unit;
      const limit=right?maxX-x:x-minX;
      let offset=0;
      let dist=clamp(limit-label,0,Math.min(phone?155:360,w*.24));
      if(i===3||i===2) {
        const pair=anchors[5-i].clone();pair.z-=i===3?.86:.73;
        const other=pair.project(camera);
        const gap=Math.abs((other.x-p.x)*w*.5);
        if((i===3&&right)||(i===2&&!right)) {
          const free=gap-label-1.46*unit;
          if(free>unit*1.12)dist=Math.min(free,dist);
          else if(free<unit*1.1){
            dist=Math.max(0,Math.min(dist,gap*.5-label*.5));
            offset=clamp(unit*1.65+8,27,87);
          }
        }
      }
      const x0=clamp(right?x+dist:x-dist-label,minX,maxX-label);
      dist=right?x0-x:x-x0-label;
      node.style.setProperty('--nt-dy',offset+'px');
      node.classList.toggle('nt-left',!right);
      node.style.setProperty('--nt-line',Math.max(0,dist-near)+'px');
      node.style.setProperty('--nt-dist',dist+'px');
    }
  }
  function inspect(value) {
    const n=value===6?3:value;
    if(n!==room){
      const viaRoof=room==='roof'||n==='roof';
      const duration=viaRoof?1910:(room==='cat'||n==='cat'?1150:n===null?760:900);
      glide=pose&&anim?{start:performance.now(),from:{...pose},duration,viaRoof}:null;
      lockPin=null;lockTrack=false;waitFor=1.2;nextMove=activeTime+17;
      grab=null;suppressClick=false;root.classList.remove('nt-drag','nt-highlight');
      room=n;
    }
    if(Number.isInteger(n))selected=n;
    bearing.show(n===null);
    root.classList.toggle('nt-reading',Number.isInteger(room));
    root.classList.toggle('nt-cat',room==='cat');
    root.classList.toggle('nt-roof',room==='roof');
    root.classList.toggle('nt-moving',!!glide);
    pins.forEach(p=>p.hidden=room!==null);
    request(true);
  }
  // One orthographic camera. Store absolute world targets plus normalized framing
  // so a reversal mid-flight starts at the current frame, not a preset.
  function skipArrival(){
    if(!glide?.arrival)return;
    glide=null;root.classList.remove('nt-moving');request(true);
  }
  function destination(view=room){
    if(view==='roof'){
      const s=phone?Math.min(w*1.07,h*.577):Math.min(w*.61,h*.993);
      return {x:0,y:21.2,z:0,a:roofYaw+.085*Math.sin(activeTime*.28),b:-roofPitch-.012*Math.sin(activeTime*.22),
        scale:s/13.5,cx:phone?.49:.681,cy:phone?.318:.545,inside:0,roof:1,cat:0};
    }
    if(view==='cat'){
      const {center,yaw,pitch,zoom}=catState;
      const base=phone?Math.min(w/3.38,h/7.8):Math.min(w/7.84,h/4.52);
      return {x:center.x,y:center.y,z:center.z,a:yaw,b:-pitch,scale:zoom*base,
        cx:phone?.5:.68,cy:phone?.311:.498,inside:0,roof:0,cat:1};
    }
    if(view===null)return {x:0,y:0,z:0,a:angle,b:tilt,scale:unit,cx:phone?.546:.693,cy:phone?.3:.46,inside:0,roof:0,cat:0};
    const mobile=w<=900&&h>=w;
    const anchor=anchors[view],current=closeup[view];
    const cap=mobile?Math.min(w/4.89,h/10.4):Math.min(w/10.7,h/5.24);
    return {x:anchor.x+(view===3?-.36:0),y:anchor.y+(view===1?.11:0),z:anchor.z-cameraDepth[view],
      a:current.a,b:current.b,scale:Math.min(unit*current.zoom*1.1,cap),cx:mobile?.5:.73,cy:mobile?.22:.51,inside:1,roof:0,cat:0};
  }
  function frame(now){
    const end=destination();
    if(glide&&anim){
      // Keep the URL and controls on home. Only the camera starts at the cat.
      if(glide.arrival&&!glide.from){
        // Match the still while it dissolves. Inputs can interrupt from frame one.
        glide.from=destination('cat');
        return glide.from;
      }
      const u=clamp((now-glide.start)/glide.duration,0,1),t=u*u*(3-2*u);
      const a=glide.from;
      if(u<1){
        const f={};
        for(const k of Object.keys(end))f[k]=mix(a[k],end[k],t);
        const ease=Math.sin(t*Math.PI);
        const retreat=glide.viaRoof?.42:clamp(Math.abs(end.x-a.x)*.05,0,.34);
        f.scale=Math.exp(mix(Math.log(a.scale),Math.log(end.scale),t))*(1-retreat*ease);
        f.a+=ease*(glide.viaRoof?.24:.041);
        return f;
      }
    }
    if(glide){glide=null;root.classList.remove('nt-moving')}
    return end;
  }
  // Screen anchors for the lamp, desk objects and hanging prints.
  // Using the live camera keeps targets on the artwork during viewport changes.
  let interior=null
  const props=[
    [[-.288,.297,-.83]],
    [[-1.01,.35,-.46],[-.85,-.41,-.59],[1.02,-.46,-.68]],
    [[-.515,.665,-1.25],[.01,.579,-1.212],[.535,.651,-1.174]]
  ]
  function placeObjects() {
    if(!interior||glide||!props[room])return
    props[room].forEach(([x,y,z],i)=>{
      if(room===1&&i===0){
        x+=Math.sin(activeTime*.56)*.178
        y+=.112*Math.sin(activeTime*1.75)
        z+=.082*Math.sin(activeTime*.7)
      }
      const p=projected.set(x,y,z).add(anchors[room]).project(camera)
      interior(i,(1+p.x)*w*.5,(1-p.y)*h*.5,pose.scale)
    })
  }
  function draw(now){
    raf=0;
    if(disposed||!w||!h||document.hidden)return;
    const elapsed=last?now-last:16;
    if(!forceNext&&anim&&!glide&&!grab&&elapsed<(Number.isInteger(room)?41:31)){request();return}
    forceNext=false;last=now;
    const sec=clamp(elapsed/1000,0,.1);
    if(anim)activeTime+=sec;
    if(room===null){
      const cruising=anim&&(!glide||glide.arrival)&&!grab&&cruise(sec);
      const k=anim&&!cruising?1-Math.exp(-sec*(grab?38:11)):1;
      angle=mix(angle,target,k);tilt=mix(tilt,targetTilt,k);
      if(anim&&!grab&&lockPin===null&&!glide&&activeTime>=nextMove)jump((catRoom+1)%4);
    }
    catState=cat.update(activeTime,anim);
    pose=frame(now);
    const {a,b,scale,cx,cy,inside,cat:follow,roof:up}=pose;
    const x=cx*w,y=cy*h;
    if(inside>0){
      root.style.setProperty('--nt-center',y+'px');
      root.style.setProperty('--nt-outer',1.95*scale+'px');
      root.style.setProperty('--nt-inner',1.43*scale+'px');
      root.style.setProperty('--nt-alpha',inside.toFixed(3));
    }
    camera.left=-x/scale;camera.right=(w-x)/scale;camera.top=y/scale;camera.bottom=(y-h)/scale;
    camera.updateProjectionMatrix();
    center.set(pose.x,pose.y,pose.z);
    cameraPos.set(40*Math.sin(a)*Math.cos(b),-40*Math.sin(b),40*Math.cos(a)*Math.cos(b));
    camera.position.copy(cameraPos.add(center));camera.lookAt(center);camera.updateMatrixWorld();
    const worldSize=clamp(unit*.044,1.34,2.58)*(1+inside*.36);
    mat.uniforms.scale.value=pixel*mix(worldSize,phone?2.21:3.12,follow);
    mat.uniforms.power.value=mix(clamp(unit*.028,.74,1.34),1.07,follow);
    projected.copy(catState.position);projected.y+=.39;projected.project(camera);
    catX=(1+projected.x)*w*.5;catY=(1-projected.y)*h*.5;
    catRadius=Math.max(phone?13:11,scale*.62);
    const gaze=pointer.x<0?0:1/scale;
    cat.look(clamp((pointer.x-catX)*gaze,-1,1),clamp((pointer.y-catY)*gaze,-1,1));
    if(follow)canvas.style.cursor=nearCat(pointer.x,pointer.y)?'pointer':'';
    live(activeTime);
    const city=sky.render(w,h,phone,activeTime,inside+follow*.86,anim,up);
    const stars=roof.update(w,h,phone,activeTime,anim,up,a,-b);
    transition.visible=up>0&&up<1&&!!city&&!!stars;
    if(transition.visible){
      const u=transition.material.uniforms;
      u.lift.value=up;u.city.value=city;u.stars.value=stars;scene.background=null;
    }else if(up>=.5&&stars){scene.background=stars;scene.backgroundIntensity=1}
    if(FLAT_PLATE&&room===null)scene.background=null;
    renderer.render(scene,camera);
    if(onFirstFrame){
      // The first draw may compile shaders. Start the dissolve and camera
      // clocks together, without counting that work against the pullback.
      if(glide?.arrival)glide.start=performance.now()+220;
      onFirstFrame();onFirstFrame=null;
    }
    placeObjects();
    if(room===null&&(!glide||glide.arrival)){
      if(!glide)place();
      if(Math.abs(angle-lastBearing)>.00005||!lastBearing)bearing.update(angle);
      lastBearing=angle;
    }
    if(anim)request();
  }
  function request(force=false){
    if(force)forceNext=true;
    if(!disposed&&!raf)raf=requestAnimationFrame(draw);
  }
  function resize(){
    w=root.clientWidth;h=root.clientHeight;
    if(!w||!h)return;
    phone=w<=760&&h>=w;
    unit=phone?Math.min(w/18.5,h/32.8):Math.min(w/32.8,h/18.65);
    pixel=Math.min(window.devicePixelRatio||1,phone?2.35:1.7,Math.sqrt(4600000/(w*h)));
    renderer.setPixelRatio(pixel);renderer.setSize(w,h,false);
    root.classList.toggle('nt-phone',phone);root.classList.toggle('nt-vertical',w<=900&&h>=w);
    root.classList.toggle('nt-slim',phone||w<1160);
    pins.forEach((pin,i)=>{
      pin.firstElementChild.textContent=phone||w<1160?short[i]:names[i]||short[i];
      labelSizes[i]=pin.firstElementChild.offsetWidth;
    });
    request(true);
  }
  register(document,'visibilitychange',()=>{
    last=0;lockPin=null;
    if(!document.hidden)request(true);
  });
  register(root,'pointerdown',e=>{
    skipArrival();
    if((room!==null&&room!=='roof')||glide||e.button!==0||grab||e.target.closest('.moon-door'))return;
    suppressClick=false;freeze(.9);
    if(room===null){target=angle;targetTilt=tilt}
    const control=e.target.closest('.nt-pin')||canvas;
    grab={x:e.clientX,y:e.clientY,a:room==='roof'?roofYaw:angle,b:room==='roof'?roofPitch:tilt,id:e.pointerId,control,dragged:false};
    control.setPointerCapture(e.pointerId);
  });
  register(root,'pointermove',e=>{
    pointer.x=e.clientX;pointer.y=e.clientY;
    if(!grab||e.pointerId!==grab.id)return;
    const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
    if(!grab.dragged&&Math.hypot(dx,dy)<(e.pointerType==='touch'?7:4))return;
    if(!grab.dragged){
      grab.dragged=true;lockPin=null;suppressClick=true;
      root.classList.add('nt-drag');bearing.hideTips();
    }
    if(room==='roof'){
      const span=pose.scale*13.5;
      roofYaw=grab.a-dx*4/span;roofPitch=clamp(grab.b+dy*1.9/span,.038,.631);
    }else{
      target=clamp(grab.a-dx/unit*.088,minYaw,maxYaw);
      targetTilt=clamp(grab.b+dy/unit*.034,-.07,.28);
    }
    request(true);
  });
  register(root,'pointerleave',()=>pointer.x=-1);
  register(canvas,'click',e=>{
    if(glide||suppressClick||!nearCat(e.clientX,e.clientY))return;
    if(room==='cat'){cat.play();request(true)}
    else if(room===null)location.hash='cat';
  });
  function endDrag(e){
    if(!grab||e.pointerId!==grab.id)return;
    const moved=grab.dragged;
    grab=null;root.classList.remove('nt-drag');
    if(moved){waitFor=5.5;restart=true}
    request(true);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])register(root,type,endDrag);
  const ro=new ResizeObserver(resize);ro.observe(root);resize();
  return {
    focus:pick, inspect,
    arrive(ready){
      onFirstFrame=ready;
      if(anim&&room===null&&!pose){
        glide={arrival:true,duration:1350};
        root.classList.add('nt-moving');
      }
      request(true);
    },
    targetObjects(fn){interior=fn;request(true)},
    hang(images,i){hang(images,i);request(true)},
    set(minutes,weather){sky.set(minutes,weather);request(true)},
    jump, play(){cat.play();request(true)},
    constellation(i){roof.set(i);request(true)},
    spotlight(value){
      if(room!==null||grab)return;
      root.classList.toggle('nt-highlight',value!=null);
      if(value!=null)pick(value)
    },
    reset(){
      skipArrival();
      if(room==='roof'){roofYaw=.35;roofPitch=.213;request(true);return}
      if(room==='cat'){jump(0);return}
      target=.6;targetTilt=.165;grab=null;phase=startPhase;easeIn=1;restart=false;
      waitFor=1.75;lockPin=null;lockTrack=false;root.classList.remove('nt-drag');
      bearing.reset();inspect(null);pick(1)
    },
    motion(state){
      const play=Boolean(state);
      if(!play&&anim&&!grab&&!glide&&room===null){target=angle;targetTilt=tilt}
      if(play!==anim)last=0;
      anim=play;request(true)
    },
    destroy(){
      disposed=true;bearing.destroy();roof.destroy();sky.destroy();cancelAnimationFrame(raf);ro.disconnect();stop.abort();
      const resources=new Set();
      scene.traverse(o=>{
        if(o.isInstancedMesh)resources.add(o);
        if(o.material)resources.add(o.material);
        if(o.material?.map)resources.add(o.material.map);
        if(o.geometry)resources.add(o.geometry);
      });
      resources.forEach(res=>res.dispose());
      renderer.dispose();renderer.forceContextLoss();root.remove();
    }
  }
}
