import * as T from 'three';
const {sin,cos,PI,max,min}=Math;
const {lerp,clamp,smoothstep}=T.MathUtils;
const V=(...xyz)=>new T.Vector3(...xyz);
const smooth=x=>smoothstep(x,0,1);

function kitten(scene){
  const root=new T.Group();scene.add(root);
  const sphere=new T.SphereGeometry(1,24,16), colors=new Map();
  const fur=new T.ShaderMaterial({
    vertexShader:`varying vec3 N;
      void main(){
        vec4 point=vec4(position,1.);
        #ifdef USE_INSTANCING
          point=instanceMatrix*point;
        #endif
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*point;
      }`,
    fragmentShader:`varying vec3 N;
      void main(){
        vec3 n=normalize(N);
        float glint=max(0.,dot(n,normalize(vec3(-.7,.5,-.15))));
        vec3 col=mix(vec3(.004,.0028,.005),vec3(.026,.013,.017),.5+.5*n.y);
        col+=vec3(.93,.30,.038)*pow(1.-abs(n.z),4.)*(.065+.78*glint);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  function add(parent,obj,x=0,y=0,z=0){
    parent.add(obj);obj.position.set(x,y,z);return obj;
  }
  function mesh(parent,geo,color,x,y,z){
    if(color&&!colors.has(color))colors.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
    return add(parent,new T.Mesh(geo,color?colors.get(color):fur),x,y,z);
  }
  function oval(parent,x,y,z,w,h,d,c){
    const o=mesh(parent,sphere,c,x,y,z);o.scale.set(w,h,d);return o;
  }
  function cord(p,pts,r,c){
    return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),16,r,6),c);
  }
  function patch(parent,pts,c){
    return mesh(parent,new T.ShapeGeometry(new T.Shape(pts.map(a=>new T.Vector2(...a)))),c);
  }
  const torso=add(root,new T.Group()),head=add(torso,new T.Group(),-.04,.52,.005);
  oval(torso,.01,.275,0,.164,.265,.156).rotation.z=.16;
  const rump=oval(torso,.096,.123,0,.179,.127,.142);
  const eyes=[],ears=[],paws=[],feet=[];
  oval(head,0,0,0,.246,.204,.199);
  oval(head,0,-.049,.006,.255,.149,.185);
  const gold=0xffdb70,white=0xfffeed;
  for(const side of [-1,1]){
    const ear=add(head,new T.Group(),side*.156,.092,-.025);
    const tip=mesh(ear,new T.ConeGeometry(.112,.26,24),null,0,.074,0);
    tip.scale.z=.51;
    const pink=patch(ear,[[-.067,.009],[0,.159],[.063,.009]],0x713523);
    pink.position.z=.051;pink.rotation.x=-.19;
    ears.push(ear);
    const eye=add(head,new T.Group(),side*.104,-.004,.184);
    oval(eye,0,0,0,.056,.063,.018,gold);
    const pupil=add(eye,new T.Group(),0,0,.015);
    oval(pupil,0,0,0,.031,.053,.009,0x100809);
    oval(pupil,-.011,.026,.011,.012,.014,.005,white);
    oval(pupil,.013,-.024,.010,.005,.005,.004,white);
    eyes.push({eye,pupil});
    for(let j=0;j<3;j++){
      const y=-.065-j*.022;
      cord(head,[[side*.121,y,.167],[side*.26,y+.027-.021*j,.163],[side*(.38-.017*j),y+.017-.035*j,.122]],.0027,0x602e16);
    }
    cord(head,[[0,-.088,.194],[side*.022,-.104,.185],[side*.047,-.093,.178]],.004,0xf3bd78);
    const front=add(torso,new T.Group(),side*.069-.043,.239,.101);
    oval(front,0,-.094,0,.051,.126,.054);
    oval(front,-.012,-.204,.013,.064,.037,.065);
    paws.push(front);
    const back=add(torso,new T.Group(),.13+side*.037,.167,-.06);
    oval(back,0,-.052,0,.071,.092,.058);
    oval(back,-.018,-.132,0,.082,.036,.069);
    feet.push(back);
  }
  patch(head,[[-.022,-.066],[.022,-.066],[0,-.088]],0xffbb8f).position.z=.198;
  oval(torso,-.015,.369,.016,.169,.027,.171,0xd13e15);
  const bell=oval(torso,-.042,.319,.192,.035,.035,.035,0xf2a830);
  oval(bell,-.3,.3,.85,.19,.15,.07,white);
  // The tail links only translate and scale uniformly. Draw them together.
  const tail=new T.InstancedMesh(new T.SphereGeometry(1,14,10),fur,27);
  const link=new T.Matrix4();
  tail.instanceMatrix.setUsage(T.DynamicDrawUsage);
  tail.boundingSphere=new T.Sphere(V(.42,.31,0),.72);
  torso.add(tail);
  const ball=add(root,new T.Group(),-.397,.094,.135);
  const wool=oval(ball,0,0,0,.093,.093,.093,0xcd3d11);
  for(let i=0;i<7;i++){
    const ring=mesh(wool,new T.TorusGeometry(.993,.043,5,40),i%2?0xff9a40:0xee6c27);
    ring.rotation.set(.54+i*.68,1.09+.31*i,.42);
  }
  const loose=cord(root,[[-.45,.038,.142],[-.54,.012,.13],[-.612,.022,.082],[-.704,.008,.12]],.007,0xe85515);
  const rope=loose.geometry.attributes.position;
  const relaxed=rope.array.slice(),up=V(0,1,0);
  const shadow=oval(root,.036,-.003,0,.33,.013,.2,0x190c09);
  return {root,pose(t,run,dir,leap,bounce,look,aim){
    const stride=t*17,pace=run*.013*sin(stride*2),pounce=sin(PI*bounce);
    const wave=sin(t*1.7);
    const blink=1-.984*max(0,cos(t*1.635+1))**210;
    const jump=max(0,sin(PI*clamp((bounce-.19)/.52,0,1)));
    // Turn around the vertical axis when taking off. Keep the eyes on the viewer
    // while the haunches and tail swing behind the shoulders.
    const right=dir===1?smooth(run*1.55):0;
    const facing=1-2*right;
    torso.rotation.y=-right*PI;
    torso.scale.x=1+.23*leap;
    torso.position.set(-jump*.195,pace+.29*jump,0);
    torso.scale.y=1+wave*.012-.12*run-.175*leap-.19*sin(PI*min(1,bounce/.19));
    head.position.set(-.04-.138*run-.044*pounce,.516+.008*wave-run*.063,-.002);
    head.rotation.set(-.055+.065*sin(t*.74)+.34*pounce+aim*.16,0,.125*sin(t*.99)+.19*jump);
    head.rotateOnWorldAxis(up,right*PI+facing*(-.13+.135*sin(t*.92)-.43*run-.23*pounce+.27*look));
    rump.position.x=.098+.074*run;
    for(let i=0;i<2;i++){
      const side=i===0?-1:1;
      const {eye,pupil}=eyes[i];
      eye.scale.y=blink;
      pupil.position.x=-.006+.007*wave-.009*pounce+.009*look;
      pupil.position.y=.004*sin(t*.74)-.008*pounce-.006*aim;
      ears[i].rotation.z=-side*(.29+.055*wave+.34*max(0,cos(2.48*t+i*1.2))**43);
      const f=side*sin(stride),b=-side*cos(stride);
      paws[i].position.x=side*.069-.043-.08*run;
      paws[i].rotation.z=run*(.64*f-.72*leap)-jump*(i?.28:1.23);
      feet[i].position.x=.13+side*.037+.05*run;
      feet[i].rotation.z=run*(.67*b+.72*leap);
    }
    let x=.19+.06*run,y=.093,z=-.02;
    for(let i=0;i<tail.count;i++){
      const a=i/26,angle=.42+a*1.58+max(0,a-.55)**2*13.5+.137*sin(t*1.78-3.2*a)-.40*run;
      x+=cos(angle)*.028;y+=sin(angle)*.028;z-=.005*sin(a*PI);
      const radius=.047-.016*a;
      link.makeScale(radius,radius,radius).setPosition(x,y,z);
      tail.setMatrixAt(i,link);
    }
    tail.instanceMatrix.needsUpdate=true;
    shadow.visible=run<.05;
    ball.visible=loose.visible=run<.02;
    ball.rotation.z=t*.064+bounce*4*PI;
    const hop=.189*jump+.21*Math.abs(sin(PI*clamp((bounce-.49)/.32,0,1)))*pounce;
    const drift=.077*pounce-.164*jump;
    ball.position.set(-.397+drift,.094+hop,.136);
    if(run<.02){
      for(let j=0;j<rope.count;j++){
        const weight=(1-(j/rope.count))**2;
        rope.setX(j,relaxed[j*3]+weight*drift);
        rope.setY(j,relaxed[j*3+1]+weight*hop);
      }
      rope.needsUpdate=true;
    }
  }};
}

// World-space rig. Its lifetime, clock and rendering all belong to the tower.
export function createCat(scene,anchors){
  const group=new T.Group();
  group.name='night-cat';
  scene.add(group);
  const cat=kitten(group),center=V(),position=V();
  const halo=new T.Mesh(new T.PlaneGeometry(2.5,2.5),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{alpha:{value:0}},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform float alpha;void main(){
      vec2 d=st-.5;gl_FragColor=vec4(1.,.49,.146,alpha*exp(-dot(d,d)*22.));
    }`
  }));
  cat.root.add(halo);halo.position.set(0,.36,-.2);
  // Dust briefly catches the lamp light as the cat crosses each dark balcony.
  const sparkShape=new T.Shape();
  for(let i=0;i<8;i++){
    const angle=i*PI/4, radius=i%2?.29:1;
    sparkShape[i?'lineTo':'moveTo'](cos(angle)*radius,sin(angle)*radius*1.28);
  }
  const sparks=new T.InstancedMesh(new T.ShapeGeometry(sparkShape),new T.MeshBasicMaterial({color:0xffce65}),16);
  const spark=new T.Object3D();sparks.frustumCulled=false;group.add(sparks);
  const rooms=[
    [.335,-.764,-.42,0,-.105,-.644,.17,.061,1],
    [-.785,-1.388,.106,0,-.115,-.562,.135,.038,.826],
    [-.09,-.89,-.322,0,-.1,-.61,.195,.05,.965],
    [-.528,-.595,-.685,-.358,-.085,-.89,.156,.047,1]
  ].map(([x,y,z,cx,cy,cz,yaw,pitch,scale],i)=>({pos:anchors[i].clone().add(V(x,y,z)),focus:anchors[i].clone().add(V(cx,cy,cz)),yaw,pitch,scale}));
  // Repeated clicks can start a leap while the previous one is still airborne.
  // Measure remaining headroom from the original building, never the last apex.
  const ceiling=max(...rooms.map(r=>r.pos.y))+1.65;
  const front=max(...rooms.map(r=>r.pos.z))+2.2;
  const duration=1.82,playDuration=1.44,focus=V();
  let room=0,start=rooms[0],travelStart=-Infinity,playStart=-Infinity;
  let zoom=1,yaw=.17,pitch=.061,now=0,dx=0,dy=0,gazeX=0,gazeY=0;
  let pendingPlay=false,stillPose=0;
  function set(i){
    if(!Number.isInteger(i)||!rooms[i]||room===i)return;
    // A second request in flight takes off from the cat's current location.
    start={desk:room===1,focus:center.clone(),pos:position.clone(),scale:zoom,
      yaw:yaw-.042*sin(now*.423),pitch:pitch-.013*cos(now*.416)};
    room=i;travelStart=now;
    playStart=-Infinity;pendingPlay=false;stillPose=0;
  }
  function play(){pendingPlay=true}
  function look(x,y){
    dx=clamp(x,-1,1);dy=clamp(y,-1,1);
  }
  function update(time,animated=true){
    const dt=max(0,time-now);
    now=time;
    if(!animated){
      travelStart=playStart=-Infinity;
      if(pendingPlay)stillPose=stillPose===.45?.14:.45;
    }else{
      stillPose=0;
      if(pendingPlay)playStart=max(now,travelStart+duration);
    }
    pendingPlay=false;
    const u=clamp((now-travelStart)/duration,0,1);
    const k=animated?1-Math.exp(-dt*6):1;
    gazeX=lerp(gazeX,dx,k);gazeY=lerp(gazeY,dy,k);
    const end=rooms[room],dir=end.pos.x>start.pos.x?1:-1;
    const p=smooth(u),run=sin(PI*p),ease=sin(PI*u),flight=sin(PI*clamp((u-.117)/.755,0,1));
    const bounce=stillPose||clamp((now-playStart)/playDuration,0,1);
    focus.lerpVectors(start.focus,end.focus,p);
    zoom=max(.421,lerp(start.scale,end.scale,p)*(1-.46*ease));
    const baseYaw=lerp(start.yaw,end.yaw,p),basePitch=lerp(start.pitch,end.pitch,p);
    yaw=baseYaw+.042*sin(now*.423)+min(.11,.33-baseYaw)*ease;
    pitch=basePitch+.013*cos(now*.416)+min(.06,.148-basePitch)*ease;
    const height=.74+1.1*Math.abs(end.pos.y-start.pos.y)/3.48;
    const arc=(point,progress)=>{
      const a=clamp((progress-.117)/.755,0,1),lift=sin(PI*a);
      // Paws meet the sill before the last couple of steps.
      point.lerpVectors(start.pos,end.pos,smooth(a));
      point.x=lerp(start.pos.x,end.pos.x,smooth(progress));
      point.y+=lift*min(height,ceiling-point.y);
      const depth=lift*min(2.2,front-point.z);
      point.z+=depth;
      return depth;
    };
    const depth=arc(position,u);
    sparks.visible=u<1;
    if(sparks.visible){
      for(let i=0;i<sparks.count;i++){
        const age=(u*4.8+i*.421)%1;
        arc(spark.position,max(0,u-age*.192));
        spark.position.y+=.22+.25*sin(4*i)*age-.31*age*age;
        spark.position.x+=.14*sin(5*i)*age;
        spark.position.z+=.215;
        spark.scale.setScalar((.012+.026*(i%3===0))*sin(PI*age)*ease);
        spark.rotation.z=i*.21+age*.5;
        spark.updateMatrix();sparks.setMatrixAt(i,spark.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
    halo.visible=u<1;
    halo.material.uniforms.alpha.value=flight*.43;
    cat.root.position.copy(position);
    cat.root.rotation.y=yaw;
    cat.root.rotation.z=.254*dir*run*cos(u*PI*2-PI*.5);
    cat.root.scale.setScalar(1.11-.14*(room===1?p:start.desk?(1-p):0));
    cat.pose(now,min(1,ease*3),dir,flight,bounce,gazeX,gazeY);
    center.copy(focus);
    center.y+=(position.y-lerp(start.pos.y,end.pos.y,p))*.59;
    center.z+=.7*depth;
    return {center:center.clone(),position:position.clone(),yaw,pitch,zoom,moving:u<1};
  }
  update(0);
  return {set,play,update,look};
}
