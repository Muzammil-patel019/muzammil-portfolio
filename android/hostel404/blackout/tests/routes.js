
()=>{
 clearTimeout(loop);
 function assert(x,msg){if(!x)throw new Error(msg)}
 const step=.125;
 function find(from,goalX,goalZ,r=.28){
  const seen=new Set(),points=[{...from}];let end=null;
  for(let j=0;j<points.length;j++){
   const q=points[j];
   if(Math.hypot(goalX-q.x,goalZ-q.z)<=r){end=q;break}
   for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const x=q.x+dx*step,z=q.z+dz*step,key=Math.round(x*8)+Math.round(z*8)*512;
    if(!seen.has(key)&&!Game.blocked(x,z)&&!Game.blocked(x-dx*step*.5,z-dz*step*.5)){
     points.push({x,z,prev:q});seen.add(key)
    }
   }
  }
  return end;
 }
 const walk=(e,id)=>{
  assert(e,`No path for ${id}`);
  const pts=[];
  while(e.prev){pts.unshift(e);e=e.prev}
  document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
  for(let p of pts){
   let dx=p.x-Game.player.x,dz=p.z-Game.player.z;
   Game.player.a=Math.atan2(-dx,-dz);
   Game.advance(Math.hypot(dx,dz)/2.54,0);
   assert(Math.hypot(Game.player.x-p.x,Game.player.z-p.z)<.01,"Collision on path to "+id);
  }
  document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
  return pts.length;
 };
 state.targets=63;
 const report=[];
 function visit(i,x,z,r){
  const len=walk(find(Game.player,x,z,r),i);
  Game.player.a=Math.atan2(Game.player.x-x,Game.player.z-z);
  Game.check();
  assert(!document.querySelector('#use').hidden,`No action available at ${i}`);
  report.push([i,len,document.getElementById("actionText").textContent]);
 }
 assert(!find(Game.player,0,-14,1.9),"404 is reachable before restoring power");
 for(let [i,m] of mapRooms.entries())visit(m.n,6.65*Math.sign(m.x),m.z,1.42);
 state.stage=1;visit("Breaker",1.53,-10.75,1.38);
 state.stage=2;visit("Office",0,-14.68,1.52);
 state.stage=3;visit("Keypad",-1.32,10.78,1.38);
 return report;
}

