
"""Apply caption/independent-ASR timing evidence without losing cue-specific presentation metadata."""
from pathlib import Path
import json,subprocess,sys,copy,datetime,statistics
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"exports/tet-nay-co-nhau-air-remix"
def save(path,obj):
    subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"write","--path",str(path),"--stdin"],input=json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8",cwd=ROOT,check=True)
def main():
    canonical=json.loads((OUT/"project.json").read_text(encoding="utf-8"))
    evidence=json.loads((OUT/"timing-evidence-map.json").read_text(encoding="utf-8"))
    flat=[w for c in canonical["lyrics"] for w in c["words"]]
    if len(flat)!=len(evidence["rows"]):raise ValueError("Evidence word count mismatch")
    adjustments=[]
    for word,row in zip(flat,evidence["rows"]):
        old=word["start"];caption=row["caption"];asr=row["asr"];start=old;method="prior-known-text-alignment"
        if caption and (caption["match"] or caption["similarity"]>=.45):
            candidate=caption["observed"]["start"]
            if abs(candidate-old)<.70:
                start=max(0,candidate-.015);method="source-caption-token-cross-check"
        elif asr and asr["match"] and abs(asr["observed"]["start"]-old)<.25:
            start=max(0,asr["observed"]["start"]-.08);method="independent-medium-ASR-cross-check"
        if word["word"].lower()=="echo":
            start=10.20;method="source-caption-two-syllable-echo-onset"
        word["start"]=round(start,3)
        word["end"]=round(max(start+.04,word["end"]+(start-old)),3)
        word["timingSource"]=method
        adjustments.append(dict(word=word["word"],oldStart=old,start=word["start"],difference=round(word["start"]-old,3),method=method,captionWord=caption["observed"]["word"] if caption else None))
    # Repair only ambiguous simultaneous caption tokens, constrained by the next observed onset.
    for i in range(1,len(flat)):
        if flat[i]["start"]<=flat[i-1]["start"]:
            lo=flat[i-1]["start"];j=i
            while j<len(flat) and flat[j]["start"]<=lo:j+=1
            hi=flat[j]["start"] if j<len(flat) else lo+.2*(j-i+1)
            for k in range(i,j):
                flat[k]["start"]=round(lo+(hi-lo)*(k-i+1)/(j-i+1),3)
                flat[k]["timingSource"]+="; ordered-neighbor-recovery"
    for i,w in enumerate(flat):
        if i+1<len(flat):w["end"]=round(min(w["end"],flat[i+1]["start"]),3)
        if w["end"]<=w["start"]:
            following=flat[i+1]["start"] if i+1<len(flat) else w["start"]+.1
            w["end"]=round(min(following,w["start"]+.08),3)
        if w["end"]<=w["start"]:raise ValueError(f"Collapsed repaired word: {w}")
    cues=canonical["lyrics"]
    for i,c in enumerate(cues):
        c["start"]=c["words"][0]["start"];c["end"]=c["words"][-1]["end"]
        if i+1<len(cues):c["end"]=min(c["end"]+.03,cues[i+1]["words"][0]["start"])
        c["end"]=round(c["end"],3)
    stamp=datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    save(OUT/("project-before-sync-audit-"+stamp+".json"),json.loads((OUT/"project.json").read_text(encoding="utf-8")))
    canonical["timingStatus"]="Full-song timing audit: source caption correspondence and independent medium Whisper ASR compared to prior known-text alignment; per-word adjustments recorded. Full manual listening review pending."
    canonical["sourceNotes"]["timingAudit"]="timing-sync-audit.json"
    for target in [OUT/"project.json",ROOT/"exports/tet-nay-co-nhau-air-remix.json",ROOT/".studio_cache/workspace_state.json"]:
        if target.name=="workspace_state.json":
            current=json.loads(target.read_text(encoding="utf-8"))
            if current.get("youtubeId")!="IzMzdTVk5O8":raise ValueError("Active workspace changed to another song")
            current["lyrics"]=copy.deepcopy(cues);current["timingStatus"]=canonical["timingStatus"];current.setdefault("sourceNotes",{})["timingAudit"]="timing-sync-audit.json"
            save(target,current)
        else:save(target,canonical)
    changed=[a for a in adjustments if abs(a["difference"])>.025]
    report=dict(words=len(flat),changedWords=len(changed),medianAbsoluteCorrection=statistics.median(abs(a["difference"]) for a in adjustments),maxAbsoluteCorrection=max(abs(a["difference"]) for a in adjustments),captionExact=evidence["captionExact"],asrExact=evidence["asrExact"],adjustments=adjustments,method="source-caption token timing plus independent medium ASR; manual full listening review not performed")
    save(OUT/"timing-sync-audit.json",report)
    print(json.dumps({k:v for k,v in report.items() if k!="adjustments"},ensure_ascii=False))
    return 0
if __name__=="__main__":raise SystemExit(main())
