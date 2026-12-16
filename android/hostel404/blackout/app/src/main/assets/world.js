
'use strict';
const mapRooms=[
 {n:401,title:'Red dorm',x:-5,z:6},{n:405,title:'Laundry',x:5,z:6},
 {n:402,title:'Study dorm',x:-5,z:0},{n:406,title:'Washroom',x:5,z:0},
 {n:403,title:'Quiet dorm',x:-5,z:-6},{n:407,title:'Mess hall',x:5,z:-6}
];
const hidingSpots=[
 [-5.41,3.84,'bedding'],[-2.87,8.51,'locker'],[-6.83,5.38,'bag'],[-6.83,6.42,'drawer'],
 [-4.51,.11,'bag'],[-6.83,.42,'drawer'],[-5.41,-2.16,'bedding'],[-2.87,-2.51,'locker'],
 [-5.41,-8.16,'bedding'],[-2.87,-3.49,'locker'],[-6.83,-6.62,'bag'],[-6.83,-5.58,'drawer']
];
const bedRows=[3.84,8.16,-2.16,-8.16,-3.84];
function buildHostel(){
 const {T,V,PI,scene,shader,Batch,canvas,rect,rand,doors,lights,fuses,glow,fans}=H;
 const brass=0xbb9048,metal=0x363f3c,shadow=0x182224,steel=0x8e9791,ivory=0xc6c1aa,rust=0x75452e,teal=0x305854;
 let G=new Batch();
 function wall(x,z,w,d,color=teal,k=2){
  G.box(x,1.65,z,w,3.3,d,color,k);rect(x,z,w,d,true);
  G.box(x,.075,z,w+.039,.15,d+.039,0x292c26,4);
  G.box(x,1.23,z,w+.027,.039,d+.027,0x213b37,4);
  G.box(x,3.18,z,w+.075,.21,d+.075,0x777966,5);
 }
 function post(x,z){
  G.box(x,1.6,z,.23,3.2,.35,0x294b4a,2);
  G.box(x,.19,z,.265,.38,.411,0x39423c,5);
  G.box(x,3.03,z,.32,.3,.425,0x8b8c7b,5);rect(x,z,.24,.37)
 }
 function fluorescent(x,z,y,red=false,dir=0,fault=false){
  const c=red?0xff3922:0xc7fffa;
  G.box(x,y+.05,z,1.37,.09,.18,metal,4,dir);
  for(let a of [-1,1]){
   G.box(x+(dir?a*.04:0),y-.012,z+(dir?0:a*.04),1.23,.041,.032,c,6,dir)
  }
  for(let a of [-1,1])G.rod(x+(dir?0:a*.62),y+(3.3-y)*.5,z+(dir?a*.62:0),.012,3.3-y,metal);
  let s=glow(x,y-.046,z,c,2.85,.89,red?.48:.28);
  if(fault)lights.push(s);
 }
 function door(s,c,i,number,name){
  const x=s*2,a=-s*PI/2;
  for(let side of [-1,1])G.box(x,1.25,c+side*.811,.31,2.51,.112,0x643927,3);
  G.box(x,2.47,c,.33,.14,1.74,0x693b24,3);
  G.box(x,2.92,c,.21,.76,1.73,teal,2);
  G.box(x,.018,c,.28,.036,1.6,0x878873,4);
  G.label(String(number),x-s*.173,2.67,c,.58,.224,a,'#1a2b29','#ffe6ad','bold',0,1);
  G.label(name.toUpperCase(),x-s*.118,1.77,c+1.49,1.05,.24,a,'#203331','#f4e7c8');
  G.box(x-s*.129,1.32,c+1.04,.072,.203,.15,ivory,4);
  G.box(x-s*.172,1.34,c+1.04,.033,.081,.042,shadow);
  // Graded brass hinges, face plates and paired peephole rings.
  let P=new Batch();
  for(const y of [.26,1.16,2.13])P.rod(.046,y,.741,.023,.19,brass,4);
  for(const face of [-1,1]){
   P.rod(.077*face,1.58,0,.046,.027,brass,4,0,PI/2);
   P.rod(.093*face,1.58,0,.026,.012,shadow,4,0,PI/2);
   P.box(.077*face,.21,0,.02,.26,1.38,0x59574a,4);
  }
  P.box(0,1.19,0,.095,2.38,1.5,0x956747,3);
  for(let sign of [-1,1]){
   for(let y of [.59,1.65]){
    P.box(sign*.054,y,0,.03,.87,1.175,0x845637,3);
    for(let j of [-1,1]){
     P.box(sign*.071,y,j*.574,.026,.83,.03,0x614328,3);
     P.box(sign*.071,y+j*.43,0,.026,.045,1.175,0x754425,3)
    }
   }
   P.box(sign*.061,1.05,-.63,.04,.225,.084,0xa48c59,4);
   P.ball(sign*.13,1.06,-.63,.069,.053,.053,0xceb381,4);
  }
  if(s>0){
   P.box(-.118,1.34,0,.054,.245,1.52,0x423c36,4);
   P.label('LOCKED',-.153,1.34,0,.84,.172,-PI/2,'#672719','#f0e3bc');
  }
  let panel=P.build();panel.position.set(x,0,c+(s>0?0:1.49));doors.push({x,z:c,panel,t:s>0?0:1,locked:s>0})
 }
 // Deform a grid in metres so blankets roll over the sides of the mattresses.
 function blanket(x,y,z,color){
  const cloth=new T.PlaneGeometry(1,1,36,32);
  const pos=cloth.attributes.position;
  for(let i=0;i<pos.count;i++){
   const u=pos.getX(i),v=-pos.getY(i),a=u*1.32;
   const drop=Math.max(0,Math.abs(v)-.34);
   const fold=Math.sin(32*a+5*v+z)+.4*Math.sin(53*a-8*v+y);
   const ripple=.016*fold+.022*Math.cos(v*14+4*u+y);
   pos.setXYZ(i,a+.018*Math.sin(v*12+y),ripple+.046*Math.exp(-430*(u+.436)**2)-drop*1.48,
    Math.sign(v)*(Math.min(.34,Math.abs(v))*1.47+drop*(.15+.095*fold)));
  }
  cloth.computeVertexNormals();
  G.form(cloth,x,y,z,1,1,1,color,14);
 }
 function curtains(x,z,side){
  G.rod(x,2.99,z,.024,3.48,steel,4,PI/2);
  for(const end of [-1,1]){
   const drape=new T.PlaneGeometry(1,1,26,20),pos=drape.attributes.position;
   for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=.5-pos.getY(i);
    const fold=Math.sin(u*29+v*1.6+z);
    const tie=Math.sin(v*2.7);
    pos.setXYZ(i,-side*(.071*fold+.08*v*v),-2.49*v+.043*fold*v,
     end*(1.22+.23*tie)+side*u*(.89-.54*tie));
   }
   drape.computeVertexNormals();
   G.form(drape,x,2.956,z,1,1,1,0x6c8983,14);
   for(let i=-3;i<=3;i++)G.rod(x,2.977,z+end*1.22+i*.128,.043,.024,brass,4,PI/2);
  }
 }
 function flask(x,y,z){
  G.rod(x,y+.122,z,.052,.235,0x285365,4);
  G.rod(x,y+.252,z,.045,.033,steel,4);
  G.rod(x,y+.282,z,.035,.035,shadow,4);
  for(const h of [.034,.057,.2])G.rod(x,y+h,z,.054,.009,0xb0a57b,4);
 }
 function suitcase(x,z,c){
  G.box(x,.17,z,.73,.3,.46,c,3);
  for(const u of [-1,1]){
   G.box(x+u*.235,.172,z,.052,.314,.475,0x302522,4);
   G.box(x+u*.24,.177,z+.244,.063,.068,.024,brass,4);
  }
  G.box(x,.17,z,.745,.018,.469,metal,4);
  G.line([[x-.092,.165,z+.235],[x-.084,.157,z+.286],[x+.084,.157,z+.286],[x+.092,.165,z+.235]],.013,shadow);
 }
 function bed(x,z,bunk=true){
  rect(x,z,2.25,1.02);
  if(bunk)suitcase(x-.19,z,0x693f29);
  for(let u of [-1,1])for(let v of [-1,1]){
   G.rod(x+u*1.064,bunk?1.1:.55,z+v*.478,.035,bunk?2.2:1.1,metal,4);
   G.ball(x+u*1.064,bunk?2.21:1.105,z+v*.478,.04,.04,.04,steel)
  }
  for(let base of (bunk?[.43,1.63]:[.52])){
   G.box(x,base,z,2.19,.091,1,metal,4);
   G.box(x,base+.116,z,2.1,.151,.935,0xddd4bc,11);
   G.ball(x-.76,base+.248,z,.266,.098,.366,ivory,11);
   blanket(x+.33,base+.235,z,bunk?(base>1?0x975336:0x32566b):0x397377);
   for(let u of [-1,1]){
    G.box(x+u*1.064,base+.4,z,.044,.05,.98,steel,4);
    for(let q=-2;q<=2;q++)G.rod(x+u*1.064,base+.2,z+.173*q,.015,.4,steel,4);
   }
  }
  if(bunk){
   const side=z>6?-1:1;
   for(let j of [-1,1])G.rod(x+.67+.19*j,.95,z+side*.54,.023,1.9,steel,4);
   for(let j=1;j<6;j++)G.box(x+.67,j*.28,z+side*.54,.41,.03,.04,steel,4);
  }
 }
 function table(x,z,w,d,h=.84){
  G.box(x,h-.05,z,w,.10,d,0x9f8060,3);
  G.box(x,h-.145,z,w-.09,.106,d-.09,0x513c29,3);
  for(let dx of [-1,1])for(let dz of [-1,1])G.box(x+dx*(w*.5-.1),h*.46,z+dz*(d*.5-.1),.074,h*.9,.074,metal,4);
  rect(x,z,w,d)
 }
 function seat(x,z,f=1){
  for(let dx of [-1,1])for(let dz of [-1,1])G.rod(x+dx*.21,.23,z+dz*.19,.024,.46,metal,4);
  G.box(x,.46,z,.49,.056,.475,0x946f47,3);
  for(let j of [-1,1])G.rod(x+.21*j,.723,z+f*.229,.022,.48,metal,4);
  G.box(x,.837,z+f*.233,.49,.22,.03,0xa68761,3);rect(x,z,.46,.49)
 }
 function locker(x,z,f,c=0x47615c){
  G.box(x,1.04,z,.675,2.04,.62,shadow,4);
  G.box(x,1.04,z+f*.32,.643,1.96,.042,c,4);
  for(let i=0;i<5;i++)for(let y of [.24,1.68])G.box(x,y+i*.042,z+f*.346,.368,.019,.018,shadow);
  G.box(x-.203,1.08,z+f*.37,.046,.19,.065,steel,4);
  G.box(x,1.51,z+f*.35,.207,.089,.013,ivory,11);rect(x,z,.68,.65)
 }
 function papers(x,y,z,n=5){
  for(let k=0;k<n;k++){
   let px=x+(rand()-.5)*.65,pz=z+(rand()-.5)*.45;
   const yaw=rand()*2.86,level=y+.003+k*.002;
   G.box(px,level,pz,.22,.002,.3,k%2?0xd1bc91:0xdbd7bf,11,yaw);
   for(let row=0;row<8;row++){
    const v=row*.024-.103;
    G.box(px+Math.sin(yaw)*v,level+.0014,pz+Math.cos(yaw)*v,
     row===0?.111:.168-.018*(row%3),.0004,row===0?.012:.003,row===0?0x702d1c:0x665d48,0,yaw);
   }
  }
 }
 function windowBars(x,c,side){
  let a=side?PI/2:0;
  function part(y,u,w,h,d,k,mat=4){G.box(x+(side?0:u),y,c+(side?u:0),w,h,d,k,mat,a)}
  part(1.86,0,2.88,2.06,.065,metal);
  part(1.86,0,2.69,1.88,.079,0x69a1ae,13);
  for(let i=-6;i<=6;i++)part(1.86,i*.212,i%3===0?.058:.017,1.89,.128,shadow);
  for(let j=0;j<4;j++)part(.97+j*.601,0,2.65,.042,.143,metal);
  part(.817,0,3,.084,.28,steel);
  glow(x-(side*.2),1.82,c+(side?0:.2),0x76bfd1,3.2,3,.19)
 }
 function lamp(x,z){
  G.rod(x,.889,z,.13,.076,metal,4);
  G.line([[x,.91,z],[x,1.38,z],[x+.10,1.53,z],[x+.29,1.42,z]],.021,metal);
  G.form(new T.CylinderGeometry(.081,.201,.158,14),x+.29,1.38,z,1,1,1,0x536259,4);
  G.ball(x+.29,1.293,z,.13,.05,.13,0xffca75,6);
  glow(x+.29,1.24,z,0xff9b37,1.25,.89,.67)
 }
 function fan(x,z){
  G.rod(x,3.02,z,.023,.57,metal);
  G.rod(x,2.75,z,.146,.116,metal,4);
  const R=new Batch();
  for(let j=0;j<3;j++){
   const a=2*j*PI/3; R.box(.473*Math.sin(a),0,.473*Math.cos(a),.151,.028,.854,0x6f746b,4,a,.04)
  }
  const f=R.build();f.position.set(x,2.76,z);fans.push(f)
 }
 function stack(x,z,n=3){
  for(let i=0;i<n;i++){
   G.box(x,.235+i*.456,z,.687,.45,.59,0xb09062,11,.025*i);
   G.box(x,.239+i*.456,z,.111,.455,.598,0x81603d,11);
   G.box(x+.178,.255+i*.456,z+.297,.186,.108,.009,ivory,11);
  }
  rect(x,z,.68,.59)
 }
 function canvasBag(x,z){
  G.box(x,1,z,.43,.3,.31,0x534337,11);
  G.box(x,1.158,z,.44,.028,.32,0x2c231c,11);
  G.line([[x-.12,1.16,z],[x-.09,1.24,z],[x+.09,1.24,z],[x+.12,1.16,z]],.017,0x2f251c);
 }
 function noticeboard(s,z){
  const x=s*1.881;
  G.box(x,1.698,z,.083,1.058,1.86,0x77573a,3);
  for(let q of [-1,1]){
   G.box(x,1.696+q*.55,z,.128,.065,1.98,0x362415,3);
   G.box(x,1.69,z+q*.95,.126,1.1,.075,0x322a1e,3)
  }
  for(let j=0;j<13;j++){
   let y=1.39+rand()*.609,cz=z+(rand()-.5)*1.53;
   G.box(x-s*(.054+j*.002),y,cz,.009,.295,.22,[0xd3ccaa,0xa39c78,0xd4b687][j%3],11,0,rand()*.34-.17);
   for(let t=0;t<6;t++)G.box(x-s*(.061+j*.002),y-.053+t*.023,cz,.006,.006,.139*rand()+.035,0x504334)
  }
  G.label('ROLL CALL     22.00',x-s*.10,2.05,z,1.27,.24,-s*PI/2,'#382d1c','#ffdea1')
 }
 // Emergency power conduits and a maintenance box on the landing.
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const x=side*(1.81-i*.033);
   G.rod(x,2.855+i*.045,0,.014,21.8,0x3c423c,4,PI/2);
   for(let j=-5;j<=5;j++)G.rod(x,2.855+i*.045,j*2,.025,.039,steel,4,PI/2);
  }
  for(const z of [-7.65,1.41,8.25]){
   G.box(1.82*side,2.89,z,.153,.25,.29,0x434f49,4);
   G.box(1.735*side,2.89,z,.025,.218,.253,0x768278,4);
   for(let j=-2;j<=2;j++)G.box(1.716*side,2.89+j*.032,z,.018,.012,.156,shadow);
  }
 }
 G.box(0,-.084,0,4.16,.168,22.2,0x929788,1);
 G.box(0,3.35,0,4.3,.1,22.3,0x9faba0,5);
 // Stair landing and entrance keypad.
 G.box(-1.64,1.14,10.93,.53,2.28,.15,0x304144,4);
 G.box(-1.64,1.316,10.83,.37,.61,.21,metal,4);
 G.box(-1.64,1.481,10.714,.274,.089,.033,0xff5737,6);
 for(let a=-1;a<=1;a++)for(let j=0;j<4;j++)G.box(-1.64+a*.095,1.37-j*.09,10.708,.068,.055,.036,ivory,4);
 glow(-1.64,1.48,10.67,0xff4422,.62,.42,.38);
 for(let s of [-1,1]){
  for(let z of [-10.07,10.07])wall(2*s,z,.2,2,teal);
  for(let z of [-3,3])wall(2*s,z,.2,4.4,teal);
  for(let z of [-8,8])wall(2*s,z,.2,2.41,teal);
  for(let z of [-9,-3,3,9])post(1.868*s,z);
  for(let x of [1.46,1.68]){
   G.rod(s*x,3.014,0,x>1.5?.046:.083,21.92,x>1.5?metal:rust,4,PI/2);
   for(let j=-5;j<=5;j++)G.rod(s*x,3.014,j*2,.098,.062,0x403530,4,PI/2);
  }
  for(let z of [-9,-3,3,9])wall(5.05*s,z,6.08,.155,teal);
  wall(8.04*s,0,.148,18.16,teal);
  wall(1.49*s,-11.02,1.06,.183,teal);
 }
 for(let z of [-9,-3,3,9]){
  G.box(0,3.174,z,3.94,.25,.35,0x68746a,5);
  for(let j=0;j<2;j++)G.line([[-1.67,3.08,z],[ -.42,2.79-j*.09,z+.34],[.61,2.72-j*.16,z+j*.29],[1.74,3.06,z]],.012,shadow);
 }
 for(let i=0;i<4;i++)fluorescent(0,8.85-i*5.5,3.035,i===3,0,i===1);
 for(let z of [-4.6,1.8,7.3])papers(rand()*2-1,.006,z,6);
 noticeboard(-1,2.79);noticeboard(1,-3.72);
 stack(1.46,4.25,2);stack(1.46,3.58,1);stack(-1.47,-4.33,1);
 G.box(-1.82,1.54,7.92,.155,.84,.631,0x7d2a21,4);
 G.label('D   /   04',-1.733,1.77,7.92,.54,.164,PI/2,'#822516','#ffecca');
 for(let j=0;j<7;j++)G.box(-1.731,1.36+j*.035,7.92,.022,.016,.369,shadow);
 G.rod(-1.814,2.22,7.92,.029,.55,metal,4);
 G.label('BLOCK   D   /   04',1.869,1.793,2.36,1.46,.35,-PI/2,'#d1c491','#1d382f');
 G.label('SILENCE   PLEASE',-1.877,1.813,-2.02,1.38,.33,PI/2,'#7d261d','#fff9d8');
 G.label('DON’T LET IT SEE YOU',1.855,1.79,-8.059,1.68,.46,-PI/2,'#592618','#ecd7ad','ink');
 for(let i=0;i<mapRooms.length;i++){
  const m=mapRooms[i],x=m.x,c=m.z,s=Math.sign(x);
  door(s,c,i,m.n,m.title)
 }
 G.box(0,2.91,-11,.0+2.15,.845,.184,0x265358,2);
 for(let a of [-1,1])G.box(.966*a,1.247,-11,.101,2.5,.32,0x262523,4);
 G.box(0,2.45,-11,2.02,.13,.3,0x30251c,3);
 G.label('404',0,2.673,-10.88,.682,.266,0,'#191810','#ffbe90','bold',0,1);
 G.box(0,2.931,-10.84,.64,.145,.164,0xff3621,6);
 glow(0,2.928,-10.686,0xff1e11,2.77,1.84,1);
 const P=new Batch();P.box(0,1.21,0,1.88,2.42,.091,0x794537,3);
 for(let i=0;i<4;i++)P.box(i%2===0?-.43:.43,i<2?.625:1.765,.007,.75,1.017,.109,0x945439,3);
 P.label('KEEP OUT',0,1.63,.069,1.15,.288,0,'#681a13','#fff2cc','bold');
 P.ball(.766,1.15,.109,.07,.063,.068,0xbe9a57,4);
 H.sealed=P.build();H.sealed.position.set(0,0,-11);
 G.box(1.455,1.527,-10.782,.6,.85,.211,0x445453,4);
 G.box(1.455,1.515,-10.661,.51,.72,.036,shadow);
 for(let a of [-1,0,1]){
  G.box(1.455+a*.14,1.488,-10.619,.108,.295,.082,0x716e54,4);
  G.box(1.455+a*.14,1.735,-10.62,.065,.04,.024,0xff7137,6);
 }
 // Second machine is physically separate: on the corridor side of the locked laundry.
 G.box(1.615,.739,7.92,.55,1.47,1.16,0x684331,4);rect(1.615,7.92,.55,1.16);
 for(let i=0;i<6;i++)G.box(1.325,.31+i*.086,7.92,.026,.045,.89,shadow);
 G.label('GENERATOR',1.323,1.248,7.92,.986,.205,-PI/2,'#33221a','#e4d5b4');
 G.rod(1.268,.954,7.92,.077,.23,metal,4,0,PI/2);
 G.box(1.158,.954,7.92,.069,.083,.351,0x42291e,3);
 G.label('FUSES',1.467,2.06,-10.909,.606,.157);
 G.box(1.46,1.30,-10.54,.38,.057,.09,0x86452b,4);
 G.build();
 // One altered object in each dorm after its corresponding fuse is recovered.
 H.ledgerChanges=[];
 for(let i=0;i<3;i++){
  const L=new Batch(),z=6-i*6;
  if(i===1){
   L.box(-4.53,.862,z+.576,.83,.036,.46,0x68695d,4);
   L.rod(-4.53,.896,z+.56,.18,.045,ivory,11);
   L.rod(-4.53,.93,z+.56,.144,.024,0x965d2a,11);
  }else{
   L.box(-3.69,1.76,z-2.89,.957,1.058,.031,0xb39f7c,11);
   L.label(i?'DUTY BOOK':'CHECKED OUT',-3.69,2.103,z-2.866,.83,.138,0,'#d2be91','#4a3528');
   L.label('AARAV',-3.69,1.78,z-2.864,.685,.183,0,'#d1c09f',i?'#224132':'#692819','ink');
   L.box(-3.69,1.785,z-2.836,.772,.029,.014,i?0x263b32:0x792b1b,11,0,0,-.117);
   for(let j=0;j<3;j++)L.box(-3.69,1.428+j*.072,z-2.858,.69-.07*j,.014,.006,0x736143,11);
  }
  const change=L.build();change.visible=false;H.ledgerChanges.push(change);
 }
 for(let i=0;i<mapRooms.length;i++){
  G=new Batch();
  let {x,z}=mapRooms[i],s=Math.sign(x);
  G.box(x,-.051,z,6,.102,6,i===3?0xada598:0x8d9187,i===3?8:1);
  G.box(x,3.357,z,6.1,.114,6.06,0x9daca0,5);
  windowBars(s*7.89,z,s);
  if(i===0||i===2||i===4)curtains(s*7.59,z,s);
  if(i%2===0){
   flask(s*6.97,.84,z-.76);
   for(let k=0;k<3;k++){
    const y=.868+.056*k;
    G.box(s*7.13,y,z+.22,.326,.052,.24,[0x6e271c,0x234034,0x253047][k],11);
    G.box(s*7.13,y,z+.22,.329,.036,.23,ivory,11);
   }
  }
  fluorescent(x+s*.83,z-.39,2.961,false,PI/2);
  fan(s*3.8,z+.17);
  table(s*6.83,z,1.015,1.85);
  papers(s*6.92,.846,z-.526,4);lamp(s*6.85,z+.632);
  if(i%2===1)canvasBag(6.83,z-.62);
  if(i===0||i===4)canvasBag(-6.83,z-.62);
  {
   G.box(s*6.83,.626,z+.42,.97,.224,.65,0x6a4530,3);
   G.box(s*6.306,.64,z+.42,.06,.048,.22,metal,4);
  }
  for(let j=0;j<5;j++)papers(s*(3.19+rand()*3.32),.002,z+(rand()-.5)*3.2,2);
  if(i===0){
   // A line above the lower bunk, with a red shirt left behind.
   G.line([[-6.4,2.48,z+1.68],[-5.04,2.32,z+1.68],[-4.23,2.47,z+1.68]],.009,ivory);
   for(const a of [-1,1]){
    G.rod(-5.28+a*.183,2.328,z+1.68,.018,.109,0xb68852,3);
   }
   const shirt=new T.PlaneGeometry(.48,.61,24,22);
   const pos=shirt.attributes.position;
   for(let n=0;n<pos.count;n++){
    const u=pos.getX(n),v=pos.getY(n);
    pos.setXYZ(n,u*(1.05-.27*v),v-.018*Math.cos(28*u),.028*Math.sin(39*u+v*2));
   }
   shirt.computeVertexNormals();
   G.form(shirt,-5.28,2.026,z+1.68,1,1,1,0x90231c,11,PI);
   for(const a of [-1,1])G.box(-5.28+a*.273,1.89,z+1.68,.177,.18,.046,0x831e19,11,0,0,-a*.36);
  }
  if(i===0||i===4){
   for(let a of [-1,1])bed(-5.41,z+a*2.163,i===0);
   for(let j of [-1,1])locker(-2.87,z+2.51*j,-j);
   if(i===4){
    G.label('FIRST AID    +',-5.12,1.931,z-2.89,1.63,.47,0,'#f0e6ca','#9c261b');
    G.rod(-3.943,1.11,z-1.846,.025,2.22,steel,4);
    G.box(-3.946,2.195,z-1.845,.41,.035,.029,steel);
    G.rod(-3.82,1.96,z-1.844,.071,.318,0x9eb9ac,4)
   }
  }else if(i===2){
   bed(-5.41,z-2.16,false);locker(-2.87,z-2.51,1);
   for(let f of [1]){
    for(let j=0;j<3;j++){
     const xx=-3.27-j*1.61,zz=z+2.54*f;
     G.box(xx,1.152,zz,1.56,2.298,.416,0x503222,3);rect(xx,zz,1.57,.55);
     for(let h=0;h<5;h++){
      G.box(xx,.146+h*.432,zz-f*.25,1.6,.052,.215,0x946642,3);
      for(let b=0;b<14;b++)if(rand()>.18){
       let height=.235+rand()*.156;
       G.box(xx-.699+b*.106,.173+h*.432+height/2,zz-f*.247,.092,height,.181,[0x543f31,0x637066,0x6e2d26,0x273748,0xb3a576][b%5],11)
      }
     }
    }
   }
   table(-4.51,.11,1.28,1.55);papers(-4.5,.843,0,9);seat(-4.47,1.26,1);
   canvasBag(-4.51,.11);
   G.box(-3.91,.59,.11,.15,.35,.57,0x31483e,4);
   G.label('BACKUP',-3.817,.61,.11,.46,.14,PI/2,'#223d34','#d4ccb8');
  }else if(i===1){
   for(let f of [-1,1])for(let a=0;a<3;a++){
    const xx=3.52+1.18*a,zz=z+f*2.286;
    G.box(xx,.605,zz,1.088,1.21,1.075,0x939d97,4);rect(xx,zz,1.092,1.114);
    G.rod(xx,.526,zz-f*.55,.418,.082,metal,4,PI/2);
    G.rod(xx,.526,zz-f*.609,.336,.052,0x263538,4,PI/2);
    G.box(xx,1.051,zz-f*.562,.536,.146,.06,shadow);
    G.rod(xx+.382,1.046,zz-f*.574,.097,.092,steel,4,PI/2)
   }stack(6.9,z-2.32,3)
  }else if(i===3){
   for(let a=0;a<3;a++){
    let xx=3.47+a*1.45;
    G.box(xx,1.802,-2.861,1.132,1.304,.09,metal);
    G.box(xx,1.8,-2.803,1.044,1.219,.048,0x62797e,4);
    G.ball(xx,.869,-2.41,.54,.181,.387,ivory,11);
    G.rod(xx,.412,-2.481,.137,.819,ivory,11);
    G.line([[xx,.799,-2.81],[xx,1.276,-2.81],[xx,1.26,-2.645],[xx,1.186,-2.605]],.039,steel,4);
    rect(xx,-2.514,1.077,.772);
    G.box(xx,.973,2.171,.052,1.936,1.46,0x426157,4);rect(xx,2.171,.062,1.46);
    G.box(xx+.71,.984,1.46,1.327,1.839,.057,0x4d6b66,4);rect(xx+.71,1.46,1.36,.07);
   }
  }else{
   for(let f of [-1,1]){
    table(4.932,z+1.84*f,3.35,.816);
    for(let j=-1;j<2;j++){
     let xx=4.932+j*1.063;
     seat(xx,z+f*1.183,-f);
     G.rod(xx,.868,z+f*1.853,.201,.037,steel,4);
     G.rod(xx+.279,.949,z+f*1.772,.067,.189,steel,4)
    }
   }
  }
  G.build()
 }
 G=new Batch();
 for(let s of [-1,1]){
  wall(s*4.02,-14,.16,6,0x62492e);
  wall(s*3,-11.04,2,.15,0x62452f);
  for(let j=0;j<4;j++)locker(3.216*s,-16.51+j*1.32,1,0x716a54)
 }
 wall(0,-17.04,8,.156,0x694629);
 G.box(0,-.05,-14,8,.1,6,0xa49f94,1);
 G.box(0,3.356,-14,8,.112,6,0xaa9581,5);
 windowBars(0,-16.89,0);
 table(0,-14.703,3.38,1.212);seat(0,-15.81,-1);
 G.box(0,.888,-14.564,1.007,.087,.681,0x6d3922,3);
 for(let s of [-1,1])G.box(s*.237,.953,-14.564,.463,.045,.621,0xffebbf,10,0,0,-s*.085);
 for(let k=0;k<11;k++)for(let s of [-1,1])G.box(s*.235,.992,-14.808+k*.047,.319,.008,.007,0x5b4a37);
 G.label('NIGHT REGISTER',0,.613,-14.075,1.375,.244,0,'#372614','#edc988','bold',0,1);
 lamp(-1.177,-14.722);papers(1.16,.844,-14.613,6);
 G.label('NO VISITORS  AFTER  10 PM',2.164,2.199,-16.91,1.61,.38);
 G.rod(-2.128,2.282,-16.86,.389,.093,metal,4,PI/2);
 G.rod(-2.128,2.282,-16.791,.338,.054,ivory,11,PI/2);
 for(let i=0;i<12;i++)G.box(-2.128+.284*Math.sin(i*PI/6),2.282+.284*Math.cos(i*PI/6),-16.75,.023,.06,.012,metal,0,0,0,-i*PI/6);
 G.box(-2.042,2.32,-16.733,.224,.028,.03,shadow,0,0,0,.423);
 G.box(-2.128,2.152,-16.73,.021,.266,.033,shadow);fan(0,-13.68);
 G.build();
 H.shader.shade.value.needsUpdate=true;H.updateAtlas();
}


