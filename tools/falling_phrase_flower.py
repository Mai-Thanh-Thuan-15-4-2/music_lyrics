"""Replace the lyric wheel with single falling phrases and one travelling flower."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
SOURCE=r'''/* One flat phrase drops in, one mai flower follows its vocal words, then exits down. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FallingLyrics=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const cache=new WeakMap(),unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function layout(g,cue,p,fallback){
  const q=LyricWheel.layout(g,cue,p,fallback),key=q.key+'|'+cue.start+'|'+cue.end+'|'+JSON.stringify(cue.words),old=cache.get(cue);if(old?.key===key)return old;
  const index=p.lyrics.indexOf(cue),previous=p.lyrics[index-1],entry=Math.min(.42,previous?Math.max(.18,(cue.start-previous.start)*.50):.42),last=cue.words[cue.words.length-1];
  const exitStart=Math.max(cue.start+.12,last.start+.08,cue.end-.20),exitDuration=.34;
  const plan={key,q,entry,exitStart,exitDuration,colors:new Map()};cache.set(cue,plan);return plan;
 }
 function pose(plan,cue,t){
  const entry=unit((t-cue.start+plan.entry)/plan.entry),drop=1-Math.pow(1-entry,3),exit=smooth((t-plan.exitStart)/plan.exitDuration);
  return {x:800,y:-130+565*drop+exit*590,alpha:smooth(entry/.65)*(1-smooth((exit-.15)/.85)),scale:1,stage:t<cue.start?'falling':t<plan.exitStart?'reading':'exit-down'};
 }
 function colorArt(plan,t){
  const q=plan.q,state=LyricWheel.sungState(q,t);if(!state.count)return q.canvas;if(state.count===q.words.length)return q.colored;
  if(plan.colors.has(state.count))return plan.colors.get(state.count);
  const canvas=document.createElement('canvas');canvas.width=q.canvas.width;canvas.height=q.canvas.height;const g=canvas.getContext('2d');g.drawImage(q.canvas,0,0);g.save();g.beginPath();g.rect(0,0,state.right,canvas.height);g.clip();g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(q.colored,0,0);g.restore();plan.colors.set(state.count,canvas);return canvas;
 }
 function flowerPose(plan,cue,t){
  if(t<cue.start||t>=cue.end)return null;
  const words=plan.q.words;let i=0;while(i+1<words.length&&words[i+1].mark.start<=t)i++;
  const w=words[i],next=words[Math.min(i+1,words.length-1)],span=Math.max(.06,next.mark.start-w.mark.start),u=i+1<words.length?unit((t-w.mark.start)/span):0,e=smooth(u);
  const center=w.left+w.advance/2,other=next.left+next.advance/2;
  return {x:center+(other-center)*e-plan.q.cx,y:Math.min(w.top,next.top)-20-15*Math.sin(Math.PI*u)**2,radius:15,angle:.12*Math.sin((t-cue.start)*2.8),alpha:smooth((t-cue.start)/.10)*smooth((cue.end-t)/.12),word:w.mark.word};
 }
 function flower(g,a){
  g.save();g.translate(a.x,a.y);g.rotate(a.angle);g.globalAlpha*=a.alpha;const r=a.radius;
  for(let k=0;k<5;k++){g.save();g.rotate(k*Math.PI*2/5);const color=g.createLinearGradient(0,-r,0,0);color.addColorStop(0,'#ffe57b');color.addColorStop(1,'#f4b629');g.fillStyle=color;g.beginPath();g.ellipse(0,-r*.45,r*.36,r*.61,0,0,Math.PI*2);g.fill();g.restore();}
  g.fillStyle='#dc8e17';g.beginPath();g.arc(0,0,r*.22,0,Math.PI*2);g.fill();g.fillStyle='#fff4ad';
  for(let k=0;k<6;k++){const angle=k*Math.PI/3;g.beginPath();g.arc(Math.cos(angle)*r*.13,Math.sin(angle)*r*.13,.85,0,Math.PI*2);g.fill();}g.restore();
 }
 function draw(g,p,t,fallback){
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  const visible=p.lyrics.filter(c=>c.performance==='sung'&&t>=c.start-.42&&t<c.end+.4);
  for(const cue of visible){const plan=layout(g,cue,p,fallback);if(t<cue.start-plan.entry||t>=plan.exitStart+plan.exitDuration)continue;
   const a=pose(plan,cue,t);if(a.alpha<.002)continue;g.save();g.translate(a.x,a.y);g.globalAlpha=a.alpha;g.drawImage(colorArt(plan,t),-plan.q.cx,-plan.q.cy);
   const bloom=flowerPose(plan,cue,t);if(bloom)flower(g,bloom);g.restore();
  }g.restore();
 }
 return {layout,pose,flowerPose,draw};
});
'''
def main():
    write(ROOT/'falling-lyrics.js',SOURCE)
    path=ROOT/'index.html';s=path.read_text(encoding='utf-8')
    if '<script src="falling-lyrics.js"></script>' not in s:s=s.replace('<script src="battlefield-scene.js"></script>','<script src="falling-lyrics.js"></script>\n<script src="battlefield-scene.js"></script>');write(path,s)
    path=ROOT/'battlefield-scene.js';s=path.read_text(encoding='utf-8')
    old="if(p.lyricPerformance.sungEffect==='alarm-wheel')"
    new="if(p.lyricPerformance.sungEffect==='falling-flower'){FallingLyrics.draw(g,p,t,fallback);}else if(p.lyricPerformance.sungEffect==='alarm-wheel')"
    if new not in s:
        if s.count(old)!=1:raise ValueError('Scene route changed')
        s=s.replace(old,new);write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance'].update(sungEffect='falling-flower',sungExit='downward',fallingPhrase=dict(fontSize=104,entrySeconds=.42,exitSeconds=.34,flowerCount=1,flowerFollows='vocal word centers',flatText=True,retainSungGradient=True))
        p['lyricPerformance']['wheel']['wordFireworks']['enabled']=False
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_wheel.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace(" const streams=LyricWheel.prepare(g,p,'\"Studio Oswald\"');",' const streams=[];')
    a=s.index(' let scrollCueCount=0,aloCueCount=0,sungWordsChecked=0;');b=s.index(' let lastBottomEnd=-Infinity;',a)
    checks=r''' let scrollCueCount=0,aloCueCount=0,sungWordsChecked=0;
 for(const cue of p.lyrics.filter(c=>c.performance==='sung')){
  const plan=FallingLyrics.layout(g,cue,p,'"Studio Oswald"'),start=FallingLyrics.pose(plan,cue,cue.start-plan.entry),center=FallingLyrics.pose(plan,cue,cue.start),end=FallingLyrics.pose(plan,cue,plan.exitStart+plan.exitDuration);
  if(plan.q.size!==104||plan.q.canvas.width>1450||Math.abs(center.y-435)>1e-6||center.scale!==1||start.y>=0||end.y<900||end.alpha!==0)throw Error('Phrase drop or exit is wrong');
  if(cue.emphasis==='microphone-call')aloCueCount++;scrollCueCount++;
  for(let i=0;i<plan.q.words.length;i++){
   const word=plan.q.words[i],t=word.mark.start+.001,flower=FallingLyrics.flowerPose(plan,cue,t),expected=word.left+word.advance/2-plan.q.cx;
   if(!flower||Math.abs(flower.x-expected)>1||flower.word!==word.mark.word)throw Error('Single flower misses vocal word');
   if(LyricWheel.sungState(plan.q,word.mark.end+.01).count<i+1)throw Error('Sung color disappears');
   sungWordsChecked++;
  }
  if(FallingLyrics.flowerPose(plan,cue,cue.start-.01)||FallingLyrics.flowerPose(plan,cue,cue.end+.01))throw Error('Flower appears outside phrase');
 }
 let wheelCalls=0,orbitCalls=0,oldWheel=LyricWheel.draw,oldOrbit=LyricScroll.centeredAlo;
 LyricWheel.draw=()=>wheelCalls++;LyricScroll.centeredAlo=()=>orbitCalls++;
 try{for(const t of [17.8,19.1,20.8,23.9,30.5,64,110])window.renderFrame(t);}finally{LyricWheel.draw=oldWheel;LyricScroll.centeredAlo=oldOrbit;}
 if(wheelCalls||orbitCalls)throw Error('Old wheel or standalone ALOOO remains active');
'''
    s=s[:a]+checks+s[b:]
    s=s.replace('wheelEngine:LyricWheel.engine(),','wheelCalls,standaloneAloCalls:orbitCalls,')
    s=s.replace('actual cylindrical wheel mesh; five rows rotate down and wrap into upper/lower rims; continuous rotation without cue stops; ALOOO in wheel; orbiting sparks; cumulative gradient','flat single phrase drops from above; one mai follows sung words; downward exit; rap unchanged')
    s=s.replace('Tet Nay Co Nhau - Smooth Wheel Preview.mp4','Tet Nay Co Nhau - Falling Flower Preview.mp4')
    s=s.replace('tet-nay-co-nhau-original-full.h264','tet-nay-co-nhau-falling-full.h264').replace("'tet-nay-co-nhau-original-'+variant", "'tet-nay-co-nhau-falling-'+variant")
    s=s.replace("'original-'+variant", "'falling-'+variant")
    s=s.replace("['retained-colors',20.0]", "['drop-entry',18.3],['flower-first',18.7],['flower-next',19.0],['downward-exit',19.62],['retained-colors',20.0]")
    # A separate filename preserves the last completed whole-song wheel export.
    s=s.replace('Tet Nay Co Nhau - Original 1080p60.mp4','Tet Nay Co Nhau - Falling Flower 1080p60.mp4')
    write(ROOT/'tools/render_tet_falling.cjs',s)
    write(ROOT/'tools/render_tet_falling.py','"""Render/check the flat falling phrase with a single travelling flower."""\nfrom pathlib import Path\nimport subprocess,sys\nROOT=Path(__file__).resolve().parents[1]\nif __name__=="__main__":raise SystemExit(subprocess.run(["node",str(ROOT/"tools/render_tet_falling.cjs"),*sys.argv[1:]],cwd=ROOT).returncode)\n')
    for name in ['falling-lyrics.js','index.html','battlefield-scene.js','tools/render_tet_falling.cjs','tools/falling_phrase_flower.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
