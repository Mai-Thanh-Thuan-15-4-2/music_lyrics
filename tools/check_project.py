"""Validate lyric JSON, timing, text-to-word mapping, assets, and UTF-8."""
from pathlib import Path
import argparse, json, subprocess, sys
from urllib.parse import unquote,urlparse
ROOT=Path(__file__).resolve().parents[1]
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("project")
    args=parser.parse_args()
    path=Path(args.project)
    if not path.is_absolute(): path=ROOT/path
    data=json.loads(path.read_text(encoding="utf-8"))
    cues=data.get("lyrics",[])
    if not cues: raise ValueError("Project has no lyric cues")
    previous_end=0; count=0
    for index,cue in enumerate(cues,1):
        start,end=cue["start"],cue["end"]
        if not 0<=start<end: raise ValueError(f"Invalid cue {index}: {start}, {end}")
        if start<previous_end-1e-6: raise ValueError(f"Cue {index} overlaps previous cue")
        words=cue.get("words",[])
        if words:
            if cue["text"].split()!=[w["word"] for w in words]: raise ValueError(f"Text mismatch in cue {index}")
            previous=start
            for word in words:
                if not start-1e-6<=word["start"]<word["end"]<=end+1e-6: raise ValueError(f"Word outside cue {index}: {word}")
                if word["start"]<previous-1e-6: raise ValueError(f"Word overlap in cue {index}")
                previous=word["end"]
            count+=len(words)
        previous_end=end
    for key in ["audio","background"]:
        value=data.get("media",{}).get(key)
        if value and value.startswith("/"):
            asset=(ROOT/unquote(urlparse(value).path).lstrip("/")).resolve()
            if not asset.is_relative_to(ROOT) or not asset.is_file(): raise ValueError(f"Missing local {key}: {value}")
    result=subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"check","--path",str(path)],cwd=ROOT)
    if result.returncode:return result.returncode
    print(json.dumps({"pass":True,"project":str(path),"cues":len(cues),"words":count,"duration":data.get("duration")},ensure_ascii=False))
    return 0
if __name__=="__main__": raise SystemExit(main())
