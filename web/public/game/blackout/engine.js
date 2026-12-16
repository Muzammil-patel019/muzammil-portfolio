
'use strict';
const H=(()=>{
 const T=THREE,V=T.Vector3,PI=Math.PI;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(67,2,.037,55);
 scene.add(cam);cam.rotation.order='YXZ';
 const walls=[],solids=[],signs=[],fans=[],lights=[],fuses=[],doors=[],sprites=[];
 const shader={};
 let renderer,mat,seed=404;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function canvas(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
 function tex(c){let t=new T.CanvasTexture(c.canvas);t.anisotropy=4;return t}
 const shadow=canvas(768,1152);
 shadow.fillStyle='#fff';shadow.fillRect(0,0,768,1152);
 shadow.scale(38.4,38.4);shadow.translate(10,18);
 function rect(x,z,w,d,wall=false){
  const r=[x-w/2,z-d/2,x+w/2,z+d/2];
  solids.push(r);if(wall)walls.push(r);
  shadow.fillStyle='#404040';shadow.shadowColor='#000';shadow.shadowBlur=wall?26:15;
  shadow.fillRect(r[0],r[1],w,d);shadow.shadowBlur=5;
  shadow.fillRect(r[0],r[1],w,d);
 }
 const rgb=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255];
 const source={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,12,8),rod:new T.CylinderGeometry(1,1,1,10),flat:new T.PlaneGeometry()};
 const position=new V(),normal=new V(),one=new V(1,1,1),rot=new T.Quaternion(),euler=new T.Euler();
 // Static shapes share one draw call per architectural area, including small fittings.
 class Batch{
  constructor(){this.pos=[];this.nrm=[];this.color=[];this.uv=[];this.kind=[];this.idx=[]}
  form(g,x,y,z,w,h,d,c,k=0,a=0,b=0,r=0,st=null){
   if(typeof g==='string')g=source[g];
   const v=g.attributes.position,n=g.attributes.normal,q=g.attributes.uv,start=this.pos.length/3,co=rgb(c);
   const turn=a||b||r;
   if(turn)rot.setFromEuler(euler.set(b,a,r,'YXZ'));
   for(let i=0;i<v.count;i++){
    position.set(v.getX(i)*w,v.getY(i)*h,v.getZ(i)*d);
    normal.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize();
    if(turn){position.applyQuaternion(rot);normal.applyQuaternion(rot)}
    this.pos.push(position.x+x,position.y+y,position.z+z);
    this.nrm.push(normal.x,normal.y,normal.z);
    this.color.push(...co);this.kind.push(k);
    if(st)this.uv.push(st[0]+q.getX(i)*st[2],st[1]+q.getY(i)*st[3]);else this.uv.push(q.getX(i),q.getY(i));
   }
   if(g.index){for(let i=0;i<g.index.count;i++)this.idx.push(g.index.getX(i)+start)}
   else{for(let i=0;i<v.count;i++)this.idx.push(start+i)}
   return this;
  }
  box(...args){return this.form('box',...args)}
  ball(x,y,z,w,h,d,c,k=0,a=0,b=0,r=0){return this.form('ball',x,y,z,w,h,d,c,k,a,b,r)}
  rod(x,y,z,w,h,c,k=0,b=0,r=0){return this.form('rod',x,y,z,w,h,w,c,k,0,b,r)}
  line(points,r,c,k=0){
   const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
   return this.form(new T.TubeGeometry(path,Math.max(5,points.length*3),r,6,false),0,0,0,1,1,1,c,k)
  }
  label(text,x,y,z,w,h,a=0,bg='#171f20',ink='#ebdfc7',style='bold',b=0,lit=0){
   const key=[text,bg,ink,style].join('/');
   let i=signs.findIndex(s=>s.key===key);
   if(i<0){i=signs.length;signs.push({key,text,bg,ink,style})}
   const cx=(i%4)*512,cy=Math.floor(i/4)*128;
   return this.form('flat',x,y,z,w,h,1,0xffffff,lit?9:7,a,b,0,[(cx+3)/2048,1-(cy+125)/2048,506/2048,122/2048]);
  }
  build(parent=scene){
   const geo=new T.BufferGeometry();
   const attr=(name,array,n)=>geo.setAttribute(name,new T.Float32BufferAttribute(array,n));
   attr('position',this.pos,3);attr('normal',this.nrm,3);attr('pigment',this.color,3);attr('kind',this.kind,1);attr('uv',this.uv,2);
   geo.setIndex(this.idx);geo.computeBoundingSphere();
   const m=new T.Mesh(geo,mat);m.layers.enable(1);parent.add(m);return m
  }
 }
 const atlas=canvas(2048);
 function updateAtlas(){
  signs.forEach(({text,bg,ink,style},i)=>{
   const x=i%4*512,y=Math.floor(i/4)*128;
   const c=atlas;c.save();c.translate(x,y);c.fillStyle=bg;c.fillRect(0,0,512,128);
   const painted=style==='ink';
   c.strokeStyle=ink;c.lineWidth=2;c.globalAlpha=.5;
   if(!painted)c.strokeRect(9,9,494,110);
   c.globalAlpha=1;c.fillStyle=ink;c.font=painted?'100px Ink':style==='mono'?'74px Mono':'92px Head';
   c.textBaseline='middle';c.textAlign='center';c.fillText(text,256,painted?60:69,469);
   if(!painted){for(let j of [19,493]){c.fillStyle='#67695b';c.beginPath();c.arc(j,64,4,0,PI*2);c.fill()}}
   for(let a=0;a<1450;a++){c.fillStyle=a%2?'#10090044':'#d4d6af20';c.fillRect(rand()*512,rand()*128,rand()*4,rand()*5)}
   c.restore();
  });
  if(signs.length>64)console.warn('atlas overflow',signs.length);
  shader.signMap.value.needsUpdate=true;
 }
 const vertex=`attribute vec3 pigment;
 attribute float kind;
 varying vec3 P,N,C;varying float K;varying vec2 Q;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  P=p.xyz; N=normalize(mat3(modelMatrix)*normal);C=pigment;K=kind;Q=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`;
 const fragment=`varying vec3 P,N,C; varying float K;varying vec2 Q;
 uniform sampler2D mirrorMap,monsoon,torchDepth;
 uniform mat4 torchVP;
 uniform float shadows;
 float visibility(vec3 position,vec3 surface){
  if(shadows<.5)return 1.;
  vec4 proj=torchVP*vec4(position+surface*.015,1.);
  if(proj.w<.18)return 1.;
  vec3 st=proj.xyz/proj.w*.5+.5;
  if(st.z>1.||max(abs(st.x-.5),abs(st.y-.5))>.498)return 1.;
  float sum=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   float depth=texture2D(torchDepth,st.xy+vec2(float(i),float(j))/768.).r;
   sum+=step(st.z-.00018,depth);
  }
  return .08+.92*sum/9.;
 }
 uniform mat4 mirrorVP;
 uniform float mirrorOn;
 uniform sampler2D tile, plaster, corrosion, wood, brick, redtile, signMap, shade;
 uniform vec3 eyeDir;
 uniform vec3 others[3],beams[3];
 uniform float torch,tick,power,black,grain,storm,alarm;
 float sat(float x){return clamp(x,0.,1.);}
 float noise(vec2 t){return fract(52.982*fract(dot(t,vec2(.06711056,.00583715))));}
 // Staggered rain trails over a second wing across the courtyard.
 vec3 windowLight(vec2 uv,vec2 ray){
  // Project the rainy pane onto the opposite wing, 14 metres away.
  vec2 site=uv+14.*ray+vec2(0.,12.8);
  vec2 cell=site/vec2(3.45,3.2)+vec2(.5,0.);
  vec2 id=floor(cell),inset=abs(fract(cell)-.5);
  float pane=noise(id);
  vec3 sky=mix(vec3(.05,.12,.17),vec3(.26,.45,.55),smoothstep(16.,34.,site.y));
  vec3 view=sky;
  if(abs(id.x)<=4. && id.y>=0. && id.y<6.){
   float glass=(1.-smoothstep(.29,.31,max(inset.x,inset.y)))*step(.013,inset.x);
   vec3 glow=id==vec2(0.,4.)?vec3(.92,.21,.065):vec3(.91,.65,.32)*step(.71,pane);
   view=vec3(.095,.15,.17)+glass*(glow-vec3(.04));
   if(inset.y>.44||inset.x>.46||abs(fract(cell.y)-.35)<.016)view*=.42;
  }
  if((abs(site.x)<16. && site.y>=19.2 && site.y<20.2) ||
     (abs(site.x-6.)<1.8 && site.y>=20.2 && site.y<23.) ||
     (abs(site.x+9.)<2.5 && site.y>=20.2 && site.y<22.6))view=vec3(.042,.069,.078);
  if(site.y<0.)view=vec3(.04,.08,.09);
  float column=uv.x*64.+uv.y*.7;
  float seed=noise(vec2(floor(column),.78));
  float drop=fract(uv.y*1.4+seed*13.+tick*(.33+2.4*seed));
  float streak=(1.-smoothstep(.035,.18,abs(fract(column)-.5)))*(1.-smoothstep(.0,.32,drop));
  return view+vec3(.21,.42,.53)*(.24+streak+storm*1.45);
 }
 float cone(vec3 v,vec3 f){
  float d=dot(v,f);
  return smoothstep(.888,.987,d)*.18+smoothstep(.95,.972,d)*.49+.36*smoothstep(.967,1.,d)+.12*smoothstep(.67,.968,d);
 }
 vec3 beam(vec3 n,vec3 v,vec3 f,float mag){
  float l=length(v);vec3 ray=v/max(.001,l);
  return vec3(1.,.938,.798)*mag*cone(ray,f)*(.18+.82*max(0.,-dot(ray,n)))/(1.+l*l*.033);
 }
 void main(){
  vec3 v=P-cameraPosition;
  float l=length(v);vec3 dir=v/max(.0001,l);vec3 n=normalize(N);
  vec2 uv=abs(n.y)>.6?P.xz:abs(n.x)>.5?P.zy:P.xy;
  float k=floor(K+.5), speck=noise(gl_FragCoord.xy+mod(tick,10.));
  vec3 surf=C;float dirt=.5;float wet=0.;
  if(k>=20.){
    float y=mod(P.y+.02,3.6);
    vec4 stain=texture2D(monsoon,uv*.16);
    vec3 texel=texture2D(brick,uv*.29).rgb;
    if(k==21.)texel=texture2D(tile,uv*.32).rgb;
    if(k==22.)texel=texture2D(wood,uv*.43).rgb;
    vec3 pigment=surf*(.46+texel)*(.74+.47*stain.a);
    if(k==20.&&y<1.19&&abs(n.y)<.5)pigment*=.63;
    vec3 offset=vec3(floor(P.x/5.+.5)*5.-P.x,3.05-y,floor(P.z/5.+.5)*5.-P.z);
    float falloff=1./(1.+.32*dot(offset,offset));
    vec3 pool=vec3(.72,.85,1.)*(.23+.84*sat(dot(n,normalize(offset))))*falloff;
    vec3 lit=vec3(.17,.25,.36)+pool*1.45+storm*.5;
    lit+=beam(n,v,eyeDir,torch*1.25);
    for(int i=0;i<3;i++)lit+=beam(n,P-others[i],beams[i],.68);
    vec3 result=k==23.?C*1.12:pigment*lit;
    if(k==24.){
      vec2 viewRay=dir.zy/max(.15,abs(dir.x));
      result=windowLight(vec2(P.z,P.y),viewRay)+vec3(.08,.13,.19);
    }
    if(k==21.){
      vec3 filmNormal=normalize(n+vec3(stain.r-.5,0.,stain.g-.5)*.23);
      float gloss=pow(sat(dot(reflect(dir,filmNormal),normalize(offset))),28.);
      result+=vec3(.23,.36,.55)*(falloff*stain.b+gloss*.73);
      if(P.y< -14. && P.z< -11.){
        float lamp=length(vec2(P.x,P.z+23.));
        result+=vec3(.64,.32,.086)*exp(-.82*lamp);
        vec2 delta=vec2(abs(P.x)-7.,abs(P.z+23.)-5.);
        result+=vec3(.95,.56,.22)*(.22+stain.b)/(1.+dot(delta,delta)*.48);
      }
    }
    result=mix(result,vec3(.13,.22,.33),1.-exp(-max(l-2.,0.)*.046));
    gl_FragColor=vec4(result+grain*(speck-.5)*.026,1.);
    return;
  }
  if(k==1.||k==8.){
    vec3 s=k==1.?texture2D(tile,uv*.38).rgb:texture2D(redtile,uv*.39).rgb;
    dirt=s.g;surf*=s*(k==1.?2.13:2.5);
    vec4 film=texture2D(monsoon,uv*.152);
    wet=.18+.8*smoothstep(.42,.7,film.b);
    n=normalize(n+vec3(film.r-.5,0.,film.g-.5)*mix(.34,.045,wet));
    surf*=1.09-.39*wet;
  }else if(k==2.){
    vec3 s=texture2D(plaster,uv*.31).rgb;
    vec3 m=texture2D(brick,uv*.25).rgb;
    float p=smoothstep(.035,.138,abs(s.r-s.g));
    float wipe=smoothstep(.28,.53,m.g+(.5-s.g)*.65);
    vec3 tone=P.y<1.235?C:vec3(.77,.72,.599);
    surf=mix(vec3(.33,.30,.28),tone,p)*(.22+1.25*s.g+.55*m.g);
    surf*=.69+.36*wipe;
    surf*=.68+.32*smoothstep(.12,.72,min(P.y,3.32-P.y));
    vec4 lime=texture2D(monsoon,uv*.159+floor(abs(n.xz)+.3)*.31);
    float damp=smoothstep(.47,.86,lime.a+.18*smoothstep(2.4,3.3,P.y));
    surf*=mix(vec3(1.04),vec3(.62,.64,.51),damp);
    vec3 tangent=abs(n.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.);
    n=normalize(n+.48*(tangent*(lime.r-.5)+vec3(0.,lime.g-.5,0.)));
    dirt=m.r;
  }else if(k==14.){
    vec2 threads=abs(fract(Q*vec2(8.,9.))-.5);
    float plaid=1.-smoothstep(.04,.07,min(threads.x,threads.y));
    float border=1.-smoothstep(.018,.023,abs(Q.x-.065));
    surf=mix(C,vec3(.88,.74,.54),.28*plaid+.64*border);
    surf*=.73+.45*texture2D(monsoon,Q*1.6).a;
  }else if(k==3.){
    surf*=texture2D(wood,uv*.45).rgb*vec3(2.35,2.65,3.5);
  }else if(k==4.||k==12.){
    vec3 s=texture2D(corrosion,uv*.45).rgb;
    surf*=vec3(pow(s.g,1.5)*1.95);
    surf=mix(surf,vec3(.25,.15,.093),.6*smoothstep(.10,.23,s.r-s.b));
  }else if(k==5.){
    surf*=texture2D(brick,uv*.27).rgb*1.32;
  }else if(k==7.||k==9.){
    surf=texture2D(signMap,Q).rgb;
  }else if(k==11.){
    surf*=.85+.12*noise(uv*202.)+.12*texture2D(corrosion,uv*.38).g;
  }
  float ax=abs(P.x),y=P.y,z=P.z;
  float bay=clamp(floor(z/6.+.5),-1.,1.)*6.;
  float dz=z-bay;
  float nearWall=abs(2.-ax);
  bool hall=ax<2.09&&z> -11.02;
  float roomX=z< -11.?0.:sign(P.x)*5.65;
  float cz=z< -11.?-14.:bay;
  float edge=hall?min(nearWall,11.-abs(z)):min(3.-abs(z-cz),z< -11.?4.-ax:min(8.-ax,nearWall));
  float ao=mix(texture2D(shade,vec2((P.x+10.)/20.,1.-(P.z+18.)/30.)).r,1.,smoothstep(.0,.83,y));
  if(k==1.||k==8.)ao*=.42+.58*smoothstep(0.,.8,edge);
  if(k==2.)ao*=.75+.25*smoothstep(0.,.36,min(y,3.32-y));
  if(k==12.)ao=1.;
  float cycle=sin(tick*2.4)+sin(tick*6.3+1.2);
  float flicker=1.-.39*smoothstep(1.75,1.99,cycle);
  vec3 ambient=vec3(.096,.135,.154)*(.96+.18*n.y)+vec3(.061,.054,.041)*power;
  vec3 light=ambient;
  vec3 F=vec3(0.);
  vec3 L=vec3(0.);
  if(hall){
    float lampZ=clamp(floor((z+2.15)/5.5+.5)*5.5-2.15,-7.65,8.85);
    vec3 tl=vec3(0.,3.08,lampZ)-P;
    float rr=length(tl);
    vec3 tint=lampZ>0.?vec3(.57,.95,.98):vec3(.46,.79,.8);
    if(lampZ< -6.)tint=vec3(1.,.13,.055);
    float intensity=.54+.32*power;
    float pulse=alarm*(.64+.24*sin(tick*4.6));
    tint=mix(tint,vec3(1.32,.19,.055),pulse);
    if(lampZ>1.&&lampZ<6.)intensity*=flicker;
    light+=tint*(.14+.86*sat(dot(n,normalize(tl))))*intensity*2.65/(1.+.34*rr*rr);
    vec3 e=vec3(0.,2.74,-10.61)-P;
    light+=vec3(1.46,.125,.045)*(.26+.74*sat(dot(n,normalize(e))))/(1.+.28*dot(e,e));
    float halo=exp(-1.15*abs(dz)) * exp(-1.15*nearWall);
    light+=halo*(P.x<0.?vec3(.46,.48,.42):vec3(.32,.42,.48));
    if(wet>.1){
      vec3 ref=reflect(dir,n);float rz=P.z+ref.z*3.14/max(.035,ref.y);
      float glowX=abs(P.x+ref.x*3.14/max(.035,ref.y))+abs(dirt-.34)*1.7;
      float rzErr=abs(mod(rz+4.9,5.5)-2.75);
      float refl=(.13+.87*smoothstep(.13,.52,dirt))*exp(-.77*glowX);
      // Broken strips of light in wet tiles follow the alarm and failing fixture.
      vec3 reflected=mix(rz< -6.?vec3(1.,.09,.027):vec3(.36,.85,1.),vec3(1.32,.19,.055),pulse);
      float tube=(1.-smoothstep(.02,.16,rzErr))*(1.-smoothstep(.42,.85,glowX));
      float supply=rz>1.&&rz<6.?flicker:1.;
      F+=reflected*refl*supply*(.095+.48*exp(-1.25*rzErr)+.52*tube);
      F+=vec3(.39,.028,.012)*exp(-.61*abs(P.x*2.+(dirt-.36)*1.5))*(1.-smoothstep(-8.,1.,z))*refl;
    }
  }else{
    vec3 w=vec3(sign(P.x)*7.86,2.14,cz)-P;
    if(z< -11.)w=vec3(0.,2.2,-16.78)-P;
    vec3 t=vec3(roomX,2.84,cz-.45)-P;
    vec3 h=(P.x<0.&&cz> -10.)?vec3(1.,.66,.35):vec3(.55,.91,.79);
    if(cz< -11.)h=vec3(1.,.52,.21);
    light+=h*(.17+sat(dot(n,normalize(t))))*(1.37+power*.69)/(1.+dot(t,t)*.25);
    light+=vec3(.4,.83,1.26)*(.21+sat(dot(n,normalize(w))))/(1.+dot(w,w)*.19);
    // Project the barred window across the floor towards the doorway.
    float across=z< -11.?P.x:z-cz;
    float depth=z< -11.?17.+z:8.-ax;
    float slit=across+.25*depth;
    float bars=smoothstep(.03,.14,abs(fract(slit*4.72)-.5));
    float shaft=(1.-smoothstep(1.19,1.47,abs(slit)))*(1.-smoothstep(2.,6.,depth));
    light+=vec3(.32,.69,1.)*(.25+storm)*shaft*(.18+.82*bars)*max(0.,n.y);
    light+=vec3(.37,.59,.72)*storm/(1.+.12*dot(w,w));
    if(wet>.1)F+=vec3(.043,.14,.215)*exp(-abs(across)*.95)*smoothstep(.12,.42,dirt);
  }
  if(wet>.1 && mirrorOn>.5){
    vec4 proj=mirrorVP*vec4(P,1.);
    vec2 at=proj.xy/proj.w*.5+.5+n.xz*.09;
    float grazing=pow(1.-sat(dot(-dir,n)),2.);
    vec3 reflection=texture2D(mirrorMap,at,1.8-wet).rgb;
    F=F*.45+reflection*(.36+.93*grazing)*wet;
  }
  // Warm reading lamps and pools of light beneath the corridor tubes.
  if(!hall && z> -9.){
    vec3 bulb=vec3(sign(P.x)*6.56,1.29,cz+.632)-P;
    light+=vec3(1.,.49,.14)*(.17+sat(dot(n,normalize(bulb))))*2./(1.+5.*dot(bulb,bulb));
  }
  float nonred=smoothstep(-9.7,-4.,z);
  light*=mix(.86,.49,nonred)+.30*power;
  F*=.91;
  float powerAtPoint=beam(n,v,eyeDir,1.72*torch).r;
  if(powerAtPoint>.001)L+=vec3(1.,.938,.798)*powerAtPoint*visibility(P,normalize(N));
  for(int i=0;i<3;i++){
    vec3 d=P-others[i];
    if(dot(d,d)<100.)L+=beam(n,d,beams[i],.84);
  }
  float shine=sat(dot(reflect(dir,n),eyeDir*-1.));
  vec3 color=surf*(light+L)*ao+(F*ao)+vec3(.21)*pow(shine,24.)*L*(k==4.?.9:.08);
  if(k==17.){
    // Narrow highlights along the hair fibres. Use the tube circumference for strand spacing.
    float fibre=noise(vec2(floor(Q.y*82.),floor(Q.x*2.)));
    float gloss=pow(sat(dot(n,normalize(vec3(-.4,.78,.45)-dir))),8.);
    color=color*(.75+.38*fibre)+vec3(.049,.043,.042)*gloss*(.28+fibre)
          +vec3(.038,.076,.095)*pow(1.-sat(dot(-dir,n)),3.);
  }
  if(k==15.||k==16.||k==11.){
    float rim=pow(1.-sat(dot(-dir,n)),3.);
    float bounce=sat(dot(n,normalize(vec3(-.54,.57,.46))));
    color+=surf*vec3(.21,.23,.29)*bounce+vec3(.085,.135,.18)*rim*(.5+.5*power);
    color*=k==11.?.82:.72;
    if(k==15.||k==16.){
      color*=.966+.064*noise(Q*172.);
      if(k==16.){
        vec2 eye=vec2(abs(Q.x)-.31,Q.y-7.28);
        float socket=exp(-dot(eye*vec2(4.,6.),eye*vec2(4.,6.)));
        float lid=abs(eye.y-.106+eye.x*eye.x*1.95);
        float crease=(1.-smoothstep(.001,.02,lid))*socket;
        float mouth=length((Q-vec2(0.,6.63))*vec2(3.9,12.5));
        float lip=1.-smoothstep(.49,1.07,mouth);
        float grain=noise(floor(Q*85.))-.5;
        color*=1.-vec3(.33,.41,.37)*crease-vec3(.035,.18,.10)*lip;
        color+=grain*.047*color;
        color*=1.-.23*smoothstep(7.52,7.96,Q.y);
      }
      if(K>16.125){
        vec2 cell=Q*29.;
        float seed=noise(floor(cell));
        float band=1.-smoothstep(.04,.17,abs(Q.y-7.06));
        float dotMask=1.-smoothstep(.12,.32,length(fract(cell)-.5));
        color*=1.-vec3(.24,.38,.42)*band*dotMask*step(.69,seed)*(1.-smoothstep(.46,.62,abs(Q.x)));
      }
      color+=vec3(.08,.052,.034)*pow(shine,12.)*L;
    }
  }
  if(k==6.)color=surf*1.45;
  if(k==4.){
    float rim=pow(1.-sat(dot(-dir,n)),3.);
    color+=vec3(.095,.14,.16)*rim*(.42+.58*torch);
  }
  if(k==12.){
    vec3 localN=normalize(mat3(viewMatrix)*n);
    float soft=sat(dot(localN,normalize(vec3(-.43,.75,.45))));
    float glint=pow(sat(dot(localN,normalize(vec3(-.28,.88,.36)))),24.);
    color=C*(vec3(.14,.175,.19)+light*.27+soft*.79)+vec3(.29,.36,.39)*glint;
    color+=vec3(.07,.105,.12)*pow(1.-sat(dot(-dir,n)),3.);
  }
  if(k==9.)color=surf*(.69+.48*light);
  if(k==10.)color=surf*(.44+1.18*light+L);
  if(k==13.)color=windowLight(uv,(abs(n.x)>.5?dir.zy:dir.xy)/max(.12,abs(dot(n,dir))));
  float fog=1.-exp(-max(l-2.,0.)*.034);
  color=mix(color,vec3(.092,.16,.24),fog);
  if(hall && k!=12.){
    // Integrate soft luminous haze along the camera ray up to the first surface.
    for(int i=0;i<4;i++){
      vec3 source=vec3(0.,2.94,8.85-5.5*float(i))-cameraPosition;
      vec3 gap=source-dir*clamp(dot(dir,source),0.,l);
      gap*=vec3(.85,1.65,1.7);
      color+=(i==3?vec3(.88,.085,.028):vec3(.16,.32,.34))*exp(-2.35*dot(gap,gap));
    }
  }
  color=color/(.835+.31*color);
  color*=vec3(1.02,1.015,.99);
  color+=grain*(speck-.5)*.024;
  gl_FragColor=vec4(color*(1.-black),1.);
 }`;
 // Mirror the visible geometry across floor level. Only batch meshes use layer 1.
 // A small, unlit pass preserves the silhouettes of moving guests, doors and fans.
 const mirrorCam=new T.PerspectiveCamera(),look=new V(),mirrorMatrix=new T.Matrix4();
 let poolTarget,mirrorMaterial;
 function reflections(enabled){
  shader.mirrorOn.value=enabled?1:0;
  if(!enabled)return;
  if(!poolTarget){
   poolTarget=new T.WebGLRenderTarget(512,288,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
   mirrorCam.layers.set(1);
   mirrorMaterial=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:`
    varying vec3 P,C; varying float K;
    void main(){
     if(P.y<.012)discard;
     float k=floor(K+.5);
     vec3 c=C*.17;
     if(k==6.)c=C*1.65;
     if(k==13.)c=vec3(.34,.64,.81);
     gl_FragColor=vec4(c,1.);
    }`});
  }
  mirrorCam.position.copy(cam.position);mirrorCam.position.y*=-1;
  cam.getWorldDirection(look);look.y*=-1;
  mirrorCam.up.set(0,1,0).applyQuaternion(cam.quaternion);mirrorCam.up.y*=-1;
  mirrorCam.lookAt(look.add(mirrorCam.position));
  mirrorCam.projectionMatrix.copy(cam.projectionMatrix);
  mirrorCam.updateMatrixWorld();
  mirrorMatrix.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
  scene.overrideMaterial=mirrorMaterial;
  renderer.setRenderTarget(poolTarget);
  renderer.render(scene,mirrorCam);
  renderer.setRenderTarget(null);
  scene.overrideMaterial=null;
  shader.mirrorMap.value=poolTarget.texture;
 }
 // Offset the light from the lens so cast shadows are visible to the player.
 const lampCam=new T.PerspectiveCamera(74,1,.1,14),lampMatrix=new T.Matrix4();
 let lampTarget,depthMaterial;
 function flashlightShadows(enabled){
  enabled=enabled && renderer.capabilities.isWebGL2;
  shader.shadows.value=enabled?1:0;
  if(!enabled)return;
  if(!lampTarget){
   lampCam.layers.set(1);
   lampTarget=new T.WebGLRenderTarget(768,768);
   lampTarget.depthTexture=new T.DepthTexture(768,768,T.UnsignedIntType);
   depthMaterial=new T.MeshDepthMaterial({colorWrite:false,side:T.DoubleSide});
  }
  lampCam.position.set(.19,-.15,-.08).applyQuaternion(cam.quaternion).add(cam.position);
  lampCam.quaternion.copy(cam.quaternion);
  lampCam.updateMatrixWorld();
  lampMatrix.multiplyMatrices(lampCam.projectionMatrix,lampCam.matrixWorldInverse);
  scene.overrideMaterial=depthMaterial;
  renderer.setRenderTarget(lampTarget);
  renderer.render(scene,lampCam);
  renderer.setRenderTarget(null);
  scene.overrideMaterial=null;
  shader.torchDepth.value=lampTarget.depthTexture;
 }
 const stores=['tile','plaster','corrosion','wood','brick','redtile','monsoon'];
 function init(){
  renderer=new T.WebGLRenderer({canvas:document.getElementById('view'),antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.setClearColor(0x091317);
  const loader=new T.TextureLoader();
  const files=['fl','peeling_painted_wall','blue_plaster_weathered','wood_table_worn','damaged_plaster','dirty_tiles','monsoon'];
  for(let i=0;i<files.length;i++){
   const t=loader.load('./'+files[i]+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
   shader[stores[i]]={value:t}
  }
  const vec3s=()=>[new V(0,-30,0),new V(0,-30,0),new V(0,-30,0)];
  Object.assign(shader,{torchDepth:{value:null},torchVP:{value:lampMatrix},shadows:{value:0},mirrorMap:{value:null},mirrorVP:{value:mirrorMatrix},mirrorOn:{value:0},shade:{value:tex(shadow)},signMap:{value:tex(atlas)},tick:{value:0},storm:{value:0},alarm:{value:0},power:{value:0},black:{value:0},torch:{value:1},grain:{value:1},eyeDir:{value:new V()},others:{value:vec3s()},beams:{value:vec3s()}});
  mat=new T.ShaderMaterial({uniforms:shader,vertexShader:vertex,fragmentShader:fragment});
  H.dust=beamDust();
  return renderer;
 }
 // One point batch. Only near-camera motes inside the flashlight contribute.
 function beamDust(){
  const positions=[];
  for(let i=0;i<620;i++)positions.push(Math.random()*12-6,Math.random()*3.25,Math.random()*12-6);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const material=new T.ShaderMaterial({
   uniforms:{tick:shader.tick,torch:shader.torch,eyeDir:shader.eyeDir,black:shader.black},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    uniform float tick,torch,black;
    uniform vec3 eyeDir;
    varying float alpha;
    void main(){
     vec3 world=position;
     world.xz+=.11*sin(tick*.62+position.zx*4.);
     world.y=mod(world.y-tick*.056,3.25);
     world.xz+=12.*floor((cameraPosition.xz-world.xz+6.)/12.);
     vec3 ray=world-cameraPosition;
     float d=length(ray);
     alpha=.48*torch*(1.-black)*smoothstep(.91,.99,dot(normalize(ray),eyeDir))
         *smoothstep(.25,1.,d)*(1.-smoothstep(2.,5.5,d));
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
     gl_PointSize=clamp(3.2/max(d,.01),1.,3.);
    }`,
   fragmentShader:`
    varying float alpha;
    void main(){
     gl_FragColor=vec4(1.,.91,.73,alpha*(1.-smoothstep(.08,.51,length(gl_PointCoord-.5))));
    }`
  });
  const dust=new T.Points(geometry,material);
  dust.frustumCulled=false;
  scene.add(dust);
  return dust;
 }
 const bloom=canvas(128),gradient=bloom.createRadialGradient(64,64,0,64,64,64);
 for(let [pos,col] of [[0,'#fff'],[.09,'#ffffffb0'],[.27,'#ffffff55'],[.65,'#ffffff12'],[1,'#ffffff00']])gradient.addColorStop(pos,col);
 bloom.fillStyle=gradient;bloom.fillRect(0,0,128,128);
 const halo=tex(bloom);
 function glow(x,y,z,c,w,h,alpha=.5,parent=scene){
  const spr=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,opacity:alpha,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  spr.position.set(x,y,z);spr.scale.set(w,h,1);parent.add(spr);return spr
 }
 function canSee(a,b,c,d){
  for(let [x1,z1,x2,z2] of walls){
   let dx=c-a||1e-6,dz=d-b||1e-6;
   let l=(x1-a)/dx,r=(x2-a)/dx,t=(z1-b)/dz,g=(z2-b)/dz;
   if(Math.max(0,Math.min(l,r),Math.min(t,g))<Math.min(1,Math.max(l,r),Math.max(t,g)))return false
  }return true;
 }
 return {T,V,PI,scene,cam,shader,Batch,canvas,init,rect,rand,solids,walls,doors,lights,fuses,glow,updateAtlas,flashlightShadows,reflections,fans,canSee,tex};
})();

