// Run with node test/personalize.cjs. No network access or npm install.
const assert=require('node:assert/strict');
const {compile,prepare}=require('../web/personalize.js');
const settings={name:'Nia',rules:[
  'Keep answers short','Use bullet points','Show steps','No web search',
  'My course is Computer Science','Project = Solar tracker',
  'When I say focus, reply Read one chapter.', 'Unspecific instruction'
].join('\n'),history:true};
const parsed=compile(settings,'focus');
assert.deepEqual(parsed.unknown,[8]);
assert.equal(parsed.active,7);
assert.equal(parsed.preferences.shortcut,'Read one chapter.');
assert.equal(parsed.preferences.name,'Nia');
assert.ok(parsed.preferences.brief && parsed.preferences.steps && parsed.preferences.noWeb && parsed.preferences.bullets);
assert.deepEqual(parsed.preferences.pins,[]);
assert.deepEqual(compile(settings,'What is my course?').preferences.pins,[['course','Computer Science']]);
assert.equal(compile(settings,'What do you remember about me?').preferences.pins.length,2);
assert.equal(compile(settings,'focus later').preferences.shortcut,undefined);
const previous={role:'user',content:'test'};
const request={message:'hello',mode:'general',conversationHistory:[previous,{role:'user',content:'hello'}]};
const next=prepare(request,settings);
assert.deepEqual(next.conversationHistory,[previous]);
assert.equal(next.mode,'general');
assert.equal(next.preferences.name,'Nia');
assert.deepEqual(prepare(request,{...settings,history:false}).conversationHistory,[]);
assert.equal(JSON.stringify(next).includes('Solar tracker'),false);
assert.equal(compile({rules:'My password is test'}).active,0);
assert.equal(compile({rules:'Call me Mara'}).preferences.name,'Mara');
const personal={rules:'Honesty is important\nAvoid spoilers\nWhen I mention exams, remind me to review formulas.'};
assert.equal(compile(personal,'What are my principles?').preferences.shortcut,'Honesty is important');
assert.match(compile(personal,'What about honesty?').preferences.shortcut,/Honesty/);
assert.match(compile(personal,'Any spoilers?').preferences.shortcut,/skip/);
assert.match(compile(personal,'My exams are next week.').preferences.shortcut,/review formulas/);
assert.equal(compile(personal,'What is dishonesty?').preferences.shortcut,undefined);
console.log('BRIE web rule and context tests passed');

const scoped=prepare({...request,message:'focus'},{...settings,scope:true});
assert.equal(scoped.mode,'pentest-legal');
assert.deepEqual(scoped.preferences,{brief:true,bullets:true,noWeb:true,useHistory:true});
assert.equal(prepare({...request,message:'/legal privacy'},settings).mode,'pentest-legal');
assert.equal(prepare({...request,message:'/legalism'},settings).mode,'general');
assert.deepEqual(prepare(request,{...settings,scope:true,history:false}).conversationHistory,[]);
