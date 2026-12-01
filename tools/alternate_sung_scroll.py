"""Alternate big sung lines horizontally, with a centered ALOOO firework special."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:90])
    return s.replace(old,new)
SCROLL=r'''/* Large alternating horizontal sung lines; one centered ALOOO explosion. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LyricScroll=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const plans=new WeakMap(),unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function layout(g,cue,p,fallback){
  const q=LyricConfetti.layout(g,cue,p,fallback),key=q.key+'|'+cue.performance+'|'+cue.scrollDirection+'|'+JSON.stringify(p.lyricPerformance),cached=plans.get(cue);if(cached?.key===key)return cached;
  if(cue.performance==='alo'){
   const w=q.words[0],center=(w.left+w.right)/2,apexY=q.cy+w.startY-w.height,burst=cue.start+Math.min(.32,Math.max(.18,(cue.end-cue.start)*.45));
   const plan={key,kind:'alo',q,word:w,center,apexY,burst,x:800,y:440};plans.set(cue,plan);return plan;
  }
  const text=cue.text.toLocaleUpperCase('vi-VN'),size=118,family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback;font='';
  return null;
 }
 function pose(plan,cue,t){
  const duration=Math.max(.12,cue.end-cue.start),u=unit((t-cue.start)/duration),fade=Math.min(.14,duration*.20);
  return {x:800+plan.direction*(u-.5)*plan.travel,y:435,scale:plan.scale,alpha:smooth((t-cue.start)/fade)*smooth((cue.end-t)/fade)};
 }
 function centeredAlo(g,cue,plan,t){
  if(t<cue.start||t>=cue.end+1.6)return;
  const q=plan.q,w=plan.word,age=t-cue.start;
  if(t<plan.burst+w.sweep){
   const scale=w.endScale*(.55+.45*smooth(age/.18)),cut=w.left+(w.right-w.left)*unit((t-plan.burst)/w.sweep);
   if(cut<w.right){g.save();g.translate(plan.x,plan.y);g.scale(scale,scale);g.globalAlpha=smooth(age/.10);g.drawImage(q.canvas,cut,0,w.right-cut,q.canvas.height,cut-plan.center,-q.cy,w.right-cut,q.canvas.height);g.restore();}
  }
  g.save();g.translate(plan.x-(plan.center+w.drift),plan.y-plan.apexY);
  for(const burst of q.bursts){const age=t-plan.burst;if(age>=0&&age<1.55){g.globalAlpha=.9;LyricConfetti.radial(g,burst,age);}}
  for(const piece of q.pieces){const age=t-(plan.burst+piece.birth-w.burst);if(age>=0&&age<piece.life){g.globalAlpha=1;LyricConfetti.paper(g,piece,age);}}
  g.restore();
 }
 function draw(g,p,t,fallback){
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  for(const cue of p.lyrics){
   if(cue.performance==='rap'||t<cue.start-1.45||t>cue.end+1.6)continue;
   const plan=layout(g,cue,p,fallback);
   if(plan.kind==='alo'){centeredAlo(g,cue,plan,t);continue;}
   if(t>=plan.readStart&&t<cue.start-.06){
    g.save();g.globalAlpha=smooth((t-plan.readStart)/.18)*smooth((cue.start-.06-t)/.12);g.translate(800,800);g.scale(plan.readScale,plan.readScale);g.drawImage(plan.canvas,-plan.cx,-plan.cy);g.restore();
   }
   if(t>=cue.start&&t<cue.end){const a=pose(plan,cue,t);g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);g.scale(a.scale,a.scale);g.drawImage(plan.canvas,-plan.cx,-plan.cy);g.restore();}
  }
  g.restore();
 }
 function inspect(g,p,t,fallback){return p.lyrics.filter(c=>c.performance!=='rap'&&t>=c.start-1.45&&t<c.end+1.6).map(c=>{const plan=layout(g,c,p,fallback);return plan.kind==='alo'?{cue:c.id,text:c.text,kind:'alo',x:plan.x,y:plan.y,burst:plan.burst}:{cue:c.id,text:c.text,kind:'scroll',direction:plan.direction,...pose(plan,c,t)};});}
 return {draw,layout,pose,inspect};
});
'''
def main():
    body=SCROLL
    old="  const text=cue.text.toLocaleUpperCase('vi-VN'),size=118,family=p.font==='oswald'?'\"Studio Oswald\",sans-serif':fallback;font='';\n  return null;"
    new="""  const text=cue.text.toLocaleUpperCase('vi-VN'),size=118,family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback,font='700 '+size+'px '+family;
  g.font=font;const measure=g.measureText(text),canvas=document.createElement('canvas');canvas.width=Math.ceil(measure.width)+32;canvas.height=size*2;
  const a=canvas.getContext('2d');a.font=font;a.fillStyle=p.textColor||'#ffffff';a.textBaseline='alphabetic';a.fillText(text,16,canvas.height/2+(measure.actualBoundingBoxAscent-measure.actualBoundingBoxDescent)/2);
  const scale=Math.min(1,1280/Math.max(1,measure.width)),travel=Math.min(700,Math.max(240,1600-measure.width*scale-100)),direction=cue.scrollDirection==='left'?-1:1;
  const plan={key,kind:'scroll',canvas,cx:canvas.width/2,cy:canvas.height/2,scale,travel,direction,readScale:Math.min(36/size,1280/Math.max(1,measure.width)),readStart:q.readStart};plans.set(cue,plan);return plan;"""
    if old not in body:raise ValueError('Scroll template changed')
    write(ROOT/'lyric-scroll.js',body.replace(old,new))
    path=ROOT/'index.html';s=path.read_text(encoding='utf-8');s=rep(s,'<script src="battlefield-scene.js"></script>','<script src="lyric-scroll.js"></script>\n<script src="battlefield-scene.js"></script>');write(path,s)
    path=ROOT/'battlefield-scene.js';s=path.read_text(encoding='utf-8')
    s=rep(s,'LyricArc.draw(g,p,t,fallback);LyricConfetti.draw(g,p,t,fallback,true);',"if(p.lyricPerformance.sungEffect==='alternating-horizontal'){LyricScroll.draw(g,p,t,fallback);}else LyricArc.draw(g,p,t,fallback);LyricConfetti.draw(g,p,t,fallback,true);")
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        sungIndex=0
        for cue in p['lyrics']:
            if 13<=cue.get('sourceRow',0)<=16:cue['performance']='rap'
            elif cue.get('emphasis')=='microphone-call':cue['performance']='alo';cue['fontSize']=142
            else:cue['performance']='sung';cue['scrollDirection']='right' if sungIndex%2==0 else 'left';sungIndex+=1
        p['lyricPerformance'].update(sungEffect='alternating-horizontal',sungExit='short-fade-at-phrase-boundary',sungFontSize=118,aloEffect='centered-ink-fireworks',scrollMotion='linear-constant-speed-within-each-phrase')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    a=s.index(' let arcCueCount=0,arcGlyphs=0;');b=s.index(' let lastBottomEnd=-Infinity;',a)
    s=s[:a]+""" let scrollCueCount=0,aloCueCount=0,lastDirection=0;
 for(const cue of p.lyrics.filter(c=>c.performance!=='rap')){
  const plan=LyricScroll.layout(g,cue,p,'"Studio Oswald"');
  if(plan.kind==='alo'){aloCueCount++;if(plan.x!==800||plan.y!==440||plan.q.size!==142)throw Error('ALOOO is not centered and large');if(plan.burst<=cue.start||plan.burst>=cue.end)throw Error('ALOOO burst misses its vocal');continue;}
  scrollCueCount++;if(lastDirection&&lastDirection===plan.direction)throw Error('Sung directions do not alternate');lastDirection=plan.direction;
  const duration=cue.end-cue.start,a=LyricScroll.pose(plan,cue,cue.start+duration*.25),b=LyricScroll.pose(plan,cue,cue.start+duration*.5),c=LyricScroll.pose(plan,cue,cue.start+duration*.75);
  if(Math.sign(c.x-a.x)!==plan.direction||Math.abs((b.x-a.x)-(c.x-b.x))>1e-6)throw Error('Scroll speed changes or direction is wrong');
  if(a.y!==435||c.y!==435||plan.scale*plan.canvas.width>1320)throw Error('Sung line clips or drifts vertically');
 }
"""+s[b:]
    s=s.replace('arcCueCount,arcGlyphs,','scrollCueCount,aloCueCount,')
    s=s.replace('assert.equal(qa.arcCueCount,85);','assert.equal(qa.scrollCueCount,84);assert.equal(qa.aloCueCount,1);')
    s=s.replace('rap word fireworks; sung whole-phrase arc and center-out exit; stationary gradient title','alternating large sung lines; centered ALOOO burst; unchanged rap fireworks')
    s=s.replace("'Tet Nay Co Nhau - Sung Arc Preview.mp4'","'Tet Nay Co Nhau - Alternating Scroll Preview.mp4'")
    s=s.replace("variant==='arc'?10", "variant==='arc'?10")
    s=s.replace("variant==='arc'||variant==='rap'?10:32", "variant==='arc'?11:variant==='rap'?10:32")
    s=s.replace("['arc-rise',18.8],['arc-hold',19.1],['arc-center-exit',19.75]", "['scroll-right',17.8],['scroll-left',19.1],['ALO-center',23.85],['ALO-center-burst',24.08]")
    write(path,s)
    for name in ['lyric-scroll.js','battlefield-scene.js','index.html','tools/render_tet_original.cjs','tools/alternate_sung_scroll.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
