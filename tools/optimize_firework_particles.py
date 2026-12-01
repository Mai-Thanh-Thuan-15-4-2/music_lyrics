
"""Reduce canvas workload while keeping glyph-derived ballistic fireworks and single ink representation."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def rep(path,old,new):
    text=path.read_text(encoding="utf-8")
    if new in text:return
    if text.count(old)!=1:raise ValueError("Nonunique optimization anchor: "+old[:80])
    subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"replace","--path",str(path),"--old",old,"--new",new],cwd=ROOT,check=True)
def main():
    p=ROOT/"lyric-fireworks.js"
    rep(p,"for(let y=minY;y<=maxY;y+=3)for(let x=left;x<right;x+=3){","for(let y=minY;y<=maxY;y+=4)for(let x=left;x<right;x+=4){")
    rep(p,"Math.min(c.height,y+3);yy++)for(let xx=x;xx<Math.min(right,x+3);xx++)","Math.min(c.height,y+4);yy++)for(let xx=x;xx<Math.min(right,x+4);xx++)")
    rep(p,"cell:3};","cell:4};")
    rep(p,"g.drawImage(glow(spark.color),x-radius,y-radius,radius*2,radius*2);","if(spark.seed>.52)g.drawImage(glow(spark.color),x-radius,y-radius,radius*2,radius*2);")
    for path in [ROOT/"exports/tet-nay-co-nhau-air-remix/project.json",ROOT/"exports/tet-nay-co-nhau-air-remix.json",ROOT/".studio_cache/workspace_state.json"]:
        data=json.loads(path.read_text(encoding="utf-8"));data["lyricFireworks"]["glyphCellPixels"]=4
        subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"write","--path",str(path),"--stdin"],input=json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8",cwd=ROOT,check=True)
    return 0
if __name__=="__main__":raise SystemExit(main())
