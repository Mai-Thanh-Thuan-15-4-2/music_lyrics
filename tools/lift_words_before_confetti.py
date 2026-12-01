"""Launch each sung word separately; explode only when it reaches its apex."""
from pathlib import Path
import json, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]

def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)

def swap(text,old,new):
    if new in text:return text
    if text.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:90])
    return text.replace(old,new)

def main():
    path=ROOT/'lyric-confetti.js'
    s=path.read_text(encoding='utf-8')
    start=s.index('   const burst=release(cue,mark,p)')
    end=s.index('   const count=',start)
    s=s[:start]+'''   const launch=release(cue,mark,p),flight=Math.min(.64,Math.max(.40,(mark.end-mark.start)*.55+.30));
   const burst=launch+flight,sweep=0,height=145+rng()*65,drift=(rng()-.5)*46,tilt=(rng()-.5)*.12;
   const word={index,left,right,mark,launch,flight,burst,sweep,height,drift,tilt};
   words.push(word);
   bursts.push({wordIndex:index,birth:burst,x:(left+right)/2+drift,y:canvas.height/2-height,scale:.52+rng()*.28,palette:Math.floor(rng()*3),rotation:rng()*Math.PI*2});
'''+s[end:]
    s=swap(s,'x=left+(right-left)*progress,y=canvas.height/2+(rng()-.5)*size*.6;', 'x=left+(right-left)*progress+drift,y=canvas.height/2-height+(rng()-.5)*size*.45;')
    a=s.index(' function draw(g,p,t,fallback){')
    b=s.index(' function inspect(g,p,t,fallback){',a)
    s=s[:a]+''' // Flight slows continuously to zero vertical velocity at the explosion apex.
 function wordPose(word,t){
  const u=unit((t-word.launch)/word.flight),rise=u*(2-u);
  return {x:word.drift*rise,y:-word.height*rise,angle:word.tilt*Math.sin(Math.PI*u),scale:1-.10*rise,phase:t<word.launch?'waiting':t<word.burst?'flying':'exploded'};
 }
 function draw(g,p,t,fallback){
  const visible=p.lyrics.filter(c=>t>=c.start-.20&&t<c.end+2.8);
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  for(const cue of visible){
   const q=layout(g,cue,p,fallback),alpha=smooth((t-cue.start+.20)/.20);
   // The sentence stays centered. Only the individual sung word leaves its place.
   g.save();g.translate(800,450);
   if(cue.emphasis==='microphone-call'&&t>=cue.start&&t<q.words[0].launch){
    g.strokeStyle=p.textColor||'#ffffff';g.lineWidth=1;
    for(let ring=0;ring<3;ring++){const age=t-cue.start-ring*.22;if(age<0||age>.7)continue;const u=age/.7;g.globalAlpha=.14*(1-smooth(u));g.beginPath();g.ellipse(0,0,(q.canvas.width-32)/2+25+u*90,60+u*35,0,0,Math.PI*2);g.stroke();}
   }
   for(const word of q.words){
    if(t>=word.burst)continue;
    const pose=wordPose(word,t),center=(word.left+word.right)/2;
    g.save();g.globalAlpha=alpha;g.translate(center-q.cx+pose.x,pose.y);g.rotate(pose.angle);g.scale(pose.scale,pose.scale);
    g.drawImage(q.canvas,word.left,0,word.right-word.left,q.canvas.height,word.left-center,-q.cy,word.right-word.left,q.canvas.height);
    g.restore();
   }
   g.translate(-q.cx,-q.cy);
   for(const burst of q.bursts){const age=t-burst.birth;if(age>=0&&age<1.55){g.globalAlpha=alpha*.85;radial(g,burst,age);}}
   for(const piece of q.pieces){const age=t-piece.birth;if(age<0||age>=piece.life)continue;g.globalAlpha=alpha;paper(g,piece,age);}
   g.restore();
  }
  g.restore();
 }
'''+s[b:]
    s=s.replace("style:'reference-confetti-three-ring-random-bursts'", "style:'individual-word-flight-then-apex-confetti'")
    s=s.replace('t<c.end+2)', 't<c.end+2.8)')
    s=s.replace('burst:w.burst,sweep:w.sweep,started:t>=w.burst', 'launch:w.launch,flight:w.flight,height:w.height,phase:wordPose(w,t).phase,burst:w.burst,sweep:w.sweep,started:t>=w.burst')
    s=s.replace('position,paper,radial};','position,paper,radial,wordPose};')
    write(path,s)
    folder=ROOT/'exports/tet-nay-co-nhau-air-remix'
    for path in [folder/'project.json',ROOT/'exports/tet-nay-co-nhau-air-remix.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='IzMzdTVk5O8':raise ValueError('Wrong active song')
        p['lyricConfetti'].update(motion='each-word-flies-then-explodes-at-apex',wholeSentenceFlight=False,flightSeconds=[.40,.64],flightHeight=[145,210],burstAt='flight-apex')
        p['battlefieldLyrics']['wordTrigger']='word-onset-launch-then-apex-burst'
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_confetti.cjs'
    s=path.read_text(encoding='utf-8')
    s=s.replace('w.burst-w.mark.start','w.launch-w.mark.start')
    s=s.replace("   checked++;earliest=", """   if(w.flight<.4||w.flight>.64||Math.abs(w.burst-w.launch-w.flight)>1e-6)throw Error('Invalid flight before burst');
   const before=LyricConfetti.wordPose(w,w.launch),mid=LyricConfetti.wordPose(w,w.launch+w.flight/2),apex=LyricConfetti.wordPose(w,w.burst);
   if(before.y!==0||mid.y>=0||Math.abs(apex.y+w.height)>1e-6||mid.phase!=='flying'||apex.phase!=='exploded')throw Error('Word does not fly before explosion');
   if(a.bursts.filter(x=>x.wordIndex===w.index&&x.birth===w.burst).length!==1)throw Error('Expected one apex burst per word');
   checked++;earliest=""")
    s=s.replace('  if(a.words.length!==cue.words.length)', '  if(a.bursts.length!==a.words.length)throw Error("Every word needs an apex burst");\n  if(a.words.length!==cue.words.length)')
    s=s.replace('songTitle:p.songTitle,cues:', 'motion:"individual word launch, flight and apex explosion",songTitle:p.songTitle,cues:')
    s=s.replace('confetti-', 'word-flight-').replace('Random Confetti Preview','Word Flight Fireworks Preview')
    s=s.replace("['firework-release',6.28]", "['word-flying',6.28],['apex-burst',6.65]")
    write(path,s)
    path=ROOT/'tools/README.md'
    s=path.read_text(encoding='utf-8')
    note='\n- Current word flight revision: `python tools/lift_words_before_confetti.py`; each word launches at its vocal onset, rises independently and bursts at its apex. The whole sentence stays still.\n'
    if note not in s:write(path,s+note)
    for name in ['lyric-confetti.js','tools/render_tet_confetti.cjs','tools/lift_words_before_confetti.py','tools/README.md']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)

if __name__=='__main__':main()
