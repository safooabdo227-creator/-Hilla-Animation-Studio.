// Hilla • local, frame-indexed renderer. Node 18+ with no npm dependencies.
import {spawn,spawnSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';
import {createHash,randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {validate, captions} from './spec.mjs';
const [dir,...args]=process.argv.slice(2);
if(!dir)throw Error('Use node render.mjs EPISODE_FOLDER [--draft] [--samples|--range A B] [--software]');
const root=fileURLToPath(new URL('../assets/runtime/',import.meta.url));
process.chdir(dir);
const win=process.platform==='win32', linux=process.platform==='linux';
const read=f=>fs.readFileSync(f,'utf8'),exists=f=>!!f&&fs.existsSync(f);
const plan=JSON.parse(read('episode.json')),fps=plan.fps,total=plan.frames;
validate(plan);
const W=args.includes('--draft')?288:args.includes('--hd')?1080:720,H=W*16/9,shadow=plan.shadow??0;
const samples=args.includes('--samples'), partial=args.includes('--range');
assert(!partial||!samples,'Run --samples separately from --range');
const from=partial?Number(args[args.indexOf('--range')+1]):0;
const to=partial?Number(args[args.indexOf('--range')+2]):total;
assert([from,to].every(Number.isInteger)&&from>=0&&to>from&&to<=total,'Invalid frame range');
assert(args.every(x=>['--range','--samples','--software','--draft','--hd'].includes(x)||partial&&/^\d+$/.test(x)),'Unknown option');
const frames=samples?Array.from(new Set(plan.shots.flatMap(q=>[q.start,Math.floor((q.start+q.end-1)/2),q.end-1]))):Array.from({length:to-from},(_,i)=>i+from);
const mp4='Hilla_'+W+(partial?'_'+from+'_'+to:'')+'.mp4';
const msg='Use Node 18+, Chrome or Edge, FFmpeg with ffprobe, libass and libx264.';
function locate(name){
 const bin=name+(win?'.exe':'');
 return [process.env[name.toUpperCase()],path.resolve('tools',bin),path.resolve('tools','bin',bin),path.resolve(bin),...process.env.PATH.split(path.delimiter).map(dir=>path.join(dir,bin))].find(exists)
}
function run(bin,params){
 const x=spawnSync(bin,params,{encoding:'utf8',windowsHide:true,maxBuffer:2**23});
 if(x.error)throw x.error;
 if(x.status!==0)throw new Error((x.stderr||x.stdout||'Command failed').slice(-2400));
 return x.stdout+'\n'+x.stderr
}
function findChrome(){
 const candidates=[process.env.CHROME,...['ProgramFiles','ProgramFiles(x86)','LOCALAPPDATA'].flatMap(v=>process.env[v]?['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe'].map(f=>path.resolve(process.env[v],f)):[]),
 '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
 ...['google-chrome','google-chrome-stable','chromium','chromium-browser','microsoft-edge','chrome','msedge'].map(locate)];
 return candidates.find(exists)
}
const ffmpeg=locate('ffmpeg'),probe=locate('ffprobe'),chrome=findChrome();
if(!chrome||!ffmpeg||!probe)throw Error('Missing '+[!chrome&&'Chrome/Edge',!ffmpeg&&'FFmpeg',!probe&&'ffprobe'].filter(Boolean).join(', ')+'. '+msg);
if(!/\bass\s+V->V/.test(run(ffmpeg,['-hide_banner','-filters']))||!run(ffmpeg,['-hide_banner','-encoders']).includes('libx264'))throw Error(msg);
const inspect=f=>JSON.parse(run(probe,['-v','error','-show_entries','stream=codec_type,width,height,nb_frames,duration,r_frame_rate,sample_rate,channels','-of','json',f])).streams;
if(plan.audio){
 const audio=inspect(plan.audio).find(x=>x.codec_type==='audio');
 assert(audio&&Math.abs(audio.duration-total/fps)<1/fps&&+audio.sample_rate===48000&&audio.channels===2,'Use a 48 kHz stereo mix matching the cut to within one frame');
}
const {ass,srt}=captions(plan,read(root+'style.ass'));
const map=new Map();
const reg=(k,b)=>{assert(!map.has(k),'Reserved or repeated filename '+k);map.set(k,Buffer.from(b))};
reg('film.html',read(root+'index.html'));
reg('episode.json',JSON.stringify(plan));
reg('timeline.js',[read(root+'engine.js'),read(root+'stage.js'),read('story.js'),read(root+'play.js')].join('\n'));
for(const n of ['NotoKufiArabic-Bold.ttf','vendor/three/three.module.js','vendor/three/addons/utils/BufferGeometryUtils.js','vendor/three/addons/environments/RoomEnvironment.js','vendor/three/addons/loaders/GLTFLoader.js','vendor/three/addons/geometries/RoundedBoxGeometry.js'])reg(n,fs.readFileSync(root+n));
for(const n of [...(plan.props||[]),...Object.values(plan.voices||{})])reg(n,fs.readFileSync(n));
const hash=createHash('sha256').update('hilla-v1-'+W+'-'+shadow);
for(const [k,v] of map)hash.update(k).update(v);
const cache='_render/'+hash.digest('hex').slice(0,16);
const num=i=>String(i).padStart(4,'0'), file=i=>cache+'/'+num(i)+'.png';
fs.mkdirSync(cache+'/fonts',{recursive:true});
fs.copyFileSync(root+'NotoKufiArabic-Bold.ttf',cache+'/fonts/NotoKufiArabic-Bold.ttf');
fs.writeFileSync(cache+'/text.ass',ass);fs.writeFileSync('Hilla.srt',srt);
const png=b=>b.length>80&&b.readUInt32BE(0)===0x89504e47&&b.readUInt32BE(16)===W&&b.readUInt32BE(20)===H&&b.toString('ascii',b.length-8,b.length-4)==='IEND';
const needed=frames.filter(i=>samples||!exists(file(i))||!png(fs.readFileSync(file(i))));
console.log('Hilla', W, H, total, 'frames',plan.shots.length,'shots',cache);
console.log('Frame cache:',cache,'  Reusing',frames.length-needed.length,'of',frames.length,'frames');
const mime={'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf','.html':'text/html'};
const prefix='/'+randomBytes(18).toString('hex')+'/';
const page=map.get('film.html').toString().replace('<head>',`<head><script>
const sendFailure=reason=>fetch('failure',{method:'POST',body:String(reason).slice(0,1800)}).catch(()=>{});
addEventListener('error',e=>sendFailure(e.message||'Browser error'));
addEventListener('unhandledrejection',e=>sendFailure(e.reason));
addEventListener('load',async()=>{
 try{
  for(let tries=0;!window.ready&&tries<1200;tries++)await new Promise(r=>setTimeout(r,100));
  if(!window.ready)throw Error('Scene failed to initialize. Try node render.mjs --software');
  const c=document.querySelector('#c');
  c.addEventListener('webglcontextlost',()=>sendFailure('WebGL context lost. Resume with --software.'));
  for(const i of ${JSON.stringify(needed)}){
   const state=window.frame(i);
   if(!state.ok)throw Error('Subject out of view or bad contact at '+i+JSON.stringify(state));
   if(${samples}){const before=c.toDataURL();window.frame(i===0?${total-1}:0);window.frame(i);if(before!==c.toDataURL()) throw Error('Seek mismatch at '+i)}
   if(state.f!==i)throw Error('Timeline is out of sync at '+i);
   const img=await new Promise(r=>c.toBlob(r,'image/png'));
   if(!img)throw Error('No pixels at '+i);
   const res=await fetch('frame/'+i,{method:'POST',body:img});
   if(!res.ok)throw Error('Write failed at '+i);
  }
 }catch(e){sendFailure(e.stack||e)}
});
</script>`);
async function render(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'hilla-'));
 let proc,timer,done,fail,port,pos=0,logs='';
 const start=Date.now();
 const wait=new Promise((resolve,reject)=>{done=resolve;fail=reject});
 const timeout=()=>{clearTimeout(timer);timer=setTimeout(()=>fail(Error('The browser stopped responding. Retry with --software. '+logs)),150000)};
 const server=http.createServer(async(req,res)=>{
   function reply(code,b='',type='text/plain'){res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store'});res.end(b)}
   try{
    if(req.headers.host!=='127.0.0.1:'+port||!req.url.startsWith(prefix))return reply(404);
    const key=req.url.slice(prefix.length).split('?')[0];
    if(req.method==='GET'&&map.has(key)&&mime[path.extname(key)]){
      return reply(200,key==='film.html'?page:map.get(key),mime[path.extname(key)])
    }
    if(req.method!=='POST'||!['failure','frame/'+needed[pos]].includes(key))return reply(404);
    const chunks=[];let size=0;
    for await(const part of req){size+=part.length;if(size>16000000)throw Error('Image size limit');chunks.push(part)}
    const data=Buffer.concat(chunks);
    if(key==='failure')throw Error(data.toString());
    const id=needed[pos],out=file(id);
    if(!png(data))throw Error('Invalid frame '+id);
    fs.writeFileSync(out+'.part',data);fs.renameSync(out+'.part',out);
    pos++;timeout();reply(200);
    if(pos===1||pos===needed.length||pos%15===0){
     const left=Math.ceil((Date.now()-start)*(needed.length-pos)/pos/60000);
     console.log('Frame',num(id),'  ',pos+'/'+needed.length,'  '+(100*pos/needed.length).toFixed(1)+'%  ',pos>=15?'~'+left+' min left':'')
    }
    if(pos===needed.length)done()
   }catch(e){reply(500);fail(e)}
 });
 const stop=()=>{if(proc&&proc.exitCode===null)proc.kill();server.closeAllConnections?.();server.close()};
 const interrupt=()=>{stop();console.log('Saved completed frames. Run again to resume.');process.exit(130)};
 process.once('SIGINT',interrupt);
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  port=server.address().port;
  const flags=['--headless=new','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--mute-audio','--window-size=540,960'];
  if(linux&&(process.getuid?.()===0||process.env.HILLA_CONTAINER==='1'))flags.push('--no-sandbox');
  if(linux&&!process.env.DISPLAY||args.includes('--software'))flags.push('--use-angle=swiftshader');
  proc=spawn(chrome,[...flags,'http://127.0.0.1:'+port+prefix+'film.html?w='+W+'&aa=1&shadow='+shadow],{windowsHide:true,stdio:['ignore','ignore','pipe']});
  proc.stderr.on('data',c=>{logs=(logs+c.toString()).slice(-900)});
  proc.once('error',fail);
  proc.once('exit',code=>{if(pos<needed.length)fail(Error('Browser exited ('+code+'). '+logs))});
  timeout();await wait
 }finally{
  clearTimeout(timer);stop();process.removeListener('SIGINT',interrupt);
  await new Promise(r=>setTimeout(r,380));try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:2})}catch{}
 }
}
if(needed.length)await render();
if(samples)console.log('Sample frames saved in '+path.resolve(cache));
else{
 console.log('Encoding', plan.audio||'silent scene');
 const dest=cache+'/export.mp4';
 const vf='settb=1/30,setpts=PTS+'+from+',ass='+cache+'/text.ass:fontsdir='+cache+'/fonts,setpts=PTS-STARTPTS,scale=out_color_matrix=bt709,format=yuv420p';
 run(ffmpeg,['-v','error','-y','-framerate','30','-start_number',String(from),'-i',cache+'/%04d.png',...(plan.audio?['-ss',String(from/fps),'-i',plan.audio]:['-f','lavfi','-i','anullsrc=r=48000:cl=stereo']),'-map','0:v:0','-map','1:a:0','-vf',plan.captions.length?vf:'scale=out_color_matrix=bt709,format=yuv420p','-t',String((to-from)/fps),'-r','30','-fps_mode','cfr','-c:v','libx264','-preset','fast','-crf','16','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','224k','-ar','48000','-movflags','+faststart',dest]);
 const tracks=inspect(dest),v=tracks.find(x=>x.codec_type==='video'),a=tracks.find(x=>x.codec_type==='audio');
 assert(v?.width===W&&v.height===H&&v.r_frame_rate==='30/1'&&+v.nb_frames===to-from&&Math.abs(+v.duration-(to-from)/fps)<.002,'Picture verification failed');
 assert(a?.channels===2&&+a.sample_rate===48000&&Math.abs(+a.duration-(to-from)/fps)<.04,'Audio verification failed');
 fs.renameSync(dest,mp4);fs.writeFileSync(mp4+'.json', JSON.stringify({tracks,cache,shots:plan.shots.length,from,to,audio:plan.audio},null,2));
 console.log('Verified '+v.nb_frames+' frames and stereo audio. Saved '+path.resolve(mp4))
}
