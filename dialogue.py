"""BRIE dialogue LM. Train from scratch on WordNet glosses and grounded conversation turns."""
from pathlib import Path
import re,collections,json,numpy as np,base64,gzip
raw=b''.join(Path('web/lex-%d.txt'%i).read_bytes() for i in range(9))
license,rows,_=json.loads(gzip.decompress(base64.b64decode(raw)))
words=lambda s:re.findall(r"[a-z]+(?:'[a-z]+)?|[,;]",s.lower())
docs=[words(r[1]) for r in rows]
common=[x for x,_ in collections.Counter(t for d in docs for t in d).most_common(256)]
# Slots copy out-of-vocabulary concepts from the current question and semantic graph.
frames={
 'noun':'@term is @sense .',
 'meaning':'@term means @sense .',
 'verb':'to @term means to @sense .',
 'study':'@term refers to @sense .',
 'example':'for example , @case .',
 'extra':'@detail .',
 'parent':'@term is a kind of @parent .',
 'synonyms':'other words for @term in this sense include @names .',
 'same':'@first and @second can mean the same thing in this context .',
 'common':'both @first and @second belong to the category @group .',
 'belongs':'yes , @first is a type of @second .',
 'path':'@first belongs to @second .',
 'fine':'recording every @first gives finer detail than recording every @second .',
 'ratio':'it captures @factor times as many readings over the same period .',
 'state':"i'm here and ready to help @person .",
 'how':'how are things going @person ?',
 'goal':'what are you hoping to learn about @term ?',
 'new':'what would you like to learn today @person ?',
 'why':'that matters because @detail .',
 'relate':'a connection between @first and @second is @group .',
 'sameclass':'@first and @second are both examples of @group .',
 'category':'one example of @group is @first .',
 'capital':'the capital of @country is @city .',
 'duration':'the shorter interval is @first .',
 'remember':'you mentioned @term earlier .',
 'unknown':'which subject are you thinking of @person ?',
 'greet':'hello @person ! what would you like to explore ?',
 'hey':'hi @person ! what are you working on ?',
 'thanks':"you're welcome @person !",
 'name':"i'm BRIE . what would you like to work on @person ?",
 'stuck':'which part of @term is confusing you ?',
 'quiz':'how would you explain @term in your own words ?',
 'help':'we can start with @term , compare two ideas or work through an example .',
 'practice':'can you give an example of @term ?',
 'focus':'let us take @term one step at a time .',
 'correct':'i read @typed as @term .',
 'ask':'what topic would you like an example of ?',
 'welcome':'nice to meet you @person ! what are you interested in ?',
 'check':'how is your work on @term going ?',
 'choice':'do you mean @first or @second ?',
 'know':'what do you already know about @term ?',
 'more':'would you like a comparison or an example ?',
 'clarify':'can you tell me a little more about @term ?',
 'you':'i can help you study a topic , compare concepts or work through a calculation .'
}
v=list(dict.fromkeys(['<start>','<end>','<word>']+common+[s for f in frames.values() for s in f.split()]))
ix={t:i for i,t in enumerate(v)}
acts=['gloss']+list(frames)
X=[];Y=[]
def append(act,seq,reps=1):
 a=b=c=0
 for t in seq+[1]:
  X.extend([(act,a,b,c)]*reps);Y.extend([t]*reps)
  c,b,a=b,a,t
for d in docs:append(0,[ix.get(t,2) for t in d])
print(len(X),'lexical positions',flush=True)
for i,(act,s) in enumerate(frames.items(),1):append(i,[ix[t] for t in s.split()],750)
X=np.array(X,dtype=np.int32);Y=np.array(Y,dtype=np.int32)
R=np.random.default_rng(718)
V=len(v);D=64
offset=np.array([3*V,0,V,2*V],dtype=np.int32);X+=offset
W=R.normal(0,.075,(3*V+len(acts),D)).astype('f')
U=R.normal(0,.075,(D,V)).astype('f')
sc=np.array([1.6,1,.8,.7],dtype='f')
for e in range(4):
 order=R.permutation(len(X))
 for i in range(0,len(X),512):
  batch=order[i:i+512];x=X[batch];y=Y[batch]
  h=np.tanh(sum(W[x[:,j]]*sc[j] for j in range(4)))
  z=h@U;z-=z.max(axis=1,keepdims=True);np.exp(z,out=z);z/=z.sum(axis=1,keepdims=True)
  z[np.arange(len(x)),y]-=1
  z*=np.float32([.55,.36,.22,.12][e]/len(x))
  g=(z@U.T)*(1-h*h)
  U-=h.T@z
  for j in range(4):np.add.at(W,x[:,j],-sc[j]*g)
 print('epoch',e+1,flush=True)
def pack(a):
 return base64.b64encode(np.clip(np.round(a*2048),-32767,32767).astype('<i2').tobytes()).decode()
Path('web/dialogue.json').write_text(json.dumps(dict(license=license,positions=len(X),v=v,acts=acts,d=D,w=pack(W),u=pack(U.T)),separators=(',',':')))
