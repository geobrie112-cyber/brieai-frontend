import {assistant,unpack} from './dialogue.js';
async function get(name,json=false){
  const res=await fetch('/'+name,{credentials:'omit'});
  if(!res.ok)throw Error(name);
  return json?res.json():res.text();
}
let lexicon;
const load=()=>lexicon??=Promise.all(Array.from({length:9},(_,i)=>get('lex-'+i+'.txt'))).then(unpack).catch(e=>{lexicon=null;throw e});
const ready=Promise.all([get('dialogue.json',true),get('study.txt'),get('concepts.txt'),get('intent.json',true)]).then(([lm,book,notes,intent])=>assistant(lm,book,notes,load,intent));
self.onmessage=async({data})=>{
  try{
    const ask=await ready;
    postMessage({id:data.id,answer:await ask(data.message,data.context)});
  }catch{postMessage({id:data.id,answer:''})}
};
