# Episode contract

Treat all intervals as [first, end), using integer 30 fps frames. Keep the mix inside the job. Use a simple filename. The numbered shot order is the only camera clock. Label each cut by its storytelling function.

```json
{"fps":30,"frames":67,"audio":null,"shadow":0,
 "shots":[{"start":0,"end":35,"name":"Hand","light":"day"},
          {"start":35,"end":67,"name":"Reveal","light":"dusk"}],
 "captions":[[0,19,"في الحِلّة",false],[19,34,"دي",true,968]]}
```

- Set audio to "mix.wav" for a recorded mix. Null produces a silent AAC track. Subtitle entries take start, end, phrase, gold emphasis flag and optional y in 720×1280 coordinates. Use one or two words, a spoken onset and a clear lower third. Positions 900–1030 work well. Keep shot text clear of the caption band.
- Choose day, dusk, night, room, warm or store lighting for each shot. The street is on by default. For interiors set road.visible=false and show a custom layer. Use the selected palette with practical light and an actual set. For contact shadows keep shadow at 0. For additional PCF shadows try 512 or 1024 and review the result.
- Include optional props as an array of unique local .glb, .jpg or .png names. Load only assets you have permission to use. Import GLTFLoader from three/addons/loaders/GLTFLoader.js for a self-contained original GLB.
- Optional voice windows use `node scripts/voice.mjs DIR aunt isolated.wav 24-43 60-78` from the skill folder. The file must be a stem aligned at frame zero. Register "voices":{"aunt":"aunt.mouth.json"} in the episode. Set face:talk('aunt','smile') on that actor while speaking. Adjust 0/1/2/3 mouth keys by ear for closures, teeth, round and open vowels. The volume estimate cannot resolve phonemes. Set speech to zero for listening, breathing and narration. No voice synthesis is included.

## Scene authoring

Declare geometry once at module level. The renderer joins engine.js, stage.js, your story.js and play.js in this order. Never edit the installed runtime for a single episode. Define direct(idx,u,j), where idx is the shot index from 0, u runs 0–1 and j is a local frame. Absolute frame F and seconds T are available. Return {focus, gap} where focus is the true target as [x,y,z] in world coordinates and gap is an optional measured contact error in studs. During a grip compare two real positions. The renderer fails on a declared error of 0.025 or larger, or when focus is outside the camera. This cannot detect an occluding object. Inspect visually.

- World units are studs. A standard performer is 5.2 high, looking along +Z. Use layer() for a set, group(parent,x,y,z) for an anchor, B(parent,w,h,d,color,x,y,z,bevel) for a rounded prop, cyl(parent,r,h,color,x,y,z,rx,ry,rz) or orb(parent,r,color,x,y,z). Use label(parent,w,h,text,bg,fg,x,y,z,sizeFraction) for an Arabic sign. Set the active layer visible inside direct. Use blob for floor shadows. Bake only stationary groups that share geometry attributes.
- Use hero, bro, dad, mom, neighbor or osman. Example new performer: person({shirt:'#1ab095',pants:'#193157',hoodie:true,hair:['curly','#301b25'],skin:'#a9623d'},.91). Position with on(actor,x,y,z,yawDegrees,pose). Use lean, twist, roll, sq, head:[nod,turn,tilt], armL and armR:[forward,spread,bend], legL and legR:[forward,spread,knee]. L is picture left at yaw 0. Use air:true for jumps or sitting. Face names include smile, focus, sideeye, sly, shock, scared, glance, relief, wince, happy and dizzy. Use eyes('focus',[17,68]) for blinks. POSES.run(phaseRadians), POSES.sit(T) and keypose([[first,poseA],[last,poseB]]) are starting points.
- For hand contact use the grip guide below. Use pitchArc(start,end,u,height) for tossed objects. Stage anticipation and release before the flight. End the arc on an actual contact plane. Delay secondary motion with beat(frame,hz,decay). Reset all visible scales, positions, materials and parent offsets on each frame. Avoid frame counters, random calls during playback and accumulating transforms.
- cam(eye,lookAt,verticalFov,rollDegrees,shake) sets the lens. aim(actor.head,[0,-.1,.3],[.5,0,4.2],43) also returns the tracked world anchor. Use at(a,b) for smooth progression and phase(a,b) for a clamped linear ramp. Inspect the safe area at both ends of a moving shot. Give a cut a reason, such as a reveal or a change in power.
- Compare to badr-metrics.json for measured pacing. Badr has 47 camera runs in 71.3 seconds with a median of 41 frames. Let the new script set the rhythm. Check framing, mood, movement, voice timing and prop contacts separately. Document only what the test actually verifies.

## Holding and releasing props

- A hand spans y = −0.89 to +0.13 in elbow coordinates. For a narrow handle, put the origin of a new group at the grasp point on the shaft. Build the object around that origin, then pose the actor and attach the group each frame. The handle should pass through the hand. An offset like [0,-1.3,0] is a possible **centre of a large ball** next to the palm and will leave a thin shaft floating.
- Example for a baton, with a rotated grip and an independent check against the shaft mesh. Define the group and mesh once. Use the function inside direct() after on(), returning the resulting gap alongside focus. Use a separate child group to animate opening parts.

```js
const baton = layer();
const shaft = cyl(baton,.065,1.8,'#644026',0,.55,0);
function holdBaton(actor,tilt){
  const palm = [0,-.54,0];
  attachProp(baton,actor.elbowR,palm,[0,0,tilt]);
  const hand = grip(actor,'R',palm);
  const contact = atBone(shaft,[0,-.55,0]);
  return Math.hypot(...contact.map((x,i)=>x-hand[i]));
}
```

- Inspect at full extension, maximum tilt and each side view. Check the prop silhouette in both folded and extended poses. Keep support ribs beneath fabric, handles in the hand and the other actor's reaction unobstructed. For a toss, start the free path at the last world position of the held object.
