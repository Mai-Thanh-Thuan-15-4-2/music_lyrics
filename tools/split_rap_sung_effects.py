"""Separate rap confetti from whole-phrase arc motion in the singing sections."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:90])
    return s.replace(old,new)
ARC=r'''/* Whole sung phrases rise into an arc, then erase from the center outward. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LyricArc=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const plans=new WeakMap(),unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function layout(g,cue,p,fallback){
  const q=LyricConfetti.layout(g,cue,p,fallback),key=q.key+'|'+JSON.stringify(p.lyricPerformance),cached=plans.get(cue);if(cached?.key===key)return cached;
  const text=cue.text.toLocaleUpperCase('vi-VN'),segments=Array.from(new Intl.Segmenter('vi',{granularity:'grapheme'}).segment(text),s=>s.segment);
  const width=q.canvas.width-32,finalScale=Math.min(1,1280/Math.max(1,width)),startScale=q.words[0].startScale,maxAngle=.38,half=width*finalScale/2,radius=half/Math.sin(maxAngle),glyphs=[];
  let prefix='';
  for(const char of segments){
   const left=16+g.measureText(prefix).width;prefix+=char;const right=16+g.measureText(prefix).width,center=(left+right)/2,u=(center-q.cx)/Math.max(1,width/2),theta=u*maxAngle;
   if(char.trim())glyphs.push({char,left,right,center,u,theta,x:radius*Math.sin(theta),curveY:radius*(1-Math.cos(theta))});
  }
  const duration=cue.end-cue.start,entry=Math.min(.72,Math.max(.20,duration*.48)),last=cue.words[cue.words.length-1];
  const exitStart=Math.min(cue.end-.20,Math.max(cue.start+entry+.12,last.start+.06,cue.end-.42)),exitDuration=.30;
  const plan={key,q,glyphs,entry,exitStart,exitDuration,startScale,finalScale,readStart:q.readStart};plans.set(cue,plan);return plan;
 }
 function pose(plan,cue,t,glyph){
  const u=unit((t-cue.start)/plan.entry),rise=1-Math.pow(1-u,3),fan=smooth((u-.12)/.88),scale=plan.startScale+(plan.finalScale-plan.startScale)*smooth(u);
  const initialX=(glyph.center-plan.q.cx)*plan.startScale,x=initialX+(glyph.x-initialX)*fan,y=800-400*rise+glyph.curveY*fan;
  const exit=smooth((t-plan.exitStart)/plan.exitDuration),front=exit*1.13-.13,erase=smooth((Math.abs(glyph.u)-front)/.13);
  const alpha=t<cue.start?smooth((t-plan.readStart)/.20):erase;
  return {x:800+x,y,scale,angle:glyph.theta*fan,alpha,phase:t<cue.start?'reading':t<cue.start+plan.entry?'rising':t<plan.exitStart?'arc':'center-out-erase'};
 }
 function draw(g,p,t,fallback){
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  for(const cue of p.lyrics){
   if(cue.performance==='rap'||t<cue.start-1.45||t>cue.end+.15)continue;
   const plan=layout(g,cue,p,fallback);if(t<plan.readStart||t>=plan.exitStart+plan.exitDuration)continue;
   for(const glyph of plan.glyphs){
    const a=pose(plan,cue,t,glyph);if(a.alpha<=0)continue;
    g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);g.rotate(a.angle);g.scale(a.scale,a.scale);
    g.drawImage(plan.q.canvas,glyph.left,0,glyph.right-glyph.left,plan.q.canvas.height,glyph.left-glyph.center,-plan.q.cy,glyph.right-glyph.left,plan.q.canvas.height);g.restore();
   }
  }
  g.restore();
 }
 function inspect(g,p,t,fallback){
  return p.lyrics.filter(c=>c.performance!=='rap'&&t>=c.start-1.45&&t<c.end+.15).map(c=>{const q=layout(g,c,p,fallback);return {cue:c.id,text:c.text,entry:q.entry,exitStart:q.exitStart,exitEnd:q.exitStart+q.exitDuration,glyphs:q.glyphs.map(g=>({char:g.char,u:g.u,...pose(q,c,t,g)}))};});
 }
 return {draw,layout,pose,inspect};
});
'''
def main():
    write(ROOT/'lyric-arc.js',ARC)
    path=ROOT/'index.html';s=path.read_text(encoding='utf-8');s=rep(s,'<script src="battlefield-scene.js"></script>','<script src="lyric-arc.js"></script>\n<script src="battlefield-scene.js"></script>');write(path,s)
    path=ROOT/'lyric-confetti.js';s=path.read_text(encoding='utf-8')
    s=rep(s,' function draw(g,p,t,fallback){',' function draw(g,p,t,fallback,onlyRap=false){')
    s=rep(s,'visible=p.lyrics.filter(c=>t>=c.start-lead&&t<c.end+2.8);',"visible=p.lyrics.filter(c=>(!onlyRap||c.performance==='rap')&&t>=c.start-lead&&t<c.end+2.8);")
    s=rep(s,'previousLast?release(previous,previousLast,p)+.04:0',"previousLast?(p.lyricPerformance?.enabled&&previous.performance!=='rap'?previous.start+.14:release(previous,previousLast,p)+.04):0")
    write(path,s)
    path=ROOT/'battlefield-scene.js';s=path.read_text(encoding='utf-8')
    s=rep(s,"if(p.battlefieldLyrics?.exitEffect==='word-confetti'){LyricConfetti.draw(g,p,t,fallback);return;}","if(p.battlefieldLyrics?.exitEffect==='word-confetti'){if(p.lyricPerformance?.enabled){LyricArc.draw(g,p,t,fallback);LyricConfetti.draw(g,p,t,fallback,true);}else LyricConfetti.draw(g,p,t,fallback);return;}")
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        for cue in p['lyrics']:cue['performance']='rap' if 13<=cue.get('sourceRow',0)<=16 else 'sung'
        p['lyricPerformance']=dict(enabled=True,rapRows=[13,14,15,16],rapEffect='word-firework-confetti',sungEffect='whole-phrase-rises-and-fans-into-arc',sungExit='center-outward',arcRadians=.38,exitSeconds=.30)
        p['lyricTitle']['subtitle']=p['artist'].upper()
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=rep(s,"const variant=process.argv.includes('--title')?'title':process.argv.includes('--timing')?'timing':'main';", "const variant=process.argv.includes('--title')?'title':process.argv.includes('--timing')?'timing':process.argv.includes('--arc')?'arc':process.argv.includes('--rap')?'rap':'main';")
    s=rep(s,"const start=variant==='timing'?25:0,duration=full?project.duration:variant==='title'?9:variant==='timing'?7:32", "const start=variant==='timing'?25:variant==='arc'?16:variant==='rap'?61:0,duration=full?project.duration:variant==='title'?9:variant==='timing'?7:variant==='arc'||variant==='rap'?10:32")
    s=rep(s," for(const cue of p.lyrics){\n  const a=LyricConfetti.layout", " for(const cue of p.lyrics){\n  if(cue.performance!=='rap')continue;\n  const a=LyricConfetti.layout")
    s=s.replace('lastBottomEnd=q.words[q.words.length-1].launch;',"lastBottomEnd=cue.performance==='rap'?q.words[q.words.length-1].launch:cue.start+.14;")
    s=s.replace('const allWords=p.lyrics.flatMap(c=>',"const allWords=p.lyrics.filter(c=>c.performance==='rap').flatMap(c=>")
    s=rep(s,'assert.equal(qa.wordsChecked,434);', 'assert.equal(qa.wordsChecked,62);assert.equal(qa.arcCueCount,85);')
    anchor=' let lastBottomEnd=-Infinity;'
    arcQA=""" let arcCueCount=0,arcGlyphs=0;
 for(const cue of p.lyrics.filter(c=>c.performance!=='rap')){
  const plan=LyricArc.layout(g,cue,p,'"Studio Oswald"');arcCueCount++;arcGlyphs+=plan.glyphs.length;
  const state=plan.glyphs.map(glyph=>LyricArc.pose(plan,cue,plan.exitStart+plan.exitDuration*.5,glyph));
  const inner=state.filter((a,i)=>Math.abs(plan.glyphs[i].u)<.24),outer=state.filter((a,i)=>Math.abs(plan.glyphs[i].u)>.65);
  if(inner.some(a=>a.alpha>.01)||outer.some(a=>a.alpha<.90))throw Error('Phrase does not erase center first');
  if(plan.glyphs.some(glyph=>LyricArc.pose(plan,cue,plan.exitStart+plan.exitDuration,glyph).alpha>.001))throw Error('Phrase exit leaves text behind');
  if(plan.glyphs.some(glyph=>LyricArc.pose(plan,cue,cue.start,glyph).phase!=='rising'))throw Error('Sung sentence does not launch together');
 }
