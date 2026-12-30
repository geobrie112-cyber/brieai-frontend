// Run with the BRIE Reason 1 worker src directory as the first argument.
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const {default:m,parts}=await import(pathToFileURL(process.argv[2]+'/brain.js'));
if(m.n!==11604992 || m.d!==1792)throw Error('Expected BRIE Reason 1');
const packed=Buffer.concat(parts.map(p=>Buffer.from(p,'base64')));
const rows=m.v.map((_,i)=>packed.subarray(i*m.d/4,i*m.d/4+24));
writeFileSync('web/features.json',JSON.stringify({v:m.v,packed:Buffer.concat(rows).toString('base64')}));
