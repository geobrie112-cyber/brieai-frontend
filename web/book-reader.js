// Runs in a browser worker. PDF parser and worker are pinned and integrity checked.
async function moduleURL(name,expected){
  const res=await fetch("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/"+name+".min.mjs",{credentials:"omit",referrerPolicy:"no-referrer"});
  const bytes=await res.arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
  if(!res.ok||digest!==expected)throw Error("Could not verify the PDF reader. Use TXT or Markdown.");
  return URL.createObjectURL(new Blob([bytes],{type:"text/javascript"}));
}
async function pages(file){
  if(file.size>32*1024*1024)throw Error("Choose a file smaller than 32 MB.");
  if(!/\.pdf$/i.test(file.name)){
    const text=await file.text();
    if(text.length>3000000)throw Error("Split this book into volumes under 3 million characters.");
    return text.split(/(?=^#{1,3} |^chapter [\divxlc]+\b)|\f/gim).flatMap(t=>{
      const out=[];while(t.length>5000){let i=t.lastIndexOf(" ",5000);if(i<2500)i=5000;out.push(t.slice(0,i));t=t.slice(i)}out.push(t);return out;
    });
  }
  postMessage({progress:"Loading verified PDF reader…"});
  const [lib,worker]=await Promise.all([moduleURL("pdf","27fc2a057a00f92a4334ad06e17dbd7259912954e9fb7f76400bcca5fd190a9c"),moduleURL("pdf.worker","1baa1844c89c80a5b2797c916e75ab29254be46d8e9cb53cb6364d7aad84be36")]);
  const pdf=await import(lib);
  pdf.GlobalWorkerOptions.workerSrc=worker;
  const doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,disableFontFace:true,useWorkerFetch:false}).promise;
  const out=[];let size=0;
  if(doc.numPages>1200)throw Error("Split PDFs over 1,200 pages into volumes.");
  for(let i=1;i<=doc.numPages;i++){
    if(i===1||i%10===0)postMessage({progress:"Reading page "+i+" of "+doc.numPages});
    const p=await doc.getPage(i),content=await p.getTextContent();
    const t=content.items.map(a=>a.str||"").join(" ");
    size+=t.length;if(size>3000000)throw Error("Split this book into volumes under 3 million characters.");
    out.push(t);p.cleanup();
  }
  await doc.destroy();return out;
}
const stop=new Set("this that there their these those would could have with from when where what which were will about more some other they then than been each also into your over under only does please book chapter explain describe give show summary".split(" "));
const words=s=>[...new Set((s.toLowerCase().match(/[\p{L}\d]{3,28}/gu)||[]).filter(x=>!stop.has(x)))];
let chunks=[],freq=new Map(),unit="",themes=[];
function best(rows,count,keys){
  const seen=new Set(),out=[];
  for(const r of rows.sort((a,b)=>b.score-a.score)){
    if(!r.score||seen.has(r.s.slice(0,45)))continue;
    seen.add(r.s.slice(0,45));out.push(r);if(out.length===count)break;
  }
  return out.map(r=>unit+" "+r.n+"  ·  "+r.s).join("\n\n");
}
onmessage=async({data})=>{
  try{
    if(data.file){
      const all=await pages(data.file);
      unit=/\.pdf$/i.test(data.file.name)?"Page":"Section";
      all.forEach((p,i)=>{
        for(let s of p.replace(/\s+/g," ").split(/(?<=[.!?])\s+/)){
          if(s.length<16)continue;
          for(let j=0;j<s.length;j+=420){
            const line=s.slice(j,j+420),terms=words(line);
            if(!terms.length)continue;
            chunks.push({s:line,n:i+1,terms});
            for(const w of terms)freq.set(w,(freq.get(w)||0)+1);
          }
        }
      });
      if(!chunks.length)throw Error("No readable text. Scanned pages need OCR first.");
      themes=[...freq].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([w])=>w);
      for(const c of chunks)c.base=c.terms.reduce((s,w)=>s+Math.log(1+freq.get(w)),0)/Math.sqrt(c.terms.length);
      const count=Math.min(8,all.length),sections=Array.from({length:count},()=>[]);
      for(const c of chunks){c.score=c.base;sections[Math.floor((c.n-1)*count/all.length)].push(c)}
      const summary=sections.map(rows=>best(rows,1)).filter(Boolean).join("\n\n");
      postMessage({summary:"Recurring terms · "+themes.join(", ")+"\n\n"+summary,total:all.length,read:new Set(chunks.map(c=>c.n)).size,unit});
    }else{
      const keys=words(data.q);
      for(const c of chunks)c.score=keys.reduce((a,w)=>a+(c.terms.includes(w)?1+Math.log(chunks.length/freq.get(w)):0),0);
      postMessage({answer:best(chunks,6)||"No matching passages. Try a term used in the book."});
    }
  }catch(e){postMessage({error:e.message})}
};