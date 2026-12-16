'use strict';
// All storeys coexist in world space. Floor 4 retains the original world origin.
const Campus=(()=>{
 const {T,Batch,scene}=H, PI=Math.PI;
 const names=['Rain court','Lecture wing','Records','Common room','D Wing','Observatory','Tank terrace'];
 // Coordinates are also verified by the LAN host.
 const clues=[
  [0,-23,'Gate log','04:04. The watchman signed Aarav out twice. A note in the margin reads “Six witnesses before I open this gate again.”'],
  [-6,-5,'Class photo','Aarav is in the front row wearing my red shirt. I remember taking this photo. So why am I standing behind him?'],
  [6,-5,'Admission slip','We shared a bed number and a birthday. The warden wrote “Twins” in pencil, then rubbed out the second name. Mine.'],
  [-6,5,'Cassette','Ma’s voice on side B. “Three knocks means it’s me.” Then my brother, practising her voice until I can’t tell them apart.'],
  null,
  [6,5,'Exposure plate','The lens faced the roof all night. In the last frame my brother is at the tank. His shadow is already downstairs.'],
  [0,-6,'Pump log','The pump stopped at 04:04 the night Aarav drowned. The pipes still carry three knocks down to our room.']
 ];
 const layers=[],bounds=names.map(()=>[]);
 let fourth,stairs,sky,rain,b,y,f;
 const height=floor=>(floor-4)*3.6;
 function elevation(p){
  return height(p.floor)+Math.max(0,Math.min(1,(p.z-11)/4))*1.8*(p.x>=0?1:-1);
 }
 const steel=0x354457,ivory=0xe5d9b9,wood=0x996d4e;
 function box(x,h,z,w,a,d,c,k=20){b.box(x,y+h,z,w,a,d,c,k)}
 function solid(x,z,w,d){bounds[f].push([x-w/2,z-d/2,x+w/2,z+d/2])}
 function block(x,z,w,d,h,c,k=20){
  box(x,h/2,z,w,h,d,c,k);solid(x,z,w,d);
 }
 function label(parent,text,x,h,z,w,angle=0){
  const g=H.canvas(512,96);
  g.fillStyle='#102333';g.fillRect(0,0,512,96);g.strokeStyle='#a4b6ad';g.lineWidth=3;g.strokeRect(6,6,500,84);
  g.font='bold 49px sans-serif';g.fillStyle='#ffdf9a';g.textAlign='center';g.fillText(text,256,65,476);
  const sign=new T.Mesh(new T.PlaneGeometry(w,w*.188),new T.MeshBasicMaterial({map:H.tex(g)}));
  sign.position.set(x,y+h,z);sign.rotation.y=angle;parent.add(sign);
 }
 function desk(x,z,w=1.8){
  solid(x,z,w,.87);box(x,.81,z,w,.1,.87,wood,22);
  for(const i of [-1,1])for(const j of [-1,1])box(x+i*(w/2-.09),.4,z+j*.34,.064,.8,.064,steel);
 }
 function bench(x,z){
  solid(x,z,1.8,.54);box(x,.46,z,1.8,.09,.54,wood,22);
  for(let i=0;i<3;i++)box(x,.64+i*.12,z+.24,1.8,.094,.055,wood,22);
  for(const s of [-1,1])for(const t of [-1,1])box(x+s*.7,.24,z+t*.19,.069,.46,.069,steel);
 }
 function shelves(x,z){
  block(x,z,.68,3.5,2.24,0x513c31,22);
  for(let j=0;j<5;j++){
   box(x,.16+j*.4,z,.91,.048,3.55,wood,22);
   for(let i=0;i<21;i++){
    const h=.19+.15*Math.abs(Math.sin(i*41+j*7));
    box(x,.18+j*.4+h*.5,z-1.57+i*.155,.85,h,.137,[0x753431,0xc6b885,0x614630,0x3f7979][(i+j)%4]);
   }
  }
 }
 function wing(){
  const tint=[0x65828a,0x507990,0x718574,0x916860,0,0x68638b][f];
  box(0,-.09,0,16,.18,22,0x869495,21);
  box(0,3.39,0,16,.16,22,0xb6c2c0);
  for(const side of [-1,1]){
   block(side*7.98,0,.16,22,3.38,tint);
   block(side*5,10.97,6,.16,3.38,tint);
   block(side*5,-10.97,6,.16,3.38,tint);
   block(side*5,0,6,.16,3.38,tint);
   for(const z of [-9,-1.75,1.75,9]){
    const length=Math.abs(z)>8?4:3.5;
    block(side*2,z,.18,length,3.38,tint);
    box(side*2,.16,z,.245,.32,length,steel);
   }
   for(const z of [-5.25,5.25]){
    box(side*2,2.9,z,.25,.9,3.52,tint);
    for(const offset of [-1.7,1.7])box(side*2,1.23,z+offset,.27,2.46,.09,wood,22);
    box(side*7.85,1.85,z,.08,1.95,3.7,0xb1d8ef,24);
    for(let j=-4;j<=4;j++)box(side*7.77,1.85,z+.44*j,.09,2,.046,steel);
    box(side*7.77,1.83,z,.1,.056,3.74,steel);
    box(side*5,3.16,z,1.8,.08,.24,ivory,23);
    if(f===1){
     for(const offset of [-2.8,2.8]){desk(side*5,z+offset,3.6);bench(side*5,z+offset+.84)}
     box(side*5,1.77,z-4.7,4,1.66,.12,0x163633);
    }else if(f===2){
     for(const offset of [-3,3])shelves(side*4.55,z+offset);
    }else if(f===3){
     bench(side*5,z-2.8);bench(side*5,z+2.8);
     block(side*3.55,z-2.86,1.22,.65,.9,wood,22);
     box(side*3.55,1.26,z-2.86,1.03,.71,.53,steel);
     box(side*3.55,1.26,z-2.58,.86,.54,.05,0x6f9bad,23);
    }else if(f===5){
     const cx=side*5,cz=z-2.6;
     solid(cx,cz,1.18,1.1);
     for(let j=0;j<3;j++)b.line([[cx,y+1.39,cz],[cx+.57*Math.cos(j*2.094),y,cz+.57*Math.sin(j*2.094)]],.035,steel,20);
     b.rod(cx,y+1.51,cz,.135,1.56,ivory,20,0,side*1.22);
     b.rod(cx+side*.65,y+1.75,cz,.168,.17,steel,20,0,side*1.22);
     box(cx,1.81,z-4.68,2.4,1.56,.12,0x172538);
     for(let i=0;i<27;i++)box(cx+Math.sin(i*54),1.8+.64*Math.cos(i*4),z-4.61,.028,.028,.02,ivory,23);
    }else{bench(side*5,z-2.8);desk(side*5,z+2.7,3)}
   }
  }
  for(const z of [-8,-3,2,7]){
   box(0,3.18,z,1.44,.12,.22,steel);box(0,3.11,z,1.32,.04,.17,0xd1eeff,23);
   for(const side of [-1,1])box(side*1.66,3.09,z,.11,.11,5,steel);
  }
  if(f)block(0,-10.97,4,.16,3.38,tint);
  label(layers[f],f?names[f].toUpperCase():'COURTYARD',0,f?1.9:2.9,-10.82,2.85);
 }
 function outdoors(roof){
  const z=roof?0:-23,w=roof?16:33,d=roof?22:24;
  box(0,-.08,z,w,.16,d,0x627788,21);
  for(const side of [-1,1]){
   block(side*(w/2),z,.22,d,1.1,steel);
   block(side*(w/4+1),z+d/2,w/2-2,.22,1.1,steel);
   for(const row of [-1,1]){
    const x=side*5,cz=z+row*5;
    if(roof){
     solid(x,cz,3.3,3.3);
     for(let j=0;j<14;j++)b.rod(x,y+.12+j*.218,cz,j%2?1.48:1.55,.22,0x273747,20);
     b.rod(x,y+3.15,cz,.72,.18,steel,20);
     b.line([[x,y+3.1,cz],[x+side*1.84,y+3.15,cz],[x+side*1.85,y+.1,cz]],.06,0xa77746,20);
    }else{
     bench(x,cz);
     b.rod(x+side*2,y+2,cz,.06,4,steel,20);
     b.ball(x+side*2,y+4,cz,.22,.29,.22,0xffd69c,23);
     solid(x+side*2,cz,.2,.2);
    }
   }
   for(let i=0;i<8;i++){
    const x=side*(21+(i%3)*3),h=6+Math.abs(Math.sin(i*5))*18;
    box(x,h/2-2,z-22+i*6,5,h,5,0x182433);
    for(let j=0;j<h-4;j+=3)box(x-side*2.51,j,z-22+i*6,.04,.97,1.9,0xb88e56,23);
   }
  }
  for(let j=-5;j<=5;j++){
   const h=4+8*Math.abs(Math.sin(j*3.74));
   box(j*4.6,h/2-1,z-18,4.55,h,5,0x122032);
   for(let r=1;r<h-2;r+=2.6)for(const s of [-1,1])if(Math.sin(j*7+r*s)>.2)box(j*4.6+s,r,z-15.48,.89,.81,.07,0xdba966,23);
  }
  if(roof)block(0,z-d/2,w,.2,1.14,steel);else {gate();watchOffice();studio()}
  if(!roof){
   for(let i=-4;i<=4;i++)for(let j=0;j<6;j++){
    if(i===0&&j===0)continue;
    box(i*3.3,1.8+j*3.6,-10.84,3.3,3.6,.18,0x495568);
    box(i*3.3,1.9+j*3.6,-10.95,2,1.6,.08,(i+j)%4?0x1a2a35:0xf8ca89,(i+j)%4?20:23);
    box(i*3.3,1.9+j*3.6,-11.018,.085,1.65,.08,steel);
    box(i*3.3,2.22+j*3.6,-11.018,2.02,.08,.08,steel);
    box(i*3.3,1.03+j*3.6,-11.08,2.25,.12,.36,steel);
    box(i*3.3,.18+j*3.6,-11.13,3.3,.16,.6,steel);
   }
   label(layers[f],'D WING',0,2.88,-11.35,2.5,PI);
  }
 }
 function flight(n){
  y=height(n);
  for(const s of [-1,1]){
   for(let j=0;j<12;j++){
    const h=(j+.5)*.15;
    box(s,.0+(s>0?h:3.6-h)-.095,11+(j+.5)/3,1.98,.19,.34,0x83909a,20);
    box(s,(s>0?h:3.6-h)+.005,11+(j+.5)/3,1.93,.014,.043,0xe3b669,23);
   }
   box(s*2.03,1.85,14.15,.14,4,6.4,0x536d80);
  }
  box(0,1.71,16.22,4.1,.18,2.44,0x617481,21);
  box(0,2.25,17.4,4.2,4.55,.18,0x354a58);
  box(0,1.8,13,.076,3.6,4,steel);
  box(0,4.94,16.13,1.24,.08,.25,ivory,23);
  label(stairs,n+'   /   '+(n===5?'ROOF':n+1),0,3.46,17.26,1.9,PI);
 }
 function weather(){
  // The sky follows the camera. Reuse the plaster noise map for drifting clouds.
  const dome=new T.Mesh(new T.SphereGeometry(46,24,14),new T.ShaderMaterial({
   uniforms:H.shader,side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
    varying vec3 dir;
    uniform sampler2D monsoon;
    uniform float tick,storm;
    void main(){
     vec3 d=normalize(dir);
     vec2 uv=d.xz/(.25+max(0.,d.y));
     float fog=texture2D(monsoon,uv*.14+tick*.003).b;
     float moon=length(d-normalize(vec3(.35,.32,-1.)));
     vec3 base=mix(vec3(.15,.24,.34),vec3(.018,.034,.07),smoothstep(.0,.84,d.y));
     base+=vec3(.54,.76,1.)*(.32*exp(-5.*moon)+.75*(1.-smoothstep(.043,.046,moon)));
     gl_FragColor=vec4(base*(.64+.66*fog)+storm*.42,1.);
    }`
  }));
  scene.add(dome);
  const points=[];
  for(let j=0;j<1650;j++){
   const x=Math.random()*34-17,z=Math.random()*23-11.5,h=Math.random()*11;
   points.push(x,h,z,x,h,z);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute("tip",new T.Float32BufferAttribute(Array.from({length:points.length/3},(_,j)=>j%2),1));
  rain=new T.LineSegments(geo,new T.ShaderMaterial({
   uniforms:{tick:H.shader.tick,ground:{value:0}},transparent:true,depthWrite:false,
   vertexShader:`
    uniform float tick,ground;
    attribute float tip;
    varying float alpha;
    void main(){
     vec3 p=position;
     p.y=mod(p.y-tick*9.,11.)-.26*tip;p.x+=.045*tip;
     if(ground>.5&&abs(p.x)<3.25&&abs(p.z)<3.55&&p.y<3.32)p.y=-1.;
     if(ground>.5&&abs(p.x-12.)<4.4&&abs(p.z)<4.4&&p.y<3.4)p.y=-1.;
     vec4 v=modelViewMatrix*vec4(p,1.);
     alpha=.31*smoothstep(0.,.55,p.y)*(1.-smoothstep(10.4,11.,p.y))*(1.-smoothstep(2.,15.,length(v.xyz)));
     gl_Position=projectionMatrix*v;
    }`,
   fragmentShader:'varying float alpha;void main(){gl_FragColor=vec4(.64,.8,1.,alpha);}'
  }));
  // Wrap both endpoints together to avoid a long streak at the height boundary.
  scene.add(rain);
  return dome;
 }
 const leaves=[],artifacts=[];
 // Building B has two approaches, from the watch office and the hostel.
 function studio(){
  const wall=0x2f5155,trim=0xc88e56;
  box(12,.01,-23,8,.02,8,0x625248,22);
  block(12,-27,8.15,.2,3.2,wall);
  block(16,-23,.2,8,3.2,wall);
  for(const side of [-1,1]){
   block(8,-23+side*2.55,.2,3,3.2,wall);
   block(12+side*2.55,-19,3,.2,3.2,wall);
   box(8,1.26,-23+side*1.06,.26,2.52,.1,trim);
   box(12+side*1.06,1.26,-19,.1,2.52,.26,trim);
   box(12+side*2.55,1.8,-18.88,1.94,1.32,.06,0x132733);
   for(let j=-2;j<=2;j++)box(12+side*2.55+j*.42,1.8,-18.83,.04,1.35,.06,trim);
  }
  box(12,2.87,-19,2.1,.7,.2,wall);
  box(8,2.87,-23,.2,.7,2.1,wall);
  box(12,3.28,-23,8.8,.2,8.8,steel);
  for(let j=0;j<3;j++)box(12,3.14,-21-j*1.8,2.2,.06,.16,0xffc686,23);
  label(layers[0],'B   /   RADIO STUDIO',12,2.83,-18.84,3.3);
  label(layers[0],'B   /   RADIO STUDIO',7.84,2.83,-23,3.3,-PI/2);
  label(layers[0],'ON AIR',12,2.34,-26.86,2.1);
  // Rooftop aerial and obstruction lamp.
  b.rod(15,y+6.5,-26,.065,6.4,steel,20);
  for(let i=0;i<4;i++)box(15,9-i*.65,-26,1.5+i*.26,.06,.06,ivory);
  b.ball(15,y+9.8,-26,.14,.14,.14,0xff4b31,23);
  bench(10,-20.1);shelves(15.34,-22.2);
  desk(12,-25.8,4.4);
  box(12,1.18,-25.88,2.86,.64,.57,0x17232b);
  box(12,1.28,-25.58,1.98,.19,.04,0xffbb65,23);
  for(let i=-8;i<=8;i++){
   box(12+i*.11,1.28,-25.55,.02,i%3?.05:.14,.02,0x38312b);
   box(12+i*.14,1.04,-25.55,.072,.11,.12,i%4?ivory:0xb14b2e);
  }
  for(const side of [-1,1]){
   const x=12+side*1.8;
   box(x,1.32,-25.8,.64,.92,.56,0x2a2528);
   for(const h of [1.14,1.51])b.ball(x,y+h,-25.5,.21,.18,.04,0x667888,20);
   for(let i=0;i<7;i++)box(12+side*2.91,1.16+i*.21,-26.82-i%2*.05,1.23,.13,.12,0x58312d+i*0x020201);
  }
 }
 function watchOffice(){
  // Two open doorways leave a through route around either side of the desk.
  for(const side of [-1,1]){
   const x=side*2.72;
   block(x,-23,.18,6.2,1.04,0x336561);
   box(x,2.91,-23,.18,.43,6.2,0xb49e79);
   box(x,1.08,-23,.31,.082,6.2,wood,22);
   for(let i=-4;i<=4;i++)box(x,1.9,-23+i*.74,.15,1.67,.062,steel);
   for(const z of [-26,-20]){
    block(side*1.92,z,1.65,.17,3.04,0x427172);
    box(side*1.06,1.3,z,.1,2.6,.21,wood,22);
    box(side*1.92,.17,z,1.67,.34,.23,steel);
   }
   for(let i=-2;i<=2;i++){
    const z=-23+i*.42;
    box(side*2.52,.54,z,.21,.91,.37,wood,22);
    box(side*2.38,.65,z,.09,.054,.15,ivory);
   }
  }
  for(const z of [-26,-20])box(0,2.87,z,2.25,.49,.19,0x214447);
  box(0,3.16,-23,6.54,.2,7.1,steel);
  for(let j=-11;j<=11;j++)box(j*.28,3.29,-23,.09,.1,7.1,0x536665);
  box(0,3,-23,1.84,.09,.17,0xffce7c,23);
  label(layers[0],'WATCH OFFICE',0,2.88,-19.88,2.15);
  label(layers[0],'GATE LOG',0,2.88,-26.12,2.1,PI);
 }
 function gate(){
  for(const s of [-1,1]){
   block(s*2.85,-34.81,.55,.49,3.8,steel);
   box(s*2.85,3.86,-34.81,.61,.21,.54,ivory,23);
   box(s*9.65,.55,-35,13.7,1.1,.23,steel);
   const leaf=new T.Group(),bars=new Batch();
   for(let i=0;i<15;i++){
    bars.box(s*(.08+i*.18),y+1.53,-34.94,.045,3,.063,0x425360,20);
    bars.ball(s*(.08+i*.18),y+3,-34.94,.042,.109,.042,0xb28c56,20);
   }
   for(const h of [.19,.94,2.61])bars.box(s*1.33,y+h,-34.94,2.64,.093,.11,steel,20);
   bars.box(s*1.33,y+.55,-34.96,2.64,.71,.05,0x263f42,20);
   bars.build(leaf);layers[0].add(leaf);leaves.push(leaf);
  }
  box(0,3.54,-34.83,5.45,.61,.26,steel);
  label(layers[0],'EXIT    /    NORTH GATE',0,3.54,-34.68,3.08);
  box(0,-.13,-40,6,.21,11,0x72848b,21);
  for(let i=0;i<5;i++)box(0,.01,-34+i*.84,.18,.01,.47,ivory,23);
 }
 // Face the corridor. Each record has a physical prop and a readable inspection card.
 function artifact(x,z){
  const node=new T.Group(),parts=new Batch(),g=H.canvas(512,320);
  const angle=x>0?-PI/2:x<0?PI/2:0;
  node.position.set(x,y+.865,z);node.rotation.y=angle;
  parts.box(0,.025,0,.69,.05,.46,wood,22);
  g.fillStyle='#e2cf9f';g.fillRect(0,0,512,320);
  g.fillStyle='#492b23';g.font='bold 38px monospace';g.fillText(clues[f][2].toUpperCase(),24,55);
  for(let j=0;j<6;j++)g.fillRect(22,83+34*j,260+Math.sin(47*j)*60,3);
  g.font='bold 46px monospace';g.fillStyle='#a63220';g.fillText('404',369,247);g.strokeStyle='#a63220';g.lineWidth=5;g.strokeRect(354,198,118,66);
  if(f===1||f===5){
   g.fillStyle='#233648';g.fillRect(21,74,470,220);
   for(let i=0;i<7;i++){
    g.fillStyle=i===3?'#a43e31':'#728893';g.fillRect(36+i*64,188,54,100);
    g.fillStyle=i===3?'#071217':'#dac59f';g.beginPath();g.arc(62+i*64,155,24,0,PI*2);g.fill();
   }
  }
  if(f===3){
   g.fillStyle='#283135';g.fillRect(22,75,466,220);
   for(const u of [126,386]){
    g.strokeStyle='#e3cc90';g.lineWidth=22;g.beginPath();g.arc(u,179,56,0,PI*2);g.stroke();
   }
  }
  const paper=new T.Mesh(new T.PlaneGeometry(.59,.369),new T.MeshBasicMaterial({map:H.tex(g),side:T.DoubleSide}));
  paper.position.set(0,.23,0);paper.rotation.x=-.48;node.add(paper);
  for(const s of [-1,1])parts.box(s*.327,.083,.17,.026,.065,.1,0xf5aa39,23);
  parts.build(node);layers[f].add(node);artifacts[f]={paper,node};
 }
 function animate(progress,t){
  leaves.forEach((leaf,i)=>leaf.position.x=(i?1:-1)*progress*2.62);
  const item=artifacts[Game.player.floor];
  if(!item)return;
  const found=!!(state.evidence&(1<<Game.player.floor));
  item.paper.rotation.x=found?-1.45:-.48+.06*Math.sin(t*2);
  item.paper.position.y=found?.067:.24+.012*Math.cos(t*2);
 }
 function build(){
  fourth=new T.Group();
  for(const obj of [...scene.children])if(obj!==H.cam)fourth.add(obj);
  scene.add(fourth);stairs=new T.Group();scene.add(stairs);
  sky=weather();
  for(f=0;f<=6;f++){
   layers[f]=new T.Group();scene.add(layers[f]);y=height(f);
   b=new Batch();
   if(f!==4){
    if(f<6)wing();
    if(f===0||f===6)outdoors(f===6);
    const [x,z]=clues[f];desk(x,z,1.42);
    artifact(x,z);
   }
   for(const s of [-1,1]){
    const allowed=s===1?f<6:f>0;
    if(!allowed)box(s,1.32,11,2,2.64,.15,steel);
    label(layers[f],!allowed?'CLOSED':s===1?(f===5?'UP   ROOF':'UP   '+(f+1)):'DOWN   '+(f-1),s,2.61,10.765,1.66,PI);
   }
   box(0,2.66,10.86,4,.52,.12,0x223542);
   if(b.idx.length)b.build(layers[f]);
  }
  b=new Batch();for(let n=0;n<6;n++)flight(n);
  b.build(stairs);
  update({floor:4,z:9});
 }
 function update(p){
  const floor=p.floor;
  fourth.visible=floor===4||p.z>10&&Math.abs(floor-4)===1;
  layers.forEach((g,i)=>g.visible=i===floor||p.z>10&&Math.abs(floor-i)===1);
  sky.visible=rain.visible=floor===0||floor===6;
  sky.position.copy(H.cam.position);
  rain.material.uniforms.ground.value=floor===0?1:0;
  rain.position.set(0,height(floor),floor===0?-23:0);
  if(H.dust)H.dust.position.y=height(floor);
 }
 function blocked(p,x,z){
  const n=p.floor;
  if(z>10.69){
   if(z>17.07||Math.abs(x)>1.73)return true;
   if(z<15.28&&Math.abs(x)<.24)return true;
   return z<15.28 && (n===0&&x<0||n===6&&x>=0);
  }
  if(n===4)return false;
  if(z< (n===0?-34.58:-10.69)||Math.abs(x)>(n===0&&z< -11.35?16.16:7.65))return true;
  if(n===0&&z> -11.36&&z< -10.58&&Math.abs(x)>1.46)return true;
  return bounds[n].some(([l,t,r,b])=>x>l-.245&&x<r+.245&&z>t-.245&&z<b+.245);
 }
 function cross(p,x){
  if(p.z>=15.28 && (x>=0)!==(p.x>=0)){
   p.floor+=x<0?1:-1;
  }
  p.x=x;
 }
 function guide(p,state){
  const list=names.map((name,i)=>{
   if(state.scatter && !(state.discovered & (1<<i)))return "· · ·";
   const count=state.players.filter(v=>!v.away&&v.floor===i).length;
   const mark=i===4?(state.stage>=4?'Relay ✓':'Relay'):state.evidence&(1<<i)?'✓':clues[i][2];
   return (p.floor===i?'▸ ':'')+(i===6?'R':i||'G')+' · '+name+' — '+mark+(count?' ('+count+')':'');
  });
  return 'Face stairs · left up, right down. Turn across the landing.<br>'+list.reverse().join('<br>');
 }
 function drawCalls(g,p,state,X,Y){
  for(const v of state.players){
   const m=v.signal;
   if(!m||m.floor!==p.floor)continue;
   g.save();
   g.translate(X(m.x),Y(m.z));
   g.lineWidth=3;
   g.strokeStyle=g.fillStyle=['#79e8cd','#ff826d','#ffd18d'][m.kind];
   g.beginPath();g.arc(0,0,14+2*Math.sin(state.elapsed/180),0,2*PI);g.stroke();
   g.font='bold 21px Mono';g.fillText(['◆','!','?'][m.kind],24,0);
   g.restore();
  }
 }
 function drawMap(g,p,state){
  const n=p.floor,s=n===0?8:14,X=x=>312+x*s,Y=z=>(n===0?304:202)+s*z;
  function rect(x,z,w,d){
   g.fillStyle='#203237';g.strokeStyle='#8ea4ab';g.lineWidth=2;
   g.fillRect(X(x),Y(z),w*s,d*s);g.strokeRect(X(x),Y(z),w*s,d*s);
  }
  if(!n){
   rect(-16.5,-35,33,24);
   rect(-2.72,-26,5.44,6);
   rect(8,-27,8,8);
   g.fillStyle='#ffd18d';g.fillText('B',X(12),Y(-23));
   g.fillText('Radio studio',X(12)+89,Y(-23));
   g.fillRect(X(12)-7,Y(-25.8)-3,14,6);
   g.fillStyle='#9fe0c5';g.fillText('EXIT',X(0),Y(-32));
  }
  rect(-8,-11,16,22);rect(-2,11,4,6);
  for(const x of [-8,2])for(const z of [-11,0]){
   if(n===6)rect(x+1.4,z+3.9,3.2,3.2);
   else{
    rect(x,z,6,11);
    g.fillRect(X(x<0?-2:2)-3,Y(z+4),6,s*3);
   }
  }
  const [x,z,title]=clues[n];
  g.fillStyle=state.evidence&(1<<n)?'#93dbc0':'#ffd18d';
  g.fillRect(X(x)-5,Y(z)-5,10,10);g.fillText(title,X(x),Y(z)-20);
  g.fillStyle='#ddd3b7';g.fillText('STAIRS',X(0)+77,Y(14));
  drawCalls(g,p,state,X,Y);
  for(const v of state.players){
   if(v.away||v.floor!==n)continue;
   const a=v.id===state.me?p:v;
   g.save();g.translate(X(a.x),Y(a.z));g.rotate(-a.a);
   g.fillStyle=a===p?'#fff':'#85bdf2';g.beginPath();g.moveTo(0,-12);g.lineTo(-7,6);g.lineTo(7,6);g.fill();g.restore();
  }
 }
 return {animate,guide,drawCalls,drawMap,build,update,elevation,blocked,cross,names,clues};
})();
