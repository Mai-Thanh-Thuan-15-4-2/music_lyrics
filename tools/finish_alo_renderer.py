
"""Finish the cue-scoped ALOOO renderer patch safely after detecting duplicate source matches."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def replace(path,old,new):
    text=path.read_text(encoding="utf-8")
    if new in text:return
    if text.count(old)!=1:raise ValueError(f"Expected one replacement in {path}: {old[:80]}")
    subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"replace","--path",str(path),"--old",old,"--new",new],cwd=ROOT,check=True)
def main():
    path=ROOT/"battlefield-scene.js"
    replace(path,"    const age=perWord?t-bird.onset:elapsed-bird.birth;","    const age=perWord?t-(call?callRelease:bird.onset):elapsed-bird.birth;")
    replace(path,"   if(perWord){\n    for(const word",'''   if(call&&t>=cue.start&&t<cue.end){
    g.save();g.strokeStyle=p.textColor||'#ffffff';g.lineWidth=1.25;
    for(let ring=0;ring<3;ring++){
     const age=t-cue.start-ring*.23;
     if(age<0||age>.65)continue;
     const progress=age/.65;
     g.globalAlpha=.18*(1-smooth(progress));
     g.beginPath();g.ellipse(0,0,(art.bounds[2]-art.bounds[0])/2+30+progress*95,56+progress*36,0,0,Math.PI*2);g.stroke();
    }
    g.restore();
   }
   if(perWord){
    for(const word''')
    replace(path,"const live=bird=>{const age=perWord?t-bird.onset:elapsed-bird.birth;return age>=0&&age<bird.life;};","const onset=bird=>cue.emphasis==='microphone-call'?cue.end-.17:bird.onset;\n  const live=bird=>{const age=perWord?t-onset(bird):elapsed-bird.birth;return age>=0&&age<bird.life;};")
    replace(path,"converted:t>=w.onset,birds:","converted:t>=(cue.emphasis==='microphone-call'?cue.end-.17:w.onset),birds:")
    return subprocess.run(["node","--check",str(path)],cwd=ROOT).returncode
if __name__=="__main__":raise SystemExit(main())
