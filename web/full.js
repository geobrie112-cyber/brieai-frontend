import {compilePack,route,solve,tasks} from './tasks.js';
// BRIE Reason 1, trainable float32 copy of the deployed two-bit checkpoint.
import original,{parts} from './brain.js';
const D=1792,V=1466,C=612,O=3*V+C,end='<eos>',size=(O+V)*D;
const tokens=s=>s.match(/[\p{L}\p{M}\p{N}_]+|[^\s]/gu)||[];
function parse(raw){
  if(!raw.trim()||raw.includes('\0'))throw Error('Choose a non-empty UTF-8 text file.');
  const rows=[];
  let total=0;
  raw.split(/\r?\n/).forEach((s,i)=>{
    if(!s.trim())return;
    let q='',a=s.trim();
    if(a.startsWith('{')){
      try{
        const r=JSON.parse(a);q=r.prompt??r.question;a=r.completion??r.answer;
        if(typeof q!=='string'||!q.trim()||typeof a!=='string')throw Error();
      }catch{throw Error('Line '+(i+1)+' needs a JSON object with prompt and completion strings.')}
    }else if(s.includes('\t')){
      const j=s.indexOf('\t');q=s.slice(0,j).trim();a=s.slice(j+1).trim();
    }
    const y=tokens(a.replace(/[.]+$/,''));
    if(!y.length||y.length>96||tokens(q).length>96||[...y,...tokens(q)].some(w=>w.length>100))
      throw Error('Line '+(i+1)+' needs a reply and up to 96 tokens per field, 100 characters per token.');
    total+=y.length+1;
    if(total>12000||rows.length>=1500)throw Error('Split the dataset into smaller files (1,500 rows or 12,000 reply tokens maximum).');
    rows.push({q,y:[...y,end]});
  });
  return rows;
}

