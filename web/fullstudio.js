'use strict';
const $=id=>document.getElementById(id);
let big='',stored=false,model,worker,timer,points=[],busy=false;
function status(s,bad=false){$('status').textContent=s;$('status').className=bad?'bad':''}
function controls(lock){
  busy=lock;
  $('publish').disabled=lock||!model;
  $('active').disabled=lock||!stored;
  for(const id of ['start','sample','file','raw','epochs','rate','import','pack','clear'])$(id).disabled=lock;
  for(const id of ['export','erase','resume','ask'])$(id).disabled=lock||!model;
  $('stop').disabled=!worker;
}
function storage(action,value){
  return new Promise((ok,fail)=>{
    const req=indexedDB.open('brie-studio',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('models');
    req.onerror=()=>fail(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('models',action==='get'?'readonly':'readwrite'),store=tx.objectStore('models');
      const op=action==='put'?store.put(value,'reason1'):store[action]('reason1');
      tx.oncomplete=()=>{db.close();ok(op.result)};
      tx.onabort=()=>{db.close();fail(tx.error)};
    };
  });
}
function mode(on){
  try{localStorage.setItem('brie-full-chat',on?'1':'0');$('active').checked=on}
  catch{$('active').checked=false;status('Chat preference could not be saved.',true)}
}
$('active').onchange=()=>mode($('active').checked);
function show(){
  $('saved').textContent=model?model.epochs+' epochs · '+model.v.length+' tokens · '+model.w.length.toLocaleString()+' trainable weights':'No full model saved here yet.';
  $('reply').hidden=true;
  controls(false);
}
async function save(m){
  controls(true);
  try{await storage('put',m);stored=true;status('Saved in this browser. Test below or open main chat.');mode(true)}
  catch{stored=false;mode(false);status('Storage full. Export before leaving. Chat still has the previous saved model.',true)}
  model=m;show();
}
function dataset(raw,name){
  big=raw.length>1000000?raw:'';
  $('raw').readOnly=!!big;
  $('raw').value=big?raw.slice(0,4200).split('\n').slice(0,10).join('\n'):raw;
  $('filename').textContent=name;
  size();
}
$('clear').onclick=()=>dataset('','Choose a file or drop it here');
$('pack').onclick=async()=>{
  controls(true);
  try{
    const {examples}=await import('./tasks.js');
    dataset([...examples()].map(x=>JSON.stringify(x)).join('\n'),'BRIE Reasoning · 40,000 examples');
    $('query').value='Compute current with 12 V and 4 ohms';
    $('resume').checked=false;
    status('Ready. Training checks each worked example and groups equivalent solutions.');
  }catch(e){status(e.message,true)}finally{controls(false)}
};
function size(){
  $('size').textContent=(big||$('raw').value).split('\n').filter(s=>s.trim()).length+' rows'+(big?' · Read-only preview of first 10. Clear to edit.':'');
}
$('raw').oninput=size;
$('sample').onclick=()=>{dataset('','');
  $('raw').value=['What is the unit of power?\tPower is measured in watts.',
    'What is the unit of current?\tCurrent is measured in amperes.',
    'What is the unit of voltage?\tVoltage is measured in volts.',
    'What is the unit of resistance?\tResistance is measured in ohms.',
    'Power unit\tPower is measured in watts.','Voltage unit\tVoltage is measured in volts.',
    'Current unit\tCurrent is measured in amperes.','Resistance unit\tResistance is measured in ohms.'].join('\n');
  $('filename').textContent='Electrical units · Example';$('query').value='Power unit';size();
};
async function read(file){
  if(!file||busy)return;
  controls(true);
  try{
    if(file.size>10000000||!/[.](txt|tsv|jsonl)$/i.test(file.name))throw Error('Choose TXT, TSV or JSONL up to 10 MB.');
    dataset(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()),file.name);
    $('filename').textContent=file.name;size();status('Review your data before training.');
  }catch(e){status(e.message,true)}
  finally{controls(false);$('file').value=''}
}
$('file').onchange=e=>read(e.target.files[0]);
$('drop').ondragover=e=>e.preventDefault();
$('drop').ondrop=e=>{e.preventDefault();read(e.dataTransfer.files[0])};
function plot(){
  const max=Math.max(1,...points.flatMap(p=>[p.loss,p.val||0]))*1.05;
  let html='';
  for(let i=0;i<=4;i++){
    const y=12+i*39;
    html+='<path stroke="#e2e5ee" d="M40 '+y+'H490"/><text font-size="12" fill="#596178" y="'+(y+4)+'">'+(max*(4-i)/4).toFixed(2)+'</text>';
  }
  if(!points.length)html+='<text x="265" y="80" fill="#596178" text-anchor="middle">Waiting for the first epoch</text>';
  for(const key of ['loss','val']){
    const color=key==='loss'?'#5744c6':'#147d71';
    const line=points.filter(p=>p[key]!=null).map(p=>{
      const x=40+450*(p.epoch-1)/Math.max(1,points.length-1),y=168-156*p[key]/max;
      html+='<circle r="3" fill="'+color+'" cx="'+x+'" cy="'+y+'"><title>Epoch '+p.epoch+' · '+p[key].toFixed(4)+'</title></circle>';
      return x+','+y;
    });
    if(line.length)html+='<polyline fill="none" stroke-width="2.5" stroke="'+color+'" points="'+line.join(' ')+'"/>';
  }
  $('chart').innerHTML=html+'<text x="40" y="188" font-size="12">1</text><text x="474" y="188" font-size="12">'+(points.length>1?points.length:'')+'</text>';
}
function finish(){
  clearInterval(timer);worker?.terminate();worker=null;controls(false);
}
function fail(msg){finish();$('phase').textContent='Stopped';status(msg,true)}
function run(data){
  if(busy)return;
  try{
    worker=new Worker('full.js',{type:'module'});
    controls(true);
    worker.onerror=()=>fail('Training worker failed. Reload and try again.');
    worker.onmessage=({data:d})=>{
      if(d.error)return fail(d.error);
      if(d.answer!==undefined){
        finish();$('reply').hidden=false;$('reply').textContent=d.answer||'This question did not match a trained method.';return;
      }
      if(d.info)$('stats').textContent=(d.examples?d.examples+' checked examples → ':'')+d.train+' training rows · '+d.hold+' validation rows · '+d.words+' active tokens';
      if(d.step){$('epoch').textContent=d.e+' / '+data.epochs;status('Epoch '+d.e+' · '+d.step+' / '+d.length+' tokens processed')}
      if(d.progress!=null){
        $('pct').textContent=Math.floor(d.progress*100)+'%';$('bar').value=d.progress;
      }
      if(d.epoch){
        points.push(d);plot();$('epoch').textContent=d.epoch+' / '+data.epochs;
        $('loss').textContent=d.loss.toFixed(3);$('acc').textContent=(100*d.accuracy).toFixed(1)+'%';
        if(d.val!=null)status('Validation loss '+d.val.toFixed(3));
      }
      if(d.done){finish();$('phase').textContent='Complete';save(d.done)}
    };
    worker.postMessage(data);
  }catch(e){fail(e.message)}
}
$('start').onclick=()=>{
  if(busy)return;
  const raw=big||$('raw').value;
  if(new Blob([raw]).size>10000000)return status('Maximum dataset size is 10 MB.',true);
  if(model&&!$('resume').checked&&!confirm('Replace your saved model when this run completes?'))return;
  points=[];plot();$('phase').textContent='Training';$('pct').textContent='0%';$('bar').value=0;
  for(const id of ['epoch','loss','acc'])$(id).textContent='—';
  status('Training locally. Stop to discard this run.');$('stats').textContent='Preparing 11,604,992 trainable weights…';
  const t=Date.now();$('time').textContent='0s elapsed';
  timer=setInterval(()=>$('time').textContent=Math.floor((Date.now()-t)/1000)+'s elapsed',500);
  run({raw,epochs:+$('epochs').value,rate:+$('rate').value,model:$('resume').checked?model:null});
};
$('stop').onclick=()=>fail('Stopped. Previous model preserved.');
$('test').onsubmit=e=>{
  e.preventDefault();if(!model||busy)return;
  $('reply').hidden=false;$('reply').textContent='Generating…';run({model,ask:$('query').value.trim()});
};
$('publish').onclick=async()=>{
  if(!model||busy)return;
  controls(true);
  try{
    const [{encode},{initial}]=await Promise.all([import('./checkpoint.js'),import('./full.js')]);
    const release=await encode(model,initial());
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(release)],{type:'application/json'}));
    a.download='reason-release.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    $('github').open=true;
    status('Release downloaded. Only a GitHub commit makes it public.');
  }catch(e){status(e.message,true)}finally{controls(false)}
};
$('export').onclick=()=>{
  const {w,...meta}=model;
  const header=new TextEncoder().encode(JSON.stringify(meta));
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([new Uint32Array([header.length]),header,w]));
  a.download='brie-reason1-'+model.epochs+'.brie';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
