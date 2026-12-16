"""Run against a fresh Desktop preview. Exercise both exits from the prologue."""
from browser import sync_playwright,opts,device,url,errors,click

with sync_playwright() as pl:
    b=pl.chromium.launch(**opts)
    q=device(b,900,480)
    q.on('console',lambda msg: errors.append(msg.text) if 'Shader Error' in msg.text else None)
    q.goto(url)
    click(q,'film')
    q.wait_for_function("()=>document.querySelector('#tape p')?.textContent.includes('mess roof')")
    click(q,'skipTape')
    assert q.locator('#cover').is_hidden()
    click(q,'film')
    q.wait_for_function("()=>document.querySelector('#tape p')?.textContent.includes('answering')",timeout=40000)
    q.wait_for_function("()=>!document.querySelector('#tape')")
    assert q.locator('#solo').is_visible()
    assert not errors,errors
    b.close()
    print('PASS terrace tape, skip, replay, last caption and automatic return')
