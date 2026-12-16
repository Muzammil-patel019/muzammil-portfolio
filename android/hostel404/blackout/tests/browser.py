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
def join_pair(b):
 h=device(b,760,360); g=device(b,690,345)
 for q in (h,g):
  q.set_default_timeout(24000)
  if os.getenv("SKIP_DRAW"):
   # Exercise DOM and networking without software rasterization on small CI hosts.
   q.add_init_script("""for(const C of [WebGLRenderingContext, WebGL2RenderingContext])
    for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
     C.prototype[k]=()=>{};""")
  q.add_init_script("localStorage.setItem('quality','.72')")
 h.goto(url); click(h,'host');h.fill('#name','Player1');click(h,'submit')
 invitation=h.locator('#invite .address').inner_text()
 g.goto(invitation,wait_until='domcontentloaded',timeout=60000);g.fill('#name','Player2');click(g,'submit')
 wait(g,"state?.phase==='lobby' && state.players.length===2")
 wait(h,"state.players.length===2")
 return h,g

def exercise(b):
 h,g=join_pair(b)
 if os.getenv('CAST'):
  click(h,'pickCast')
  assert h.locator('[data-avatar="1"]').is_disabled()
  h.locator('[data-avatar="5"]').tap()
  wait(g,"state.players[0].avatar===5")
  click(g,'pickCast')
  assert g.locator('[data-avatar="5"]').is_disabled()
  g.locator('[data-avatar="7"]').tap()
  wait(h,"state.players[1].avatar===7")
  print('Two players selected unique characters')
 if os.getenv('SCATTER'):
  click(h,'start')
  for q in (h,g):
   wait(q,"state.phase==='playing' && state.scatter && !state.discovered")
   click(q,'mapOpen')
   assert q.locator('#cover').inner_text().lower().find('unmarked floor')>=0
   assert q.locator('#mapCanvas').count()==0
   q.evaluate('hide()')
  assert h.evaluate('Game.player.floor')!=g.evaluate('Game.player.floor')
  pose(h,0,0)
  wait(h,"state.discovered===(1<<Game.player.floor)")
  click(h,'mapOpen')
  assert h.locator('#directory').inner_text().count('· · ·')==6
  assert g.evaluate('state.discovered')==0
  h.evaluate("hide();send('lobby')")
  for q in (h,g):wait(q,"state.phase==='lobby'")
  print('Split starts, personal map and lobby return verified')
 click(h,'scatter');click(h,'start')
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
  who=(h,g)[(i//2)%2]
  side=1 if i%2 else -1
  use(who,5.23*side,6-6*(i//2),-side*math.pi*.5,-.22)
  last+=1<<i
  for q in (h,g):wait(q,'state.fuses==='+str(last))
  print('Recovered fuse',i)
  if i//2==1:
   # Reload the guest after the host has acknowledged the private sighting.
   wait(g,'state.witness && state.ghost')
   assert not h.evaluate('!!state.witness')
   z=g.evaluate('state.ghost[1]')
   pose(g,0,z+2 if z<0 else z-2,math.pi if z<0 else 0)
   actors='H.scene.children.filter(o=>o.tag).length'
   wait(g,actors+'===2')
   assert h.evaluate(actors)==1
   assert g.evaluate('state.players.length')==2
   wait(g,actors+'===1')
   wait(g,'!state.witness && !state.sighting')
   g.reload(wait_until='domcontentloaded',timeout=60000)
   wait(g,"state?.phase==='playing' && state.me===1 && state.players.length===2")
   wait(g,actors+'===1')
   assert g.evaluate('!state.witness && !state.sighting')
   print('Guest recovered without repeating the private sighting')
 use(g,1.32,-9.15)
 for q in (h,g):wait(q,"state.stage===2")
 print('Power restored')
 notes=[]
 for q in (h,g):
  use(q,0,-13.21)
  click(q,'answer' if q is g else 'noteBack')
  notes.append(q.evaluate('()=>state.pin'))
 assert notes[0][1]==notes[0][3]==notes[1][0]==notes[1][2]=='–'
 pin=''.join(notes[i%2][i] for i in range(4))
 assert pin.isdigit()
 print('Distinct and complete register fragments')
 use(h,-1.32,9.3,math.pi)
 h.locator('#entry').wait_for()
 assert h.evaluate('state.teamPage')=='––––'
 if os.getenv('QUICK_SHARE'):
  g.evaluate('openMap()')
  click(g,'sharePage')
  wait(h,"state.teamPage==='"+notes[1]+"' && document.querySelector('#teamPage').textContent.includes(state.teamPage)")
  pin=h.evaluate("[...state.pin].map((v,i)=>v==='–'?state.teamPage[i]:v).join('')")
  g.evaluate('hide()')
 h.evaluate('pin=>{for(let k of pin+"↵")document.querySelector("[data-num=\\""+k+"\\"]").click()}',pin)
 wait(g,'state.stage===4')
 assert h.evaluate("state.phase==='playing'")
 def travel(q,n,x,z,item=-1):
  wait(q,"!busy")
  q.evaluate("([floor,x,z,item])=>{Object.assign(Game.player,{floor,x,z});send(item<0?'state':'use',{item})}",[n,x,z,item])
  wait(q,f"!busy && state.players.find(p=>p.id===state.me).floor==={n}")
 for n in (5,6):
  travel(h,n,-1,16)
  travel(h,n,6 if n==5 else 0,5 if n==5 else -6,10+n)
 for n in (5,4,3,2,1,0):travel(h,n,1,16)
 travel(h,0,0,-32)
 assert h.evaluate("state.stage===4")
 for n,x,z in [(3,-6,5),(2,6,-5),(1,-6,-5),(0,0,-23)]:
  travel(g,n,1,16)
  travel(g,n,x,z,10+n)
 wait(h,"state.evidence===111 && state.stage===4")
 travel(g,0,0,-32)
 for q in (h,g):wait(q,"state.phase==='won'")
 assert g.locator('.final h2').text_content()=='One followed'
 assert h.locator('.final h2').text_content()=='No reply'
 print('Team escaped with distinct endings')
 expected_run=h.evaluate('state.run')+1
 click(h,'again')
 for q in (h,g):wait(q,"state.phase==='playing' && state.stage===0 && state.fuses===0 && !state.witness && !state.ghost")
 g.reload(wait_until='domcontentloaded',timeout=60000)
 # Allow the same cold WebGL startup budget as initial guest navigation.
 g.wait_for_function("()=>state?.phase==='playing'",timeout=60000,polling=120)
 assert g.evaluate("()=>state.run==="+str(expected_run)+" && state.teamPage==='––––' && state.me===1 && state.pin==='––––' && !state.witness && state.evidence===0 && Game.player.floor===4")
 if os.getenv('CAST'):
  assert g.evaluate("state.players.map(p=>p.avatar).join(',')==='5,7'")
 print('Rematch reset and guest reload OK')
if __name__=='__main__':
 with sync_playwright() as p:
  b=p.chromium.launch(**opts)
  try:exercise(b)
  finally:b.close()
  assert not errors,errors

