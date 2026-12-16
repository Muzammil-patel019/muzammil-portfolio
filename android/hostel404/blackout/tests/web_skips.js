'use strict';
// Exercise the actual browser adapter logic against out-of-order requests, not a replacement game.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const src=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const floor=src('app/src/main/assets/world.js').split('function buildHostel')[0];
const patrol=src('../../../web/public/game/dev/blackout/0.15.0/warden.js');
const adapter=src('tools/solo-adapter.js');
const game=vm.createContext({});
vm.runInContext([floor,patrol,adapter,
 'function bits(n){return n.toString(2).split("1").length-1}',
 'globalThis.api={recordCase,bookView,hidingSpots,startCircuit,circuitView,useItem,paView}'].join('\n'),game);
const {recordCase,bookView,hidingSpots,startCircuit,circuitView,useItem,paView}=game.api;
const layouts=new Set(),orders=new Set();
for(let k=0;k<512;k++){
 const r=startCircuit(0,!!(k%2));
 const places=r.places,ratings=r.order;r.file=recordCase(r.code);
 assert.equal(new Set(places).size,5);
 assert.equal(new Set(places.slice(1,4).map(p=>Math.floor(p/4))).size,3);
 layouts.add(places.join(','));
 orders.add(ratings.join(','));
 let t=1000;
 const act=(item,[x,z],extra={})=>useItem(r,{x,z,floor:4},{item,rev:r.rev,...extra},t);
 const search=i=>act(20+places[i],hidingSpots[places[i]]);
 const switchBox=[1.3,-9.5],motor=[.4,8.2],office=[0,-13.2],backup=[-3.3,0],pad=[-1,9.5];
 // These are synthetic coordinates: even the correct PIN or a visit to the final room must not skip power.
 const checkEarly=()=>{
  assert.equal(act(8,pad,{pin:r.code}),'');
  assert.equal(act(7,office),'');
  assert.equal(act(35,backup),'');
 };
 assert.equal(circuitView(r,t).note,undefined);
 checkEarly();
 for(const index of [4,2,1,3])search(index);
 assert.equal(r.phase,0);assert.equal(r.found,0);
 assert.equal(act(20+places[0],[0,0]),'');
 search(0);assert.equal(r.phase,1);
 for(const index of [2,1,3]){search(4);assert.equal(r.phase,1);search(index)}
 assert.equal(r.phase,2);
 assert.equal(act(32,switchBox,{amps:ratings[0]}),'');
 search(4);assert.equal(r.phase,3);
 checkEarly();
 assert.equal(act(32,switchBox,{amps:ratings[0],rev:-1}),'');
 assert.equal(act(33,switchBox),'');
 act(32,switchBox,{amps:ratings[1]});
 assert.equal(r.trips,1);assert.equal(r.noise,1);assert.equal(r.placed,0);
 assert.equal(r.warden.mode,'search');
 assert.equal(act(32,switchBox,{amps:ratings[0]}),'');
 t=r.trip+1;
 for(const amps of ratings)assert.ok(act(32,switchBox,{amps}));
 assert.equal(r.phase,4);
 assert.ok(act(33,switchBox));
 t=r.latch+1;act(34,motor);
 assert.equal(r.phase,4);
 act(33,switchBox);act(34,switchBox);
 assert.equal(r.phase,4);
 act(34,motor);
 assert.equal(r.phase,5);assert.equal(r.noise,2);
 checkEarly();
}
assert.equal(orders.size,6);assert.ok(layouts.size>400);
console.log('PASS 512 browser circuits:',layouts.size,'random layouts, all slot mappings; invalid order, stale input, tripped breaker and expired latch blocked.');

for(let k=0;k<120;k++){
 const p={lamp:true,x:.1,z:-.9,running:false};
 let alarms=0;
 const r={found:1,warden:{alarm:()=>alarms++}};
 assert.equal(paView(r,p,0),undefined);
 r.found=3;
 const call=paView(r,p,1000);
 assert.ok(call.mine&&call.names.split(' / ').includes('You'));
 assert.equal(call.lead,1800);assert.equal(call.left,5000);
 p.lamp=false;p.x=.9;
 assert.equal(paView(r,p,2799).outcome,'');
 assert.equal(paView(r,p,2800).left,5000);
 if(k%3===0)p.lamp=true;else if(k%3===1)p.x+=.12;
 assert.equal(paView(r,p,7799).outcome,k%3===2?'':'heard');
 assert.equal(paView(r,p,7800).outcome,k%3===2?'clear':'heard');
 assert.equal(alarms,k%3===2?0:1);
 assert.equal(paView(r,p,9550),undefined);
}
console.log('PASS 120 browser PA trials: one fake name, lamp, movement, exact boundary and one alarm.');