// The head uses the same shader, shadows and reflections as the rest of the scene.
// Jacket order and casting slots stay stable across rematches.
const cast=[
 {name:'Kai',skin:0x98593b,jaw:1.21,nose:1.24,brow:-.004,beard:.33,style:'curls',trim:0x293338,
  hair:0x241916,iris:0x976132,tilt:.11,open:.88,arch:.002,smile:.002,chin:.004,cheek:.004},
 {name:'Mia',skin:0xd79979,jaw:.83,nose:.84,brow:.001,beard:0,style:'bun',trim:0x627782,
  hair:0x7a3925,iris:0x548679,tilt:.08,open:1.18,arch:.006,smile:.003,chin:.007,cheek:.003},
 {name:'Leon',skin:0xbd876b,jaw:1.18,nose:1.08,brow:-.005,beard:.88,style:'sweep',trim:0x222835,
  hair:0x3c2822,iris:0x63859b,tilt:-.05,open:.82,arch:.007,smile:-.003,chin:-.006,cheek:-.003},
 {name:'Tara',skin:0x804934,jaw:.96,nose:1.15,brow:.003,beard:0,style:'bob',trim:0x518579,
  hair:0x301f2a,iris:0x8d532c,tilt:.16,open:1.09,arch:.005,smile:.001,chin:-.004,cheek:.005},
 {name:'Zoya',skin:0xe0ac8b,jaw:.93,nose:.9,brow:-.002,beard:0,style:'cap',trim:0xf3cdb6,
  hair:0x432b24,iris:0x527968,tilt:-.09,open:1.12,arch:.003,smile:.004,chin:.004,cheek:.002},
 {name:'Ezra',skin:0x74412b,jaw:1.07,nose:1.22,brow:.001,beard:.12,style:'headphones',trim:0xd9ad64,
  hair:0x191517,iris:0xab6632,tilt:.05,open:.96,arch:.004,smile:.004,chin:-.003,cheek:-.002},
 {name:'Neil',skin:0xb97d57,jaw:1.04,nose:1.04,brow:-.002,beard:.55,style:'beanie',trim:0x324656,
  hair:0x38241c,iris:0x685237,tilt:-.1,open:1.08,arch:.006,smile:-.002,chin:-.008,cheek:.002},
 {name:'Luna',skin:0xc68968,jaw:.88,nose:.87,brow:.002,beard:0,style:'braid',trim:0x782c30,
  hair:0x241c23,iris:0x66482d,tilt:.18,open:.89,arch:.003,smile:.002,chin:.002,cheek:.006}
];
function styling(b,role,random){
 const {T,PI}=H,ink=0x16161b,hair=role.hair;
 const ball=(x,y,z,w,h,d,c,r=0)=>b.ball(x,y,z,w,h,d,c,11,0,0,r);
 const ring=(x,y,z,w,h,c)=>b.form(new T.TorusGeometry(1,.078,5,30),x,y,z,w,h,.026,c,11);
 const hat=role.style;
 if(hat==='bun'||hat==='beanie'){
  for(const s of [-1,1]){
   ring(.036*s,.149,-.132,.027,.021,hat==='bun'?0x42271b:ink);
   b.line([[s*.062,.153,-.132],[s*.077,.158,-.108],[s*.089,.158,-.04],[s*.087,.144,-.015]],.002,ink,11);
  }
  b.line([[-.01,.155,-.132],[0,.158,-.136],[.01,.155,-.132]],.0023,ink,11);
 }
 if(hat==='bun'||hat==='braid'||hat==='bob'){
  for(const s of [-1,1]){
   ball(.088*s,.108,-.046,.004,.005,.005,0xffce83);
   ring(.089*s,.096,-.045,.008,.011,0xd79d47);
  }
 }
 if(hat==='bun'){
  ball(0,.298,.031,.068,.066,.063,hair);
  for(let i=-3;i<=3;i++)ball(i*.014,.308,.053,.022,.039,.052,ink,.18*i);

 }
 if(hat==='cap'){
  ball(0,.234,-.022,.107,.085,.139,0x422e47);
  cloth(b,[[.231,.107,.14,-.022],[.185,.107,.141,-.022],[.179,.1,.135,-.022]],0x422e47,.001);
  ball(0,.2,-.146,.109,.009,.094,0x6e4260);
  b.box(0,.236,-.161,.038,.028,.004,role.trim,11);
  b.box(0,.236,-.164,.024,.006,.004,0x442c42,11);
  ball(0,.133,.103,.04,.132,.039,hair);
 }
 if(hat==='headphones'){
  const arc=[];
  for(let j=0;j<=20;j++)arc.push([.107*Math.cos(j*PI/20),.146+.176*Math.sin(j*PI/20),-.021]);
  b.line(arc,.012,ink,11);
  for(const s of [-1,1]){
   ball(s*.105,.138,-.024,.029,.052,.045,ink);
   ball(s*.127,.138,-.024,.011,.038,.033,role.trim);
   ball(s*.135,.138,-.024,.007,.027,.022,0x393630);
  }
 }
 if(hat==='beanie'){
  ball(0,.235,-.021,.106,.111,.133,0x29394b);
  cloth(b,[[.234,.103,.135,-.022],[.227,.109,.142,-.022],[.186,.109,.142,-.022],[.18,.101,.136,-.022]],role.trim,.001);
  b.box(0,.205,-.166,.041,.03,.006,0xbc894d,11);
  b.box(0,.205,-.17,.022,.005,.002,ink,11);
 }
 if(hat==='braid'){
  for(let i=0;i<15;i++){
   const r=.026-i*.001;
   ball(.086+.042*Math.sin(i*.2)+.007*(i%2),.133-i*.022,-.017-.013*i,r,.033,r,hair,i%2?.5:-.5);
  }
  ball(.107,-.174,-.2,.018,.01,.018,role.trim);

  ball(.016,.115,-.142,.0025,.0025,.0025,0xffd590);
 }
}

