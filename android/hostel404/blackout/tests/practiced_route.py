"""Known-map timing, real walk keys + physics + game clock, draw calls suppressed. Never write a player position."""
from pathlib import Path
import os,time,sys
from playwright.sync_api import sync_playwright
import circuit as test
test.web=True
drive="""async ([tx,tz,radius,room,landing])=>{
 const start=performance.now(),p=Game.player,pose=()=>[p.x,p.z],s=.2;
 const distance=([x,z],[a,b])=>Math.hypot(x-a,z-b);
 const walkable=([x,z])=>!Game.blocked(x,z);
 function line(a,b){
  const checks=Math.ceil(distance(a,b)/.04);
  for(let i=1;i<=checks;i++){
   const t=i/checks,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
   if(!walkable([x,z])||!walkable([x+.045,z])||!walkable([x-.045,z])||
       !walkable([x,z+.045])||!walkable([x,z-.045]))return false;
  }
  return true;
 }
 function plan(){
  const from=pose(),goal=[tx,tz],q=[{pt:from}],seen=new Set();
  for(let i=0;i<q.length;i++){
   const n=q[i],[x,z]=n.pt;
   const close=distance(n.pt,goal);
   if(close<radius&&(room===null||Math.abs(x)>2.35&&Math.abs(z-room)<2.75&&
       !hidingSpots.some(([a,b])=>(a!==tx||b!==tz)&&distance(n.pt,[a,b])<close+.2))){
    let pts=[];
    for(let k=n;k;k=k.prev)pts.unshift(k.pt);
    const moves=[];
    for(let j=0;j<pts.length-1;){
     let best=pts.length-1;
     while(best>j+1&&!line(pts[j],pts[best]))best--;
     moves.push(pts[best]);j=best;
    }
    return moves;
   }
   for(const [dx,dz] of [[s,0],[0,s],[-s,0],[0,-s]]){
    const a=x+dx,b=z+dz,key=Math.round(a/s)+Math.round(b/s)*256;
    if(seen.has(key))continue;
    seen.add(key);
    if(!walkable([a,b])||!walkable([a-dx*.5,b-dz*.5]))continue;
    q.push({pt:[a,b],prev:n});
   }
  }
  throw Error('No path from '+pose()+' to '+goal);
 }
 const face=([x,z])=>{
   const a=Math.atan2(p.x-x,p.z-z);
   Game.look(Math.atan2(Math.sin(p.a-a),Math.cos(p.a-a))*Math.max(320,innerHeight)/2.76,0);
 };
 const key=type=>document.body.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',key:'w',bubbles:true}));
 let steps=plan(),prev=pose(),total=0,still=0,retries=0;
 try{
  if(steps.length){face(steps[0]);key('keydown')}
  while(steps.length&&(!landing||state.stage<5)){
   await new Promise(requestAnimationFrame);
   if(state.phase==='lost')throw Error('Caught during route');
   if(state.pa?.mine&&!state.pa.outcome){
    key('keyup');
    while(state.pa&&!state.pa.outcome)await new Promise(requestAnimationFrame);
    if(state.pa?.outcome==='heard')throw Error('PA violation');
    prev=pose();still=0;key('keydown');
   }
   const d=distance(prev,pose());
   if(d>.28)throw Error("Displacement exceeds normal walk physics: "+d);
   total+=d;still=d<.001?still+1:0;prev=pose();
   if(still>10){
    if(++retries>3)throw Error('Stuck at '+pose()+' heading for '+steps[0]);
    steps=plan();still=0;
   }
   if(steps.length&&distance(steps[0],pose())<.085)steps.shift();
   if(steps.length)face(steps[0]);
   if(performance.now()-start>28000)throw Error("Too slow "+pose()+" to "+steps[0]);
  }
 }finally{key('keyup')}
 face([tx,tz]);
 if(!landing)for(let i=0;i<2;i++)await new Promise(requestAnimationFrame);
 return [Math.round(total*10)/10,Math.round((performance.now()-start)/10)/100];
}"""
def run():
 with test.host() as url,sync_playwright() as pl:
  browser=pl.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  q=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
  errors=[]
  q.on('pageerror',lambda e:errors.append(e.message))
  q.add_init_script("for(const C of [WebGLRenderingContext,WebGL2RenderingContext])for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])C.prototype[k]=()=>{};")
  def route(r):
   original=r.fetch()
   r.fulfill(response=original,body=original.text().replace('return {start,enter','return {blocked:clip,look:aim,start,enter'))
  q.route('**/game.js',route)
  q.goto(url)
  test.click(q,'#solo')
  test.click(q,'#hard' if test.hards else '#easy')
  test.wait(q,"state?.phase==='playing'")
  start=time.monotonic()
  test.click(q,'#torch')
  assert not q.evaluate('Game.player.lamp')
  distance=0
  def walk(x,z,radius,task,room=None):
   nonlocal distance
   d,t=q.evaluate(drive,[x,z,radius,room,task=='exit'])
   print(task,d,'world units',t,'s')
   distance+=d
   if task!='exit':test.use(q,task)
  rooms=['red shirt','spinning drums','rows of books','mirrors fog','first-aid','dinner plates']
  for k in range(5):
   test.click(q,'#mapOpen')
   clue=q.locator('#mapHint').inner_text()
   test.click(q,'#dismiss')
   i=next(i for i,title in enumerate(rooms) if title in clue)
   n=q.evaluate('([i,hint])=>hidingSpots.findIndex((v,j)=>Math.floor(j/4)===i&&hint.includes(v[2]))',[i//2,clue])
   assert n>=0
   x,z,title=q.evaluate('i=>hidingSpots[i]',n)
   walk(x,z,1.35,title,6-6*(i//2))
  assert q.evaluate('state.grid.phase===3')
  walk(1.46,-10.7,1.66,'open fuse')
  answer=test.note(q)
  for i,a in enumerate(answer):
   if i:test.use(q,'open fuse')
   test.click(q,'[data-amps="'+str(a)+'"]')
   test.wait(q,'state.grid.placed==='+str(i+1))
  test.use(q,'latch')
  walk(1.56,7.92,1.1,'pull')
  test.wait(q,'state.grid.phase===5')
  print('Leaving the hall before the Warden arrives')
  q.evaluate(drive,[0,9.75,.25,None,False])
  test.wait(q,'state.grid.phase===6')
  walk(-4.51,.11,1.31,'reset')
  walk(0,-14.68,1.99,'read register')
  test.click(q,'#noteBack')
  for _ in range(2):
   n=q.evaluate('state.book.spot')
   x,z,title=q.evaluate('i=>hidingSpots[i]',n)
   walk(x,z,1.35,'unlock',6-6*(n//4))
  test.click(q,'#mapOpen');test.click(q,'#caseOpen')
  code=test.decode(q)
  test.click(q,'#dismiss')
  walk(-1.64,10.78,2.02,'enter code')
  for k in code+'↵':test.click(q,'[data-num="'+k+'"]')
  test.wait(q,'state.stage===4')
  walk(0,10.15,.2,'exit')
  test.wait(q,"state.phase==='won'")
  assert not errors,errors
  print('PASS', 'hard' if test.hards else 'easy',round(time.monotonic()-start,2),'seconds',round(distance,1),'world units',q.evaluate('state.encounters'),'captures. Scripted, practiced; no first-play claim.')
  browser.close()
if __name__=='__main__':run()
