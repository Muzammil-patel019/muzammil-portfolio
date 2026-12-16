"""Walk the public solo game and verify the optional ending. Requires Playwright."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[4] / "web/public"
with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=root)) as server, sync_playwright() as pl:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pl.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                 args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = browser.new_page(viewport={"width": 720, "height": 360}, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(e.message))

    def instrument(route):
        response = route.fetch()
        code = response.text().replace("return {start,enter", "return {check:interaction,advance,start,enter")
        route.fulfill(response=response, body=code)

    page.route("**/game.js", instrument)
    page.goto(f"http://127.0.0.1:{server.server_port}/game/dev/blackout/0.12.2/index.html")
    page.wait_for_function("state?.phase==='playing'")
    page.evaluate("""()=>{
      const key=code=>document.dispatchEvent(new KeyboardEvent('keydown',{code}));
      key('KeyL');if(Game.player.lamp)throw Error('light');
      key('KeyR');key('KeyW');Game.advance(.1,0);
      if(!Game.player.running)throw Error('sprint');
      Game.reset();key('KeyM');if(!document.getElementById('mapCanvas'))throw Error('map');
      key('KeyM');key('KeyH');
    }""")
    assert page.evaluate(Path(__file__).with_name("campus.js").read_text(), True) == [3, 2, 1, 0, 5, 6]
    # The original room routes are tested by walk.py. Exercise their story triggers here.
    page.evaluate("""()=>{
      const use=(item,x,z)=>{
        Object.assign(Game.player,{x,z,a:0,b:0,lamp:false});
        send('use',{item});
      };
      for(let i=0;i<6;i++)if(state.targets&(1<<i))use(i,i%2?6.65:-6.65,6-6*Math.floor(i/2));
      use(6,1.53,-10);
      use(7,0,-13.2);
      document.getElementById('noteBack').click();
      Object.assign(Game.player,{x:-1.32,z:10});
      send('use',{item:8,pin:state.pin});
    }""")
    assert page.evaluate("state.phase==='playing' && state.stage===4")
    # Walk back down from the keypad, around the watch office desk and out the far door.
    page.evaluate("""()=>{
      const p=Game.player;
      function walk(x,z){
        const dx=x-p.x,dz=z-p.z;
        p.a=Math.atan2(-dx,-dz);
        document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        Game.advance(Math.hypot(dx,dz)/2.54,0);
        document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
        if(Math.hypot(p.x-x,p.z-z)>.01)throw Error('blocked at '+p.x+','+p.z);
      }
      for(let i=4;i>0;i--){
        walk(-1,9);walk(-1,16);walk(1,16);walk(1,9);
      }
      walk(0,9);walk(0,-21.4);walk(1.4,-21.4);
      walk(1.4,-24.5);walk(0,-24.5);walk(0,-32);send();
    }""")
    assert page.evaluate("state.stage===5")
    assert page.locator(".final h2").inner_text() == "No reply"
    page.locator('#again').click()
    page.wait_for_function("state.run===2 && state.stage===0 && state.fuses===0 && state.evidence===0")
    page.evaluate('''()=>{
      for(const floor of [0,1,2,3,5,6]){
        const [x,z]=Campus.clues[floor];
        Object.assign(Game.player,{floor,x,z});send('use',{item:10+floor});
      }
      Object.assign(Game.player,{floor:4});
      for(let i=0;i<6;i++)if(state.targets&(1<<i)){
        Object.assign(Game.player,{x:i%2?6.65:-6.65,z:6-6*Math.floor(i/2)});
        send('use',{item:i});
      }
      Object.assign(Game.player,{x:1.53,z:-10});send('use',{item:6});
      Object.assign(Game.player,{x:0,z:-13.2});send('use',{item:7});hide();
      Object.assign(Game.player,{x:-1.32,z:10});send('use',{item:8,pin:state.pin});
      Object.assign(Game.player,{floor:0,x:12,z:-24});send();
      studioPanel();
    }''')
    frequency = page.evaluate('state.band*10+state.decimal')
    page.locator('#dial').fill(str(frequency))
    page.locator('#transmit').click()
    page.wait_for_function("state.phase==='won' && state.broadcast")
    assert page.locator('.final h2').inner_text() == 'Last transmission'
    assert not errors, errors
    print("PASS walking all levels, maps, six records, watch office, gate, replay and radio ending")
    browser.close()
    server.shutdown()
