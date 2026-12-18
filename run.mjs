import {fileURLToPath} from 'node:url';
const demo=fileURLToPath(new URL('./episodes/drop/',import.meta.url));
process.argv.splice(2,0,demo);
await import('./skills/hilla-roblox/scripts/render.mjs');
