"""Ensure even short, adjacent phrases finish entering before their exit begins."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    old="    const last=c.words[c.words.length-1],visibleStart=Math.max(c.start,previousEnd+.012),exitStart=Math.max(c.end,last.end)+.06,exitDuration=.50,visibleEnd=exitStart+exitDuration;\n    const beat=60/(p.battlefieldLyrics?.balanceBpm||130),entry=Math.min(beat,Math.max(.12,(exitStart-visibleStart)*.22));"
    new="    const last=c.words[c.words.length-1],visibleStart=Math.max(c.start,previousEnd+.012),beat=60/(p.battlefieldLyrics?.balanceBpm||130),entry=Math.min(beat,Math.max(.16,(c.end-c.start)*.22));\n    const exitStart=Math.max(Math.max(c.end,last.end)+.06,visibleStart+entry+.18),exitDuration=.50,visibleEnd=exitStart+exitDuration;"
    if new not in s:
        if s.count(old)!=1:raise ValueError('Display timing changed')
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'replace','--path',str(path),'--old',old,'--new',new],check=True)
    # Render the entire computed display slot, even if it extends past the raw cue.
    s=path.read_text(encoding='utf-8')
    s=s.replace("c.performance==='sung'&&t>=c.start&&t<c.end+.75", "c.performance==='sung'&&t>=c.start&&t<displayTiming(p,c).visibleEnd")
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=s,encoding='utf-8',check=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(path)],check=True)
if __name__=='__main__':main()
