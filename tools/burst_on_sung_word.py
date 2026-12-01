"""Launch in advance so the explosion lands exactly on each word's vocal onset."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:90])
    return s.replace(old,new)
def main():
    path=ROOT/'lyric-confetti.js';s=path.read_text(encoding='utf-8')
    s=rep(s,"function release(cue,word,p){return word.start+(Number(p.lyricConfetti?.reactionSeconds)||.025);}","function release(cue,word,p){return word.start;}")
    s=rep(s,"cue.start-(Number(read.leadSeconds)||.65),previousLast?release(previous,previousLast,p)+.08:0", "cue.start-(Number(read.leadSeconds)||1.45),previousLast?release(previous,previousLast,p)-(previous.emphasis==='microphone-call'?1.12:.82)+.04:0")
    s=rep(s,"   const launch=release(cue,mark,p),flight=cue.emphasis==='microphone-call'?1.12:.82;\n   const burst=launch+flight,", "   const flight=cue.emphasis==='microphone-call'?1.12:.82,burst=release(cue,mark,p),launch=burst-flight;\n   const ")
    s=rep(s,'  const visible=p.lyrics.filter(c=>t>=c.start-.65&&t<c.end+2.8);', '  const lead=Number(p.lyricConfetti?.readAhead?.leadSeconds)||1.45,visible=p.lyrics.filter(c=>t>=c.start-lead&&t<c.end+2.8);')
    s=s.replace("visible:p.lyrics.filter(c=>t>=c.start-.65&&t<c.end+2.8)", "visible:p.lyrics.filter(c=>t>=c.start-(Number(p.lyricConfetti?.readAhead?.leadSeconds)||1.45)&&t<c.end+2.8)")
    write(path,s)
    for path in [ROOT/'exports/tet-nay-co-nhau-original/project.json',ROOT/'exports/tet-nay-co-nhau-original.json']:
        p=json.loads(path.read_text(encoding='utf-8'));cfg=p['lyricConfetti']
        cfg.update(burstOnWordStart=True,reactionSeconds=0,timing='launch-before-word-onset; explosion-at-word-onset')
        cfg['readAhead']['leadSeconds']=1.45
        p['battlefieldLyrics']['wordTrigger']='explosion-at-sung-word-onset'
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=rep(s,"   if(cue.emphasis==='microphone-call'){minAloHold=w.burst-w.mark.start;if(a.size!==118)throw Error('ALOOO not emphasized');}\n   else if(Math.abs(w.launch-w.mark.start-.025)>1e-6)throw Error('Word reaction offset invalid');", "   if(cue.emphasis==='microphone-call'&&a.size!==118)throw Error('ALOOO not emphasized');\n   if(Math.abs(w.burst-w.mark.start)>1e-6)throw Error('Explosion misses vocal onset');\n   if(Math.abs(w.launch-(w.mark.start-w.flight))>1e-6)throw Error('Launch is not advanced to reach sung word');")
    s=rep(s,"cue.start-a.readStart>.650001", "cue.start-a.readStart>1.450001")
    s=rep(s,"lastBottomEnd=q.words[q.words.length-1].launch;", "lastBottomEnd=q.words[q.words.length-1].launch;")
    s=s.replace(" if(minAloHold<.5)throw Error('ALOOO disappears too soon');",'')
    s=s.replace('earliest=Math.min(earliest,w.launch-w.mark.start)', 'earliest=Math.min(earliest,w.burst-w.mark.start)')
    s=s.replace('small sentence read-ahead at bottom, individual word launches and fireworks','advance word flight; exact vocal-onset explosion; bottom read-ahead')
    write(path,s)
    for name in ['lyric-confetti.js','tools/render_tet_original.cjs','tools/burst_on_sung_word.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
