'use strict';

// A sighting belongs to one observer. It never joins the roster, emits network
// updates, opens a door for another player or contributes light to the world.
const Haunting = (() => {
 let double = null;
 // Local six-second motion buffer. No recordings leave the device.
 const tracks=new Map();
 let sampleAt=0,replay=[];
 function remember(now,player){
  if(seen||now<sampleAt)return;
  sampleAt=now+.125;
  for(const peer of state.players){
   if(peer.away||peer.floor!==player.floor)continue;
   const p=peer.id===state.me?player:peer;
   const history=tracks.get(peer.id)||[];
   const last=history[history.length-1];
   const speed=last?Math.hypot(p.x-last.x,p.z-last.z)/Math.max(.01,now-last.time):0;
   history.push({time:now,x:p.x,z:p.z,pitch:p.b,lamp:p.lamp,speed:Math.min(speed,3.5)});
   while(history.length && history[0].time<now-6)history.shift();
   tracks.set(peer.id,history);
  }
 }
 let seen = false, litSince = null, appearedAt = 0, stride = 0;
 let nextKeys = 0, nextStorm = 0, storm = 0;

 function removeDouble() {
  if (double) disposePerson(double);
  double = null;
 }

 function reset() {
  removeDouble();
  tracks.clear();sampleAt=0;replay=[];
  resetRain();
  seen = false;
  litSince = null;
  stride = storm = nextKeys = 0;
  nextStorm = 5 + Math.random() * 8;
  H.shader.storm.value = H.shader.alarm.value = 0;
 }

 function appear(player, now) {
  const direction = -Math.sign(Math.cos(player.a));
  const z = player.z + direction * 7;
  if (z < -9.8 || z > 9.5 || Math.abs(player.x) > 1.5 || Math.abs(Math.cos(player.a)) < .88) return;
  // Keep the silhouette clear of a warden already in the player's path.
  const ahead = (state.ghost[1] - player.z) * direction;
  if (Math.abs(player.b) > .42 || (ahead > -1 && ahead < 9)) return;
  const friends = state.players.filter(p => !p.away && p.floor===4 && p.id !== state.me);
  if (friends.some(p => Math.abs(p.x) < 2 && Math.abs(p.z - z) < 2)) return;
  const copy = friends.length ? friends[Math.floor(Math.random() * friends.length)] : player;
  replay=tracks.get(copy.id)||[];
  double = makePerson(copy.avatar, copy.name);
  double.position.set(player.x > 0 ? -.52 : .52, 0, z);
  seen = true;
  state.onSighting?.(state.sighting);
  appearedAt = now;
  knock(1);
 }

 function sighting(dt, time, player, now) {
  if (player.floor!==4 || state.stun || state.stage >= 4 || state.danger) {
   removeDouble();
   return;
  }
  if (!seen && state.witness && state.ghost && document.getElementById('cover').hidden) {
   appear(player, now);
  }
  if (!double) return;
  const pos = double.position;
  const dx = player.x - pos.x, dz = player.z - pos.z;
  const distance = Math.hypot(dx, dz);
  const facing = (dx * Math.sin(player.a) + dz * Math.cos(player.a)) / Math.max(.01, distance);
  const visible = H.canSee(pos.x, pos.z, player.x, player.z);
  const lit = player.lamp && visible && facing > .94 && Math.abs(player.b) < .38;
  if (!lit) litSince = null;
  else if (litSince === null) litSince = now;
  if ((litSince !== null && now - litSince > 1.45) || distance < 1.45 || now - appearedAt > 6) {
   removeDouble();
   if (visible && facing > .6) {
    tone(690, 47, .72, .23, 0, 'triangle');
    tone(71, 35, 1.3, .21);
    toast('The register counts one more than the map.');
   }
   return;
  }
  // Stay on the clear central strip even when the observer ducks into a room.
  const motion=replay.find(sample=>sample.time>=now-6);
  // Borrow the footsteps and flashlight gesture while keeping the copy inside the hall.
  const pace=motion?.speed??1.26;
  const step=Math.min(Math.abs(dz),dt*Math.min(1.85,pace));
  pos.z += Math.sign(dz) * step;
  double.rotation.y = Math.atan2(-dx, -dz);
  double.walk(dt, step / Math.max(.001,dt), time, motion?.pitch??-.14, motion?.lamp??false);
  double.tag.scale.set(Math.max(.7, distance * .22), Math.max(.145, distance * .046), 1);
  stride += step;
  if (stride > .78) {
   stride -= .78;
   tone(152, 52, .26, visible ? .103 : .024, 0, 'triangle', pan(player, pos));
  }
 }

 function pan(player, pos) {
  const dx = pos.x - player.x, dz = pos.z - player.z;
  return (dx * Math.cos(player.a) - dz * Math.sin(player.a)) / Math.max(1, Math.hypot(dx, dz));
 }

 function advance(dt, time, player, warden) {
  const now = performance.now() / 1000;
  remember(now,player);
  mixRain(player);
  sighting(dt, time, player, now);
  const shader = H.shader;
  const hunting = state.pursuit === 'hunt';
  shader.alarm.value += ((hunting ? 1 : 0) - shader.alarm.value) * Math.min(1, dt * 4);
  if (player.floor===4 && state.ghost && now >= nextKeys) {
   nextKeys = now + (hunting ? .44 : state.pursuit === 'search' ? .68 : 1.12);
   const pos = warden.position;
   const distance = Math.hypot(pos.x - player.x, pos.z - player.z);
   if (distance < 12) {
    const through = H.canSee(pos.x, pos.z, player.x, player.z) ? 1 : .18;
    const gain = through * .14 / (1 + .38 * distance);
    const direction = pan(player, pos);
    // A pair of slightly detuned brass keys, followed by the heel strike.
    tone(1860, 1660, .19, gain * .55, 0, 'sine', direction);
    tone(2630, 2450, .25, gain * .33, .062, 'sine', direction);
    tone(101, 38, .29, gain * 2, .09, 'triangle', direction);
   }
  }

  nextStorm -= dt;
  if (nextStorm <= 0) {
   nextStorm = 12 + Math.random() * 21;
   storm = 1;
   const delay = .64 + Math.random() * 1.5;
   for (let i = 0; i < 5; i++) {
    tone(80 + Math.random() * 35, 28, 2.2, .12, delay + i * .18, 'triangle', i * .25 - .5);
   }
  }
  storm = Math.max(0, storm - dt * 1.35);
  shader.storm.value = storm * storm;
 }
 return {reset, advance};
})();
