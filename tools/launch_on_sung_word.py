"""Final timing preference: launch at the sung word, explode after its upward flight."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:90])
    return s.replace(old,new)
def main():
    path=ROOT/'lyric-confetti.js';s=path.read_text(encoding='utf-8')
    s=rep(s,"return cue===p.lyrics[0]&&index===0?.38:cue.emphasis==='microphone-call'?.72:.54;", "return cue.emphasis==='microphone-call'?.82:.62;")
    s=rep(s,'release(previous,previousLast,p)-flightSeconds(previous,previous.words.length-1,p)+.04', 'release(previous,previousLast,p)+.04')
    s=rep(s,'const flight=flightSeconds(cue,index,p),burst=release(cue,mark,p),launch=burst-flight;', 'const flight=flightSeconds(cue,index,p),launch=release(cue,mark,p),burst=launch+flight;')
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json']:
        p=json.loads(path.read_text(encoding='utf-8'));p['lyricConfetti'].update(burstOnWordStart=False,timing='launch-at-vocal-onset; explode-after-upward-flight',flightSeconds=[.62,.82])
        p['battlefieldLyrics']['wordTrigger']='launch-at-sung-word-onset'
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=rep(s,"if(Math.abs(w.burst-w.mark.start)>1e-6)throw Error('Explosion misses vocal onset');", "if(Math.abs(w.launch-w.mark.start)>1e-6)throw Error('Launch misses vocal onset');")
    s=rep(s,"if(Math.abs(w.launch-(w.mark.start-w.flight))>1e-6)throw Error('Launch is not advanced to reach sung word');", "if(Math.abs(w.burst-(w.mark.start+w.flight))>1e-6)throw Error('Explosion does not follow flight');")
    s=rep(s,'w.flight<.38||w.flight>.72','w.flight<.62||w.flight>.82')
    s=s.replace('earliest=Math.min(earliest,w.burst-w.mark.start)', 'earliest=Math.min(earliest,w.launch-w.mark.start)')
    s=s.replace('advance word flight; exact vocal-onset explosion; bottom read-ahead','launch at sung word; separated upward paths; explosion at apex; beat-tilting title')
    write(path,s)
    for name in ['lyric-confetti.js','tools/render_tet_original.cjs','tools/launch_on_sung_word.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
