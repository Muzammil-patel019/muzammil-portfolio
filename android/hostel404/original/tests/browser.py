import sys,io,os
import zxingcpp
from PIL import Image
from pathlib import Path
from playwright.sync_api import sync_playwright
Path('check').mkdir(exist_ok=True)
assert os.environ['HOST_URL'].startswith('http://127.0.0.1:')
errors=[]
def tap(q,sel):q.locator('#'+sel).tap(timeout=5000)
def screen(q,key):q.screenshot(path='check/'+key+'.png')
def play(qs):
 h=qs[0]
 for room in range(3):
  observations=[]
  for q in qs:
   q.wait_for_function('i=>state.room===i && state.phase==="playing"',arg=room)
   for i in range(3):tap(q,'pin'+str(i))
   observations.append(q.locator('.card strong').all_text_contents())
  if len(qs)==1:observations.append([s.split('· ')[-1] for s in h.locator('.ghost').all_text_contents()])
  print('room',room,observations,flush=True)
  screen(h,'room'+str(room))
  if len(qs)>1:screen(qs[1],'guest'+str(room))
  if room==2:
   shared=set.intersection(*map(set,observations))
   assert len(shared)==1
   answers=[r.index(next(iter(shared))) for r in observations]
  else:
   answer=[i for i in range(3) if (len(set(v[i] for v in observations))==1)==(room==0)]
   assert len(answer)==1
   answers=answer*len(qs)
  if room==0:
   for q,a in zip(qs,answers):
    tap(q,'c'+str((a+1)%3));tap(q,'lock')
   for q in qs:q.wait_for_function('()=>state.misses===1 && state.wait===0')
   print('wrong answer penalty',h.evaluate('state.leftMs'),flush=True)
   assert h.evaluate('state.leftMs')<=232000
  for q,a in zip(qs,answers):
   tap(q,'c'+str(a));tap(q,'lock')
 for q in qs:
  q.locator('#hold').wait_for()
  x=q.locator('#hold').bounding_box()
  q.mouse.move(x['x']+40,x['y']+30)
  q.mouse.down()
 h.wait_for_timeout(1500);screen(h,'door');print('hold live',h.evaluate('state.held'),flush=True)
 for q in qs:
  q.wait_for_function('()=>state&&state.phase==="won"',timeout=7000);q.mouse.up()
 screen(h,'complete')
 print('Won in',len(qs),'sessions',flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
 qs=[b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True) for w,h in [(390,844),(360,690),(412,900),(360,800),(360,740),(390,844),(320,568),(393,872)]]
 for q in qs:
  q.on('pageerror',lambda e:errors.append(e.stack))
  q.on('request',lambda r:errors.append(r.url) if not r.url.startswith('http://127.0.0.1:') else None)
  q.set_default_timeout(6000)
 h=qs[0];h.goto(os.environ['HOST_URL'])
 tap(h,'host');h.fill('#name','Muzammil');tap(h,'submit')
 qr=h.locator('#invite svg')
 image=Image.open(io.BytesIO(qr.screenshot()))
 url=zxingcpp.read_barcode(image).text
 assert url==h.locator('.address').text_content()
 print('QR verified',flush=True)
 for q,name in zip(qs[1:],['Aman','Ishaan','Mo','Arjun','Vinay','Arun','Roy']):
  q.goto(url);q.fill('#name',name);tap(q,'submit');q.wait_for_function('()=>state&&state.phase==="lobby"')
 h.wait_for_function('()=>state.players.length===8')
 screen(h,'friends');tap(h,'start')
 qs[1].wait_for_function('()=>state.phase==="playing"')
 qs[1].reload()
 play(qs)
 tap(h,'lobby')
 for q in qs:q.wait_for_function('()=>state&&state.phase==="lobby"')
 tap(h,'back');tap(h,'leave');h.locator('#solo').wait_for()
 for q in qs[1:]:q.locator('#submit').wait_for()
 tap(h,'solo')
 play([h])
 tap(h,'again');h.wait_for_function('()=>state.phase==="playing"')
 tap(h,'menu');tap(h,'quit');h.locator('#host').wait_for()
 print('replay & close OK. JS errors / external calls',errors,flush=True)
 assert not errors
 b.close()