// Layered locks share the head draw call. Tube UVs follow each lock from root to tip.
function studentHair(b,role,random){
 const {T,PI}=H,{style,hair}=role;
 const tone=f=>new T.Color(hair).multiplyScalar(f).getHex();
 const curl=style==='curls',short=style==='headphones',bob=style==='bob',swept=style==='sweep';
 const tied=style==='bun'||style==='braid',hat=style==='cap'||style==='beanie';
 function lock(points,width,shade=1){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const steps=points.length+2,g=new T.TubeGeometry(path,steps,width,5,false);
  const pos=g.attributes.position,v=new T.Vector3();
  for(let j=0;j<=steps;j++){
   const u=j/steps,center=path.getPointAt(u),radius=(1-u**2.3)*(.91+.09*Math.sin(7*u));
   for(let k=0;k<=5;k++){
    const i=j*6+k;
    v.fromBufferAttribute(pos,i).sub(center).multiplyScalar(radius).add(center);
    pos.setXYZ(i,v.x,v.y,v.z);
   }
  }
  b.form(g,0,0,0,1,1,1,tone(shade*(.67+.66*random())),17);
 }
 const scalp=(a,t,r)=>{
  const front=Math.cos(a),side=Math.sin(a);
  const edge=1.66-.61*front-.08*Math.abs(side)**8+.035*Math.sin(a*3)
   +.042*Math.sin(13*a)+.026*Math.cos(23*a);
  // Tuck the boundary beneath the outer locks at the temples.
  r-=.009*Math.max(0,(t-.84)/.16);
  const phi=t*edge;
  const angle=a+(tied?.25:.12)*Math.sin(t*PI);
  return [(.098+r)*Math.sin(phi)*Math.sin(angle),.151+(.146+r)*Math.cos(phi),-.022-(.133+r)*Math.sin(phi)*Math.cos(angle)];
 };
 const base=new T.PlaneGeometry(1,1,56,14);
 for(let i=0;i<base.attributes.position.count;i++)
  base.attributes.position.setXYZ(i,...scalp(i%57*PI/28,Math.floor(i/57)/14,0));
 const idx=base.index.array;
 for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];
 base.computeVertexNormals();b.form(base,0,0,0,1,1,1,tone(.63),17);
 if(hat)return;
 // Side locks fall past the ears on the bob and tuck behind them on the tied styles.
 for(let i=0;i<88;i++){
  const a=i*2.39996,f=Math.cos(a),side=Math.sign(Math.sin(a)),r=random()*.009;
  const p=[];
  for(let j=0;j<=5;j++)p.push(scalp(a,j*.2*(1.01+random()*.115),r));
  const [x,y,z]=p[5];
  if(bob&&f<.74)p.push([x*1.1,.09,z-.012],[x*1.19,.045,z-.024],[x*1.09,-.015+random()*.05,z-.04]);
  if(tied&&f>.38&&f<.63&&i%3===1)p.push([side*.088,.14,-.095],[side*.086,.067+random()*.04,-.097]);
  lock(p,bob?.013:curl||short?.004:.007);
 }
 if(curl||short){
  for(let i=0;i<138;i++){
   const a=i*2.39996+random()*.21,t=Math.sqrt((i+.5)/138)*.91;
   const [x,y,z]=scalp(a,t,.005),p=[],r=(short?.005:.011)*(.68+.65*random());
   for(let j=0;j<7;j++){
    const u=j/6,w=i*7.2+u*5;
    p.push([x+r*Math.cos(w),y+r*(1.35*Math.sin(u*PI)-u),z+r*Math.sin(w)-r*u]);
   }
   lock(p,r*.9);
  }
 }else{
  // Asymmetric fringe, with shorter flyaways along the part.
  for(let i=0;i<54;i++){
   const side=i%4===0?-1:1,u=random(),r=random(),fine=i%3===0;
   const x=side*(.025+.066*u),h=.221-.057*u+(tied?.018:0)+(r-.5)*.034;
   const z=-.156+.048*u*u;
   lock([[-.026,.28,-.045],[-.026+.019*side,.275+r*.013,-.084],
    [x*.48,.253+.017*r,-.14+.021*u],[x*.85,h+.024,z],[x,h,z+.005]],
    (fine?.002:.009)*(swept?1.35:1),fine?1.5:1);
  }
 }
}

