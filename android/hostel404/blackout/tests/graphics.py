"""Use a fresh Desktop preview to verify WebGL2 quality switches and asset loading."""
import os
from pathlib import Path
from browser import sync_playwright,opts,device,url,errors,click

with sync_playwright() as pl:
    b=pl.chromium.launch(**opts)
    q=device(b,960,480)
    q.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
    q.on('response',lambda r: errors.append(r.status) if r.status>=400 else None)
    q.goto(url,timeout=60000)
    click(q,'solo')
    q.wait_for_function("()=>state?.phase==='playing' && H.shader.monsoon.value.image?.width===2048",timeout=60000)
    assert q.evaluate("!!document.querySelector('#view').getContext('webgl2')")
    for preset,mirror,shadow in [(1.6,1,1),(.72,0,0),(1.32,1,0),(1,0,0)]:
        q.evaluate('(v)=>Game.quality(v)',preset)
        q.wait_for_function(f'()=>H.shader.mirrorOn.value==={mirror} && H.shader.shadows.value==={shadow}')
        assert q.evaluate("document.querySelector('#view').getContext('webgl2').getError()") == 0
    if folder:=os.getenv('CAPTURE_DIR'):
        q.evaluate("document.getElementById('content').style.visibility='hidden'")
        for name,x,z,yaw in [('hall',-.4,8,0),('room',-2.7,6,1.57)]:
            q.evaluate('([x,z,a])=>{Object.assign(Game.player,{x,z,a,b:-.09});Game.quality(1.6)}',[x,z,yaw])
            q.wait_for_function('()=>H.shader.shadows.value===1')
            q.wait_for_timeout(1300)
            q.screenshot(path=Path(folder)/(name+'.png'),timeout=60000)
    b.close()
    assert not errors,errors
    print('PASS 2K material, four WebGL2 presets and shader checks')
