'use strict';

// Solo counterpart to the Android host's Warden.java. Time is in milliseconds.
class Warden {
 constructor(pickupTime) {
  this.lastStep = pickupTime + 1000;
  this.x = 0;
  this.z = -8.5;
  this.goalX = 0;
  this.goalZ = 6.9;
  this.southbound = true;
  this.searchUntil = 0;
  this.mode = 'patrol';
  this.marked = false;
 }

 alarm(now,destination) {
  this.goalX=.6;this.goalZ=destination;this.marked=false;
  this.mode='search';this.lastStep=now;this.alarmUntil=now+6000;this.searchUntil=now+10000;
 }
 advance(now, player, shield) {
  if (now < this.lastStep) return {};
  const seconds = Math.min(now - this.lastStep, 500) / 1000;
  this.lastStep = now;
  const speed = this.mode === 'hunt' ? 3.55 : this.mode === 'search' ? 2.35 : 1.35;
  const dx = this.goalX - this.x, dz = this.goalZ - this.z;
  const distance = Math.hypot(dx, dz);
  const stop = this.marked ? 1.55 : 0;
  if (distance > stop) {
   const amount = Math.min(distance - stop, seconds * speed) / distance;
   this.x += dx * amount;
   this.z += dz * amount;
  }

  const {x, z, lamp, running} = player;
  const range = Math.hypot(x - this.x, z - this.z);
  const corridor = Math.abs(x) < 1.9 && z > -11 && z < 7.32;
  const room = Math.abs(x) >= 1.9 && z > -9;
  const light = now >= shield && lamp && corridor && range <= 7;
  const steps = now >= shield && running && (room || corridor) && range <= 10;
  if(now<this.alarmUntil)return {ghost:[this.x,this.z],pursuit:'search',marked:false,
    inReach:now>=shield&&corridor&&range<=2.45};
  this.marked = light || steps;
  if (this.marked) {
   this.mode = light ? 'hunt' : 'search';
   this.goalZ = Math.max(-9.3, Math.min(6.9, corridor ? z : Math.round(z / 6) * 6));
   this.goalX = Math.max(-.72, Math.min(.72, x));
   this.searchUntil = now + 3200;
  } else if (now < this.searchUntil) {
   this.mode = 'search';
  } else {
   this.mode = 'patrol';
   if (this.z >= 6.85) this.southbound = false;
   if (this.z <= -9.25) this.southbound = true;
   this.goalZ = this.southbound ? 6.9 : -9.3;
   this.goalX = this.southbound ? .42 : -.42;
  }
  return {
   ghost: [this.x, this.z], pursuit: this.mode, marked: this.marked,
   inReach: corridor && (light || steps) && range <= 2.45
  };
 }
}
