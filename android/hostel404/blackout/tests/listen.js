'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../tools/solo-warden.js'),'utf8');
const Warden=vm.runInNewContext(source+'\nWarden');
for(const hard of [false,true])for(const row of [-1,0,1]){
 const student={x:-1.8,z:6*row,lamp:false,running:false};
 let w=new Warden(0,hard);
 w.x=.2;w.z=student.z+1.2;
 w.advance(950,student,0);student.x=-2.2;
 const first=w.advance(1000,student,0);
 assert.equal(first.heard,'door');assert.equal(first.listenRoom,402-row);assert.equal(first.pursuit,'listen');
 let seen=false,exiting=false,back=false;
 for(let t=1100;t<=14500;t+=100){
  const s=w.advance(t,student,0);
  if(t<2200)assert.ok(s.ghost[0]===.2&&s.ghost[1]===6*row+1.2);
  if(w.x< -1)assert.equal(w.z,6*row);
  if(s.pursuit==='check'&&w.x< -2){
   seen=true;
   assert.ok(s.inReach);
   assert.ok(!w.observe({...student,z:student.z+6},t,0).inReach);
   assert.ok(!w.observe({...student,x:-6},t,0).inReach);
  }
  if(s.pursuit==='retreat')exiting=true;
  if(exiting&&w.x> -1)back=true;
 }
 assert.ok(seen&&exiting&&back);
 w=new Warden(0,hard);w.z=student.z;student.running=true;
 const steps=w.advance(1500,student,0);assert.equal(steps.heard,'steps');assert.equal(steps.pursuit,'listen');
 for(let t=1600;t<=5500;t+=100)w.advance(t,student,0);
 assert.ok(w.x< -2);
 w.alarm(5500,6);
 for(let t=5600;t<=8000;t+=100){
  w.advance(t,student,0);if(w.x< -1)assert.equal(w.z,6*row);
 }
 assert.ok(w.x> -1);
 w=new Warden(0,hard);student.x=-5;student.running=false;
 assert.equal(w.advance(7500,student,0).pursuit,'listen');
 assert.equal(w.advance(9600,student,0).pursuit,'patrol');
}
console.log('PASS 6 browser patrol fixtures: dorm checks, listening, running, darkness, wall boundaries and alarm recovery.');
