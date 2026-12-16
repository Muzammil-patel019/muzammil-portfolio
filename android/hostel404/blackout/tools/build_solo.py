"""Create a fresh browser-only build from the matching Android source. Never overwrite earlier releases."""
from pathlib import Path
import shutil,sys
base=Path(__file__).resolve().parents[1]
assets=base/'app/src/main/assets'
versions=base.parents[2]/'web/public/game/dev/blackout'
source=versions/'0.12.2'
out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else versions/'0.15.0'
out.mkdir(parents=True,exist_ok=False)
for f in assets.iterdir():
    if f.is_file():shutil.copyfile(f,out/f.name)
def save(name,content):
    (out/name).write_text(content)
def read(name):
    return (assets/name).read_text()
save('index.html',(source/'index.html').read_text().replace('0.12.2','0.15.0'))
save('style.css',read('style.css').replace('url(/','url(./'))
save('engine.js',read('engine.js').replace("loader.load('/'","loader.load('./'"))
app=read('app.js')
adapter=Path(__file__).with_name('solo-adapter.js').read_text()
app=app[:app.index('const hostKey=')]+adapter+'\n'+app[app.index('function roster('):]
app=app.replace("if(token)send();else join();","home();\nsetInterval(()=>{if(!document.hidden&&state?.phase==='playing')send()},80);")
app=app.replace("One phone hosts. Friends join the same Wi-Fi or hotspot and scan the QR code with their cameras. Keep the host open.","Browser solo. The room and your progress last until you reload the tab.")
save('app.js',app)
warden=(source/'warden.js').read_text().replace(' advance(now, player, shield) {',''' alarm(now,destination) {
  this.goalX=.6;this.goalZ=destination;this.marked=false;
  this.mode='search';this.lastStep=now;this.alarmUntil=now+6000;this.searchUntil=now+10000;
 }
 advance(now, player, shield) {''')
warden=warden.replace('  this.marked = light || steps;','''  if(now<this.alarmUntil)return {ghost:[this.x,this.z],pursuit:'search',marked:false,
    inReach:now>=shield&&corridor&&range<=2.45};
  this.marked = light || steps;''')
save('warden.js',warden)