"""+anchor
    if 'let arcCueCount=0' not in s:s=s.replace(anchor,arcQA)
    s=s.replace('titleAccents:p.lyricTitle.accents,', 'arcCueCount,arcGlyphs,titleAccents:p.lyricTitle.accents,')
    s=s.replace("'Tet Nay Co Nhau - Original Preview 1080p60.mp4'", "variant==='arc'?'Tet Nay Co Nhau - Sung Arc Preview.mp4':variant==='rap'?'Tet Nay Co Nhau - Rap Fireworks Preview.mp4':'Tet Nay Co Nhau - Original Preview 1080p60.mp4'")
    s=s.replace('launch at sung word; separated upward paths; explosion at apex; stationary audio-gradient title','rap word fireworks; sung whole-phrase arc and center-out exit; stationary gradient title')
    s=s.replace("['title-enter',.45]", "['arc-rise',18.8],['arc-hold',19.1],['arc-center-exit',19.5],['rap-fireworks',64],['title-enter',.45]")
    write(path,s)
    for name in ['lyric-arc.js','lyric-confetti.js','battlefield-scene.js','index.html','tools/render_tet_original.cjs','tools/split_rap_sung_effects.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
    print('MODES',[(mode,sum(c['performance']==mode for c in p['lyrics'])) for mode in ['rap','sung']],flush=True)
if __name__=='__main__':main()
