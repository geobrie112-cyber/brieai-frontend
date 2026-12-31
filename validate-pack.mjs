import {initial,generate} from './web/full.js';
import {decode} from './web/checkpoint.js';
import {examples,compilePack,route,solve,tasks} from './web/tasks.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const m=await decode(JSON.parse(fs.readFileSync('web/reason-release.json')),initial());
const raw=fs.readFileSync(process.argv[2],'utf8');
const seen=new Set(raw.trim().split('\n').map(s=>JSON.parse(s).prompt));
assert.equal(seen.size,40000);
assert.deepEqual(compilePack(raw).routes,m.pack.routes);
let n=0;
for(const [pattern,task] of m.pack.routes){
  let i=0;
  const q='Please '+pattern.replaceAll('#',()=>String([1201,17,13,11][i++]))+'?';
  assert(!seen.has(q));
  assert.equal(route(m.pack,q),task,q);
  assert.equal(generate(m,q),tasks[task][0]+'.\n'+solve(task,q),q);
  n++;
}
console.log(n,'fresh variants verified');
for(const [q,a] of [
  ['Compute current with 12 V and 4 ohms','3 A'],
  ['Calculate power with 24 V and 3 A','72 W'],
  ['What is 15% of 80','12'],
  ['Solve 5x + 2 = 17','3'],
  ['Find hypotenuse with legs 3 m and 4 m','5 m'],
  ['Find resistance with 12 V and 2 A','6 Ω'],
  ['Integrate x from 2 to 6','16'],
  ['Calculate series current for 36 volts and resistors of 3 ohms and 9 ohms','3 A'],
  ['Find current with 12 V and 0 ohms',''],
  ['Tell me a story',''],
  ['Find power with -24 V and 3 A','']
]){
  assert(!seen.has(q));const answer=generate(m,q);
  console.log(q,answer);
  assert(a?answer.endsWith('= '+a):answer==='');
}
