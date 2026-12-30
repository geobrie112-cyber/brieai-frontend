const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let events=[],ctx={fetch:async()=>({json:async()=>JSON.parse(fs.readFileSync('web/features.json'))}),performance,atob,postMessage:d=>events.push(d)};
vm.runInNewContext(fs.readFileSync('web/learn.js','utf8'),ctx);
(async()=>{
 const run=async data=>{events=[];await ctx.onmessage({data});return events.at(-1)};
 const raw=fs.readFileSync('web/studio.js','utf8').split("$('raw').value=")[1].split(';')[0];
 const sample=vm.runInNewContext(raw);
 let {done:model}=await run({raw:sample,epochs:15,rate:.2});
 assert(model);assert(events.at(-2).loss<events.find(e=>e.epoch).loss);
 const {answer}=await run({ask:'Power unit',model});
 console.log(answer);assert.equal(answer,'Power is measured in watts.');
 let r=await run({raw:'{"prompt":"Energy","completion":"Joules."}',epochs:5,rate:.2,model});
 assert.equal(r.done.epochs,20);assert(r.done.v.includes('Joules'));
 assert((await run({raw:'{bad'})).error);
 assert((await run({raw:'hello world\n'.repeat(10),epochs:1,rate:.2})).done);
 assert.equal(events[0].hold,1);console.log('Passed');
})().catch(e=>{console.error(e);process.exitCode=1});
