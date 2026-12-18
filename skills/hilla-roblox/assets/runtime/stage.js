// Shot-indexed director. Each frame is evaluated from scratch, including light and face.
const cut=await (await fetch('episode.json')).json();
const at=(a,b)=>smooth(a,b,F), beat=(a,hz=22,d=6)=>wobble((F-a)/30,hz,d);
const phase=(a,b)=>clamp((F-a)/(b-a));
const pathAt=(a,b,u)=>a.map((x,k)=>lerp(x,b[k],u));
const pitchArc=(a,b,u,high)=>{const p=pathAt(a,b,u);p[1]+=4*high*u*(1-u);return p};
const atBone=(bone,xyz=[0,0,0])=>point(bone,...xyz).toArray();
const grip=(actor,side='R',offset=[0,-.9,.44])=>atBone(actor['elbow'+side],offset);
const keypose=(rows)=>{
  let j=rows.findIndex(([f])=>f>=F);
  if(j<0)return rows.at(-1)[1];
  if(!j)return rows[0][1];
  return mix(rows[j-1][1],rows[j][1],at(rows[j-1][0],rows[j][0]));
};
function eyes(state,starts=[],len=3){return starts.some(f=>F>=f&&F<f+len)?'blink':state}
function aim(bone,off,eye,fov,roll=0,shake=0){
 const p=atBone(bone,off);cam(p.map((v,i)=>v+eye[i]),p,fov,roll,shake);return p
}
function solveRun(actor,x,z0,z1,start,end,going=0){
 const u=phase(start,end),d=abs(z1-z0),ph=u*d*PI/(actor.size*2.68);
 const gait=POSES.run(ph);gait.y=.18*abs(cos(ph));
 return on(actor,x,0,lerp(z0,z1,u),going,gait);
}
function attachProp(obj,target,offset,angles=[0,0,0]){
 obj.visible=true;const p=point(target,...offset);
 obj.parent.worldToLocal(obj.position.copy(p));obj.rotation.set(...angles);
 return p.distanceTo(obj.getWorldPosition(v3()));
}
// Only explicit, visible dialogue uses these four initial mouth states.
const speech=Object.fromEntries(await Promise.all(Object.entries(cut.voices||{}).map(async ([actor,path])=>{
 const frames=await (await fetch(path)).json();
 if(frames.length!==cut.frames||frames.some(k=>![0,1,2,3].includes(k)))throw Error('Bad mouth track for '+actor);
 return [actor,frames];
})));
function talk(actor,base='smile'){
 const k=speech[actor]?.[F]||0;
 if(!k)return base;
 const id=base+'-voice'+k;
 FACES[id]??={...FACES[base],mouth:['line','teeth','o','yell'][k]};
 return id;
}
