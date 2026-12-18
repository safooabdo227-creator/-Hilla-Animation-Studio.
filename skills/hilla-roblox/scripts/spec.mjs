import assert from 'node:assert/strict';
export function validate(p) {
  assert(p.fps===30 && Number.isInteger(p.frames)&&p.frames>0,'Use a positive integer length at 30 fps');
  const safeName=x=>typeof x==='string'&&/^[A-Za-z0-9_-]+\.[a-zA-Z0-9]+$/.test(x);
  assert(!p.audio||safeName(p.audio),'Put the mix in the episode folder');
  for (const file of p.props||[])assert(safeName(file)&&/\.(png|jpg|glb)$/.test(file),'Declare local image or GLB files only');
  for(const n of Object.values(p.voices||{}))assert(/^[A-Za-z][A-Za-z0-9_-]{0,35}\.mouth\.json$/.test(n),'Use local actor.mouth.json files');
  let t=0;
  assert(Array.isArray(p.shots)&&p.shots.length>0);
  for (const q of p.shots){
    assert(q.start===t && Number.isInteger(q.end)&&q.end>t&&q.name,'Invalid cut at '+t);
    assert(['day','dusk','night','room','warm','store'].includes(q.light),'Unknown light at '+t);
    t=q.end;
  }
  assert(t===p.frames,'Incomplete timeline');
  t=0;
  for(const [a,b,line,hot,y] of p.captions){
    assert(Number.isInteger(a)&&Number.isInteger(b)&&a>=t&&a<b&&b<=p.frames,'Check caption time at '+a);
    assert(line.trim()&&!/[{}\\\r\n]/.test(line)&&typeof hot==='boolean','Invalid subtitle');
    assert(y===undefined||(y>=150&&y<=1080),'Check mobile subtitle safety');
    t=b
  }
  assert([undefined,0,512,1024,2048].includes(p.shadow));
}
export function captions(p,header){
  const time=(f,srt=false)=>{
    const rate=srt?1000:100,t=Math.round(rate*f/30),s=Math.floor(t/rate);
    const z=(v,n=2)=>(''+v).padStart(n,'0');
    return z(Math.floor(s/3600),srt?2:1)+':'+z(Math.floor(s/60)%60)+':'+z(s%60)+(srt?',':'.')+z(t%rate,srt?3:2);
  };
  let ass=header.trimEnd()+'\n',srt='\uFEFF';
  p.captions.forEach(([a,b,txt,hot,y=970],j)=>{
     const len=txt.replace(/[\u064b-\u065f\u0640]/g,'').length;
     // Trailing neutrals follow Arabic text direction in libass and SRT players.
     if (/\p{Script=Arabic}/u.test(txt) && /[.!?؟،…]$/.test(txt)) txt+='\u200f';
     const size=Math.min(hot?132:123,Math.round(1150/len));
     const tag=String.raw`{\pos(360,${y})\fs${size}\1c${hot?'&H0025D6FF&':'&H00FFFFFF&'}\fscx88\fscy88\t(0,58,\fscx104\fscy104)\t(58,110,\fscx100\fscy100)}`;
     ass+='Dialogue: 0,'+time(a)+','+time(b)+',B,,0,0,0,,'+tag+txt+'\n';
     srt+=(j+1)+'\n'+time(a,true)+' --> '+time(b,true)+'\n'+txt+'\n\n';
  });return {ass,srt};
}
