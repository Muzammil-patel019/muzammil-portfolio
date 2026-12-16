'use strict';
// One instanced facade, one moving figure and one rain batch. No external media.
const Terrace=(()=>{
 const T=THREE;
 let scene,sky,cam,rain,figure,arm,light,started,chapter;
 const lines=[
  'Aarav, 4 August 2004. I’m filming from the mess roof.',
  'Every night the pump stops at four. Then somebody taps the tank.',
  'Three knocks. I used to knock back from 404.',
  'Look at my window. That’s my shirt.',
  'If I’m up here with the camera… who’s answering?'
 ];
 // Sample concrete in building coordinates rather than repeating it on each box.
 function facade(){
  const material=new T.MeshLambertMaterial();
  material.onBeforeCompile=program=>{
   program.uniforms.monsoon=H.shader.monsoon;
   program.uniforms.plaster=H.shader.brick;
   program.vertexShader='varying vec3 site;\n'+program.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    site=(instanceMatrix*vec4(position,1.)).xyz;`);
   program.fragmentShader='uniform sampler2D monsoon,plaster; varying vec3 site;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 uvWall=(site.xy+site.z*vec2(.37,.2));
    float wear=texture2D(plaster,uvWall*.18).r;
    float runoff=texture2D(monsoon,uvWall*.115).a;
    float height=fract(site.y/3.2);
    float underSlab=1.-smoothstep(.56,.91,height);
    float room=1.-smoothstep(.92,1.78,abs(mod(site.x+1.725,3.45)-1.725));
    bool pane=site.z>.182 && site.z<.222 && site.y<19.2;
    if(pane){
     float folds=.65+.35*smoothstep(-.9,.6,sin(site.x*18.+runoff*.7));
     outgoingLight=diffuseColor.rgb*folds*(.46+height*1.2)*(.65+.48*room);
    }else{
     outgoingLight*=mix(.36,1.42,wear)*(.4+.92*runoff);
     if(site.y<19.2 && site.z<1.4)outgoingLight*=.37+.63*underSlab;
     float spill=length((site.xy-vec2(0.,14.35))*vec2(.62,.78));
     outgoingLight+=vec3(.45,.054,.009)*exp(-spill*1.48)*runoff;
    }
    #include <opaque_fragment>`);
  };
  return material;
 }
 function build(){
  scene=new T.Scene();
  scene.background=new T.Color(0x345464);
  // Low cloud banks drift above the silhouette of the opposite blocks.
  sky=new T.Mesh(new T.SphereGeometry(82,32,16),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   uniforms:{weather:H.shader.monsoon,tick:H.shader.tick},
   vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D weather;uniform float tick;varying vec3 ray;
    void main(){
     vec3 d=normalize(ray);
     vec2 p=d.xz/max(.16,d.y+.29)*.28+vec2(.002*tick,0.);
     float clouds=.64*texture2D(weather,p).b+.36*texture2D(weather,p*2.6).b;
     vec3 c=mix(vec3(.025,.069,.103),vec3(.31,.46,.52),clouds);
     gl_FragColor=vec4(c*(1.-smoothstep(.18,.9,d.y)*.7),1.);
    }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);
  scene.fog=new T.FogExp2(0x36596a,.021);
  cam=new T.PerspectiveCamera(43,2,.1,105);
  light=new T.HemisphereLight(0xd2ecff,0x38444a,1.65);
  scene.add(light);
  const moon=new T.DirectionalLight(0xb5dffb,1.6);
  moon.position.set(-9,12,6);scene.add(moon);
  const parts=[],unit=new T.BoxGeometry(),matrix=new T.Matrix4();
  function box(x,y,z,w,h,d,color){parts.push([x,y,z,w,h,d,color])}
  let seed=404;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const dark=0x0b151b,wall=0x596363,edge=0x87918b;
  box(0,-.15,0,100,.3,90,0x182830);
  for(let i=0;i<32;i++)box(i*3-48,0,-19-random()*8,4,8+random()*24,7,0x192932);
  box(0,9.6,-4,32,19.2,8,wall);
  for(let f=0;f<6;f++){
   const y=f*3.2;
   box(0,y+.06,.65,32.6,.19,1.8,edge);
   box(0,y+3,.19,32,.34,.5,0x303c42);
   for(let i=-4;i<=4;i++){
    const x=i*3.45, haunted=i===0&&f===4;
    box(x-1.68,y+1.6,1.23,.24,3.2,.38,wall);
    box(x,y+1.46,.09,2.46,2.1,.18,dark);
    const lit=random();
    box(x,y+1.46,.19,2.23,1.89,.06,haunted?0xff5a26:lit>.83?0xffbb63:lit>.7?0xa3dedd:0x152630);
    for(const offset of [-.58,0,.58])box(x+offset,y+1.46,.24,.047,1.9,.07,dark);
    box(x,y+1.94,.25,2.3,.052,.06,dark);
    box(x,y+2.6,.33,2.68,.12,.77,edge);
    if(f===0 && i===0){box(0,1.2,1.34,3,2.4,.2,dark);continue}
    for(let j=-4;j<=4;j++)box(x+j*.37,y+.61,1.47,.04,1,.05,dark);
    if(random()<.26)box(x+.4,y+.78,1.51,.86,.74,.05,random()<.5?0x833a29:0x556677);
   }
   if(f)box(0,y+1.12,1.47,32,.075,.08,dark);
  }
  box(0,19.26,-3,33,.24,10,edge);
  box(0,19.77,1.62,32,.84,.28,wall);
  box(-9,20.92,-2,5,3.2,4,wall);
  box(-9,22.6,-2,5.6,.21,4.6,edge);
  box(-9,20.6,.04,1.6,2.55,.1,dark);
  for(let i=0;i<11;i++)box(6,19.54+i*.32,-1,i%2?3.6:3.78,.33,3.6,dark);
  box(6,23,-1,1.5,.25,1.5,dark);
  for(const x of [-14,9]){
   box(x,10.7,1.83,.14,21.4,.14,dark);
   for(let i=0;i<12;i++)box(x,.8+i*1.6,1.83,.24,.1,.24,edge);
  }
  const mesh=new T.InstancedMesh(unit,facade(),parts.length);
  parts.forEach(([x,y,z,w,h,d,c],i)=>{
   mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
   mesh.setColorAt(i,new T.Color(c));
  });
  scene.add(mesh);
  figure=new T.Group();scene.add(figure);
  const oval=new T.SphereGeometry(1,12,9);
  function limb(parent,x,y,z,w,h,depth,color){
   const m=new T.Mesh(oval,new T.MeshLambertMaterial({color}));
   m.scale.set(w,h,depth);m.position.set(x,y,z);parent.add(m);
   return m;
  }
  const shirt=0x981b12;
  limb(figure,0,1.65,0,.144,.197,.167,dark);
  limb(figure,0,1.46,0,.092,.153,.089,dark);
  limb(figure,0,1.17,0,.26,.406,.17,shirt);
  for(const side of [-1,1]){
   limb(figure,.118*side,.48,0,.115,.57,.124,dark);
   limb(figure,.254*side,1.26,0,.084,.235,.098,shirt);
  }
  limb(figure,-.27,.94,0,.06,.22,.062,dark);
  arm=new T.Group();arm.position.set(.266,1.09,0);figure.add(arm);
  limb(arm,.045,.21,0,.056,.234,.061,shirt);
  limb(arm,.08,.46,0,.072,.116,.06,dark);
  const drops=[];
  for(let i=0;i<1500;i++){
   const x=random()*44-22,y=random()*38-6,z=random()*32;
   drops.push(x,y,z,x-.08,y+.51,z);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(drops,3));
  rain=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xc0eaff,transparent:true,opacity:.22}));
  scene.add(rain);
 }
 function play(){
  if(!scene)build();
  Game.reset();
  const cover=document.getElementById('cover');
  document.getElementById('app').classList.add('watching');
  cover.hidden=false;
  cover.innerHTML='<section id="tape" role="dialog" aria-label="Aarav’s tape"><small>● REC　 D WING　 04 AUG 2004</small><p aria-live="polite"></p><button id="skipTape">Close tape</button></section>';
  document.getElementById('skipTape').onclick=hide;
  chapter=-1;started=performance.now();
 }
 function render(renderer,ms){
  const tape=document.getElementById('tape');
  if(!tape)return false;
  const t=Math.max(0,(ms-started)/1000);
  if(t>=22){hide();return false}
  const next=Math.floor(t/4.4);
  if(next!==chapter){
   chapter=next;tape.querySelector('p').textContent=lines[chapter];
   if(next===2||next===4)knock(3);
   if(next===1)tone(84,29,2,.18,0,'triangle',-.55);
  }
  cam.aspect=innerWidth/innerHeight;
  const u=Math.min(1,Math.max(0,(t-7)/12)),zoom=u*u*(3-2*u);
  cam.fov=43+Math.max(0,1.5-cam.aspect)*26;cam.updateProjectionMatrix();
  cam.position.set((1-zoom)*9+1,10+4*zoom,35-27*zoom);
  sky.position.copy(cam.position);
  cam.lookAt(0,11.6+2.5*zoom+.04*Math.sin(t*3),0);
  light.intensity=1.6+3*Math.exp(-Math.abs(t-6)*4);
  figure.position.set(t<12?6:Math.max(.28,1.6-(t-12)*.56),t<12?19.38:12.96,t<12?1:.64);
  const tap=Math.max(0,t-17.6);
  arm.rotation.x=t<12?Math.PI:.32+(tap<1.26?.67*Math.pow(Math.cos(tap*Math.PI/.42),8):0);
  figure.rotation.y=t<12?0:.32*Math.max(0,Math.min(1,t-18));
  rain.position.y=-(t*10%5);
  renderer.render(scene,cam);
  return true;
 }
 return {play,render};
})();
