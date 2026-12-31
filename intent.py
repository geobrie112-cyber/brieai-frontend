"""Train the dialogue manager on question variations and follow-up turns."""
from pathlib import Path
import json,re,base64,gzip
import numpy as np
from sklearn.linear_model import SGDClassifier
from sklearn.feature_extraction.text import CountVectorizer
raw=b''.join(Path('web/lex-%d.txt'%i).read_bytes() for i in range(9))
license,rows,_=json.loads(gzip.decompress(base64.b64decode(raw)))
patterns={
 'define':'define #|explain #|what is #|what is a #|what does # mean|teach me about #|tell me about #|describe #|can we talk about #|what are #|tell me the meaning of #|what exactly is #|help me understand #|what about #',
 'example':'give me an example|give me a practical example|can you give me a real life example|give examples|give an example of #|show me an example|do you have an example|could you give a practical example of #|where is it used|show me how this works|like what',
 'more':'explain further|explain it in detail|continue|keep going|what else|tell me more|say more|why is it important|why does that matter|explain more about #|elaborate on that|why is that|go on|more details',
 'simple':'explain in simple words|simplify that|make it simpler|i am confused|i dont understand|i do not get it|break it down|what do you mean|can you explain it like i am five|this is confusing|i am lost|explain it again|simplify #',
 'quiz':'quiz me|ask me a question|give me a test|test my knowledge|give me a practice question|quiz me about #|test me on #|let me try|ask me questions|give me an exercise',
 'hello':'hello|hi|hello there|hey there|hello brie|hey|hey brie|hi brie|good morning|good afternoon|good evening|yo|hi there|hey friend',
 'state':'how are you|how are you today|how are things|how is it going|whats up|how are you doing|how do you feel|how have you been|are you okay',
 'thanks':'thanks|thank you|thank you very much|great thanks|i appreciate it|thanks for helping|thank you for explaining that|that helps|thank you so much|thanks brie',
 'other':'calculate #|solve #|write a program|what time is it|help with my code|compare # and #|is this correct|how many #|i have #|why is #|help me with #|do you know how to #|find #|give me #|make #|how to #|how does # work|what is the difference between # and #|have you seen #'
}
rng=np.random.default_rng(912)
docs=[];labels=[]
for k,phrases in patterns.items():
 for q in phrases.split('|'):
  for p in ['', 'please ','brie ','hey brie ','can you ','could you ','okay ','now ','well ','alright ']:
   for s in ['', ' please',' now',' for me',' in simple english',' again']:
    for _ in range(16 if '#' in q else 1):
     term=rows[rng.integers(len(rows))][0][0].lower()
     docs.append(p+q.replace('#',term)+s)
     labels.append(k)
cv=CountVectorizer(binary=True,ngram_range=(1,2),max_features=900,token_pattern=r'(?u)\b[a-z]+\b')
X=cv.fit_transform(docs)
clf=SGDClassifier(loss='log_loss',random_state=75,max_iter=80,alpha=0.0002).fit(X,labels)
print(X.shape,len(set(docs)),clf.score(X,labels))
Path('web/intent.json').write_text(json.dumps(dict(license=license,features=list(cv.get_feature_names_out()),labels=list(clf.classes_),bias=clf.intercept_.round(4).tolist(),weights=clf.coef_.round(4).tolist(),n=len(set(docs))),separators=(',',':')))
