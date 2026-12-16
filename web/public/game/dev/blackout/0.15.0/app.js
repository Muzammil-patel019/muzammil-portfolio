
'use strict';
const $=id=>document.getElementById(id);
const paths={
 audio:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 muted:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
 help:'M9 9a3 3 0 1 1 5 2.2Q12 12.3 12 14M12 17v.1 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 key:'M14 3a6 6 0 0 0-5.2 9L2 19v3h4v-2h3v-3l3-3A6 6 0 1 0 14 3M16 7v1',
 people:'M14 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M8 4a3.5 3.5 0 1 0 .01 0 M16 4q6 3 0 7 M17 14q5 .3 5 6',
 person:'M5 21v-2q0-5 7-5t7 5v2 M12 3a4 4 0 1 0 .01 0',
 back:'M19 12H4m7-7-7 7 7 7',close:'M5 5l14 14M5 19 19 5',
 clock:'M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 menu:'M4 6h16M4 12h16M4 18h16',
 exit:'M3 21V3h12v18H3M11 12h.2M19 21H1M19 3v18',
 check:'M4 12l5 5L20 6',
 torch:'M7 3h10v5l-2 3v10H9V11L7 8z M8 8h8M12 13v2',
 run:'M13 5a1.7 1.7 0 1 0 .01-3.4A1.7 1.7 0 0 0 13 5 M6 11l2-4 5 .5 3 4 4-1 M12 8l-2 6 5 2 1 5 M10 14l-3 4H2',
 signal:'M12 22l-6-9a7 7 0 1 1 12 0z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16',
 hand:'M7 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v8q-1 6-6 6t-7-4l-3-5q0-3 2-2l2 2',
 arrow:'M3 12h17M14 6l6 6-6 6',
 full:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const button=(id,text,i='',cls='primary')=>`<button type="button" class="btn ${cls}" id="${id}">${i?icon(i):''}${text}</button>`;
const circle=(id,i,label)=>`<button type="button" id="${id}" class="circle" aria-label="${label}">${icon(i)}</button>`;
const tag=t=>`<div class="tag"><i class="dot"></i>${t}</div>`;
const pad=n=>String(n).padStart(2,'0');
const clock=ms=>{let n=Math.max(0,Math.ceil(ms/1000));return `${pad(Math.floor(n/60))}:${pad(n%60)}`};
const on=(id,fn)=>{if($(id))$(id).onclick=fn};
function saved(k,v){try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){return ''}}
let sound=saved('audio')!=='off',ctx,master;
function tone(hz,end,len,gain,delay=0,type='sine',pan=0){
 if(!ctx||!sound||document.hidden)return;
 const o=ctx.createOscillator(),g=ctx.createGain(),a=ctx.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(hz,a);o.frequency.exponentialRampToValueAtTime(end,a+len);
 g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(gain,a+.014);g.gain.exponentialRampToValueAtTime(.0001,a+len);
 o.connect(g);
 if(pan&&ctx.createStereoPanner){
  const position=ctx.createStereoPanner();
  position.pan.value=Math.max(-1,Math.min(1,pan));g.connect(position);position.connect(master);
 }else g.connect(master);
 o.start(a);o.stop(a+len+.05);
}
// One continuous rain bed. Walls muffle it and the nearest window fixes its bearing.
let rainFilter,rainPan,nextRainUpdate=0;
function mixRain(player){
 if(!rainFilter||ctx.state!=='running'||ctx.currentTime<nextRainUpdate)return;
 const t=ctx.currentTime;
 nextRainUpdate=t+.1;
 const office=player.z < -11;
 const near=Math.max(0,Math.min(1,(office?-player.z-11:Math.abs(player.x)-2)/6));
 const bearing=office?Math.sin(player.a):Math.sign(player.x)*Math.cos(player.a);
 rainFilter.frequency.setTargetAtTime(900+near*near*4200,t,.14);
 if(rainPan)rainPan.pan.setTargetAtTime(.72*near*bearing,t,.12);
}
function awaken(){
 if(!sound||document.hidden)return;
 try{
 if(!ctx){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.gain.value=.55;master.connect(ctx.destination);
  const n=ctx.sampleRate*3,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*.033;
  const rain=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
  rain.buffer=b;rain.loop=true;filter.type='lowpass';filter.frequency.value=1450;
  rainFilter=filter;
  rainPan=ctx.createStereoPanner?.();
  rain.connect(filter);
  if(rainPan)filter.connect(rainPan).connect(master);
  else filter.connect(master);
  rain.start();
  for(const f of [56,56.4,113.3]){
   const hum=ctx.createOscillator(),g=ctx.createGain();hum.frequency.value=f;
   hum.connect(g);g.connect(master);g.gain.value=.024;hum.start();
  }
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }catch(e){sound=false;}
}
function knock(n=2){for(let i=0;i<n;i++){tone(164,45,.29,.32,i*.42,'triangle');tone(610,80,.1,.065,i*.42)}}
function resetRain(){
 if(!rainFilter)return;
 nextRainUpdate=0;
 rainFilter.frequency.setTargetAtTime(1450,ctx.currentTime,.15);
 if(rainPan)rainPan.pan.setTargetAtTime(0,ctx.currentTime,.15);
}
function quiet(){Radio.off();Game.reset();if(ctx&&ctx.state==='running')ctx.suspend()}
window.quiet=quiet;
document.addEventListener('visibilitychange',()=>document.hidden?quiet():awaken());
document.addEventListener('pointerdown',awaken,{passive:true});
const soundButton=()=>circle('sound',sound?'audio':'muted','Toggle sound');
function bindSound(){on('sound',()=>{
 sound=!sound;saved('audio',sound?'on':'off');$('sound').innerHTML=icon(sound?'audio':'muted');
 if(sound){awaken();knock(1)}else quiet();
})}
function scene(mode,room='hall'){
 $('app').className=mode;$('scene').className=room;
 $('content').scrollTop=0;hide();$('toast').className='';
}
let toastId;
function toast(msg){clearTimeout(toastId);$('toast').textContent=msg;$('toast').className='show';toastId=setTimeout(()=>$('toast').className='',3150)}
function hide(){$('app').classList.remove('watching');$('cover').hidden=true;$('cover').innerHTML=''}
function show(title,html){hide();Game.reset();
 $('cover').hidden=false;
 $('cover').innerHTML=`<section class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><div class="row"><h2>${title}</h2>${circle('dismiss','close','Close')}</div>${html}</section>`;
 on('dismiss',hide);
}
$('cover').onclick=e=>{if(e.target===$('cover'))hide()};
const brand='<div class="brand"><h1>Hostel</h1><b>404</b><div class="sub">Blackout</div></div>';
const nameField=`<label for="name">Your name</label><input autocomplete="off" maxlength="16" type="text" id="name" placeholder="Enter a nickname" enterkeyhint="done">`;
function help(){
 show('How to escape',[
 'Browser solo. The room and your progress last until you reload the tab.',
 'Walk with the stick or WASD. Drag to look. Hold Shift or toggle R to run. L or F switches the light. E interacts. M opens the map. H repeats the tutorial.',
 'Stay on floor 4. Check the map for your next clue. Face a drawer, bag, bed or locker up close to search it.',
 'Use the brass key and three fuses. The damaged note fixes one slot. Compare the other two ratings. Wrong wiring attracts the Warden.',
 'Hold the switch beside 404 while a friend pulls the stair-landing starter. Alone, latch it and run. When the engine starts, face a bed in 401, 402 or 403 and tap Hide before the footsteps stop.',
 'The PA reads two names. One is made up. If yours is called, stop for five seconds. Leave your flashlight as it is.',
 'Doors creak. Running draws her closer. If the keys stop rattling, turn off the light and stay away from the dorm entrance. Watch the warning text if sound is off.',
 'If she catches you alone, the night ends. With friends, knock from 404. Restore backup power and lift the latch outside the room to free a friend.',
 'Recover dropped satchels at the diamond on the map. Reconnect within 30 seconds to keep your items. Later, rejoin the same night empty-handed.',
 'A secondary feed is under the reading desk in 402. Compare the missing student’s records. Count changed beds by seal, then enter your deduction at the stairs.'
 ].map((s,i)=>`<div class="step"><b>0${i+1}</b>${s}</div>`).join('')+button('understood','Got it'));
 on('understood',hide);
}
function chooseNight(start){
 show('Choose the night','<p>Easy adds room numbers to clues and gives you 15 seconds on the solo latch. Hard uses landmarks and gives you 9 seconds.</p><div class="reply"><button id="easy">Easy</button><button id="hard">Hard</button></div>');
 for(const mode of ['easy','hard'])on(mode,()=>{hide();start(mode)});
}
function wirePanel(){
 const grid=state.grid;
 if(grid.trip>0){toast('Breaker cooling · '+Math.ceil(grid.trip/1000)+'s');return}
 show('Slot '+'ABC'[grid.placed]+' · 404',`<div class="paper"><div class="meta">Damaged wiring note · D/04</div><p>${grid.note}</p></div>
 <p>Fit A, B, C in order. One wrong fuse trips the breaker.</p>
 <div class="reply">${[5,10,15].map(n=>'<button data-amps="'+n+'">'+n+' A</button>').join('')}</div>`);
 for(const b of document.querySelectorAll('[data-amps]'))b.onclick=()=>{
  hide();send('use',{item:32,amps:Number(b.dataset.amps),rev:grid.rev});
 };
}
// Browser-only round adapter. It mirrors the Android host; there is no multiplayer endpoint.
let state=null,run=0,round,answerEdition=-1;
const landmarks=['where the red shirt dries','among the spinning drums','between rows of books',
 'where mirrors fog','beside the first-aid cross','among dinner plates'];
function shuffled(values){
 for(let i=values.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [values[i],values[j]]=[values[j],values[i]];
 }
 return values;
}
function startCircuit(now,hard){
 const spare=[];
 const locations=shuffled([0,4,8]).map(i=>{
  const [fuse,...rest]=shuffled([i,i+1,i+2,i+3]);
  spare.push(...rest);
  return fuse;
 });
 shuffled(spare);
 const places=[spare[0],...locations,spare[1]];
 const order=shuffled([5,10,15]);
 const k=Math.floor(Math.random()*3),a=(k+1)%3,b=(k+2)%3;
 const [low,high]=order[a]<order[b]?[a,b]:[b,a];
 const note=`Slot ${'ABC'[k]} takes ${order[k]} A. ${'ABC'[low]} takes less than ${'ABC'[high]}.`;
 return {places,order,note,hard,start:now,code:String(1000+Math.floor(Math.random()*9000)),
  warden:null,danger:null,stun:0,shield:0,nextTry:0,hits:0,read:false,answered:false,stage:0,
  phase:0,found:0,checked:0,placed:0,rev:0,trips:0,noise:0,latch:0,trip:0,engine:0};
}
function circuitView(r,now){
 function clue(i){
  const spot=r.places[i],room=2*Math.floor(spot/4);
  return hidingSpots[spot][2]+' '+landmarks[room]+(r.hard?'':' ('+mapRooms[room].n+')');
 }
 const tag=[0,1,2].find(i=>!(r.found&(1<<i)))??0;
 const hint=['The caretaker hid his brass key in the '+clue(0)+'.',
  'Tag '+(tag+1)+': check the '+clue(tag+1)+'.',
  'A torn wiring note is in the '+clue(4)+'.',
  'At the box beside 404, fit A, B, C in order. '+r.note,
  'Arm the switch beside 404, then pull the stair-landing starter.',
  'Get under a bed in 401, 402 or 403 before the footsteps stop. Stay until the lights fail.',
  'Main line burnt out. Reset the emergency feed under the reading desk in 402.',
  'Emergency lights on. The register is inside 404.'][r.phase];
 return {hint,phase:r.phase,rev:r.rev,hard:r.hard,found:r.found,checked:r.checked,placed:r.placed,
  bedTime:r.phase===5?Math.max(0,r.engine+(r.hard?8500:10500)-now):0,noise:r.noise,trips:r.trips,trip:Math.max(0,r.trip-now),note:r.phase>=3?r.note:undefined,
  held:now<r.latch,latch:Math.max(0,r.latch-now),single:true};
}
function searchSpot(r,spot,now){
 r.checked|=1<<spot;
 if(r.phase===0&&r.places[0]===spot){
  r.phase=1;r.checked=0;return 'Brass key. Three tags are tied to it.';
 }
 if(r.phase===1){
  const i=r.places.indexOf(spot)-1;
  if(i>=0&&i<3&&!(r.found&(1<<i))){
   r.warden??=new Warden(now,r.hard);r.found|=1<<i;
   if(r.found===7){r.phase=2;r.stage=1;r.checked=0}
   return 'Recovered '+[5,10,15][i]+' A. '+bits(r.found)+' / 3';
  }
 }
 if(r.phase===2&&r.places[4]===spot){
  r.phase=3;return 'Wiring note recovered. Check the map to reread it.';
 }
 return 'No match for the current clue. Check the map.';
}
function wire(r,amps,now){
 if(now<r.trip||![5,10,15].includes(amps)||r.order.slice(0,r.placed).includes(amps))return '';
 if(amps!==r.order[r.placed]){
  r.placed=0;r.trips++;r.noise++;r.trip=now+(r.hard?5500:3000);
  r.warden.alarm(now,-9.3);
  return 'Breaker tripped! Hide. The Warden heard the box.';
 }
 r.placed++;
 if(r.placed===3){r.phase=4;return 'Circuit complete. Switch and generator ready.'}
 return 'Slot accepted. Next: '+'ABC'[r.placed]+'.';
}
function recordCase(code){
 const names=shuffled(['KITE','BELL','MOON','LEAF','OWL']);
 const rows=names.map((seal,index)=>{
  const a=Array.from({length:9},()=>Math.random()<.5?'x':'o');
  const b=a.slice(),count=index<4?Number(code[index]):Math.floor(Math.random()*10);
  for(const i of shuffled([0,1,2,3,4,5,6,7,8]).slice(0,count))b[i]=a[i]==='x'?'o':'x';
  return {seal,before:a.join(''),after:b.join('')};
 });
 return {seals:names.slice(0,4),rows:rows.sort((a,b)=>a.seal.localeCompare(b.seal)),spots:shuffled([1,7,9]),found:0};
}
function bookView(r){
 const {found,seals,rows,spots}=r.file;
 const view={found,total:2,rev:found,complete:found===2,allRead:r.read};
 if(!r.read)return view;
 if(found<2)Object.assign(view,{spot:spots[found],owner:0});
 return {...view,seals,rows:rows.map(({seal,before,after})=>({seal,...(found>0?{before}:{}),...(found>1?{after}:{})}))};
}
function retrieveRecord(r,p,data){
 const file=r.file,spot=data.item-40;
 if(!r.read||file.found===2||data.bookRev!==file.found||spot!==file.spots[file.found])return '';
 const [x,z]=hidingSpots[spot];
 if(p.x>=-2.1||Math.abs(p.z-(6-6*Math.floor(spot/4)))>=2.97||Math.hypot(p.x-x,p.z-z)>=1.68)return '';
 file.found++;
 return file.found===1?'First rubbing. Find the other copy.':'Both copies recovered. Compare them in your case file.';
}

function useItem(r,p,data,now){
 const near=(x,z,d)=>Math.hypot(p.x-x,p.z-z)<d;
 const i=data.item;
 if(p.floor!==4||now<r.stun||r.hiding)return '';
 if(i===62&&r.phase===5&&now<r.engine+(r.hard?8500:10500)&&p.x< -2.1){
  const spot=bedRows.findIndex(z=>Math.abs(p.z-6*Math.round(z/6))<2.97&&near(-5.41,z,1.82));
  if(spot<0)return '';
  r.hiding=spot+1;p.lamp=p.running=false;r.danger=null;
  return 'Keep still. Wait for the lights to fail.';
 }
 if(i>=40&&i<52&&r.stage===3)return retrieveRecord(r,p,data);
 if(i===7&&r.stage>=2&&near(0,-14.68,2.45)){
  r.read=true;if(r.stage===2)r.stage=3;
  return 'A name has been erased.';
 }
 if(i===8&&p.z<=10.69&&r.stage===3&&r.file.found===2&&near(-1.64,10.78,2.4)&&now>=r.nextTry){
  r.nextTry=now+1000;
  if(data.pin!==r.code)return 'Wrong code. Count changed beds in seal order.';
  r.stage=4;return 'Relay online. Reach the stair landing.';
 }
 if(data.rev!==r.rev)return '';
 const atBox=p.z> -11&&near(1.46,-10.7,1.95);
 if(i>=20&&i<32&&r.phase<=2){
  const spot=i-20,[x,z]=hidingSpots[spot];
  if(p.x>=-2.1||Math.abs(p.z-(6-6*Math.floor(spot/4)))>=2.97||!near(x,z,1.68))return '';
  return searchSpot(r,spot,now);
 }
 if(i===32&&r.phase===3&&atBox)return wire(r,data.amps,now);
 if(i===33&&r.phase===4&&atBox){
  r.latch=now+(r.hard?9000:15000);return 'Latched. Run to the stair generator.';
 }
 if(i===34&&r.phase===4&&near(1.56,7.92,1.7)&&p.z>6.9&&p.x<1.8){
  if(r.latch<=now)return 'Latch the switch beside 404 first.';
  r.phase=5;r.engine=now;r.latch=0;r.noise++;r.warden.alarm(now,6);
  return 'Bed check! Get under a bed in a dorm.';
 }
 if(i===35&&r.phase===6&&near(-4.51,.11,1.6)){
  r.phase=7;r.stage=2;return 'Backup connected. Return to 404.';
 }
 return '';
}
function home(){
 scene('home');
 $('content').innerHTML=`<header>${tag('Browser solo · Floor 4 · v0.15.0')}${soundButton()}</header>
 <section class="menuLeft">${brand}<div class="actions">${button('solo','Play solo','person')}</div>
 <div class="bar"><button id="help" class="slim">${icon('help')}How to play</button></div></section>`;
 bindSound();on('help',help);on('solo',()=>chooseNight(difficulty=>send('start',{difficulty})));
}
function paView(r,p,now){
 if(!r.pa&&bits(r.found)>=2){
  const fake=shuffled(['Ira','Rafi','Niki','Vijay','Tanvi','Reva','Kabir','Arya','Adi'])[0];
  r.pa={names:shuffled(['You',fake]).join(' / '),freeze:now+1800,end:now+6800,outcome:''};
 }
 const call=r.pa;
 if(!call||now>=call.end+1750)return;
 if(now<call.freeze){call.x=p.x;call.z=p.z;call.lamp=p.lamp}
 else if(!call.outcome){
  if(now>=call.end)call.outcome='clear';
  else if(p.lamp!==call.lamp||Math.hypot(p.x-call.x,p.z-call.z)>.085||p.running){
   call.outcome='heard';
   r.warden.alarm(now,Math.max(-9,Math.min(6,p.z)));
  }
 }
 return {mine:true,names:call.names,lead:Math.max(0,call.freeze-now),
   left:Math.max(0,call.end-Math.max(now,call.freeze)),outcome:call.outcome};
}
function send(op='state',data={}){
 if(op==='close'){Game.leave();state=null;home();return}
 const now=performance.now();
 if(op==='start'){
  if(!Game.ready()){toast('WebGL is required. Try an up-to-date browser.');return}
  run++;round=startCircuit(now,data.difficulty==='hard');round.file=recordCase(round.code);
 }else if(state?.phase!=='playing')return;
 const r=round;
 if(op==='answer'&&r.read)r.answered=true;
 const p=op==='start'||now<r.stun?{floor:4,x:-.58,z:9.34,a:0,b:-.052,lamp:op==='start'}:{...Game.player};
 let notice='';
 let pa=paView(r,p,now);
 const warden=r.warden?.advance(now,p,r.shield)||{};
 if(r.hiding||(pa&&!pa.lead&&!pa.outcome))warden.inReach=false;
 if(warden.inReach){
  r.danger??=now;
  if(now-r.danger>=1700){
   r.danger=null;r.hits++;r.lost=true;
  }
 }else r.danger=null;
 if(!r.lost&&r.phase===5&&!r.hiding&&now-r.engine>=(r.hard?8500:10500)){
  r.lost=true;r.hits++;r.sweepLoss=true;
 }
 if(r.phase===5&&now-r.engine>=12000){
  r.hiding=0;
  r.phase=6;r.rev++;notice='The line failed. Find the reading desk in 402.';
 }
 if(!r.lost&&op==='use'&&now>=r.stun){
  const reply=useItem(r,p,data,now);
  if(reply){notice=reply;r.rev++}
 }
 Object.assign(p,{hits:r.hits,ready:p.floor===4&&p.z>=9.6&&p.z<=10.69&&Math.abs(p.x)<1.2,avatar:0,studio:false,id:0,read:r.read,name:'You',away:false});
 if(r.stage===4&&p.ready){r.stage=5;r.gateTime=now}
 if(!pa&&!r.pa)pa=paView(r,p,now);
 const old=state;
 state={pa,hiding:r.hiding||0,sweepLoss:r.sweepLoss,run,edition:run,scatter:false,discovered:127,evidence:0,answered:r.answered,solo:true,host:true,
   phase:r.lost?'lost':r.stage===5&&now-r.gateTime>=3200?'won':'playing',players:[p],me:0,
   stage:r.stage,grid:circuitView(r,now),targets:0,fuses:r.found,pin:'––––',teamPage:'––––',book:r.stage>=3?bookView(r):null,
   encounters:r.hits,elapsed:now-r.start,notice,...warden,witness:bits(r.found)>=2,sighting:bits(r.found)>=2?String(run):null,
   stun:Math.max(0,r.stun-now),danger:r.danger===null?0:Math.max(1,now-r.danger)};
 update(old);
}

function roster(players,manage){
 return players.map(p=>`<div class="player"><i class="dot ${p.away?'away':''}" style="background:#${jackets[p.avatar].toString(16)}"></i><b>${p.name}</b><small>${p.away?(p.grace?'away · '+Math.ceil(p.grace/1000)+'s':'away'):p.trapped?'Locked in 404':state.phase==='playing'?uncharted(p.floor)?'Unknown':(p.floor===6?'Roof':p.floor?'Floor '+p.floor:'Ground'):cast[p.avatar].name+(p.id===0?' · Host':p.id===state.me?' · You':'')}</small>${manage&&p.id!==0?`<button class="remove" aria-label="Remove ${p.name}" data-id="${p.id}">${icon('close')}</button>`:''}</div>`).join('');
}
function bindRemove(){
 document.querySelectorAll('.remove').forEach(el=>el.onclick=()=>{
  const id=+el.dataset.id,p=state.players.find(q=>q.id===id);
  if(!p)return;
  show('Remove player?',`<p>Remove ${p.name} from this room? ${state.phase==='playing'?'They will drop any items and pass their evidence. This ends their reconnect window.':''}</p>${button('remove','Remove player','','danger')}`);
  on('remove',()=>{hide();send('remove',{id})});
 });
}
function confirmLeave(){
 const host=state.host;
 show(host?'Close the room?':'Leave the room?',`<p>${host?'This ends the game for everyone.':'Your part of the code will pass to the others.'}</p>${button('leave',host?'Close room':'Leave game','','danger')}`);
 on('leave',()=>{hide();send(host?'close':'leave')});
}
let address='',inviteKey='',customAddress='';
function enterIP(){
 show('Host address','<p>On shared Wi-Fi, use the host phone’s Wi-Fi IP. On a phone hotspot, guests can find the gateway in their Wi-Fi details.</p><label for="ip">Local IPv4 address</label><input id="ip" inputmode="decimal" placeholder="192.168.43.1">'+button('useIP','Show QR code'));
 on('useIP',()=>{
  const parts=$('ip').value.trim().split('.');
  const [a,b]=parts.map(Number);
  if(parts.length!==4||parts.some(x=>!/^\d{1,3}$/.test(x)||Number(x)>255)||!(a===10||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===169&&b===254))){
   toast('Enter a local Wi-Fi or hotspot address.');return;
  }
  address=customAddress='http://'+parts.map(Number).join('.')+':'+state.port+'/';
  hide();inviteKey='';invite();
 });
}
function invite(){
 const box=$('invite');if(!box)return;
 const urls=(state.urls||[]).slice();
 if(customAddress&&!urls.includes(customAddress))urls.unshift(customAddress);
 const k=JSON.stringify(urls)+state.code;
 if(k===inviteKey)return;
 inviteKey=k;
 if(!urls.length){
  box.innerHTML=`<p class="red">Waiting for a local Wi-Fi address.</p><p>Turn on Wi-Fi or your hotspot, then come back here. If your phone hides its address, guests can use the Wi-Fi gateway as the host IP on a phone hotspot.</p><button class="slim" id="manual">Enter local IP address</button>`;
  on('manual',enterIP);
  return;
 }
 if(!urls.includes(address))address=urls[0];
 const link=address+state.code;
 const qr=qrcode(0,'M');qr.addData(link);qr.make();
 box.innerHTML=qr.createSvgTag({cellSize:5,margin:20,scalable:true})+
 `<div class="address">${link}</div>`+(urls.length>1?`<select id="network" aria-label="Host address">${urls.map(u=>`<option ${u===address?'selected':''} value="${u}">${u.slice(7,-1)}</option>`).join('')}</select>`:'');
 box.insertAdjacentHTML('beforeend','<button class="slim" id="manual">Change host address</button>');on('manual',enterIP);
 if($('network'))$('network').onchange=e=>{address=e.target.value;inviteKey='';invite()};
}
function openCast(){
 const cards=cast.map((role,i)=>
  `<button data-avatar="${i}"><span style="background-position:${(i%4)*100/3}% ${i<4?0:100}%"></span><b>${role.name}</b><small></small></button>`
 ).join('');
 show('Choose a student',`<div class="castGrid">${cards}</div>`);
 for(const card of document.querySelectorAll('[data-avatar]')){
  card.onclick=()=>{
   const avatar=Number(card.dataset.avatar);
   if(state.players.find(p=>p.id===state.me).avatar!==avatar)send('cast',{avatar});
   hide();
  };
 }
 updateCast();
}
function updateCast(){
 const me=state.players.find(p=>p.id===state.me);
 $('pickCast').textContent='Change student · '+cast[me.avatar].name;
 for(const card of document.querySelectorAll('[data-avatar]')){
  const player=state.players.find(p=>p.avatar===Number(card.dataset.avatar));
  const mine=player===me;
  card.disabled=!!player&&!mine;
  card.setAttribute('aria-pressed',String(mine));
  card.querySelector('small').textContent=mine?'You':player?'Taken':'Available';
 }
}
function lobby(){
 scene('lobby');inviteKey='';
 $('content').innerHTML=`<header>${circle('back','back','Leave room')}${tag('Hostel 404')}${soundButton()}</header>
 <div class="waiting"><section><h2>${state.host?'Invite friends':'You’re checked in'}</h2>
 <p class="intro">${state.host?'Join the same Wi-Fi or hotspot and scan to play.':'Keep this page open. Your host will start the night when everyone is here.'}</p>
 ${state.host?'<div id="invite"></div>':'<div class="quote">The register has an extra name.</div><br>'}
 </section><section class="column"><div class="row"><span class="meta">Guest register</span><small id="total"></small></div><div id="register"></div>
 <small>Floor 4 · One circuit per team</small>
 <button class="slim" id="pickCast">Choose a student</button>
 <div class="under">${state.host?button('start','Start night','key'):'<p>Waiting for the host…</p>'}<button class="slim" id="help">${icon('help')}How to play</button></div></section></div>`;
 bindSound();on('pickCast',openCast);on('start',()=>chooseNight(difficulty=>send('start',{difficulty})));on('back',confirmLeave);on('help',help);
}
function lobbyStatus(old){
 invite();
 $('total').textContent=`${state.players.length} / 8`;
 if(!old||old.phase!=='lobby'||JSON.stringify(old.players)!==JSON.stringify(state.players)){
  $('register').innerHTML=roster(state.players,state.host);bindRemove();updateCast();
  if(state.host){
   const ready=state.players.length>=2;
   $('start').disabled=!ready;$('start').innerHTML=ready?icon('key')+'Start night':'Waiting for a friend…';
  }
 }
}



