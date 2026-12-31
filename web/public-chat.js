import {initial,generate} from './full.js';
import {decode} from './checkpoint.js';
const source='https://raw.githubusercontent.com/geobrie112-cyber/brieai-frontend/main/web/reason-release.json';
async function load(url){
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('Checkpoint unavailable');
  return decode(await r.json(),initial());
}
// Pages always has a known working release. Pick up owner-approved GitHub
// revisions on a new visit. No messages or local weights go to GitHub.
let ready=load('/reason-release.json');
let updated;
async function check(){
  try{updated=await load(source)}catch{}
}
check();
self.onmessage=async({data})=>{
  try{
    const m=updated||await ready;
    const q=data.message;
    const answer=m.pack||data.explicit||m.questions.includes(q.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' '))?generate(m,q):'';
    postMessage({id:data.id,answer});
  }catch{postMessage({id:data.id,answer:''})}
};
