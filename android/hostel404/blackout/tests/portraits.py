"""Regenerate the offline lobby sheet with HOST_URL from sh tests/run.sh preview."""
from pathlib import Path
output = Path(__file__).resolve().parents[1] / "app/src/main/assets/students.jpg"
from browser import sync_playwright,opts,device,url,errors,click
with sync_playwright() as pl:
 b=pl.chromium.launch(**opts)
 q=device(b,1440,780)
 def hook(route):
  original=route.fetch()
  route.fulfill(response=original,body=original.text().replace('renderer=H.init();','renderer=window.shotRenderer=H.init();'))
 q.route('**/game.js',hook)
 q.on('console',lambda m:print(m.text[:260]) if m.type=='error' else None)
 q.goto(url,timeout=60000)
 click(q,'solo')
 q.wait_for_function("()=>state?.phase==='playing' && H.shader.monsoon.value.image?.width===2048",timeout=60000)
 q.evaluate("""()=>{
  const {cam,scene,shader}=H,r=shotRenderer;
  const sheet=document.createElement('canvas');
  sheet.id='sheet';sheet.width=1440;sheet.height=780;
  sheet.style='position:fixed;inset:0;z-index:9999';
  document.body.appendChild(sheet);
  const g=sheet.getContext('2d');
  r.setPixelRatio(1);r.setSize(540,585,false);
  cam.traverse(o=>{if(o.isMesh||o.isSprite)o.layers.disableAll()});
  cam.position.set(0,1.692,-6.63);cam.rotation.set(-.022,0,0);
  cam.aspect=360/390;cam.fov=22;cam.updateProjectionMatrix();
  cam.getWorldDirection(shader.eyeDir.value);
  shader.torch.value=.65;shader.power.value=.48;
  shader.mirrorOn.value=shader.shadows.value=0;
  for(let i=0;i<8;i++){
   const person=makePerson(i,cast[i].name);
   person.tag.visible=false;
   person.position.set(0,0,-7.8);person.rotation.y=Math.PI+(i%2?-.21:.22);
   person.walk(.02,0,1.5,.08,false);
   r.render(scene,cam);
   const x=i%4*360,y=Math.floor(i/4)*390;
   g.drawImage(r.domElement,x,y,360,390);
   disposePerson(person);
  }
 }""")
 q.locator('#sheet').screenshot(path=str(output),quality=91,timeout=60000)
 assert not errors, errors
 b.close()