function objective(){
 if(state.grid.phase===5)return state.hiding?'Under the bed':'Bed check · '+Math.ceil(state.grid.bedTime/1000)+'s';
 if(state.bags?.length)return 'Recover the satchel';
 if(state.stage>=2&&state.players.some(p=>p.trapped))return 'Free the prisoners';
 const g=state.grid;
 if(state.stage===3)return !state.book?.rows?'Read your page':!state.book.complete?'Recover the rubbings':!state.book.allRead?'Check every page':'Compare the records';
 if(state.stage===4)return 'Gather at the stairs';
 if(state.stage===5)return 'Leave together';
 return ['Find the brass key','Find fuses · '+bits(g.found)+'/3','Find the wiring note','Wire slot '+'ABC'[g.placed],g.held?'Pull the starter':'Arm the switch','Hide from the Warden','Restore the backup','Read the register'][g.phase];
}
function bits(n){return n.toString(2).split('1').length-1}
function taskHint(){
 if(state.bags?.length)return 'Find the diamond on the map. Face the dropped satchel at close range to recover its contents.';
 const prisoner=state.players.find(p=>p.trapped);
 if(state.stage>=2&&prisoner)return 'Go to the corridor outside 404. Face the middle of the door and lift its latch to free '+prisoner.name+'.';
 const g=state.grid;
 if(state.stage===3)return fileHint();
 if(state.stage>=4)return 'Meet in the middle of the stair landing and wait for the others.';
 if(g.phase===4&&g.single)return 'Latch the switch by 404. Reach the starter by the stairs within '+(g.hard?9:15)+' seconds. You can relatch it.';
 if(g.phase===4&&!g.single)return 'Keep holding the switch at 404 until a friend pulls the generator by the stairs. Hold E or keep your finger down.';
 return g.hint;
}
function menu(){
 show('Night watch',`<div class="meta red">${objective()}</div><p>${taskHint()}</p>
 <div class="row" id="panelControls"><button id="help" class="slim">${icon('help')}Guide</button>${soundButton()}${circle('fit','full','Full screen')}</div>
 ${state.solo?'':'<button class="slim" id="radioMenu">Team radio</button>'}
 <button class="slim" id="training">Replay tutorial · H</button><button id="archive" class="slim">▶ Aarav’s tape · 22s · Night continues</button><div class="prefs"><label>Graphics<select id="quality"><option value=".72">Low</option><option value="1">Medium</option><option value="1.32">High</option><option value="1.6">Ultra</option></select></label>
 <label>Look speed<select id="sens"><option value=".64">Slow</option><option value="1">Normal</option><option value="1.56">Fast</option></select></label></div>
 <label class="metrics"><input id="metrics" type="checkbox">Show performance stats</label>
 ${state.solo?'':'<div id="register"></div>'}
 ${button('resume','Resume')}${button('quit',state.solo?'End solo game':state.host?'Close room':'Leave game','','')}`);
 $('metrics').checked=!$('meter').hidden;
 $('metrics').onchange=e=>{
  $('meter').hidden=!e.target.checked;
  saved('metrics',e.target.checked?'on':'off');
 };
 $('quality').value=saved('quality')||'1';$('sens').value=saved('sens')||'1';
 $('quality').onchange=e=>{saved('quality',e.target.value);Game.quality(+e.target.value)};
 $('sens').onchange=e=>{saved('sens',e.target.value);Game.speed(+e.target.value)};
 bindSound();on('fit',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){toast('Use landscape mode on this device.')}});
 on('radioMenu',Radio.menu);Radio.draw();
 on('training',()=>{hide();Game.tutorial()});on('archive',Terrace.play);on('resume',hide);on('help',help);on('quit',()=>state.solo?send('close'):confirmLeave());listPlayers();
}
function listPlayers(){
 if(!$('register')||state.phase!=='playing')return;
 const next=roster(state.players,state.host);
 if($('register').dataset.last!==next){$('register').dataset.last=next;$('register').innerHTML=next;bindRemove()}
}
function stationClue(i){
 if(i===3&&state.band!=null)return ' The cassette label reads “B · '+state.band+'.? MHz”.';
 if(i===6&&state.decimal!=null)return ' Under the pump readings someone wrote “Studio B · last digit '+state.decimal+'”.';
 return '';
}
function studioPanel(){
 show('B · Campus FM',`<div class="tuner">
 <div class="meta">Emergency transmitter · 04:04</div>
 <div class="dial"><button id="bandDown" aria-label="Lower frequency">−</button>
 <output id="frequency"></output><button id="bandUp" aria-label="Raise frequency">+</button></div>
 <input type="range" min="881" max="1079" step="2" value="979" id="dial" aria-label="FM frequency">
 <p id="air" aria-live="polite"></p></div>
 <p id="stationClues"></p><div class="meta" id="stationStatus"></div>
 <button class="btn primary" id="transmit">Broadcast the roll call</button>`);
 const dial=$('dial');
 dial.oninput=()=>{
  const offset=Math.abs(+dial.value-(state.band*10+state.decimal));
  if(offset===0){tone(440,440,.26,.14);tone(660,660,.32,.14,.14)}
  else if(offset<=4)tone(290,340,.17,.15);
  else tone(120+(+dial.value-881)*2,85,.062,.08);
  syncStudio()
 };
 on('bandDown',()=>{dial.stepDown();dial.oninput()});
 on('bandUp',()=>{dial.stepUp();dial.oninput()});
 on('transmit',()=>send('transmit',{dial:dial.value}));
 syncStudio();
}
function syncStudio(){
 if(!$('dial'))return;
 const v=+$('dial').value,here=state.players.filter(p=>p.studio&&!p.away).length;
 const signal=state.band*10+state.decimal;
 const line=v===signal?'“Control to Hostel 404. Read the names. We’re listening.”':
  v===979?'“Admissions close on August fourth.” The same sentence repeats.':
  v===911?'A child counts backwards. He stops at your room number.':
  Math.abs(v-signal)<=4?'A human voice breaks through the rain…':'Rain and static.';
 const fields={frequency:(v/10).toFixed(1)+' MHz',air:line,
  stationClues:'Cassette · '+(state.band??'find on 3')+'   /   Pump log · '+(state.decimal==null?'find on roof':'.'+state.decimal),
  stationStatus:state.stage<4?'Power the gate relay on 4':state.evidence!==111?'Records · '+bits(state.evidence)+'/6':
   'In studio · '+here+'/'+state.players.length+' · '+(v===signal?'Signal locked':'Tune to the two clues')};
 for(const [key,text] of Object.entries(fields))if($(key).textContent!==text)$(key).textContent=text;
 $('transmit').disabled=state.stage!==4||state.evidence!==111||here!==state.players.length||v!==signal;
}
function journal(){
 const pages=Campus.clues.map((clue,i)=>{
  if(!(state.evidence&(1<<i)))return '';
  const [,,title,line]=clue;
  return '<article><div class="meta">'+Campus.names[i]+'　/　'+title+'</div><p>'+line+stationClue(i)+'</p></article>';
 }).join('');
 show('Aarav’s file · '+bits(state.evidence)+'/6','<div class="journal">'+(pages||'<p>Records you and your friends find will appear here. Check the amber marks on the map.</p>')+'</div><button class="btn" id="backMap">Back to map</button>');
 on('backMap',openMap);
}
function fileHint(){
 const file=state.book;
 if(!file?.rows)return 'Everyone must read the page in 404. The paper marks show who changed the roll.';
 if(file.spot!==undefined){
  const item=hidingSpots[file.spot][2],room=mapRooms[2*Math.floor(file.spot/4)].n;
  const owner=state.players[file.owner];
  const whose=owner.id===state.me?'your':owner.name+'’s';
  return 'Take '+whose+' key to the '+item+' in '+room+'. Unlock the compartment. Your own evidence goes to the map.';
 }
 if(!file.allRead)return 'Every student must read the original roll in 404.';
 if(!file.complete)return 'The other keys are still out. Share your copy, then help your friends find their locks.';
 return 'Compare the matching seals in Case file. The changed beds open the stair relay.';
}
function caseNotes(){
 const lines=[
  ['WARDEN · Departure slip','“Aarav checked out before supper. His bed was stripped.”'],
  ['KITCHEN · Tray return','“Aarav returned the last tray after lights out. I heard him answer roll call.”'],
  ['DUTY BOOK · Carbon copy','“Strike him from the roll before inspection.” The same green ink stains the Warden’s thumb.']
 ];
 return lines.map(([label,line],i)=>state.fuses&(1<<i)?'<article><small>'+label+'</small><p>'+line+'</p></article>':'').join('');
}
function paperGrid(){
 const b=state.book;
 if(!b?.rows)return '';
 const marks=s=>s?Array.from(s,c=>'<i class="'+(c==='x'?'filled':'empty')+'"></i>').join(''):'<em>Missing</em>';
 return '<div class="sealOrder">'+b.seals.join(' · ')+'</div><div class="stampRows"><small>Seal</small><small>Original</small><small>Altered</small>'+
  b.rows.map(row=>'<b>'+row.seal+'</b><div>'+marks(row.before)+'</div><div>'+marks(row.after)+'</div>').join('')+'</div>';
}
function fileView(){
 show('Aarav’s file','<div class="caseLayout"><div id="rubbings"></div><div><div id="fileTask"></div><div class="clippings">'+caseNotes()+'</div></div></div>');
 updateFile();
}
function updateFile(){
 const file=$('rubbings'),book=state.book;
 if(!file)return;
 const key=JSON.stringify(book)||'notes';
 if(file.dataset.key===key)return;
 file.dataset.key=key;
 file.innerHTML=book?.rows?paperGrid()+'<p>Read the seals in the order above. For each row, count the beds that changed from full to empty or empty to full. Skip the unused seal.</p>'+
  (book.shareable?'<button class="slim" id="shareCopy">Share my rubbing</button>':''):'<p>Someone erased my brother from the register. Each fuse uncovers another statement.</p>';
 $('fileTask').textContent=book?fileHint():taskHint();
 on('shareCopy',()=>send('shareCopy'));
}
function syncPages(){
 const task=$('mapTask');
 if(task){
  const title=objective(),hint=taskHint();
  if(task.textContent!==title)task.textContent=title;
  if($('mapHint').textContent!==hint)$('mapHint').textContent=hint;
  $('caseOpen').hidden=!state.fuses;
 }
 updateFile();
}

