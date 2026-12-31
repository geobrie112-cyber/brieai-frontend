"""Build the offline lexicon and weighted semantic model from Princeton WordNet 3.0 (LICENSE included)."""
import os, json,re,base64,gzip,collections,math
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from pathlib import Path
root=Path('wordnet')
license=(root/'LICENSE').read_text()
Path('web/wordnet-license.txt').write_text(license)
data={}; rank={}
for part in ['noun','verb','adj','adv']:
    for l in (root/('index.'+part)).open():
        if l.startswith(' '):continue
        p=l.split();rank[(p[1],p[0])]=p[-int(p[2])]
    for l in (root/('data.'+part)).open():
        if l.startswith(' '):continue
        head,gloss=l.strip().split(' | ',1)
        p=head.split();n=int(p[3],16); t=4+2*n;pos=p[2].replace('s','a')
        names=[re.sub(r'\((?:a|p|ip)\)$','',x).replace('_',' ') for x in p[4:t:2]]
        parents=[p[j+2]+p[j+1] for j in range(t+1,t+1+4*int(p[t]),4) if p[j] in ('@','@i')]
        best=sum((1<<i) for i,x in enumerate(names) if i<30 and rank.get((pos,x.lower().replace(' ','_')))==p[0])
        data[pos+p[0]]=[names,gloss.split('; "')[0].strip(),parents,best,pos]
ids={k:i for i,k in enumerate(data)}
rows=list(data.values())
for row in rows:row[2]=[ids[p] for p in row[2] if p in ids]
print('senses',len(rows),flush=True)
docs=[' '.join(names)+' '+gloss+' '+' '.join(rows[p][0][0] for p in parents) for names,gloss,parents,*_ in rows]
matrix=TfidfVectorizer(min_df=6,max_features=30000,stop_words='english',sublinear_tf=True,dtype=np.float32).fit_transform(docs)
svd=TruncatedSVD(n_components=24,n_iter=5,random_state=70)
emb=svd.fit_transform(matrix)
emb/=np.maximum(np.linalg.norm(emb,axis=1,keepdims=True),1e-8)
print('matrix',matrix.shape,flush=True)
# Product-style ternary compression for semantic candidate scoring.
out=np.where(emb>.12,2,np.where(emb<-.12,0,1)).astype(np.uint8)
compact=out[:,::4]+4*out[:,1::4]+16*out[:,2::4]+64*out[:,3::4]
payload=json.dumps([license,rows,base64.b64encode(compact.tobytes()).decode()],separators=(',',':')).encode()
blob=base64.b64encode(gzip.compress(payload,6,mtime=0)).decode()
print(len(blob))
for i in range(0,len(blob),620000):Path('web/lex-'+str(i//620000)+'.txt').write_text(blob[i:i+620000])
