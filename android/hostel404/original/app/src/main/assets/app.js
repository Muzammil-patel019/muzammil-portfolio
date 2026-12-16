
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
 Eye:'M1 12q11-15 22 0-11 15-22 0z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 Moon:'M18 17A10 10 0 0 1 8 3a10 10 0 1 0 13 13q-1 1-3 1Z',
 Crown:'M2 6l5 5 5-8 5 8 5-5-3 11H5L2 6zM6 21h12',
 Tree:'M12 22V11m0 6-5-5m5 3 5-6M6 16Q-1 13 5 9q-1-5 4-5 3-5 6 0 5 0 4 6 5 4-1 7M8 22h8',
 Bell:'M4 18h16l-2-4V9a6 6 0 0 0-12 0v5l-2 4zM10 21q2 2 4 0M12 1v2',
 Flame:'M12 2q0 6-5 9l-1-4Q-3 21 12 22q15-2 6-15l-1 5Q17 5 12 2z M12 22q-5 0 0-8 5 8 0 8',
 Fish:'M1 12Q8 1 18 12 8 23 1 12ZM18 12l5-5v10zM6 11h.5M8 7q5 5 0 10',
 Star:'M12 2l3 7 7 .5-5.5 5 1.5 7-6-3.7-6 3.7 1.5-7L2 9.5 9 9z'
};
const marks=['Eye','Moon','Crown','Tree','Bell','Flame','Fish','Star'];
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const button=(id,text,i='',cls='primary')=>`<button type="button" class="btn ${cls}" id="${id}">${i?icon(i):''}${text}</button>`;
const circle=(id,i,label)=>`<button type="button" id="${id}" class="circle" aria-label="${label}">${icon(i)}</button>`;
const tag=t=>`<div class="tag"><i class="dot"></i>${t}</div>`;
const pad=n=>String(n).padStart(2,'0');
const clock=ms=>{let n=Math.max(0,Math.ceil(ms/1000));return `${pad(Math.floor(n/60))}:${pad(n%60)}`};
const on=(id,fn)=>{if($(id))$(id).onclick=fn};
function saved(k,v){try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){return ''}}
let sound=saved('audio')!=='off',ctx,master;
function tone(hz,end,len,gain,delay=0,type='sine'){
 if(!ctx||!sound||document.hidden)return;
 const o=ctx.createOscillator(),g=ctx.createGain(),a=ctx.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(hz,a);o.frequency.exponentialRampToValueAtTime(end,a+len);
 g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(gain,a+.014);g.gain.exponentialRampToValueAtTime(.0001,a+len);
 o.connect(g);g.connect(master);o.start(a);o.stop(a+len+.05);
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
  rain.connect(filter);filter.connect(master);rain.start();
  for(const f of [56,56.4,113.3]){
   const hum=ctx.createOscillator(),g=ctx.createGain();hum.frequency.value=f;
   hum.connect(g);g.connect(master);g.gain.value=.024;hum.start();
  }
 }
 if(ctx.state==='suspended')ctx.resume();
 }catch(e){sound=false;}
}
function knock(n=2){for(let i=0;i<n;i++){tone(164,45,.29,.32,i*.42,'triangle');tone(610,80,.1,.065,i*.42)}}
function quiet(){press(false);if(ctx&&ctx.state==='running')ctx.suspend()}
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
function hide(){$('cover').hidden=true;$('cover').innerHTML=''}
function show(title,html){
 $('cover').hidden=false;
 $('cover').innerHTML=`<section class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><div class="row"><h2>${title}</h2>${circle('dismiss','close','Close')}</div>${html}</section>`;
 on('dismiss',hide);
}
$('cover').onclick=e=>{if(e.target===$('cover'))hide()};
const brand='<div class="brand"><h1>Hostel</h1><b>404</b></div>';
const nameField=`<label for="name">Your name</label><input autocomplete="off" maxlength="16" type="text" id="name" placeholder="Enter a nickname" enterkeyhint="done">`;
function help(){
 show('How to escape',[
 'One phone hosts. Friends join the same Wi-Fi or hotspot and scan the QR code with their cameras. Keep the host open.',
 'Tap the three glowing points in each room. Say which symbol you see on each object. In solo play, compare your marks with the saved Echo below them.',
 'Read the rule for each room. Pick an object and lock it in. Once everyone commits, one wrong answer costs the whole group 12 seconds.',
 'Clear all three rooms and hold the exit together for 3 seconds. At 04:04, the hostel closes.'
 ].map((s,i)=>`<div class="step"><b>0${i+1}</b>${s}</div>`).join('')+button('understood','Got it'));
 on('understood',hide);
}
const hostKey=location.hash.slice(1),code=location.pathname.split('/')[1],localKey='guest-'+code;
let token=hostKey||saved(localKey),state=null,busy=false,pending=null,loop,pressed=false,stamp=0,failures=0;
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
 $('content').innerHTML=`<header>${tag('Block D &nbsp;/&nbsp; Floor 04')}${soundButton()}</header>${brand}
 <div class="spacer"></div>
 <div class="actions"><div class="quote">One of you checked in twice.</div>
 ${button('host','Host a game','people')}${button('solo','Play solo','person','')}
 <div class="bar"><small>2–8 players &nbsp;·&nbsp; Local Wi-Fi</small><button id="help" class="slim">${icon('help')}How to play</button></div></div>`;
 bindSound();on('help',help);
 on('solo',()=>send('solo',{name:saved('lastName')||'You'}));
 on('host',()=>{
  show('Open the hostel',`<p>Use the same Wi-Fi or turn on this phone’s hotspot. Friends can join in their browsers without installing anything.</p>${nameField}${button('submit','Create room','key')}`);enter('host');
 });
}
function join(){
 state=null;scene('guest');
 $('content').innerHTML=`<header>${tag('Block D &nbsp;/&nbsp; Guest')}${soundButton()}</header>${brand}
 <div class="spacer"></div><div class="joinBox"><h2>Sign the register</h2>
 ${/^\d{6}$/.test(code)?`<p>Stay connected to the host’s Wi-Fi or hotspot. Keep this page open while you play.</p>${nameField}${button('submit','Join game','key')}`:'<p>Scan the code on the host’s phone to join a room.</p>'}</div>`;
 bindSound();if($('name'))enter('join');
}
function forget(){clearTimeout(whisperTimer);pressed=false;token='';saved(localKey,'');join()}
function send(op='state',extra={}){
 clearTimeout(loop);
 const cmd={op,edition:state?state.edition:-1,...extra};
 if(busy){if(op!=='state'||!pending)pending=cmd;return}
 request(cmd);
}
async function request(cmd){
 busy=true;
 const abort=new AbortController(),tm=setTimeout(()=>abort.abort(),3200);
 let data;
 try {
  const body=new URLSearchParams({...cmd,token,pressed:pressed?'1':'0'});
  const r=await fetch('/play',{method:'POST',headers:{'X-Hostel':'404'},body,cache:'no-store',signal:abort.signal});
  data=await r.json();failures=0;$('link').hidden=true;
 } catch(e){
  failures++;
  $('link').hidden=false;
  $('link').textContent=hostKey?'Trying to reconnect to this phone…':'Lost contact. Stay on the host’s Wi-Fi and keep the host app open.';
 } finally{clearTimeout(tm);busy=false}
 if(data){
  if(data.error){if(data.expired)forget();toast(data.error)}
  else if(data.left)forget();
  else{
   if(data.token&&!hostKey){token=data.token;saved(localKey,token)}
   const old=state;state=data;stamp=performance.now();update(old);
  }
 }
 if(pending){const p=pending;pending=null;request(p);return}
 if(token&&(!state||state.phase!=='home'))loop=setTimeout(()=>send(),failures?1100:state&&state.phase==='playing'?(state.room===3?190:440):870);
 else if(failures){$('link').hidden=true;toast('Couldn’t connect. Check the host phone and try again.')}
}
function roster(players,manage){
 return players.map(p=>`<div class="player"><i class="dot ${p.away?'away':''}"></i><b>${p.name}</b><small>${p.away?'away':p.id===0?'Host':p.id===state.me?'You':p.ready?'Set':''}</small>${manage&&p.id!==0?`<button class="remove" aria-label="Remove ${p.name}" data-id="${p.id}">${icon('close')}</button>`:''}</div>`).join('');
}
function bindRemove(){
 document.querySelectorAll('.remove').forEach(el=>el.onclick=()=>{
  const id=+el.dataset.id,p=state.players.find(q=>q.id===id);
  if(!p)return;
  show('Remove player?',`<p>Remove ${p.name} from this room? ${state.phase==='playing'?'The clues will reset. With fewer than two players, the night ends.':''}</p>${button('remove','Remove player','','danger')}`);
  on('remove',()=>{hide();send('remove',{id})});
 });
}
function confirmLeave(){
 const host=state.host;
 show(host?'Close the room?':'Leave the room?',`<p>${host?'This ends the game for everyone.':'Your friends will lose your clues.'}</p>${button('leave',host?'Close room':'Leave game','','danger')}`);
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
function lobby(){
 scene('lobby');inviteKey='';
 $('content').innerHTML=`<header>${circle('back','back','Leave room')}${tag('Hostel 404')}${soundButton()}</header>
 <h2>${state.host?'Invite friends':'You’re checked in'}</h2>
 <p class="intro">${state.host?'Connect to the same Wi-Fi or hotspot, then scan this code or type the address in a browser.':'Keep this page open. Your host will start the night when everyone is here.'}</p>
 ${state.host?'<div id="invite"></div>':'<div class="quote">The register has an extra name.</div><br>'}
 <div class="row"><span class="meta">Guest register</span><small id="total"></small></div><div id="register"></div>
 <div class="under">${state.host?button('start','Start night','key'):'<p>Waiting for the host…</p>'}<button class="slim" id="help">${icon('help')}How to play</button></div>`;
 bindSound();on('start',()=>send('start'));on('back',confirmLeave);on('help',help);
}
function lobbyStatus(old){
 invite();
 $('total').textContent=`${state.players.length} / 8`;
 if(!old||old.phase!=='lobby'||JSON.stringify(old.players)!==JSON.stringify(state.players)){
  $('register').innerHTML=roster(state.players,state.host);bindRemove();
  if(state.host){
   const ready=state.players.length>=2;
   $('start').disabled=!ready;$('start').innerHTML=ready?icon('key')+'Start night':'Waiting for a friend…';
  }
 }
}


const rooms=[
 {art:'dorm',name:'Dormitory',things:['Bunk','Window','Locker'],xy:[[19,56],[51,40],[84,61]],goal:'Find the constant',rule:'Which object has the same mark for everyone?',hint:'Compare each object separately. If both windows have an eye, and the other marks differ, everyone should lock in Window.'},
 {art:'bath',name:'Washroom',things:['Left','Centre','Right'],xy:[[29,45],[53,45],[77,45]],goal:'Find the altered mirror',rule:'Which mirror shows a different mark to one person?',hint:'Read the left, centre and right marks in order. Everyone must choose the mirror where the accounts disagree.'},
 {art:'office',name:'Warden’s office',things:['Keys','Register','Lamp'],xy:[[18,43],[49,66],[81,51]],goal:'Follow the moving mark',rule:'One mark appears on every screen. Choose the object carrying it on yours.',hint:'Ignore the objects while comparing marks. Find the one symbol all of you have. You may need to lock in different objects.'},
 {art:'hall',name:'Room 404',goal:'Hold the door',rule:'Keep pressing together for 3 seconds. If anyone lets go, the door shuts.',hint:'All phones must hold at the same time. If a friend lost connection, ask them to reopen the same tab or remove them from the guest list.'}
];
let selected=-1,seen=[],viewKey='',teamKey='',whisperTimer;
function menu(){
 const r=rooms[state.room];press(false);
 show('Night register',`<div class="meta red">The clock keeps running</div><p>${r.hint}</p>
 ${state.solo?'<p>Echo is a recording from a second visitor. Use it as your partner’s view.</p>':'<div id="register"></div>'}
 ${button('resume','Resume')}${button('quit',state.solo?'End solo night':state.host?'Close room':'Leave game','','')}`);
 teamKey='';team();
 on('resume',hide);on('quit',()=>state.solo?send('close'):confirmLeave());
}
function team(){
 if(!$('register'))return;
 const k=JSON.stringify(state.players);if(teamKey===k)return;teamKey=k;
 $('register').innerHTML=roster(state.players,state.host);bindRemove();
}
function inspect(i){
 if(state.choice>=0)return;
 if(!seen[i]){
  seen[i]=true;selected=-1;
  tone(320+i*40,138,.34,.13,0,'triangle');tone(780,390,.51,.055,.02);
 }else{
  selected=i;tone(211,127,.19,.12);
 }
 viewKey='';drawCards();
}
function drawCards(){
 const r=rooms[state.room],count=seen.filter(Boolean).length,locked=state.choice>=0;
 if(locked)selected=state.choice;
 const key=[state.edition,state.choice,selected,seen.join(''),state.wait>0].join('/');
 if(key===viewKey)return;viewKey=key;
 for(let i=0;i<3;i++){
  const pin=$('pin'+i),card=$('c'+i),k=marks[state.marks[i]],echo=state.solo?marks[state.echo[i]]:'';
  pin.className='pin'+(seen[i]?'':' search')+(selected===i?' selected':'');
  pin.innerHTML=seen[i]?icon(k):'';
  card.className='card'+(selected===i?' selected':'');
  card.innerHTML=`<small>${r.things[i]}</small>`+(seen[i]?`${icon(k)}<strong>${k}</strong>`:'<div class="num">?</div><strong>Inspect</strong>')+
   (state.solo?`<div class="ghost">Echo · ${seen[i]?echo:'—'}</div>`:'');
 }
 const btn=$('lock');
 btn.disabled=!locked&&(selected<0||count<3||state.wait>0);
 btn.innerHTML=locked?'Unlock my choice':state.wait>0?'The marks are settling…':count<3?`Inspect the marks  ·  ${count}/3`:
  selected<0?'Choose an object':icon('key')+'Lock in '+r.things[selected];
 $('rule').textContent=r.rule+(state.solo?' Compare with Echo.':'');
}
function press(value){
 if(value===pressed)return;
 pressed=value;
 if($('hold'))$('hold').classList.toggle('down',pressed);
 if(!state||state.phase!=='playing'||state.room!==3)return;
 if(value)knock(1);
 send();
}
function door(){
 const h=$('hold');
 h.oncontextmenu=e=>e.preventDefault();
 h.onpointerdown=e=>{
  e.preventDefault();if(e.isPrimary){h.setPointerCapture(e.pointerId);press(true)}
 };
 h.onlostpointercapture=h.onpointerup=h.onpointercancel=()=>press(false);
 h.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();press(true)}};
 h.onkeyup=()=>press(false);
 h.onblur=()=>press(false);
}
function apparition(room){
 if(room===3||document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const shade=document.createElement('div');
 shade.id='shade';
 shade.style.left=['46%','51%','31%'][room];
 shade.style.top=['29%','28%','31%'][room];
 shade.innerHTML='<svg viewBox="0 0 100 320" aria-hidden="true"><path fill="#040706" d="M37 58 C28 41 26 15 40 9 C51 0 78 12 69 39 L64 55 C71 65 91 61 92 96 L98 180 L88 194 L81 178 L77 115 L74 165 L77 235 L69 299 L79 312 L57 312 L51 186 L43 220 L40 306 L18 307 L23 295 L18 224 L22 119 L14 184 L6 190 L2 174 L10 89 C12 68 26 65 37 58Z"/></svg>';
 $('content').prepend(shade);
 setTimeout(()=>shade.remove(),2900);
}
function play(){
 const i=state.room,r=rooms[i];
 scene('game',r.art);
 selected=-1;seen=state.choice>=0?[true,true,true]:[false,false,false];viewKey='';pressed=false;
 $('content').innerHTML=`<header>${circle('menu','menu','Night menu')}
 <div id="timer" class="counter">${icon('clock')}<span id="clock">${clock(state.leftMs)}</span></div>
 <div class="row"><button class="team" id="team" aria-label="Guest list"></button>${soundButton()}</div></header>
 <div class="location"><div class="meta">${i===3?'Final seal':`Seal 0${i+1} / 03`}</div><h2>${r.name}</h2></div>
 ${i<3?`<div id="pins">${r.xy.map(([x,y],j)=>`<button aria-label="Inspect ${r.things[j]}" class="pin" style="left:${x}%;top:${y}%" id="pin${j}"></button>`).join('')}</div>`:''}
 <section class="task"><h3>${r.goal}</h3><p id="rule">${state.solo&&i===3?'Press and hold for 3 seconds. Do not look back.':r.rule}</p>
 ${i<3?`<div id="cards">${r.things.map((_,j)=>`<button class="card" id="c${j}"></button>`).join('')}</div>${button('lock','Inspect all three marks')}`:
 `<div id="holdStatus"></div><button id="hold" class="btn">${icon('exit')}<span id="holdText">Hold to escape</span></button>`}</section>`;
 on('menu',menu);on('team',menu);bindSound();
 if(i===3)door();
 else {
  for(let j=0;j<3;j++){on('pin'+j,()=>inspect(j));on('c'+j,()=>inspect(j))}
  on('lock',()=>{if(!$('lock').disabled)send('pick',{choice:state.choice>=0?-1:selected})});
 }
 tone(130,37,1.8,.3,.1,'triangle');
 clearTimeout(whisperTimer);
 const phantom=state.players[(state.players.findIndex(p=>p.id===state.me)+1)%state.players.length].name;
 const messages=[state.solo?'There are two sets of wet footprints.':`${phantom}’s name is on both bunks.`,'The reflection blinked before you did.',`Room 404 signed out at 04:05.`, 'A fourth knock. From your side.'];
 whisperTimer=setTimeout(()=>{
  if(state&&state.phase==='playing'&&state.room===i&&$('cover').hidden){
   knock(2+state.me%3);toast(messages[i]);apparition(i);
  }
 },9000+state.me*1300);
}
function updateGame(old){
 let ready=state.players.filter(p=>p.ready).length,away=state.players.filter(p=>p.away).length;
 $('team').innerHTML=state.solo?icon('person')+'Solo':icon('people')+`${ready}/${state.players.length}`+(away?' !':'');
 team();
 if(state.room<3){
  if(old&&old.misses<state.misses){
   selected=-1;knock(3);apparition(state.room);tone(145,31,1.1,.3);
   $('cards').style.animation='shake .26s';setTimeout(()=>{if($('cards'))$('cards').style.animation=''},320);
  }
  if(old&&old.edition!==state.edition&&old.room===state.room&&old.misses===state.misses){seen=[false,false,false];selected=-1}
  drawCards();
 }else{
  $('holdStatus').textContent=`${ready} of ${state.players.length} holding`;
  $('hold').style.setProperty('--fill',state.held/3000);
  $('holdText').textContent=state.held?`Keep holding · ${((3000-state.held)/1000).toFixed(1)}s`:pressed?'Waiting for everyone…':'Hold to escape';
 }
}
setInterval(()=>{
 if(!state||state.phase!=='playing'||!$('clock'))return;
 const ms=state.leftMs-(performance.now()-stamp);
 $('clock').textContent=clock(ms);$('timer').classList.toggle('low',ms<45000);
},160);
setInterval(()=>{
 if(!state||state.phase!=='playing'||document.hidden)return;
 const danger=state.leftMs<45000||pressed;
 if(danger||Math.random()<.11){
  tone(104,50,.25,danger?.21:.12);tone(92,47,.26,danger?.15:.09,.2);
 }
},1080);
function ending(){
 const win=state.phase==='won';
 scene('end'+(win?'':' failure'));pressed=false;
 if(win){[220,330,440].forEach((freq,j)=>tone(freq,freq*.98,2,.12,j*.3))}
 else {tone(190,27,2.3,.29);knock(4)}
 $('content').innerHTML=`<header>${tag('Block D &nbsp;/&nbsp; Night report')}${soundButton()}</header>
 <div class="spacer"></div><section class="result">
 <div class="meta ${win?'':'red'}">${win?'Exit recorded':'04:04 · Doors locked'}</div>
 <h2>${win?'You escaped':'Still inside'}</h2>
 <p>${win?'You count the footsteps on the stairs. There is one pair too many.':'The warden has added your name to the register. Tomorrow someone will sleep in your bed.'}</p>
 <div class="score">${[['Seals',state.room+'/3'],['Time left',clock(state.leftMs)],['Mistakes',state.misses]].map(([k,v])=>`<div><b>${v}</b><small>${k}</small></div>`).join('')}</div>
 <div class="actions">${state.host?button('again','Play again','key')+(state.solo?'':button('lobby','Back to lobby','','')):'<p>Waiting for the host to start another night.</p>'}
 <button id="quit" class="slim">${state.host?'Return to title':'Leave room'}</button></div></section>`;
 bindSound();on('again',()=>send('start'));on('lobby',()=>send('lobby'));
 on('quit',()=>state.solo?send('close'):confirmLeave());
}
function update(old){
 const changed=!old||old.phase!==state.phase||old.run!==state.run||old.room!==state.room;
 if(changed){
  clearTimeout(whisperTimer);
  if(state.phase==='home')home();
  else if(state.phase==='lobby')lobby();
  else if(state.phase==='playing')play();
  else ending();
 }
 if(state.phase==='lobby')lobbyStatus(old);
 if(state.phase==='playing')updateGame(old);
 if(state.notice&&(!old||old.notice!==state.notice||old.edition!==state.edition))toast(state.notice);
}
window.goBack=()=>{
 if(!$('cover').hidden){hide();return true}
 if(!state||state.phase==='home')return false;
 if(state.phase==='playing')menu();else if(state.solo)send('close');else confirmLeave();
 return true;
};
window.addEventListener('keydown',e=>{if(e.key==='Escape')window.goBack()});
if(token)send();else join();

