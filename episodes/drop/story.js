// Waggi' Sahibak • a street fair on a Thursday. One unit = one block stud.
const red='#ed373b', blue='#166caf', cream='#fff1cf', turquoise='#15b9ae',
 gold='#ffbd27', midnight='#152946', pink='#e8326d';
const colors=[red,turquoise,gold,blue,pink,cream];
const rnd=rng(535);
const booth=layer(), fixed=group(booth), boothShade=blob(booth,0,.02,.2,12.5,7,.76);
const hw=-1.25,seatY=4.95,tx=2.45,ty=2.44;
const ring=(g,x,y,z,r,d,c)=>add(g,once('t'+r+','+d,()=>shaded(new THREE.TorusGeometry(r,d,10,52))),c,x,y,z);
function badgeBoard(g,x,y,z,w,h,txt,main,accent){
 B(g,w+.2,h+.2,.32,midnight,x,y,z-.13,.10);
 B(g,w,h,.31,main,x,y,z,.10);label(g,w-.2,h-.15,txt,null,accent,x,y,z+.164,.65);
 for(let side of [-1,1])orb(g,.055,cream,x+side*(w/2-.16),y,z+.17)
}
function bunting(parent,z,y,w){
 for(let k=0;k<21;k++){
  const x=(k-10)*w*.05,pos=y+1.95*(x*2/w)**2;
  cub(parent,w/20+.05,.045,.04,midnight,x,pos,z,0,0,8*x/w/D);
  const s=new THREE.Shape();s.moveTo(-.45,0);s.lineTo(.45,0);s.lineTo(0,-.74);s.lineTo(-.45,0);
  const m=add(parent,new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({color:colors[k%6],side:THREE.DoubleSide}),x,pos,z,10+rnd()*15,0,6*x/w/D);
 }
}
bunting(booth,-7,9.3,23);bunting(booth,-23,9.3,23);
// Scalloped carnival canopy, bulbs, hand-painted target frame and spillway.
for(let side of [-1,1]){
 const x=side*3.95;
 cyl(fixed,.115,10.65,turquoise,x,5.33,-1.48);
 cyl(fixed,.179,.62,midnight,x,.32,-1.48);
 orb(fixed,.242,gold,x,10.83,-1.48);
 for(let j=1;j<11;j++)cyl(fixed,.122,.25,cream,x,j-.04,-1.48);
}
B(fixed,8.35,.20,.29,midnight,0,9.36,-1.48);
for(let j=-6;j<=6;j++){
 const x=j*.663;
 const clr=j%2===0?red:cream;
 B(fixed,.687,.20,4.02,clr,x,9.91,-.28,.04,11);
 B(fixed,.66,.54,.17,clr,x,9.45,1.678,.076);
 cyl(fixed,.327,.176,clr,x,9.19,1.68,90);
 orb(fixed,.088,glowing('#fff2a1',1.2),x,9.21,1.79);
}
badgeBoard(booth,0,9.5,1.85,5.83,1.24,'وقّع صاحبك',midnight,cream);
B(fixed,5.96,1.21,.19,turquoise,hw,1.04,-1.68);
for(let j=0;j<3;j++){
 const x=hw+(j-1)*2.03;
 B(fixed,2.05,1.73,.32,blue,x,.9,2.09,.09);
 B(fixed,1.89,1.4,.19,'#0d5994',x,.91,2.213,.08);
 add(fixed,badge('star'),gold,x,.94,2.351,0,0,12*j-12).scale.setScalar(1.35);
}
for(let side of [-1,1]){
 B(fixed,.27,1.67,3.93,blue,hw+side*2.94,.9,.23,.09);
 B(fixed,.4,.29,4.02,turquoise,hw+side*2.94,1.75,.23,.12);
}
B(fixed,6.24,.28,.41,turquoise,hw,1.75,2.09,.109);
B(fixed,6.15,.23,.33,midnight,hw,.172,2.093,.079);
B(fixed,5.28,.22,.35,midnight,hw,4.79,-.85);
for(let s of [-1,1]){
 B(fixed,.25,4.74,.33,midnight,hw+s*2.35,2.49,-.84);
 cyl(fixed,.275,.34,gold,hw+s*2.35,4.89,-.6,90);
}
const hatch=group(booth,hw,seatY,-.65);
B(hatch,3.96,.29,1.91,red,0,-.136,.85,.085);
B(hatch,3.87,.115,.12,gold,0,-.111,1.8,.049);
// Balls at rest share a single draw call. Ejected balls follow independent arcs.
const bed=group(booth);
for(let j=0;j<6;j++)for(let k=0;k<10;k++){
 let x=hw+(k-4.5)*.555+(j%2?.09:-.06),z=-1.27+.54*j;
 const q=add(bed,once('pit',()=>shaded(new THREE.SphereGeometry(.31,12,8),.34)),colors[(j*3+k+Math.floor(rnd()*3))%6],x,1.64+.16*rnd(),z);
}
bake(bed);
const burst=Array.from({length:43},(_,k)=>{
 const a=k*2.4,rad=.42+rnd()*.72;
 return {m:orb(booth,.216+.08*rnd(),colors[k%6]),x:Math.cos(a)*rad,z:Math.sin(a)*rad,high:1.5+rnd()*4.8,d:1.5+rnd()*3.6,lag:Math.floor(rnd()*5),len:23+~~(rnd()*12)}
});
const target=group(booth,tx,ty,.11);
B(fixed,.36,ty,.43,midnight,tx,ty/2,-.34);
B(fixed,1.66,.28,.48,midnight,tx,.15,-.34);
for(const [z,r,c] of [[-.3,1.35,midnight],[-.153,1.26,gold],[0,1.13,red],[.082,.91,cream],[.152,.66,red],[.208,.51,cream]])cyl(target,r,.154,c,0,0,z,90);
const button=group(target);
cyl(button,.41,.36,'#970c23',0,0,.408,90);
cyl(button,.42,.15,red,0,0,.614,90);
orb(button,.066,glowing('#ffd9c5'),-.16,.183,.68);
const hitLight=ring(button,0,0,.68,.46,.064,glowing('#ffffff'));const lit=[];
for(let i=0;i<3;i++){
 const x=tx+(i-1)*.53;
 cyl(fixed,.223,.15,midnight,x,4.09,-.16,90);
 lit.push(orb(booth,.156,glowing('#ffe392'),x,4.09,-.065));
}
badgeBoard(booth,tx,4.88,-.17,2.59,.94,'٣ رميات',gold,midnight);
B(fixed,.17,2.71,.14,midnight,tx,4,-.36);
// Preserve bevels and the embroidered star UVs.
// Insert: coin and brass counter
const token=layer(),till=layer();
cyl(token,.569,.115,gold,0,0,0,90);
ring(token,0,0,.067,.493,.033,'#ffe782');
add(token,badge('star'),'#fff1a9',0,0,.072,0,0,8).scale.setScalar(.85);
B(till,3.9,3,1.74,red,0,1.51,0,.18);B(till,4.09,.24,1.95,gold,0,3,.025,.108);
B(till,1.97,.082,.69,'#763645',0,3.148,0,.039);
B(till,1.47,.04,.209,midnight,0,3.201,.012,.018);
badgeBoard(till,0,2.23,.956,3.4,.89,'٣ رميات',midnight,cream);
for(let k=-1;k<=1;k++)orb(till,.18,'#ffc42c',.59*k,1.34,.939);
blob(till,0,.01,0,5.3,3.1,.7);
const pitches=Array.from({length:3},(_,j)=>{
 const a=layer();
 orb(a,.357,['#faa819','#2cbfee','#c74299'][j]);
 ring(a,0,0,0,.35,.017,cream);ring(a,0,0,0,.35,.017,cream).rotation.y=PI*.5;
 return a
});
const confetti=Array.from({length:37},(_,i)=>({m:B(booth,.063,.17,.02,colors[i%6],0,0,0,.005),x:rnd()*10-5,y:rnd()*4,z:rnd()*2-1.7}));
const jumps=[[-4.79,0,3.05,22,dad],[5.40,0,-.91,-31,mom],[-5.35,0,-2,34,neighbor]];
function fair(){
 booth.visible=true;
 hitLight.visible=F>=366;hitLight.material=glowing((F%10)<5?'#46ffb8':'#ffec64');hatch.rotation.x=1.545*at(386,399)+.08*beat(399);
 button.position.z=-.24*(at(362,367)-at(376,382));
 target.rotation.z=.058*(beat(195)+beat(215)-beat(235))-.016*beat(367);
 lit.forEach((m,j)=>m.material=glowing(F<195+20*j?'#fff164':'#4b3a48'));
 for(const q of burst){
  const p=(F-405-q.lag)/q.len;
  q.m.visible=p>=0&&p<1.23;
  const k=clamp(p);
  q.m.position.set(hw+q.x*(1+q.d*p),1.79+4*q.high*k*(1-k)-(abs(q.x*(1+q.d))>2.7||q.z*(1+q.d)>1.82?1.49*k:0)+.36*max(0,sin(PI*(p-1)*4)),.31+q.z*(1+q.d*p));
 }
 for(const q of confetti){
  const u=(F-407)/30;q.m.visible=u>=0;
  q.m.position.set(q.x+.61*sin(5*u+q.y),6+q.y+u*2.5-2.7*u*u,q.z);
  q.m.rotation.set(7*u+q.x,q.y,u*6+q.y)
 }
}
function rider(){
 const shrug=at(63,77)-at(88,104),lift=at(143,172),twitch=beat(195)-beat(215)+beat(235);
 const duck=at(183,196)-at(197,211)+at(212,216)-at(216,224)+at(227,235)-at(236,252);
 const calm=at(244,272)-at(310,323),alarm=at(313,337),panic=at(366,379),drop=phase(390,409),sink=at(406,415),pop=at(422,442);
 let y=seatY-1.37-6.22*drop*drop-.6*sink+2.24*pop+.29*beat(442);
 let face=F<73?'sideeye':F<99?'grin':F<146?'smile':F<183?'worry':duck>.55?'wince':F<247?'shock':F<266?'sideeye':F<295?'relief':F<316?'smug':F<366?'glance':F<391?'shock':F<406?'scared':F<437?'wince':'dizzy';
 const arms=24+51*duck+69*panic+25*drop;
 const A=13+33*shrug+22*duck+18*panic;
 const sway=sin(T*4), swing=10*sin(T*6)*(1-at(180,200));
 on(hero,hw+.19*twitch-.15*panic,y,.24+.35*drop,-5+10*alarm,{
  air:true,legL:[88+swing-49*drop,4+11*panic,82-27*drop],legR:[84-swing-24*drop,6+16*panic,76-28*drop],
  head:[8+4*sway+8*shrug+17*alarm-31*panic,9-13*lift+8*twitch+26*alarm-27*panic,4+5*sway-17*shrug+12*twitch-10*panic+21*pop],
  armL:[arms+6*sway,A,22+51*shrug-10*panic],armR:[arms-6*sway,A+8*alarm,25+47*shrug+9*duck],
  lean:6+4*lift+12*duck-14*calm-18*panic+23*drop,roll:7*twitch-8*alarm+6*panic,face:eyes(face,[81,128,290,312]),sq:1-.055*duck-.03*beat(378)
 });
}
function thrower(){
 const j=Math.min(2,Math.max(0,Math.floor((F-176)/20)));
 const t=F-(184+j*20),whip=smooth(-6,1,t),reset=smooth(2,11,t);
 const lift=at(136,164),prep=lift*(1-whip+reset),toss=whip-reset;
 const p={
  lean:-12*prep+25*toss+2*sin(T*4),twist:-11*prep+18*toss,roll:-5*prep+10*toss,
  legL:[16*toss,6,13*toss],legR:[-25*toss,9,32*toss],
  armR:[25+113*prep+41*toss,8+4*prep+17*toss,64-61*prep-46*toss],
  armL:[16+61*prep-44*toss,18+12*prep,13+17*toss],
  head:[-8+13*toss,-18+21*toss,8*prep+3*sin(5*T)],
  face:F<153?'sly':F<161?'focus':F<239?'hold':'awkward'
 };
 on(osman,0,0,0,-9,p);
 if(F<=191){
  const m=pitches[0];m.visible=true;m.position.set(...grip(osman,'R',[0,-1.29,.09]));if(F>184){let a=phase(184,191);m.position.set(1.62-1.12*a,3.73+.61*a,1.92+4.23*a)}m.rotation.set(.06,T,.42*T)
 }
}
function volley(){
 const hits=[195,215,235];
 for(let j=0;j<3;j++){
  const h=hits[j],m=pitches[j],u=(F-h+11)/11,d=(F-h)/30;
  const end=[[tx+1.04,ty+.63,.51],[tx-.85,ty-.55,.51],[tx-.19,ty+1.12,.51]][j];
  if(u<0||d>.77)continue;
  m.visible=true;m.rotation.set(7*u,3*u,5*u);
  if(u<=1)m.position.set(...pitchArc([tx-1.48,ty+.52,10.1],end,u,.54));
  else m.position.set(end[0]+d*[4,-3,2][j],max(.359,end[1]+d*(4.2-1.9*j)-16*d*d),end[2]+d*8);
 }
}
function press(){
 const p=at(353,367)-at(373,386),lean=at(349,367)-at(373,389);
 const q=armPose();
 function armPose(){return {armR:[48+46*p,2,17-12*p],armL:[-28*lean,12+17*lean,25],lean:11*lean,legL:[5,3,7],legR:[-19*lean,4,16*lean],head:[-13,15,4],face:'sly'}}
 // Solve the hand relative to the physical plunger front, not a 2D screen coordinate.
 bro.armR.position.y=1.7;bro.armR.position.z=0;bro.armR.position.x=1.475;on(bro,tx+.94,0,2.55,180,q);
 const socket=grip(bro,'R',[0,-1.35,0]),dest=atBone(button,[0,0,.693]);
 const dz=dest[2]-socket[2]+.74*(1-p);
 bro.wrap.position.z+=dz;bro.wrap.position.x+=dest[0]-socket[0];
 const err=dest[1]-socket[1];
 const shoulder=bro.armR;
 shoulder.position.y=1.7;
 const local=shoulder.parent.worldToLocal(v3(...socket)); const goal=shoulder.parent.worldToLocal(v3(socket[0],socket[1]+err,socket[2]));
 shoulder.position.add(goal.sub(local));
 const prop=grip(bro,'R',[0,-1.35,0]);
 return {gap:F>=367&&F<=373?Math.hypot(...prop.map((v,k)=>v-dest[k])):0,focus:dest}
}
function castJump(){
 jumps.forEach(([x,y,z,r,k],j)=>{
  let ph=phase(438+j*3,464+j*3),h=4*ph*(1-ph);
  on(k,x,y+1.42*h,z,r,{head:[2-11*h,-10,6*sin(T*4)],lean:2+7*h,armL:[15+133*h,20+34*h,16],armR:[20+127*h,20+29*h,15],legL:[23*h,4,40*h],legR:[-8*h,4,25*h],face:h>.21?'happy':'grin'});
 });
}
function direct(idx,u,j){
 let focus,gap=0;bro.armR.position.set(1.475,1.7,0);
 switch(idx){
 case 0:{
  const rise=at(0,10),toss=at(12,26);
  on(osman,-.53,0,0,14,{head:[3-22*toss,5+13*rise,-4+10*rise],lean:8-9*rise,armL:[17,10,17],armR:[28+33*rise+24*toss,3,22+57*rise-28*toss],face:eyes('sly',[12])});
  on(neighbor,-2.86,0,-4,24,{face:'grin',head:[3,4,10],armR:[12,4,29]});on(mom,2.42,0,-3,-22,{face:'smile',head:[3,6,-5]});
  token.visible=true;
  const p=grip(osman,'R',[0,-1.31,-.07]);
  token.position.set(p[0]-.075*rise-.52*toss,p[1]+.06+.98*toss,p[2]+.17+.84*toss);token.rotation.set(2*PI*toss,.1+.44*rise,T*2);
  focus=atBone(osman.head,[.3,.15,0]);cam([2.93-2.17*u,4.16+.48*u,9.1-1.53*u],[.33,3.99+.62*u,.52],48-4*u,3-6*u);
  break}
 case 1:{
  till.visible=true;token.visible=F<55;
  const p=phase(26,55);
  token.position.set(0,6.14-3.88*p*p,.015); token.rotation.set(PI*2*smooth(0,.7,p),.34*(1-p),.19*(1-p));
  const t=at(29,55);
  focus=[0,5.88-3.44*t,0];cam([2.54-2.18*u,6.72-2.45*t,6.36-.24*u],[0,5.32-2.59*t,.04],46-4*u,-5+6*u,.36*beat(50));break}
 case 2:case 3:{
  fair();rider();
  if(idx===2)focus=aim(hero.head,[.01,-.21,.25],[.7-1.33*u,-.52+.64*u,4.98+.46*u],40+7*u,-4+6*u);
  else{
   const d=1-(1-u)**3;focus=[-.5,5,0];cam([2.93-4.27*d,7.5-3.89*d,13.6+5.74*d],[-.65+.36*d,5.54-.69*d,0],54-2*d,-3+4*d);
  }break}
 case 4:case 5:{
  thrower();
  if(idx===4)focus=aim(osman.head,[.63,-.05,.13],[1.7-1.95*u,-.66+.73*u,6.85-.14*u],51-4*u,2-5*u);
  else{focus=[0,4,0];cam([2.56-2.33*u,2.93+1.27*u,8.65-1.31*u],[.68,3.99+.25*u,.1],58,5-9*u,.19*beat(184))}
  break}
 case 6:case 7:{
  fair();rider();volley();focus=[tx,ty,.35];
  const w=beat(195)+beat(215)+beat(235);
  if(idx===6)cam([tx-1.83+3.05*u,ty+.27+1.39*u,8.77],[tx-.08,ty+.12,0],53-4*u,3-5*u,.82*w);
  else cam([tx+1.34-1.1*u,ty+1.57-1.2*u,7.75-.73*u],[tx,ty+.23,0],49,2-4*u,.83*w);
  break}
 case 8:{
  const a=at(247,260),d=at(254,282);
  on(osman,-3*d,0,-5*d,3-152*a,{...POSES.stand(T),legL:[25*sin(T*15)*a,6,13],legR:[-25*sin(T*15)*a,4,13],armR:[25*sin(T*15)*a,11,15],armL:[-23*sin(T*15)*a,12,14],head:[17+6*a,20,6],lean:14,face:'worry'});
  focus=atBone(osman.trunk,[0,1.2,.1]);
  cam([1.53-2.4*u,4.08-1.5*u,9.35+1*u],[-2.19*d,3.21-.65*d,-2*d],47+4*u,-2+2*u);break}
 case 9:{
  fair();rider();focus=aim(hero.head,[0,-.16,.21],[-.94+1.87*u,-.07-.62*u,4.69+.78*u],40+3*u,-2+4*u);break}
 case 10:{
  const phaseRun=F*.53,brake=at(341,351),run=POSES.run(phaseRun);
  const pose0=mix(run,{head:[-14,0,8],face:'sly',armR:[41,3,13],armL:[-16,13,22],lean:8},brake);
  pose0.face=F<327?'smile':F<345?'focus':'sly';
  const z=-8.4+11*u-1.3*brake;
  on(bro,0,.11*abs(sin(phaseRun))*(1-brake),z,0,pose0);
  focus=atBone(bro.head,[0,-.53,.12]);
  cam([-1.41+1.61*u,.75+1.37*u,z+6.67-1.72*u],[0,1.82+.49*u,z],53-6*u,4-6*u);break}
 case 11:{
  fair();rider();({gap,focus}=press());
  cam([tx-3.1+.37*u,ty+.98-.78*u,3.5-.91*u],[tx+.03,ty,.86],43,-3+4*u,.59*beat(367));break}
 case 12:{
  fair();rider();focus=aim(hero.head,[0,-.023,.25],[.78-1.05*u,.1+.27*u,4.56-1.22*u],40,3-6*u,.39*beat(379));break}
 case 13:{
  fair();rider();
  const p=at(392,414);focus=[hw,6.88-5.34*p,.25];cam([hw-1.92+3.0*u,5.45-.6*p,11.63+.86*u],[hw,5.72-3.37*p,.24],53+5*p,4-6*u,.66*beat(410));break}
 case 14:{
  fair();rider();castJump();
  on(bro,3.85,1.06*sin(PI*u),2.28,-32,{head:[-6,-3,9],armL:[131,14,16],armR:[152,18,12],face:'happy',legL:[13,6,28],legR:[-12,4,9]});
  focus=[-.6,3.11,.2];cam([3.64-6.52*u,5.7+1.43*u,22+1.8*u],[0,3.72+.31*u,.4],58-5*u,-3+4*u);break}
 case 15:{
  fair();rider();
  const raise=at(464,477);
  on(bro,tx+.82,0,1.96,-29,{head:[-3,9+19*raise,-5-8*raise],armR:[21+31*raise,6,31+55*raise],armL:[25,9,16],lean:6-9*raise,face:eyes(F<475?'sly':'grin',[481],2)});
  token.visible=true;token.scale.setScalar(.69);token.position.set(...grip(bro,'R',[0,-1.29,.015]));token.rotation.set(.095,-.3,.28+beat(476));
  focus=atBone(bro.head,[.08,-.16,.14]);cam([tx-.42+.26*u,2.19+.25*u,7.62-.18*u],[tx+1.01,2.65,1.94],46-2*u,-2+3*u);break}
 }
 if(idx!==15)token.scale.setScalar(1);
 return {focus,gap};
}
