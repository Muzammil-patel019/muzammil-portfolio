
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
function saved(k,v){k="hostel404."+k;try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){return ''}}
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
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }catch(e){sound=false;}
}
function knock(n=2){for(let i=0;i<n;i++){tone(164,45,.29,.32,i*.42,'triangle');tone(610,80,.1,.065,i*.42)}}
function quiet(){Game.reset();if(ctx&&ctx.state==='running')ctx.suspend()}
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
function show(title,html){Game.reset();
 $('cover').hidden=false;
 $('cover').innerHTML=`<section class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><div class="row"><h2>${title}</h2>${circle('dismiss','close','Close')}</div>${html}</section>`;
 on('dismiss',hide);
}
$('cover').onclick=e=>{if(e.target===$('cover'))hide()};
const brand='<div class="brand"><h1>Hostel</h1><b>404</b><div class="sub">Blackout</div></div>';
function help(){
 show('How to escape',[
 'You’re playing solo in your browser. The Android app also lets you host a group over local Wi-Fi.',
 'Left thumb moves. Drag anywhere else to look. Tap the runner to sprint and the flashlight to go dark. On a keyboard, use WASD, drag to look, Shift to run and F for light.',
 'The map marks three rooms in amber. Walk up to the yellow fuses, face them and tap Take fuse. On a keyboard press E. Restore power at the box beside 404.',
 'The first fuse wakes the warden. She follows light in the hall and hears you run, even inside rooms. Walk in the dark or shelter in a room. If caught, you keep your fuses.',
 'Read the register inside 404. Memorise all four digits. Return to the opposite end of the corridor to unlock the stairs.'
 ].map((s,i)=>`<div class="step"><b>0${i+1}</b>${s}</div>`).join('')+button('understood','Got it'));
 on('understood',hide);
}

/* Solo runs live in this tab. The Android host handles local multiplayer. */
let state=null,run=0,round;
function send(op='state',data={}){
 if(op==='close'){location.assign('/game');return}
 const now=performance.now();
 if(op==='start'){
  if(!Game.ready()){
   $('link').innerHTML='This browser needs WebGL. <a style="color:inherit" href="/game">Back to games</a>';
   $('link').hidden=false;return
  }
  run++;
  let targets=0;
  for(let row=0;row<3;row++)targets|=1<<(2*row+Math.floor(Math.random()*2));
  round={start:now,targets,code:String(1000+Math.floor(Math.random()*9000)),warden:null,
   danger:null,stun:0,shield:0,nextTry:0,hits:0,read:false,stage:0,fuses:0};
 }else if(!state||state.phase!=='playing')return;
 const r=round;
 const p=op==='start'||now<r.stun
   ?{x:-.58,z:9.34,a:0,b:-.052,lamp:op==='start'}
   :{...Game.player};
 const near=(x,z,d)=>Math.hypot(p.x-x,p.z-z)<d;
 let notice='';
 const warden = r.warden?.advance(now, p, r.shield) || {};
 if (warden.inReach) {
  r.danger ??= now;
  if(now-r.danger>=1700){
   r.danger=null;r.stun=now+1250;r.shield=now+8000;r.hits++;
   Object.assign(p,{x:0,z:9.4,a:0,b:0,lamp:false,running:false});
   notice='Back at the stairs. Your fuses are safe.';
  }
 } else r.danger=null;
 if(op==='use'&&now>=r.stun){
  const i=data.item;
  if(i>=0&&i<6&&r.stage===0&&((r.targets&~r.fuses)&1<<i)&&near(i%2?6.65:-6.65,6-6*Math.floor(i/2),2.25)){
   r.warden??=new Warden(now);r.fuses|=1<<i;
   notice='Fuse recovered. Walk in the dark to stay hidden.';
   if(r.fuses===r.targets)r.stage=1;
  }else if(i===6&&r.stage===1&&near(1.53,-10.75,2.4)){
   r.stage=2;notice='Power restored. Room 404 is open.';
  }else if(i===7&&r.stage===2&&near(0,-14.68,2.45)){
   r.read=true;r.stage=3;
  }else if(i===8&&r.stage===3&&near(-1.32,10.78,2.4)&&now>=r.nextTry){
   r.nextTry=now+700;
   if(data.pin===r.code)r.stage=4;
   else notice='Wrong code. Check the register digits.';
  }
 }
 Object.assign(p,{hits:r.hits,ready:p.z>7.32&&Math.abs(p.x)<2,id:0,read:r.read,name:'You',away:false});
 const old=state;
 state={run,solo:true,host:true,phase:r.stage===4?'won':'playing',players:[p],me:0,
   stage:r.stage,targets:r.targets,fuses:r.fuses,pin:r.read?r.code:'––––',
   encounters:r.hits,elapsed:now-r.start,notice,...warden,witness:bits(r.fuses)>=2,stun:Math.max(0,r.stun-now),danger:r.danger===null?0:Math.max(1,now-r.danger)};
 update(old);
}

