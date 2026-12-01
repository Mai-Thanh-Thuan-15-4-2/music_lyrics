"""Give every sung phrase an exclusive display slot, with short adaptive entry/exit."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    a=s.index('  const index=p.lyrics.indexOf(cue),');b=s.index(' function colorArt(',a)
    s=s[:a]+r'''  const index=p.lyrics.indexOf(cue),next=p.lyrics[index+1],visibleStart=cue.start,visibleEnd=Math.min(cue.end+.025,next?next.start-.012:cue.end+.025),duration=Math.max(.06,visibleEnd-visibleStart);
  const entry=Math.min(.27,duration*.24),exitDuration=Math.min(.22,duration*.24),exitStart=visibleEnd-exitDuration;
  const plan={key,q,entry,visibleStart,visibleEnd,exitStart,exitDuration,colors:new Map()};cache.set(cue,plan);return plan;
 }
 function pose(plan,cue,t){
  const entry=unit((t-plan.visibleStart)/plan.entry),drop=1-Math.pow(1-entry,3),exit=smooth((t-plan.exitStart)/plan.exitDuration);
  const alpha=t<plan.visibleStart||t>=plan.visibleEnd?0:smooth(entry/.65)*(1-smooth((exit-.15)/.85));
  return {x:800,y:-130+565*drop+exit*590,alpha,scale:1,stage:t<plan.visibleStart+plan.entry?'falling':t<plan.exitStart?'reading':'exit-down'};
 }
'''+s[b:]
    a=s.index('  const visible=p.lyrics.filter(');b=s.index('   const a=pose(',a)
    s=s[:a]+r'''  const visible=p.lyrics.filter(c=>c.performance==='sung'&&t>=c.start&&t<c.end+.025);
  for(const cue of visible){const plan=layout(g,cue,p,fallback);if(t<plan.visibleStart||t>=plan.visibleEnd)continue;
'''+s[b:]
    write(path,s)
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('start=FallingLyrics.pose(plan,cue,cue.start-plan.entry),center=FallingLyrics.pose(plan,cue,cue.start),end=FallingLyrics.pose(plan,cue,plan.exitStart+plan.exitDuration)', 'start=FallingLyrics.pose(plan,cue,plan.visibleStart),center=FallingLyrics.pose(plan,cue,plan.visibleStart+plan.entry),end=FallingLyrics.pose(plan,cue,plan.visibleEnd)')
    anchor=' let wheelCalls=0,orbitCalls=0,'
    add=r''' let previousEnd=-Infinity;
 for(const cue of p.lyrics.filter(c=>c.performance==='sung')){const plan=FallingLyrics.layout(g,cue,p,'"Studio Oswald"');if(plan.visibleStart<previousEnd-1e-6)throw Error('Two sung phrases share a display slot');previousEnd=plan.visibleEnd;}
 for(let t=0;t<p.duration;t+=1/120){let visible=0;for(const cue of p.lyrics){if(cue.performance!=='sung'||t<cue.start||t>cue.end+.03)continue;const plan=FallingLyrics.layout(g,cue,p,'"Studio Oswald"');if(t>=plan.visibleStart&&t<plan.visibleEnd&&FallingLyrics.pose(plan,cue,t).alpha>.001)visible++;}if(visible>1)throw Error('Sung phrases overlap on screen');}
 let wheelCalls=0,orbitCalls=0,'''
    if 'Two sung phrases share a display slot' not in s:
        if s.count(anchor)!=1:raise ValueError('Preview checks changed')
        s=s.replace(anchor,add)
    s=s.replace('Tet Nay Co Nhau - Falling Flower Preview.mp4','Tet Nay Co Nhau - Clean Falling Flower Preview.mp4')
    s=s.replace('flat single phrase drops from above; one mai follows sung words; downward exit; rap unchanged','exclusive phrase slots; adaptive quick drop and downward exit; single travelling flower; no sung text overlap')
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['fallingPhrase'].update(exclusiveDisplaySlots=True,entrySeconds=.27,exitSeconds=.22,entryAt='cue vocal onset',clearBeforeNextCue=True)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/serialize_falling_phrases.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
