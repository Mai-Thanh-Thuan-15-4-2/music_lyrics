"""Move each word's launch origin below the bottom edge of the video."""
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
    s=rep(s,"return cue.emphasis==='microphone-call'?Math.min(cue.end-.14,word.end-.09):word.start+",'return word.start+')
    s=rep(s,'flight=Math.min(.64,Math.max(.40,(mark.end-mark.start)*.55+.30));',"flight=cue.emphasis==='microphone-call'?1.12:.82;")
    s=rep(s,'sweep=0,height=145+rng()*65,drift=', 'sweep=0,startY=H+size*.75-450,height=startY+145+rng()*65,drift=')
    s=rep(s,'burst,sweep,height,drift,tilt};','burst,sweep,startY,height,drift,tilt};')
    s=rep(s,'y:canvas.height/2-height,','y:canvas.height/2+startY-height,')
    s=rep(s,'y=canvas.height/2-height+(rng()-.5)*size*.45;', 'y=canvas.height/2+startY-height+(rng()-.5)*size*.45;')
    s=rep(s,'y:-word.height*rise,','y:word.startY-word.height*rise,')
    s=rep(s,'    if(t>=word.burst)continue;', '    if(t<word.launch||t>=word.burst)continue;')
    s=s.replace('// The sentence stays centered. Only the individual sung word leaves its place.', '// Each sung word enters independently from below the video frame.')
    s=s.replace("style:'individual-word-flight-then-apex-confetti'", "style:'bottom-edge-word-launch-then-apex-confetti'")
    s=s.replace('height:w.height,phase:', 'height:w.height,startY:w.startY,phase:')
    write(path,s)
    path=ROOT/'tools/render_tet_confetti.cjs';s=path.read_text(encoding='utf-8')
    s=rep(s,'minAloHold=w.launch-w.mark.start;', 'minAloHold=w.burst-w.mark.start;')
    s=rep(s,'w.flight<.4||w.flight>.64', 'w.flight<.82||w.flight>1.12')
    s=rep(s,"if(before.y!==0||mid.y>=0||Math.abs(apex.y+w.height)>1e-6||mid.phase!=='flying'||apex.phase!=='exploded')", "if(450+before.y-a.size*.5<900||mid.y>=before.y||Math.abs(apex.y-(w.startY-w.height))>1e-6||mid.phase!=='flying'||apex.phase!=='exploded')")
    s=s.replace('individual word launch, flight and apex explosion', 'each word launches below the bottom edge, rises, then explodes at the apex')
    s=s.replace('Word Flight Fireworks Preview','Bottom Launch Fireworks Preview')
    write(path,s)
    folder=ROOT/'exports/tet-nay-co-nhau-air-remix'
    for path in [folder/'project.json',ROOT/'exports/tet-nay-co-nhau-air-remix.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='IzMzdTVk5O8':raise ValueError('Wrong active song')
        p['lyricConfetti'].update(motion='each-word-launches-from-below-screen-then-explodes',origin='below-bottom-edge',showWaitingWords=False,flightSeconds=[.82,1.12],apexScreenY=[240,305])
        p['lyricConfetti'].pop('flightHeight',None)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    for name in ['lyric-confetti.js','tools/render_tet_confetti.cjs','tools/launch_words_from_bottom.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
