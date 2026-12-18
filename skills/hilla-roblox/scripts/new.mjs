import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=process.argv[2];
if (!dir||fs.existsSync(dir))throw Error('Choose a new destination. Existing episodes are protected.');
fs.mkdirSync(path.dirname(dir),{recursive:true});
fs.cpSync(fileURLToPath(new URL('../assets/blank/',import.meta.url)),dir,{recursive:true,force:false,errorOnExist:true});
console.log('Edit episode.json and story.js in',dir);
