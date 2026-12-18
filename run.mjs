import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const root = [process.env.HILLA_PROJECT, here, join(here,'Hilla')].filter(Boolean).map(x=>resolve(x)).find(x=>
 ['episodes/drop/episode.json','episodes/drop/story.js','episodes/drop/mix.wav','skills/hilla-roblox/assets/runtime/engine.js','skills/hilla-roblox/scripts/render.mjs'].every(p=>existsSync(join(x,p)))
);
if(!root) throw Error('Extract Hilla-Muse.zip here, or set HILLA_PROJECT to the extracted Hilla folder.');
process.argv.splice(2,0,join(root,'episodes','drop'));
await import(pathToFileURL(join(root,'skills','hilla-roblox','scripts','render.mjs')).href);
