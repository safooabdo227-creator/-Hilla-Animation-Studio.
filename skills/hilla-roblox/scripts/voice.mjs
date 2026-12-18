// Extract amplitude from an isolated, aligned actor stem. Narration does not belong here.
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import {validate} from './spec.mjs';
const [dir,name,stem,...windows]=process.argv.slice(2);
assert(dir&&/^[A-Za-z][A-Za-z0-9_-]{0,35}$/.test(name)&&stem&&windows.length,'Use node voice.mjs DIR ACTOR aligned-voice.wav 15-45 56-78');
const p=JSON.parse(fs.readFileSync(path.join(dir,'episode.json'),'utf8'));
validate(p);
const data=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-i',stem,'-ac','1','-ar','12000','-t',String(p.frames/30),'-f','s16le','pipe:1'],{maxBuffer:p.frames*800+8192});
assert(data.status===0,data.stderr?.toString()||'Audio decode failed');
const samples=new Int16Array(data.stdout.buffer,data.stdout.byteOffset,data.stdout.byteLength/2);
const frames=Array(p.frames).fill(0);
for(const range of windows){
 const [a,b]=range.split('-').map(Number);
 assert(/^\d+-\d+$/.test(range)&&a>=0&&b>a&&b<=p.frames&&b<=Math.ceil(samples.length/400),'Check speech window '+range);
 for(let i=a;i<b;i++){
  const energy=Math.sqrt(samples.subarray(i*400,(i+1)*400).reduce((v,s)=>v+s*s,0)/400)/32768;
  frames[i]=energy<.015?0:energy<.055?1:energy<.14?2:3;
 }
}
const file=path.join(dir,name+'.mouth.json');
fs.writeFileSync(file,JSON.stringify(frames),{flag:'wx'});
console.log('Merge this key into the voices object of episode.json after reviewing the timing:',name,'->',path.basename(file));
