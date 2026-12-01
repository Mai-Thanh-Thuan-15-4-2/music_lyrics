"""Start disintegration with the downward exit and carry both ink and dust continuously down."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    s=s.replace('Math.max(c.end,last.end)+.06','Math.max(c.end,last.end)+.01').replace('exitDuration=.12,dustStart=exitStart+exitDuration','exitDuration=.22,dustStart=exitStart')
    a=s.index(' function pose(plan,cue,t){');b=s.index(' function wordProgress',a)
    s=s[:a]+r''' function pose(plan,cue,t){
  const entry=unit((t-plan.visibleStart)/plan.entry),drop=smooth(entry),age=Math.max(0,t-plan.exitStart);
  // Velocity grows smoothly from zero, and never stops while the dust is alive.
  const downward=180*(age-.12*(1-Math.exp(-age/.12)));
  const alpha=t<plan.visibleStart||t>=plan.tailEnd?0:smooth(entry/.65);
  return {x:800,y:285+150*drop+downward,alpha,scale:1,stage:t<plan.visibleStart+plan.entry?'falling':t<plan.exitStart?'reading':'telegram-dust'};
 }
'''+s[b:]
    old=' function dustArt(plan,cue){if(!plan.dustArt)plan.dustArt=TelegramDust.artFromCanvas(plan.q.canvas,cue.id);return plan.dustArt;}'
    new=' function dustArt(plan,cue){if(!plan.dustArt){plan.dustArt=TelegramDust.artFromCanvas(plan.q.canvas,cue.id);const v=plan.dustArt.vertices;for(let i=0;i<plan.dustArt.count;i++)v[i*10+3]=25+Math.abs(v[i*10+3])*.45;}return plan.dustArt;}'
    if old not in s and new not in s:raise ValueError('Dust builder changed')
    s=s.replace(old,new);write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        cfg=p['lyricPerformance']['fallingPhrase'];cfg.update(exitEffect='simultaneous uninterrupted falling and Telegram dust',exitAfter='final vocal word end',exitHoldSeconds=0,dustStartsWithExit=True,particleDirection='downward',exitMotion='continuous velocity; no stop before disintegration')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('Math.abs(end.y-500)>1e-5','end.y<=center.y').replace("end+.059)","end+.009)")
    anchor="  if(!FallingLyrics.dustArt(plan,cue).count)throw Error('No actual ink particles in exit');"
    checks=anchor+r'''
  if(plan.dustStart!==plan.exitStart)throw Error('Dust waits for a separate movement phase');
  let previousY=FallingLyrics.pose(plan,cue,plan.exitStart).y;
  for(let age=1/120;age<1;age+=1/120){const y=FallingLyrics.pose(plan,cue,plan.exitStart+age).y;if(y<=previousY)throw Error('Downward exit pauses during dust');previousY=y;}
  const ink=FallingLyrics.dustArt(plan,cue);for(let i=0;i<ink.count;i++)if(ink.vertices[i*10+3]<=0)throw Error('Exit dust flies upward');'''
    if 'Dust waits for a separate' not in s:
        if s.count(anchor)!=1:raise ValueError('QA dust hook changed')
        s=s.replace(anchor,checks)
    s=s.replace('Tet Nay Co Nhau - Single Phrase Dust Preview.mp4','Tet Nay Co Nhau - Continuous Falling Dust Preview.mp4')
    s=s.replace('65px downward drift and original TelegramDust particles','uninterrupted downward motion and simultaneous falling Telegram dust')
    write(path,s)
    path=ROOT/'tools/README.md';body=path.read_text(encoding='utf-8').replace('drifts down 65px and turns into original TelegramDust ink particles','moves down and disintegrates into TelegramDust particles at the same time; neither phase freezes').replace('pauses 60ms, then','then');write(path,body)
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/unbroken_falling_dust.py','tools/README.md']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