let faceMesh;
function portrait(parent,skin,ghost,id){
 const {T,Batch,PI}=H,b=new Batch(),pivot=new T.Group();
 parent.add(pivot);pivot.position.y=1.518;
 if(!faceMesh){
  const v=new DataView(Uint8Array.from(atob(portraitData),c=>c.charCodeAt(0)).buffer);
  const count=v.getUint16(0,true),geo=new T.BufferGeometry(),xyz=[],uv=[],tri=[];
  let off=2;
  const word=()=>{off+=2;return v.getInt16(off-2,true)};
  for(let i=0;i<count;i++){
   const x=word()/3000,y=word()/3000,z=word()/3000;
   xyz.push(-x,y,-z);uv.push(v.getUint8(off++)/255,0);
  }
  while(off<v.byteLength)tri.push(word());
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);geo.computeVertexNormals();faceMesh=geo;
 }
 const role=ghost?null:cast[id];

 const sx=ghost?.108:.112,sy=.107,sz=.108;
 const add=(x,y,z,rx,ry,rz,c,k=15)=>b.ball(x,y,z,rx,ry,rz,c,k);
 const hair=ghost?0x181619:role.hair;
 const q=faceMesh.attributes.position;
 b.form(faceMesh,0,-.63,.035,sx,sy,sz,skin,15);
 for(let i=0;i<q.count;i++){
  const x=Math.abs(q.getX(i)),y=q.getY(i),z=-q.getZ(i),occlusion=faceMesh.attributes.uv.getX(i);
  const spot=(u,v,w,h)=>Math.exp(-(((x-u)/w)**2+((y-v)/h)**2));
  const socket=spot(.31,7.28,.257,.186),cheek=spot(.495,7,.22,.18);
  const lip=spot(0,6.63,.236,.064),nose=spot(.095,6.91,.065,.038);
  const beard=ghost?0:role.beard*Math.max(0,Math.min(1,(6.72+x*.35-y)*6))*(1-spot(0,6.65,.29,.126));
  const front=Math.max(0,Math.min(1,(z-.54)*2.7));
  if(role){
   const jaw=spot(.42,6.51,.52,.41),bridge=spot(.01,7,.17,.23);
   b.pos[3*i]*=1+(role.jaw-1)*jaw+(role.nose-1)*bridge;
   b.pos[3*i+2]-=.045*(role.nose-1)*bridge;
   b.pos[3*i+1]-=.045*(role.jaw-1)*spot(0,6.26,.45,.25);
   b.pos[3*i+1]+=role.brow*.8*spot(.27,7.48,.24,.12);
   // Sculpt the eyelid opening around the eye centre and lift the outer corners.
   const lid=spot(.31,7.28,.24,.12);
   b.pos[3*i]*=1+.075*lid*(x-.31)/Math.max(.12,x);
   b.pos[3*i+1]+=lid*sy*((y-7.28)*(role.open-.89)+(x-.31)*role.tilt);
   b.pos[3*i+1]+=role.chin*spot(0,6.27,.5,.22);
   b.pos[3*i+2]-=role.cheek*cheek;
   b.pos[3*i+1]+=(role.smile+(id===4?q.getX(i)*.009:0))*spot(.24,6.63,.13,.092);
   b.pos[3*i+2]-=lip*(id===3||id===5?.004:.001);
  }
  if(y<6.13)b.pos[3*i+1]-=(role?.089:.066)*Math.min(1,(6.13-y)/.42);
  // Fractional skin material selects fine freckles in face coordinates.
  if(role)b.kind[i]=id===1||id===4?16.25:16;
  const light=(y<6.14?.63:1)*(.14+.86*occlusion**1.6)*(1-front*(socket*(ghost?.88:.48)+.54*nose+.69*beard));
  b.color[i*3]*=light*(1+front*(.07*cheek-.14*lip));
  b.color[i*3+1]*=light*(1-front*((role&&!role.beard?.69:.56)*lip+.06*cheek));
  b.color[i*3+2]*=light*(1-front*.42*lip);
  b.uv[i*2]=q.getX(i);b.uv[i*2+1]=y;
 }
 if(role){
  // Match light and shadow to the sculpted surface, keeping the shared head immutable.
  const sculpt=faceMesh.clone();
  sculpt.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
  sculpt.computeVertexNormals();
  b.nrm=Array.from(sculpt.attributes.normal.array);
  sculpt.dispose();
 }
 for(const sign of [-1,1]){
  const x=.31*sx*sign,y=.149;
  if(role){
   const irisX=x+(id%2?-.0017:.0017),irisY=y+.0002;
   add(x,y,-.101,.017,.016,.017,0x928378);
   add(irisX,irisY,-.1164,.0074,.0074,.0016,0x231d1b);
   add(irisX,irisY,-.1176,.0061,.0061,.0012,new T.Color(role.iris).multiplyScalar(.48).getHex());
   add(irisX,irisY,-.1187,.0039,.004,.0007,0x090708);
   add(irisX-.002,irisY+.002,-.1196,.001,.001,.0008,0xe8dfd1,6);
   const edge=.013*role.tilt;
   b.line([[sign*.019,y-edge,-.116],[sign*.031,y+.005*role.open,-.119],
    [sign*.043,y+.004*role.open+edge*.6,-.117],[sign*.052,y+.001+edge,-.112]],role.beard?.0011:.00155,0x371f1b,11);
   const h=.163+role.brow+(sign===1&&[0,4,5].includes(id)?.004:0);
   for(let j=0;j<(role.beard?4:3);j++){
    const top=h+j*.0013;
    b.line([[(.014+j*.001)*sign,top,-.124],[.034*sign,top+role.arch*.75,-.122],
     [(.047+j*.001)*sign,top+role.arch,-.115],[.06*sign,h-.002,-.106]],.00118,hair,11);
   }
   continue;
  }
  add(x,y,-.101,.017,.016,.017,0x241b19);
  add(x,y,-.1165,.0064,.0064,.0016,0xcde5dc,6);
  add(x,y,-.118,.0034,.0036,.0008,0x090809);
  add(x-.002,y+.002,-.12,.0012,.0012,.001,0xfef3cf,6);
  for(let j=0;j<3;j++){
   const h=.166+j*.0014;
   b.line([[.015*sign,h,-.124],[.034*sign,h+.005,-.122],[(.049+j*.002)*sign,h+.005,-.114],[(.056+j*.003)*sign,.165,-.106+j*.002]],.00135,hair,11);
  }
  if(ghost){
   b.line([[x,.143,-.117],[x+.002,.135,-.119],[x,.12,-.118],[x+.004,.102,-.111]],.0016,0x4c2421);
   add(sign*.088,.108,-.043,.005,.006,.004,0xc48c43,10);
   b.form(new T.TorusGeometry(.009,.0014,5,12),sign*.088,.097,-.043,1,1,1,0xc59554,10);
  }
 }
 if(ghost)add(0,.181,-.131,.004,.005,.002,0x8e1d16);
 // Sweep tapered locks from crown to fringe, with a lower hairline at the nape.
 let seed=44+id;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 if(role){
  styling(b,role,random);
  studentHair(b,role,random);
  pivot.position.y+=.016;
  pivot.scale.set(1.025,.935,1);
  b.build(pivot);
  return pivot;
 }
 // The Warden keeps her trailing locks.
 const lock=(angle,u,extra)=>{
  const front=Math.cos(angle),wave=Math.sin(angle*7+3*u);
  const phi=u*(1.65-.55*front-.27*Math.max(front,0)**4+.13*Math.sin(angle*2));
  const a=angle+.09*wave,r=1+extra+.02*wave;
  return [r*.093*Math.sin(a)*Math.sin(phi),.158+r*.135*Math.cos(phi),-.025-r*.125*Math.cos(a)*Math.sin(phi)];
 };
 const cap=new T.PlaneGeometry(1,1,48,12);
 for(let i=0;i<cap.attributes.position.count;i++)cap.attributes.position.setXYZ(i,...lock(i%49*PI/24,Math.floor(i/49)/12,0));
 cap.computeVertexNormals();b.form(cap,0,0,0,1,1,1,hair,11);
 for(let i=0;i<86;i++){
  const a=i*2.39996,paths=[],r=random()*.07,length=.171+random()*.046;
  for(let j=0;j<=5;j++)paths.push(lock(a,.07+j*length,r));
  let [x,y,z]=paths[5];
  const side=Math.sin(a)<0?-1:1;
  if(Math.cos(a)>.62){
   paths.push([side*(.067+r*.35),.15,-.102],[side*(.081+r*.42),.047,-.102]);
   z=-.155-r;
  }
  paths.push([side*(.115+r),-.046,z],[side*(.133+r),-.16-r*2,z-.012]);
  const strand=new T.TubeGeometry(new T.CatmullRomCurve3(paths.map(p=>new T.Vector3(...p))),15,.007,5,false);
  const pos=strand.attributes.position;
  for(let k=0;k<pos.count;k++){
   const u=Math.floor(k/6)/15;
   const center=strand.parameters.path.getPointAt(u);
   const v=new T.Vector3().fromBufferAttribute(pos,k).lerp(center,u**5*.97);
   pos.setXYZ(k,v.x,v.y,v.z);
  }
  b.form(strand,0,0,0,1,1,1,[hair,0x292220,0x191819,0x100f12][i%4],11);
 }
 b.build(pivot);return pivot;
}

