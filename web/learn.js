// BRIE Personal 1. Frozen, normalized Reason 1 word features + learned softmax head.
const D=96, H=3*D+1, limit=1024, end='<end>';
const tokens=s=>s.match(/[\p{L}\p{M}\p{N}_]+|[^\s]/gu)||[];
const cache=new Map(), known=new Map();
let packed;
function vector(word){
  if(cache.has(word)) return cache.get(word);
  const a=new Float32Array(D), id=known.get(word.toLowerCase());
  let seed=2166136261, norm=0;
  for(const ch of word.toLowerCase())seed=Math.imul(seed^ch.codePointAt(0),16777619);
  for(let i=0;i<D;i++){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    const b=id===undefined ? seed : packed.charCodeAt(id*24+(i>>2))>>((i%4)*2);
    a[i]=2*(b&3)-3;
    norm+=a[i]*a[i];
  }
  for(let i=0;i<D;i++)a[i]/=Math.sqrt(norm);
  if(cache.size<8000)cache.set(word,a);
  return a;
}
function prompt(q){
  const x=new Float32Array(H);
  for(const t of tokens(q)){
    const a=vector(t);
    for(let i=0;i<D;i++)x[i]+=a[i];
  }
  const norm=Math.hypot(...x)||1;
  for(let i=0;i<D;i++)x[i]*=1.45/norm;
  x[H-1]=.25;
  return x;
}
function step(x,t){
  x.copyWithin(2*D,D,2*D);
  x.set(vector(t),D);
}
function predict(m,x,p){
  let max=-Infinity,best=0,sum=0;
  for(let i=0,k=0;i<p.length;i++){
    let z=0;
    for(let j=0;j<H;j++)z+=m.w[k++]*x[j];
    p[i]=z;
    if(z>max){max=z;best=i}
  }
  for(let i=0;i<p.length;i++)sum+=p[i]=Math.exp(p[i]-max);
  for(let i=0;i<p.length;i++)p[i]/=sum;
  return best;
}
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
    const y=tokens(a);
    if(!y.length||y.length>96||tokens(q).length>96||[...y,...tokens(q)].some(w=>w.length>100))
      throw Error('Line '+(i+1)+' needs a reply and up to 96 tokens per field, 100 characters per token.');
    total+=y.length+1;
    if(total>12000||rows.length>=1500)throw Error('Split the dataset into smaller files (1,500 rows or 12,000 reply tokens maximum).');
    rows.push({q,y:[...y,end]});
  });
  return rows;
}
function train({raw,epochs,rate,model}){
  const rows=parse(raw);
  const v=[...new Set([...(model?.v||[end]),...rows.flatMap(r=>r.y)])];
  if(v.length>limit)throw Error('This model supports up to 1,024 unique reply tokens. Use a smaller topic.');
  const ids=new Map(v.map((t,i)=>[t,i]));
  const w=new Float32Array(v.length*H),p=new Float64Array(v.length);
  if(model)w.set(model.w);
  const m={version:'BRIE-Personal-1',v,w,epochs:model?.epochs||0};
  for(const r of rows)r.x=prompt(r.q);
  const hold=rows.length>=10?Math.floor(rows.length/10):0;
  const valid=rows.splice(rows.length-hold);
  postMessage({info:true,train:rows.length,hold,words:v.length});
  let last=0;
  for(let e=1;e<=epochs;e++){
    for(let i=rows.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];
    }
    function pass(data,learn){
      let loss=0,count=0,hits=0;
      for(const [index,r] of data.entries()){
        const x=r.x.slice();
        for(const t of r.y){
          const id=ids.get(t);
          hits+=predict(m,x,p)===id?1:0;
          loss-=Math.log(Math.max(1e-30,p[id]));count++;
          if(learn)for(let i=0,k=0;i<v.length;i++){
            const delta=rate*((i===id?1:0)-p[i]);
            for(let j=0;j<H;j++)w[k++]+=delta*x[j];
          }
          step(x,t);
        }
        if(learn&&performance.now()-last>150){
          last=performance.now();postMessage({progress:(e-1+(index+1)/data.length)/epochs});
        }
      }
      return [loss/count,hits/count];
    }
    const [loss,accuracy]=pass(rows,true);
    const val=hold?pass(valid,false)[0]:null;
    m.epochs++;
    postMessage({epoch:e,loss,accuracy,val,progress:e/epochs});
  }
  postMessage({done:m});
}
function generate(m,q){
  const x=prompt(q),p=new Float64Array(m.v.length),out=[];
  for(let i=0;i<96;i++){
    const id=predict(m,x,p);
    if(!id)break;
    const t=m.v[id];out.push(t);step(x,t);
  }
  return out.join(' ').replace(/ ([.,?!:;%])/g,'$1')||'No words generated. Try more epochs or a closer prompt.';
}
onmessage=async({data})=>{
  try{
    if(!packed){
      const r=await fetch('features.json');
      const f=await r.json();
      packed=atob(f.packed);
      if(packed.length!==24*f.v.length)throw Error('Invalid BRIE features.');
      f.v.forEach((t,i)=>known.set(t,i));
    }
    if(data.ask!==undefined)postMessage({answer:generate(data.model,data.ask)});
    else train(data);
  }catch(e){postMessage({error:e.message})}
};
