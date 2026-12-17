
'use strict';
const Game=(()=>{
 const {T,V,PI,cam,scene,shader}=H;
 const player={floor:4,x:0,z:9,a:0,b:0,lamp:true,running:false,hits:0};
 let renderer,hand,warden,active=false,failed=false,old=0,clockT=0,phase=0,run=-1,step=0,foot=0,lastKnock=0,heartbeat=0;
 let analog={x:0,z:0},keys={},turn=null,walk=null,sprint=false,obj=-1,warning=0;
 // The first touch or key owns the switch until release, cancellation or reset.
 /** @type {number|string|null} */
 let holdOwner=null;
 let bagChoice=-1;
 const satchels=[];
 function syncSatchels(){
  const bags=state.bags||[];
  for(let i=0;i<bags.length;i++){
   if(!satchels[i]){
    const b=new H.Batch();
    b.box(0,.114,0,.41,.21,.28,0x78503b,11);
    b.box(0,.20,.01,.42,.048,.29,0x93593a,11);
    for(const x of [-.12,.12]){
     b.box(x,.122,0,.044,.225,.303,0x312722,11);
     b.box(x,.132,.16,.056,.038,.009,0xba9459,10);
     b.box(x,.251,0,.038,.09,.033,0x472e1e,11);
    }
    b.box(0,.295,0,.27,.031,.034,0x553021,11);
    satchels.push(b.build());
   }
   const mesh=satchels[i];mesh.visible=true;mesh.position.set(bags[i].x,.012,bags[i].z);mesh.rotation.y=.37;
  }
  for(let i=bags.length;i<satchels.length;i++)satchels[i].visible=false;
 }
 let group=new Map(),ghostPos=null,power=0,lastScreen=0,quality=1,dragSpeed=1;
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const by=id=>document.getElementById(id);
 const here=()=>player.z<-11?'404  /  Warden’s office':player.z>8.18&&Math.abs(player.x)<2?'Stair landing':Math.abs(player.x)>2?mapRooms.filter(m=>Math.sign(m.x)===Math.sign(player.x)).sort((a,b)=>Math.abs(a.z-player.z)-Math.abs(b.z-player.z)).map(m=>m.n+'  /  '+m.title)[0]:'D Wing  /  Corridor';
 // Downshift only after sustained slow frames. Preserve the selected preset as the ceiling.
 let scale=1,frames=0,epoch=0;
 function adapt(ms){
  if(!epoch)epoch=ms;
  frames++;
  if(ms-epoch<4000)return;
  const fps=1000*frames/(ms-epoch);
  const next=clamp(scale+(fps<27?-.1:fps>48?.05:0),.7,1);
  frames=0;epoch=ms;
  if(Math.abs(next-scale)>.001){scale=next;resize()}
 }
 function resize(){
  if(!renderer)return;
  const width=innerWidth,height=innerHeight;
  cam.aspect=width/height;cam.fov=cam.aspect<1.18?82:cam.aspect>2.12?62:67;cam.updateProjectionMatrix();
  const pixel=scale*Math.min(window.devicePixelRatio||1,Math.sqrt(1170000/(width*height))*quality,1.65*quality);
  if(H.dust)H.dust.visible=quality>=1;
  renderer.setPixelRatio(pixel);renderer.setSize(width,height,false);
 }
 function start(){
  try{
   renderer=H.init();buildHostel();Campus.build();resize();hand=handLamp();warden=makePerson(0,'',true);

   window.addEventListener('resize',resize);
   document.fonts.ready.then(H.updateAtlas);
   by('view').addEventListener('webglcontextlost',event=>{
    event.preventDefault();by('link').textContent='3D graphics interrupted. Reopen the game to reconnect.';by('link').hidden=false;
   });
   requestAnimationFrame(frame);
  }catch(e){failed=true;console.error(e);by('link').textContent='3D needs WebGL. Use an up-to-date Chrome or Android System WebView.';by('link').hidden=false}
 }
 let lesson,finishAt=0,stride=0,reach=0,nextFoot=0;
 function tutorial(){
  lesson={start:performance.now(),x:player.x,z:player.z,a:player.a,b:player.b,lamp:player.lamp};
 }
 function teach(ms){
  const panel=by('lesson');
  if(!panel||!lesson)return;
  const t=(ms-lesson.start)/1000;
  lesson.walked ||= Math.hypot(player.x-lesson.x,player.z-lesson.z)>.6;
  lesson.looked ||= Math.abs(wrap(player.a-lesson.a))+.8*Math.abs(player.b-lesson.b)>.28;
  lesson.light ||= player.lamp!==lesson.lamp;
  lesson.ran ||= player.running;
  lesson.map ||= !!by('mapCanvas');
  const hint=t<5?'04:04  /  My brother’s name is gone. Only his key tag remains.':
   uncharted(player.floor)?'Explore the hostel. Watch for signs in the dark.':
   t<10?'Read the clue on your map. Search up close. Nothing glows.':
   !lesson.walked?'Walk · left stick or WASD':
   !lesson.looked?'Look · drag the view.':
   !lesson.light?'Switch the light · torch button or L':
   !lesson.ran&&!state.fuses?'Run · tap the runner or R, or hold Shift while moving':
   !lesson.map?'Read the clue · tap the map or press M':
   'Face a clue · tap its prompt or press E. Use H to replay.';
  if(panel.textContent!==hint){panel.textContent=hint;lesson.since=ms}
  panel.hidden=obj!==-1||!by('cover').hidden||state.stage===5||!!state.danger||t>50||ms-lesson.since>6500;
 }
 function enabled(){return active&&!state.trapped&&!state.hiding&&state.stage!==5&&!document.hidden&&by('cover').hidden&&!state.stun}
 function aim(dx,dy){
  const sc=dragSpeed*2.76/Math.max(320,innerHeight);
  player.a=wrap(player.a-dx*sc);player.b=clamp(player.b-dy*sc,-1.23,1.22);
 }
 const sync=()=>active?{hold:holdOwner!==null?1:0,floor:player.floor,x:player.x.toFixed(3),z:player.z.toFixed(3),a:player.a.toFixed(3),b:player.b.toFixed(3),hits:player.hits,running:player.running?1:0,lamp:player.lamp?1:0}:{};
 function light(){
  if(!active||state.trapped||state.hiding)return;player.lamp=!player.lamp;
  tone(675,125,.112,.18,0,'triangle');tone(390,100,.087,.14,.05);
  send();uiLight()
 }
 function uiLight(){
  if(!by('torch'))return;
  by('torch').classList.toggle('on',player.lamp);by('torch').setAttribute('aria-pressed',String(player.lamp));
 }
 function reset(){
  holdOwner=null;
  analog.x=analog.z=0;keys={};walk=turn=null;sprint=player.running=false;
  if(by('knob'))by('knob').style.transform='';
  if(by('run'))by('run').classList.remove('on')
 }
 window.addEventListener('blur',reset);
 function releaseSwitch(owner){
  if(holdOwner!==owner)return;
  holdOwner=null;send()
 }
 function use(key){
  if(!enabled())return;
  interaction();if(obj===-1)return;
  reach=1;
  if(obj===32){wirePanel();return}
  if(obj===33&&!state.grid.single){
   if(key&&holdOwner===null){holdOwner=key;send()}
   return
  }
  if(obj===62){send('use',{item:62});return}
  if(obj===61){send('use',{item:61,bag:bagChoice});return}
  if(obj===60){send('use',{item:60});return}
  if(obj>=40){send('use',{item:obj,bookRev:state.book.rev});return}
  if(obj>=20){send('use',{item:obj,rev:state.grid.rev});return}
  if(obj===8){keypad();return}
  if(obj===7&&state.players.find(p=>p.id===state.me).read){register();return}
  tone(520,130,.13,.15,0,'triangle');send('use',{item:obj});
 }
 function controls(){
  const pad=by('pad'),look=by('look'),runbtn=by('run');
  function track(e){
   const b=pad.getBoundingClientRect();let dx=e.clientX-b.left-b.width*.5,dz=e.clientY-b.top-b.height*.5;
   const r=b.width*.373,mag=Math.max(r,Math.hypot(dx,dz));
   analog.x=dx/mag;analog.z=dz/mag;
   by('knob').style.transform=`translate(${analog.x*r}px,${analog.z*r}px)`;
  }
  pad.onpointerdown=e=>{if(walk!==null)return;walk=e.pointerId;pad.setPointerCapture(walk);track(e)};
  pad.onpointermove=e=>{if(walk===e.pointerId)track(e)};
  pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{
   if(walk===e.pointerId){walk=null;analog.x=analog.z=0;by('knob').style.transform=''}
  };
  look.onpointerdown=e=>{
   if(turn)return;
   turn={id:e.pointerId,x:e.clientX,y:e.clientY};look.setPointerCapture(e.pointerId)
  };
  look.onpointermove=e=>{
   if(!turn||turn.id!==e.pointerId)return;
   if(enabled())aim(e.clientX-turn.x,e.clientY-turn.y);
   turn.x=e.clientX;turn.y=e.clientY;
  };
  look.onpointerup=look.onlostpointercapture=look.onpointercancel=e=>{if(turn&&turn.id===e.pointerId)turn=null};
  by('torch').onclick=light;
  const action=by('use');
  action.onpointerdown=e=>{
   if(obj!==33||state.grid.single||holdOwner!==null||!enabled())return;
   action.setPointerCapture(e.pointerId);holdOwner=e.pointerId;send();
  };
  action.onpointerup=action.onpointercancel=action.onlostpointercapture=e=>releaseSwitch(e.pointerId);
  action.onclick=()=>{if(obj!==33||state.grid.single)use()};
  runbtn.onclick=()=>{sprint=!sprint;runbtn.classList.toggle('on',sprint)};
  by('mapOpen').onclick=()=>openMap();
  uiLight()
 }
 document.addEventListener('keydown',e=>{
  if(active&&state.trapped){
   if(!e.repeat&&(e.code==='KeyE'||e.code==='Space')){e.preventDefault();by('knockBack').click()}
   return;
  }
  if(!active||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(by('entry')){
   const key=e.key==='Enter'?'↵':e.key==='Backspace'?'⌫':e.key;
   if(/^[0-9↵⌫]$/.test(key)){
    e.preventDefault();if(!e.repeat)document.querySelector('[data-num="'+key+'"]').click();
   }
   return;
  }
  if(!e.repeat&&(e.code==='KeyM'&&(by('mapCanvas')||by('blankMap'))||e.code==='KeyE'&&by('putAway'))){hide();return}
  if(!enabled())return;
  keys[e.code]=true;if(e.repeat)return;
  if(e.code==='KeyP')callMenu();
  if(e.code==='KeyH')tutorial();
  if(e.code==='KeyR')by('run').click();
  if(e.code==='KeyF'||e.code==='KeyL')light();if(e.code==='KeyE'||e.code==='Space')use(e.code);
  if(e.code==='KeyM')openMap();
 });
 document.addEventListener('keyup',e=>{delete keys[e.code];releaseSwitch(e.code)});
 function clip(x,z){
  const r=.249;
  if(player.floor===4&&x< -1.12&&z>10.42&&z<11.3)return true;
  if(player.floor!==4||z>10.69||x>1.78&&z>=-11)return true;
  if(Math.abs(x)>7.73||z>10.69||z<-16.69)return true;
  if(z< -10.64&&z> -11.38&&Math.abs(x)<1.14&&state.stage<2)return true;
  for(const b of H.solids){
   const dx=x-clamp(x,b[0],b[2]),dz=z-clamp(z,b[1],b[3]);
   if(dx*dx+dz*dz<r*r)return true
  }
  return false
 }
 function advance(dt,t){
  let x=analog.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),z=analog.z+(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  if(keys.ArrowLeft||keys.ArrowRight)player.a=wrap(player.a+dt*(keys.ArrowLeft?2.25:-2.25));
  const top=keys.ShiftLeft||keys.ShiftRight||sprint?4.35:2.54,s=dt*top/Math.max(1,Math.hypot(x,z));
  const a=player.a,dx=(Math.cos(a)*x+Math.sin(a)*z)*s,dz=(Math.cos(a)*z-Math.sin(a)*x)*s;
  const ox=player.x,oz=player.z;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.095));
  for(let i=0;i<n;i++){
   if(!clip(player.x+dx/n,player.z))Campus.cross(player,player.x+dx/n);
   if(!clip(player.x,player.z+dz/n))player.z+=dz/n;
  }
  const len=Math.hypot(player.x-ox,player.z-oz);
  player.running = !!(keys.ShiftLeft || keys.ShiftRight || sprint) && len > dt * .35;
  step+=len*3.9;
  phase+=(Math.min(1,len/Math.max(.0001,2.1*dt))-phase)*Math.min(1,dt*13);
  if(step-foot>PI){
   foot=step;tone(126,44,.219,player.running ? .22 : .128,0,'triangle');tone(1880,265,.061,.026,.012,'triangle');tone(131,47,.18,.04,.11);
  }
  if(t-lastKnock>23){lastKnock=t;knock(1+Math.floor(3*Math.random()))}
 }
 function interaction(){
  if(state.trapped||state.hiding)return;
  let candidate=-1,label='',best=10;
  function near(id,x,z,text,r=2.12){
   const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
   if(d>r||d>best)return;
   if((-Math.sin(player.a)*dx-Math.cos(player.a)*dz)/Math.max(d,.01)<.23)return;
   best=d;candidate=id;label=text;
  }
  const grid=state.grid;
  if(grid.phase<=2){
   for(let i=0;i<hidingSpots.length;i++){
    const [x,z,title]=hidingSpots[i];
    if(Math.abs(player.x)<=2.1||Math.abs(player.z-(6-6*Math.floor(i/4)))>=2.97)continue;
    near(20+i,x,z,(grid.checked&(1<<i)?'Recheck ':'Search ')+title,1.64);
   }
  }
  if(grid.phase===3)near(32,1.46,-10.7,'Open fuse box',1.9);
  if(grid.phase===4){
   near(33,1.46,-10.7,grid.single?'Latch switch':holdOwner!==null?'Holding…':'Hold switch',1.9);
   if(player.z>6.9&&player.x<1.8)near(34,1.56,7.92,'Pull starter',1.66);
  }
  if(grid.phase===5&&grid.bedTime>0&&player.x< -2.1){
   for(const z of bedRows)if(Math.abs(player.z-6*Math.round(z/6))<2.97)near(62,-5.41,z,'Hide under bed',1.78);
  }
  if(grid.phase===6)near(35,-4.51,.11,'Reset backup',1.55);
  if(state.stage>=2)near(7,0,-14.68,'Read register',2.35);
  if(state.stage===3&&state.book?.spot!==undefined){
   const i=state.book.spot,[x,z,title]=hidingSpots[i];
   if(Math.abs(player.x)>2.1&&Math.abs(player.z-(6-6*Math.floor(i/4)))<2.97)near(40+i,x,z,'Unlock '+title,1.64);
  }
  if(state.stage===3&&state.book?.allRead&&state.book.complete)near(8,-1.64,10.78,'Enter code',2.29);
  if(state.stage>=2&&player.z> -11&&state.players.some(p=>p.trapped))near(60,0,-10.9,'Lift latch',1.85);
  bagChoice=-1;
  if(state.bags?.length){
   best=10;
   for(const bag of state.bags){
    const dx=player.x-bag.x,dz=player.z-bag.z,d=Math.hypot(dx,dz);
    if(d>1.8||d>best)continue;
    if((player.z< -11)!==(bag.z< -11)&&Math.abs(player.x)>.94)continue;
    if(player.x< -2&&bag.x< -2&&Math.round(player.z/6)!==Math.round(bag.z/6))continue;
    if(d>.55&&(Math.sin(player.a)*dx+Math.cos(player.a)*dz)/d<.23)continue;
    best=d;candidate=61;bagChoice=bag.id;label='Take satchel';
   }
  }
  if(candidate!==33||grid.single)holdOwner=null;
  if(candidate!==obj||by('actionText').textContent!==label){
   obj=candidate;by('use').hidden=obj<0;by('actionText').textContent=label;by('focus').classList.toggle('active',obj>=0)
  }
  const loc=uncharted(player.floor)?'Unknown':player.floor===0&&player.x>8&&player.z< -19&&player.z> -27?'B  /  Radio studio':player.z>10.69?'Stairwell · '+player.floor:player.floor===4?here():("Floor "+player.floor+" · "+(player.floor===6?"Roof":player.floor===0?"Ground":"Hostel"));if(by('location').textContent!==loc)by('location').textContent=loc;
 }
 function enter(){
  Haunting.reset();
  active=true;reset();run=state.run;lastKnock=clockT;step=foot=phase=warning=0;obj=-1;power=state.stage>=2?1:0;
  const me=state.players.find(p=>p.id===state.me);
  Object.assign(player,me);if(player.a===0&&player.b===0)player.b=-.052;
  hand.visible=true;controls();resize();finishAt=stride=reach=0;
  tutorial();
  if(state.elapsed>8000)lesson=null;
  tone(111,47,2,.26);tick(null);
 }
 function leave(){
  sampleStart=null;
  if(active)Haunting.reset();
  active=false;reset();if(hand)hand.visible=false;
  group.forEach(o=>o.visible=false);
  satchels.forEach(o=>o.visible=false);
 }
 function tick(oldState){
  if(!active)return;
  syncSatchels();
  if(state.hiding&&!oldState?.hiding){
   reset();hide();player.lamp=false;uiLight();
   tone(630,57,.26,.09,0,'triangle');tone(180,45,.43,.22,.1);
  }
  if(state.stage===5&&!finishAt){
   finishAt=performance.now();hide();reset();
   if(state.broadcast){
    by('dawn').textContent='Hostel 404, we hear you. Stay on this frequency.';
    [330,494,659].forEach((hz,i)=>tone(hz,hz,.36,.2,i*.37));
   }
   by('dawn').classList.add('open');
   tone(75,42,2.7,.26);knock(3);
  }
  if(oldState&&oldState.evidence!==state.evidence){
   tone(230,455,.52,.14);tone(350,590,.68,.09,.22);
   if(player.floor===3)knock(3);
  }
  const me=state.players.find(p=>p.id===state.me);
  if(me.hits!==player.hits){
   Object.assign(player,me);reset();uiLight();hide();
   if(state.trapped){tone(531,41,1.09,.32,0,'sawtooth');knock(3)}else tone(204,693,.62,.22);
   by('caught').hidden=false;
  }
  by('caught').hidden=!state.stun;
  if(oldState&&oldState.fuses!==state.fuses){tone(484,402,.32,.2);tone(707,643,.6,.18,.14)}
  if(oldState&&state.grid.noise>oldState.grid.noise){
   if(state.grid.phase===5){
    tone(43,74,4,.46,0,'sawtooth');tone(94,123,3.6,.32,.1,'triangle');
    for(let i=0;i<6;i++)tone(115,39,.18,.22,i*.19,'square');
   }else{tone(640,44,.6,.3,0,'sawtooth');knock(3)}
  }
  if(oldState&&state.grid.phase===6&&oldState.grid.phase!==6){tone(88,22,.82,.3);knock(2)}
  if(oldState&&oldState.stage!==state.stage)knock(2);
  if(oldState&&oldState.stage<2&&state.stage>=2)tone(45,126,1.32,.34,.17,'triangle');
  const list=new Set();
  for(const p of state.players){
   if(p.id===state.me)continue;
   list.add(p.id);
   let o=group.get(p.id);
   if(!o||o.name!==p.name||o.avatar!==p.avatar){
    if(o)disposePerson(o);
    o=makePerson(p.avatar,p.name);o.avatar=p.avatar;o.name=p.name;o.position.set(p.x,0,p.z);o.rotation.y=p.a;
    group.set(p.id,o);
   }
   if(!o.visible||o.dest?.hits!==p.hits)o.position.set(p.x,0,p.z);
   o.visible=!p.away&&!p.hiding&&p.floor===player.floor;o.dest=p;
  }
  group.forEach((m,id)=>{
   if(list.has(id))return;
   disposePerson(m);
   group.delete(id);
  });
  ghostPos=state.ghost||null;
  if(ghostPos&&(!warden.visible||!oldState))warden.position.set(ghostPos[0],0,ghostPos[1]);
  const cue=by('warning'),mode=state.pursuit,room=state.listenRoom;
  const close=state.ghost&&Math.hypot(player.x-state.ghost[0],player.z-state.ghost[1])<8;
  if(oldState&&state.cue>(oldState.cue||0)){
   if(state.heard==='door'){
    tone(206,79,.38,.15,0,'triangle',-.45);tone(134,311,.43,.086,.11,'triangle',-.36);
    tone(126,31,.18,.17,.5,'square',-.38);
   }else if(state.heard==='steps')tone(91,30,.23,.25);
   else if(close){tone(691,425,.17,.07);tone(1264,517,.16,.03,.06)}
  }
  let hint='';
  if(state.danger)hint=room||state.grid.phase===5?'Get away from her':'Light off · stop running';
  else if(mode==='listen')hint=room?(state.heard==='door'?'Creak':'Footsteps')+' · she heard '+room:close?'She stopped. Stay quiet.':'';
  else if(mode==='approach')hint='She’s heading for '+room;
  else if(mode==='check')hint='Checking '+room+' · keep back';
  else if(state.marked&&mode!=='retreat')hint=mode==='hunt'?'She sees your light':'She heard you run';
  if(state.grid.phase===5){
   const remaining=state.grid.bedTime;
   if(state.hiding)hint=remaining>0?'Her keys are getting closer…':'Hold your breath.';
   else if(!state.danger)hint='Under a bed · 401, 402 or 403';
   if(oldState&&Math.floor(oldState.grid.bedTime/550)!==Math.floor(remaining/550)&&remaining>0){
    const volume=.08+.22*(1-Math.min(1,remaining/10500));
    const pan=Math.sin(remaining/2700);
    tone(109,36,.196,volume,0,'triangle',pan);tone(78,34,.138,volume*.64,.094,'sine',pan);
    tone(1580,707,.082,volume*.18,.16,'triangle',pan);
   }
  }
  cue.hidden=!hint;
  cue.classList.toggle('urgent',!!state.danger||mode==='check');
  if(hint&&cue.textContent!==hint)cue.textContent=hint;
  if(!state.danger)warning=0;
  if(by('mapCanvas'))drawMap();
  interaction();
 }
 function syncActors(dt,t){
  const k=1-Math.exp(-dt*15);
  let lamps=[];
  for(const actor of group.values()){
   actor.visible=!actor.dest.away&&!actor.dest.hiding && actor.dest.floor===player.floor;
   if(!actor.visible)continue;
   actor.position.y=Campus.elevation(actor.dest);
   const p=actor.dest,pos=actor.position,dx=p.x-pos.x,dz=p.z-pos.z;
   let speed=Math.hypot(dx,dz)*10;
   pos.x+=dx*k;pos.z+=dz*k;
   actor.rotation.y+=wrap(p.a-actor.rotation.y)*k;
   let d=cam.position.distanceTo(pos);
   const distance=Math.hypot(pos.x-player.x,pos.z-player.z);
   actor.scale.setScalar(distance<.36 ? .0001 : 1);
   actor.walk(dt,speed,t,p.b,p.lamp);
   actor.tag.visible=distance>.66&&d<13;
   // Footfalls follow the moving avatar. A wall between the two players muffles them.
   actor.stride=(actor.stride||0)+Math.min(.4,Math.hypot(dx,dz)*k);
   if(actor.stride>.82){
    actor.stride-=.82;
    if(distance<8.5){
     const openness=H.canSee(pos.x,pos.z,player.x,player.z)?1:.22;
     const gain=.118*openness/(1+distance*.62);
     const pan=((pos.x-player.x)*Math.cos(player.a)-(pos.z-player.z)*Math.sin(player.a))/Math.max(1,distance);
     tone(139,54,.19,gain,0,'triangle',pan);
     tone(1210,150,.071,gain*.19,.012,'triangle',pan);
    }
   }
   actor.tag.scale.setScalar(clamp(d*.225,.63,1.96));actor.tag.scale.y*=.207;
   if(p.lamp&&d<11.8&&H.canSee(pos.x,pos.z,player.x,player.z))lamps.push([d,actor]);
  }
  lamps.sort((a,b)=>a[0]-b[0]);
  for(let j=0;j<3;j++){
   const a=shader.others.value[j],b=shader.beams.value[j];
   if(!lamps[j]){a.set(0,-42,0);b.set(0,0,0);continue}
   const actor=lamps[j][1],ang=actor.rotation.y,p=actor.dest;
   a.set(actor.position.x,1.28+actor.position.y,actor.position.z);
   b.set(-Math.sin(ang)*Math.cos(p.b),Math.sin(p.b),-Math.cos(ang)*Math.cos(p.b));
  }
  warden.visible=!!ghostPos && player.floor===4;
  if(warden.visible){
   const v=warden.position;
   const dx=ghostPos[0]-v.x,dz=ghostPos[1]-v.z,moving=Math.hypot(dx,dz)>.054;
   v.x+=dx*k;v.z+=dz*k;
   const mode=state.pursuit,face=mode==='hunt'?Math.atan2(v.x-player.x,v.z-player.z):
      moving?Math.atan2(-dx,-dz):mode==='check'?PI/2:warden.rotation.y;
   warden.rotation.y+=wrap(face-warden.rotation.y)*k;
   warden.walk(dt,mode==='hunt'?1:moving?.35:0,t,0,false,mode);
   const d=Math.hypot(v.x-player.x,v.z-player.z);
   if(moving&&mode!=='listen'&&d<12&&t>nextFoot){
    const pan=clamp(((v.x-player.x)*Math.cos(player.a)-(v.z-player.z)*Math.sin(player.a))/Math.max(.1,d),-1,1);
    const gain=.14*(1-d/12);
    tone(135,39,.19,gain,0,'triangle',pan);tone(86,30,.14,gain*.76,.07,'sine',pan);
    tone(1581,730,.1,gain*.23,.14,'sine',pan);tone(1161,405,.081,gain*.19,.21,'sine',pan);
    nextFoot=t+(mode==='hunt'?.35:mode==='approach'?.46:.68);
   }
   // Players can still step through a spirit in the dark.
   warden.visible=d>.53;
   if(d<6&&Math.abs(player.x)<2.2&&t-heartbeat>.39+.085*d){
    heartbeat=t;tone(96,55,.22,.27);tone(84,45,.27,.14,.133)
   }
  }
 }
 function moveDoor(dt){
  for(const D of H.doors){
   if(D.locked)continue;
   let close=Math.hypot(cam.position.x-D.x,cam.position.z-D.z)<2.46;
   for(const a of group.values())if(a.visible&&Math.hypot(a.position.x-D.x,a.position.z-D.z)<2.46)close=true;
   if(active&&ghostPos&&Math.hypot(ghostPos[0]-D.x,ghostPos[1]-D.z)<2.45)close=true;
   D.t+=clamp(((close?1:0)-D.t),-dt*1.71,dt*2.12);
   D.panel.position.z=D.z+1.562*D.t*D.t*(3-2*D.t)
  }
  H.sealed.position.x+=((active&&state.stage>=2?2.07:0)-H.sealed.position.x)*Math.min(1,dt*3);
 }
 let sampleStart = null, frameCount = 0;
 function measure(ms){
  const meter = by('meter');
  if (meter.hidden) {
   sampleStart = null;
   return;
  }
  if (sampleStart === null) {
   sampleStart = ms;
   frameCount = 0;
   return;
  }
  frameCount++;
  const elapsed = ms - sampleStart;
  if (elapsed < 1000) return;
  const fps = Math.round(1000 * frameCount / elapsed);
  const canvas = renderer.domElement;
  const network = state.solo ? '' : ' · ' + state.roundTrip + ' ms RTT';
  meter.textContent = fps + ' FPS · ' + canvas.width + '×' + canvas.height + network;
  frameCount = 0;
  sampleStart = ms;
 }
 function frame(ms){
  if(failed)return;
  requestAnimationFrame(frame);
  if(document.hidden){sampleStart=null;return}
  if(active&&enabled()&&ms-old<500)adapt(ms);
  else {epoch=0;frames=0}
  if(!active&&ms-lastScreen<62)return;
  lastScreen=ms;let dt=clamp((ms-old)*.001,.001,.105);old=ms;clockT+=dt;let t=clockT;
  shader.tick.value=t;
  if(active){
   if(enabled())advance(dt,t);
   teach(ms);
   stride+=((player.running?1:0)-stride)*(1-Math.exp(-dt*7));
   reach=Math.max(0,reach-dt*1.8);
   const grasp=Math.sin(reach*PI);
   const bob=Math.sin(step)*phase*(1+.65*stride),roll=Math.sin(step*.5)*phase;
   const shot=finishAt?clamp((ms-finishAt)/2800,0,1):0;
   Campus.animate(shot*shot*(3-2*shot),t);
   cam.position.set(player.x,Campus.elevation(player)+1.59+.032*bob+.006*Math.sin(2*t),player.z);
   cam.rotation.set(player.b+.003*bob,player.a,.006*roll,'YXZ');
   if(finishAt){
    if(state.broadcast){
     cam.position.set(12,Campus.elevation(player)+1.7,-21-3.1*shot);
     cam.rotation.set(-.05-.14*shot,0,0,'YXZ');
    }else{
    cam.position.set(0,1.6+.02*Math.sin(t*7),9.7-1.8*shot);
    cam.rotation.set(.085-.08*shot,0,0,'YXZ');
    }
   }
   if(state.hiding){
    const z=bedRows[state.hiding-1];
    cam.position.set(-4.92,.16+.009*Math.sin(t*3),z);
    cam.rotation.set(.013,-PI/2+Math.sign(z-6*Math.round(z/6))*.42,0,'YXZ');
   }
   hand.visible=!finishAt&&!state.trapped&&!state.hiding;
   hand.position.set(.237+.014*roll-.05*stride,-.174+.008*bob+.004*Math.sin(t*2)-.039*stride-.085*grasp,-.382-.009*bob-.048*grasp);
   hand.rotation.z=.045*roll-.24*stride-.25*grasp;
   hand.rotation.x=.27-.009*bob+.006*Math.sin(t*2.1);hand.spark.visible=player.lamp;
   power+=(Number(state.stage>=2||state.grid.phase===5)-power)*Math.min(1,dt*2.68);
   shader.torch.value=player.lamp?1:0;
   syncActors(dt,t);Haunting.advance(dt,t,player,warden);interaction();
   shader.black.value=state.stun?.91:0;
   if(state.danger)warning=Math.min(1,state.danger/1700);
   by('bleed').style.opacity=String(warning*.98);
  }else{
   cam.position.set(.84+.09*Math.cos(.33*t),1.54+.027*Math.sin(.545*t),8.05+.32*Math.sin(.283*t));
   cam.rotation.set(-.025,.23+.049*Math.cos(.23*t),-.031,'YXZ');
   power=0;shader.black.value=0;shader.torch.value=.19;
   H.fuses.forEach(f=>f.visible=false);shader.others.value.forEach(v=>v.y=-50);
   warden.visible=true;warden.position.set(-.14,.02,-2.48);warden.rotation.y=PI;warden.walk(dt,0,t)
  }
  H.ledgerChanges.forEach((obj,i)=>obj.visible=active&&!!(state.fuses&(1<<i)));
  Echo.update(ms,active);
  const report=state?.phase==='won';
  Campus.update(active?player:report?{floor:0,z:-30}:{floor:4,z:9});
  if(report)Campus.animate(1,t);
  if(state?.phase==='won')warden.visible=false;
  shader.power.value=power;
  moveDoor(dt);cam.getWorldDirection(shader.eyeDir.value);
  shader.eyeDir.value.y-=.034;shader.eyeDir.value.normalize();
  H.fans.forEach((f,i)=>f.rotation.y+=dt*(power*3.25+.06*(i+1)));
  H.lights.forEach(l=>l.material.opacity=.21+.12*Math.sin(3.4*t));
  if(!Terrace.render(renderer,ms)){
   H.flashlightShadows(active && player.lamp && quality>1.5 && scale>.89);
   H.reflections((!active||player.floor===4)&&quality>1 && scale>.79);
   renderer.render(scene,cam);
  }
  if(active)measure(ms);
 }
 function drawMap(){
  const c=by('mapCanvas');if(!c)return;
  const directory=by("directory"),guide=state.grid.hard?'Hard · no room numbers in clues':'Easy · room numbers in clues';
  if(directory&&directory.innerHTML!==guide)directory.innerHTML=guide;
  const g=c.getContext('2d'),scale=13.5,ox=312,oy=247;
  const X=x=>ox+scale*x,Y=z=>oy+scale*z;
  const room=(x,z,w,h,col='#223130')=>{
   g.fillStyle=col;g.fillRect(X(x-w/2),Y(z-h/2),scale*w,scale*h);g.strokeStyle='#77837b';g.lineWidth=1.5;g.strokeRect(X(x-w/2),Y(z-h/2),scale*w,scale*h);
  };
  g.clearRect(0,0,c.width,c.height);
  g.font='16px Mono';g.textBaseline='middle';g.textAlign='center';
  if(player.floor!==4){Campus.drawMap(g,player,state);return}
  room(0,0,4,22);room(0,-14,8,6);
  for(let [i,m] of mapRooms.entries()){
   room(m.x,m.z,6,6);
   g.fillStyle='#c8cebf';g.fillText(String(m.n),X(m.x),Y(m.z)-8);
   g.font='13px Text';g.fillText(m.x>0?"LOCKED":m.title,X(m.x),Y(m.z)+12,85);g.font='16px Mono';
   g.fillRect(X(Math.sign(m.x)*2)-3,Y(m.z)-11,6,22);
  }
  g.fillStyle='#ff826d';g.fillText('404',ox,Y(-14));
  g.fillStyle='#ddd3b7';g.fillText('STAIRS',ox+75,Y(14));
  Campus.drawCalls(g,player,state,X,Y);
  for(const bag of state.bags||[]){
   g.save();g.translate(X(bag.x),Y(bag.z));g.rotate(PI/4);g.fillStyle='#efb35f';g.fillRect(-8,-8,16,16);
   g.strokeStyle='#17120d';g.lineWidth=2;g.strokeRect(-8,-8,16,16);g.restore();
  }
  for(const p of state.players){
   if(p.away||p.floor!==4)continue;
   const x=X(p.x),y=Y(p.z);
   g.fillStyle='#'+jackets[p.avatar].toString(16).padStart(6,'0');g.strokeStyle='#e5eddf';g.lineWidth=p.id===state.me?3:1;
   g.beginPath();g.arc(x,y,6,0,2*PI);g.fill();g.stroke();
   g.fillStyle='#e9eee2';g.save();g.translate(x,y);g.rotate(-p.a);
   g.beginPath();g.moveTo(-5,-10);g.lineTo(5,-10);g.lineTo(0,-17);g.closePath();g.fill();g.restore()
  }
 }
 return {start,enter,tutorial,leave,tick,sync,player,reset,light,drawMap,resize,ready:()=>!!renderer&&!failed,quality:n=>{quality=n;scale=1;frames=epoch=0;resize()},speed:n=>dragSpeed=n};
})();

