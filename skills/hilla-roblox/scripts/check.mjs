import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {validate,captions} from './spec.mjs';
const root=new URL('../assets/',import.meta.url);
const plan=JSON.parse(fs.readFileSync(new URL('blank/episode.json',root)));
const style=fs.readFileSync(new URL('runtime/style.ass',root),'utf8');
validate(plan);
assert.throws(()=>validate({...plan,frames:900}));
assert.throws(()=>validate({...plan,shots:[{...plan.shots[0],start:5}]}));
assert.throws(()=>validate({...plan,props:['../input.png']}));
assert.throws(()=>validate({...plan,captions:[[5,6,'test',true],[5,9,'oops',false]]}));
assert.throws(()=>validate({...plan,captions:[[1,4,'{bad}',true]]}));
const {srt,ass}=captions(plan,style);
assert(srt.includes('00:00:00,133')&&ass.includes('Dialogue: 0,0:00:00.13'));
if(process.argv[2]){
 const p=JSON.parse(fs.readFileSync(path.join(process.argv[2],'episode.json')));
 validate(p);
 for(const file of ['story.js',p.audio,...(p.props||[]),...Object.values(p.voices||{})].filter(Boolean))assert(fs.existsSync(path.join(process.argv[2],file)),file);
 const runs=p.shots.map(q=>q.end-q.start).sort((a,b)=>a-b);
 const median=(runs[Math.floor((runs.length-1)/2)]+runs[Math.floor(runs.length/2)])/2;
 console.log(JSON.stringify({frames:p.frames,seconds:p.frames/p.fps,shots:p.shots.length,medianShot:median,palette:[...new Set(p.shots.map(q=>q.light))],captions:p.captions.length}));
}
console.log('Structure and timing checks passed');
const testPunctuation=captions({...plan,captions:[[0,6,'ياخ!',true],[6,11,'Hey!',false]]},style);
assert(testPunctuation.ass.includes('ياخ!\u200f')&&testPunctuation.srt.includes('ياخ!\u200f'));
assert(!testPunctuation.ass.includes('Hey!\u200f'));
