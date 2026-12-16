"""Two rendered clients with scripted positions and real LAN actions."""
import math, os
from browser import click, errors, join_pair, opts, sync_playwright, use, wait


def move(page, floor, x, z):
    page.evaluate("""([floor,x,z])=>{
        Object.assign(Game.player,{floor,x,z,lamp:false});
        send();
    }""", [floor,x,z])
    wait(page, f"state.players.some(p=>p.id===state.me && p.floor==={floor} && p.z==={z} && p.x==={x})")


def stairs(page, target):
    floor = page.evaluate("Game.player.floor")
    while floor != target:
        direction = 1 if floor < target else -1
        floor += direction
        move(page, floor, -direction, 16)


def record(page, floor, keep=False):
    stairs(page, floor)
    x,z = page.evaluate("n=>Campus.clues[n].slice(0,2)",floor)
    move(page, floor, x, z+1)
    page.evaluate("Game.player.a=0;Game.player.b=-.15")
    wait(page, "!document.getElementById('use').hidden")
    click(page,'use')
    wait(page, f"!!(state.evidence & (1<<{floor}))")
    if not keep:
        click(page,'putAway')


def play(browser, radio_test=None):
    host, guest = join_pair(browser)
    click(host,'start')
    for page in (host, guest):
        wait(page,"state?.phase==='playing' && state.scatter && !state.discovered")
    assert host.evaluate("Game.player.floor") != guest.evaluate("Game.player.floor")
    host.keyboard.press("p")
    click(host,"call2")
    wait(guest,"state.players[0].signal?.kind===2")
    assert guest.evaluate("state.players[0].signal.floor===undefined")
    guest.locator('#signal').tap()
    assert "Need help" in guest.locator('#callList').inner_text()
    click(guest,'call0')
    wait(host,"state.players[1].signal?.kind===0")
    print("Touch and keyboard signals reached the team without revealing hidden floors")
    record(host,5,True)
    record(guest,3,True)
    host.locator('#knockStart').tap()
    wait(guest,"!!state.pipe")
    assert guest.evaluate('!state.pipe.pattern')
    click(host,'sendKnock')
    wait(guest,'state.pipe?.shared')
    for value in guest.evaluate('state.pipe.pattern'):
        click(guest,'high' if value=='1' else 'low')
    for page in (host,guest):
        wait(page,'!!state.freed')
        click(page,'putAway')
    print('Answered the private knock pattern across floors')
    print("Read two records on separate floors")
    stairs(host,4)
    click(guest,'mapOpen')
    assert guest.locator('#mapPages').is_hidden()
    mask = host.evaluate('state.targets')
    for i in range(6):
        if mask & (1<<i):
            side = 1 if i%2 else -1
            use(host,5.23*side,6-6*(i//2),-side*math.pi*.5,-.22)
            wait(host,f"!!(state.fuses & (1<<{i}))")
    use(host,1.32,-9.15)
    wait(guest,"state.stage===3 && !document.querySelector('#mapPages').hidden")
    note = guest.locator('#ownPage').text_content()
    assert note == guest.evaluate('state.pin') and note != '––––'
    assert host.evaluate('state.teamPage') == '––––'
    print("Private digits appeared on the open map")
    guest.reload(wait_until='domcontentloaded',timeout=60000)
    guest.wait_for_function("()=>state?.phase==='playing' && state.me===1",timeout=60000)
    assert guest.evaluate('state.pin') == note
    if radio_test:
        radio_test(host, guest)
    else:
        click(guest,'mapOpen')
    use(host,-1.32,9.3,math.pi)
    host.locator('#entry').wait_for()
    if radio_test:
        assert host.evaluate('state.teamPage') == '––––'
        click(guest,'mapOpen')
    else:
        click(guest,'sharePage')
        wait(host,f"state.teamPage==='{note}'")
    pin = host.evaluate("page=>[...state.pin].map((n,i)=>n==='–'?page[i]:n).join('')",note)
    assert pin.isdigit() and host.evaluate('state.players.every(p=>!p.read)')
    for digit in pin+'↵':
        host.locator(f'[data-num="{digit}"]').evaluate('(el)=>el.click()')
    wait(guest,"state.stage===4 && document.querySelector('#mapPages').hidden")
    guest.evaluate('hide()')
    print("Guest rejoined, relay unlocked without the register")
    record(host,6)
    for n in [2,1,0]:
        record(guest,n)
    move(guest,0,0,-32)
    wait(host,"state.evidence===111 && state.stage===4")
    stairs(host,0)
    studio = os.getenv('STUDIO')
    if studio:
        move(host,0,12,-24.4)
        host.evaluate('Game.player.a=0')
        wait(host,"document.getElementById('actionText').textContent==='Tune transmitter'")
        click(host,'use')
        wait(host,"!!document.getElementById('dial')")
        host.evaluate("""()=>{
            const dial=document.getElementById('dial');
            dial.value=state.band*10+state.decimal;
            dial.oninput();
        }""")
        assert host.locator('#transmit').is_disabled()
        move(guest,0,10,-23)
        wait(host,"!document.getElementById('transmit').disabled")
        host.locator('#transmit').tap()
        print("Broadcast the recovered frequency with both players in Studio B")
    else:
        move(host,0,0,-32)
    for page in (host, guest):
        wait(page,"state.phase==='won'")
        assert page.locator('.final h2').text_content()==('Last transmission' if studio else 'Both sons home')
    click(host,'again')
    for page in (host, guest):
        wait(page,"state.run===2 && state.scatter && state.phase==='playing'")
        assert page.evaluate("!state.broadcast && state.band===undefined && state.decimal===undefined && !state.freed && !state.pipe && !state.discovered && !state.evidence && state.pin==='––––' && state.teamPage==='––––'")
    print("Escaped together and reset personal maps, copies and shares")


if __name__ == '__main__':
    with sync_playwright() as pl:
        browser = pl.chromium.launch(**opts)
        try:
            play(browser)
        finally:
            browser.close()
        assert not errors,errors
