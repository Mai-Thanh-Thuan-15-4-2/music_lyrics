
"""Emphasize the microphone call ALOOO; safe and idempotent for all saved AIR Remix project copies."""
from pathlib import Path
import copy,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
SAFE=ROOT/"tools/safe_utf8.py"
def save(path,data):
    subprocess.run([sys.executable,str(SAFE),"write","--path",str(path),"--stdin"],input=json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8",cwd=ROOT,check=True)
    subprocess.run([sys.executable,str(SAFE),"check","--path",str(path)],cwd=ROOT,check=True)
def main():
    folder=ROOT/"exports/tet-nay-co-nhau-air-remix"
    for path in [folder/"project.json",ROOT/"exports/tet-nay-co-nhau-air-remix.json",ROOT/".studio_cache/workspace_state.json"]:
        data=json.loads(path.read_text(encoding="utf-8"));result=[]
        for cue in data["lyrics"]:
            if cue.get("emphasis")=="microphone-call":
                result.append(cue);continue
            index=next((i for i,w in enumerate(cue.get("words",[])) if w["word"].upper()=="ALO"),None)
            if index is None:result.append(cue);continue
            if index:
                prefix=copy.deepcopy(cue);prefix["words"]=prefix["words"][:index]
                prefix["text"]=" ".join(w["word"] for w in prefix["words"])
                prefix["end"]=cue["words"][index]["start"];result.append(prefix)
            call=copy.deepcopy(cue);call["words"]=[copy.deepcopy(cue["words"][index])]
            call["words"][0]["word"]="ALOOO";call["text"]="ALOOO";call["start"]=call["words"][0]["start"]
            call.update(emphasis="microphone-call",fontSize=118,callRings=True,birdRelease="after-vocal-hold")
            result.append(call)
        for i,c in enumerate(result):c["id"]=i+1
        assert sum(c.get("emphasis")=="microphone-call" for c in result)==1
        data["lyrics"]=result;save(path,data)
    project=json.loads((folder/"project.json").read_text(encoding="utf-8"))
    def lrc(t):
        n=round(t*100);return f"[{n//6000:02}:{n//100%60:02}.{n%100:02}]"
    def srt(t):
        n=round(t*1000);return f"{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02},{n%1000:03}"
    lines=["[ti:Tết Này Có Nhau (AIR Remix)]","[ar:PinKy Vanh × Hoa Vũ]"]
    for i,c in enumerate(project["lyrics"]):
        lines.append(lrc(c["start"])+c["text"])
        if i==len(project["lyrics"])-1 or project["lyrics"][i+1]["start"]-c["end"]>.5:lines.append(lrc(c["end"]))
    for path,text in [(folder/"lyrics.lrc","\n".join(lines)+"\n"),(folder/"lyrics.srt","\n\n".join(str(i+1)+"\n"+srt(c["start"])+" --> "+srt(c["end"])+"\n"+c["text"] for i,c in enumerate(project["lyrics"]))+"\n")]:
        subprocess.run([sys.executable,str(SAFE),"write","--path",str(path),"--stdin"],input=text,encoding="utf-8",cwd=ROOT,check=True)
    print("ALOOO: isolated, 118px, sustained through vocal, rings without duplicate glyphs.")
    return 0
if __name__=="__main__":raise SystemExit(main())
