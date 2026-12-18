function render(i){
 if(!Number.isInteger(i)||i<0||i>=cut.frames)throw Error('Frame outside cut');
 T=i/30;F=i;
 layers.forEach(k=>k.visible=false);
 const idx=cut.shots.findIndex(s=>i<s.end),q=cut.shots[idx],u=(i-q.start)/Math.max(1,q.end-q.start-1);
 street(q.light);
 const {focus,gap=0}=direct(idx,u,i-q.start);
 gl.render(scene,camera);
 const ndc=v3(...focus).project(camera).toArray();
 const ok=ndc.every(a=>Number.isFinite(a)&&abs(a)<=1.001)&&gap>=0&&gap<.025;
 return window.audit={f:i,ok,idx,ndc,gap,fov:camera.fov,eye:camera.position.toArray()}
}
window.frame=render;window.ready=true;
