'use strict';

// Same door, listening and patrol policy as the fourth-floor Android host.
class Warden {
 constructor(now,hard=false){
  this.hard=hard;this.lastStep=now+1000;this.mode='patrol';
  this.x=0;this.z=-8.5;this.goalX=0;this.goalZ=6.9;this.southbound=true;
  this.marked=false;this.visit=this.listenRoom=this.cue=this.readyForNoise=0;
  this.pauseUntil=this.alarmUntil=this.searchUntil=0;
  this.nextPause=now+7500;this.heard='';
 }
 alarm(now,destination){
  if(this.visit){
   if(this.x< -1.15)this.visit=5;
   else this.visit=this.listenRoom=0;
  }
  this.heard='';this.pauseUntil=0;this.alarmGoal=destination;
  this.goalX=.6;this.goalZ=destination;this.marked=false;
  this.mode='search';this.lastStep=now;this.alarmUntil=now+6000;this.searchUntil=now+10000;
 }
 investigate(row,now,sound){
  if(this.visit||now<this.alarmUntil||now<this.readyForNoise)return;
  this.visit=1;this.doorZ=row*6;this.listenRoom=402-row;
  this.pauseUntil=now+(this.hard?1250:1900);
  this.heard=sound;this.marked=true;this.cue++;this.mode='listen';this.lastStep=now;
 }
 toward(x,z,speed,dt){
  const d=Math.hypot(x-this.x,z-this.z);
  if(d<=speed*dt+.001){this.x=x;this.z=z;return true}
  this.x+=(x-this.x)*speed*dt/d;this.z+=(z-this.z)*speed*dt/d;
  return false;
 }
 investigateStep(now,dt){
  if(this.visit===1){
   if(now<this.pauseUntil)return;
   this.visit=2;this.mode='approach';
  }
  if(this.visit===2){
   if(this.toward(-.82,this.doorZ,this.hard?3.3:2.7,dt))this.visit=3;
  }else if(this.visit===3){
   this.mode='check';
   if(this.toward(-3.13,this.doorZ,1.7,dt)){
    this.visit=4;this.checkUntil=now+(this.hard?3300:2400);
   }
  }else if(this.visit===4){
   if(now>=this.checkUntil){this.visit=5;this.mode='retreat'}
  }else if(this.visit===5&&this.toward(-.82,this.doorZ,2.15,dt)){
   this.visit=this.listenRoom=0;this.marked=false;this.heard='';this.readyForNoise=now+1800;
   this.nextPause=now+7000;this.mode=now<this.alarmUntil?'search':'patrol';
   this.goalX=.5;this.goalZ=now<this.alarmUntil?this.alarmGoal:6.9;
  }
 }
 observe(player,now,shield){
  const {x,z,lamp,running}=player,range=Math.hypot(x-this.x,z-this.z);
  const room=this.visit>=3&&this.visit<=4&&this.x< -1.95&&x< -1.95&&Math.abs(z-this.doorZ)<2.96;
  const corridor=Math.abs(x)<1.9&&z> -11&&z<7.32&&this.x>=-1.95;
  return {ghost:[this.x,this.z],pursuit:this.mode,marked:this.marked,
   heard:this.heard,cue:this.cue,listenRoom:this.listenRoom,
   inReach:now>=shield&&(room||corridor)&&range<=2.45&&(lamp||running||now<this.alarmUntil||(room&&range<=1.4))};
 }
 advance(now,player,shield){
  const {x,z,lamp,running}=player;
  const before=this.previous;this.previous={x,z};
  if(now<this.lastStep)return {};
  const row=Math.round(z/6);
  if(before&&(before.x< -2)!==(x< -2)&&Math.hypot(x-before.x,z-before.z)<=1.9&&Math.abs(row)<=1&&
     Math.abs(z-row*6)<=.95&&Math.hypot(this.x+2,this.z-row*6)<=(this.hard?14:10)){
   this.investigate(row,now,'door');
  }
  let seconds=Math.min(now-this.lastStep,500)/1000;
  this.lastStep=now;
  if(this.visit){
   this.investigateStep(now,seconds);
   return this.observe(player,now,shield);
  }
  if(this.mode==='listen'&&now<this.pauseUntil)seconds=0;
  const speed=this.mode==='hunt'?3.55:this.mode==='search'?2.35:1.35;
  const dx=this.goalX-this.x,dz=this.goalZ-this.z,d=Math.hypot(dx,dz);
  const stop=this.marked?1.55:0;
  if(d>stop){
   const amount=Math.min(d-stop,seconds*speed)/d;
   this.x+=dx*amount;this.z+=dz*amount;
  }
  const range=Math.hypot(x-this.x,z-this.z);
  const corridor=Math.abs(x)<1.9&&z> -11&&z<7.32;
  const room=Math.abs(x)>=1.9&&z> -9;
  const light=now>=shield&&lamp&&corridor&&range<=7;
  const steps=now>=shield&&running&&(room||corridor)&&range<=10;
  if(now<this.alarmUntil)return this.observe(player,now,shield);
  this.marked=!!(light||steps);
  if(this.marked){
   if(!light&&x< -1.9&&now>=this.readyForNoise){
    this.investigate(row,now,'steps');return this.observe(player,now,shield);
   }
   this.mode=light?'hunt':'search';
   this.goalZ=Math.max(-9.3,Math.min(6.9,corridor?z:row*6));
   this.goalX=Math.max(-.72,Math.min(.72,x));
   this.searchUntil=now+3200;
  }else if(now<this.searchUntil){
   this.mode='search';
  }else{
   if(now>=this.nextPause){
    this.pauseUntil=now+(this.hard?1100:1800);this.nextPause=now+(this.hard?6200:9100);
    this.mode='listen';this.heard='quiet';this.cue++;
   }
   if(this.mode==='listen'&&now<this.pauseUntil)return this.observe(player,now,shield);
   this.mode='patrol';this.heard='';
   if(this.z>=6.85)this.southbound=false;
   if(this.z<=-9.25)this.southbound=true;
   this.goalZ=this.southbound?6.9:-9.3;this.goalX=this.southbound?.42:-.42;
  }
  return this.observe(player,now,shield);
 }
}
