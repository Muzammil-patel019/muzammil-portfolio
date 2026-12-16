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
