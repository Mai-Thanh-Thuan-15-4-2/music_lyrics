"""Join sung clauses into continuous ribbons timed to vocal word positions."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'lyric-scroll.js';s=path.read_text(encoding='utf-8')
    s=s.replace('const plans=new WeakMap(),unit=', 'const streamCaches=new WeakMap();\n const plans=new WeakMap(),unit=')
    anchor=' function pose(plan,cue,t){'
    stream=r''' function flowAt(run,t){
  const a=run.nodes,n=a.length;if(n===1)return a[0].x+(t-a[0].t)*200;
  if(t<=a[0].t)return a[0].x+(t-a[0].t)*run.slopes[0];
  if(t>=a[n-1].t)return a[n-1].x+(t-a[n-1].t)*run.slopes[n-1];
  let lo=0,hi=n-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(a[mid].t<=t)lo=mid;else hi=mid;}
  const h=a[hi].t-a[lo].t,u=(t-a[lo].t)/h,u2=u*u,u3=u2*u;
  return (2*u3-3*u2+1)*a[lo].x+(u3-2*u2+u)*h*run.slopes[lo]+(-2*u3+3*u2)*a[hi].x+(u3-u2)*h*run.slopes[hi];
 }
 function flowTime(run,x){
  let lo=run.start,hi=Math.max(run.end,run.nodes[run.nodes.length-1].t)+Math.max(2,(x-run.nodes[run.nodes.length-1].x)/Math.max(1,run.slopes[run.slopes.length-1])+2);
  for(let i=0;i<36;i++){const mid=(lo+hi)/2;if(flowAt(run,mid)<x)lo=mid;else hi=mid;}return (lo+hi)/2;
 }
 function finishRun(run,anchor){
  const a=run.nodes,n=a.length,h=[],d=[];for(let i=0;i<n-1;i++){h.push(Math.max(.001,a[i+1].t-a[i].t));d.push((a[i+1].x-a[i].x)/h[i]);}
  run.slopes=new Array(n);run.slopes[0]=d[0]||200;run.slopes[n-1]=d[n-2]||200;
  for(let i=1;i<n-1;i++){const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];run.slopes[i]=(w1+w2)/(w1/d[i-1]+w2/d[i]);}
  for(let i=0;i<run.items.length;i++){
   const {cue,plan}=run.items[i],last=cue.words[cue.words.length-1];
   plan.run=run;plan.anchor=anchor;
   plan.exitStart=i===run.items.length-1?Math.max(cue.end-.22,last.start+.08):Math.max(cue.end,flowTime(run,plan.worldStart+plan.canvas.width-32+anchor-320));
  }
  run.hideAfter=Math.max(...run.items.map(i=>i.plan.exitStart+1.25));
 }
 function prepare(g,p,fallback){
  g.save();g.font='700 '+(p.lyricPerformance?.sungFontSize||104)+'px '+(p.font==='oswald'?'"Studio Oswald",sans-serif':fallback);const fontProbe=g.measureText('MMMM').width;g.restore();
  const key=fontProbe+'|'+JSON.stringify(p.lyricPerformance)+'|'+JSON.stringify(p.lyrics.map(c=>[c.id,c.text,c.start,c.end,c.performance,c.words.map(w=>[w.start,w.end])])),old=streamCaches.get(p);if(old?.key===key)return old.runs;
  const runs=[],gap=Number(p.lyricPerformance?.phraseGap)||52,anchor=Number(p.lyricPerformance?.readingAnchorX)||800;let run=null;
  for(const cue of p.lyrics){
   if(cue.performance!=='sung'){run=null;continue;}
   if(!run||cue.start-run.end>2.5){run={start:cue.start,end:cue.end,cursor:0,items:[],nodes:[]};runs.push(run);}
   const plan=layout(g,cue,p,fallback);plan.worldStart=run.cursor;plan.worldCenter=run.cursor+plan.cx-16;
   for(const word of plan.words){word.worldCenter=run.cursor+word.left-16+word.advance/2;run.nodes.push({t:word.mark.start,x:word.worldCenter});}
   run.items.push({cue,plan});run.end=cue.end;run.cursor+=plan.canvas.width-32+gap;
  }
  for(const run of runs)finishRun(run,anchor);
  streamCaches.set(p,{key,runs});return runs;
 }
'''+anchor
    if ' function flowAt(run,t){' not in s:s=s.replace(anchor,stream)
    old="  return {x:plan.startX-plan.speed*(t-cue.start),y:435,scale:1,alpha:smooth((t-cue.start)/Math.min(.14,(cue.end-cue.start)*.20))};"
    new="  if(plan.run)return {x:plan.anchor-flowAt(plan.run,t)+plan.worldCenter,y:435,scale:1,alpha:smooth((t-plan.run.start)/.12)};\n"+old
    if new not in s:s=s.replace(old,new)
    old="  const live=[];for(const cue of p.lyrics){if(cue.performance==='rap'||t<cue.start||t>cue.end+1.6)continue;live.push({cue,plan:layout(g,cue,p,fallback)});}"
    new=r'''  const runs=prepare(g,p,fallback),live=[];
  for(const run of runs){if(t<run.start||t>run.hideAfter)continue;for(const item of run.items){const {cue,plan}=item;if(t>plan.exitStart+1.25)continue;const x=pose(plan,cue,t).x;if(x+plan.cx< -400||x-plan.cx>2000)continue;live.push(item);}}
  for(const cue of p.lyrics)if(cue.performance==='alo'&&t>=cue.start&&t<cue.end+1.6)live.push({cue,plan:layout(g,cue,p,fallback)});
  live.sort((a,b)=>a.cue.start-b.cue.start);'''
    if new not in s:
        if s.count(old)!=1:raise ValueError('Scroll draw hook changed')
        s=s.replace(old,new)
    s=s.replace('return {draw,layout,pose,wordOffset,shadowState,dustArt,inspect};','return {draw,layout,prepare,flowAt,pose,wordOffset,shadowState,dustArt,inspect};')
    write(path,s)
    path=ROOT/'battlefield-scene.js';s=path.read_text(encoding='utf-8').replace("p.lyricPerformance.sungEffect==='alternating-horizontal'", "['alternating-horizontal','continuous-ribbon'].includes(p.lyricPerformance.sungEffect)");write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance'].update(sungEffect='continuous-ribbon',scrollMotion='continuous monotone vocal-time ribbon',speedMode='vocal-word-timestamps',phraseGap=52,readingAnchorX=800,phraseEntryFade=False,sungExit='Hoa Lac Loi dust at trailing phrase edge')
        p['lyricPerformance'].pop('scrollPixelsPerSecond',None)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    anchor=" const p=window.routeProject(),g=document.createElement('canvas').getContext('2d');"
    new=anchor+"\n const streams=LyricScroll.prepare(g,p,'\"Studio Oswald\"');"
    if new not in s:s=s.replace(anchor,new)
    old="scrollCueCount++;if(plan.direction!==-1||plan.speed!==Number(p.lyricPerformance.scrollPixelsPerSecond))throw Error('Sung line is not fixed-speed right-to-left');if(!plan.marginFeasible)throw Error('No safe static origin for cue '+cue.id+': '+JSON.stringify(plan.marginRange));"
    new="scrollCueCount++;if(plan.direction!==-1||!plan.run)throw Error('Sung line is not on the leftward ribbon');"
    if old not in s and new not in s:raise ValueError('Old speed QA changed')
    s=s.replace(old,new)
    old="if(Math.abs((b.x-a.x)/(duration*.25)+plan.speed)>1e-6||Math.abs((c.x-b.x)/(duration*.25)+plan.speed)>1e-6)throw Error('Scroll speed changes within a line');"
    new="if(c.x>=a.x)throw Error('Ribbon reverses direction');\n  for(const word of plan.words){const a=LyricScroll.pose(plan,cue,word.mark.start),center=a.x+word.left-plan.cx+word.advance/2;if(Math.abs(center-800)>1e-5)throw Error('Sung word misses reading anchor');}"
    s=s.replace(old,new)
    anchor=' let lastBottomEnd=-Infinity;'
    checks=r''' for(const stream of streams){
  let previous=LyricScroll.flowAt(stream,stream.start);
  for(let t=stream.start+1/60;t<stream.end;t+=1/60){const current=LyricScroll.flowAt(stream,t);if(current<previous-1e-5)throw Error('Ribbon moves backward');previous=current;}
  for(let i=1;i<stream.items.length;i++){const a=stream.items[i-1],b=stream.items[i],t=b.cue.start,left=LyricScroll.pose(b.plan,b.cue,t).x+16-b.plan.cx,right=LyricScroll.pose(a.plan,a.cue,t).x+16-a.plan.cx+a.plan.canvas.width-32;if(Math.abs(left-right-52)>1e-5)throw Error('Phrases do not join tail to head');}
 }
'''+anchor
    if "Phrases do not join tail to head" not in s:s=s.replace(anchor,checks)
    s=s.replace('scrollPixelsPerSecond:p.lyricPerformance.scrollPixelsPerSecond,','ribbonRuns:streams.length,phraseGap:p.lyricPerformance.phraseGap,')
    s=s.replace('all sung lines move left at 340px per second; fixed font; high hops, shadows and Hoa Lac Loi dust','continuous tail-to-head ribbon timed to vocal words; high hops, shadows and trailing dust')
    s=s.replace('Tet Nay Co Nhau - Constant Left Scroll Preview.mp4','Tet Nay Co Nhau - Continuous Ribbon Preview.mp4')
    write(path,s)
    path=ROOT/'tools/README.md';body=path.read_text(encoding='utf-8').replace('moving right-to-left at a fixed 340px per second','joined tail-to-head on a right-to-left ribbon timed to vocal words');write(path,body)
    for name in ['lyric-scroll.js','battlefield-scene.js','tools/render_tet_original.cjs','tools/continuous_lyric_ribbon.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
