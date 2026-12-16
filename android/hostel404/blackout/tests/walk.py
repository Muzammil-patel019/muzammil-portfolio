"""Inject test-only accessors for collision and traversal. Use a fresh Desktop session."""
from browser import sync_playwright,opts,device,url,errors
from pathlib import Path
with sync_playwright() as pl:
 b=pl.chromium.launch(**opts)
 q=device(b,794,360)
 def intercept(route):
  original=route.fetch()
  code=original.text().replace('return {start,enter','return {blocked:clip,check:interaction,advance,start,enter')
  route.fulfill(response=original,body=code)
 q.route("**/game.js",intercept)
 q.goto(url);q.locator('#solo').tap()
 q.wait_for_function('()=>state&&state.phase==="playing"&&!busy')
 assert q.evaluate(Path(__file__).with_name("campus.js").read_text())==[3,2,1,0,5,6]
 print(q.evaluate(Path(__file__).with_name('routes.js').read_text()))
 b.close()
 assert not errors,errors
