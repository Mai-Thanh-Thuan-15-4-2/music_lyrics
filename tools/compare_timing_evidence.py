
"""Build independent caption/ASR word correspondence and measure full-song timing drift."""
from pathlib import Path
import json,difflib,unicodedata,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"exports/tet-nay-co-nhau-air-remix"
def norm(s):
    s=s.lower().replace("đ","d").replace("alooo","alo")
    return "".join(c for c in unicodedata.normalize("NFD",s) if c.isalnum())
def align(target,observed):
    n,m=len(target),len(observed);dp=[[0.0]*(m+1) for _ in range(n+1)];back=[[0]*(m+1) for _ in range(n+1)]
    for i in range(1,n+1):dp[i][0]=i*.85
    for j in range(1,m+1):dp[0][j]=j*.85
    for i in range(1,n+1):
        a=norm(target[i-1]["word"])
        for j in range(1,m+1):
            b=norm(observed[j-1]["word"]);similarity=difflib.SequenceMatcher(None,a,b).ratio()
            cost=0 if a==b else .35 if similarity>=.72 else .68 if similarity>=.45 else 1.15
            time_cost=min(.65,abs(target[i-1]["start"]-observed[j-1]["start"])*.55)
            options=[dp[i-1][j-1]+cost+time_cost,dp[i-1][j]+.85,dp[i][j-1]+.85]
            k=min(range(3),key=lambda k:options[k]);dp[i][j]=options[k];back[i][j]=k
    mapping={};i,j=n,m
    while i and j:
        k=back[i][j]
        if k==0:
            a,b=norm(target[i-1]["word"]),norm(observed[j-1]["word"])
            mapping[i-1]=dict(observed=observed[j-1],match=a==b,similarity=difflib.SequenceMatcher(None,a,b).ratio());i-=1;j-=1
        elif k==1:i-=1
        else:j-=1
    return mapping
def evidence():
    caps=[]
    raw=json.loads((ROOT/".studio_cache/IzMzdTVk5O8.vi-orig.json3").read_text(encoding="utf-8"))
    for e in raw["events"]:
        for s in e.get("segs",[]):
            text=s.get("utf8","").strip()
            if text and "[" not in text:
                t=round((e["tStartMs"]+s.get("tOffsetMs",0))/1000,3)
                caps.append(dict(word=text,start=t))
    asrfile=OUT/"timing-audit-asr.json"
    asr=[w for row in json.loads(asrfile.read_text(encoding="utf-8")) for w in row["words"]] if asrfile.exists() else []
    return caps,asr
def main():
    p=json.loads((OUT/"project.json").read_text(encoding="utf-8"))
    caps,asr=evidence();groups=json.loads((ROOT/".studio_cache/tet-nay-co-nhau-groups.json").read_text(encoding="utf-8"))
    rows=[]
    for gi,g in enumerate(groups):
        lo,hi=g["window"]
        current=[w for c in p["lyrics"] if (c.get("sourceRow",0)-1)//4==gi for w in c["words"]]
        # ALOOO is an isolated cue but keeps sourceRow, so it remains in this group.
        cm=align(current,[w for w in caps if lo-.1<=w["start"]<hi+.3])
        am=align(current,[w for w in asr if lo-.1<=w["start"]<hi+.3])
        for i,w in enumerate(current):
            c,a=cm.get(i),am.get(i)
            rows.append(dict(group=gi,word=w["word"],original=w["start"],caption=c,asr=a))
    report=dict(words=len(rows),captionExact=sum(bool(r["caption"] and r["caption"]["match"]) for r in rows),asrExact=sum(bool(r["asr"] and r["asr"]["match"]) for r in rows),rows=rows)
    subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"write","--path",str(OUT/"timing-evidence-map.json"),"--stdin"],input=json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8",cwd=ROOT,check=True)
    matches=[r for r in rows if r["caption"] and r["caption"]["match"]]
    errors=sorted([(abs(r["original"]-r["caption"]["observed"]["start"]),r) for r in matches],key=lambda x:x[0])
    print(json.dumps({k:v for k,v in report.items() if k!="rows"},ensure_ascii=False))
    print(json.dumps([dict(word=r["word"],old=r["original"],caption=r["caption"]["observed"]["start"],difference=round(error,3)) for error,r in errors[-12:]],ensure_ascii=False))
    return 0
if __name__=="__main__":raise SystemExit(main())