function uncharted(floor){
 return state.scatter && !(state.discovered & (1<<floor));
}
function openMap(){
 if(uncharted(Game.player.floor)){
  show('Unmarked floor','<p id="blankMap">The ink has washed away. Explore the corridor or reach the stairs to fill in this page.</p><button class="btn" id="journal">Read shared records</button>');
  on('journal',journal);
  return;
 }
 show('Fourth floor',`<div class="mapBox"><canvas id="mapCanvas" width="624" height="494"></canvas><div><div id="callList" aria-live="polite"></div><div class="meta red" id="mapTask"></div><p id="mapHint"></p>
 <p class="small" id="directory"></p>
 <button class="slim" id="caseOpen">Case file</button>
 <div id="register"></div></div></div>`);
 syncCalls();syncPages();on("caseOpen",fileView);listPlayers();Game.drawMap()
}
function register(){
 show('Night register',`<div class="recordPage"><div class="paper"><div class="meta">Block D &nbsp; / &nbsp; 04 AUG 2004 &nbsp; / &nbsp; WARDEN</div>
 <p>The Warden wrote “left before supper.” Under the ink, my brother’s signature still dents the paper.</p><div class="fragment" id="ownPage">AARAV</div><div class="meta">Late roll · present</div></div>
 <div class="recordActions"><p id="recordHint"></p>
 <div class="reply"><button id="noteBack">Stay silent</button>
 ${state.answered?'':'<button id="answer">Knock back</button>'}</div></div></div>`);
 $('recordHint').textContent=fileHint();on('noteBack',hide);
 on('answer',()=>{
  hide();knock(3);
  answerEdition=state.edition;
  send('answer');
 });
}
function keypad(){
 show('Gate relay',`<div class="padwrap"><section><div class="meta">Count changed beds</div><div id="entry">_ _ _ _</div><p>Follow the seal order. Ignore the unused row.</p><button class="slim" id="compare">Compare records</button></section><div class="digits">${['1','2','3','4','5','6','7','8','9','⌫','0','↵'].map(n=>`<button data-num="${n}">${n}</button>`).join('')}</div></div>`);
 on('compare',fileView);let attempt='';
 for(const btn of document.querySelectorAll('[data-num]'))btn.onclick=()=>{
  const n=btn.dataset.num;
  tone(355+Number.parseInt(n||'0')*12||280,250,.106,.148);
  if(n==='⌫')attempt=attempt.slice(0,-1);
  else if(n==='↵'){
   if(attempt.length===4){send('use',{item:8,pin:attempt});attempt=''}
  }else if(attempt.length<4)attempt+=n;
  if($('entry'))$('entry').textContent=attempt.padEnd(4,'_').split('').join(' ');
 };
}
function beat(value,delay=0){
 tone(value==='1'?820:240,value==='1'?510:112,.24,.29,delay,'triangle');
}
function syncPipes(){
 const panel=$('pipes'),pipe=state.pipe;
 if(!panel)return;
 const key=[state.freed,pipe?.id,pipe?.shared,pipe?.sameFloor,state.players.length].join('/');
 if(panel.dataset.key!==key){
  panel.dataset.key=key;
  if(state.freed)panel.textContent='Aarav remembers the way home. Finish the escape together.';
  else if(state.players.length<2)panel.textContent='';
  else if(!pipe){
   panel.innerHTML='<p>Optional · A pipe behind the record hums. Ask a friend to open another record on a different floor.</p><button class="slim" id="knockStart">Knock three times</button>';
   on('knockStart',()=>send('pipe',{action:'start'}));
  }else{
   const mine=pipe.caller===state.me;
   const rhythm=pipe.pattern?[...pipe.pattern].map(v=>v==='1'?'High':'Low').join(' · '):'Ask your friend for the rhythm';
   panel.innerHTML='<div class="meta">The pipes · <span id="seconds"></span></div><p id="rhythm">'+rhythm+'</p>';
   if(mine){
    panel.innerHTML+='<p>Stay here. A friend must echo the notes at a record on another floor.</p><div class="reply"><button id="replayKnock">Replay</button><button id="sendKnock">Share rhythm</button></div>';
    $('sendKnock').disabled=pipe.shared;
    if(pipe.shared)$('sendKnock').textContent='Shared';
    on('sendKnock',()=>send('pipe',{action:'share',pipeId:pipe.id}));
    const play=()=>[...pipe.pattern].forEach((v,i)=>beat(v,i*.42));
    on('replayKnock',play);
    if(!pipe.shared)play();
   }else if(pipe.sameFloor)$('rhythm').textContent='Find a record on a different floor.';
   else{
    panel.innerHTML+='<div id="notes">Repeat all three notes</div><div class="reply"><button id="low">Low</button><button id="high">High</button><button id="clearBeat">Clear</button></div>';
    let notes='';
    const tap=v=>{
     if(notes.length===3)return;
     beat(v);notes+=v;
     $('notes').textContent=[...notes].map(n=>n==='1'?'High':'Low').join(' · ');
     if(notes.length===3)send('pipe',{action:'reply',pipeId:pipe.id,pattern:notes});
    };
    on('low',()=>tap('0'));on('high',()=>tap('1'));
    on('clearBeat',()=>{notes='';$('notes').textContent='Repeat all three notes'});
   }
  }
 }
 if(pipe&&$('seconds'))$('seconds').textContent=Math.ceil(pipe.remaining/1000)+'s';
}
const calls=['Meet here','Danger','Need help'];
function callLabel(p){
 const m=p.signal;
 const floor=m.floor==null?'Uncharted':Campus.names[m.floor];
 return p.name+' · '+calls[m.kind]+' · '+floor;
}
function callMenu(){
 if(state.solo||state.stage>=5)return;
 show('Signal the team','<p>Mark where you stand for 12 seconds. Friends see the location once they discover this floor.</p>'+
  calls.map((name,i)=>button('call'+i,name,'signal')).join('')+'<div id="callList"></div>');
 calls.forEach((_,i)=>on('call'+i,()=>{hide();send('signal',{kind:i})}));
 syncCalls();
}
function syncCalls(old){
 if(state.solo)return;
 const list=$('callList'),active=state.players.filter(p=>p.signal);
 if(list){
  const mine=active.find(p=>p.id===state.me);
  if($('call0'))calls.forEach((_,i)=>$('call'+i).disabled=!!mine&&mine.signal.until-state.elapsed>9000);
  list.textContent=active.map(callLabel).join('  /  ');
 }
 if(old)for(const p of active){
  if(old.players.find(v=>v.id===p.id)?.signal?.until===p.signal.until)continue;
  toast(callLabel(p));
  tone([590,290,830][p.signal.kind],440,.21,.17);
 }
}
function play(){
 answerEdition=-1;
 scene('game');
 $('content').innerHTML=`<div id="look"></div><div id="bleed"></div>
 <div class="objective"><span class="meta" id="location">D Wing</span><div id="task"></div><span id="detail"></span></div>
 <div class="hud"><button hidden id="radioStatus"></button><span id="crew"></span>${state.solo?'':circle('signal','signal','Signal the team · P')}${circle('mapOpen','map','Floor map')}${circle('menu','menu','Menu')}</div>
 <span id="meter" ${saved('metrics')==='on'?'':'hidden'}></span>
 <div id="focus"></div><div id="pad"><div id="knob"></div></div>
 ${circle('run','run','Toggle sprint')}${circle('torch','torch','Toggle flashlight')}
 <button id="use" hidden>${icon('hand')}<span id="actionText"></span></button>
 <div id="pageCall" hidden role="status"><b id="calledNames"></b><span id="callRule"></span></div>
 <div id="warning" hidden>Walk with your light off</div>
 <div id="lesson" aria-live="polite"></div><div id="dawn">Six witnesses. One voice left.</div>
 <div id="caught" hidden>She found you.</div>
 <section id="cell" hidden aria-live="polite">
  <div class="meta red">Room 404　/　Inside</div>
  <h2>She turned the key.</h2>
  <p id="rescueText"></p>
  <button class="btn primary" id="knockBack">Knock on the door</button>
 </section>`;
 on('knockBack',()=>send('knock'));
 on('signal',callMenu);on('menu',menu);on('radioStatus',Radio.toggle);Radio.draw();Game.enter();
}
function pageCall(old){
 const pa=state.pa,panel=$('pageCall');
 panel.hidden=!pa;
 if(!pa)return;
 if(!old?.pa){
  tone(231,205,.2,.05,0,'sawtooth');
  [391,493,587].forEach((frequency,i)=>tone(frequency,frequency,.23,.124,.21*i,'triangle'));
 }
 if(pa.outcome&&pa.outcome!==old?.pa?.outcome){
  if(pa.outcome==='heard'){tone(640,87,.46,.26);knock(1)}
  else tone(523,262,.39,.11);
 }
 panel.classList.toggle('called',pa.mine&&!pa.outcome);
 const label='PA  /  '+pa.names;
 let rule=pa.mine?(pa.lead?'Stop now · leave your light as it is':'Stay still · don’t touch the light · '+Math.ceil(pa.left/1000)+'s'):'Only the named student must stop';
 if(pa.outcome)rule=pa.outcome==='heard'?'She heard you. Move away.':pa.outcome==='clear'?'The speaker clicks off. Move.':'The speaker goes quiet.';
 if($('calledNames').textContent!==label)$('calledNames').textContent=label;
 if($('callRule').textContent!==rule)$('callRule').textContent=rule;
}
function syncGame(old){
 const me=state.players.find(p=>p.id===state.me),before=old?.players?.find(p=>p.id===state.me);
 if(old)Game.tick(old);
 if(old&&state.knocks>old.knocks)knock(2);
 $('cell').hidden=!state.trapped;
 $('app').classList.toggle('captive',!!state.trapped);
 $('app').classList.toggle('underBed',!!state.hiding);
 if(state.trapped){
  if(!old?.trapped){hide();Radio.off();Game.reset()}
  const text=state.stage<2?'Your team must restore backup power. Knock so they know you’re still here.':'The lights came back. A friend can now lift the latch outside.';
  if($('rescueText').textContent!==text)$('rescueText').textContent=text;
  $('knockBack').disabled=state.knockWait>0;
  return;
 }
 pageCall(old);
 syncCalls(old);syncPipes();syncStudio();
 if(state.scatter && old && old.discovered!==state.discovered){
  knock(1);
  if($('blankMap')&&!uncharted(Game.player.floor))openMap();
 }
 syncPages();
 if(old&&old.fuses!==state.fuses){
  const added=state.fuses&~old.fuses;
  if(added)toast('Something changed in '+(401+Math.floor(Math.log2(added)))+'. Read the case file on your map.');
 }
 if(old && old.fuses===0 && state.fuses){
  knock(3);
  tone(320,92,.65,.09,1.34,'triangle',.7);
 }
 if(old && old.stage===1 && state.stage>=2)tone(570,64,1.2,.13,0,'triangle',-.6);
 const g=state.grid;
 const task=objective();
 let detail='Map · next clue';
 if(g.phase===3)detail=g.trip>0?'Tripped · '+Math.ceil(g.trip/1000)+'s':'Box beside 404';
 if(g.phase===4)detail=g.single?(g.latch>0?'Latch · '+Math.ceil(g.latch/1000)+'s':'404 → stairs'):g.held?'Switch held · pull now':'Hold 404 · stairs';
 if(g.phase===5)detail=state.hiding?'Don’t move':'Face a bed · tap Hide';
 if(g.phase===6)detail='Reading desk · 402';
 if(g.phase===7)detail=state.stage===3?'Map · Case file':state.stage>=4?'Stay together':'Room 404';
 if(state.bags?.length)detail='Map · diamond';
 else if(g.phase!==5&&state.players.some(p=>p.trapped))detail=state.stage>=2?'Latch outside 404':'404 · needs power';
 if($('task').textContent!==task)$('task').textContent=task;
 if($('detail').textContent!==detail)$('detail').textContent=detail;
 let count=state.players.filter(p=>!p.away).length;
 const crew=state.solo?'SOLO':`${count} / ${state.players.length}`;
 if($('crew').textContent!==crew)$('crew').innerHTML=icon(state.solo?'person':'people')+crew;
 if(me.read&&!before?.read&&state.stage===3)register();
 if(state.stage>=4&&$('entry'))hide();
 listPlayers();
}
function ending(){
 scene('end');Game.leave();
 const count=state.players.length,lost=state.phase==='lost';
 const line=lost?(state.sweepLoss?'The dorm lights caught you standing. When the starter roars, get under a bed before the footsteps stop.':state.solo?'One more line of green ink. The Warden has crossed out your name too.':'The last knock went unanswered. Every name on this floor is crossed out.'):state.answered?'Someone has written Aarav back into the register. A third knock answers from the stairwell.':'The erased name shows through the page again. '+count+' left the floor. The register counts '+(count+1)+'.';
 $('content').innerHTML=`<header>${tag('Night report')}${soundButton()}</header><section class="final"><small>D Wing　/　04 AUG　 ·　${lost?'04:04':'DAWN'}</small><h2>${lost?'Erased':state.broadcast?'Last transmission':state.freed?'Both sons home':state.answered?'One followed':'No reply'}</h2><p id="epilogue">${line}</p>
 <div class="stats"><div><b>${clock(state.elapsed)}</b><small>Time</small></div><div><b>${lost?0:count}</b><small>Escaped</small></div><div><b>${state.encounters}</b><small>Caught</small></div></div>
 ${state.host?button('again','Play again','key')+(state.solo?'':button('lobby','Back to lobby','','')):'<p>Waiting for the next game…</p>'}
 <button id="quit" class="slim">${state.host?'Return to title':'Leave room'}</button></section>`;
 bindSound();on('again',()=>chooseNight(difficulty=>send('start',{difficulty})));on('lobby',()=>send('lobby'));
 on('quit',()=>state.solo?send('close'):confirmLeave());
 if(lost){tone(137,24,2.58,.33);knock(2);return}
 tone(state.answered?107:165,state.answered?39:247,2.38,.12);
}
function update(old){
 const changed=!old||old.phase!==state.phase||old.run!==state.run;
 if(changed){
  Game.leave();
  if(state.phase==='home')home();
  else if(state.phase==='lobby')lobby();
  else if(state.phase==='playing')play();
  else ending()
 }
 if(state.phase==='lobby')lobbyStatus(old);
 if(state.phase==='playing')syncGame(changed?null:old);
 if(state.notice&&state.notice!==old?.notice)toast(state.notice);
}
window.goBack=()=>{
 if(state?.phase==='playing'&&(state.trapped||state.hiding))return true;
 if(!$('cover').hidden){hide();return true}
 if(!state||state.phase==='home')return false;
 if(state.phase==='playing')menu();else if(state.solo)send('close');else confirmLeave();
 return true;
};
window.addEventListener('keydown',e=>{if(e.key==='Escape')window.goBack()});
Game.start();Game.quality(+(saved('quality')||1));Game.speed(+(saved('sens')||1));
home();
setInterval(()=>{if(!document.hidden&&state?.phase==='playing')send()},80);

