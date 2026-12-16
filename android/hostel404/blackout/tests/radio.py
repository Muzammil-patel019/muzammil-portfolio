"""Loopback synthetic mic test. Run against a fresh preview with SKIP_DRAW=1."""
from browser import click, wait, sync_playwright, opts, errors
from scattered import play


def check_audio(host, guest):
    for page in (host,guest):
        assert page.locator('#radioStatus').is_hidden()
        page.evaluate("""()=>{
            window.received=0;
            window.uploads=0;
            const original=window.fetch;
            window.fetch=(path,options)=>{
                if(options?.body?.has?.('voice'))uploads++;
                return original(path,options);
            };
            const start=AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start=function(...args){
                if(this.buffer?.sampleRate===8000 &&
                   this.buffer.getChannelData(0).some(v=>Math.abs(v)>.2))received++;
                return start.apply(this,args);
            };
            navigator.mediaDevices.getUserMedia=async()=>{
                const out=ctx.createMediaStreamDestination();
                const osc=ctx.createOscillator();
                osc.connect(out);osc.start();
                window.track=out.stream.getAudioTracks()[0];
                return out.stream;
            };
        }""")
        page.locator('#menu').tap()
        click(page,'radioMenu')
        assert 'unencrypted' in page.locator('#cover').inner_text()
        assert page.evaluate('uploads===0 && !window.track')
        click(page,'talk')
        wait(page,"window.track?.readyState==='live' && uploads>0")
    for page in (host,guest):
        wait(page,'received>2')
    print('Both clients received synthetic audio')
    click(guest,'radioStatus')
    assert guest.evaluate('track.readyState')=='ended'
    count,heard=guest.evaluate('[uploads,received]')
    wait(guest,f'received>{heard+3}')
    assert guest.evaluate('uploads')==count
    host.evaluate('quiet()')
    assert host.evaluate('track.readyState')=='ended'
    print('Muted guest still hears host, background stops capture')


with sync_playwright() as pl:
    browser=pl.chromium.launch(**opts)
    try:
        play(browser,check_audio)
    finally:
        browser.close()
    assert not errors,errors
