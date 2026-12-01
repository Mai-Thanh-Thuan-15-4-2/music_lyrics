"""Calm top-to-bottom lyric picker wheel with one common type baseline."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
WHEEL=r'''/* Calm top-to-bottom lyric picker wheel. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LyricWheel=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const plans=new WeakMap(),groups=new WeakMap(),unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function layout(g,cue,p,fallback){
  const size=76,family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback,font='700 '+size+'px '+family,text=cue.text.toLocaleUpperCase('vi-VN');g.font=font;
  const width=g.measureText(text).width,key=[text,font,width,p.textColor].join('|'),old=plans.get(cue);if(old?.key===key)return old;
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(width)+32;canvas.height=size*2+24;
  const baseline=canvas.height/2+size*.42,ink=canvas.getContext('2d');ink.font=font;ink.fillStyle=p.textColor||'#ffffff';ink.textBaseline='alphabetic';ink.fillText(text,16,baseline);
  let prefix='';const words=cue.words.map(mark=>{const text=mark.word.toLocaleUpperCase('vi-VN'),bounds=g.measureText(text),left=16+g.measureText(prefix).width;prefix+=text+' ';return {mark,left,advance:bounds.width,top:baseline-canvas.height/2-bounds.actualBoundingBoxAscent};});
  const plan={key,size,canvas,cx:canvas.width/2,cy:canvas.height/2,baseline:size*.42,words,flowers:{...p.lyricPerformance?.wordFlowers,radius:8}};plans.set(cue,plan);return plan;
 }
 function prepare(g,p,fallback){
  g.save();g.font='700 76px '+(p.font==='oswald'?'"Studio Oswald",sans-serif':fallback);const probe=g.measureText('MMMM').width;g.restore();
  const key=probe+'|'+JSON.stringify(p.lyricPerformance)+'|'+JSON.stringify(p.lyrics.map(c=>[c.id,c.text,c.start,c.end,c.performance])),old=groups.get(p);if(old?.key===key)return old.runs;
  const runs=[];let run=null;
  for(const cue of p.lyrics){if(cue.performance!=='sung'){run=null;continue;}if(!run||cue.start-run.end>2.5){run={start:cue.start,end:cue.end,items:[]};runs.push(run);}run.items.push({cue,plan:layout(g,cue,p,fallback)});run.end=cue.end;}
  groups.set(p,{key,runs});return runs;
 }
 function transition(run,index){return index===0?.55:Math.min(.60,(run.items[index].cue.start-run.items[index-1].cue.start)*.44);}
 function indexAt(run,t){
  if(t<run.start)return -1+smooth((t-(run.start-transition(run,0)))/transition(run,0));
  let index=0;while(index+1<run.items.length&&run.items[index+1].cue.start<=t)index++;
  if(index+1<run.items.length){const next=run.items[index+1].cue.start,duration=transition(run,index+1);if(t>next-duration)return index+smooth((t-next+duration)/duration);}
  return index;
 }
 function pose(run,index,t){
  const distance=indexAt(run,t)-index,edge=smooth((1.45-Math.abs(distance))/.28),focus=.20+.80*Math.exp(-4*distance*distance),runAlpha=smooth((t-run.start+.55)/.25)*smooth((run.end+.10-t)/.24);
  return {x:800,y:435+distance*130,scaleX:1,scaleY:Math.cos(distance*.32),alpha:edge*focus*runAlpha,distance};
 }
 function draw(g,p,t,fallback){
  const runs=prepare(g,p,fallback);g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowBlur=0;g.shadowColor='transparent';g.shadowOffsetX=g.shadowOffsetY=0;
  for(const run of runs){if(t<run.start-.55||t>run.end+.10)continue;
   for(let index=0;index<run.items.length;index++){
    const {cue,plan}=run.items[index],a=pose(run,index,t);if(a.alpha<.006||Math.abs(a.distance)>=1.45)continue;
    g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);g.scale(a.scaleX,a.scaleY);g.drawImage(plan.canvas,-plan.cx,-plan.cy);
    if(Math.abs(a.distance)<.65)LyricScroll.blossoms(g,plan,t);g.restore();
   }
  }
  for(const cue of p.lyrics)if(cue.performance==='alo'&&t>=cue.start&&t<cue.end+1.6)LyricScroll.centeredAlo(g,cue,LyricScroll.layout(g,cue,p,fallback),t);
  g.restore();
 }
 function inspect(g,p,t,fallback){return prepare(g,p,fallback).filter(r=>t>=r.start-.55&&t<=r.end+.10).flatMap(run=>run.items.map((item,index)=>({cue:item.cue.id,text:item.cue.text,...pose(run,index,t)})).filter(a=>a.alpha>.006&&Math.abs(a.distance)<1.45));}
 return {layout,prepare,transition,indexAt,pose,draw,inspect};
});
'''
def main():
    write(ROOT/'lyric-wheel.js',WHEEL)
    path=ROOT/'index.html';s=path.read_text(encoding='utf-8')
    if '<script src="lyric-wheel.js"></script>' not in s:s=s.replace('<script src="battlefield-scene.js"></script>','<script src="lyric-wheel.js"></script>\n<script src="battlefield-scene.js"></script>');write(path,s)
    path=ROOT/'lyric-scroll.js';s=path.read_text(encoding='utf-8').replace('wordOffset,shadowState,bloomState,dustArt,inspect};','wordOffset,shadowState,bloomState,blossoms,centeredAlo,dustArt,inspect};');write(path,s)
    path=ROOT/'battlefield-scene.js';s=path.read_text(encoding='utf-8')
    old="if(['alternating-horizontal','continuous-ribbon'].includes(p.lyricPerformance.sungEffect))"
    new="if(p.lyricPerformance.sungEffect==='alarm-wheel'){LyricWheel.draw(g,p,t,fallback);}else if(['alternating-horizontal','continuous-ribbon'].includes(p.lyricPerformance.sungEffect))"
    if old not in s and new not in s:raise ValueError('Scene route changed')
    if new not in s:s=s.replace(old,new)
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance'].update(sungEffect='alarm-wheel',sungFontSize=76,sungExit='soft wheel edge fade',scrollMotion='top-to-bottom picker wheel; selected phrase holds at center',wheel=dict(fontSize=76,rowHeight=130,visibleRows=3,direction='top-to-bottom',transitionSeconds=.60,sharedBaseline=True))
        p['lyricPerformance']['wordBounce']['enabled']=False
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace(" const streams=LyricScroll.prepare(g,p,'\"Studio Oswald\"');", " const streams=LyricWheel.prepare(g,p,'\"Studio Oswald\"');")
    a=s.index(' let scrollCueCount=0,aloCueCount=0,flowerWordCount=0,lastDirection=0;');b=s.index(' let lastBottomEnd=-Infinity;',a)
    qa=r''' let scrollCueCount=0,aloCueCount=0,flowerWordCount=0;
 for(const cue of p.lyrics.filter(c=>c.performance==='alo')){const plan=LyricScroll.layout(g,cue,p,'"Studio Oswald"');aloCueCount++;if(plan.x!==800||plan.y!==440)throw Error('ALOOO moved from center');}
 for(const run of streams){
  for(let index=0;index<run.items.length;index++){
   const {cue,plan}=run.items[index],center=LyricWheel.pose(run,index,cue.start);scrollCueCount++;
   if(plan.size!==76||plan.canvas.width>1450||plan.baseline!==76*.42||center.x!==800||Math.abs(center.y-435)>1e-5)throw Error('Wheel phrase clips or loses alignment');
   const before=LyricWheel.pose(run,index,cue.start-LyricWheel.transition(run,index));if(before.y>=center.y)throw Error('Wheel does not roll from top to bottom');
   for(const word of plan.words){if(LyricScroll.bloomState(plan,word,plan.words.indexOf(word),word.mark.start+.10).length<2)throw Error('Mai cue missing');flowerWordCount++;}
  }
  for(let t=run.start-.55;t<run.end;t+=1/30){const rows=run.items.map((i,index)=>LyricWheel.pose(run,index,t)).filter(a=>a.alpha>.006&&Math.abs(a.distance)<1.45);if(rows.length>3)throw Error('Wheel has too many visible rows');}
 }
'''
    s=s[:a]+qa+s[b:]
    s=s.replace('continuous lyric ribbon; stationary-size text; word-timed yellow mai blossoms; trailing Hoa Lac Loi dust','calm top-to-bottom iPhone picker wheel; three aligned rows; fixed center; unchanged ALOOO and rap')
    s=s.replace('Tet Nay Co Nhau - Mai Ribbon Preview.mp4','Tet Nay Co Nhau - Lyric Wheel Preview.mp4')
    s=s.replace("['mai-word',18.98]", "['wheel-center',19.1],['wheel-down',20.9],['mai-word',18.98]")
    write(ROOT/'tools/render_tet_wheel.cjs',s)
    write(ROOT/'tools/render_tet_wheel.py','"""Render the top-to-bottom lyric wheel preview."""\nfrom pathlib import Path\nimport subprocess,sys\nROOT=Path(__file__).resolve().parents[1]\nif __name__=="__main__":raise SystemExit(subprocess.run(["node",str(ROOT/"tools/render_tet_wheel.cjs"),*sys.argv[1:]],cwd=ROOT).returncode)\n')
    for name in ['lyric-wheel.js','lyric-scroll.js','battlefield-scene.js','index.html','tools/render_tet_wheel.cjs','tools/iphone_lyric_wheel.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
