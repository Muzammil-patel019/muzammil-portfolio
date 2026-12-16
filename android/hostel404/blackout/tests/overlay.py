"""Check reachability of register choices and note in phone layouts. The test fixture sets up a register directly."""
import circuit as t
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
t.web=True
with t.host() as url,sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 q=b.new_page(has_touch=True,is_mobile=True)
 q.add_init_script("for(const C of [WebGLRenderingContext,WebGL2RenderingContext])for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])C.prototype[k]=()=>{};")
 q.goto(url)
 t.click(q,'#solo');t.click(q,'#easy')
 t.wait(q,'state?.grid?.phase===0')
 q.evaluate("()=>document.fonts.ready")
 issues=0
 for w,h in [(844,390),(640,360),(568,320),(390,844)]:
  q.set_viewport_size(dict(width=w,height=h))
  for coop in (False,True):
   q.evaluate("""coop=>{
    Object.assign(round,{phase:7,stage:3,read:true});send();
    if(coop){
     state.players.push({id:1,name:'Samar'});state.book.owner=1;state.solo=false;
    }
    register();
    toast('The register has an extra name.');
   }""",coop)
   q.wait_for_timeout(330)
   problem=q.evaluate("""()=>{
    const measure=id=>document.querySelector(id)?.getBoundingClientRect();
    const area=measure('.sheet'),notice=measure('#toast');
    const issues=[];
    for(const id of ['#ownPage','#sharePage','#answer','#noteBack']){
     const rect=measure(id);if(!rect)continue;
     if(rect.top<area.top||rect.bottom>area.bottom)issues.push(id+' clipped by '+Math.ceil(rect.bottom-area.bottom)+'px');
     if(getComputedStyle(document.querySelector('#toast')).visibility!=='hidden'&&notice.right>rect.left&&notice.left<rect.right&&notice.top<rect.bottom&&notice.bottom>rect.top)issues.push(id+' covered by notice');
    }
    return issues;
   }""")
   print(w,h,'team' if coop else 'solo',problem or 'PASS',flush=True)
   if problem:issues+=1
   if 'screens' in sys.argv and not coop:
    q.screenshot(path=str(t.screens/('register-'+str(w)+'.png')))
 b.close()
 assert issues==0,issues
