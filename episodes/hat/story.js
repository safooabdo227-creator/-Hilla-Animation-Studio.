// مقاسي ياخ! • A windblown bucket hat • Silent visual draft, 30 fps
// The hat's local origin is the lower edge of the band, above the brim.
const runaway=layer(), cherry='#eb2035', marigold='#ffcc22';
add(runaway,lathe('cherryBucket',[
 [0,.96],[.62,.96],[.74,.91],[.825,.82],[.90,.1],[1.17,-.075],
 [1.25,-.075],[1.27,-.025],[1.225,.035],[.993,.165],[.91,.92],
 [.855,1.004],[.76,1.05],[0,1.05]
],72,.21),cherry);
add(runaway,lathe('bucketTrim',[[.997,.15],[1.002,.19],[.986,.315],[.971,.323]],72),marigold);
add(runaway,badge('star'),marigold,0,.628,.958,-6).scale.setScalar(.64);
const flying=layer();
// Curved air strokes and leaves pass the hat in the direction of the gust.
const slipstream=Array.from({length:8},(_,i)=>{
 const trail=group(flying);
 const length=.85+.4*(i%4);
 const path=new THREE.CatmullRomCurve3([v3(-length,0,0),v3(-length*.58,.088,0),v3(0,0,0)]);
 const streak=new THREE.Mesh(new THREE.TubeGeometry(path,15,.018,6,false),
   new THREE.MeshBasicMaterial({color:0xfffcda,transparent:true,opacity:.8,depthWrite:false}));
 trail.add(streak);
 const petal=orb(trail,.115,['#9ac745','#649d32','#f4a736'][i%3],.09,0,.02);
 petal.scale.set(1.75,.89,.31);
 return {trail,petal,streak};
});
function gust(idx,anchor){
 flying.visible=true;
 slipstream.forEach(({trail,streak,petal},i)=>{
   const run=idx===0?F+2:idx===1?F-26:F-53;
   const t=clamp((run-1.55*i)/(idx===1?17:13));
   const breeze=sin(PI*t);
   trail.visible=t>0&&t<1;
   trail.position.set(anchor[0]+(t-.5)*8,anchor[1]+(i%4-1.6)*.67+.18*sin(i+7*t),anchor[2]+(i%2?-.98:1.46));
   trail.rotation.z=.085*sin(6*t+i)+(idx===0?.23:idx===1?-.02:-.29);
   trail.scale.set(breeze,.9,.9);
   streak.material.opacity=.81*breeze;
   petal.rotation.set(i+10*t,i+7*t,6*t-i);
   petal.visible=i%3!==1;
   petal.scale.set(1.75,.89*breeze,.31);
 });
}
FACES.lookUp={...FACES.shock,look:[13,-25]};
FACES.windSmile={...FACES.smile,look:[-29,-26]};
FACES.fit={...FACES.sly,look:[-21,-14]};
const liftOff=14,plop=65;
const startRim=[-3,1.05*(4.61+.337),0], landing=[3.5,.65*4.61-.109,0];
function direct(idx,u,j){
 const p=phase(liftOff,plop),reach=at(17,28),stretch=at(19,29),flinch=at(16,22);
 const hit=beat(plop,22,7),tiltUp=at(80,88),pride=at(82,91),arms=at(74,87);
 on(dad,-3,0,0,0,{
   face:F<7?'smug':F<10?'wince':F<14?'focus':F<19?'lookUp':F<43?'yell':'shock',
   lean:-6*stretch,roll:-8*stretch,twist:11*stretch,
   armR:[6+144*reach,7+12*reach,6+6*reach],armL:[4+57*stretch,12+27*stretch,11+23*stretch],
   head:[-22*flinch,22*reach,4*reach-4*beat(18)]
 });
 on(bro,3.5,0,0,0,{
   face:F<60?'windSmile':F<65?'lookUp':F<72?'wince':F<76?'gasp':F<84?'grin':F<100?'happy':'fit',
   sq:1-.102*hit,lean:4.5*hit-2*pride,roll:3.6*pride,
   head:[-13*(1-at(59,65))+7*hit-10*tiltUp, -14*(1-at(60,65))-14*tiltUp,-8*tiltUp+4*hit],
   armL:[8+57*arms,4+38*arms,6+21*arms],armR:[6+46*pride,5+32*pride,7+34*pride]
 });
 runaway.visible=true;
 let gap=0;
 if(F<=liftOff){
   // First gust is just a false start. The second carries it away.
   const hop=sin(PI*phase(0,12));
   runaway.position.fromArray(atBone(dad.head,[0,.337+.31*hop,0]));
   runaway.rotation.set(.055*hop,0,.245*hop);
   if(F===0||F>=12) gap=runaway.position.distanceTo(point(dad.head,0,.337,0));
 } else if(F<plop){
   const float=sin(PI*p);
   const pos=pitchArc(startRim,landing,p,3.75);
   pos[0]=lerp(startRim[0],landing[0],p*(1.8-.8*p));
   pos[2]=.44*float;
   runaway.position.fromArray(pos);
   runaway.rotation.set(.21*sin(3*PI*p),TAU*p,-.49*sin(2*PI*p)+.17*sin(5*PI*p));
 } else {
   // The brim covers his eyes. He tilts his head and beams anyway.
   const off=[0,(-.109+.086*max(0,-hit)+.117*tiltUp)/bro.size,0];
   const rim=point(bro.head,...off);
   runaway.position.copy(rim);
   runaway.quaternion.copy(bro.head.getWorldQuaternion(new THREE.Quaternion()));
   runaway.rotateX(-.265*tiltUp+.046*hit);
   runaway.rotateZ(-.07*hit);
   gap=point(runaway).distanceTo(rim);
 }
 const hatCentre=atBone(runaway,[0,.44,0]);
 let focus;
 if(idx===0){
   const pan=at(13,28);
   cam([-1.45+.42*pan,5.85+1.27*pan,7.24+2.15*pan],
       [-3+1.045*pan,4.67+1.27*pan,.13],43+4*pan,2.5*pan);
   focus=F<liftOff?atBone(dad.head):hatCentre;
   gust(idx,[-3,5.46,0]);
 }else if(idx===1){
   // Low angle, tracking the floating star. A hand and then a head peek into the bottom edge.
   const aimAt=[hatCentre[0]+.20*(1-u),hatCentre[1]-.19-.55*u,hatCentre[2]];
   cam([aimAt[0]-1.6+1.9*u,aimAt[1]-2.93+1.13*u,7.4],aimAt,45,4-9*u);
   focus=hatCentre;
   gust(idx,hatCentre);
 }else{
   const settle=at(55,69),push=at(77,104);
   cam([2.8+.9*push,4.44-.74*settle,8.1-1.58*settle-.9*push],
       [3.26+.24*settle,4.32-1.69*settle+.28*push,.02],47,1.1*hit);
   focus=F<plop?hatCentre:atBone(bro.head);
   gust(idx,[3.5,4.02,0]);
 }
 return {focus,gap};
}