export function initial(){
  if(original.n!==size||original.d!==D||original.v.length!==V||original.keys.length!==C)throw Error('Reason 1 version mismatch.');
  const w=new Float32Array(size);
  let i=0;
  for(const part of parts){
    const bytes=atob(part);
    for(let j=0;j<bytes.length;j++){
      const b=bytes.charCodeAt(j),r=Math.floor(i/D),extra=original.residual[r-O];
      for(let k=0;k<4;k++,i++)w[i]=(2*((b>>(2*k))&3)-3)*original.scale[r]+(extra?.[i%D]||0);
    }
  }
  if(i!==size)throw Error('Incomplete checkpoint.');
  return {version:'Reason1-F32',v:original.v.map((s,i)=>i===1?end:s),w,epochs:0,questions:[],used:[1]};
}
const normalize=q=>q.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ')||'';
function nearest(questions,q){
  const exact=questions.indexOf(q);
  if(exact>=0)return exact;
  const words=new Set(q.split(' '));
  let best=0,idx=questions.indexOf('');
  questions.forEach((s,i)=>{
    const bag=new Set(s.split(' '));
    let n=0;for(const t of bag)if(words.has(t))n++;
    const score=n/(bag.size+words.size-n);
    if(score>best){best=score;idx=i}
  });
  return idx;
}
// Cross entropy over all 1,466 outputs. Backprop uses the original output
// weights before updating them. Input and condition lookups have sparse gradients.
export function network(m){
  const w=m.w,h=new Float32Array(D),g=new Float32Array(D),p=new Float64Array(V);
  let a,b,c,f;
  function reset(id){a=0;b=V*D;c=2*V*D;f=(3*V+id)*D}
  function step(target,lr){
    for(let j=0;j<D;j++)h[j]=Math.tanh(w[a+j]+.8*w[b+j]+.7*w[c+j]+1.6*w[f+j]);
    let best=0,max=-Infinity,sum=0;
    for(let t=0,k=O*D;t<V;t++){
      let z=0;for(let j=0;j<D;j++)z+=w[k++]*h[j];
      p[t]=z;if(z>max){max=z;best=t}
    }
    if(target===undefined){
      best=1;
      for(const t of m.used)if(p[t]>p[best])best=t;
      target=best;
    }
    for(let t=0;t<V;t++)sum+=p[t]=Math.exp(p[t]-max);
    const loss=-Math.log(Math.max(1e-60,p[target]/sum));
    if(!Number.isFinite(loss))throw Error('Unstable loss. Lower the learning rate.');
    if(lr){
      g.fill(0);
      for(let t=0,k=O*D;t<V;t++){
        const delta=(t===target?1:0)-p[t]/sum;
        for(let j=0;j<D;j++,k++){
          g[j]+=delta*w[k];
          w[k]+=lr*delta*h[j];
        }
      }
      for(let j=0;j<D;j++){
        const dx=lr*g[j]*(1-h[j]*h[j]);
        w[a+j]+=dx;w[b+j]+=.8*dx;w[c+j]+=.7*dx;w[f+j]+=1.6*dx;
      }
    }
    c=b+V*D;b=a+V*D;a=target*D;
    return {loss,best};
  }
  return {step,reset};
}
export function train({raw,epochs,rate,model},report){
  const packed=/^\s*\{\s*"task"\s*:/.test(raw);
  if(model&&!!model.pack!==packed)throw Error('Start a fresh run when switching dataset types.');
  const m=model||initial();
  if(packed){
    const pack=compilePack(raw);
    raw=pack.raw;
    m.pack={routes:pack.routes,counts:pack.counts};
  }
  const rows=parse(raw);
  const hold=!packed&&rows.length>=10?Math.floor(rows.length/10):0;
  const valid=rows.splice(rows.length-hold);
  const ids=new Map(m.v.map((s,i)=>[s,i])),used=new Set(m.used);
  const terms=new Set(rows.flatMap(r=>r.y));
  for(const t of terms)if(ids.has(t))used.add(ids.get(t));
  let free=V-1;
  for(const t of terms)if(!ids.has(t)){
    while(used.has(free))free--;
    if(free<2)throw Error('Too many different reply tokens for Reason 1. Try a smaller dataset.');
    ids.delete(m.v[free]);m.v[free]=t;ids.set(t,free);used.add(free);
  }
  m.used=[...used];
  for(const r of rows){
    const q=normalize(r.q);
    if(!m.questions.includes(q))m.questions.push(q);
    if(m.questions.length>C)throw Error('Limit of 612 distinct prompts reached. Reduce the dataset or start fresh.');
    r.id=m.questions.indexOf(q);
  }
  for(const r of valid)r.id=Math.max(0,nearest(m.questions,normalize(r.q)));
  const net=network(m);
  report({info:true,examples:packed?Object.values(m.pack.counts).reduce((x,y)=>x+y):0,train:rows.length,hold,words:m.used.length});
  let last=0;
  const length=rows.concat(valid).reduce((n,r)=>n+r.y.length,0);
  for(let e=1;e<=epochs;e++){
    for(let i=rows.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];
    }
    let done=0;
    function pass(data,lr){
      let loss=0,hits=0,n=0;
      for(const r of data){
        net.reset(r.id);
        for(const word of r.y){
          const id=ids.get(word)??0; // held-out unknowns use the reserved start column
          const result=net.step(id,lr);
          loss+=result.loss;hits+=result.best===id?1:0;n++;done++;
          if(performance.now()-last>200){
            last=performance.now();report({progress:(e-1+done/length)/epochs,step:done,length,e});
          }
        }
      }
      return [loss/n,hits/n];
    }
    const [loss,accuracy]=pass(rows,rate),val=hold?pass(valid,0)[0]:null;
    m.epochs++;
    report({epoch:e,loss,accuracy,val,progress:e/epochs});
  }
  return m;
}
export function generate(m,q){
  const task=route(m.pack,q);
  if(m.pack&&!task)return '';
  const id=nearest(m.questions,normalize(task||q));
  if(id<0)return 'No matching training prompt. Try a related question or teach me this topic.';
  const net=network(m),out=[];
  net.reset(id);
  for(let j=0;j<96;j++){
    const {best}=net.step();
    if(best===1)break;
    out.push(m.v[best]);
  }
  const s=out.join(' ').replace(/ ([,?!:;%])/g,'$1').trim();
  if(task){
    const verified=tasks[task][0].replace(/’/g," ’ ");
    const intro=s===verified?s.replace(" ’ ","’")+'.\n':'';
    return intro+solve(task,q);
  }
  return s?s+(/[!?]$/.test(s)?'':'.'):'No words generated. Try more training epochs.';
}
if(typeof self!=='undefined')self.onmessage=({data})=>{
  try{
    if(data.ask!==undefined)postMessage({answer:generate(data.model,data.ask)});
    else{
      const done=train(data,d=>postMessage(d));
      postMessage({done},[done.w.buffer]);
    }
  }catch(e){postMessage({error:e.message})}
};

