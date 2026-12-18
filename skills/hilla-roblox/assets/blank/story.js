// Replace this two-shot rehearsal with the requested story.
const parcel=layer();
B(parcel,.98,.9,.8,'#e13647');B(parcel,1.06,.18,.86,'#ff6b66',0,.4);B(parcel,.13,1,.9,'#ffe578');
function direct(idx,u,j){
 const lift=at(1,27),flinch=at(30,39),tilt=beat(37);
 on(hero,0,0,0,-12,{armR:[11+43*lift,6,14+32*lift],lean:7-13*flinch,head:[12-22*flinch,17*lift-27*flinch,10+6*tilt],face:eyes(F<34?'grin':'shock',[26])});
 const gap=attachProp(parcel,hero.elbowR,[0,-1.4,.02],[0,.25,-.12+tilt*.11]);
 let focus;
 if(idx===0){focus=atBone(parcel);cam([3-2*u,3+u,8],[.44,2.7+u*.5,.4],50,3-3*u)}
 else focus=aim(hero.head,[0,0,.34],[-.54+u,.16,3.95],43,-2*tilt);
 return {focus,gap};
}
