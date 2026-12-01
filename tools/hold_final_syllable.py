"""Exit only after the final vocal word ends; serialize the following phrase entry."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    s=s.replace('const cache=new WeakMap(),unit=', 'const timingCaches=new WeakMap();\n const cache=new WeakMap(),unit=')
    anchor=' function layout(g,cue,p,fallback){'
    fn=r''' function displayTiming(p,cue){
  const key=JSON.stringify(p.lyrics.map(c=>[c.id,c.performance,c.start,c.end,c.words[c.words.length-1]?.end]));let cached=timingCaches.get(p);
  if(!cached||cached.key!==key){const map=new Map();let previousEnd=-Infinity;
   for(const c of p.lyrics){if(c.performance!=='sung'){previousEnd=-Infinity;continue;}
    const last=c.words[c.words.length-1],visibleStart=Math.max(c.start,previousEnd+.012),exitStart=Math.max(c.end,last.end)+.06,exitDuration=.30,visibleEnd=exitStart+exitDuration;
    const beat=60/(p.battlefieldLyrics?.balanceBpm||130),entry=Math.min(beat,Math.max(.12,(exitStart-visibleStart)*.22));
    map.set(c,{visibleStart,visibleEnd,exitStart,exitDuration,entry});previousEnd=visibleEnd;
   }cached={key,map};timingCaches.set(p,cached);
  }return cached.map.get(cue);
 }
'''+anchor
    if ' function displayTiming(' not in s:s=s.replace(anchor,fn)
    s=s.replace("JSON.stringify(p.lyricPerformance?.fallingPhrase?.karaoke)].join", "JSON.stringify(p.lyricPerformance?.fallingPhrase?.karaoke),JSON.stringify(displayTiming(p,cue))].join")
    a=s.index('  const index=p.lyrics.indexOf(cue),');b=s.index('  const plan={key,q,entry,',a)
    s=s[:a]+'  const {entry,visibleStart,visibleEnd,exitStart,exitDuration}=displayTiming(p,cue);\n'+s[b:]
    s=s.replace("t<c.end+.025", "t<c.end+.50")
    write(path,s)
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('t>cue.end+.03','t>cue.end+.50')
    anchor="  lineLayouts.push({text:cue.text,lines:plan.q.lineCount});"
    check="  if(plan.exitStart<cue.words[cue.words.length-1].end+.059)throw Error('Phrase exits before last vocal word ends');\n"+anchor
    if 'Phrase exits before last vocal' not in s:s=s.replace(anchor,check)
    s=s.replace('Tet Nay Co Nhau - Neutral Word Focus Preview.mp4','Tet Nay Co Nhau - Final Word Hold Preview.mp4')
    s=s.replace('fixed blooms; no text overlap','fixed blooms; holds past final word; no text overlap')
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'));p['lyricPerformance']['fallingPhrase'].update(exitAfter='final word end plus 60ms hold',exitSeconds=.30,clearBeforeNextCue=True,followingEntry='wait for previous exit')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/hold_final_syllable.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
