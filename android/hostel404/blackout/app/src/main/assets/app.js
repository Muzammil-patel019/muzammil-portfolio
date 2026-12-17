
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
 'One phone hosts. Friends join the same Wi-Fi or hotspot and scan the QR code with their cameras. Keep the host open.',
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
const hostKey=location.hash.slice(1),code=location.pathname.split('/')[1],localKey='guest-'+code;
let token=hostKey||saved(localKey),state=null,busy=false,pending=null,loop,failures=0;
function enter(which){
 $('name').value=saved('lastName');
 function submit(){
  const name=$('name').value.trim();
  if(!name){$('name').focus();toast('Enter a nickname.');return}
  saved('lastName',name);send(which,{name,code});
 }
 on('submit',submit);$('name').onkeydown=e=>{if(e.key==='Enter')submit()};
}
function home(){
 scene('home');address=customAddress='';
 $('content').innerHTML=`<header>${tag('Hostel 404 &nbsp; / &nbsp; Floor 4 &nbsp; / &nbsp; v0.15.0')}${soundButton()}</header>
 <section class="menuLeft">${brand}
 <div class="actions">${button('host','Host a game','people')}${button('solo','Play solo','person','')}</div>
 <div class="bar"><button id="help" class="slim">${icon('help')}How to play</button><button id="film" class="slim">▶ Aarav’s tape</button></div></section>
 <div class="caption">03:57 &nbsp; / &nbsp; THE LAST ROLL CALL</div>`;
 bindSound();on('help',help);
 on('film',Terrace.play);
 on('solo',()=>chooseNight(difficulty=>send('solo',{difficulty,name:saved('lastName')||'You'})));
 on('host',()=>{
  show('Open the hostel',`<p>Use the same Wi-Fi or turn on this phone’s hotspot. Friends can join in their browsers without installing anything.</p>${nameField}${button('submit','Create room','key')}`);enter('host');
 });
}
function join(){
 state=null;scene('guest');
 $('content').innerHTML=`<header>${tag('Block D &nbsp;/&nbsp; Guest &nbsp;/&nbsp; v0.15.0')}${soundButton()}</header>${brand}
 <div class="spacer"></div><div class="joinBox"><h2>Sign the register</h2>
 ${/^\d{6}$/.test(code)?`<p>Stay connected to the host’s Wi-Fi or hotspot. Keep this page open while you play.</p>${nameField}${button('submit','Join game','key')}`:'<p>Scan the code on the host’s phone to join a room.</p>'}</div>`;
 bindSound();if($('name'))enter('join');
}
// Persist immediately so a refresh before the next poll cannot replay the apparition.
let seenSighting=saved('lastSighting');
function recordSighting(id){
 seenSighting=id;
 saved('lastSighting',id);
}
let answerEdition=-1;
function forget(){Radio.off();answerEdition=-1;Game.leave();token='';saved(localKey,'');join()}
function send(op='state',extra={}){
 if(['start','solo','host','join'].includes(op)&&!Game.ready()){toast('3D is unavailable. Check WebGL on this device.');return}
 if(['start','solo','join'].includes(op)){try{document.documentElement.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});}catch(e){}}

 clearTimeout(loop);
 const cmd={op,edition:state?state.edition:-1,...extra};
 if(op==='use')Object.assign(cmd,Game.sync());
 if(busy){if(op!=='state'||!pending)pending=cmd;return}
 request(cmd);
}
async function request(cmd){
 const sent=performance.now();
 busy=true;
 const abort=new AbortController(),tm=setTimeout(()=>abort.abort(),3200);
 let data;
 try {
  const body=new URLSearchParams({...Game.sync(),...cmd,token});
  Radio.attach(body);
  if(answerEdition>=0 && cmd.edition===answerEdition)body.set('answer','1');
  if(state?.sighting && state.sighting===seenSighting)body.set("seen",seenSighting);
  const r=await fetch('/play',{method:'POST',headers:{'X-Hostel':'404'},body,cache:'no-store',signal:abort.signal});
  data=await r.json();
  if(data.sighting){
   if(data.sighting===seenSighting)data.witness=false;
   else data.onSighting=recordSighting;
  }
  failures=0;$('link').hidden=true;
 } catch(e){
  Radio.off();failures++;
  $('link').hidden=false;
  $('link').textContent=hostKey?'Trying to reconnect to this phone…':'Lost contact. Stay on the host’s Wi-Fi. Reconnect within 30 seconds to keep your items.';
 } finally{clearTimeout(tm);busy=false}
 if(data){
  if(data.error){if(data.expired)forget();toast(data.error)}
  else if(data.left)forget();
  else{
   if(data.token&&!hostKey){token=data.token;saved(localKey,token)}
   data.roundTrip=Math.round(performance.now()-sent);
   const old=state;state=data;
   if(old?.edition!==state.edition || state.phase!=='playing'||state.stage>=5||state.trapped)Radio.off();
   Radio.receive(data.radio);delete data.radio;
   update(old);
  }
 }
 if(pending){const p=pending;pending=null;request(p);return}
 if(token&&(!state||state.phase!=='home'))loop=setTimeout(()=>send(),failures?1100:state&&state.phase==='playing'?86:820);
 else if(failures){$('link').hidden=true;toast('Couldn’t connect. Check the host phone and try again.')}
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
 show('Night watch',`<div class="meta red" id="watchTask"></div><p id="watchHint"></p>
 <div class="row" id="panelControls"><button id="help" class="slim">${icon('help')}Guide</button>${soundButton()}${circle('fit','full','Full screen')}</div>
 ${state.solo?'':'<button class="slim" id="radioMenu">Team radio</button>'}
 <button class="slim" id="training">Replay tutorial · H</button><button id="archive" class="slim">▶ Aarav’s tape · 22s · Night continues</button><div class="prefs"><label>Graphics<select id="quality"><option value=".72">Low</option><option value="1">Medium</option><option value="1.32">High</option><option value="1.6">Ultra</option></select></label>
 <label>Look speed<select id="sens"><option value=".64">Slow</option><option value="1">Normal</option><option value="1.56">Fast</option></select></label></div>
 <label class="metrics"><input id="metrics" type="checkbox">Show performance stats</label>
 ${state.solo?'':'<div id="register"></div>'}
 ${button('resume','Resume')}${button('quit',state.solo?'End solo game':state.host?'Close room':'Leave game','','')}`);
 syncPages();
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
 show('Aarav’s file','<div class="caseLayout"><div id="rubbings"></div><div><div id="fileTask"></div><div class="clippings"></div></div></div>');
 updateFile();
}
function updateFile(){
 const file=$('rubbings'),book=state.book;
 if(!file)return;
 // Teammates can advance the circuit before a register page exists.
 const task=$('fileTask'),hint=book?fileHint():taskHint();
 if(task.textContent!==hint)task.textContent=hint;
 const clippings=document.querySelector('.clippings'),mask=String(state.fuses);
 if(clippings.dataset.fuses!==mask){
  clippings.dataset.fuses=mask;
  clippings.innerHTML=caseNotes();
 }
 const key=JSON.stringify(book)||'notes';
 if(file.dataset.key===key)return;
 file.dataset.key=key;
 file.innerHTML=book?.rows?paperGrid()+'<p>Read the seals in the order above. For each row, count the beds that changed from full to empty or empty to full. Skip the unused seal.</p>'+
  (book.shareable?'<button class="slim" id="shareCopy">Share my rubbing</button>':''):'<p>Someone erased my brother from the register. Each fuse uncovers another statement.</p>';
 on('shareCopy',()=>send('shareCopy'));
}
function syncPages(){
 // Night watch does not pause the round. Keep the clue live without rebuilding its controls.
 const task=$('mapTask')||$('watchTask');
 if(task){
  const title=objective(),hint=taskHint(),detail=$('mapHint')||$('watchHint');
  if(task.textContent!==title)task.textContent=title;
  if(detail.textContent!==hint)detail.textContent=hint;
  if($('caseOpen'))$('caseOpen').hidden=!state.fuses;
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
if(token)send();else join();

