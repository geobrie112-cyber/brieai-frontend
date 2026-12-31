// BRIE reading desk. Book contents stay in a disposable browser worker.
(function(){
const host=document.createElement("div");
host.id="brie-desk";
document.body.append(host);
const root=host.attachShadow({mode:"open"});
root.innerHTML='<style>'+
':host{font:14px/1.5 system-ui;color:#23213b}button,input{font:inherit;border-radius:12px;padding:9px 13px;border:1px solid #d8d7e4;color:inherit;background:#fff}button{cursor:pointer;font-weight:600}button:hover{background:#f3f0fe}#open{position:fixed;top:max(10px,env(safe-area-inset-top));right:307px;z-index:2147483501;background:#32295e;color:white;border:none;line-height:18px;font-size:13px;border-radius:24px}dialog{color:inherit;border:0;border-radius:22px;width:min(490px,calc(100vw - 56px));padding:20px;box-shadow:0 15px 70px #140a3340;max-height:82dvh}dialog::backdrop{background:#19162f70}header,nav,form,.row{display:flex;align-items:center;gap:6px}header{justify-content:space-between;font-size:18px}nav{background:#f1eff9;border-radius:14px;padding:4px}nav button{flex:1;border:0;background:none;padding:9px 4px}button[aria-pressed=true],.go{background:#453881;color:white}p{color:#65617a;font-size:13px;margin:8px 0 14px}h3{font-size:16px;margin:18px 0 4px}input{min-width:0;flex:1}form{margin:10px 0}section{border-top:1px solid #ebe9f3}article{white-space:pre-wrap;overflow-wrap:anywhere;max-height:33vh;overflow:auto;font:14px/1.6 system-ui;margin:8px 0;color:#38334b}#status{font-weight:600;color:#443486}a{color:#4c39a0}button:disabled{opacity:.55} @media(max-width:600px){#open{right:225px}} @media(max-width:500px){#open{right:200px}} @media(max-width:410px){#open{top:60px;right:65px}}'+
'</style><button id="open" title="Reasoning mode, books and verified learning"></button>'+
'<dialog><header><strong>BRIE · Workspace</strong><button id="close" aria-label="Close">×</button></header><p>Select how BRIE handles your next messages.</p>'+
'<nav><button>Fast</button><button>Deep</button><button>Research</button></nav><p id="hint"></p>'+
'<section><h3>Read a book</h3><p>PDF with text, TXT or Markdown · up to 32 MB and 3 million characters. Processed on this device. PDF tools load from jsDelivr.</p>'+
'<div class="row"><input id="file" type="file" accept=".pdf,.txt,.md"><button id="clear">Unload</button></div><p id="status" role="status"></p>'+
'<form id="find" hidden><input id="question" placeholder="Search the whole book" aria-label="Book question"><button class="go">Find</button><button type="button" id="overview">Overview</button></form><article id="passages"></article></section>'+
'<section><h3>Verified learning</h3><p>Review the latest cited research. Confirm only after checking its sources. BRIE automatically recalls approved notes for matching questions in Fast and Deep. A small neural network learns to match related terms after each approval. Up to 40 entries stay in this browser.</p><article id="review"></article><div id="links"></div><div class="row"><button id="approve" disabled>Confirm & learn</button><button id="forget">Clear notes</button></div><p id="saved"></p><form id="related"><input id="topic" aria-label="Find related notes" placeholder="Search approved notes"><button class="go">Match</button></form><article id="matches"></article></section>'+
'<section><h3>Try in chat</h3><p>motor 50 Hz 4 poles 1440 rpm<br>rc 1 kohm 1 uF<br>3-phase 400 V 10 A 0.8<br>2x + y = 7, x - y = 2</p></section></dialog>';
const el=id=>root.getElementById(id),dialog=root.querySelector("dialog");
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
let mode=get("brie.mode","Deep"),reader,summary="",pending;
const hints={Fast:"Local answers first. Web research is off.",Deep:"Use the browser model and BRIE’s reasoning tools. Public questions may use web sources.",Research:"Send a short public topic to online reference services. My rules and local-only training still take priority."};
function select(name){
  mode=name;set("brie.mode",name);el("open").textContent=name+" ▾";
  el("hint").textContent=hints[name];
  root.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-pressed",String(b.textContent===mode)));
}
select(Object.hasOwn(hints,mode)?mode:"Deep");
root.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{select(b.textContent);dialog.close()});
el("open").onclick=()=>dialog.showModal();el("close").onclick=()=>dialog.close();
function reset(){
 reader?.terminate();reader=null;summary="";el("passages").textContent=el("question").value=el("status").textContent="";
 el("find").style.display="none";
}
reset();
el("clear").onclick=()=>{reset();el("file").value=""};
el("file").onchange=()=>{
 const file=el("file").files[0];reset();if(!file)return;
 el("status").textContent="Preparing book…";
 reader=new Worker("/book-reader.js?v=1",{type:"module"});
 reader.onerror=()=>{el("status").textContent="Reader failed. Try TXT or Markdown."};
 reader.onmessage=({data:d})=>{
  if(d.progress||d.error)el("status").textContent=d.progress||d.error;
  if(d.summary){
    summary=d.summary;el("find").style.display="flex";
    el("status").textContent=d.read+" of "+d.total+" "+d.unit.toLowerCase()+"s with readable passages · Extractive overview";
  }
  if(d.summary||d.answer)el("passages").textContent=d.summary||d.answer;
 };
 reader.postMessage({file});
};
el("overview").onclick=()=>el("passages").textContent=summary;
el("find").onsubmit=e=>{e.preventDefault();reader?.postMessage({q:el("question").value})};
const key=q=>q.toLowerCase().replace(/^\/(?:research|deep|fast|search)\s+/,"").replace(/^(?:what is|explain|define|search|tell me about)\s+/,"").replace(/[?.!]+$/,"").trim();
const list=()=>get("brie.notes",[]);
const count=()=>el("saved").textContent=list().length+" saved on this device";
count();
el("forget").onclick=()=>{if(confirm("Remove all approved BRIE notes from this device?")){set("brie.notes",[]);count();retrain()}};
el("approve").onclick=()=>{
 if(!pending)return;
 const saved=set("brie.notes",[pending,...list().filter(x=>x.key!==pending.key)].slice(0,40));
 if(saved){count();retrain();el("approve").disabled=true}else el("saved").textContent="Browser storage unavailable.";
};

// Bounded expression grammar. No eval, implicit units or executable input.
function analyze(q, brief) {
  if(q.length>900)return;
  const fmt=x=>String(+x.toPrecision(10));
  const explain=(value,why)=>brief?value:value+"\n"+why;
  const expr=q.toLowerCase().replace(/^(?:calculate|evaluate|what is|solve)\s+/,"").replace(/\?$/,"").replace(/×/g,"*").replace(/÷/g,"/");
  if(expr.length<=200 && /[0-9]/.test(expr) && /[+*/^()-]/.test(expr)) {
    const parts=expr.match(/\d+(?:\.\d+)?|[a-z]+|[^\s]/g)||[];
    let i=0;
    const take=x=>parts[i]===x && ++i;
    function parse(min=0){
      let n;
      if(take("-"))n=-parse(3);
      else if(take("+"))n=parse(3);
      else if(take("(")){n=parse();if(!take(")"))throw Error()}
      else if(take("pi"))n=Math.PI;
      else if(["sqrt","abs","sin","cos","tan","log","ln","exp"].includes(parts[i])){
        const f=parts[i++];if(!take("("))throw Error();
        const a=parse();if(!take(")"))throw Error();
        n=Math[f==="log"?"log10":f==="ln"?"log":f](a);
      }else {if(!/^\d/.test(parts[i]))throw Error();n=+parts[i++]}
      while(true){
        const op=parts[i], prec="+-".includes(op)?1:"*/".includes(op)?2:op==="^"?4:0;
        if(!prec||prec<min)break;
        i++; const b=parse(prec+(op==="^"?0:1));
        n=op==="+"?n+b:op==="-"?n-b:op==="*"?n*b:op==="/"?n/b:n**b;
        if(!Number.isFinite(n))throw RangeError();
      }
      return n;
    }
    try {const n=parse();if(i===parts.length && Number.isFinite(n))return explain(fmt(n),expr+" = "+fmt(n)+(/sin|cos|tan/.test(expr)?" (radians)":""))}catch{}
  }
  const pair=expr.match(/^([+-]?\d{0,5})x\s*([+-])\s*(\d{0,5})y\s*=\s*(-?\d{1,6})\s*[,;]\s*([+-]?\d{0,5})x\s*([+-])\s*(\d{0,5})y\s*=\s*(-?\d{1,6})$/);
  if(pair){
    const coef=s=>s===""||s==="+"?1:s==="-"?-1:+s;
    const a=coef(pair[1]),b=coef(pair[2]+pair[3]),c=+pair[4],d=coef(pair[5]),e=coef(pair[6]+pair[7]),f=+pair[8];
    const D=a*e-b*d,X=c*e-b*f,Y=a*f-c*d;
    if(!D)return X||Y||(!a&&!b&&c)||(!d&&!e&&f)?"Inconsistent equations. No solution.":"Dependent equations. There is no unique solution.";
    return explain("x ≈ "+fmt(X/D)+", y ≈ "+fmt(Y/D),"Determinant = "+D+". By elimination, x = "+X+"/"+D+" and y = "+Y+"/"+D+".");
  }
  const units=expr.replace(/\s+/g," ").replace(/,/g,"").trim();
  const motor=units.match(/^(?:induction )?motor (?:at )?(\d+(?:\.\d+)?)\s*hz (\d+) poles? (\d+(?:\.\d+)?)\s*rpm$/);
  if(motor){
    const [,f,p,r]=motor;if(!+f||!+p||p%2)return "Use a positive frequency and a positive even pole count.";
    const ns=120*f/p,s=(ns-r)/ns;
    return explain("Synchronous speed "+fmt(ns)+" rpm · Slip "+fmt(100*s)+"% · Rotor frequency "+fmt(Math.abs(s*f))+" Hz","Ns = 120f/P. Slip = (Ns − N)/Ns. Rotor frequency = |slip| × f.");
  }
  const rc=units.match(/^rc (\d+(?:\.\d+)?)\s*(k?)(?:ohms?|ω) (\d+(?:\.\d+)?)\s*([unmµ]?)f$/);
  if(rc){
    const t=rc[1]*(rc[2]?1000:1)*rc[3]*({"":1,m:.001,u:1e-6,"µ":1e-6,n:1e-9}[rc[4]]);
    if(!t)return "Use positive resistance and capacitance.";
    return explain("Time constant "+fmt(t)+" s · Cutoff "+fmt(1/(2*Math.PI*t))+" Hz","For a first-order RC filter, τ = RC and fc = 1/(2πτ).");
  }
  const phase=units.match(/^(?:three|3)[ -]phase (\d+(?:\.\d+)?)\s*v (\d+(?:\.\d+)?)\s*a (?:pf )?(\d+(?:\.\d+)?)$/);
  if(phase){
    const S=Math.sqrt(3)*phase[1]*phase[2],pf=+phase[3];
    if(pf>1)return "Power factor must be between 0 and 1.";
    return explain("Real power "+fmt(S*pf)+" W · Apparent power "+fmt(S)+" VA · Reactive magnitude "+fmt(S*Math.sqrt(1-pf*pf))+" var","Balanced sinusoidal load with line voltage and current. S = √3 VI, P = S × PF, |Q| = √(S² − P²).");
  }
  // Transitive class membership. Never assume the converse or a closed world.
  const clauses=expr.split(/[.;]\s*/).map(t=>t.trim()).filter(Boolean);
  const goal=clauses.pop()?.match(/^are all ([a-z -]+) ([a-z-]+)$/);
  if(!goal||!clauses.length||clauses.length>24)return;
  const edges=[],neg=[];
  for(const item of clauses){
    const m=item.match(/^(all|no) ([a-z -]+) are ([a-z -]+)$/);if(!m)return;
    (m[1]==="all"?edges:neg).push([m[2],m[3]]);
  }
  const paths=new Map([[goal[1],[goal[1]]]]);
  for(const [k,path] of paths)for(const [a,b] of edges)if(k===a&&!paths.has(b))paths.set(b,[...path,b]);
  const excluded=neg.find(([a,b])=>paths.has(a)&&paths.has(b));
  if(excluded)return "The premises exclude any member of "+goal[1]+". Check the conflicting classifications.";
  if(paths.has(goal[2]))return explain("Yes.",paths.get(goal[2]).join(" → "));
  if(neg.some(([a,b])=>paths.has(a)&&b===goal[2]||paths.has(b)&&a===goal[2]))return "The classes are disjoint according to the premises.";
  return "Insufficient evidence. The given relationships do not establish that classification.";
}

// Private, supervised topic classifier. Only owner-approved text enters training.
// Sparse first layer, tanh hidden units and softmax. Rebuilt from local notes.
function trainTopics(){
 const tokens=s=>Array.from(new Set((s.toLowerCase().match(/[\p{L}0-9]{3,32}/gu)||[]).map(t=>t.replace(/s$/,"")).filter(t=>!["the","and","for","with","that","from","what","which","how","about","are","explain","more","thi","related","reading","duckduckgo","crossref","paper","book","hacker","new","discussion","open","library","free","dictionary","wikipedia","tell","does","can","into","its","have","wa"].includes(t))));
 const D=48;
 let notes=[],input,output,seed;
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 const row=()=>Float32Array.from({length:D},()=>0.28*(random()-.5));
 function step(words,target){
   const hidden=new Float32Array(D),grad=new Float32Array(D);
   const scale=1/Math.sqrt(words.length||1);
   for(const w of words){
     const v=input.get(w);if(!v)continue;
     for(let j=0;j<D;j++)hidden[j]+=scale*v[j];
   }
   for(let j=0;j<D;j++)hidden[j]=Math.tanh(hidden[j]);
   const probs=output.map(v=>{
     let z=0;for(let j=0;j<D;j++)z+=v[j]*hidden[j];return Math.exp(z);
   });
   const total=probs.reduce((a,b)=>a+b,0);
   for(let i=0;i<probs.length;i++){
     probs[i]/=total;if(target===undefined)continue;
     const delta=0.18*((i===target?1:0)-probs[i]);
     for(let j=0;j<D;j++){
       grad[j]+=delta*output[i][j];output[i][j]+=delta*hidden[j];
     }
   }
   if(target!==undefined)for(const w of words){
     const v=input.get(w);
     for(let j=0;j<D;j++)v[j]+=scale*grad[j]*(1-hidden[j]**2);
   }
   return probs;
 }
 onmessage=({data})=>{
   if(data.notes){
     seed=83;input=new Map();notes=data.notes;output=Array.from({length:notes.length+1},row);
     const examples=[];
     notes.forEach((note,i)=>{
       const title=tokens(note.key),body=tokens(note.text.split("Related reading")[0]).slice(0,90);
       for(const w of [...title,...body])if(!input.has(w))input.set(w,row());
       if(title.length)examples.push([title,i]);
       for(let j=0;j<body.length;j+=8)examples.push([[...title,...body.slice(j,j+8)],i]);
     });
     for(let epoch=0;epoch<18;epoch++){
       for(let j=examples.length-1;j>0;j--){
         const k=Math.floor(random()*(j+1));[examples[j],examples[k]]=[examples[k],examples[j]];
       }
       for(const [xs,i] of examples){
         step(xs,i);
         if(xs.length>1)step(xs.filter(()=>random()>.4),i);
       }
     }
     postMessage({ready:notes.length});return;
   }
   const words=tokens(data.query).filter(t=>input.has(t));
   if(!words.length){postMessage({hits:[]});return}
   const p=step(words);
   const hits=notes.map((n,i)=>{
     const terms=new Set(tokens(n.key+" "+n.text.split("Related reading")[0]));
     const overlap=words.filter(w=>terms.has(w)).length;
     return {i,score:p[i]*overlap/words.length};
   }).filter(n=>n.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
   postMessage({hits:hits.map(h=>notes[h.i])});
 };
}
let trainer;
function retrain(){
 trainer?.terminate();
 el("matches").replaceChildren();
 if(!list().length){trainer=null;return}
 const url=URL.createObjectURL(new Blob(["("+trainTopics.toString()+")()"],{type:"text/javascript"}));
 trainer=new Worker(url);
 URL.revokeObjectURL(url);
 trainer.onmessage=({data})=>{
   if(data.ready){el("saved").textContent=data.ready+" saved · Local topic model ready";return}
   el("matches").replaceChildren();
   if(!data.hits.length)el("matches").textContent="No matching approved topic.";
   for(const n of data.hits){
     const block=document.createElement("details"),title=document.createElement("summary");
     title.textContent=n.key+" · "+n.date;block.append(title,document.createTextNode(n.text+"\n"));
     for(const url of n.links){
       if(!/^https:\/\//.test(url))continue;
       const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=new URL(url).hostname+" ↗ ";block.append(a);
     }
     el("matches").append(block);
   }
 };
 trainer.postMessage({notes:list()});
}
el("related").onsubmit=e=>{
 e.preventDefault();
 if(!trainer){el("matches").textContent="Confirm a cited answer first.";return}
 trainer.postMessage({query:el("topic").value.slice(0,300)});
};
window.addEventListener("storage",e=>{if(e.key==="brie.notes"||!e.key){count();retrain()}});
retrain();

window.brieDesk={calculate:analyze,mode:()=>mode.toLowerCase(),recall:q=>{
 const n=list().find(n=>n.key===key(q));
 return n&&("Approved "+n.date+"\n"+n.text+"\n"+n.links.join("\n"));
},async capture(q,response){
 try{
   let out="",urls=[];
   if(response.headers.get("content-type")?.includes("event-stream")){
     for(const l of (await response.text()).split("\n"))if(l.startsWith("data: "))out+=JSON.parse(l.slice(6)).token||"";
     const parts=out.split("\n\nSources\n");out=parts[0];urls=(parts[1]||"").split("\n");
   }else{const data=await response.json();out=data.reply;urls=data.sources.map(s=>s.url)}
   urls=urls.filter(x=>/^https:\/\/[^\s]+$/.test(x)).slice(0,5);
   if(!urls.length||!key(q))return;
   pending={key:key(q),text:out.slice(0,3500),links:urls,date:new Date().toISOString().slice(0,10)};
   el("review").textContent=q+"\n\n"+pending.text;el("links").replaceChildren();
   for(const url of urls){const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=new URL(url).hostname+" ↗ ";el("links").append(a)}
   el("approve").disabled=false;
 }catch{}
}};
})();