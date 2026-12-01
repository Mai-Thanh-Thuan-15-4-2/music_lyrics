"""Grow each bottom-launched word smoothly and preserve the exact explosion geometry."""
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
    s=rep(s,'sweep=.12,startY=', 'sweep=.12,startScale=.22,endScale=1.16,startY=')
    s=rep(s,'burst,sweep,startY,height,drift,tilt};','burst,sweep,startScale,endScale,startY,height,drift,tilt};')
    s=rep(s,'scale:.44+rng()*.16,','scale:(.44+rng()*.16)*endScale/.9,')
    s=rep(s,'const dx=(source.x-center)*.9,dy=(source.y-canvas.height/2)*.9,', 'const dx=(source.x-center)*endScale,dy=(source.y-canvas.height/2)*endScale,')
    s=rep(s,'scale:1-.10*rise,', 'scale:word.startScale+(word.endScale-word.startScale)*smooth(u),')
    s=rep(s,'height:w.height,startY:', 'height:w.height,startScale:w.startScale,endScale:w.endScale,startY:')
    s=s.replace("style:'bottom-launch-ink-shatter-shared-palette-fireworks'", "style:'small-to-large-bottom-launch-ink-fireworks'")
    write(path,s)
    path=ROOT/'tools/render_tet_confetti.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('(shard.sourceX-center)*.9','(shard.sourceX-center)*w.endScale').replace('(shard.sourceY-a.cy)*.9','(shard.sourceY-a.cy)*w.endScale')
    anchor="   if(a.bursts.filter(x=>x.wordIndex===w.index&&x.birth===w.burst).length!==1)throw Error('Expected one apex burst per word');"
    s=rep(s,anchor,anchor+'''
   if(Math.abs(before.scale-.22)>1e-6||Math.abs(apex.scale-1.16)>1e-6||mid.scale<=before.scale||mid.scale>=apex.scale)throw Error('Word does not grow from small to large');
   let previous=before.scale;for(let n=1;n<=60;n++){const pose=LyricConfetti.wordPose(w,w.launch+w.flight*n/60);if(pose.scale<previous-1e-6)throw Error('Growth is not smooth and monotonic');previous=pose.scale;}
   if(Math.abs(LyricConfetti.wordPose(w,w.burst-.0001).scale-apex.scale)>.00001)throw Error('Growth jumps at explosion');''')
    s=s.replace('Blended Word Fireworks Preview','Growing Word Fireworks Preview')
    s=s.replace("['title',2.5]", "['title',2.5],['launch-small',5.24],['growth-middle',5.50],['growth-apex',5.89]")
    s=s.replace('bottom launch, ink fragments and fireworks share exact word apex, timing and palette','small bottom launch, smooth growth, exact ink-to-firework explosion')
    write(path,s)
    folder=ROOT/'exports/tet-nay-co-nhau-air-remix'
    for path in [folder/'project.json',ROOT/'exports/tet-nay-co-nhau-air-remix.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='IzMzdTVk5O8':raise ValueError('Wrong active song')
        p['lyricConfetti'].update(motion='small-word-from-bottom-grows-then-explodes',startScale=.22,endScale=1.16,scaleEasing='smootherstep',explosionMatchesFinalScale=True)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    for name in ['lyric-confetti.js','tools/render_tet_confetti.cjs','tools/grow_flying_words.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
