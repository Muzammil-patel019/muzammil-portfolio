from pathlib import Path
from contextlib import contextmanager
from playwright.sync_api import sync_playwright
import os,sys,time
from urllib.parse import urlsplit
DIR=Path(__file__).resolve().parent
web='web' in sys.argv
multi='multi' in sys.argv
hards='hard' in sys.argv
render='visual' in sys.argv
capture='capture' in sys.argv
expiry='expiry' in sys.argv
assert not expiry or (multi and not capture)
normalTeam=multi and not capture
team=multi and not expiry
work=DIR.parent
assets=work/'app/src/main/assets'
screens=Path(os.getenv('CAPTURE_DIR','/tmp/hostel404-screens'))
screens.mkdir(exist_ok=True)
@contextmanager
def host():
 if web:
  from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
  from threading import Thread
  from functools import partial
  with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=work.parents[2]/'web/public')) as serv:
   Thread(target=serv.serve_forever,daemon=True).start()
   yield f'http://127.0.0.1:{serv.server_port}/game/dev/blackout/0.15.0/index.html'
  return
 url=os.environ['HOST_URL']
 assert urlsplit(url).hostname=='127.0.0.1'
 yield url
def wait(q,cond,ms=29000):
 q.wait_for_function('()=>'+cond,timeout=ms,polling=90)
def click(q,selector):
 q.locator(selector).wait_for(state='visible')
 q.locator(selector).tap(timeout=20000)
def settle(q):
 if not web:wait(q,'!busy')
def pose(q,x,z,gx,gz):
 settle(q)
 q.evaluate('''([x,z,gx,gz])=>{Object.assign(Game.player,{x,z,a:Math.atan2(x-gx,z-gz),lamp:false});Game.check();send()}''',[x,z,gx,gz])
 settle(q)
def use(q,expect):
 wait(q,"!document.getElementById('use').hidden")
 actual=q.locator('#actionText').inner_text().lower()
 assert expect in actual,(expect,actual,q.evaluate('state.grid'))
 rev=q.evaluate('state.book.rev' if expect=='unlock' else 'state.grid.rev')
 click(q,'#use')
 if expect=='hide':wait(q,'state.hiding>0')
 elif expect=='unlock':wait(q,'state.book.rev>'+str(rev))
 elif expect not in ('open fuse','read register','enter code'):wait(q,'state.grid.rev>'+str(rev))
 return actual
def decode(q):
 # Count the differences in the rendered paper, not the server's answer.
 code=q.evaluate("""()=>{
 const marks=document.querySelector('.stampRows').children, rows={};
 for(let i=3;i<marks.length;i+=3){
  const a=marks[i+1].querySelectorAll('i'),b=marks[i+2].querySelectorAll('i');
  if(a.length!==9||b.length!==9)throw Error('missing copy');
  rows[marks[i].textContent]=[...a].filter((el,j)=>el.className!==b[j].className).length;
 }
 return document.querySelector('.sealOrder').textContent.split(' · ').map(key=>rows[key]).join('');
 }""")
 assert len(code)==4 and code.isdigit()
 return code
def note(q):
 s=q.evaluate('state.grid.note').split(' ')
 answer=[0,0,0];amp=int(s[3]);answer['ABC'.index(s[1])]=amp
 vals=[j for j in (5,10,15) if j!=amp]
 answer['ABC'.index(s[5])]=vals[0]
 answer['ABC'.index(s[9][0])]=vals[1]
 return answer
def snap(q,name):
 if not render:return
 q.wait_for_timeout(460)
 q.screenshot(path=str(screens/(name+'.png')))
def attract(q):
 # Drive ordinary client updates at the Warden’s last announced position. No edits to match data.
 wait(q,"!!state.ghost")
 q.evaluate('''() => {
   const pulse=setInterval(()=>{
    if(state.phase!=='playing'||state.trapped){clearInterval(pulse);return}
    Object.assign(Game.player,{x:state.ghost[0],z:state.ghost[1],lamp:true});send()
   },65)
 }''')
 wait(q,"state.trapped||state.phase==='lost'")
