// A delta is relative to the exact public Reason 1 base prepared by prepare-reason.mjs.
const size=11604992;
export async function encode(model,base){
  const {w,...header}=model,delta=new Int8Array(size),factor=64;
  for(let i=0;i<size;i++)delta[i]=Math.min(127,Math.max(-127,Math.round((w[i]-base.w[i])*factor)));
  const gz=new Blob([delta]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes=new Uint8Array(await new Response(gz).arrayBuffer());
  let binary='';
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return {...header,factor,delta:btoa(binary)};
}
export async function decode(data,m){
  const {version,delta,factor,v,epochs,questions,used,pack}=data;
  if(version!=='Reason1-F32'||factor!==64||typeof delta!=='string'||delta.length>17000000||
    !Number.isSafeInteger(epochs)||epochs<1||!Array.isArray(v)||v.length!==1466||new Set(v).size!==1466||
    v.some(s=>typeof s!=='string'||s.length>100)||!Array.isArray(questions)||!questions.length||questions.length>612||
    questions.some(q=>typeof q!=='string'||q.length>12000)||!Array.isArray(used)||used.length>1466||!used.includes(1)||
    used.some(i=>!Number.isInteger(i)||i<1||i>=1466))throw Error('Invalid public checkpoint');
  if(pack&&(!Array.isArray(pack.routes)||pack.routes.length>2000||pack.routes.some(r=>!Array.isArray(r)||r.length!==2||r.some(s=>typeof s!=='string'||s.length>400))))throw Error('Invalid routing table');
  const compressed=Uint8Array.from(atob(delta),c=>c.charCodeAt(0));
  const reader=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let pos=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    if(pos+value.length>size){await reader.cancel();throw Error('Oversized checkpoint')}
    const a=new Int8Array(value.buffer,value.byteOffset,value.byteLength);
    for(let i=0;i<a.length;i++,pos++)m.w[pos]+=a[i]/factor;
  }
  if(pos!==size)throw Error('Incomplete checkpoint');
  return Object.assign(m,{v,used,epochs,version,questions,pack});
}
