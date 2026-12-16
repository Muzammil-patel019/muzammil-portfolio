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
  // Studio setup for the lobby only. Use the live actor geometry and surface shaders.
  const studio=new H.T.Scene();
  const sheet=document.createElement('canvas');
  sheet.id='sheet';sheet.width=1440;sheet.height=780;
  sheet.style='position:fixed;inset:0;z-index:9999';
  document.body.appendChild(sheet);
  const g=sheet.getContext('2d');
  r.setPixelRatio(1);r.setSize(720,780,false);
  cam.traverse(o=>{if(o.isMesh||o.isSprite)o.layers.disableAll()});
  cam.position.set(0,1.676,-6.63);cam.rotation.set(-.022,0,0);
  cam.aspect=360/390;cam.fov=21.8;cam.updateProjectionMatrix();
  cam.getWorldDirection(shader.eyeDir.value);
  shader.torch.value=.65;shader.power.value=.48;
  shader.mirrorOn.value=shader.shadows.value=0;
  const bg=document.createElement('canvas');bg.width=360;bg.height=390;
  const ctx=bg.getContext('2d');
  const grad=ctx.createRadialGradient(106,137,2,169,152,258);
  grad.addColorStop(0,'#1c3237');grad.addColorStop(1,'#010305');
  ctx.fillStyle=grad;ctx.fillRect(0,0,360,390);
  studio.background=new H.T.CanvasTexture(bg);
  for(let i=0;i<8;i++){
   const person=makePerson(i,cast[i].name);
   person.tag.visible=false;
   studio.add(person);
   if(i===0){
    const material=person.children[0].children[0].children[0].material;
    material.fragmentShader=material.fragmentShader.replace('float shine=sat',`
     float key=max(.0,dot(n,normalize(vec3(-.64,.68,.53)))*.78+.22);
     float rimLight=pow(max(0.,dot(n,normalize(vec3(.78,.36,-.48)))),2.);
     light=vec3(.3,.35,.42)+vec3(1.27,1.09,.92)*key;
     L=vec3(.19)*key;
     F=vec3(.29,.57,.69)*rimLight;
     hall=false;
     float shine=sat`);
    material.needsUpdate=true;
   }
   person.position.set(0,0,-7.8);person.rotation.y=Math.PI+[.35,-.27,.41,-.36,.26,-.43,.3,-.24][i];
   person.walk(.02,0,1.5,.08,false);
   r.render(studio,cam);
   const x=i%4*360,y=Math.floor(i/4)*390;
   g.drawImage(r.domElement,x,y,360,390);
   studio.remove(person);disposePerson(person);
  }
 }""")
 q.locator('#sheet').screenshot(path=str(output),quality=91,timeout=60000)
 assert not errors, errors
 b.close()
