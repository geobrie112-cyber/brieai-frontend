const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const trim=s=>s.trim().replace(/[.]+$/,'');
export function decoder({v,acts,d,w,u}){
  const W=new Int16Array(raw(w).buffer),U=new Int16Array(raw(u).buffer),V=v.length;
  return (act,slots={})=>{
    const key=acts.indexOf(act);
    if(key<1)throw Error('Unknown intent '+act);
    let a=0,b=0,c=0;
    const out=[],h=new Float32Array(d);
    for(let i=0;i<36;i++){
      for(let j=0;j<d;j++)h[j]=Math.tanh((1.6*W[(3*V+key)*d+j]+W[a*d+j]+.8*W[(V+b)*d+j]+.7*W[(2*V+c)*d+j])/2048);
      let t=0,best=-Infinity;
      for(let k=1;k<V;k++){
        let z=0;
        for(let j=0;j<d;j++)z+=U[k*d+j]*h[j];
        if(z>best){t=k;best=z}
      }
      if(t===1)return cap(out.join(' ').replace(/\s+([.,?!])/g,'$1').replace(/\bi'm\b/g,"I'm").replace(/\bbrie\b/gi,'BRIE').replace(/([.!?] )([a-z])/g,(_,sep,c)=>sep+c.toUpperCase()).replace(/\b(ram|ssd|tcp|udp|dns|dhcp|ac|dc|api|ai)\b/gi,t=>t.toUpperCase()));
      const token=v[t];
      const word=token.startsWith('@')?slots[token.slice(1)]:token;
      if(word==null)throw Error('Incomplete dialogue state '+act+' '+token);
      if(word)out.push(word);
      c=b;b=a;a=t;
    }
    throw Error('Uncertain dialogue prediction');
  };
}
const norm=s=>s.toLowerCase().replace(/[’]/g,"'").replace(/[^\p{L}\p{N}' ]/gu,' ').replace(/\s+/g,' ').trim();
function distance(a,b){
  if(Math.abs(a.length-b.length)>2)return 3;
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++)next.push(Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1)));
    row=next;
  }
  return row[b.length];
}
export async function unpack(chunks){
  const stream=new Blob([raw(chunks.join(''))]).stream().pipeThrough(new DecompressionStream('gzip'));
  const [,rows,encoded]=await new Response(stream).json();
  const vectors=raw(encoded),index=new Map();
  rows.forEach(([names,,,best],id)=>names.forEach((name,i)=>{
    const k=norm(name);if(!k)return;
    let arr=index.get(k);
    if(!arr){arr=[];index.set(k,arr)}
    if((best>>i)&1)arr.unshift(id);else arr.push(id);
  }));
  const children=new Map();
  rows.forEach((row,i)=>{for(const p of row[2]){
    if(!children.has(p))children.set(p,[]);
    children.get(p).push(i);
  }});
  const sim=(a,b)=>{
    let score=0;
    for(let k=0;k<6;k++){
      const x=vectors[a*6+k],y=vectors[b*6+k];
      for(let z=0;z<8;z+=2)score+=(((x>>z)&3)-1)*(((y>>z)&3)-1);
    }
    return score;
  };
  return {rows,index,sim,children};
}
function ancestors(rows,start){
  const paths=new Map([[start,[start]]]);
  for(const [id,path] of paths){
    if(path.length>14||paths.size>160)break;
    for(const p of rows[id][2])if(!paths.has(p))paths.set(p,[...path,p]);
  }
  return paths;
}
function extract(q){
  return norm(q).replace(/^(?:(?:hey |hi )?brie |please |can you |could you |tell me |in simple terms )+/,'')
    .replace(/^(?:what(?:'s| is| are| does| do| s)|define|explain|describe|meaning of|about|who is|who was|give me an example of|give an example of|example of|examples of|how does|what about|teach me about|help me understand|i want to know about|i don't understand|i do not understand) /,'')
    .replace(/^(?:the meaning of |me |about |the |a |an )+/,'').replace(/ (?:mean|means|work|to me|in simple terms|in simple words|please|with an example|in computing|in databases|in data analysis|in detail|meaning)$/,'');
}
const periods={second:1,minute:60,hour:3600,day:86400,week:604800,secondly:1,hourly:3600,daily:86400,weekly:604800};
function intervals(q){
  if(!/granul|finer|coarser|more detail|less detail|sampling interval/.test(q))return;
  const p=[...q.matchAll(/\b(?:(\d+) )?(seconds?|minutes?|hours?|days?|weeks?|hourly|daily|weekly)\b/g)].map(([s,n,t])=>[s,(Number(n)||1)*periods[t.replace(/s$/,'')]]);
  if(p.length!==2||p[0][1]===p[1][1]||/\b(per|not|except|no)\b/.test(q))return;
  return p.sort((a,b)=>a[1]-b[1]);
}
export function assistant(lm,study,general,load,intent){
  const features=new Map(intent.features.map((t,i)=>[t,i]));
  function classify(q){
    const t=q.replaceAll("'","").match(/[a-z]+/g)||[];
    const f=new Set([...t,...t.slice(1).map((w,i)=>t[i]+' '+w)].map(w=>features.get(w)).filter(j=>j!=null));
    const score=intent.weights.map((row,i)=>[intent.bias[i]+[...f].reduce((z,j)=>z+row[j],0),intent.labels[i]]).sort((a,b)=>b[0]-a[0]);
    return score[0][0]>1&&score[0][0]-score[1][0]>2?score[0][1]:'other';
  }
  const speak=decoder(lm),book=new Map();
  for(const [data,legacy] of [[general,true],[study,false]]){
    for(const line of data.trim().split('\n')){
      const [term,aliases,sense,ex,detail]=line.split('|');
      if(!sense)continue;
      for(const k of [term,...aliases.split(',')])if(k)book.set(norm(k),{term,sense,ex,detail,legacy});
    }
  }
  const entry=s=>{
    if(book.has(s))return book.get(s);
    if(s.length<6||s.length>45)return;
    let min=s.length>=10?3:2,candidate;
    for(const [k,v] of book){
      if(k[0]!==s[0]||Math.abs(k.length-s.length)>=min)continue;
      const d=distance(k,s);
      if(d<min){min=d;candidate=v}
    }
    return candidate;
  };
  const sentence=s=>speak('extra',{detail:trim(s)});
  const brief=e=>e.legacy?sentence(e.sense):speak('study',{term:e.term,sense:e.sense});
  const example=e=>e.legacy?sentence(e.detail):speak('example',{case:trim(e.ex).replace(/^[A-Z](?=[a-z]* )/,x=>x.toLowerCase())});
  function lookup(db,s){
    const {rows,index}=db;
    if(s.length>85||s.length<2)return;
    let key=[s,s.replace(/ies$/,'y'),s.replace(/s$/,'')].find(k=>index.has(k));
    if(!key&&s.length>=7){
      let one;
      for(const k of index.keys()){
        if(k[0]!==s[0]||Math.abs(k.length-s.length)>1||distance(s,k)!==1)continue;
        if(one)return;
        one=k;
      }
      key=one;
    }
    if(!key)return;
    const ids=index.get(key),id=ids.find(i=>rows[i][4]==='n')??ids[0];
    return {id,ids,key,term:rows[id][0].find(n=>norm(n)===key)||key};
  }
  function describe(db,e){
    const [,sense,,,pos]=db.rows[e.id];
    const act=pos==='v'&&!sense.startsWith('to ')?'verb':pos==='n'&&/^(a |an |the )/.test(sense)?'noun':'meaning';
    return speak(act,{term:e.term,sense:trim(sense)});
  }
  return async(message,{history=[],brief:short=false,name='',onlyStudy=false}={})=>{
    const q=norm(message),person=name?', '+name:'';
    if(!q||q.length>350||/^\//.test(message))return '';
    const act=classify(q);
    const earlier=history.filter(x=>x.role==='user').map(t=>norm(t.content)).reverse();
    const prev=earlier.find(t=>!['more','simple','quiz','example','hello','state','thanks'].includes(classify(t))&&!/^((give|show) (me )?(another |an )?example|why|how so|tell me more|go on|continue|say more|quiz me|examples?|explain more|simplify|what else|thanks)$/.test(t));
    const prior=prev?extract(prev):'';
    const old=entry(prior);
    const basic=/^(give (me )?(an |another )?example|show me an example|example|examples|for example|why|why is it important|tell me more|more|explain more|what else|go on|continue|simplify|explain it simply|how so|quiz me|test me|i don't understand|i am confused|i'm confused|how does it work|what about it|give me a practical example|give me another example|can you give me an example)$/.test(q);
    const target=extract(q).replace(/^(?:quiz me about|test me on|explain more about|simplify|give me a practical example of|give a practical example of|what exactly is|can we talk about) /,'');
    const follow=basic||(['simple','example','more','quiz'].includes(act)&&q.split(' ').length<13&&
      !/ (of|about|on) /.test(q)&&!entry(target)&&!/\d/.test(q));
    const s=follow?prior:target;
    const e=entry(s);
    const p=intervals(q);
    const interval=x=>({hourly:'hour',daily:'day',weekly:'week'}[x]||x);
    if(p&&p[0][1]>0)return speak('fine',{first:interval(p[0][0]),second:interval(p[1][0])})+' '+speak('ratio',{factor:+(p[1][1]/p[0][1]).toPrecision(5)});
    if(!onlyStudy){
      if(q.split(' ').length<=7&&!/\d/.test(q)){
        if(act==='state')return speak('state',{person})+' '+(old?speak('check',old):speak('how',{person:''}));
        if(act==='hello')return old?speak('remember',old)+' '+speak('goal',old):speak(earlier.length?'hey':'greet',{person});
        if(act==='thanks')return speak('thanks',{person})+(old?' '+speak('practice',old):'');
      }
      if(/^(hello|hey|hi|yo|good morning|good evening|good afternoon)( brie)?$/.test(q))return speak(earlier.length?'hey':'greet',{person});
      if(/^(thanks|thank you|thank you so much|thanks brie|thank you brie|thanks a lot)$/.test(q))return speak('thanks',{person});
      if(/^(who are you|what is your name|what's your name)$/.test(q))return speak('name',{person});
      if(/^(what can you do|how can you help me|help)$/.test(q))return speak('you');
      if(/^(my name is|call me) [a-z]+$/i.test(q))return speak('welcome',{person:', '+cap(q.split(' ').at(-1))});
      if(follow&&!s)return speak('ask');
    }
    if(e){
      if(act==='quiz'||/quiz me|test me/.test(q))return speak('quiz',e);
      if(follow&&(act==='simple'||/confused|understand/.test(q)))return speak('focus',e)+' '+example(e)+' '+speak('stuck',e);
      if((act==='example'||/example/.test(q))&&follow)return /another/.test(q)?sentence(e.detail):example(e);
      if(follow&&!/simpl/.test(q))return sentence(e.legacy?e.ex:e.detail);
      const correction=!book.has(s)?speak('correct',{typed:'“'+s+'”',term:'“'+e.term+'”'})+'\n\n':'';
      return correction+brief(e)+(short?'':'\n\n'+(e.legacy?sentence(e.ex):example(e)))+(/in detail|why|more/.test(q)?' '+sentence(e.detail):'');
    }
    if(onlyStudy)return '';
    const pair=q.replace(/^(?:please |can you )/,'').match(/^(?:compare |difference between |what is the difference between |what's the difference between )?(.+?) (?:vs|versus|and) (.+)$/);
    const isa=q.match(/^is (?:a |an )?(.+?) (?:a |an |a kind of |a type of )(.+)$/);
    const compare=pair&&(/compare|difference between| vs | versus /.test(q))?pair:null;
    if(compare||isa){
      const [a,b]=(compare||isa).slice(1).map(x=>x.replace(/^(a|an|the) /,''));
      const first=entry(a),second=entry(b);
      if(compare&&first&&second)return brief(first)+'\n\n'+brief(second);
      const db=await load(),l=lookup(db,a),r=lookup(db,b.replace(/^(kind|type) of /,''));
      if(!l||!r)return '';
      const slots={first:l.term,second:r.term};
      if(l.id===r.id)return speak('same',slots);
      const left=ancestors(db.rows,l.id),right=ancestors(db.rows,r.id);
      let goal=r.ids.find(id=>left.has(id));
      if(isa&&goal==null){
        for(const id of l.ids.slice(1)){
          if(db.rows[id][4]!=='n')continue;
          const paths=ancestors(db.rows,id),to=r.ids.find(i=>paths.has(i));
          if(to!=null)return speak('belongs',slots)+'\n'+paths.get(to).map(i=>db.rows[i][0][0]).join(' → ');
        }
      }
      if(goal!=null)return speak('belongs',slots)+'\n'+left.get(goal).map(i=>db.rows[i][0][0]).join(' → ');
      if(isa)return '';
      const common=[...left.keys()].filter(i=>right.has(i)).sort((x,y)=>left.get(x).length+right.get(x).length-left.get(y).length-right.get(y).length);
      const group=common.length&&left.get(common[0]).length+right.get(common[0]).length<=10?db.rows[common[0]][0][0]:null;
      return (group?speak('common',{...slots,group})+'\n\n':'')+(first?brief(first):describe(db,l))+'\n\n'+(second?brief(second):describe(db,r));
    }
    if(!s||s.length>75||/\d/.test(s)||(!follow&&s===q&&q.split(' ').length>2)||/^(who|which|when|where|why|how|what|i|my|you|it|is|do|can|this|that|and|give|find|tell|solve|calculate|write|make|are|good|yes|no)\b/.test(s))return '';
    const db=await load(),item=lookup(db,s);
    if(!item)return '';
    const [names,,parents]=db.rows[item.id];
    if(follow&&/quiz|test me/.test(q))return speak('quiz',item);
    if(s.startsWith('capital of ')&&names.length>1&&names[0]!==item.term)return speak('capital',{country:item.term.slice(11),city:names[0]})+'\n\nWordNet 3.0 · Princeton University';
    const more=[];
    if(follow&&/example|more|else|another/.test(q)){
      const kids=(db.children.get(item.id)||[]).filter(i=>db.rows[i][0][0].length<40);
      const order=kids.sort((a,b)=>db.sim(item.id,b)-db.sim(item.id,a)||db.rows[a][0][0].length-db.rows[b][0][0].length);
      const selected=order.find(i=>!history.some(t=>t.role==='assistant'&&norm(t.content).includes(norm(db.rows[i][0][0]))))??order[0];
      if(selected!=null){
        const first=db.rows[selected][0][0];
        return speak('category',{group:item.term,first})+' '+describe(db,{term:first,id:selected})+'\n\nWordNet 3.0 · Princeton University';
      }
    }
    const syn=names.filter(n=>norm(n)!==item.key).slice(0,3);
    if(syn.length)more.push(speak('synonyms',{term:item.term,names:syn.join(', ')}));
    if(parents.length){
      const parent=parents.slice().sort((a,b)=>db.sim(item.id,b)-db.sim(item.id,a))[0];
      more.push(speak('parent',{term:item.term,parent:db.rows[parent][0][0]}));
    }
    if(follow&&act==='simple'&&parents.length)return more.at(-1);
    const answer=describe(db,item);
    return (follow&&more.length?more.join(' '):answer+(!short&&more.length?' '+more[0]:''))+'\n\nWordNet 3.0 · Princeton University';
  };
}
