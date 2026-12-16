"""Fixture: measure the actual brief search notices and simultaneous controls in a local solo build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os,sys

class Local(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def run(destination):
    findings=[]
    dimensions=[(568,320),(640,360),(740,360),(844,390),(896,414),(960,432),(1024,768),(320,568),(360,640),(390,844),(432,960)]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=destination)) as server,sync_playwright() as pl:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pl.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        q=browser.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
        q.add_init_script("""for(const C of [WebGLRenderingContext,WebGL2RenderingContext])
            for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])C.prototype[k]=()=>{};""")
        q.goto('http://127.0.0.1:'+str(server.server_port)+'/index.html')
        q.tap('#solo');q.tap('#easy');q.wait_for_function("()=>state?.phase==='playing'")
        q.evaluate("()=>document.fonts.ready")
        for w,h in dimensions:
            q.set_viewport_size(dict(width=w,height=h))
            # The fixture changes labels and visibility only. Read layout before the next render resets the prompt.
            rows=q.evaluate("""()=>{
              const action=document.getElementById('use'), notice=document.getElementById('toast');
              const bounds=node=>node.getBoundingClientRect();
              const issues=[];
              for(const [prompt,msg] of [
                ['Recheck bedding','No match for the current clue. Check the map.'],
                ['Open fuse box','Breaker tripped! Hide. The Warden heard the box.'],
                ['Recheck locker','Recovered 10 A. 2 / 3']]){
                document.getElementById('actionText').textContent=prompt;
                action.hidden=false;toast(msg);
                const box=bounds(notice);
                if(box.top<0||box.left<0||box.right>innerWidth||box.bottom>innerHeight)
                  issues.push([prompt,'clipped']);
                for(const id of ['use','pad','run','torch']){
                  const r=bounds(document.getElementById(id));
                  const dx=Math.min(box.right,r.right)-Math.max(box.left,r.left);
                  const dy=Math.min(box.bottom,r.bottom)-Math.max(box.top,r.top);
                  if(dx>0&&dy>0)issues.push([prompt,id,Math.ceil(dy),Math.ceil(dx)]);
                }
              }
              return issues;
            }""")
            print(w,h,rows or 'PASS',flush=True)
            if rows:findings.extend(rows)
        browser.close()
        server.shutdown()
    print('Tested',3*len(dimensions),'phone/tablet prompts;',len(findings),'intersections or clipped notices.')
    assert not findings,findings

if __name__=='__main__':
    run(Path(sys.argv[1]).resolve())

