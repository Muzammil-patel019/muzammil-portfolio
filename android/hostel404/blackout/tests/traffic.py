"""Exercise the Desktop test server on loopback with 8 concurrent clients."""
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
from urllib.parse import urlsplit,urlencode
from threading import Barrier
import os, json, time
addr=urlsplit(os.environ['HOST_URL'])
assert addr.hostname=='127.0.0.1'
sessions=[HTTPConnection(addr.hostname,addr.port,timeout=8) for _ in range(8)]
tokens=[addr.fragment]+['']*7
def post(i,op,**data):
    c=sessions[i]
    c.request('POST','/play',urlencode(dict(op=op,token=tokens[i],**data)),
              {'X-Hostel':'404','Content-Type':'application/x-www-form-urlencoded'})
    r=c.getresponse()
    assert r.status==200
    s=json.loads(r.read())
    assert 'error' not in s, s.get('error')
    return s
lobby=post(0,'host',name='Player0')
for i in range(1,8):
    tokens[i]=post(i,'join',name='Player'+str(i),code=lobby['code'])['token']
start=post(0,'start')
assert len(start['players'])==8
barrier=Barrier(8)
timings=[[] for _ in range(8)]
radio=os.getenv('RADIO_TRAFFIC')
def run(i):
    barrier.wait()
    for turn in range(40):
        x,z=i*.21-.8,9-turn*.15
        sent=time.perf_counter()
        extra=dict(voice=chr(65+i)*1024,listen=1) if radio else {}
        s=post(i,'state',edition=start['edition'],hits=0,x=x,z=z,a=turn*.02,b=0,lamp=turn%2,**extra)
        if radio:
            for sender,data in s.get('radio',[]):
                assert sender!=i and data==chr(65+sender)*1024
            if 'radio' in s:
                received[i].update(sender for sender,_ in s['radio'])
        timings[i].append((time.perf_counter()-sent)*1000)
        assert len(s['players'])==8 and s['me']==i
        assert abs(s['players'][i]['x']-x)<.001 and abs(s['players'][i]['z']-z)<.001
        assert s['players'][i]['lamp']==bool(turn%2)
        time.sleep(.086)
received=[set() for _ in range(8)]
with ThreadPoolExecutor(max_workers=8) as pool:
    list(pool.map(run,range(8)))
for i in range(8):
    state=post(i,'state')
    assert all(abs(p['z']-3.15)<.001 and p['lamp'] for p in state['players'])
if radio:
    for i,senders in enumerate(received):
        assert senders==set(range(8))-{i}
    print('PASS: Each client received frames from all seven peers.')
post(0,'close')
for c in sessions:c.close()
print('PASS: 8 concurrent loopback clients, 320 movement and flashlight updates.')

samples=sorted(ms for client in timings for ms in client)
print(f'Loopback movement RTT, ms: median {samples[len(samples)//2]:.2f}, p95 {samples[int(.95*len(samples))-1]:.2f}')
