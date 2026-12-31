// Personal settings for the Flutter web client. No service outside BRIE receives these.
(function () {
  'use strict';
  const compact = s => s.trim().replace(/\s+/g,' ');
  const key = s => compact(s).toLowerCase().replace(/[!.?]+$/,'');
  const privateLabel = /\b(password|pin|code|secret|api key|token|phone|address|account|card|bank|ssn|passport|medical|diagnosis)\b/i;
  function compile(data, message='') {
    const preferences={name:compact(data.name||'').slice(0,38),useHistory:data.history!==false,
      brief:false,steps:false,bullets:false,noWeb:false,pins:[]};
    let active=0;
    const unknown=[];
    const shortcuts=new Map(),pins=new Map();
    const topics=[],values=[];
    const tokens=s=>' '+key(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
    const rows=(data.rules||'').split('\n');
    for (let i=0;i<rows.length;i++) {
      const text=compact(rows[i]).replace(/^[-•]\s*/,'');
      if (!text)continue;
      const phrase=key(text).replace(/^(?:please |always )/,'');
      const alias=text.match(/^when i say (.{1,64}?),\s*(?:reply|say|answer)(?: with)?[: ]+(.{1,320})$/i);
      const nickname=text.match(/^(?:call me|my name is)\s+([\p{L}\p{N} .'’-]{1,38})$/iu);
      const topic=text.match(/^(?:when|if) i (?:mention|ask about|discuss) (.{1,55}?),\s*(?:remind me|ask me|reply|say)[: ]+(.{1,230})$/i);
      const avoid=text.match(/^(?:avoid|never discuss|do not discuss) (.{2,56})$/i);
      const principle=text.match(/^(.{2,48}?) (?:is|are) (?:always |sometimes |morally )?(?:wrong|right|acceptable|unacceptable|important|good|bad)[.!]?$/i);
      const pin=text.match(/^(?:remember[: ]+(?:that )?)?(?:my )?([\p{L}\p{N} '’-]{1,42}?)\s*(?:=| is )\s*(.{1,120})$/iu);
      if (/^(?:keep (?:it|answers|replies|responses|your answers) (?:short|brief|concise)|(?:be|stay) (?:concise|brief)|short answers|answer briefly|give short answers)$/.test(phrase)) preferences.brief=true;
      else if (/^(?:show (?:the |your |math |calculation )?(?:steps|working|work)|show calculations|explain step by step|step by step|solve step by step)$/.test(phrase)) preferences.steps=true;
      else if (/^(?:use (?:bullet points|bullets|a list)|bullet points|answer in bullets)$/.test(phrase)) preferences.bullets=true;
      else if (/^(?:no web search|never search (?:the web|online)|do not search (?:the web|online)|don't search the web|disable web search)$/.test(phrase)) preferences.noWeb=true;
      else if (nickname)preferences.name=nickname[1].replace(/\.$/,'');
      else if (topic)topics.push([topic[1],topic[2]]);
      else if (avoid)topics.push([avoid[1],"You asked me to skip that topic. What else would you like to work on?"]);
      else if (principle){values.push(text);topics.push([principle[1],"Your saved principle — "+text]);}
      else if (alias)shortcuts.set(key(alias[1]),alias[2]);
      else if (pin && pins.size<12 && !privateLabel.test(pin[1]) && !/^name$/i.test(pin[1]))pins.set(key(pin[1]),pin[2].replace(/\.$/,''));
      else {unknown.push(i+1);continue;}
      active++;
    }
    if(shortcuts.has(key(message)))preferences.shortcut=shortcuts.get(key(message));
    if(!preferences.shortcut){
      const words=tokens(message);
      const found=topics.find(([topic])=>tokens(topic).trim()&&words.includes(tokens(topic)));
      if(found)preferences.shortcut=found[1];
    }
    if(/^(?:what are my (?:principles|values)|show my principles)$/.test(key(message))){
      preferences.shortcut=values.length?values.join(' • ').slice(0,320):'No principles saved. Add one in My rules, for example “Honesty is important”.';
    }
    // Send relevant facts only on recall. The complete rule sheet stays in the browser.
    const all=/^(?:what (?:do you )?(?:know|remember) about me|what do you remember|show my (?:facts|memory))$/.test(key(message));
    preferences.pins=[...pins].filter(([k])=>all||key(message).endsWith(' my '+k));
    return {preferences,active,unknown};
  }
  function prepare(body, settings){
    const {preferences}=compile(settings,body.message);
    const turns=Array.isArray(body.conversationHistory)?body.conversationHistory.slice(-13):[];
    const last=turns.at(-1);
    if(last?.role==='user'&&last.content===body.message)turns.pop();
    const history=preferences.useHistory?turns.filter(t=>t&&['assistant','user'].includes(t.role)&&typeof t.content==='string')
      .map(t=>({role:t.role,content:t.content.slice(0,1600)})):[];
    if(settings.scope===true || /^\/legal(?:\s|$)/i.test(body.message.trim()) || body.mode==='pentest-legal'){
      const {brief,bullets,useHistory}=preferences;
      return {...body,mode:'pentest-legal',preferences:{brief,bullets,useHistory,noWeb:true},conversationHistory:history};
    }
    return {...body,preferences,conversationHistory:history};
  }
  if (typeof document==='undefined') {
    if(typeof module!=='undefined')module.exports={compile,prepare};
    return;
  }
  const storageKey='flutter.brie_personal_v1';
  function readSettings(){
    try{
      // A serialized string is compatible with the Flutter shared_preferences prefix and Clear all data.
      const data=JSON.parse(JSON.parse(localStorage.getItem(storageKey)));
      if(data&&typeof data.name==='string'&&typeof data.rules==='string')return data;
    }catch{}
    return {name:'',rules:'',history:true};
  }
  // Adapt only BRIE chat requests, before Flutter's web HTTP client starts.
  // Do not inspect session responses, credentials, or calls to unrelated origins.
  const localTag='BRIE Reason 1 · Local';
  function enabled(){
    try{return localStorage.getItem('brie-full-chat')==='1'}catch{return false}
  }
  function badge(){
    const button=document.getElementById('brie-train');
    if(!button)return;
    button.querySelector('span').textContent=enabled()?'Local 11.6M':'Training';
    button.style.background=enabled()?'#c9f5e4':'';
    button.title=enabled()?'Your trained Reason 1 model is active. Open training settings.':'Training studio';
  }
  badge();addEventListener('storage',badge);addEventListener('pageshow',badge);
  async function localReply(message){
    const model=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('brie-studio',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('models');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,op=db.transaction('models').objectStore('models').get('reason1');
        op.onsuccess=()=>resolve(op.result);
        op.onerror=()=>reject(op.error);
        db.close();
      };
    });
    if(!model)return 'Open Training and save a full model in this browser first.';
    const worker=new Worker('/full.js',{type:'module'});
    let timer;
    try{
      return await new Promise((ok,fail)=>{
        timer=setTimeout(()=>fail(Error('Local inference timeout')),60000);
        worker.onerror=fail;
        worker.onmessage=({data})=>data.error?fail(Error(data.error)):ok(data.answer);
        worker.postMessage({ask:message,model},[model.w.buffer]);
      });
    }finally{clearTimeout(timer);worker.terminate()}
  }
  let publicWorker,knowledgeWorker,sequence=0;
  function publishedReply(message,explicit,context){
    return new Promise(resolve=>{
      const worker=context?(knowledgeWorker??=new Worker('/knowledge.js',{type:'module'})):(publicWorker??=new Worker('/public-chat.js',{type:'module'}));
      const id=++sequence;
      const finish=answer=>{
        clearTimeout(timer);worker.removeEventListener('message',receive);worker.removeEventListener('error',fail);
        resolve(answer);
      };
      const receive=({data})=>{if(data.id===id)finish(data.answer)};
      const fail=()=>finish('');
      const timer=setTimeout(fail,18000);
      worker.addEventListener('message',receive);
      worker.addEventListener('error',fail);
      worker.postMessage({message,explicit,id,context});
    });
  }
  const send=window.fetch.bind(window);
  const allowed=new Set(['https://brie-api.geobrie112.workers.dev']);
  window.fetch=async function(input,init) {
    const url=new URL(input instanceof Request?input.url:String(input),location.href);
    const method=(init?.method||input?.method||'GET').toUpperCase();
    if(method!=='POST'||!allowed.has(url.origin)||!/^\/v1\/chat(?:\/stream)?$/.test(url.pathname))return send(input,init);
    const req=new Request(input,init);
    const body=await req.clone().json();
    if(typeof body?.message!=='string')return send(req);
    const cmd=/^\/trained(?:\s+|$)/i;
    const msg=body.message.trim(),pub=/^\/published(?:\s+|$)/i;
    const explicit=pub.test(msg),local=!explicit&&(enabled()||cmd.test(msg));
    const prefs=readSettings();
    let answer='',label=localTag;
    const general=/^\/general(?:\s+|$)/i.test(msg);
    const ordinary=!msg.startsWith('/')&&!compile(prefs,msg).preferences.shortcut;
    const study=/\b(gran\w+|data|fine[rs]?|coarse[rs]?|intervals?)\b/i.test(msg);
    const follow=/^(?:what about|what else|give me|example|tell me more|explain|go on|quiz me|simplify|more|why|i am confused|how so|can you give|continue|what do you mean)/i.test(msg);
    const turns=prepare(body,prefs).conversationHistory;
    const recent=turns.slice(-4).some(t=>t.role==='assistant'&&t.content.includes('BRIE · Knowledge'));
    const domain=prefs.scope||body.mode==='pentest-legal';
    const eligible=general||ordinary&&(!local&&!domain||study||recent&&follow||/^(what is|what are|what does|explain|define|compare|is a |is an |who is|how are you|hello|hey|hi |tell me about|give me an example|what's|what is the difference)/i.test(msg)&&!/(scope|security|cyber|audit|privacy|consent|evidence|pentest|legal|attack|vulnerabil|malware|report|permission)/i.test(msg));
    const desk=window.brieDesk;
    const selected=desk?.mode()||'deep';
    const research=!domain&&!local&&(/^\/(?:research|search)\b/i.test(msg)||ordinary&&selected==='research');
    if(ordinary&&!domain&&!local&&!research){
      answer=desk?.recall(msg)||'';
      if(answer)label='BRIE · Approved';
      if(!answer && desk?.calculate){
        answer=desk.calculate(msg,selected==='fast')||'';
        if(answer)label='BRIE · Calculation';
      }
    }
    if(!answer&&!research&&eligible&&msg.length<400){
      label='BRIE · Knowledge';
      answer=await publishedReply(msg.replace(/^\/general\s*/i,''),false,{history:turns,brief:compile(prefs,msg).preferences.brief,name:compile(prefs,msg).preferences.name}).catch(()=>'');
      if(general&&!answer)answer='I could not identify that topic. Try a shorter term or name the subject.';
    }
    if(!answer&&local){
      label=localTag;
      answer=await localReply(msg.replace(cmd,'')).catch(()=>'Could not load your local model. Open Training to check it. No cloud fallback was used.');
      if(!answer)answer='No matching method in this local pack. Try /published or turn off local mode for regular chat.';
    }else if(!answer&&(explicit||ordinary&&!domain&&!research)){
      label='BRIE Reason 1 · Published';
      answer=await publishedReply(msg.replace(pub,''),explicit).catch(()=>'');
      if(!answer&&explicit)answer='No matching method or release unavailable. Try “Find current with 12 V and 4 ohms”.';
    }
    if(answer){
      const reply=label+'\n\n'+answer;
      const meta={conversationId:body.conversationId||crypto.randomUUID(),answerSource:label==='BRIE · Knowledge'?'knowledge':local?'local_reason1':'published_reason1',contextTurns:0};
      if(url.pathname.endsWith('/stream')){
        const event=(name,data)=>'event: '+name+'\ndata: '+JSON.stringify(data)+'\n\n';
        return new Response(event('meta',meta)+event('token',{token:reply})+event('done',{}),{headers:{'Content-Type':'text/event-stream; charset=utf-8'}});
      }
      return Response.json({...meta,reply,model:label==='BRIE · Knowledge'?'brie-knowledge':local?'brie-reason-1-local':'brie-reason-1-published',modelUsed:true,sources:[],fromScratch:true});
    }
    // Remove local exchanges before sending history to the normal cloud assistant.
    if(Array.isArray(body.conversationHistory)){
      const isLocal=t=>t?.role==='assistant'&&(String(t.content).includes(localTag)||String(t.content).startsWith('BRIE · Approved'));
      body.conversationHistory=body.conversationHistory.filter((t,i,arr)=>!isLocal(t)&&
        !(t?.role==='user'&&(cmd.test(String(t.content).trim())||isLocal(arr[i+1]))));
    }
    const next=prepare(body,readSettings());
    if(!domain&&!local&&ordinary&&desk){
      next.mode=selected;
      if(selected==='fast')next.preferences.noWeb=true;
    }
    const response=await send(new Request(req,{body:JSON.stringify(next)}));
    if(response.ok&&research&&desk)desk.capture(msg,response.clone());
    if(response.status===401){try{localStorage.removeItem('flutter.brie_api_token');}catch{}}
    if(!response.ok && url.pathname.endsWith('/stream')){
      const reason=response.status===401?'Your BRIE session expired. Refresh this tab to sign in again.':
        response.status===429?'Too many messages. Wait one minute and try again.':
        response.status===413?'That message is too large. Please shorten it.':'BRIE could not complete the request. Please try again.';
      return new Response('event: token\ndata: '+JSON.stringify({token:reason})+'\n\nevent: done\ndata: {}\n\n',{headers:{'Content-Type':'text/event-stream'}});
    }
    return response;
  };
  const byId=id=>document.getElementById('brie-'+id);
  const button=byId('open'),dialog=byId('panel'),form=byId('form'),name=byId('name'),rules=byId('rules'),history=byId('history');
  const scope=byId('scope');
  const data=()=>({name:compact(name.value),rules:rules.value,history:history.checked,scope:scope.checked});
  function indicator(settings){
    const active=settings.scope===true;
    const text=button.querySelector('span');
    if(text)text.textContent=active?'Scope on':'My rules';
    button.className=active?'scope-active':'';
    button.title=active?'BRIE Scope is on. Open My rules to turn it off.':'My rules';
  }
  indicator(readSettings());
  window.addEventListener('storage',event=>{if(!event.key||event.key===storageKey)indicator(readSettings());});
  function preview(){
    const {active,unknown}=compile(data());
    byId('status').textContent=active+' active '+(active===1?'rule':'rules')+(unknown.length?' · Not applied — check line '+unknown.join(', '):'');
    byId('status').classList.toggle('warn',!!unknown.length);
  }
  function fill(obj){
    name.value=obj.name;
    rules.value=obj.rules;
    history.checked=obj.history!==false;
    scope.checked=obj.scope===true;
    byId('problem').textContent='';
    preview();
  }
  button.onclick=()=>{fill(readSettings());dialog.showModal();};
  byId('close').onclick=()=>dialog.close();
  byId('cancel').onclick=()=>dialog.close();
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('keyup',e=>e.stopPropagation());
  rules.addEventListener('input',preview);
  byId('reset').onclick=()=>{fill({name:'',rules:'',history:true});byId('problem').textContent='Save to reset your settings, or cancel to keep them.';};
  for(const item of dialog.querySelectorAll('button[data-rule]')){
    item.onclick=()=>{
      const value=item.dataset.rule;
      if(!rules.value.split('\n').includes(value)){
        const text=rules.value.trimEnd()+(rules.value.trim()?'\n':'')+value;
        if(text.length>rules.maxLength){byId('problem').textContent='Remove a rule first.';return;}
        rules.value=text;
      }
      preview();rules.focus();rules.setSelectionRange(rules.value.length,rules.value.length);
    };
  }
  let timer;
  form.onsubmit=e=>{
    e.preventDefault();
    const next=data();
    if(next.name&&!/^[\p{L}\p{N} .'’-]+$/u.test(next.name)){
      byId('problem').textContent='Use letters, digits, spaces, apostrophes, dots or hyphens in the name.';return;
    }
    try {
      if(!next.rules.trim()&&!next.name&&next.history&&!next.scope)localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey,JSON.stringify(JSON.stringify(next)));
    }catch{byId('problem').textContent='This browser cannot save preferences. Check site storage permissions.';return;}
    indicator(next);
    dialog.close();
    const toast=byId('saved');
    const count=compile(next).unknown.length;
    toast.textContent=count?'Saved · '+count+' lines are inactive':'Saved for your next message';
    toast.hidden=false;
    clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,2900);
  };
})();