const jackets=[0xe69837,0x5986a9,0x9d4736,0x218675,0x956398,0x6b913c,0xc16331,0x84888d];
// Cross sections run from the collar downwards. Each seam keeps its own radius.
function cloth(batch,rings,color,wrinkle=.004){
 const segments=32,geometry=new H.T.CylinderGeometry(1,1,1,segments,rings.length-1,true);
 const pos=geometry.attributes.position;
 rings.forEach(([y,w,d,z=0],row)=>{
  for(let j=0;j<=segments;j++){
   const u=2*Math.PI*j/segments;
   const fold=wrinkle*(Math.sin(u*7+y*9)+.5*Math.cos(13*u-y*21));
   pos.setXYZ(row*(segments+1)+j,(w+fold)*Math.sin(u),y+wrinkle*Math.sin(4*u+y*31),z+(d+fold)*Math.cos(u));
  }
 });
 geometry.computeVertexNormals();
 batch.form(geometry,0,0,0,1,1,1,color,11);
}
function makePerson(id,name,ghost=false){
 const {T,V,PI,scene,Batch,glow,canvas,tex,rand}=H;
 const root=new T.Group(),spine=new T.Group();scene.add(root);root.add(spine);
 const coat=ghost?0x191617:jackets[id%jackets.length],pants=0x283138,black=0x161d1c,trim=0xdacaa0;
 const skin=ghost?0xb2b899:cast[id].skin;
 const legs=[],arms=[];
 // All limbs have hip or shoulder pivots and independent shin rotation.
 const torso=new Batch();
 const head=portrait(spine,skin,ghost,id);

 cloth(torso,[[1.507,.069,.071],[1.479,.146,.103],[1.451,.223,.122],
   [1.421,.259,.127],[1.376,.251,.146],[1.304,.239,.152],[1.194,.216,.142],
   [1.082,.208,.142],[1.049,.223,.145],[1.029,.216,.141],[.991,.223,.153],
   [.945,.229,.155],[.922,.214,.144],[.893,.204,.138],[.872,.196,.126]],coat);
 if(!ghost){
  const scarf=[1,3,7].includes(id);
  if(!scarf){
   cloth(torso,[[1.535,.055,.057],[1.55,.089,.094],[1.54,.104,.106],[1.51,.118,.115],[1.48,.152,.13],[1.461,.177,.126]],0x25292c,.001);
   cloth(torso,[[1.552,.092,.095],[1.545,.101,.104]],0x625945,.001);
  }
  cloth(torso,[[.927,.224,.151],[.906,.217,.148],[.87,.207,.139]],0x232d30);
  torso.ball(0,1.454,.101,.173,.094,.106,coat,11);
  const zip=[[0,1.535,-.094],[0,1.485,-.123],[0,1.42,-.132],[0,1.32,-.158],[0,1.2,-.151],[0,1.05,-.152],[0,.961,-.163],[0,.898,-.147]];
  torso.line(zip,.009,black,11);
  torso.line(zip.map(([x,y,z])=>[x,y,z-.008]),.002,0x988561,4);
  torso.box(0,1.435,-.144,.012,.034,.008,0xbcad83,4);
  for(const side of [-1,1]){
   torso.line([[.056*side,1.51,-.117],[.08*side,1.421,-.142],[.074*side,1.303,-.159]],.003,0x363532,11);
   torso.rod(.074*side,1.298,-.159,.005,.022,0x947246,4);
   torso.line([[.067*side,1.02,-.148],[.103*side,1.091,-.131],[.127*side,1.127,-.119]],.005,0x393234,11);
  }
  torso.ball(0,1.19,.148,.191,.258,.096,0x302e25,11);
  torso.box(0,1.183,.205,.294,.337,.106,0x383d31,11);
  torso.box(0,1.103,.258,.278,.134,.047,0x5c6049,11);
  torso.box(0,1.132,.284,.21,.021,.014,trim,10);
  for(let s of [-1,1]){
   torso.line([[.18*s,1.046,.095],[.202*s,1.145,-.074],[.166*s,1.294,-.128],[.166*s,1.41,-.112],[.167*s,1.479,-.045],[.137*s,1.463,.134]],.024,0x292d25,11);
   torso.box(.165*s,1.306,-.148,.059,.045,.018,0x1a2021,11);
   torso.box(.165*s,1.306,-.158,.044,.015,.004,trim,10)
  }
  const role=cast[id];
  if(scarf){
   for(let j=0;j<3;j++)torso.ball(0,1.46+j*.029,-.011,.178-j*.024,.044,.174-j*.015,role.trim,11,0,.09,(j-1)*.17);
   torso.line([[.104,1.47,-.121],[.126,1.35,-.153],[.098,1.18,-.157]],.027,role.trim,11);
  }else{
   torso.box(-.084,1.273,-.153,.083,.055,.008,role.trim,11);
   for(let j=0;j<=id%3;j++)torso.box(-.105+j*.02,1.273,-.159,.01,.03,.004,0xe6d2a6,10);
  }
  torso.ball(0,.889,.01,.206,.112,.135,pants,11)
 }else{
  const sari=new T.CylinderGeometry(.19,.407,1.26,72,16);
  const folds=sari.attributes.position;
  for(let i=0;i<folds.count;i++){
   const x=folds.getX(i),y=folds.getY(i),z=folds.getZ(i);
   const a=Math.atan2(x,z);
   const f=1+(.62-y)*(.051*Math.sin(17*a+y)+.03*Math.sin(8*a-3*y));
   folds.setXYZ(i,x*f,y+.016*Math.sin(6*a),z*f);
  }
  sari.computeVertexNormals();
  torso.form(sari,0,.738,.038,1,1,1,0x352125,11);
  // A faded maroon sash, an embroidered hem and brass keys on the warden's wrist.
  const ribbon=new T.PlaneGeometry(1,1,18,28);
  const v=ribbon.attributes.position;
  for(let i=0;i<v.count;i++){
   const u=i%19/18-.5,t=Math.floor(i/19)/28;
   const x=-.19+.45*t+u*.18;
   const h=1.476-.61*t+u*.065;
   const radius=.19+.173*(1.368-h);
   const skirt=h<1.369?Math.sqrt(Math.max(0,radius*radius-x*x))-.011:0;
   const depth=Math.max(skirt,.183-.077*Math.min(1,(x/.25)**2))+.006*Math.sin(u*27+t*2);
   v.setXYZ(i,x,h,-depth);
  }
  for(let i=0;i<ribbon.index.count;i+=3){
   const a=ribbon.index.array;
   [a[i],a[i+1]]=[a[i+1],a[i]];
  }
  ribbon.computeVertexNormals();
  torso.form(ribbon,0,0,0,1,1,1,0x822c2e,11);
  for(const edge of [0,2,16,18]){
   const line=[];
   for(let i=edge;i<v.count;i+=19)line.push([v.getX(i),v.getY(i),v.getZ(i)-.002]);
   torso.line(line,.0029,0xcda161,10);
  }
  torso.line([[-.094,1.49,-.113],[-.055,1.44,-.136],[0,1.397,-.154],[.055,1.44,-.136],[.095,1.49,-.113]],.002,0xb0884a,10);
  for(const y of [.171,.217]){
   const radius=.41-(y-.11)*.17;
   torso.form(new T.CylinderGeometry(radius-.005,radius,.023,24,1,true),0,y,.038,1,1,1,0xbd8040,10);
  }

  torso.box(.111,1.343,-.143,.117,.054,.013,0xb79a67,4);
  for(let j=0;j<3;j++)torso.box(.111,1.331+j*.012,-.152,.084,.005,.003,0x181211);
  for(let i=0;i<18;i++){
   let a=i*PI/9;
   torso.form(new T.CylinderGeometry(.032,.052,.57,5),Math.cos(a)*.346,.321+rand()*.11,Math.sin(a)*.339,.96,1,1,0x1d171a,11,-a,0,.097)
  }
 }
 torso.build(spine);
 for(let s of [-1,1]){
  if(!ghost){
   const hip=new T.Group();hip.position.set(s*.112,.907,0);root.add(hip);legs.push(hip);
   let thigh=new Batch();
   cloth(thigh,[[.07,.083,.089],[0,.11,.127],[-.14,.106,.12],[-.28,.096,.105],[-.39,.087,.092],[-.43,.095,.105],[-.477,.085,.089]],pants);
   thigh.box(.072*s,-.233,.018,.07,.15,.145,0x364044,11);
   thigh.build(hip);
   let shin=new Batch();
   cloth(shin,[[.048,.073,.078],[.008,.084,.093],[-.064,.093,.097],[-.18,.084,.083],[-.27,.072,.075],[-.307,.081,.083],[-.355,.071,.073]],pants);
   shin.ball(0,-.382,-.045,.084,.082,.15,0x181a19,11);
   shin.box(0,-.421,-.05,.165,.045,.276,0x514e40,4);
   hip.knee=shin.build(hip);hip.knee.position.y=-.455;
  }
  const arm=new Batch();
  cloth(arm,[[.065,.006,.006],[.059,.033,.036],[.043,.057,.063],[.005,.077,.085],[-.07,.085,.089],[-.15,.078,.083],[-.224,.077,.081],[-.262,.072,.077],[-.28,.081,.084],[-.315,.069,.077]],!ghost&&[0,4,6].includes(id)?cast[id].trim:coat,.0035);
  if(!ghost)arm.rod(0,-.228,0,.086,.021,trim,10);
  const lit=!ghost&&s===1;
  arm.ball(.015*s,-.322,0,.082,.096,.087,coat,11);
  if(lit){
   arm.ball(-.01,-.32,-.141,.079,.083,.195,coat,11);
   arm.ball(-.013,-.293,-.326,.056,.069,.065,black,11);
   for(let d=0;d<4;d++)arm.ball(.012,-.304,-.38+d*.031,.043,.029,.017,0x534033,11);
   arm.rod(0,-.265,-.352,.045,.292,black,4,PI/2);
   arm.rod(0,-.265,-.492,.071,.076,steelColor(),4,PI/2);
   arm.rod(0,-.265,-.532,.059,.007,0x161c20,4,PI/2);
   arm.rod(0,-.265,-.537,.047,.005,0x4c574f,4,PI/2);
   for(let i=0;i<5;i++)arm.rod(0,-.265,-.47-i*.012,.073,.004,0x181d1f,4,PI/2);
  }else{
   arm.ball(.029*s,-.459,-.035,.067,.188,.079,coat,11,0,.212);
   arm.ball(.022*s,-.633,-.084,.039,.067,.049,ghost?skin:black,11);
   if(!ghost){
    arm.rod(.023*s,-.589,-.072,.053,.05,black,11,.2);
    for(let d=0;d<4;d++)arm.ball(.022*s,-.699,-.12+d*.021,.015,.051-.005*Math.abs(d-1),.012,black,11,0,.24);
    arm.ball(.006*s,-.652,-.13,.016,.039,.02,black,11,0,.44);
   }
   if(ghost){
    for(let digit=0;digit<4;digit++){
     const offset=s*(digit-.9)*.022;
     arm.line([[offset,-.653,-.103],[offset,-.731,-.115],
      [offset+.005*s,-.795+Math.abs(1-digit)*.014,-.143]],.009,skin,11);
    }
   }
  }
  if(ghost && s===1){
   arm.form(new T.TorusGeometry(.062,.008,5,16),.02,-.738,-.101,1,1,1,0xd5b379,10);
   for(let i=-1;i<=1;i++){
    const x=.02+i*.046;
    arm.rod(x,-.837,-.101,.009,.14,0xd6ac68,10);
    arm.box(x+.012,-.892,-.101,.032,.031,.009,0xb98d57,10);
   }
  }
  let m=arm.build(spine);m.position.set(.241*s,1.401,0);arms.push(m);
  if(lit){
   root.flare=glow(0,-.267,-.575,0xffedc8,.62,.63,.95,m);
   let l=new Batch();l.rod(0,-.265,-.54,.048,.013,0xfffbd0,6,PI/2);root.lens=l.build(m);
  }
 }
 if(ghost){root.scale.set(1.04,1.16,1.04);spine.rotation.z=-.087}
 else{
  const c=canvas(384,80);
  c.fillStyle='rgba(6,14,15,.80)';c.fillRect(0,0,384,80);
  c.fillStyle='#'+coat.toString(16).padStart(6,'0');c.fillRect(0,0,12,80);
  c.font='bold 41px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff7da';c.fillText(name,192,40,335);
  const tag=new T.Sprite(new T.SpriteMaterial({map:tex(c),transparent:true,depthWrite:false}));
  tag.position.y=2.018;tag.scale.set(.921,.194,1);root.add(tag);root.tag=tag;
 }
 const sc=canvas(64),b=sc.createRadialGradient(32,32,2,32,32,32);
 b.addColorStop(0,'#000e');b.addColorStop(1,'#0000');sc.fillStyle=b;sc.fillRect(0,0,64,64);
 const foot=new T.Mesh(new T.PlaneGeometry(1.11,.92),new T.MeshBasicMaterial({transparent:true,map:tex(sc),depthWrite:false}));
 foot.rotation.x=-PI/2;foot.position.y=.014;root.add(foot);
 let travel=0;
 root.walk=(dt,speed,t,pitch,lamp,watch)=>{
  head.rotation.y=.043*Math.sin(t*1.42+id);
  head.rotation.z=ghost?.12+.061*Math.sin(1.33*t):.018*Math.sin(t*.87);
  head.rotation.x=ghost?-.08+.033*Math.sin(t*2):.4*(pitch||0);
  if(ghost){
   const listening=watch==='listen',checking=watch==='check';
   // Tilt an ear toward the last noise; scan the dorm instead of facing through walls.
   if(listening){head.rotation.z=-.23;head.rotation.y=.27;head.rotation.x=.08}
   if(checking){head.rotation.y=.46*Math.sin(t*2.9);head.rotation.x=.17}
   spine.position.y=listening?.058:.043+.048*Math.sin(3*t);
   spine.rotation.x+=(-.17*speed-spine.rotation.x)*Math.min(1,dt*5);
   arms[0].rotation.x=.38+.13*Math.cos(3.2*t);
   arms[1].rotation.z=listening?.52:.28;
   arms[1].rotation.x=listening?1.68:1.08+.21*Math.sin(2.6*t);return;
  }
  const w=Math.min(1,speed/1.65);
  travel+=dt*Math.min(12,speed*3.67);
  spine.position.y=.012*Math.sin(t*2.5)+w*(.038*Math.abs(Math.sin(travel))-.023);
  spine.rotation.y=.08*w*Math.sin(travel);
  for(let i=0;i<2;i++){
   const ph=travel+PI*i;
   legs[i].rotation.x=Math.sin(ph)*w*.551;
   legs[i].knee.rotation.x=-w*(.12+Math.max(0,-Math.cos(ph))*.66);
  }
  arms[0].rotation.x=-.49*w*Math.sin(travel);
  arms[1].rotation.x=.28+pitch*.67+.025*Math.sin(2.67*t);
  root.flare.visible=root.lens.visible=lamp
 };
 return root
}
function disposePerson(actor) {
 H.scene.remove(actor);
 actor.traverse(node => {
  if (node.isMesh) node.geometry.dispose();
  // The scene shader, sprite geometry and glow texture are shared by all avatars.
  if (node.isSprite || node.material?.isMeshBasicMaterial) {
   if (node === actor.tag || node.isMesh) node.material.map?.dispose();
   node.material.dispose();
  }
 });
}
function steelColor(){return 0x333832}
// First person model stays in camera space, with independent step sway.
function handLamp(){
 const {Batch,cam,PI,T}=H;
 const b=new Batch(),dark=0x171c1c,brass=0xb49352;
 // Knurled oxidised torch, recessed switch and stitched glove.
 const rubber=0x1c2526,leather=0x514233;
 function ring(z,r,h,c){
  b.form(new T.CylinderGeometry(r,r,h,48),0,0,z,1,1,1,c,12,0,PI/2);
 }
 b.ball(.089,-.089,.122,.084,.08,.162,0x24332f,12,-.44,.28);
 b.ball(.027,-.034,.046,.066,.066,.107,leather,12,0,-.21);
 ring(.006,.049,.286,rubber);
 for(let i=0;i<4;i++){
  const z=.089-.033*i;
  b.ball(-.046,-.009,z,.021,.046,.018,leather,12,0,-.11,.28);
  b.ball(-.033,.023,z,.027,.019,.017,0x594939,12,0,0,.47);
  b.line([[-.065,-.02,z],[-.065,.006,z],[-.049,.032,z],[-.027,.039,z]],.0014,0x947b55,12);
 }
 b.ball(.036,.039,.039,.024,.021,.065,leather,12,-.13,.17,.2);
 for(let i=0;i<7;i++)ring(-.047-i*.009,.051,.003,0x49504b);
 b.form(new T.CylinderGeometry(.052,.076,.062,48),0,0,-.134,1,1,1,0x465455,12,0,PI/2);
 for(let i=0;i<6;i++)ring(-.107-i*.009,.056+i*.004,.004,dark);
 ring(-.18,.079,.042,dark);
 for(let i=0;i<36;i++){
  const a=i*PI/18;
  b.box(.079*Math.sin(a),.079*Math.cos(a),-.18,.006,.004,.032,0x3c4744,12,0,0,-a);
 }
 ring(-.158,.076,.006,brass);
 ring(-.205,.08,.008,0xb09e72);
 ring(-.215,.082,.012,rubber);
 b.rod(0,.048,-.033,.02,.008,brass,12);
 b.rod(0,.053,-.033,.016,.006,0x873721,12);
 const obj=b.build(cam);
 obj.layers.disable(1); // Camera-local hands must never enter the shadow or mirror pass.
 obj.rotation.set(.23,.38,.05,'YXZ');obj.scale.setScalar(.692);obj.visible=false;
 // Draw the hand after world transparency. Clearing depth earlier would
 // expose every glow and player name behind the walls.
 obj.material=new T.ShaderMaterial({
  vertexShader:obj.material.vertexShader,fragmentShader:obj.material.fragmentShader,
  uniforms:H.shader,transparent:true
 });
 obj.renderOrder=10;obj.onBeforeRender=renderer=>renderer.clearDepth();
 obj.spark=H.glow(0,.062,-.035,0x9affbc,.054,.051,.7,obj);
 obj.spark.renderOrder=11;
 return obj;
}

