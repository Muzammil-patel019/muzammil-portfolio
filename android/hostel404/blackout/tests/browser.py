"""Two-client end-to-end test. Run against a fresh Desktop preview server."""
import os,math
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
url=os.environ['HOST_URL']
assert urlsplit(url).hostname=='127.0.0.1'
opts={'args':['--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']}
if os.getenv('CHROMIUM'):
 opts['executable_path']=os.environ['CHROMIUM']
errors=[]
def device(b,w,h):
 q=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
 q.on('pageerror',lambda e: errors.append(e.message))
 return q
def wait(q,s):
 q.wait_for_function('()=>'+s,timeout=22000,polling=120)
def click(q,k):
 q.locator('#'+k).wait_for(state='attached')
 q.evaluate('(k)=>document.getElementById(k).click()',k)
def pose(q,x,z,a=0,b=-.15):
 q.evaluate('([x,z,a,b])=>{Object.assign(Game.player,{x,z,a,b,lamp:false});send()}',[x,z,a,b])
def use(q,*args):
 pose(q,*args)
 expected=["Take fuse","Restore power","Read register","Read register" if args[1]<0 else "Enter code"][q.evaluate('()=>state.stage')]
 wait(q,'!document.getElementById("use").hidden && document.getElementById("actionText").textContent=="'+expected+'"')
 print('Using',expected)
 click(q,'use')
def exercise(b):
 h=device(b,760,360); g=device(b,690,345)
 for q in (h,g):
  q.set_default_timeout(24000)
  q.add_init_script("localStorage.setItem('quality','.72')")
 h.goto(url); click(h,'host');h.fill('#name','Player1');click(h,'submit')
 invitation=h.locator('#invite .address').inner_text()
 g.goto(invitation);g.fill('#name','Player2');click(g,'submit')
 wait(g,"state?.phase==='lobby' && state.players.length===2")
 wait(h,"state.players.length===2");click(h,'start')
 for q in (h,g):wait(q,"state.phase==='playing' && state.players.length===2")
 print('Joined')
 click(g,'menu')
 click(g,'metrics')
 click(g,'resume')
 wait(g,"/FPS .*×.*[0-9]+ ms RTT/.test(document.getElementById('meter').textContent)")
 click(g,'menu')
 click(g,'metrics')
 click(g,'resume')
 assert g.locator('#meter').is_hidden()
 print('Guest frame rate, render size and request timing verified')
 session=g.context.new_cdp_session(g)
 def touch(kind,points):
  session.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]})
 pad=g.locator('#pad').bounding_box()
 x,y=pad['x']+pad['width']/2,pad['y']+pad['height']/2
 click(g,'run')
 touch('Start',[(x,y)])
 touch('Move',[(x,y-48)])
 wait(g,"Game.player.z < 5.99 && Game.sync().running===1")
 touch('End',[])
 wait(g,'Game.sync().running===0')
 click(g,'run')
 wait(h,"state.players[1].z < 6")
 touch('Start',[(480,135)])
 touch('Move',[(510,138)])
 touch('End',[])
 wait(h,"Math.abs(state.players[1].a)>.05")
 click(g,'torch');wait(h,"!state.players[1].lamp")
 print('Touch sprint and stop, movement, look and flashlight verified')
 mask=h.evaluate('()=>state.targets')
 last=0
 for i in range(6):
  if not (1<<i)&mask:continue
  who=(g,h)[(i//2)%2]
  side=1 if i%2 else -1
  use(who,5.23*side,6-6*(i//2),-side*math.pi*.5,-.22)
  last+=1<<i
  for q in (h,g):wait(q,'state.fuses==='+str(last))
  print('Recovered fuse',i)
  if i//2==1:
   # Player 1 collected the second fuse. Look down the empty half of the hall.
   wait(h,'state.witness && state.ghost')
   assert not g.evaluate('!!state.witness')
   z=h.evaluate('state.ghost[1]')
   pose(h,0,z+2 if z<0 else z-2,math.pi if z<0 else 0)
   actors='H.scene.children.filter(o=>o.tag).length'
   wait(h,actors+'===2')
   assert g.evaluate(actors)==1
   assert h.evaluate('state.players.length')==2
   wait(h,actors+'===1')
   print('Only the witness saw a duplicate. Roster stayed at two.')
 use(g,1.32,-9.15)
 for q in (h,g):wait(q,"state.stage===2")
 print('Power restored')
 notes=[]
 for q in (h,g):
  use(q,0,-13.21)
  click(q,'noteBack')
  notes.append(q.evaluate('()=>state.pin'))
 assert notes[0][1]==notes[0][3]==notes[1][0]==notes[1][2]=='–'
 pin=''.join(notes[i%2][i] for i in range(4))
 assert pin.isdigit()
 print('Distinct and complete register fragments')
 use(h,-1.32,9.3,math.pi)
 h.locator('#entry').wait_for()
 h.evaluate('pin=>{for(let k of pin+"↵")document.querySelector("[data-num=\\""+k+"\\"]").click()}',pin)
 wait(g,'state.stage===4')
 pose(g,0,8.9)
 for q in (h,g):wait(q,"state.phase==='won'")
 print('Team escaped')
 click(h,'again')
 for q in (h,g):wait(q,"state.phase==='playing' && state.stage===0 && state.fuses===0 && !state.witness && !state.ghost")
 print('Rematch reset OK')
if __name__=='__main__':
 with sync_playwright() as p:
  b=p.chromium.launch(**opts)
  try:exercise(b)
  finally:b.close()
  assert not errors,errors