$('import').onclick=()=>$('restore').click();
$('restore').onchange=async e=>{
  const file=e.target.files[0];if(!file||busy)return;
  controls(true);
  try{
    const bytes=11604992*4;
    if(file.size<=bytes+4||file.size>bytes+3000000)throw Error();
    const buf=await file.arrayBuffer(),n=new Uint32Array(buf,0,1)[0];
    if(n+4+bytes!==file.size)throw Error();
    const {version,v,questions,used,epochs,pack}=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));
    const w=new Float32Array(buf.slice(n+4));
    if(version!=='Reason1-F32'||!Array.isArray(v)||v.length!==1466||v[1]!=='<eos>'||
      v.some(t=>typeof t!=='string'||!t||t.length>100)||new Set(v).size!==v.length||
      !Array.isArray(questions)||!questions.length||questions.length>612||questions.some(q=>typeof q!=='string'||q.length>1000000)||
      !Array.isArray(used)||used.length>1466||!used.includes(1)||used.some(i=>!Number.isInteger(i)||i<1||i>=1466)||
      w.some(n=>!Number.isFinite(n)||Math.abs(n)>10000)||!Number.isSafeInteger(epochs)||epochs<1)throw Error();
    if(!model||confirm('Replace saved model with this backup?'))await save({version,v,w,epochs,used,questions,pack});
  }catch{status('Choose a valid BRIE Reason 1 .brie backup.',true)}
  finally{controls(false);e.target.value=''}
};
$('erase').onclick=async()=>{
  if(!confirm('Delete this browser’s full model?'))return;
  controls(true);
  try{await storage('delete');model=null;stored=false;mode(false);$('resume').checked=false;show();status('Local model deleted.')}
  catch{status('Could not delete from browser storage.',true);controls(false)}
};
plot();controls(true);
storage('get').then(m=>{model=m;stored=!!m;show();$('active').checked=stored&&localStorage.getItem('brie-full-chat')==='1'}).catch(()=>{show();status('Storage unavailable. Export your weights after training.',true)});

