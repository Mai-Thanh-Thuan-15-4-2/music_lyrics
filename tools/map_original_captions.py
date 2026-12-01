"""Map supplied lyrics to the original recording without remix timestamp assumptions."""
from pathlib import Path
import json,unicodedata,difflib,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('\u0111','d').replace('alooo','alo')) if c.isalnum())
def match(target,observed):
    n,m=len(target),len(observed);dp=[[0.]*(m+1) for _ in range(n+1)];back=[[0]*(m+1) for _ in range(n+1)]
    for i in range(1,n+1):dp[i][0]=i*.9
    for j in range(1,m+1):dp[0][j]=j*.9
    for i in range(1,n+1):
        a=norm(target[i-1])
        for j in range(1,m+1):
            b=norm(observed[j-1]['word']);similar=difflib.SequenceMatcher(None,a,b).ratio()
            cost=0 if a==b else .35 if similar>=.7 else .7 if similar>=.4 else 1.35
            options=[dp[i-1][j-1]+cost,dp[i-1][j]+.9,dp[i][j-1]+.9]
            k=min(range(3),key=options.__getitem__);dp[i][j]=options[k];back[i][j]=k
    mapping={};i,j=n,m
    while i and j:
        k=back[i][j]
        if k==0:mapping[i-1]=j-1;i-=1;j-=1
        elif k==1:i-=1
        else:j-=1
    return mapping
def main():
    lines=(OUT/'lyrics-provided-clean.txt').read_text(encoding='utf-8').splitlines()
    # The original recording repeats the chorus after the supplied final verse.
    lines=lines+["l\u00ean thi\u00ean \u0111\u00e0ng"]+lines[8:12]
    observed=json.loads((OUT/'source-caption-words.json').read_text(encoding='utf-8'))
    target=' '.join(lines).split();mapping=match(target,observed);rows=[];pos=0
    for index,text in enumerate(lines):
        words=[]
        for word in text.split():
            j=mapping.get(pos);obs=observed[j] if j is not None else None
            words.append(dict(word=word,caption=obs,exact=bool(obs and norm(word)==norm(obs['word']))));pos+=1
        anchors=[w['caption']['start'] for w in words if w['caption']]
        row=dict(id=index+1,text=text,words=words,first=min(anchors),last=max(anchors),exact=sum(w['exact'] for w in words))
        rows.append(row);print(row['id'],row['first'],row['last'],row['exact'],'/',len(words),text,flush=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(OUT/'caption-map.json'),'--stdin'],input=json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8',check=True)
    print('OUTRO CAPTIONS',json.dumps([w for w in observed if w['start']>=145],ensure_ascii=False),flush=True)
if __name__=='__main__':main()
