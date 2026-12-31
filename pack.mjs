import fs from 'node:fs';
import v8 from 'node:v8';
import {gzipSync} from 'node:zlib';
import {initial,generate} from './web/full.js';
import {examples} from './web/tasks.js';
const {w,...meta}=v8.deserialize(fs.readFileSync('out.model'));
for(const factor of [32,64,128,256]){
 const m=initial(),delta=new Int8Array(w.length);
 for(let i=0;i<w.length;i++){
   const x=Math.round((w[i]-m.w[i])*factor);
   delta[i]=Math.max(-127,Math.min(x,127));m.w[i]+=delta[i]/factor;
 }
 Object.assign(m,meta);
 const zip=gzipSync(delta,{level:6});
 let good=0;
 for(const e of examples(1))if(generate(m,e.prompt)===e.completion.replace('. ','.\n'))good++;
 console.log(factor,zip.length,good);
 if(good===40){fs.writeFileSync('web/reason-release.json',JSON.stringify({...meta,factor,delta:zip.toString('base64')}));break}
}