def play():
 errors=[]
 with host() as url,sync_playwright() as pl:
  b=pl.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  def device():
   q=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
   q.on('pageerror',lambda e:(errors.append(e.message),print('JS ERROR',e.message)))
   q.on('console',lambda m:print(m.text[:190]) if m.type=='error' else None)
   if not render:
    q.add_init_script("for(const C of [WebGLRenderingContext,WebGL2RenderingContext])for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])C.prototype[k]=()=>{};")
   def route(r):
    original=r.fetch()
    r.fulfill(response=original,body=original.text().replace('return {start,enter','return {blocked:clip,check:interaction,target:()=>obj,advance,start,enter'))
   q.route('**/game.js',route)
   return q
  q=device()
  q.goto(url,timeout=60000)
  snap(q,'title')
  if multi:
   click(q,'#host');q.fill('#name','Jaya');click(q,'#submit')
   invite=q.locator('#invite .address').inner_text()
   g=device();g.goto(invite);g.fill('#name','Neel');click(g,'#submit')
   wait(q,"state?.players.length===2");click(q,'#start')
  else:click(q,'#solo')
  snap(q,'difficulty')
  click(q,'#hard' if hards else '#easy')
  wait(q,"state?.phase==='playing' && state.grid?.phase===0")
  if multi: wait(g,"state?.phase==='playing' && state.grid?.phase===0")
  print('Started',('two clients' if multi else 'solo'),('hard' if hards else 'easy'))
  t=time.monotonic()
  snap(q,'night')
  click(q,'#mapOpen')
  assert 'key' in q.locator('#mapHint').inner_text()
  snap(q,'clue');click(q,'#dismiss')
  locations=q.evaluate('''()=>{
   const step=.2;
   const origin={x:0,z:9.4,d:0},queue=[origin],seen=new Set();
   for(let k=0;k<queue.length;k++){
    const p=queue[k];
    for(const [dx,dz] of [[1,0],[-1,0],[0,-1],[0,1]]){
      const x=p.x+dx*step,z=p.z+dz*step,key=Math.round(x*5)+Math.round(z*5)*256;
      if(seen.has(key)||Game.blocked(x,z)||Game.blocked(x-dx*.1,z-dz*.1))continue;
      queue.push({x,z,d:p.d+step});seen.add(key);
    }
   }
   if(queue.some(p=>p.z<-11||p.z>10.69||p.x>1.78))throw Error("floor bypass");
   const out=[];
   const save={...Game.player};
   for(const [i,[tx,tz,name]] of hidingSpots.entries()){
    const p=queue.find(p=>{
     if(Math.abs(p.z-(6-6*Math.floor(i/4)))>=2.97||Math.hypot(p.x-tx,p.z-tz)>1.4)return false;
     Object.assign(Game.player,{x:p.x,z:p.z,a:Math.atan2(p.x-tx,p.z-tz)});
     Game.check();
     return Game.target()===i+20&&!document.getElementById('use').hidden&&document.getElementById('actionText').textContent.endsWith(name);
    });
    if(!p)throw Error("inaccessible "+i+" "+name);
    out.push([p.x,p.z,tx,tz,name]);
   }
   Object.assign(Game.player,save);Game.check();return out;
  }''')
  print('12 hide locations reachable. Three extra rooms, office and stairs sealed.')
  rooms=['red shirt','spinning drums','rows of books','mirrors fog','first-aid','dinner plates']
  finder=g if multi and (capture or expiry) else q
  if normalTeam and not expiry:
   click(g,'#menu')
   assert g.locator('#cover .meta.red').text_content()=='Find the brass key'
  for k in range(5):
   hint=finder.evaluate('state.grid.hint')
   r=next(i for i,title in enumerate(rooms) if title in hint)
   n=q.evaluate('([i,hint])=>hidingSpots.findIndex((v,j)=>Math.floor(j/4)===i&&hint.includes(v[2]))',[r//2,hint])
   assert n>=0
   x,z,tx,tz,title=locations[n]
   pose(finder,x,z,tx,tz)
   assert finder.evaluate('Game.target()')==n+20,(n,hint)
   if not k:snap(finder,'search')
   use(finder,title)
   print(k+1,title,finder.evaluate('[state.grid.phase,state.grid.found]'))
   if normalTeam and not expiry and k<2:
    # Leave Night watch open on the guest while the host finds the key and first fuse.
    wait(g,'state.grid.rev==='+str(q.evaluate('state.grid.rev')))
    heading: str=g.locator('#cover .meta.red').text_content()
    clue: str=g.locator('#cover .sheet > p').text_content()
    assert heading==f'Find fuses · {k}/3' and clue==q.evaluate('state.grid.hint'),(heading,clue,k)
    if k==1:click(g,'#dismiss')
   if multi and capture and k>=1:
    # Leave the case file open while the other player collects evidence.
    wait(q,'state.grid.rev==='+str(finder.evaluate('state.grid.rev')))
    if k==1:
     click(q,'#mapOpen');click(q,'#caseOpen')
    count: int=q.locator('.clippings article').count()
    hint: str=q.locator('#fileTask').inner_text()
    expected: str=q.evaluate('state.grid.hint')
    assert count==min(k,3),(count,k)
    assert hint==expected,(hint,expected)
   if finder.evaluate('!!state.pa&&!state.pa.outcome'):
    wait(q,'!!state.pa')
    assert q.locator('#pageCall').is_visible()
    names=q.evaluate("state.pa.names.split(' / ')")
    assert len(set(names))==2 and len(set(names)&set(q.evaluate('state.players.map(p=>p.name)')))==1
    if multi:
     wait(g,'!!state.pa')
     assert q.evaluate('state.pa.mine')!=g.evaluate('state.pa.mine')
     assert g.evaluate('state.pa.names')==q.evaluate('state.pa.names')
    target=g if multi and g.evaluate('state.pa.mine') else q
    snap(target,'announcement')
    if 'violate' in sys.argv:
     wait(target,"state.pa&&state.pa.lead===0")
     click(target,'#torch')
     wait(target,"state.pa?.outcome==='heard'")
     print('PA violation triggered a warning')
    else:
     wait(target,"state.pa?.outcome==='clear'")
     print('PA paired names; named player waited five seconds without changing the lamp.')
  wait(q,'state.grid.phase===3')
  if capture and not multi:
   attract(q)
   assert q.evaluate("state.phase==='lost'")
   assert q.locator('.final h2').inner_text().lower()=='erased'
   snap(q,'lost')
   click(q,'#again');click(q,'#easy')
   wait(q,"state.phase==='playing'&&state.grid.phase===0&&state.encounters===0")
   assert not errors,errors
   print('PASS solo loss and replay')
   b.close();return
  if capture:
   attract(g);wait(g,"!!state.trapped")
   assert g.locator('#cell').is_visible() and not g.locator('#mapOpen').is_visible()
   click(g,'#knockBack');wait(q,'state.knocks===1')
   g.keyboard.press('KeyM');g.keyboard.press('KeyF')
   assert g.evaluate('!Game.player.lamp && document.querySelector("#cover").hidden')
   snap(g,'trapped')
   assert 'satchel' in q.locator('#fileTask').inner_text()
   click(q,'#dismiss')
   print('Open case file tracked all three clippings, the wiring note and the dropped satchel.')
   print('In 404 · knock delivered, movement and lamp disabled')
  if expiry:
   assert g.evaluate('state.items===31')
   original=g.evaluate('[state.run,state.me]')
   g.context.set_offline(True)
   wait(q,'state.players[1].away')
   g.context.set_offline(False)
   wait(q,'!state.players[1].away')
   assert g.evaluate('state.items===31')
   print('Guest offline and restored with kit intact')
   g.context.set_offline(True)
   wait(q,'state.players.length===1',42000)
   assert q.evaluate('state.bags.length===1')
   print('One satchel after expiry; guest still offline')
  if capture or expiry:
   wait(q,'state.bags?.length===1')
   x,z=q.evaluate('[state.bags[0].x,state.bags[0].z]')
   pose(q,x,z,x,z-1)
   wait(q,"Game.target()===61");click(q,'#use')
   wait(q,'state.items===31&&!state.bags.length')
   print('Recovered kit')
  wait(q,'H.ledgerChanges.length===3&&H.ledgerChanges.every(m=>m.visible)')
  assert q.evaluate('H.doors.filter(d=>d.locked&&d.t===0).length===3')
  if 'listen' in sys.argv:
   wait(q,'!!state.ghost')
   # Force a close approach from the hall, crossing a real doorway in two steps.
   row=max(-1,min(1,round(q.evaluate('state.ghost[1]')/6)))
   room=str(402-row);z=6*row
   pose(q,0,z,-3,z);pose(q,-1.7,z,-3,z);pose(q,-2.25,z,-3,z)
   wait(q,"state.heard==='door' && state.pursuit==='listen'")
   assert room in q.locator('#warning').inner_text()
   snap(q,'listen')
   pose(q,-5.5,z,-2,z)
   wait(q,"state.pursuit==='check'&&state.ghost[0]<-2.4")
   assert room in q.locator('#warning').inner_text()
   snap(q,'check')
   wait(q,"state.pursuit==='retreat'")
   wait(q,"state.listenRoom===0")
   assert q.evaluate("state.phase==='playing'&&state.encounters===0"),q.evaluate("state.players.map(p=>[p.id,p.x,p.z,p.trapped])")
   print('Warden stopped, warning visible, through door into '+room+' and back; staying deep in room was safe.')
  answer=note(q)
  pose(q,1.27,-9.4,1.46,-10.7)
  for i,a in enumerate(answer):
   use(q,'open fuse')
   if not i:snap(q,'note')
   click(q,'[data-amps="'+str(a)+'"]')
   wait(q,'state.grid.placed==='+str(i+1))
  print('Wired using note text')
  if expiry:
   # Rejoin while the last survivor's timed latch is still live.
   use(q,'latch')
   assert q.evaluate('state.grid.single&&state.grid.held&&state.grid.latch>0')
   g.context.set_offline(False)
   wait(g,'state?.returned&&state.items===0')
   assert g.evaluate('[state.run,state.me]')==original
   wait(q,'state.players.length===2&&!state.grid.single')
   for screen in (q,g):
    assert screen.evaluate('!state.bags.length&&!state.grid.held&&state.grid.latch===0'),screen.evaluate('state.grid')
    assert screen.locator('#task').text_content()=='Arm the switch'
   print('Guest rejoined empty-handed; both players saw a disarmed team switch.')
  pull=g if normalTeam else q
  if normalTeam:
   pose(g,.41,8.2,1.56,7.92)
   keep=q.locator('#use').bounding_box()
   client=q.context.new_cdp_session(q)
   def touch(event:str,*points:dict)->None:
    client.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':list(points)})
   x,y=keep['x']+keep['width']/2,keep['y']+keep['height']/2
   owner=dict(x=x-15,y=y,id=4)
   other=dict(x=x+15,y=y,id=6)
   touch('touchStart',owner)
   wait(g,'state.grid.held===true')
   # A second finger tapping the same button must not interrupt the original hold.
   touch('touchStart',owner,other)
   touch('touchEnd',other)
   assert q.evaluate('Game.sync().hold===1'),'Second finger released the held switch'
   q.keyboard.press('KeyE')
   assert q.evaluate('Game.sync().hold===1'),'Unrelated key released the held switch'
   touch('touchCancel')
   assert q.evaluate('Game.sync().hold===0'),'Cancelled touch left the switch armed'
   wait(g,'state.grid.held===false && state.grid.phase===4',3500)
   touch('touchStart',owner)
   wait(g,'state.grid.held===true')
   print('Second finger and keyboard ignored; cancellation released the switch and a fresh hold rearmed it.')
  else:
   use(q,'latch')
   pose(q,.41,8.2,1.56,7.92)
  snap(pull,'pull');use(pull,'pull')
  if normalTeam:touch('touchEnd')
  wait(q,'state.grid.phase===5')
  print('Engine running')
  if 'missbed' in sys.argv:
   assert web and not multi
   wait(q,"state.phase==='lost'")
   assert q.evaluate('state.sweepLoss')
   assert 'footsteps' in q.locator('#epilogue').inner_text()
   assert not errors,errors
   b.close();print('PASS missed the sweep, solo loss with recovery hint');return
  if normalTeam and not render:
   click(q,'#menu')
   seconds: int=q.evaluate('Math.ceil(state.grid.bedTime/1000)')
   wait(q,'Math.ceil(state.grid.bedTime/1000)<'+str(seconds),2200)
   assert q.evaluate("document.querySelector('#cover .meta.red').textContent==='Bed check · '+Math.ceil(state.grid.bedTime/1000)+'s'")
   click(q,'#dismiss')
   print('Night watch counted down without reopening the menu.')
  if normalTeam:
   pose(q,-5.4,-7,-5.41,-8.16)
   use(q,'hide')
  pose(pull,-5.4,4.95,-5.41,3.84)
  use(pull,'hide')
  assert pull.locator('#torch').is_hidden()
  snap(pull,'under-bed')
  wait(q,'state.grid.phase===6')
  assert q.evaluate('!state.hiding')
  print('Bed check survived; controls restored after outage')
  pose(q,-3.36,.11,-4.51,.11)
  use(q,'reset')
  wait(q,'state.stage===2')
  if capture:
   pose(q,0,-9.7,0,-10.9)
   wait(q,'Game.target()===60')
   snap(q,'rescue');click(q,'#use')
   wait(g,'!state.trapped&&Game.player.hits===2')
   assert g.locator('#cell').is_hidden() and g.locator('#mapOpen').is_visible()
   print('Released outside 404 after power')
  for p in ([q,g] if multi else [q]):
   pose(p,0,-13.25,0,-14.68);use(p,'read register')
   p.locator('#noteBack').wait_for()
   if p==q:snap(p,'register')
   click(p,'#noteBack')
  for actor in ([q,g] if team else [q,q]):
   wait(actor,'state.book?.spot!==undefined')
   spot=actor.evaluate('state.book.spot')
   x,z,tx,tz,title=locations[spot]
   pose(actor,x,z,tx,tz)
   use(actor,'unlock')
  wait(q,'state.book?.complete')
  if team:
   for actor in [q,g]:
    wait(actor,'state.book.shareable')
    click(actor,'#mapOpen');click(actor,'#caseOpen')
    click(actor,'#shareCopy')
    wait(actor,'!state.book.shareable')
    click(actor,'#dismiss')
  wait(q,'state.book.rows.every(r=>r.before&&r.after)')
  click(q,'#mapOpen');click(q,'#caseOpen')
  snap(q,'evidence')
  code=decode(q)
  click(q,'#dismiss')
  pose(q,-1.15,9.1,-1.64,10.78)
  use(q,'enter code')
  for k in code+'↵':click(q,'[data-num="'+k+'"]')
  wait(q,'state.stage===4')
  for p in ([q,g] if multi else [q]):pose(p,0,10,0,11)
  wait(q,"state.phase==='won'")
  if multi:wait(g,"state.phase==='won'")
  snap(q,'win')
  assert not errors,errors
  print('PASS simulated run %.2fs, synthetic poses and taps, not human run time'%(time.monotonic()-t))
  b.close()
if __name__=='__main__':play()
