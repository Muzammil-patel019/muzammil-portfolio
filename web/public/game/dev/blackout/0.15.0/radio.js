'use strict';
// 8 kHz mono, unsigned PCM. Only the most recent 200 ms can leave with a poll.
const Radio=(()=>{
 const rate=8000, queue=[], ends=new Map(), playing=new Set();
 let listening=false, mic=null, source=null, processor=null, generation=0, requesting=false;
 function draw(){
  const status=mic?'Mic live':requesting?'Waiting…':listening?'Listening':'Radio off';
  if($('radioMenu'))$('radioMenu').textContent='Team radio · '+status;
  if($('radioStatus')){
   $('radioStatus').hidden=!listening;
   $('radioStatus').textContent=mic?'● Mute mic':'Radio';
   $('radioStatus').classList.toggle('live',!!mic);
  }
 }
 function mute(){
  generation++;requesting=false;
  if(mic)mic.getTracks().forEach(track=>track.stop());
  if(source)source.disconnect();
  if(processor){processor.onaudioprocess=null;processor.disconnect()}
  mic=source=processor=null;queue.length=0;draw();
 }
 function off(){
  listening=false;mute();
  for(const node of playing)node.stop();
  playing.clear();ends.clear();
 }
 function listen(){
  if(!sound){toast('Turn on game sound first.');return false}
  awaken();
  if(!ctx){toast('Audio is unavailable.');return false}
  listening=true;draw();return true;
 }
 async function enable(){
  if(!listen()||requesting||mic)return;
  const ticket=++generation;
  requesting=true;draw();hide();
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
   if(ticket!==generation||document.hidden){
    stream.getTracks().forEach(track=>track.stop());return;
   }
   mic=stream;requesting=false;
   mic.getAudioTracks()[0].onended=()=>{if(ticket===generation)mute()};
   source=ctx.createMediaStreamSource(stream);
   processor=ctx.createScriptProcessor(2048,1,1);
   let phase=0,sum=0,count=0;
   processor.onaudioprocess=event=>{
    if(ticket!==generation||document.hidden)return;
    for(const v of event.inputBuffer.getChannelData(0)){
     phase+=rate;sum+=v;count++;
     if(phase>=ctx.sampleRate){
      queue.push(Math.max(0,Math.min(255,Math.round(128+127*sum/count))));
      phase-=ctx.sampleRate;sum=count=0;
     }
    }
    if(queue.length>1600)queue.splice(0,queue.length-1600);
   };
   source.connect(processor).connect(ctx.destination);
   draw();
  }catch(e){
   if(ticket===generation){mute();toast('Mic unavailable. You can still listen and share digits.')}
  }
 }
 function menu(){
  const canTalk=window.isSecureContext && navigator.mediaDevices?.getUserMedia;
  show('Team radio','<p>Everyone listening in this room can hear a live mic. Audio passes through the host unencrypted. Use trusted Wi-Fi only. The game does not save audio.</p>'+
   (canTalk?button('talk',mic||requesting?'Mute mic':'Turn on microphone'):'<p>This browser cannot use the mic on this connection. Listen or share digits from your map.</p>')+
   button('listenOnly','Listen with mic off')+button('disconnectRadio','Radio off'));
  on('talk',()=>{if(mic||requesting){mute();hide()}else enable()});
  on('listenOnly',()=>{mute();if(listen())hide()});
  on('disconnectRadio',()=>{off();hide()});
 }
 function attach(body){
  if(!listening||document.hidden||state?.phase!=='playing'||state.solo||state.stage>=5)return;
  body.set('listen','1');
  if(mic&&queue.length){
   const bytes=String.fromCharCode(...queue.splice(0));
   body.set('voice',btoa(bytes).replaceAll('+','-').replaceAll('/','_'));
  }
 }
 function receive(data){
  if(!listening||!sound||document.hidden||ctx?.state!=='running')return;
  for(const [id,encoded] of data||[]){
   let bytes;
   try{bytes=atob(encoded.replaceAll('-','+').replaceAll('_','/'))}catch(e){continue}
   if(!bytes.length||bytes.length>1600)continue;
   const now=ctx.currentTime, start=Math.max(now+.02,ends.get(id)||0);
   if(start>now+.35)continue;
   const buffer=ctx.createBuffer(1,bytes.length,rate), samples=buffer.getChannelData(0);
   for(let i=0;i<bytes.length;i++)samples[i]=(bytes.charCodeAt(i)-128)/128;
   const node=ctx.createBufferSource();
   node.buffer=buffer;node.connect(master);playing.add(node);
   node.onended=()=>playing.delete(node);
   node.start(start);ends.set(id,start+buffer.duration);
  }
 }
 window.addEventListener('pagehide',off);
 return {menu,off,draw,attach,receive,toggle:()=>mic?mute():menu()};
})();
