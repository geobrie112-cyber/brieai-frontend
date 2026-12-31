import fs from 'node:fs';
import {assistant,unpack} from './web/dialogue.js';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync('web/'+p,'utf8');
const db=await unpack(Array.from({length:9},(_,i)=>read('lex-'+i+'.txt')));
const ask=assistant(JSON.parse(read('dialogue.json')),read('study.txt'),read('concepts.txt'),async()=>db,JSON.parse(read('intent.json')));
console.log(db.rows.length,db.index.size)
for(const q of ['what is data  granuality','what is data granularity','what is granularity','What is data granulerity?','Define data granularity with an example','what is the difference between accuracy and precision','Which is finer, 15 minutes or 2 hours?','what is a computer','define democracy','is a robin a bird','is a whale a mammal','compare a cat and a dog','compare cat and dog','tell me about gravity','what is a zebra','what is ram','what is artificial intelligence','define inertia','What is the capital of Zambia?','hey','how are you','I am confused','give me an example','what is the meaning of photosynthesis','what about a transformer','what is electricity','what is networking']){
 const v=await ask(q,{history:[{role:'user',content:'what is data granuality'}]});console.log(q,'=>',v);
}
for(const q of ['what is data  granuality','what is data granularity?','What is data granulerity?','What is the meaning of data granularity'])assert.match(await ask(q),/level of detail/);
const history=[{role:'user',content:'what is data granuality'},{role:'assistant',content:'BRIE · Knowledge'}];
assert.match(await ask('give me an example',{history}),/meter/);
assert.match(await ask('tell me more',{history}),/spikes/);
assert.match(await ask('quiz me',{history}),/granularity/);
assert.match(await ask('Which is finer, 7 minutes or 7 hours?'),/60 times/);
assert.match(await ask('is a whale a mammal'),/cetacean/);
assert.match(await ask('Is a robin a bird?'),/thrush/);
assert.match(await ask('Compare a cat and a dog'),/carnivore/);
assert.match(await ask('What is the capital of Zambia?'),/Lusaka/);
assert.match(await ask('What does photosynthesis mean?'),/light energy/);
assert.match(await ask('how are you?'),/ready/);
assert.match(await ask('hello',{name:'Leya'}),/Leya/);
assert.match(await ask('define democracy'),/political/);
for(const q of ['Solve 5x + 2 = 17','What is 15% of 80?','Miso is older than Kala. Kala is older than Tino. Who is youngest?','Compute current with 12 V and 4 ohms','What is xyzzyxx','/scope privacy','What is my name?'])assert.equal(await ask(q),'',q);
console.log('Dialogue regression checks passed');
