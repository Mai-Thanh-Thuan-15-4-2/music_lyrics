"""Show a small bottom sentence before its individual words launch."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:80])
    return s.replace(old,new)
def main():
    path=ROOT/'lyric-confetti.js';s=path.read_text(encoding='utf-8')
    s=rep(s,"  const words=[],pieces=[],bursts=[],rng=", """  const read=p.lyricConfetti?.readAhead||{},readingScale=Math.min((Number(read.fontSize)||36)/size,1280/Math.max(1,measure.width));
  const cueIndex=p.lyrics.indexOf(cue),previous=p.lyrics[cueIndex-1],previousLast=previous?.words?.[previous.words.length-1];
  const readStart=Math.max(0,cue.start-(Number(read.leadSeconds)||.65),previousLast?release(previous,previousLast,p)+.08:0);
  const words=[],pieces=[],bursts=[],rng=""")
    s=rep(s,'startScale=.22,endScale=1.16,startY=H+size*.75-450,', 'startScale=readingScale,endScale=1.16,startY=H-(Number(read.bottomMargin)||100)-450,')
    s=rep(s,'   const word={index,left,right,mark,launch,flight,burst,sweep,startScale,endScale,startY,height,drift,tilt};', '   const startX=((left+right)/2-canvas.width/2)*(startScale-1);\n   const word={index,left,right,mark,launch,flight,burst,sweep,startScale,endScale,startX,startY,height,drift,tilt};')
    s=rep(s,'const q={key,canvas,words,pieces,bursts,size,', 'const q={key,canvas,words,pieces,bursts,size,readStart,')
    s=rep(s,'return {x:word.drift*rise,', 'return {x:word.startX+(word.drift-word.startX)*rise,')
    s=s.replace('t>=c.start-.20&&t<c.end+2.8','t>=c.start-.65&&t<c.end+2.8').replace('t>=c.start-.28&&t<c.end+2.8','t>=c.start-.65&&t<c.end+2.8')
    s=rep(s,'const q=layout(g,cue,p,fallback),alpha=smooth((t-cue.start+.20)/.20);','const q=layout(g,cue,p,fallback),alpha=1;')
    s=rep(s,'    if(t<word.launch||t>=word.burst+word.sweep)continue;', '    if(t<q.readStart||t>=word.burst+word.sweep)continue;')
    s=rep(s,'g.save();g.globalAlpha=alpha;g.translate(center-q.cx+pose.x,pose.y);', 'g.save();g.globalAlpha=alpha*(t<word.launch?smooth((t-q.readStart)/.18):1);g.translate(center-q.cx+pose.x,pose.y);')
    s=s.replace('// Each sung word enters independently from below the video frame.', '// One bottom sentence previews the words; the same glyph leaves its slot when sung.')
    s=rep(s,'return {cue:c.id,text:c.text,fontSize:q.size,words:', 'return {cue:c.id,text:c.text,fontSize:q.size,readStart:q.readStart,waitingWords:q.words.filter(w=>t>=q.readStart&&t<w.launch).map(w=>w.mark.word),words:')
    s=s.replace("style:'small-to-large-bottom-launch-ink-fireworks'", "style:'bottom-sentence-read-ahead-word-launch-fireworks'")
    write(path,s)
    path=ROOT/'tools/render_tet_confetti.cjs';s=path.read_text(encoding='utf-8')
    s=rep(s,'450+before.y-a.size*.5<900', 'Math.abs(450+before.y-800)>1e-6')
    s=rep(s,'Math.abs(before.scale-.22)>1e-6', 'Math.abs(before.scale-w.startScale)>1e-6')
    anchor='  if(a.bursts.length!==a.words.length)throw Error("Every word needs an apex burst");'
    s=rep(s,anchor,'''  if(a.readStart>cue.start||cue.start-a.readStart>.650001)throw Error('Invalid sentence preview lead');
  for(const w of a.words){
   const pose=LyricConfetti.wordPose(w,w.launch),center=(w.left+w.right)/2;
   if(Math.abs(center-a.cx+pose.x-(center-a.cx)*w.startScale)>1e-6)throw Error('Word jumps horizontally out of reading line');
  }
'''+anchor)
    anchor=" if(minAloHold<.5)throw Error('ALOOO disappears too soon');"
    s=rep(s,anchor,''' let lastBottomEnd=-Infinity;
 for(const cue of p.lyrics){const q=LyricConfetti.layout(g,cue,p,'"Studio Oswald"');if(q.readStart<lastBottomEnd-1e-6)throw Error('Two bottom sentences overlap');lastBottomEnd=q.words[q.words.length-1].launch;}
'''+anchor)
    s=s.replace("['title',2.5]", "['title',2.5],['sentence-read-ahead',4.85],['sentence-word-launch',5.50]")
    s=s.replace('Large Confetti Fireworks Preview','Read Ahead Fireworks Preview')
    s=s.replace('small bottom launch, smooth growth, exact ink-to-firework explosion', 'small sentence read-ahead at bottom, individual word launches and fireworks')
    write(path,s)
    folder=ROOT/'exports/tet-nay-co-nhau-air-remix'
    for path in [folder/'project.json',ROOT/'exports/tet-nay-co-nhau-air-remix.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='IzMzdTVk5O8':raise ValueError('Wrong active song')
        p['lyricConfetti'].update(readAhead=dict(enabled=True,leadSeconds=.65,fontSize=36,bottomMargin=100,singleSentence=True),origin='word-slot-in-bottom-sentence',showWaitingWords=True,startScale='fit-read-ahead-font-size')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    for name in ['lyric-confetti.js','tools/render_tet_confetti.cjs','tools/add_lyric_read_ahead.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
