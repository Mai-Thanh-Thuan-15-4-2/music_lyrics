"""Use one fixed leftward velocity, with a static per-line origin that keeps sung words visible."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'lyric-scroll.js';s=path.read_text(encoding='utf-8')
    a=s.index(' function activeBounds(');b=s.index(' function layout(',a)
    fn=r''' function placeLine(plan,cue,speed){
  let minimum=-Infinity,maximum=Infinity;
  for(const word of plan.words){
   const left=word.left-plan.cx,right=left+word.advance;
   minimum=Math.max(minimum,80-left+speed*(Math.min(cue.end,word.mark.end)-cue.start));
   maximum=Math.min(maximum,1520-right+speed*(word.mark.start-cue.start));
  }
  const desired=800+speed*(cue.end-cue.start)/2;
  plan.speed=speed;plan.startX=minimum<=maximum?Math.max(minimum,Math.min(maximum,desired)):(minimum+maximum)/2;
  plan.marginFeasible=minimum<=maximum;plan.marginRange=[minimum,maximum];
 }
'''
    s=s[:a]+fn+s[b:]
    s=s.replace('plan.path=protectPath(plan,cue);plans.set(cue,plan);return plan;', "placeLine(plan,cue,Number(p.lyricPerformance?.scrollPixelsPerSecond)||220);plans.set(cue,plan);return plan;")
    a=s.index(' function pose(plan,cue,t){');b=s.index(' function wordOffset(',a)
    s=s[:a]+r''' function pose(plan,cue,t){
  return {x:plan.startX-plan.speed*(t-cue.start),y:435,scale:1,alpha:smooth((t-cue.start)/Math.min(.14,(cue.end-cue.start)*.20))};
 }
'''+s[b:]
    s=s.replace('protected:!!plan.path,','protected:plan.marginFeasible,speed:-plan.speed,')
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        for cue in p['lyrics']:
            if cue['performance']=='sung':cue['scrollDirection']='left'
        p['lyricPerformance'].update(scrollPixelsPerSecond=220,directionPolicy='right-to-left-only',scrollMotion='one fixed velocity for every sung clause; static origin; no runtime retiming')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    old="scrollCueCount++;if(lastDirection&&lastDirection===plan.direction)throw Error('Sung directions do not alternate');lastDirection=plan.direction;"
    new="scrollCueCount++;if(plan.direction!==-1||plan.speed!==220)throw Error('Sung line is not fixed-speed right-to-left');if(!plan.marginFeasible)throw Error('No safe static origin for cue '+cue.id+': '+JSON.stringify(plan.marginRange));"
    if old not in s and new not in s:raise ValueError('Direction QA changed')
    s=s.replace(old,new)
    old="if(!plan.path&&(Math.sign(c.x-a.x)!==plan.direction&&plan.travel>0||Math.abs((b.x-a.x)-(c.x-b.x))>1e-6))throw Error('Scroll speed changes or direction is wrong');"
    new="if(Math.abs((b.x-a.x)/(duration*.25)+220)>1e-6||Math.abs((c.x-b.x)/(duration*.25)+220)>1e-6)throw Error('Scroll speed changes within a line');"
    s=s.replace(old,new)
    s=s.replace('104px fixed sung font; high smooth hops and ground shadows; original Hoa Lac Loi dust; protected active words','all sung lines move left at 220px per second; fixed font; high hops, shadows and Hoa Lac Loi dust')
    s=s.replace('Tet Nay Co Nhau - High Bounce Dust Preview.mp4','Tet Nay Co Nhau - Constant Left Scroll Preview.mp4')
    write(path,s)
    path=ROOT/'tools/README.md';body=path.read_text(encoding='utf-8').replace('complete single-line clauses, a uniform 104px font','complete single-line clauses moving right-to-left at a fixed 220px per second, a uniform 104px font')
    write(path,body)
    for name in ['lyric-scroll.js','tools/render_tet_original.cjs','tools/constant_left_scroll.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
