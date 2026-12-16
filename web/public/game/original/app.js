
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
function saved(k,v){k="hostel404."+k;try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){return ''}}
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

/* Echo supplies a second set of marks for the browser game. */
let state=null,pressed=false,stamp=0,run=0,round;
function deal(){
 const bag=[0,1,2,3,4,5,6,7];
 for(let j=bag.length-1;j>0;j--){
  const k=Math.floor(Math.random()*(j+1));[bag[j],bag[k]]=[bag[k],bag[j]];
 }
 const i=Math.floor(Math.random()*3);
 const own=[],echo=[];
 own[i]=bag[0];own[(i+1)%3]=bag[1];own[(i+2)%3]=bag[2];
 if(round.room===0){
  echo[i]=bag[0];echo[(i+1)%3]=bag[3];echo[(i+2)%3]=bag[4];
 }else if(round.room===1){
  echo.push(...own);echo[i]=bag[3];
 }else{
  echo[(i+1)%3]=bag[0];echo[(i+2)%3]=bag[3];echo[i]=bag[4];
 }
 Object.assign(round,{marks:own,echo,answer:i,block:0,held:null});round.edition++;
}
function send(op='state',data={}){
 if(op==='close'){location.assign('/game');return}
 const t=stamp=performance.now();
 if(op==='start'){
  run++;pressed=false;
  round={room:0,misses:0,deadline:t+244000,edition:0};deal();
 }else if(!state||state.phase!=='playing')return;
 let notice='';
 const r=round;
 if(t<r.deadline&&op==='pick'&&t>=r.block&&r.room<3){
  if(data.choice===r.answer){
   r.room++;deal();notice=['','A key turns inside the wall.','The mirror fogs from the other side.','Someone is holding the door shut.'][r.room];
  }else{
   r.misses++;r.deadline-=12000;r.block=t+1300;r.edition++;notice='Wrong seal. The hostel took 12 seconds.';
  }
 }
 if(r.room===3&&pressed)r.held??=t;else r.held=null;
 const held=r.held===null?0:Math.min(3000,t-r.held);
 const old=state;
 state={phase:t>=r.deadline?'lost':held>=3000?'won':'playing',run,solo:true,host:true,me:0,
  room:r.room,edition:r.edition,misses:r.misses,choice:-1,leftMs:Math.max(0,r.deadline-t),
  notice,held,wait:Math.max(0,r.block-t),marks:r.marks,echo:r.echo,
  players:[{name:'You',id:0,away:false,ready:pressed}]};
 update(old);
}

const rooms=[
 {art:'dorm',name:'Dormitory',things:['Bunk','Window','Locker'],xy:[[19,56],[51,40],[84,61]],goal:'Find the constant',rule:'Which object has the same mark for everyone?',hint:'Compare each object separately. If both windows have an eye, and the other marks differ, everyone should lock in Window.'},
 {art:'bath',name:'Washroom',things:['Left','Centre','Right'],xy:[[29,45],[53,45],[77,45]],goal:'Find the altered mirror',rule:'Which mirror shows a different mark to one person?',hint:'Read the left, centre and right marks in order. Everyone must choose the mirror where the accounts disagree.'},
 {art:'office',name:'Warden’s office',things:['Keys','Register','Lamp'],xy:[[18,43],[49,66],[81,51]],goal:'Follow the moving mark',rule:'One mark appears on every screen. Choose the object carrying it on yours.',hint:'Ignore the objects while comparing marks. Find the one symbol all of you have. You may need to lock in different objects.'},
 {art:'hall',name:'Room 404',goal:'Hold the door',rule:'Keep pressing together for 3 seconds. If you let go, the door shuts.',hint:'Hold the door for three seconds without letting go.'}
];
let selected=-1,seen=[],viewKey='',teamKey='',whisperTimer;
function menu(){
 const r=rooms[state.room];press(false);
 show('Night register',`<div class="meta red">The clock keeps running</div><p>${r.hint}</p>
 ${state.solo?'<p>Echo is a recording from a second visitor. Use it as your partner’s view.</p>':'<div id="register"></div>'}
 ${button('resume','Resume')}${button('quit','Back to games','','')}`);
 teamKey='';team();
 on('resume',hide);on('quit',()=>send('close'));
}
function team(){}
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
  $('holdText').textContent=state.held?`Keep holding · ${((3000-state.held)/1000).toFixed(1)}s`:pressed?'Hold steady…':'Hold to escape';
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
 <button id="quit" class="slim">${'Back to games'}</button></div></section>`;
 bindSound();on('again',()=>send('start'));
 on('quit',()=>send('close'));
}
function update(old){
 const changed=!old||old.phase!==state.phase||old.run!==state.run||old.room!==state.room;
 if(changed){
  clearTimeout(whisperTimer);
  if(state.phase==='playing')play();
  else ending();
 }
 if(state.phase==='playing')updateGame(old);
 if(state.notice&&(!old||old.notice!==state.notice||old.edition!==state.edition))toast(state.notice);
}
window.goBack=()=>{
 if(!$('cover').hidden){hide();return true}
 if(!state||state.phase==='home')return false;
 if(state.phase==='playing')menu();else send('close');
 return true;
};
window.addEventListener('keydown',e=>{if(e.key==='Escape')window.goBack()});
send('start');
setInterval(()=>{if(!document.hidden && state?.phase==='playing')send()},80);

