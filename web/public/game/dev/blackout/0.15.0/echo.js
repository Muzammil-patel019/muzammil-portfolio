'use strict';

// The student is a private memory. No collisions, shadow pass, roster entry or AI target.
const Echo=(()=>{
 const {T,scene,cam}=H;
 const root=new T.Group(),chest=new T.Group(),head=new T.Group(),arm=new T.Group(),wrist=new T.Group();
 const fade={value:0},clock={value:0};
 let built=false,start=0,shot='',beat=-1,run=-1;
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 function cloth(color){
  return new T.ShaderMaterial({
   uniforms:{tint:{value:new T.Color(color)},fade,clock},
   vertexShader:`
    varying vec3 norm,ray;varying vec2 weave;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     norm=normalMatrix*normal;ray=-p.xyz;weave=uv;
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec3 norm,ray;varying vec2 weave;
    uniform vec3 tint;uniform float fade,clock;
    void main(){
     float grain=fract(sin(dot(floor(gl_FragCoord.xy)+floor(clock*13.),vec2(41.17,17.31)))*4375.);
     if(grain>fade)discard;
     vec3 n=normalize(norm);
     float edge=pow(1.-abs(dot(n,normalize(ray))),2.);
     float thread=.94+.06*sin(weave.x*124.+weave.y*4.);
     float light=.49+.34*dot(n,normalize(vec3(-.45,.76,.3)))+edge*.65;
     gl_FragColor=vec4(tint*thread*light+edge*vec3(.18,.24,.26)+.045*grain,1.);
    }`
  });
 }
 function build(){
  const linen=cloth(0xe0f6ef),ink=cloth(0x10121c),red=cloth(0xab3029);
  const sphere=new T.SphereGeometry(1,24,16);
  function shape(parent,mat,x,y,z,w,h,d,geo=sphere){
   const mesh=new T.Mesh(geo,mat);
   mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  scene.add(root);root.add(chest);chest.position.y=.97;
  chest.add(head);head.position.y=.59;
  // An empty collar above a damp school uniform and a single maroon sleeve.
  shape(head,ink,0,.15,.03,.132,.185,.131);
  shape(head,ink,0,.01,0,.071,.116,.075);
  for(const side of [-1,1]){
   shape(chest,linen,side*.078,.55,.075,.055,.137,.085).rotation.z=-side*.61;
   shape(root,ink,side*.112,.51,0,.105,.51,.115);
   shape(root,ink,side*.112,.066,.06,.1,.065,.17);
  }
  const shirt=new T.CylinderGeometry(.241,.215,.672,64,18);
  const p=shirt.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
   const r=1+.06*Math.cos(a*11+3*y)+.05*Math.sin(30*y+a*2);
   p.setXYZ(i,x*r,y+.017*Math.sin(a*5),z*r);
  }
  shirt.computeVertexNormals();
  shape(chest,linen,0,.191,0,1,1,.66,shirt);
  shape(chest,linen,0,.455,0,.306,.105,.154);
  for(let i=0;i<5;i++)shape(chest,ink,0,.411-.106*i,.166,.012,.012,.008);
  shape(chest,ink,.137,.365,.145,.036,.046,.008);
  shape(chest,linen,-.269,.156,0,.075,.36,.081).rotation.z=-.09;
  shape(chest,ink,-.302,-.222,.015,.05,.102,.057);
  chest.add(arm);arm.position.set(.256,.44,.01);
  shape(arm,red,.045,-.162,0,.086,.225,.087).rotation.z=.25;
  arm.add(wrist);wrist.position.set(.085,-.326,0);
  shape(wrist,red,0,.161,0,.065,.198,.071);
  shape(wrist,ink,0,.394,.003,.061,.093,.036);
  for(let i=-2;i<=2;i++){
   const finger=shape(wrist,ink,i*.025,.476-.012*i*i,.006,.012,.082-.008*i*i,.015);
   finger.rotation.z=-i*.105;
  }
  built=true;
 }
 // A reader sees a private reenactment beyond the desk once the card is closed.
 let memory=null;
 function recall(floor){
  memory={floor,round:state.run};
 }
 function update(ms,active){
  const p=Game.player;
  if(memory&&(!active||state.run!==memory.round||memory.floor!==p.floor||state.stage===5))memory=null;
  const reenact=memory&&document.getElementById('cover').hidden;
  const won=state?.phase==='won';
  const office=active&&p.floor===4&&state.stage>=2&&state.stage<4&&cam.position.z< -10.8;
  const mode=won?'gate':office?'office':reenact?'memory'+memory.floor:'';
  if(!mode){root.visible=false;shot='';return}
  if(!built)build();
  if(mode!==shot||run!==state.run){
   start=ms;shot=mode;beat=-1;run=state.run;
  }
  const t=clock.value=(ms-start)*.001;
  const answered=!!state.answered;
  const read=state.players.find(p=>p.id===state.me)?.read;
  const quiet=won&&!answered;
  const reach=ease((t-.45)/1.85);
  const release=reenact?ease((t-3.7)/.8):quiet?ease((t-3.9)/1.8):0;
  if(reenact&&t>4.55){memory=null;root.visible=false;return}
  fade.value=ease(t/.86)*(1-release);
  root.visible=fade.value>0;
  if(won){
   // Leave the report readable on the left as the student steps into the light.
   const distance=4.15-(quiet?0:1.85*reach);
   const framing=Math.atan(.53*cam.aspect*Math.tan(cam.fov*Math.PI/360));
   cam.position.set(-.7,-14.4+1.53,-33+distance);
   cam.rotation.set(-.105,framing-Math.atan2(1.51,distance),0,'YXZ');
   root.position.set(.81,-14.4,-33);
   root.rotation.y=-.43;
  }else if(reenact){
   const [x,z]=Campus.clues[p.floor];
   root.position.set(x+Math.sign(x)*1.18,(p.floor-4)*3.6,z-(x?0:2.65));
   root.rotation.y=Math.atan2(p.x-root.position.x,p.z-root.position.z);
   if(root.position.distanceTo(cam.position)<1.85)root.visible=false;
  }else{
   root.position.set(-.59,0,-15.53);
   root.rotation.y=.1;
   if(read&&!answered)root.visible=false;
  }
  chest.rotation.x=.052+.018*Math.sin(t*2.3);
  chest.rotation.z=.028*Math.sin(t*1.37);
  head.rotation.x=.65-.75*reach;
  head.rotation.z=-.29*ease((t-2.2)/1.4);
  const tap=t-2.42;
  const strike=tap>=0&&tap<1.26?Math.pow(Math.cos((tap%.42-.14)*5.4),12):0;
  arm.rotation.x=-.81*reach;
  wrist.rotation.x=2.94-2.22*reach+.35*strike;
  if(tap>=0 && tap<1.26 && Math.floor(tap/.42)>beat && root.visible && document.getElementById('cover').hidden){
   beat=Math.floor(tap/.42);
   tone(182,53,.22,.21,0,'triangle',won?.6:-.1);
   tone(688,147,.08,.041,.02);
  }
 }
 return {update,recall};
})();
