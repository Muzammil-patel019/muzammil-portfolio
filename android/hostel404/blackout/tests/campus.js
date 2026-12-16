collect=>{
 const p=Game.player,visited=[];
 function walk(x,z){
  const dx=x-p.x,dz=z-p.z;
  p.a=Math.atan2(-dx,-dz);
  document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
  Game.advance(Math.hypot(dx,dz)/2.54,0);
  document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
  if(Math.hypot(x-p.x,z-p.z)>.01)throw Error('Blocked on '+p.floor+' at '+p.x+','+p.z+' heading to '+x+','+z);
 }
 for(const goal of [0,6,4]){
  while(p.floor!==goal){
   const d=Math.sign(goal-p.floor),next=p.floor+d;
   walk(d,9.4);walk(d,16.1);walk(-d,16.1);
   if(p.floor!==next)throw Error('Bad landing');
   walk(-d,9.4);walk(0,9.4);
   if(next===4||visited.includes(next))continue;
   const [x,z,title]=Campus.clues[next];
   walk(0,x?z:z+1.4);
   if(x)walk(x-Math.sign(x)*1.4,z);
   Game.check();
   if(document.getElementById('use').hidden||document.getElementById('actionText').textContent!==title)throw Error('Missing '+title);
   if(collect){
    openMap();hide();
    document.getElementById("use").click();
    if(!document.querySelector(".memory")||!(state.evidence & (1<<next)))throw Error(title);
    document.getElementById("putAway").click();
    openMap();document.getElementById("journal").click();
    if(!document.querySelector(".journal").textContent.includes(title))throw Error("Missing journal page");
    document.getElementById("backMap").click();hide();
   }
   if(next===0&&!collect){
    walk(0,-16);walk(12,-16);walk(12,-24.35);
    Game.check();
    if(document.getElementById('actionText').textContent!=='Tune transmitter')throw Error('No Studio B console');
    document.getElementById('use').click();
    if(!document.querySelector('#transmit:disabled'))throw Error('Early broadcast');
    hide();
    walk(12,-23);walk(3.5,-23);walk(3.5,-16);walk(0,-16);
   }
   visited.push(next);
   walk(0,p.z);walk(0,9.4);
  }
 }
 return visited;
}