function objective(){
 let n=state.players.filter(p=>p.ready).length;
 return [
  `Find the fuses   ·   ${bits(state.fuses)}/3`,
  'Restore power beside 404',
  'Read the register in 404',
  state.pin==='––––'?'Read your page in 404':'Unlock the stairs',
  `Meet at the stairs   ·   ${n}/${state.players.length}`
 ][state.stage]
}
function bits(n){return n.toString(2).split('1').length-1}
function taskHint(){
 const remaining=mapRooms.filter((m,i)=>(state.targets&~state.fuses)&(1<<i)).map(m=>m.n).join(' / ');
 return [
  'Search the tables by the windows in '+remaining+'.',
  'Find the fuse box to the right of the red door. Face it and restore power.',
  'Room 404 is open. Walk in and read the book on the desk.',
  'Read your code in 404. The keypad is at the opposite end of the corridor.',
  'Everyone needs to be in the stair landing at the same time.'
 ][state.stage]
}
function menu(){
 show('Night watch',`<div class="meta red">${objective()}</div><p>${taskHint()}</p>
 <div class="row" id="panelControls"><button id="help" class="slim">${icon('help')}Guide</button>${soundButton()}${circle('fit','full','Full screen')}</div>
 <div class="prefs"><label>Graphics<select id="quality"><option value=".72">Low</option><option value="1">Medium</option><option value="1.32">High</option><option value="1.6">Ultra</option></select></label>
 <label>Look speed<select id="sens"><option value=".64">Slow</option><option value="1">Normal</option><option value="1.56">Fast</option></select></label></div>
 <label class="metrics"><input id="metrics" type="checkbox">Show performance stats</label>
 ${state.solo?'':''}
 ${button('resume','Resume')}${button('quit','Back to games','','')}`);
 $('metrics').checked=!$('meter').hidden;
 $('metrics').onchange=e=>{
  $('meter').hidden=!e.target.checked;
  saved('metrics',e.target.checked?'on':'off');
 };
 $('quality').value=saved('quality')||'1';$('sens').value=saved('sens')||'1';
 $('quality').onchange=e=>{saved('quality',e.target.value);Game.quality(+e.target.value)};
 $('sens').onchange=e=>{saved('sens',e.target.value);Game.speed(+e.target.value)};
 bindSound();on('fit',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){toast('Use landscape mode on this device.')}});
 on('resume',hide);on('help',help);on('quit',()=>send('close'));listPlayers();
}
function listPlayers(){}
function openMap(){
 show('Floor 04',`<div class="mapBox"><canvas id="mapCanvas" width="624" height="494"></canvas><div><div class="meta red">${objective()}</div><p>${taskHint()}</p>
 <p class="small">Amber rooms hold fuses. You have a white outline. Trust the map if you see someone twice.</p>
 </div></div>`);
 listPlayers();Game.drawMap()
}
function register(){
 show('Night register',`<div class="paper"><div class="meta">Block D &nbsp; / &nbsp; 04 DEC &nbsp; / &nbsp; WARDEN</div>
 <p>The entry after your name is still wet. It’s in your handwriting.</p><div class="fragment">${state.pin}</div><div class="meta">Stair lock &nbsp; / &nbsp; digit positions 1–4</div></div>
 <p>${state.pin.includes('–')?'Say the visible digits and their positions. Ask your friends to read their own page.':'Remember these digits for the keypad at the stairs.'}</p>
 ${button('noteBack','Keep moving')}`);
 on('noteBack',hide)
}
function keypad(){
 show('Stair lock',`<div class="padwrap"><section><div class="meta">Your page &nbsp; ${state.pin}</div><div id="entry">_ _ _ _</div><p>Enter all four digits in order.</p></section><div class="digits">${['1','2','3','4','5','6','7','8','9','⌫','0','↵'].map(n=>`<button data-num="${n}">${n}</button>`).join('')}</div></div>`);
 let attempt='';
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
function play(){
 scene('game');
 $('content').innerHTML=`<div id="look"></div><div id="bleed"></div>
 <div class="objective"><span class="meta" id="location">D Wing</span><div id="task"></div><span id="detail"></span></div>
 <div class="hud"><span id="crew"></span>${circle('mapOpen','map','Floor map')}${circle('menu','menu','Menu')}</div>
 <span id="meter" ${saved('metrics')==='on'?'':'hidden'}></span>
 <div id="focus"></div><div id="pad"><div id="knob"></div></div>
 ${circle('run','run','Toggle sprint')}${circle('torch','torch','Toggle flashlight')}
 <button id="use" hidden>${icon('hand')}<span id="actionText"></span></button>
 <div id="warning" hidden>Walk with your light off</div>
 <div id="lesson"><span>Move</span><span>Drag to look</span></div>
 <div id="caught" hidden>She found you.</div>`;
 on('menu',menu);Game.enter();
}
function syncGame(old){
 const me=state.players.find(p=>p.id===state.me),before=old?.players?.find(p=>p.id===state.me);
 if(old)Game.tick(old);
 const task=objective(),detail=state.stage===0?mapRooms.filter((r,i)=>(state.targets&~state.fuses)&1<<i).map(m=>m.n).join('   /   '):state.stage===3&&me.read?state.pin.split('').join('  '):'';
 if($('task').textContent!==task)$('task').textContent=task;
 if($('detail').textContent!==detail)$('detail').textContent=detail;
 let count=state.players.filter(p=>!p.away).length;
 const crew=state.solo?'SOLO':`${count} / ${state.players.length}`;
 if($('crew').textContent!==crew)$('crew').innerHTML=icon(state.solo?'person':'people')+crew;
 if(me.read&&!before?.read&&state.stage===3)register();
 if(state.stage===4&&$('entry'))hide();
 listPlayers();
}
function ending(){
 scene('end');Game.leave();
 const count=state.players.length;
 $('content').innerHTML=`<header>${tag('Night report')}${soundButton()}</header><section class="final"><small>Stairwell &nbsp; / &nbsp; D wing</small><h2>You escaped</h2><p>You hear ${count+1} sets of footsteps on the stairs. There ${count>1?'were':'was'} only ${count>1?count+' of you':'you'}.</p>
 <div class="stats"><div><b>${clock(state.elapsed)}</b><small>Time</small></div><div><b>${count}</b><small>Escaped</small></div><div><b>${state.encounters}</b><small>Caught</small></div></div>
 ${state.host?button('again','Play again','key')+(state.solo?'':button('lobby','Back to lobby','','')):'<p>Waiting for the next game…</p>'}
 <button id="quit" class="slim">${'Back to games'}</button></section>`;
 bindSound();on('again',()=>send('start'));
 on('quit',()=>send('close'));
 [165,247,330].forEach((f,i)=>tone(f,f*.988,2.38,.12,i*.31));
}
function update(old){
 const changed=!old||old.phase!==state.phase||old.run!==state.run;
 if(changed){
  Game.leave();
  if(state.phase==='playing')play();
  else ending()
 }
 if(state.phase==='playing')syncGame(changed?null:old);
 if(state.notice&&state.notice!==old?.notice)toast(state.notice);
}
window.goBack=()=>{
 if(!$('cover').hidden){hide();return true}
 if(!state||state.phase==='home')return false;
 if(state.phase==='playing')menu();else send('close');
 return true;
};
window.addEventListener('keydown',e=>{if(e.key==='Escape')window.goBack()});
Game.start();Game.quality(+(saved('quality')||1));Game.speed(+(saved('sens')||1));
send('start');
setInterval(()=>{if(!document.hidden && state?.phase==='playing')send()},80);

