
"""Export refreshed LRC/SRT after timing or ALOOO edits."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    folder=ROOT/"exports/tet-nay-co-nhau-air-remix";p=json.loads((folder/"project.json").read_text(encoding="utf-8"))
    def lrc(t):
        n=round(t*100);return f"[{n//6000:02}:{n//100%60:02}.{n%100:02}]"
    def srt(t):
        n=round(t*1000);return f"{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02},{n%1000:03}"
    lines=["[ti:Tết Này Có Nhau (AIR Remix)]","[ar:PinKy Vanh × Hoa Vũ]"]
    for i,c in enumerate(p["lyrics"]):
        lines.append(lrc(c["start"])+c["text"])
        if i==len(p["lyrics"])-1 or p["lyrics"][i+1]["start"]-c["end"]>.5:lines.append(lrc(c["end"]))
    files=[(folder/"lyrics.lrc","\n".join(lines)+"\n"),(folder/"lyrics.srt","\n\n".join(str(i+1)+"\n"+srt(c["start"])+" --> "+srt(c["end"])+"\n"+c["text"] for i,c in enumerate(p["lyrics"]))+"\n")]
    for path,text in files:
        subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"write","--path",str(path),"--stdin"],input=text,encoding="utf-8",cwd=ROOT,check=True)
    return 0
if __name__=="__main__":raise SystemExit(main())
