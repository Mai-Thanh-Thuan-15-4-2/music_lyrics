
"""Activate lyric fireworks for AIR Remix, keeping previous projects and shared renderer defaults unchanged."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def rep(name,old,new):
    path=ROOT/name;text=path.read_text(encoding="utf-8")
    if new in text:return
    if text.count(old)!=1:raise ValueError(f"Replacement must be unique: {name} {old[:70]}")
    subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"replace","--path",str(path),"--old",old,"--new",new],cwd=ROOT,check=True)
def main():
    rep("index.html",'<script src="battlefield-scene.js"></script>','<script src="lyric-fireworks.js"></script>\n<script src="battlefield-scene.js"></script>')
    rep("battlefield-scene.js","  lyricExtras(g,p,t,fallback);","  lyricExtras(g,p,t,fallback);\n  if(p.battlefieldLyrics?.exitEffect==='word-fireworks'){LyricFireworks.draw(g,p,t,fallback);return;}")
    rep("horizon-waves.js","items.push({kind:k%2?'note':'bird',","items.push({kind:k%2?'note':(p.instrumentalWaves.beatAccents.fireworks?'firework':'bird'),")
    rep("horizon-waves.js","   else drawNote(g,item);",'''   else if(item.kind==='firework'){
    g.save();g.translate(item.x,item.y);g.lineWidth=1;g.lineCap='round';
    const expansion=7+item.age*22;
    for(let ray=0;ray<9;ray++){
     const angle=ray*Math.PI*2/9+item.seed*3;
     const x=Math.cos(angle)*expansion,y=Math.sin(angle)*expansion+item.age*item.age*10;
     g.beginPath();g.moveTo(x*.45,y*.45);g.lineTo(x,y);g.strokeStyle=item.color;g.stroke();
     g.fillRect(x-1,y-1,2,2);
    }
    g.restore();
   }
   else drawNote(g,item);''')
    rep("horizon-waves.js","beatNotes:flying.filter(a=>a.kind==='note').length,","beatNotes:flying.filter(a=>a.kind==='note').length,beatFireworks:flying.filter(a=>a.kind==='firework').length,")
    folder=ROOT/"exports/tet-nay-co-nhau-air-remix"
    for path in [folder/"project.json",ROOT/"exports/tet-nay-co-nhau-air-remix.json",ROOT/".studio_cache/workspace_state.json"]:
        p=json.loads(path.read_text(encoding="utf-8"))
        if p.get("youtubeId")!="IzMzdTVk5O8":raise ValueError("Active project changed")
        cfg=p["battlefieldLyrics"];cfg.update(exitEffect="word-fireworks",exitEngine="LyricFireworks.draw",wordTrigger="word-onset",birdTrigger="disabled")
        p["lyricFireworks"]=dict(enabled=True,reactionSeconds=.025,release="left-to-right-within-each-sung-word",colors=["#ffe8a8","#ffbd6e","#ff8270","#b9f3bf"],textColor="#ffffff",glyphCellPixels=3,ballisticSparks=True,originalTextFades=False,emphasis="ALOOO stays large through its sung hold before bursting")
        p["instrumentalWaves"]["beatAccents"].update(birds=False,fireworks=True,musicNotes=True)
        subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"write","--path",str(path),"--stdin"],input=json.dumps(p,ensure_ascii=False,indent=2)+"\n",encoding="utf-8",cwd=ROOT,check=True)
    return 0
if __name__=="__main__":raise SystemExit(main())
